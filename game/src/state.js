// state.js — game state creation and the plot / soil / moisture model.
// A plot is one cell of a bed. Soil quality (rich) and moisture carry
// between days; that persistence is the heart of the gardening loop.

import { BEDS, PLOTS_PER_BED, START_COINS, CROPS } from './config.js';
import { weatherForDay } from './calendar.js';

export function newPlot() {
  return {
    crop: null, // crop id or null when empty
    growth: 0, // 0..1 progress towards ripe (1 = ripe)
    moisture: 50, // 0..100
    rich: false, // rich soil: next crop grows 25% faster
    bug: false, // a Munchbug sits on this plot
    bugDays: 0, // nights the bug has been here
    thirsty: false, // dry crop stalled last night (wiggle + crack icon)
    plantedDay: 0,
  };
}

export function createState(seed) {
  const plots = [];
  for (let i = 0; i < BEDS * PLOTS_PER_BED; i++) plots.push(newPlot());
  const seeds = {};
  const harvested = {};
  for (const c of CROPS) {
    seeds[c.id] = 0;
    harvested[c.id] = 0;
  }
  return {
    seed,
    day: 1,
    coins: START_COINS,
    totalEarned: 0, // coins earned all year (festival goal + score)
    totalHarvested: 0,
    totalPlanted: 0,
    seeds,
    harvested,
    plots,
    weather: weatherForDay(seed, 1),
    forecast: [2, 3, 4].map((d) => weatherForDay(seed, d)),
    selectedCrop: 'sunpetal',
    selectedTool: 'seeds',
    cursorPlot: -1, // keyboard plot cursor, -1 = none
    screen: 'title', // title | play | help | night | festival
    muted: false,
    toast: '',
    toastUntil: 0,
    time: 0, // cosmetic animation clock (ms); frozen in shot mode
    shotMode: null, // { name, seed } when rendering a ?shot= state
    fakeCursor: null, // { type, x, y } drawn in shot mode
    fx: [], // cosmetic particles: droplets, sparkles, flying crops
    night: null, // last night summary { grew, sold, soldCoins, bugs, rain }
    festivalWon: false,
    started: false,
  };
}

// Festival score once the year runs past Day 28.
export function score(state) {
  return state.totalEarned + 10 * state.totalHarvested;
}
