// config.js — shared constants: canvas geometry, day length, economy tuning.
export const W = 1280;
export const H = 720;
export const HORIZON = 332;          // y where sky meets lake
export const DAY_START = 6;          // 06:00
export const DAY_END = 19;           // 19:00, then the day summary
export const DAY_SECONDS = 360;      // one full day ≈ 6 real minutes
export const DOCK = { x: 96, y: 588, w: 300, plankH: 18 };
export const ANGLER = { x: 268, feetY: 588 };
export const ROD_BASE = { x: 292, y: 492 };   // hands
export const ROD_LEN = 252;
export const START_COINS = 40;
export const BAITS = [
  { id: 'worm', name: 'Worm', icon: '🪱', price: 6, blurb: 'perch · trout · carp' },
  { id: 'corn', name: 'Corn', icon: '🌽', price: 8, blurb: 'carp · koi · bass' },
  { id: 'lure', name: 'Lure', icon: '✨', price: 14, blurb: 'pike · bass · eel' },
];
export const GEAR = [
  { id: 'rod', name: 'Rod', icon: '🎣', max: 3, prices: [90, 180, 320], blurb: 'cast farther, softer tension' },
  { id: 'line', name: 'Line', icon: '🧵', max: 3, prices: [70, 150, 260], blurb: 'survives hotter tension' },
  { id: 'reel', name: 'Reel', icon: '⚙️', max: 3, prices: [80, 170, 300], blurb: 'winch fish in faster' },
];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const fmtClock = (hour) => {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
};
