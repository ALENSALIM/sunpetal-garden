// main.js — boot, game loop, day flow (start / sleep / festival check).
// The game never depends on wall-clock time for state: the seeded RNG
// drives weather and pests, and ?shot= states freeze the animation clock.

import { CANVAS_W, CANVAS_H, DEFAULT_SEED } from './config.js';
import { createState } from './state.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { advanceDay } from './calendar.js';
import { applyShot } from './shots.js';
import { play } from './audio.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : DEFAULT_SEED;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = createState(seed);
state.mouse = { x: CANVAS_W / 2, y: CANVAS_H / 2 };

// Deterministic screenshot states render from the game's own code.
if (shot) applyShot(state, shot, seed);

const hooks = {
  start() {
    state.screen = 'play';
    state.started = true;
    play('sleep', state.muted);
  },
  sleep() {
    if (state.screen !== 'play') return;
    advanceDay(state);
    play('sleep', state.muted);
    if (state.screen === 'festival') {
      play('festival', state.muted);
    } else {
      state.screen = 'night';
    }
  },
  beginDay() {
    state.screen = 'play';
  },
  closeHelp() {
    state.screen = 'play';
  },
  keepGardening() {
    state.screen = 'play';
  },
};

attachInput(canvas, state, hooks);

// Exposed for playtesting (driving the game from a test harness).
window.__game = state;
window.__hooks = hooks;

let last = performance.now();

function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  if (!state.shotMode) {
    state.time += dt;
    // Prune finished cosmetic effects.
    if (state.fx.length) {
      state.fx = state.fx.filter((f) => {
        if (f.type === 'fly' && f.until !== 1e9) {
          f.p = Math.min(1, f.p + dt / 700);
        }
        return state.time < f.until;
      });
    }
  }
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
