// input.js — mouse + keyboard, tool selection, plot picking, buttons.
// Clicking a Munchbug always shoos it, whatever tool is held. The game is
// fully playable by keyboard: arrows move the plot cursor, Enter uses the
// tool on it, Space sleeps.

import { LEFT_PANEL, RIGHT_PANEL, CANVAS_W, TOOLS } from './config.js';
import { plotRect, toolButtonRect, sleepButtonRect } from './render.js';
import {
  buySeed, plantSeed, waterPlot, harvestPlot, shooBug, sellHarvest,
} from './crops.js';
import { seasonName } from './calendar.js';
import { play, ensureAudio } from './audio.js';

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

function seedRowRect(i) {
  return { x: LEFT_PANEL.x + 8, y: LEFT_PANEL.y + 36 + i * 96, w: LEFT_PANEL.w - 16, h: 88 };
}

function sellButtonRect() {
  // Mirrors render.js drawRightPanel: gy = y+40+5*34+8, by = gy+44, sy = by+82.
  const gy = RIGHT_PANEL.y + 40 + 5 * 34 + 8;
  const by = gy + 44;
  const sy = by + 82;
  return { x: RIGHT_PANEL.x + 12, y: sy, w: RIGHT_PANEL.w - 24, h: 38 };
}

const START_BUTTON = { x: CANVAS_W / 2 - 130, y: 330, w: 260, h: 56 };
const NIGHT_BUTTON = { x: 520, y: 460, w: 240, h: 48 };
const FESTIVAL_BUTTON = { x: 520, y: 420, w: 240, h: 48 };
const HELP_BUTTON = { x: 8, y: 662, w: 92, h: 44 };
const MUTE_BUTTON = { x: 108, y: 662, w: 92, h: 44 };

export function plotAt(x, y) {
  for (let i = 0; i < 24; i++) {
    if (inRect(x, y, plotRect(i))) return i;
  }
  return -1;
}

// Use the selected tool on one plot. Returns true when something happened.
export function useToolOn(state, i) {
  const plot = state.plots[i];
  if (!plot) return false;
  // A bug is always shooed first, whatever tool is held.
  if (plot.bug) {
    shooBug(state, i);
    play('pest', state.muted);
    state.toast = 'Munchbug shooed!';
    state.toastUntil = state.time + 2000;
    return true;
  }
  const tool = state.selectedTool;
  if (tool === 'seeds') {
    if (!plot.crop) {
      if (plantSeed(state, i)) {
        play('plant', state.muted);
        state.fx.push({ type: 'plip', plot: i, until: state.time + 300 });
        return true;
      }
      play('error', state.muted);
      return false;
    }
    state.toast = 'That plot is already planted.';
    state.toastUntil = state.time + 2000;
    return false;
  }
  if (tool === 'water') {
    waterPlot(state, i);
    play('water', state.muted);
    const r = plotRect(i);
    const drops = [];
    for (let d = 0; d < 8; d++) {
      drops.push({ x: r.x + 20 + d * 18, y: r.y + 12 + (d % 3) * 10, r: 2.5 });
    }
    state.fx.push({ type: 'droplets', drops, until: state.time + 600 });
    return true;
  }
  if (tool === 'harvest') {
    if (plot.crop && plot.growth >= 1) {
      const cropId = plot.crop;
      const r = plotRect(i);
      harvestPlot(state, i);
      play('harvest', state.muted);
      state.fx.push({
        type: 'fly', crop: cropId,
        fromX: r.x + r.w / 2, fromY: r.y + 30,
        toX: RIGHT_PANEL.x + 40, toY: RIGHT_PANEL.y + 60,
        p: 0, until: state.time + 700,
      });
      state.toast = `Harvested a ${cropId}! It will sell at dawn.`;
      state.toastUntil = state.time + 2500;
      return true;
    }
    state.toast = 'Nothing ripe here yet.';
    state.toastUntil = state.time + 2000;
    play('error', state.muted);
    return false;
  }
  // Bug net on a plot with no bug: nothing to shoo.
  state.toast = 'No Munchbug on this plot.';
  state.toastUntil = state.time + 2000;
  return false;
}

