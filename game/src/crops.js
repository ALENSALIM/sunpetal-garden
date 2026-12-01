// crops.js — growth stages, watering, harvest, rich soil, pests.
// A crop grows overnight only when its plot is wet enough. A harvested
// plot leaves rich soil that makes the next crop grow 25% faster.

import {
  CROPS, cropById, WATER_ADD, MOISTURE_GROW_MIN, RICH_GROWTH_BONUS,
  BUG_CHANCE, BUG_EAT_DAYS,
} from './config.js';
import { streamFor, chance } from './rng.js';

// Nights of watering a crop needs in this season on this soil.
export function effectiveGrowDays(crop, season, rich) {
  let days = crop.growDays;
  if (crop.lovedSeason === season) days -= 1;
  return Math.max(1, days);
}

// Growth stage 0..4: seed, sprout, leafy, budding, ripe.
export function stageOf(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= 1) return 4;
  return Math.min(4, Math.floor(plot.growth * 5));
}

export function isRipe(plot) {
  return !!plot.crop && plot.growth >= 1;
}

// One night of growth for a single plot. Returns 'grew' | 'stalled' | null.
export function growPlot(state, plot, season) {
  if (!plot.crop) return null;
  const crop = cropById(plot.crop);
  if (plot.growth >= 1) return null; // already ripe
  if (plot.moisture < MOISTURE_GROW_MIN) {
    plot.thirsty = true;
    return 'stalled';
  }
  plot.thirsty = false;
  const rate = (plot.rich ? RICH_GROWTH_BONUS : 1) / effectiveGrowDays(crop, season, plot.rich);
  plot.growth = Math.min(1, plot.growth + rate);
  return 'grew';
}

export function growOvernight(state, season) {
  let grew = 0;
  let stalled = 0;
  for (const p of state.plots) {
    const r = growPlot(state, p, season);
    if (r === 'grew') grew += 1;
    if (r === 'stalled') stalled += 1;
  }
  return { grew, stalled };
}

// Buy one seed of a crop (left panel click). Returns true when bought.
export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (state.coins < crop.seedPrice) {
    state.toast = `Not enough coins for a ${crop.name} seed (${crop.seedPrice}c).`;
    state.toastUntil = state.time + 2500;
    return false;
  }
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  state.selectedCrop = cropId;
  return true;
}

// Plant the selected crop on an empty plot. Returns true when planted.
export function plantSeed(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || plot.crop) return false;
  const cropId = state.selectedCrop;
  if (state.seeds[cropId] <= 0) {
    state.toast = `No ${cropById(cropId).name} seeds — buy one in the seed list.`;
    state.toastUntil = state.time + 2500;
    return false;
  }
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.plantedDay = state.day;
  plot.thirsty = false;
  state.totalPlanted += 1;
  return true;
}

// Water a plot: +40 moisture, capped at 100.
export function waterPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return false;
  plot.moisture = Math.min(100, plot.moisture + WATER_ADD);
  if (plot.crop) plot.thirsty = false;
  return true;
}

// Harvest a ripe crop into the harvest inventory. The plot keeps rich soil.
export function harvestPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !isRipe(plot)) return false;
  const cropId = plot.crop;
  state.harvested[cropId] += 1;
  state.totalHarvested += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.rich = true; // harvested soil is rich for the next crop
  return true;
}

// Sell everything in the harvest inventory at the market stall.
// A crop loved by the current season sells for its love bonus extra.
export function sellHarvest(state, season) {
  let count = 0;
  let coins = 0;
  for (const c of CROPS) {
    const n = state.harvested[c.id];
    if (n <= 0) continue;
    const bonus = c.lovedSeason === season ? c.loveBonus : 0;
    coins += n * (c.sellPrice + bonus);
    count += n;
    state.harvested[c.id] = 0;
  }
  if (coins > 0) {
    state.coins += coins;
    state.totalEarned += coins;
  }
  return { count, coins };
}

// Each night, a watered plot with a crop has a ~15% chance to gain a bug.
export function spawnPests(state) {
  const rng = streamFor(state.seed, state.day * 101 + 13);
  let count = 0;
  state.plots.forEach((p, i) => {
    if (p.crop && !p.bug && p.moisture >= MOISTURE_GROW_MIN && chance(rng, BUG_CHANCE)) {
      p.bug = true;
      p.bugDays = 0;
      count += 1;
      const bed = Math.floor(i / 4) + 1;
      state.toast = `A Munchbug appeared on Bed ${bed}!`;
      state.toastUntil = state.time + 3500;
    }
  });
  return count;
}

// Overnight, a bug left for 2 days eats one growth stage, then keeps munching.
export function eatOvernight(state) {
  for (const p of state.plots) {
    if (!p.bug || !p.crop) continue;
    p.bugDays += 1;
    if (p.bugDays >= BUG_EAT_DAYS) {
      p.growth = Math.max(0, p.growth - 0.2); // one stage eaten
      p.bugDays = 0;
    }
  }
}

// Clicking a bug always shoos it, whatever tool is held.
export function shooBug(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.bug) return false;
  plot.bug = false;
  plot.bugDays = 0;
  return true;
}
