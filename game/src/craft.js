// Gathering yields, recipes and building: what the survivor carries and
// what it becomes. Every craft is a choice — wood spent on a wall is wood
// not spent on a fire.
import { RECIPES, NODE_YIELD, FIRE_LIGHT, WALL_HP } from './config.js';

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id) || null;
}

export function canAfford(inv, cost) {
  for (const key of Object.keys(cost)) {
    if ((inv[key] || 0) < cost[key]) return false;
  }
  return true;
}

function pay(inv, cost) {
  for (const key of Object.keys(cost)) inv[key] -= cost[key];
}

/** What a finished gather gives, as { resource: amount }. */
export function yieldOf(node) {
  return NODE_YIELD[node.kind] || {};
}

/** Instant crafts (torch, spear): pay and apply at once. */
export function craftInstant(state, recipe, audio) {
  const inv = state.inv;
  if (!canAfford(inv, recipe.cost)) return false;
  if (recipe.max > 0 && recipe.id === 'spear' && state.player.hasSpear) return false;
  pay(inv, recipe.cost);
  if (recipe.id === 'torch') {
    state.player.torchTime = 60;
    inv.torch = (inv.torch || 0) + 1;
    state.addFloater(state.player.x, state.player.y - 30, 'Obor menyala!', '#ffb347');
  } else if (recipe.id === 'spear') {
    state.player.hasSpear = true;
    state.player.tool = 'spear';
    state.addFloater(state.player.x, state.player.y - 30, 'Tombak dibuat!', '#ffd166');
  }
  audio.craft();
  return true;
}

/** Place-mode crafts (campfire, wall): pay when the ghost is set down. */
export function placeBuilding(state, recipe, x, y, audio) {
  const inv = state.inv;
  if (!canAfford(inv, recipe.cost)) return false;
  if (recipe.id === 'fire' && state.fires.length >= recipe.max) return false;
  if (recipe.id === 'wall' && state.walls.length >= recipe.max) return false;
  // Keep buildings out of the lake and off each other.
  const dx = x - state.world.lake.x;
  const dy = y - state.world.lake.y;
  if ((dx / state.world.lake.rx) ** 2 + (dy / state.world.lake.ry) ** 2 < 1.1) return false;
  for (const fire of state.fires) {
    if ((fire.x - x) ** 2 + (fire.y - y) ** 2 < 70 * 70) return false;
  }
  for (const wall of state.walls) {
    if ((wall.x - x) ** 2 + (wall.y - y) ** 2 < 56 * 56) return false;
  }
  pay(inv, recipe.cost);
  if (recipe.id === 'fire') {
    state.fires.push({ x, y, lit: true, flame: 0 });
    state.addFloater(x, y - 30, 'Api unggun menyala!', '#ffb347');
    audio.fire();
  } else {
    state.walls.push({ x, y, hp: WALL_HP });
    state.addFloater(x, y - 30, 'Dinding dibangun!', '#e8b04b');
  }
  audio.craft();
  return true;
}

/** Eat from the pack: berries are safe, raw meat is a gamble. */
export function eatFood(state, audio) {
  const inv = state.inv;
  const player = state.player;
  if (inv.berry > 0 && player.hunger < 100) {
    inv.berry -= 1;
    player.hunger = Math.min(100, player.hunger + 25);
    state.addFloater(player.x, player.y - 30, '+25 lapar', '#9be15d');
    audio.eat();
    return true;
  }
  if (inv.meat > 0 && player.hunger < 100) {
    inv.meat -= 1;
    player.hunger = Math.min(100, player.hunger + 30);
    player.hp = Math.max(1, player.hp - 5);
    state.addFloater(player.x, player.y - 30, '+30 lapar, -5 HP', '#ff9d76');
    audio.eat();
    return true;
  }
  return false;
}