export function attachInput(canvas, state, hooks) {
  // hooks: { sleep(), start(), closeHelp(), beginDay(), keepGardening() }
  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  };

  canvas.addEventListener('mousemove', (e) => {
    const p = toLocal(e);
    state.mouse = p;
    canvas.style.cursor = (state.screen === 'play' && (state.selectedTool === 'water' || state.selectedTool === 'net'))
      ? 'none' : 'default';
  });

  canvas.addEventListener('click', (e) => {
    ensureAudio();
    const p = toLocal(e);
    const { x, y } = p;

    if (state.screen === 'title') {
      if (inRect(x, y, START_BUTTON)) hooks.start();
      return;
    }
    if (state.screen === 'help') {
      hooks.closeHelp();
      return;
    }
    if (state.screen === 'night') {
      if (inRect(x, y, NIGHT_BUTTON)) hooks.beginDay();
      return;
    }
    if (state.screen === 'festival') {
      if (inRect(x, y, FESTIVAL_BUTTON)) hooks.keepGardening();
      return;
    }
    if (state.screen !== 'play') return;

    // Bottom bar buttons.
    for (let i = 0; i < TOOLS.length; i++) {
      if (inRect(x, y, toolButtonRect(i))) {
        state.selectedTool = TOOLS[i].id;
        return;
      }
    }
    if (inRect(x, y, sleepButtonRect())) {
      hooks.sleep();
      return;
    }
    if (inRect(x, y, HELP_BUTTON)) {
      state.screen = 'help';
      return;
    }
    if (inRect(x, y, MUTE_BUTTON)) {
      state.muted = !state.muted;
      return;
    }

    // Seed list: click a crop row to buy one seed.
    for (let i = 0; i < 5; i++) {
      if (inRect(x, y, seedRowRect(i))) {
        const cropId = ['sunpetal', 'carrot', 'starberry', 'moonmelon', 'pumpkin'][i];
        if (buySeed(state, cropId)) play('buy', state.muted);
        else play('error', state.muted);
        return;
      }
    }

    // Sell now.
    if (inRect(x, y, sellButtonRect())) {
      const sold = sellHarvest(state, seasonName(state.day));
      if (sold.count > 0) {
        play('harvest', state.muted);
        state.toast = `Sold ${sold.count} harvests for ${sold.coins} coins.`;
      } else {
        state.toast = 'Nothing to sell yet.';
        play('error', state.muted);
      }
      state.toastUntil = state.time + 2500;
      return;
    }

    // Plots.
    const pi = plotAt(x, y);
    if (pi >= 0) {
      useToolOn(state, pi);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key;
    if (k === 'm' || k === 'M') {
      state.muted = !state.muted;
      return;
    }
    if (k === 'h' || k === 'H') {
      if (state.screen === 'play') state.screen = 'help';
      else if (state.screen === 'help') state.screen = 'play';
      return;
    }
    if (state.screen === 'title' && (k === 'Enter' || k === ' ')) {
      ensureAudio();
      hooks.start();
      return;
    }
    if (state.screen === 'night' && (k === 'Enter' || k === ' ')) {
      hooks.beginDay();
      return;
    }
    if (state.screen === 'festival' && (k === 'Enter' || k === ' ')) {
      hooks.keepGardening();
      return;
    }
    if (state.screen !== 'play') return;
    ensureAudio();
    if (k >= '1' && k <= '4') {
      state.selectedTool = TOOLS[Number(k) - 1].id;
      return;
    }
    if (k === ' ') {
      e.preventDefault();
      hooks.sleep();
      return;
    }
    if (k.startsWith('Arrow')) {
      e.preventDefault();
      if (state.cursorPlot < 0) state.cursorPlot = 0;
      else {
        const row = Math.floor(state.cursorPlot / 4);
        const col = state.cursorPlot % 4;
        if (k === 'ArrowRight') state.cursorPlot = row * 4 + Math.min(3, col + 1);
        if (k === 'ArrowLeft') state.cursorPlot = row * 4 + Math.max(0, col - 1);
        if (k === 'ArrowDown') state.cursorPlot = Math.min(23, state.cursorPlot + 4);
        if (k === 'ArrowUp') state.cursorPlot = Math.max(0, state.cursorPlot - 4);
      }
      return;
    }
    if (k === 'Enter' && state.cursorPlot >= 0) {
      useToolOn(state, state.cursorPlot);
    } else if (k === 'Enter') {
      hooks.sleep();
    }
  });
}
