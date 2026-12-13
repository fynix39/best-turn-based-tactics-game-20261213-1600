// Seeded RNG (mulberry32) so every run, shot and autopilot game is reproducible.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (n) => Math.floor(next() * n),
    range: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (pct) => next() * 100 < pct,
  };
}
export function seedFromUrl() {
  const q = new URLSearchParams(location.search);
  const s = parseInt(q.get('seed') || '7', 10);
  return Number.isFinite(s) ? s : 7;
}
