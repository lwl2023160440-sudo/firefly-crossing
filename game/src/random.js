// random.js — a small seedable RNG (mulberry32) so the screenshot mode
// (?shot=...&seed=...) renders the exact same scene every time, while
// normal play seeds from the clock.

// mulberry32: a tiny, fast, well-behaved 32-bit generator.
export function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A random seed from the clock, for real play sessions.
export function randomSeed() {
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}

// Roll a float in [min, max) from a rng function.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one element of an array.
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
