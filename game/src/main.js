// Word Forge — the loop: scenes, input routing, the fixed-step update and the
// status line. The game itself lives in world.js; the pictures in render.js.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { addLetter, clearWord, createGame, currentWord, mulligan, removeLast, submitWord } from './world.js';
import { createAudio } from './audio.js';
import { createEmbers, draw } from './render.js';
import { createInput } from './input.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Private mode: the best score simply does not persist.
  }
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
}

window.addEventListener('resize', resize);
resize();

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed') || 0);
const seed = Number.isFinite(seedParam) && seedParam !== 0 ? seedParam : (Date.now() % 2147483647);

let game = createGame(seed);
let scene = 'title';
let best = readBest();
let hits = {};
const embers = createEmbers(seed);
const audio = createAudio();
const input = createInput(canvas);

// A screenshot scene (?shot=start|play|end&seed=N) builds its state up front
// and renders it at once, so the frame is ready when the shot is taken.
const shot = params.get('shot');
if (shot) {
  const built = setupShot(shot, seed);
  game = built.game;
  scene = built.scene;
  best = Math.max(best, built.best || 0);
}

function inside(hit, x, y) {
  return hit && x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h;
}

function handleEvents() {
  for (const event of input.takeEvents()) {
    if (event.kind === 'click') {
      const { x, y } = event;
      if (scene === 'title' && inside(hits.start, x, y)) {
        scene = 'play';
        audio.click();
      } else if (scene === 'over' && inside(hits.again, x, y)) {
        game = createGame((Date.now() % 2147483647) || 1);
        scene = 'play';
        audio.click();
      } else if (scene === 'play') {
        let done = false;
        for (const tile of hits.tiles || []) {
          if (inside(tile, x, y)) {
            const letter = game.rack[tile.index];
            if (game.used[tile.index]) {
              // Tapping a used tile pulls its letter back off the word.
              const at = game.word.lastIndexOf(letter);
              if (at >= 0) {
                game.word.splice(at, 1);
                game.used[tile.index] = false;
                audio.click();
              }
            } else if (addLetter(game, letter)) {
              audio.click();
            }
            done = true;
            break;
          }
        }
        if (done) continue;
        if (inside(hits.forge, x, y)) forge();
        else if (inside(hits.clear, x, y)) clearWord(game);
        else if (inside(hits.mulligan, x, y)) {
          if (mulligan(game)) audio.click();
        }
      }
      continue;
    }
    if (scene === 'title' && (event.kind === 'confirm' || event.kind === 'forge')) {
      scene = 'play';
      audio.click();
    } else if (scene === 'over' && (event.kind === 'confirm' || event.kind === 'forge')) {
      game = createGame((Date.now() % 2147483647) || 1);
      scene = 'play';
      audio.click();
    } else if (scene === 'play') {
      if (event.kind === 'letter') {
        if (addLetter(game, event.letter)) audio.click();
      } else if (event.kind === 'back') {
        removeLast(game);
      } else if (event.kind === 'forge') {
        forge();
      } else if (event.kind === 'mulligan') {
        if (mulligan(game)) audio.click();
      }
    }
  }
}

function forge() {
  const result = submitWord(game);
  if (!result.ok) {
    audio.error();
    return;
  }
  if (result.met) audio.demand();
  else audio.forge();
  if (result.gameOver) {
    scene = 'over';
    if (game.score > best) {
      best = game.score;
      saveBest(best);
    }
    audio.fanfare();
  }
  status.textContent = `Score ${game.score}. ${game.message}`;
}

// Debug handle for automated playthroughs: the live game and scene.
window.__wordForge = {
  get game() { return game; },
  get scene() { return scene; },
};

let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    handleEvents();
    acc -= STEP;
  }
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  hits = draw(ctx, scene, game, embers, dt, best) || {};
  status.textContent = scene === 'play'
    ? `Round ${game.round}. ${game.demand.text}. Word: ${currentWord(game) || 'none'}. Score ${game.score}.`
    : scene === 'over'
      ? `Game over. Final score ${game.score}.`
      : 'Word Forge. Press Enter to start.';
  requestAnimationFrame(frame);
}

// First frame now, so a screenshot scene is painted even before rAF spins up.
hits = draw(ctx, scene, game, embers, 0, best) || {};
requestAnimationFrame(frame);
