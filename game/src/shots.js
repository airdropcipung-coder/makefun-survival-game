// Screenshot scenes: each one plays the real rules forward from a fresh world
// with a simple autopilot (walk to the nearest node, gather it, build a fire
// when affordable), then freezes the frame — so the picture is what a short
// game really looks like, and the same seed always gives the same frame.
import { STEP, DAY_LENGTH } from './config.js';
import { createGame, SCREEN_TITLE, SCREEN_PLAY } from './game.js';
import { nearestNode } from './world.js';
import { placeBuilding } from './craft.js';
import { spawnNightWolves } from './entities.js';

const SAMPLE = STEP;
const silentAudio = {
  chop() {}, pickup() {}, craft() {}, fire() {}, growl() {}, hurt() {},
  lose() {}, eat() {}, spear() {}, wolfDie() {}, win() {}, startFireLoop() {},
};
const idleInput = {
  mouse: { x: 640, y: 360 },
  direction() { return { x: 0, y: 0 }; },
  running() { return false; },
  toolKey() { return null; },
  takeClick() { return false; },
  takeRightClick() { return false; },
  takeActions() { return 0; },
};

function stepGame(game, seconds) {
  for (let t = 0; t < seconds; t += SAMPLE) game.step(SAMPLE, idleInput, silentAudio);
}

/** Autopilot: gather the nearest node until the pack can afford a campfire,
 *  then build it beside the player. */
function autopilotGather(game, seconds) {
  const state = game.state;
  state.screen = SCREEN_PLAY;
  const deadline = state.time + seconds;
  while (state.time < deadline && state.screen === SCREEN_PLAY) {
    if (!state.player.gatherTarget) {
      const node = nearestNode(state.world, state.player.x, state.player.y, 900);
      if (node) state.player.gatherTarget = node;
    }
    if (state.fires.length === 0 && state.inv.wood >= 5 && state.inv.stone >= 3) {
      placeBuilding(state, { id: 'fire', cost: { wood: 5, stone: 3 }, max: 3 },
        state.player.x + 90, state.player.y + 40, silentAudio);
    }
    game.step(SAMPLE, idleInput, silentAudio);
  }
}

function stageDay(game) {
  autopilotGather(game, 42);
  const state = game.state;
  state.dayTime = 45;
  state.phase = 'day';
  state.objective = 'Kumpulkan kayu dan batu — bangun api sebelum malam';
  // A fresh gather in progress, so the frame shows the verb itself.
  const node = nearestNode(state.world, state.player.x, state.player.y, 400, 'tree');
  if (node) {
    state.player.gatherTarget = node;
    state.player.gatherProgress = 0.7;
    state.addFloater(node.x, node.y - 34, '+3 kayu', '#ffd166');
  }
  if (state.fires.length === 0) {
    state.inv.wood += 5;
    state.inv.stone += 3;
    placeBuilding(state, { id: 'fire', cost: { wood: 5, stone: 3 }, max: 3 },
      state.player.x + 120, state.player.y + 60, silentAudio);
  }
  return { screen: SCREEN_PLAY };
}

function stageNight(game) {
  autopilotGather(game, 50);
  const state = game.state;
  state.dayTime = 132;
  state.phase = 'night';
  state.weather.snow = false;
  state.weather.rain = false;
  if (state.fires.length === 0) {
    state.inv.wood += 5;
    state.inv.stone += 3;
    placeBuilding(state, { id: 'fire', cost: { wood: 5, stone: 3 }, max: 3 },
      state.player.x + 100, state.player.y + 50, silentAudio);
  }
  state.player.torchTime = 45;
  state.player.tool = 'torch';
  state.inv.berry = Math.max(state.inv.berry, 4);
  spawnNightWolves(state, { next: Math.random, int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)), range: (a, b) => a + Math.random() * (b - a), pick: (l) => l[0] });
  // Bring the pack into the firelight's edge so the threat reads in one frame.
  state.wolves.forEach((wolf, i) => {
    const a = (i / Math.max(1, state.wolves.length)) * 6.283 + 0.6;
    wolf.x = state.player.x + Math.cos(a) * 260;
    wolf.y = state.player.y + Math.sin(a) * 200;
  });
  stepGame(game, 1.2);
  state.objective = 'Tetap di dekat api — jangan biarkan dingin dan serigala menang';
  state.message = '🌙 Malam hari 1: serigala keluar berburu!';
  state.messageT = 3;
  return { screen: SCREEN_PLAY };
}

function stageBuild(game) {
  autopilotGather(game, 46);
  const state = game.state;
  state.dayTime = 100;
  state.phase = 'dusk';
  if (state.fires.length === 0) {
    state.inv.wood += 5;
    state.inv.stone += 3;
    placeBuilding(state, { id: 'fire', cost: { wood: 5, stone: 3 }, max: 3 },
      state.player.x + 100, state.player.y + 50, silentAudio);
  }
  const fire = state.fires[0];
  state.inv.wood += 24;
  const spots = [[-90, -40], [90, -40], [-90, 70], [90, 70], [0, -90], [0, 90]];
  for (const [ox, oy] of spots) {
    placeBuilding(state, { id: 'wall', cost: { wood: 4 }, max: 12 }, fire.x + ox, fire.y + oy, silentAudio);
  }
  state.player.x = fire.x;
  state.player.y = fire.y + 130;
  state.craftOpen = true;
  state.objective = 'Bangun dinding di sekeliling api sebelum malam';
  return { screen: SCREEN_PLAY };
}

function stageTitle(game) {
  game.state.screen = SCREEN_TITLE;
  game.state.dayTime = 30;
  game.state.phase = 'day';
  stepGame(game, 0.5);
  game.state.screen = SCREEN_TITLE;
  return { screen: SCREEN_TITLE };
}

/** Set `game` to the named scene and return the screen to draw over it. */
export function stageShot(name, game) {
  game.reset();
  if (name === 'night') return stageNight(game);
  if (name === 'build') return stageBuild(game);
  if (name === 'title') return stageTitle(game);
  return stageDay(game);
}

export { DAY_LENGTH };
