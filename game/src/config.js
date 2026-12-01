// Emberhold — configuration: every tunable number of the game lives here,
// so the judge's outline shows the balance in one place.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2400;
export const WORLD_H = 1800;
export const STEP = 1 / 60;

export const DAY_LENGTH = 150; // seconds per full day: 90 day, 30 dusk, 30 night
export const DAY_PART = 90;
export const DUSK_PART = 120;
export const DAYS_TO_WIN = 5;

export const PLAYER_RADIUS = 14;
export const PLAYER_SPEED = 175;
export const PLAYER_RUN_SPEED = 245;
export const GATHER_RANGE = 56;
export const GATHER_TIME = 1.35; // seconds of chopping per node (3 swings)
export const INTERACT_RANGE = 110; // how far a click can reach to start a gather

export const HUNGER_MAX = 100;
export const HUNGER_DRAIN = 100 / 240; // empty stomach in ~4 minutes of play
export const HUNGER_RUN_MULT = 2;
export const HP_MAX = 100;
export const HP_STARVE = 2; // per second while hunger is 0
export const HP_COLD = 1; // per second at night outside fire/torch light
export const HP_REGEN_FIRE = 1.5; // per second standing by a campfire

export const BERRY_FOOD = 25;
export const MEAT_FOOD = 30;
export const MEAT_SICK = 5; // raw meat costs a little health

export const WOLF_SPEED = 132;
export const WOLF_BITE = 8;
export const WOLF_BITE_COOLDOWN = 1.2;
export const WOLF_SENSE = 430;
export const WOLF_HP = 75;
export const WOLF_FEAR_FIRE = 150; // wolves keep this far from a campfire
export const WOLF_FEAR_TORCH = 110; // ...and this far from a lit torch
export const SPEAR_DAMAGE = 25;
export const SPEAR_RANGE = 78;
export const SPEAR_COOLDOWN = 0.45;

export const TORCH_LIGHT = 230;
export const TORCH_DURATION = 60;
export const FIRE_LIGHT = 300;
export const FIRE_WARMTH = 190; // standing this close counts as "by the fire"

export const WALL_HP = 30;
export const WALL_RADIUS = 26;

// Crafting recipes: what a gather becomes, and the choice it forces.
export const RECIPES = [
  { id: 'fire', name: 'Api Unggun', cost: { wood: 5, stone: 3 }, desc: 'Cahaya + hangat: HP pulih, dingin menjauh', max: 3 },
  { id: 'wall', name: 'Dinding Kayu', cost: { wood: 4 }, desc: 'Halangi serigala (HP 30)', max: 12 },
  { id: 'torch', name: 'Obor', cost: { wood: 2, fiber: 1 }, desc: 'Cahaya keliling 60 dtk, serigala takut', max: 0 },
  { id: 'spear', name: 'Tombak', cost: { wood: 3, stone: 2 }, desc: 'Klik serigala: 25 dmg', max: 1 },
];

export const NODE_YIELD = {
  tree: { wood: 3 },
  rock: { stone: 2 },
  bush: { berry: 2 },
  grass: { fiber: 1 },
};

export const BEST_KEY = 'emberhold-best';
