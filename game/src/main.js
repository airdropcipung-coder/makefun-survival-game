// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The survivor moves
// between five screens: title, play, paused, game over and win.
//
// ?seed=N fixes the vale. ?shot=day|night|build|title (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createGame, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER, SCREEN_WIN } from './game.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(seed);
window.__game = game; // playtest hook: lets a test drive and inspect the live state
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game.state, scene.screen, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    game.reset();
    game.state.screen = SCREEN_PLAY;
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.startFireLoop();
    announce('Bermain. Kumpulkan kayu dan batu sebelum malam.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    if (game.state.score > best) {
      best = game.state.score;
      saveBest(best);
    }
    announce(won ? `Kamu bertahan! Skor ${game.state.score}.` : `Gugur di hari ${game.state.day}. Skor ${game.state.score}.`);
    if (won) audio.win();
  }

  function handleActions() {
    const actions = input.takeActions();
    input.putBack(actions & ~(ACTION_CONFIRM | ACTION_PAUSE));
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) {
      audio.unlock();
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      game.state.screen = SCREEN_PAUSED;
      announce('Jeda.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      game.state.screen = SCREEN_PLAY;
      announce('Bermain.');
    }
    if (input.mouse.clicked && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) {
      // A canvas click also starts the game; consume it so it is not a gather.
      input.takeClick();
      audio.unlock();
      startGame();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      game.state.screen = SCREEN_TITLE;
      while (accumulator >= STEP) {
        game.step(STEP, input, audio);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_PLAY) {
      game.state.screen = SCREEN_PLAY;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        game.step(STEP, input, audio);
        accumulator -= STEP;
        if (game.state.screen === SCREEN_OVER) endGame(false);
        else if (game.state.screen === SCREEN_WIN) endGame(true);
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(game.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting wolves hunt unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      game.state.screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'm' || event.key === 'M') audio.toggleMute();
  });

  announce('Emberhold. Tekan Enter atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
