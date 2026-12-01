// shots.js — deterministic screenshot states.
// Reads ?shot=<name>&seed=<n> and sets a fixed game state (seeded) so each
// screenshot is a reproducible render of the game's own code. In shot mode
// the animation clock is frozen, so the render is identical every time.

import { forecastFor } from './calendar.js';
import { plotRect } from './render.js';
import { RIGHT_PANEL } from './config.js';

function setDay(state, day, weather) {
  state.day = day;
  state.weather = weather;
  state.forecast = forecastFor(state.seed, day);
  state.screen = 'play';
  state.started = true;
}

function setPlot(state, i, crop, growth, moisture, extra = {}) {
  const p = state.plots[i];
  p.crop = crop;
  p.growth = growth;
  p.moisture = moisture;
  Object.assign(p, extra);
}

function dropletsOver(i, count = 8) {
  const r = plotRect(i);
  const drops = [];
  for (let d = 0; d < count; d++) {
    drops.push({ x: r.x + 20 + d * 18, y: r.y + 12 + (d % 3) * 10, r: 2.5 });
  }
  return { type: 'droplets', drops, until: 1e9 };
}

export function applyShot(state, name, seed) {
  state.seed = seed;
  state.shotMode = { name, seed };
  state.time = 900; // frozen clock: sparkles, waddle and clouds hold still
  state.fx = [];
  state.fakeCursor = null;

  if (name === 'cover') {
    // Spring Day 3, sunny: every growth stage visible, Pip with the can,
    // both inventories populated, calendar on screen.
    setDay(state, 3, 'sunny');
    state.coins = 120;
    state.totalEarned = 120;
    state.seeds = { sunpetal: 3, carrot: 2, starberry: 2, moonmelon: 1, pumpkin: 1 };
    state.harvested = { sunpetal: 4, carrot: 2, starberry: 0, moonmelon: 0, pumpkin: 0 };
    state.totalHarvested = 6;
    state.selectedCrop = 'starberry';
    state.selectedTool = 'water';
    const layout = [
      ['sunpetal', 0.05, 70], ['sunpetal', 0.3, 75], ['carrot', 0.55, 65], ['starberry', 0.8, 80],
      ['moonmelon', 0.55, 70], ['pumpkin', 0.3, 60], ['sunpetal', 1, 85], ['carrot', 0.8, 75],
      ['starberry', 1, 80], ['moonmelon', 0.8, 70], ['carrot', 1, 85], ['pumpkin', 0.55, 65],
      ['sunpetal', 0.55, 70], ['carrot', 0.05, 60], ['starberry', 0.3, 75], ['moonmelon', 0.05, 65],
      ['pumpkin', 0.8, 70, { rich: true }], ['sunpetal', 0.8, 80], ['carrot', 0.55, 70], ['starberry', 0.55, 75],
      ['moonmelon', 1, 85], ['pumpkin', 1, 80], ['sunpetal', 0.3, 65], ['carrot', 0.3, 70],
    ];
    layout.forEach(([crop, growth, moisture, extra], i) => setPlot(state, i, crop, growth, moisture, extra || {}));
    const r = plotRect(6);
    state.fakeCursor = { type: 'can', x: r.x + r.w / 2, y: r.y + 10 };
    state.fx.push(dropletsOver(6));
  } else if (name === 'watering') {
    // Water tool active: can cursor, droplets, full moisture bars, one
    // thirsty crop perking up.
    setDay(state, 6, 'sunny');
    state.coins = 85;
    state.totalEarned = 85;
    state.seeds = { sunpetal: 2, carrot: 2, starberry: 1, moonmelon: 1, pumpkin: 0 };
    state.harvested = { sunpetal: 1, carrot: 1, starberry: 0, moonmelon: 0, pumpkin: 0 };
    state.totalHarvested = 2;
    state.selectedCrop = 'sunpetal';
    state.selectedTool = 'water';
    const layout = [
      ['sunpetal', 0.6, 100], ['carrot', 0.5, 100], ['starberry', 0.4, 100], ['moonmelon', 0.35, 100],
      ['sunpetal', 1, 100], ['carrot', 0.7, 100], ['starberry', 0.6, 100], ['pumpkin', 0.4, 100],
      ['moonmelon', 0.5, 100], ['pumpkin', 0.55, 100], ['carrot', 0.8, 100], ['starberry', 0.75, 100],
      ['sunpetal', 0.45, 15, { thirsty: true }], ['carrot', 0.3, 100], ['moonmelon', 0.25, 100], ['pumpkin', 0.3, 100],
      [null, 0, 100], [null, 0, 90], ['sunpetal', 0.2, 100], ['carrot', 0.15, 100],
      ['starberry', 0.2, 100], ['moonmelon', 0.15, 100], ['pumpkin', 0.1, 100], ['sunpetal', 0.1, 100],
    ];
    layout.forEach(([crop, growth, moisture, extra], i) => {
      if (crop) setPlot(state, i, crop, growth, moisture, extra || {});
      else state.plots[i].moisture = moisture;
    });
    const r = plotRect(12);
    state.fakeCursor = { type: 'can', x: r.x + r.w / 2, y: r.y + 8 };
    state.fx.push(dropletsOver(12));
    state.fx.push(dropletsOver(4));
  } else if (name === 'harvest') {
    // Several ripe crops glowing, one mid-harvest flying to the basket,
    // harvest counts high, coins ~300, festival bar part-filled.
    setDay(state, 9, 'sunny');
    state.coins = 300;
    state.totalEarned = 310;
    state.seeds = { sunpetal: 2, carrot: 1, starberry: 2, moonmelon: 1, pumpkin: 1 };
    state.harvested = { sunpetal: 8, carrot: 6, starberry: 5, moonmelon: 2, pumpkin: 0 };
    state.totalHarvested = 21;
    state.selectedCrop = 'sunpetal';
    state.selectedTool = 'harvest';
    const layout = [
      ['sunpetal', 1, 80], ['carrot', 1, 75], ['starberry', 0.9, 80], ['moonmelon', 0.85, 70],
      ['pumpkin', 0.9, 65], ['sunpetal', 1, 85], ['carrot', 0.6, 75], ['starberry', 1, 80],
      ['moonmelon', 1, 70], ['pumpkin', 0.7, 65], ['carrot', 1, 85], ['starberry', 0.5, 75],
      ['sunpetal', 0.7, 70], ['carrot', 0.4, 60], ['moonmelon', 0.6, 70], ['pumpkin', 0.5, 65],
      ['starberry', 0.75, 75, { rich: true }], ['sunpetal', 0.5, 80], ['carrot', 0.35, 70], ['moonmelon', 0.4, 70],
      ['pumpkin', 0.6, 65], ['sunpetal', 0.3, 70], ['carrot', 0.2, 65], ['starberry', 0.3, 75],
    ];
    layout.forEach(([crop, growth, moisture, extra], i) => setPlot(state, i, crop, growth, moisture, extra || {}));
    // One moonmelon mid-harvest, flying from Bed 3 across the garden
    // to the harvest basket (clearly visible mid-flight).
    const r = plotRect(8);
    state.fx.push({
      type: 'fly', crop: 'moonmelon',
      fromX: r.x + r.w / 2, fromY: r.y + 30,
      toX: RIGHT_PANEL.x + 40, toY: RIGHT_PANEL.y + 60,
      p: 0.5, until: 1e9,
    });
  } else if (name === 'autumn') {
    // Autumn Day 20, russet palette: Ember Pumpkins and Moonmelons ripe,
    // a Munchbug on a plot with the net cursor.
    setDay(state, 20, 'cloudy');
    state.coins = 210;
    state.totalEarned = 240;
    state.seeds = { sunpetal: 1, carrot: 2, starberry: 1, moonmelon: 2, pumpkin: 3 };
    state.harvested = { sunpetal: 3, carrot: 4, starberry: 2, moonmelon: 1, pumpkin: 1 };
    state.totalHarvested = 11;
    state.selectedCrop = 'pumpkin';
    state.selectedTool = 'net';
    const layout = [
      ['pumpkin', 1, 70], ['moonmelon', 1, 75], ['pumpkin', 0.9, 65], ['moonmelon', 0.8, 70],
      ['carrot', 0.7, 60], ['starberry', 0.85, 65], ['pumpkin', 1, 70, { bug: true, bugDays: 1 }], ['moonmelon', 0.6, 75],
      ['sunpetal', 0.8, 60], ['pumpkin', 0.75, 65], ['moonmelon', 1, 70], ['carrot', 0.9, 60],
      ['starberry', 0.6, 65], ['pumpkin', 0.5, 60], ['moonmelon', 0.45, 70], ['carrot', 0.3, 60],
      ['pumpkin', 0.35, 65], ['sunpetal', 0.4, 60], ['starberry', 0.25, 65], ['moonmelon', 0.2, 70],
      ['carrot', 0.15, 60], ['pumpkin', 0.2, 65], ['sunpetal', 0.1, 60], [null, 0, 55],
    ];
    layout.forEach(([crop, growth, moisture, extra], i) => {
      if (crop) setPlot(state, i, crop, growth, moisture, extra || {});
      else state.plots[i].moisture = moisture;
    });
    const r = plotRect(6);
    state.fakeCursor = { type: 'net', x: r.x + r.w - 30, y: r.y + 26 };
    state.toast = 'A Munchbug appeared on Bed 2!';
    state.toastUntil = 1e9;
  }
}
