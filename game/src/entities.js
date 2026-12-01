// The living things: the survivor and the wolves. Movement, hunger, cold,
// fire warmth and the wolf pack's hunt all live here.
import {
  PLAYER_RADIUS, PLAYER_SPEED, PLAYER_RUN_SPEED, WORLD_W, WORLD_H,
  HUNGER_DRAIN, HUNGER_RUN_MULT, HUNGER_MAX, HP_MAX, HP_STARVE, HP_COLD,
  HP_REGEN_FIRE, FIRE_WARMTH, TORCH_DURATION, WOLF_SPEED, WOLF_BITE,
  WOLF_BITE_COOLDOWN, WOLF_SENSE, WOLF_HP, WOLF_FEAR_FIRE, WOLF_FEAR_TORCH,
  SPEAR_DAMAGE, SPEAR_RANGE, SPEAR_COOLDOWN, WALL_RADIUS,
} from './config.js';
import { inLake } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y, radius: PLAYER_RADIUS, hp: HP_MAX, hunger: HUNGER_MAX,
    facing: 1, moving: false, bob: 0, swing: 0, swingTarget: null,
    hurtFlash: 0, tool: 'axe', hasSpear: false, torchTime: 0,
    gatherTarget: null, gatherProgress: 0, attackCooldown: 0, attackArc: 0,
  };
}

export function createWolf(x, y, random) {
  return {
    x, y, radius: 16, hp: WOLF_HP, state: 'prowl', biteCooldown: 0,
    growlCooldown: random.range(2, 6), phase: random.next() * 6.28,
    speed: WOLF_SPEED * random.range(0.9, 1.1), flash: 0,
  };
}

function clampToWorld(entity) {
  entity.x = Math.max(30, Math.min(WORLD_W - 30, entity.x));
  entity.y = Math.max(30, Math.min(WORLD_H - 30, entity.y));
}

/** Push a circle out of solid nodes and walls. Returns true on contact. */
export function collideSolids(entity, world, walls) {
  let hit = false;
  for (const node of world.nodes) {
    if (!node.alive || node.kind === 'bush' || node.kind === 'grass') continue;
    const dx = entity.x - node.x;
    const dy = entity.y - node.y;
    const min = entity.radius + node.radius * 0.7;
    const d2 = dx * dx + dy * dy;
    if (d2 < min * min && d2 > 0.01) {
      const d = Math.sqrt(d2);
      entity.x = node.x + (dx / d) * min;
      entity.y = node.y + (dy / d) * min;
      hit = true;
    }
  }
  for (const wall of walls) {
    const dx = entity.x - wall.x;
    const dy = entity.y - wall.y;
    const min = entity.radius + WALL_RADIUS;
    const d2 = dx * dx + dy * dy;
    if (d2 < min * min && d2 > 0.01) {
      const d = Math.sqrt(d2);
      entity.x = wall.x + (dx / d) * min;
      entity.y = wall.y + (dy / d) * min;
      hit = true;
    }
  }
  return hit;
}

function nearestFire(state, x, y) {
  let best = Infinity;
  for (const fire of state.fires) {
    const dx = fire.x - x;
    const dy = fire.y - y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < best) best = d;
  }
  return best;
}

export function playerNearFire(state) {
  return nearestFire(state, state.player.x, state.player.y) < FIRE_WARMTH;
}

/** Move the player, drain hunger, apply cold/starvation and fire warmth. */
export function updatePlayer(state, input, dt) {
  const player = state.player;
  const dir = input.direction();
  const running = input.running() && player.hunger > 0;
  let speed = running ? PLAYER_RUN_SPEED : PLAYER_SPEED;
  if (inLake(state.world, player.x, player.y)) speed *= 0.6;

  player.moving = dir.x !== 0 || dir.y !== 0;
  if (player.moving) {
    player.x += dir.x * speed * dt;
    player.y += dir.y * speed * dt;
    player.facing = dir.x < 0 ? -1 : dir.x > 0 ? 1 : player.facing;
    player.bob += dt * (running ? 14 : 10);
  }
  clampToWorld(player);
  collideSolids(player, state.world, state.walls);

  player.hunger = Math.max(0, player.hunger - HUNGER_DRAIN * (running ? HUNGER_RUN_MULT : 1) * dt);
  if (player.hunger <= 0) player.hp -= HP_STARVE * dt;

  const night = state.phase === 'night';
  const torchLit = player.torchTime > 0;
  if (torchLit) {
    player.torchTime -= dt * (state.weather.rain ? 2 : 1);
    if (player.torchTime < 0) player.torchTime = 0;
  }
  if (night && !torchLit && !playerNearFire(state)) {
    player.hp -= HP_COLD * dt;
    state.cold = true;
  } else {
    state.cold = false;
  }
  if (playerNearFire(state) && player.hp < HP_MAX) player.hp = Math.min(HP_MAX, player.hp + HP_REGEN_FIRE * dt);

  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.attackCooldown > 0) player.attackCooldown -= dt;
  if (player.attackArc > 0) player.attackArc -= dt;
  if (player.swing > 0) player.swing -= dt;
}

/** One wolf's brain: prowl the dark, chase the survivor, fear fire and torches,
 *  bite when close — and chew through a wall that stands in the way. */
