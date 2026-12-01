// render.js — all canvas drawing: beds, plants per stage, Pip, HUD,
// calendar, panels, overlays. Everything is drawn in code; nothing is
// fetched. The garden beds are the hero — panels stay flat and muted.

import {
  CANVAS_W, CANVAS_H, TOP_BAR_H, BOTTOM_BAR_Y, LEFT_PANEL, RIGHT_PANEL,
  GARDEN, BEDS, PLOTS_PER_BED, CROPS, cropById, TOOLS, FESTIVAL_GOAL,
} from './config.js';
import { seasonForDay, seasonName, yearDay, weatherLabel } from './calendar.js';
import { stageOf, isRipe } from './crops.js';
import { drawPip, drawWell, drawCanCursor, drawNetCursor } from './gardener.js';

// ---- geometry (shared with input.js) ----
export const BED = { x: 226, w: 754, h: 84, gap: 8, y0: 80 };
export const PLOT = { w: 177, h: 72, gap: 10, pad: 8 };

export function plotRect(i) {
  const bed = Math.floor(i / PLOTS_PER_BED);
  const col = i % PLOTS_PER_BED;
  return {
    x: BED.x + PLOT.pad + col * (PLOT.w + PLOT.gap),
    y: BED.y0 + bed * (BED.h + BED.gap) + 6,
    w: PLOT.w,
    h: PLOT.h,
    bed,
    col,
  };
}

export function pipPos() {
  return { x: 1022, y: 224 };
}

export function wellPos() {
  return { x: 1022, y: 580 };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 'normal') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

// ---- weather icons ----
export function drawWeatherIcon(ctx, kind, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 24, s / 24);
  ctx.lineWidth = 2;
  if (kind === 'sunny') {
    ctx.strokeStyle = '#e8a100';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.stroke();
    }
    ctx.fillStyle = '#f2b705';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'cloudy' || kind === 'rainy') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#c8d4dc';
    ctx.beginPath();
    ctx.arc(-6, 2, 6, 0, Math.PI * 2);
    ctx.arc(0, -3, 7, 0, Math.PI * 2);
    ctx.arc(6, 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (kind === 'rainy') {
      ctx.strokeStyle = '#5d9ec9';
      ctx.beginPath();
      ctx.moveTo(-7, 10);
      ctx.lineTo(-9, 15);
      ctx.moveTo(0, 10);
      ctx.lineTo(-2, 15);
      ctx.moveTo(7, 10);
      ctx.lineTo(5, 15);
      ctx.stroke();
    }
  } else if (kind === 'windy') {
    ctx.strokeStyle = '#8fb8c9';
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.quadraticCurveTo(0, -10, 8, -6);
    ctx.moveTo(-12, 0);
    ctx.quadraticCurveTo(0, -4, 12, 0);
    ctx.moveTo(-8, 6);
    ctx.quadraticCurveTo(0, 2, 6, 6);
    ctx.stroke();
  }
  ctx.restore();
}

