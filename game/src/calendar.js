// calendar.js — seasons, weather generation + forecast, day advance.
// A year is 28 days; after Day 28 the seasons cycle and play continues
// endlessly for score. Weather is a seeded roll per day, so the forecast
// for a day is stable however the player got there.

import {
  SEASONS, WEATHERS, MOISTURE_NIGHT_LOSS, RAIN_ADD, WIND_EXTRA_LOSS,
  FESTIVAL_DAY, FESTIVAL_GOAL,
} from './config.js';
import { streamFor } from './rng.js';
import { growOvernight, spawnPests, eatOvernight, sellHarvest } from './crops.js';

// Day-of-year inside the 28-day cycle (1..28), however many years pass.
export function yearDay(day) {
  return ((day - 1) % 28) + 1;
}

export function seasonForDay(day) {
  const d = yearDay(day);
  for (const s of SEASONS) {
    if (d >= s.days[0] && d <= s.days[1]) return s;
  }
  return SEASONS[0];
}

export function seasonName(day) {
  return seasonForDay(day).name;
}

// Seeded weather for one day: sunny 40 / cloudy 25 / rainy 20 / windy 15.
export function weatherForDay(seed, day) {
  const rng = streamFor(seed, day * 31 + 7);
  const r = rng();
  if (r < 0.4) return 'sunny';
  if (r < 0.65) return 'cloudy';
  if (r < 0.85) return 'rainy';
  return 'windy';
}

export function forecastFor(seed, day) {
  return [1, 2, 3].map((n) => weatherForDay(seed, day + n));
}

export function weatherLabel(w) {
  return WEATHERS[w] ? WEATHERS[w].label : w;
}

// Sleep: end the day. Rain waters, wind dries, crops grow only when wet
// enough, bugs may arrive, harvests sell at dawn, then the next day dawns.
// Returns the night summary shown on the night screen.
export function advanceDay(state) {
  const season = seasonName(state.day);
  const weather = state.weather;
  const summary = { grew: 0, stalled: 0, sold: 0, soldCoins: 0, bugs: 0, rain: weather === 'rainy' };

  // Weather first: rain waters every plot, wind dries them extra.
  for (const p of state.plots) {
    if (weather === 'rainy') p.moisture = Math.min(100, p.moisture + RAIN_ADD);
    if (weather === 'windy') p.moisture = Math.max(0, p.moisture - WIND_EXTRA_LOSS);
    p.moisture = Math.max(0, p.moisture - MOISTURE_NIGHT_LOSS);
  }

  // Growth + thirst, then pests.
  const grown = growOvernight(state, season);
  summary.grew = grown.grew;
  summary.stalled = grown.stalled;
  summary.bugs = spawnPests(state);
  eatOvernight(state);

  // Harvests sell at dawn.
  const sold = sellHarvest(state, season);
  summary.sold = sold.count;
  summary.soldCoins = sold.coins;

  // Next day.
  state.day += 1;
  state.weather = weatherForDay(state.seed, state.day);
  state.forecast = forecastFor(state.seed, state.day);

  // Festival check at the end of Day 28.
  if (state.day > FESTIVAL_DAY && !state.festivalWon && state.totalEarned >= FESTIVAL_GOAL) {
    state.festivalWon = true;
    state.screen = 'festival';
  } else if (state.day > FESTIVAL_DAY && state.totalEarned < FESTIVAL_GOAL) {
    // The festival passes without the Gold Spade; play on for score.
    state.toast = 'The Harvest Festival has passed — keep growing for score!';
    state.toastUntil = state.time + 4000;
  }

  state.night = summary;
  return summary;
}
