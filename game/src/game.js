// Emberhold's heart: the day-night clock, the screens, clicks that gather,
// craft and build, and the score. One step is 1/60 s of survival.
import {
  STEP, DAY_LENGTH, DAY_PART, DUSK_PART, DAYS_TO_WIN, VIEW_W, VIEW_H,
  GATHER_RANGE, INTERACT_RANGE, GATHER_TIME, BEST_KEY, RECIPES,
} from './config.js';
import { createRandom } from './random.js';
import { generateWorld, regrowMorning, nearestNode, inLake } from './world.js';
import { createPlayer, updatePlayer, updateWolf, spearAttack, spawnNightWolves, playerNearFire } from './entities.js';
import { yieldOf, craftInstant, placeBuilding, eatFood, recipeById, canAfford } from './craft.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER, SCREEN_WIN, craftPanelRects } from './render.js';

export { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER, SCREEN_WIN };

export function createGame(seed) {
  const random = createRandom(seed);
  const world = generateWorld(random);
  const state = {
    seed,
    time: 0,
    dayTime: 20, // morning light on a fresh world
    day: 1,
    phase: 'day',
    screen: SCREEN_TITLE,
    world,
    player: createPlayer(1200, 900),
    inv: { wood: 0, stone: 0, berry: 2, fiber: 0, meat: 0, torch: 0 },
    fires: [],
    walls: [],
    wolves: [],
    floaters: [],
    particles: [],
    weather: { rain: false, snow: false },
    score: 0,
    kills: 0,
    gathered: { wood: 0, stone: 0, berry: 0, fiber: 0 },
    message: '',
    messageT: 0,
    objective: 'Kumpulkan kayu dan batu — bangun api sebelum malam',
    craftOpen: false,
    placeMode: null,
    cold: false,
    cam: { x: 0, y: 0 },
    mouseWorld: { x: 1200, y: 900 },
    best: 0,
    nightAnnounced: false,
    won: false,
  };

  function addFloater(x, y, text, color) {
    state.floaters.push({ x, y, text, color: color || '#fff', life: 1.4 });
  }
  function burst(x, y, color, n) {
    for (let i = 0; i < n; i += 1) {
      const a = random.next() * 6.283;
      const sp = 40 + random.next() * 90;
      state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5, max: 0.5, size: 2 + random.next() * 3, color });
    }
  }
  state.addFloater = addFloater;
  state.burst = burst;

  function say(text, seconds) {
    state.message = text;
    state.messageT = seconds || 3;
  }

  function computeScore() {
    const g = state.gathered;
    state.score = (state.day - 1) * 1000 + (g.wood + g.stone + g.berry + g.fiber) * 10 + state.kills * 50
      + Math.max(0, Math.ceil(state.player.hp)) * 5 + Math.ceil(state.player.hunger) * 2;
  }

  function updatePhase() {
    const t = state.dayTime;
    const phase = t < DAY_PART ? 'day' : t < DUSK_PART ? 'dusk' : 'night';
    if (phase !== state.phase) {
      state.phase = phase;
      if (phase === 'dusk') say('🌇 Senja — malam segera tiba. Kembali ke api!');
      if (phase === 'night') {
        const n = spawnNightWolves(state, random);
        say(`🌙 Malam hari ${state.day}: ${n} serigala keluar berburu!`);
        state.objective = 'Tetap di dekat api — jangan biarkan dingin dan serigala menang';
      }
      if (phase === 'day') {
        state.objective = 'Kumpulkan kayu dan batu — bangun api sebelum malam';
      }
    }
  }

  function newDay() {
    state.day += 1;
    state.dayTime = 0;
    state.phase = 'day';
    if (state.wolves.length > 0) say('☀ Fajar — serigala mundur ke hutan.', 3);
    state.wolves = [];
    regrowMorning(world);
    state.weather.rain = random.next() < 0.25;
    state.weather.snow = state.day >= 4 && random.next() < 0.6;
    if (state.day > DAYS_TO_WIN) {
      state.screen = SCREEN_WIN;
      state.won = true;
      computeScore();
      return;
    }
    say(`☀ Hari ${state.day} — semak beri tumbuh lagi${state.weather.rain ? ' · hujan turun' : ''}${state.weather.snow ? ' · salju turun' : ''}`, 4);
  }

  function finishGather(node) {
    const yields = yieldOf(node);
    for (const key of Object.keys(yields)) {
      state.inv[key] += yields[key];
      state.gathered[key] += yields[key];
      const label = key === 'wood' ? 'kayu' : key === 'stone' ? 'batu' : key === 'berry' ? 'buah' : 'serat';
      addFloater(node.x, node.y - 34, `+${yields[key]} ${label}`, '#ffd166');
    }
    burst(node.x, node.y - 10, '#cfe8c9', 10);
    node.amount -= 1;
    if (node.amount <= 0) node.alive = false;
    state.player.gatherTarget = null;
    state.player.gatherProgress = 0;
  }

  function updateGather(dt, audio) {
    const player = state.player;
    const target = player.gatherTarget;
    if (!target || !target.alive) {
      player.gatherTarget = null;
      player.gatherProgress = 0;
      return;
    }
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > GATHER_RANGE) {
      // Walk up to it; the move below happens in updatePlayer via input — so
      // steer by pretending the player walks toward the node.
      player.x += (dx / dist) * 175 * dt;
      player.y += (dy / dist) * 175 * dt;
      player.moving = true;
      player.bob += dt * 10;
      return;
    }
    player.gatherProgress += dt;
    player.swing = 0.3;
    if (player.gatherProgress >= GATHER_TIME / 3 && !target.swung1) {
      target.swung1 = true;
      audio.chop();
      burst(target.x, target.y - 10, '#d9a05b', 5);
    }
    if (player.gatherProgress >= (GATHER_TIME * 2) / 3 && !target.swung2) {
      target.swung2 = true;
      audio.chop();
      burst(target.x, target.y - 10, '#d9a05b', 5);
    }
    if (player.gatherProgress >= GATHER_TIME) {
      target.swung1 = false;
      target.swung2 = false;
      audio.pickup();
      finishGather(target);
    }
  }

  function pointIn(rect, x, y) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  /** A click in the world: gather a node, spear a wolf, or set down a building. */
  function handleWorldClick(mx, my, audio) {
    const player = state.player;
    const wx = mx + state.cam.x;
    const wy = my + state.cam.y;
    state.mouseWorld = { x: wx, y: wy };
    if (state.placeMode) {
      const recipe = recipeById(state.placeMode);
      if (placeBuilding(state, recipe, wx, wy, audio)) {
        say(recipe.id === 'fire' ? 'Api unggun menyala — hangat dan terang!' : 'Dinding berdiri — serigala harus menggigitnya dulu.');
      } else {
        say('Tidak bisa dibangun di sini.');
      }
      return;
    }
    // Wolf first: a spear click is an attack, not a walk order.
    let wolf = null;
    let wolfDist = 90;
    for (const w of state.wolves) {
      if (w.state === 'dead') continue;
      const d = Math.hypot(w.x - wx, w.y - wy);
      if (d < wolfDist) { wolfDist = d; wolf = w; }
    }
    if (wolf && player.hasSpear) {
      spearAttack(state, audio);
      return;
    }
    const node = nearestNode(world, wx, wy, INTERACT_RANGE);
    if (node) {
      player.gatherTarget = node;
      player.gatherProgress = 0;
      return;
    }
    // Otherwise: walk toward the click (set a short-lived move target).
    player.gatherTarget = null;
    player.moveTarget = { x: wx, y: wy };
  }

  function handleClick(mx, my, audio) {
    const { toggle, rows } = craftPanelRects(state);
    if (pointIn(toggle, mx, my)) {
      state.craftOpen = !state.craftOpen;
      if (!state.craftOpen) state.placeMode = null;
      audio.pickup();
      return;
    }
    if (state.craftOpen) {
      for (const { recipe, rect } of rows) {
        if (!pointIn(rect, mx, my)) continue;
        if (recipe.id === 'fire' || recipe.id === 'wall') {
          if (canAfford(state.inv, recipe.cost)) {
            state.placeMode = recipe.id;
            state.craftOpen = false;
            say('Pilih tempat di tanah, lalu klik.');
          } else say('Resource kurang!');
        } else {
          if (craftInstant(state, recipe, audio)) say(`${recipe.name} selesai!`);
          else say('Resource kurang!');
        }
        return;
      }
    }
    if (state.screen === SCREEN_PLAY) handleWorldClick(mx, my, audio);
  }

  function step(dt, input, audio) {
    state.time += dt;
    if (state.messageT > 0) state.messageT -= dt;
    for (const f of state.floaters) {
      f.life -= dt;
      f.y -= 22 * dt;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);
    for (const p of state.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    if (state.screen !== SCREEN_PLAY) return;

    state.dayTime += dt;
    if (state.dayTime >= DAY_LENGTH) newDay();
    if (state.screen !== SCREEN_PLAY) return; // newDay may have won the game
    updatePhase();

    // Mouse position in world coordinates, for the place-mode ghost.
    state.mouseWorld = { x: input.mouse.x + state.cam.x, y: input.mouse.y + state.cam.y };

    const toolKey = input.toolKey();
    if (toolKey === 'axe') state.player.tool = 'axe';
    if (toolKey === 'spear' && state.player.hasSpear) state.player.tool = 'spear';
    if (toolKey === 'torch') state.player.tool = 'torch';

    // Click-to-walk target from an empty click.
    const player = state.player;
    if (player.moveTarget) {
      const dx = player.moveTarget.x - player.x;
      const dy = player.moveTarget.y - player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 12) player.moveTarget = null;
      else {
        player.x += (dx / dist) * 175 * dt;
        player.y += (dy / dist) * 175 * dt;
        player.moving = true;
        player.bob += dt * 10;
      }
    }

    if (input.takeClick()) handleClick(input.mouse.x, input.mouse.y, audio);
    if (input.takeRightClick()) state.placeMode = null;
    const actions = input.takeActions();
    if (actions & 4) {
      state.craftOpen = !state.craftOpen;
      if (!state.craftOpen) state.placeMode = null;
    }
    if (actions & 8) eatFood(state, audio);

    updatePlayer(state, input, dt);
    updateGather(dt, audio);
    for (const wolf of state.wolves) updateWolf(state, wolf, dt, audio);
    state.wolves = state.wolves.filter((w) => w.state !== 'dead');
    for (const wall of state.walls) {
      if (wall.hp <= 0) {
        burst(wall.x, wall.y, '#8a5a2b', 12);
        addFloater(wall.x, wall.y - 24, 'Dinding roboh!', '#ff6b5e');
      }
    }
    state.walls = state.walls.filter((w) => w.hp > 0);

    if (player.hp <= 0) {
      player.hp = 0;
      state.screen = SCREEN_OVER;
      computeScore();
      audio.lose();
      return;
    }
    if (state.screen === SCREEN_PLAY) computeScore();
  }

  function reset() {
    const fresh = createGame(seed).state;
    // Copy the fresh state's fields onto the live object (the step closure
    // holds this object), except the two helpers, which already close over it.
    for (const key of Object.keys(fresh)) {
      if (key === 'addFloater' || key === 'burst') continue;
      state[key] = fresh[key];
    }
  }

  return { state, step, reset, say, computeScore };
}