// ---- plants: a distinct silhouette + colour per crop per stage ----
export function drawPlant(ctx, crop, stage, cx, cy, s, time, seed) {
  const wig = Math.sin(time / 240 + seed) * 1.2;
  ctx.save();
  ctx.translate(cx + wig, cy);
  ctx.scale(s, s);
  const leaf = '#4d9e3f';
  const leaf2 = '#6fbf4a';
  const stem = '#3f8a33';
  if (stage === 0) {
    // Seed: a small brown dot nestled in the soil.
    ctx.fillStyle = '#6b4a2a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6a3b';
    ctx.beginPath();
    ctx.ellipse(-1, -1, 2, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 1) {
    // Sprout: two small leaves.
    ctx.strokeStyle = stem;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(0, -6);
    ctx.stroke();
    ctx.fillStyle = leaf2;
    ctx.beginPath();
    ctx.ellipse(-5, -6, 6, 3, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(5, -6, 6, 3, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 2) {
    // Leafy: stem + leaves.
    ctx.strokeStyle = stem;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -14);
    ctx.stroke();
    ctx.fillStyle = leaf;
    for (const [dx, dy, r] of [[-8, -6, -0.7], [8, -8, 0.7], [-6, -13, -0.4], [6, -14, 0.4]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, 7, 3.5, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 3) {
    // Budding: tall stem, leaves, closed bud in the crop colour.
    ctx.strokeStyle = stem;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -18);
    ctx.stroke();
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.ellipse(-8, -8, 7, 3.5, -0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(8, -10, 7, 3.5, 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(0, -21, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(-2, -23, 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ripe: the full crop, glowing.
    drawRipeCrop(ctx, crop, 0, 0);
  }
  ctx.restore();
}

function drawRipeCrop(ctx, crop, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  if (crop.id === 'sunpetal') {
    ctx.fillStyle = crop.petal;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 9, -12 + Math.sin(a) * 9, 6, 3.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e8871e';
    ctx.beginPath();
    ctx.arc(0, -12, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3f8a33';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 4);
    ctx.stroke();
    ctx.fillStyle = '#4d9e3f';
    ctx.beginPath();
    ctx.ellipse(-6, 0, 6, 3, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'carrot') {
    // Pale blue-white leaves over a tapered root tip peeking from the soil.
    ctx.fillStyle = '#eaf6fc';
    ctx.beginPath();
    ctx.moveTo(-7, -2);
    ctx.lineTo(7, -2);
    ctx.lineTo(2, 8);
    ctx.lineTo(-2, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = crop.petal;
    for (const dx of [-8, -3, 2, 7]) {
      ctx.beginPath();
      ctx.ellipse(dx, -10, 3.5, 9, dx * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'starberry') {
    ctx.strokeStyle = '#3f8a33';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -12);
    ctx.stroke();
    ctx.fillStyle = '#4d9e3f';
    ctx.beginPath();
    ctx.ellipse(-7, -4, 6, 3, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(7, -6, 6, 3, 0.6, 0, Math.PI * 2);
    ctx.fill();
    for (const [dx, dy] of [[-4, -14], [4, -16], [0, -8]]) {
      drawStar(ctx, dx, dy, 6, crop.color);
    }
  } else if (crop.id === 'moonmelon') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(0, -6, 13, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8fce9b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -6, 8, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#3f8a33';
    ctx.fillRect(-1, -18, 2, 5);
    ctx.fillStyle = '#4d9e3f';
    ctx.beginPath();
    ctx.ellipse(6, -16, 5, 2.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'pumpkin') {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(0, -4, 14, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b34d12';
    ctx.lineWidth = 1.5;
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.ellipse(dx, -4, 4, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3f8a33';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(3, -19, 7, -18);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawSparkle(ctx, x, y, s, phase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(phase);
  ctx.fillStyle = 'rgba(255, 240, 150, 0.95)';
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.quadraticCurveTo(0, 0, s, 0);
  ctx.quadraticCurveTo(0, 0, 0, s);
  ctx.quadraticCurveTo(0, 0, -s, 0);
  ctx.quadraticCurveTo(0, 0, 0, -s);
  ctx.fill();
  ctx.restore();
}

function drawBug(ctx, x, y, waddle) {
  ctx.save();
  ctx.translate(x + Math.sin(waddle) * 2, y);
  // Legs.
  ctx.strokeStyle = '#4a2a6e';
  ctx.lineWidth = 1.5;
  for (const s of [-1, 1]) {
    for (const dy of [-3, 0, 3]) {
      ctx.beginPath();
      ctx.moveTo(s * 6, dy);
      ctx.lineTo(s * 11, dy + 3);
      ctx.stroke();
    }
  }
  // Round purple body.
  ctx.fillStyle = '#8a4fd0';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6a35a8';
  ctx.beginPath();
  ctx.arc(-3, -2, 3, 0, Math.PI * 2);
  ctx.arc(4, 3, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Eyes + antennae.
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-4, -5, 2, 0, Math.PI * 2);
  ctx.arc(3, -6, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1a3a';
  ctx.beginPath();
  ctx.arc(-4, -5, 1, 0, Math.PI * 2);
  ctx.arc(3, -6, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a2a6e';
  ctx.beginPath();
  ctx.moveTo(-4, -8);
  ctx.lineTo(-7, -12);
  ctx.moveTo(3, -8);
  ctx.lineTo(6, -12);
  ctx.stroke();
  ctx.restore();
}

// ---- top bar ----
function drawTopBar(ctx, state) {
  const season = seasonForDay(state.day);
  const sky = ctx.createLinearGradient(0, 0, 0, TOP_BAR_H);
  sky.addColorStop(0, season.sky[0]);
  sky.addColorStop(1, season.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, TOP_BAR_H);
  ctx.fillStyle = 'rgba(122, 82, 48, 0.25)';
  ctx.fillRect(0, TOP_BAR_H - 2, CANVAS_W, 2);

  // Title left, with a small drawn sun.
  drawWeatherIcon(ctx, 'sunny', 26, 30, 30);
  text(ctx, 'Sunpetal Garden', 48, 38, 24, '#5d4632', 'left', 'bold');

  // Calendar strip centre: 28 cells coloured by season.
  const cellW = 19;
  const cellH = 30;
  const gap = 2;
  const stripW = 28 * (cellW + gap) - gap;
  const stripX = (CANVAS_W - stripW) / 2 - 40;
  const stripY = 12;
  for (let d = 1; d <= 28; d++) {
    const s = seasonForDay(d);
    const x = stripX + (d - 1) * (cellW + gap);
    ctx.fillStyle = s.accent;
    ctx.globalAlpha = d === yearDay(state.day) ? 1 : 0.55;
    rr(ctx, x, stripY, cellW, cellH, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
    text(ctx, String(d), x + cellW / 2, stripY + 13, 9, '#fff', 'center', 'bold');
    // Tiny weather icon on each of the next 3 days.
    const ahead = d - yearDay(state.day);
    if (ahead >= 1 && ahead <= 3) {
      const w = state.forecast[ahead - 1];
      drawWeatherIcon(ctx, w, x + cellW / 2, stripY + 23, 11);
    }
    // Ring the current day.
    if (d === yearDay(state.day)) {
      ctx.strokeStyle = '#8a6a1a';
      ctx.lineWidth = 2.5;
      rr(ctx, x - 1.5, stripY - 1.5, cellW + 3, cellH + 3, 5);
      ctx.stroke();
    }
  }
  text(ctx, 'Day ' + state.day + ' · ' + seasonName(state.day), stripX + stripW / 2, stripY + 46, 12, '#5d4632', 'center', 'bold');

  // Right: coins, weather, forecast.
  const rx = CANVAS_W - 16;
  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.arc(rx - 190, 22, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8933a';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'c', rx - 190, 26, 12, '#8a6a1a', 'center', 'bold');
  text(ctx, String(state.coins), rx - 174, 27, 20, '#5d4632', 'left', 'bold');
  drawWeatherIcon(ctx, state.weather, rx - 96, 22, 26);
  text(ctx, weatherLabel(state.weather), rx - 80, 27, 15, '#5d4632', 'left', 'bold');
  text(ctx, 'Tomorrow: ' + weatherLabel(state.forecast[0]), rx, 50, 12, '#7a6a55', 'right');
}

// ---- side panels ----
function drawLeftPanel(ctx, state) {
  const p = LEFT_PANEL;
  ctx.fillStyle = 'rgba(253, 246, 216, 0.92)';
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#d9c9a3';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, 'Seeds — click to buy', p.x + 12, p.y + 24, 14, '#5d4632', 'left', 'bold');
  const rowH = 96;
  CROPS.forEach((c, i) => {
    const y = p.y + 36 + i * rowH;
    const selected = state.selectedCrop === c.id;
    ctx.fillStyle = selected ? 'rgba(242, 183, 5, 0.28)' : 'rgba(255, 255, 255, 0.55)';
    rr(ctx, p.x + 8, y, p.w - 16, rowH - 8, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#e8a100';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawPlant(ctx, c, 4, p.x + 34, y + 58, 0.9, state.time, i * 3);
    text(ctx, c.name, p.x + 62, y + 22, 14, '#3a2a1a', 'left', 'bold');
    text(ctx, c.blurb, p.x + 62, y + 40, 11, '#7a6a55');
    text(ctx, `Owned ×${state.seeds[c.id]}`, p.x + 62, y + 58, 12, '#5d4632');
    text(ctx, `${c.seedPrice}c / seed`, p.x + p.w - 16, y + 58, 12, '#8a6a1a', 'right', 'bold');
    const tags = [c.lovedSeason ? '♥ ' + c.lovedSeason : '', c.waterNeed === 'thirsty' ? 'thirsty' : ''].filter(Boolean).join(' · ');
    if (tags) text(ctx, tags, p.x + p.w - 16, y + 76, 10, c.lovedSeason ? '#c94f7c' : '#5d9ec9', 'right');
  });
  text(ctx, 'Tip: plant with tool 1', p.x + 12, p.y + p.h - 12, 11, '#7a6a55');
}

function drawRightPanel(ctx, state) {
  const p = RIGHT_PANEL;
  ctx.fillStyle = 'rgba(253, 246, 216, 0.92)';
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#d9c9a3';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, 'Harvest', p.x + 12, p.y + 24, 14, '#5d4632', 'left', 'bold');
  let value = 0;
  CROPS.forEach((c, i) => {
    const y = p.y + 40 + i * 34;
    const n = state.harvested[c.id];
    value += n * c.sellPrice;
    text(ctx, c.name, p.x + 12, y, 13, '#3a2a1a');
    text(ctx, `×${n}`, p.x + p.w - 16, y, 13, n > 0 ? '#5d4632' : '#b0a58c', 'right', 'bold');
  });
  const gy = p.y + 40 + 5 * 34 + 8;
  text(ctx, `Harvest value: ${value}c`, p.x + 12, gy, 13, '#5d4632', 'left', 'bold');
  text(ctx, `Harvested: ${state.totalHarvested}`, p.x + 12, gy + 20, 12, '#7a6a55');

  // Festival goal bar.
  const by = gy + 44;
  text(ctx, 'Harvest Festival — Day 28', p.x + 12, by, 13, '#5d4632', 'left', 'bold');
  text(ctx, `${Math.min(state.totalEarned, FESTIVAL_GOAL)} / ${FESTIVAL_GOAL} coins`, p.x + 12, by + 18, 12, '#7a6a55');
  ctx.fillStyle = '#e8dcc0';
  rr(ctx, p.x + 12, by + 26, p.w - 24, 16, 8);
  ctx.fill();
  const frac = Math.min(1, state.totalEarned / FESTIVAL_GOAL);
  if (frac > 0) {
    ctx.fillStyle = '#f2b705';
    rr(ctx, p.x + 12, by + 26, Math.max(16, (p.w - 24) * frac), 16, 8);
    ctx.fill();
  }
  if (state.festivalWon) text(ctx, 'Gold Spade won!', p.x + 12, by + 60, 13, '#b8933a', 'left', 'bold');
  else text(ctx, state.day > 28 ? 'Festival passed — score run' : 'Earn 500c by Day 28', p.x + 12, by + 60, 12, '#7a6a55');

  // Sell now button.
  const sy = by + 82;
  ctx.fillStyle = '#4d9e3f';
  rr(ctx, p.x + 12, sy, p.w - 24, 38, 8);
  ctx.fill();
  text(ctx, 'Sell now', p.x + p.w / 2, sy + 25, 15, '#fff', 'center', 'bold');
  text(ctx, 'Score: ' + (state.totalEarned + 10 * state.totalHarvested), p.x + 12, sy + 62, 12, '#7a6a55');
}

// ---- garden ----
function drawGarden(ctx, state) {
  const season = seasonForDay(state.day);
  // Grass.
  ctx.fillStyle = season.grass;
  rr(ctx, GARDEN.x, GARDEN.y, GARDEN.w, GARDEN.h, 14);
  ctx.fill();
  // Grass tufts.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  for (let i = 0; i < 24; i++) {
    const gx = GARDEN.x + 20 + ((i * 97) % (GARDEN.w - 40));
    const gy = GARDEN.y + 14 + ((i * 53) % 30);
    ctx.beginPath();
    ctx.ellipse(gx, gy, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Beds.
  for (let b = 0; b < BEDS; b++) {
    const y = BED.y0 + b * (BED.h + BED.gap);
    ctx.fillStyle = '#a8763e';
    rr(ctx, BED.x, y, BED.w, BED.h, 10);
    ctx.fill();
    ctx.fillStyle = '#8a5f30';
    rr(ctx, BED.x + 4, y + 4, BED.w - 8, BED.h - 8, 8);
    ctx.fill();
    text(ctx, 'Bed ' + (b + 1), BED.x + 10, y + 16, 10, 'rgba(255,255,255,0.55)', 'left', 'bold');
  }
  // Plots.
  state.plots.forEach((plot, i) => {
    const r = plotRect(i);
    const soil = plot.rich ? '#5d3d22' : season.soil;
    ctx.fillStyle = soil;
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (plot.rich) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (const [dx, dy] of [[20, 14], [60, 50], [120, 18], [150, 52], [90, 34]]) {
        ctx.beginPath();
        ctx.arc(r.x + dx, r.y + dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Moisture bar along the plot bottom.
    const bw = r.w - 16;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    rr(ctx, r.x + 8, r.y + r.h - 9, bw, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = plot.moisture >= 30 ? '#5d9ec9' : '#c98f3d';
    if (plot.moisture > 0) {
      rr(ctx, r.x + 8, r.y + r.h - 9, Math.max(5, (bw * plot.moisture) / 100), 5, 2.5);
      ctx.fill();
    }
    // Crop.
    if (plot.crop) {
      const crop = cropById(plot.crop);
      const stage = stageOf(plot);
      if (isRipe(plot)) {
        const glow = ctx.createRadialGradient(r.x + r.w / 2, r.y + 34, 4, r.x + r.w / 2, r.y + 34, 34);
        glow.addColorStop(0, 'rgba(255, 240, 150, 0.5)');
        glow.addColorStop(1, 'rgba(255, 240, 150, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(r.x + r.w / 2, r.y + 34, 34, 0, Math.PI * 2);
        ctx.fill();
      }
      drawPlant(ctx, crop, stage, r.x + r.w / 2, r.y + 52, 1.15, state.time, i * 7);
      if (isRipe(plot)) {
        drawSparkle(ctx, r.x + r.w - 26, r.y + 16, 5, state.time / 500 + i);
        drawSparkle(ctx, r.x + 26, r.y + 22, 4, state.time / 700 + i * 2);
      }
      if (plot.thirsty) {
        // Dry crack + thirsty wiggle handled by the plant offset.
        ctx.strokeStyle = 'rgba(30, 20, 10, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(r.x + 18, r.y + r.h - 18);
        ctx.lineTo(r.x + 26, r.y + r.h - 24);
        ctx.lineTo(r.x + 32, r.y + r.h - 18);
        ctx.stroke();
        text(ctx, 'thirsty', r.x + r.w - 10, r.y + 16, 10, '#ffe9a8', 'right', 'bold');
      }
    }
    // Munchbug.
    if (plot.bug) drawBug(ctx, r.x + r.w - 30, r.y + 26, state.time / 300 + i);
    // Keyboard cursor.
    if (state.cursorPlot === i) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 10);
      ctx.stroke();
    }
  });

  // Pip at the garden edge + the well.
  const pip = pipPos();
  drawPip(ctx, pip.x, pip.y, { canRaised: state.selectedTool === 'water', bob: Math.sin(state.time / 600) * 1.5 });
  const well = wellPos();
  drawWell(ctx, well.x, well.y);
  text(ctx, 'Pip', pip.x, pip.y + 46, 12, '#fff', 'center', 'bold');
  text(ctx, 'Well', well.x, well.y + 30, 11, '#fff', 'center', 'bold');

  // Festival gold spade planted in the garden once won.
  if (state.festivalWon) {
    ctx.save();
    ctx.translate(1000, 640);
    ctx.strokeStyle = '#8a6a1a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -26);
    ctx.stroke();
    ctx.fillStyle = '#f2b705';
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(-8, -26);
    ctx.lineTo(8, -26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// ---- bottom bar ----
export function toolButtonRect(i) {
  return { x: 216 + i * 128, y: BOTTOM_BAR_Y + 6, w: 118, h: 44 };
}

export function sleepButtonRect() {
  return { x: 1120, y: BOTTOM_BAR_Y + 6, w: 140, h: 44 };
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(253, 246, 216, 0.95)';
  ctx.fillRect(0, BOTTOM_BAR_Y, CANVAS_W, CANVAS_H - BOTTOM_BAR_Y);
  ctx.fillStyle = 'rgba(122, 82, 48, 0.25)';
  ctx.fillRect(0, BOTTOM_BAR_Y, CANVAS_W, 2);

  TOOLS.forEach((t, i) => {
    const r = toolButtonRect(i);
    const active = state.selectedTool === t.id;
    ctx.fillStyle = active ? '#f2b705' : '#fff';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = active ? '#b8933a' : '#d9c9a3';
    ctx.lineWidth = active ? 2.5 : 1.5;
    ctx.stroke();
    text(ctx, `${t.name}  [${t.key}]`, r.x + r.w / 2, r.y + 28, 14, active ? '#5d4632' : '#3a2a1a', 'center', 'bold');
  });

  // Sleep button.
  const s = sleepButtonRect();
  ctx.fillStyle = '#5d6e8a';
  rr(ctx, s.x, s.y, s.w, s.h, 8);
  ctx.fill();
  text(ctx, 'Sleep  [Space]', s.x + s.w / 2, s.y + 28, 14, '#fff', 'center', 'bold');

  // Help + Mute.
  ctx.fillStyle = '#fff';
  rr(ctx, 8, BOTTOM_BAR_Y + 6, 92, 44, 8);
  ctx.fill();
  ctx.strokeStyle = '#d9c9a3';
  ctx.stroke();
  text(ctx, 'Help [H]', 54, BOTTOM_BAR_Y + 34, 13, '#3a2a1a', 'center', 'bold');
  ctx.fillStyle = '#fff';
  rr(ctx, 108, BOTTOM_BAR_Y + 6, 92, 44, 8);
  ctx.fill();
  ctx.stroke();
  text(ctx, state.muted ? 'Unmute [M]' : 'Mute [M]', 154, BOTTOM_BAR_Y + 34, 13, '#3a2a1a', 'center', 'bold');

  // Toast line, centred in the free stretch between tools and Sleep.
  if (state.toast && state.time < state.toastUntil) {
    text(ctx, state.toast, 920, BOTTOM_BAR_Y + 34, 13, '#5d4632', 'center');
  }
}

// ---- overlays ----
function drawTitleScreen(ctx, state) {
  const season = seasonForDay(1);
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, season.sky[0]);
  sky.addColorStop(1, '#fdf6d8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Decorative garden strip at the bottom.
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 560, CANVAS_W, 160);
  for (let i = 0; i < 10; i++) {
    const c = CROPS[i % CROPS.length];
    drawPlant(ctx, c, 4, 90 + i * 130, 640, 1.4, state.time, i * 5);
  }
  drawPip(ctx, 640, 520, { canRaised: true });
  drawWeatherIcon(ctx, 'sunny', 1080, 130, 72);
  text(ctx, 'Sunpetal Garden', CANVAS_W / 2, 200, 64, '#5d4632', 'center', 'bold');
  text(ctx, 'Plant seeds, keep the soil wet, shoo the Munchbugs —', CANVAS_W / 2, 258, 22, '#7a6a55', 'center');
  text(ctx, 'and earn 500 coins before the Harvest Festival on Day 28.', CANVAS_W / 2, 290, 22, '#7a6a55', 'center');
  // Start button.
  ctx.fillStyle = '#4d9e3f';
  rr(ctx, CANVAS_W / 2 - 130, 330, 260, 56, 12);
  ctx.fill();
  text(ctx, 'Start Gardening', CANVAS_W / 2, 367, 24, '#fff', 'center', 'bold');
  text(ctx, 'Mouse or keyboard · H for help · M to mute', CANVAS_W / 2, 420, 15, '#7a6a55', 'center');
}

function drawHelpOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(40, 30, 15, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#fdf6d8';
  rr(ctx, 300, 90, 680, 540, 16);
  ctx.fill();
  ctx.strokeStyle = '#d9c9a3';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'How to play', 640, 140, 28, '#5d4632', 'center', 'bold');
  const lines = [
    'Pick a tool below, then click a plot to use it.',
    '1 Seeds · 2 Water · 3 Harvest · 4 Bug net — Space sleeps.',
    'Click a crop in the seed list to buy one seed, then plant it.',
    'Water keeps soil wet: crops grow overnight only when moisture ≥ 30.',
    'Rain waters everything. Wind dries the soil faster.',
    'Ripe crops glow — harvest them, they sell at dawn at the stall.',
    'A harvested plot leaves rich soil: the next crop grows 25% faster.',
    'Munchbugs eat a growth stage if left 2 days — click one to shoo it.',
    'Goal: earn 500 coins by the end of Day 28 to win the Gold Spade.',
    'After Day 28 the seasons cycle and you play on for score.',
  ];
  lines.forEach((l, i) => text(ctx, l, 340, 180 + i * 30, 15, '#3a2a1a'));
  text(ctx, 'Crops: Sunpetal 2d · Cloud Carrot 3d · Starberry 4d · Moonmelon 5d · Ember Pumpkin 6d', 340, 500, 14, '#5d4632');
  text(ctx, 'Press H or click anywhere to close', 640, 590, 14, '#7a6a55', 'center');
}

function drawNightOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(20, 24, 48, 0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#fdf6d8';
  rr(ctx, 390, 170, 500, 360, 16);
  ctx.fill();
  ctx.strokeStyle = '#d9c9a3';
  ctx.lineWidth = 2;
  ctx.stroke();
  const n = state.night || { grew: 0, stalled: 0, sold: 0, soldCoins: 0, bugs: 0, rain: false };
  text(ctx, 'Night ' + (state.day - 1) + ' — the garden rests', 640, 220, 24, '#5d4632', 'center', 'bold');
  const lines = [
    `${n.grew} crop${n.grew === 1 ? '' : 's'} grew a stage overnight.`,
    n.stalled > 0 ? `${n.stalled} crop${n.stalled === 1 ? '' : 's'} stayed thirsty — water them!` : 'No crop went thirsty.',
    n.sold > 0 ? `Sold ${n.sold} harvest${n.sold === 1 ? '' : 's'} at dawn for ${n.soldCoins} coins.` : 'Nothing to sell at dawn.',
    n.bugs > 0 ? `${n.bugs} Munchbug${n.bugs === 1 ? '' : 's'} crept in — shoo them!` : 'No Munchbugs tonight.',
    n.rain ? 'Rain watered every plot for free.' : '',
    `Tomorrow: ${weatherLabel(state.weather)} — Day ${state.day} · ${seasonName(state.day)}.`,
  ].filter(Boolean);
  lines.forEach((l, i) => text(ctx, l, 640, 268 + i * 32, 16, '#3a2a1a', 'center'));
  ctx.fillStyle = '#4d9e3f';
  rr(ctx, 520, 460, 240, 48, 10);
  ctx.fill();
  text(ctx, 'Begin Day ' + state.day, 640, 491, 18, '#fff', 'center', 'bold');
}

function drawFestivalOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(40, 30, 15, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#fdf6d8';
  rr(ctx, 340, 200, 600, 300, 16);
  ctx.fill();
  ctx.strokeStyle = '#f2b705';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'Gold Spade!', 640, 280, 44, '#b8933a', 'center', 'bold');
  text(ctx, `You earned ${state.totalEarned} coins by the Harvest Festival.`, 640, 330, 18, '#3a2a1a', 'center');
  text(ctx, 'A golden spade now stands in your garden.', 640, 360, 18, '#3a2a1a', 'center');
  text(ctx, 'The seasons cycle on — play for score.', 640, 390, 16, '#7a6a55', 'center');
  ctx.fillStyle = '#4d9e3f';
  rr(ctx, 520, 420, 240, 48, 10);
  ctx.fill();
  text(ctx, 'Keep Gardening', 640, 451, 18, '#fff', 'center', 'bold');
}

// ---- main entry ----
export function drawGame(ctx, state) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  if (state.screen === 'title') {
    drawTitleScreen(ctx, state);
    return;
  }
  drawTopBar(ctx, state);
  drawLeftPanel(ctx, state);
  drawRightPanel(ctx, state);
  drawGarden(ctx, state);
  drawBottomBar(ctx, state);

  // Cosmetic effects: droplets, sparkles, flying crops.
  drawFx(ctx, state);

  // Custom cursor when the Water or Net tool is active.
  if (state.screen === 'play') {
    if (state.fakeCursor) {
      if (state.fakeCursor.type === 'can') drawCanCursor(ctx, state.fakeCursor.x, state.fakeCursor.y);
      if (state.fakeCursor.type === 'net') drawNetCursor(ctx, state.fakeCursor.x, state.fakeCursor.y);
    } else if (state.mouse && state.selectedTool === 'water') {
      drawCanCursor(ctx, state.mouse.x, state.mouse.y);
    } else if (state.mouse && state.selectedTool === 'net') {
      drawNetCursor(ctx, state.mouse.x, state.mouse.y);
    }
  }

  if (state.screen === 'help') drawHelpOverlay(ctx, state);
  if (state.screen === 'night') drawNightOverlay(ctx, state);
  if (state.screen === 'festival') drawFestivalOverlay(ctx, state);
}

function drawFx(ctx, state) {
  for (const f of state.fx) {
    if (f.type === 'droplets') {
      ctx.fillStyle = '#7fc4e8';
      for (const d of f.drops) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (f.type === 'fly') {
      const p = f.p;
      const x = f.fromX + (f.toX - f.fromX) * p;
      const y = f.fromY + (f.toY - f.fromY) * p - Math.sin(p * Math.PI) * 60;
      const crop = cropById(f.crop);
      if (crop) drawPlant(ctx, crop, 4, x, y, 1.6, state.time, 1);
    }
  }
}