export function updateWolf(state, wolf, dt, audio) {
  const player = state.player;
  const dx = player.x - wolf.x;
  const dy = player.y - wolf.y;
  const dist = Math.sqrt(dx * dx + dy * dy) || 1;
  const fireDist = nearestFire(state, wolf.x, wolf.y);
  const torchLit = player.torchTime > 0;
  const torchDist = torchLit ? dist : Infinity;

  let moveX = 0;
  let moveY = 0;
  if (wolf.state === 'dead') return;
  if (fireDist < WOLF_FEAR_FIRE || torchDist < WOLF_FEAR_TORCH) {
    // Back away from the light, circling the camp.
    const awayX = wolf.x - player.x;
    const awayY = wolf.y - player.y;
    const away = Math.sqrt(awayX * awayX + awayY * awayY) || 1;
    moveX = awayX / away;
    moveY = awayY / away;
    wolf.state = 'wary';
    if (fireDist < WOLF_FEAR_FIRE * 0.55) {
      moveX = (wolf.x - state.fires[0].x) / Math.max(1, fireDist);
      moveY = (wolf.y - state.fires[0].y) / Math.max(1, fireDist);
    }
  } else if ((dist < WOLF_SENSE || state.phase === 'night') && state.screen === 'play') {
    // At night the pack smells the camp and hunts; by day it only chases
    // what stumbles close.
    wolf.state = 'chase';
    moveX = dx / dist;
    moveY = dy / dist;
    if (wolf.growlCooldown <= 0) {
      audio.growl();
      wolf.growlCooldown = 4 + Math.random() * 4;
    }
  } else {
    wolf.state = 'prowl';
    wolf.phase += dt * 0.7;
    moveX = Math.cos(wolf.phase) * 0.5;
    moveY = Math.sin(wolf.phase * 0.8) * 0.5;
  }
  if (wolf.growlCooldown > 0) wolf.growlCooldown -= dt;
  if (wolf.biteCooldown > 0) wolf.biteCooldown -= dt;
  if (wolf.flash > 0) wolf.flash -= dt;

  const speed = wolf.state === 'chase' ? wolf.speed : wolf.speed * 0.45;
  wolf.x += moveX * speed * dt;
  wolf.y += moveY * speed * dt;
  clampToWorld(wolf);
  collideSolids(wolf, state.world, state.walls);

  // Bite the survivor, or chew the wall that blocks the way.
  if (dist < player.radius + wolf.radius + 6 && wolf.biteCooldown <= 0 && state.screen === 'play') {
    wolf.biteCooldown = WOLF_BITE_COOLDOWN;
    player.hp -= WOLF_BITE;
    player.hurtFlash = 0.4;
    audio.hurt();
    state.addFloater(player.x, player.y - 26, `-${WOLF_BITE}`, '#ff6b5e');
    const kx = dx / dist;
    const ky = dy / dist;
    player.x += kx * 14;
    player.y += ky * 14;
  }
  for (const wall of state.walls) {
    const wdx = wall.x - wolf.x;
    const wdy = wall.y - wolf.y;
    if (wdx * wdx + wdy * wdy < (WALL_RADIUS + wolf.radius + 4) * (WALL_RADIUS + wolf.radius + 4) && wolf.biteCooldown <= 0 && wolf.state === 'chase') {
      wolf.biteCooldown = WOLF_BITE_COOLDOWN;
      wall.hp -= 5;
      state.addFloater(wall.x, wall.y - 24, 'gigit!', '#e8b04b');
    }
  }
}

/** The survivor's spear swing: hits every wolf in range and arc. */
export function spearAttack(state, audio) {
  const player = state.player;
  if (!player.hasSpear || player.attackCooldown > 0) return;
  player.attackCooldown = SPEAR_COOLDOWN;
  player.attackArc = 0.25;
  audio.spear();
  const mx = state.mouseWorld.x;
  const my = state.mouseWorld.y;
  const aim = Math.atan2(my - player.y, mx - player.x);
  for (const wolf of state.wolves) {
    if (wolf.state === 'dead') continue;
    const dx = wolf.x - player.x;
    const dy = wolf.y - player.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > SPEAR_RANGE + wolf.radius) continue;
    const ang = Math.atan2(dy, dx);
    let diff = Math.abs(ang - aim);
    if (diff > Math.PI) diff = 2 * Math.PI - diff;
    if (diff > 1.1) continue;
    wolf.hp -= SPEAR_DAMAGE;
    wolf.flash = 0.25;
    state.addFloater(wolf.x, wolf.y - 24, `-${SPEAR_DAMAGE}`, '#ffd166');
    state.burst(wolf.x, wolf.y, '#ffd166', 8);
    if (wolf.hp <= 0) {
      wolf.state = 'dead';
      state.kills += 1;
      state.inv.meat += 2;
      state.addFloater(wolf.x, wolf.y - 40, '+2 daging', '#ff9d76');
      audio.wolfDie();
    }
  }
}

/** Spawn the night's pack at the world's edge, away from the camp. */
export function spawnNightWolves(state, random) {
  const count = Math.min(1 + state.day, 6);
  for (let i = 0; i < count; i += 1) {
    const edge = random.int(0, 3);
    let x = 0;
    let y = 0;
    if (edge === 0) { x = random.range(80, WORLD_W - 80); y = 80; }
    if (edge === 1) { x = random.range(80, WORLD_W - 80); y = WORLD_H - 80; }
    if (edge === 2) { x = 80; y = random.range(80, WORLD_H - 80); }
    if (edge === 3) { x = WORLD_W - 80; y = random.range(80, WORLD_H - 80); }
    state.wolves.push(createWolf(x, y, random));
  }
  return count;
}

export { TORCH_DURATION };
