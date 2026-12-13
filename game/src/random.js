// random.js — tiny seeded RNG (mulberry32) so ?seed=N makes a run reproducible
// for screenshots and playtests, plus helpers built on top of it.
export function makeRng(seed = 1) {
  let s = (seed >>> 0) || 1;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (a, b) => a + next() * (b - a),
    int: (a, b) => Math.floor(a + next() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    // weighted pick from [{w, ...}] entries
    weighted(entries) {
      let total = 0;
      for (const e of entries) total += e.w;
      let r = next() * total;
      for (const e of entries) { r -= e.w; if (r <= 0) return e; }
      return entries[entries.length - 1];
    },
  };
}
export function seedFromUrl() {
  const q = new URLSearchParams(location.search);
  const n = parseInt(q.get('seed') || '', 10);
  return Number.isFinite(n) ? n : (Date.now() % 100000);
}
