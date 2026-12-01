// rng.js — small seeded RNG (mulberry32) and helpers.
// The game never depends on wall-clock time for state: weather and pests
// come from this seeded stream, so a fixed seed replays the same year.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A fresh stream for a given day index, so the forecast for day N is
// stable no matter how many rolls happened before it.
export function streamFor(seed, salt) {
  return mulberry32((seed ^ Math.imul(salt + 1, 2654435761)) >>> 0);
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function intRange(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function chance(rng, p) {
  return rng() < p;
}
