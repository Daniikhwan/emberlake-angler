// daycycle.js — the lake's clock: sky/water palettes and sun position for
// every hour from dawn (06:00) to dusk (19:00), smoothly interpolated.
import { clamp, lerp } from './config.js';

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => {
  const A = hex(a), B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`;
};

// keyframes: [hour, skyTop, skyMid, skyLow, waterTop, waterDeep, sun, ridgeFar, ridgeNear]
const KEYS = [
  [6.0,  '#3d4a7a', '#b06a8a', '#ffb36b', '#7a6a8a', '#2e3a5c', '#ffd9a0', '#5a5a86', '#343a5e'],
  [7.5,  '#5a7ab8', '#e8a37c', '#ffd9a0', '#6a86a8', '#2c4468', '#ffe3b0', '#6a74a0', '#3c4668'],
  [10.0, '#3f8fd2', '#8ec9e8', '#d8f0f2', '#3f8fb8', '#1e4a6e', '#fff3c8', '#7a9ab8', '#44607e'],
  [14.0, '#3590d8', '#92d2ee', '#e2f4ee', '#3598c0', '#1c4e72', '#fff6d0', '#7fa4c0', '#476684'],
  [16.5, '#4a7ec2', '#c2a37e', '#ffd9a0', '#5a84a4', '#24466a', '#ffe0a0', '#7a7a9a', '#3e4a6c'],
  [18.0, '#4a4a86', '#c26a72', '#ff9a5c', '#6a6288', '#2a3054', '#ffb36b', '#5e5482', '#33365c'],
  [19.0, '#2c2c58', '#7a4a72', '#e87a5c', '#4a4470', '#1e2444', '#ff8a5c', '#443e68', '#262a4c'],
];

export function paletteAt(hour) {
  const h = clamp(hour, 6, 19);
  let i = 0;
  while (i < KEYS.length - 2 && h > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1);
  const names = ['skyTop', 'skyMid', 'skyLow', 'waterTop', 'waterDeep', 'sun', 'ridgeFar', 'ridgeNear'];
  const out = {};
  names.forEach((n, k) => { out[n] = mix(a[k + 1], b[k + 1], t); });
  // sun arc: rises left-of-centre, sets right-of-centre, low at both ends
  const dayT = (h - 6) / 13;
  out.sunX = lerp(300, 1020, dayT);
  out.sunY = 318 - Math.sin(dayT * Math.PI) * 218;
  out.sunR = 30 + (1 - Math.sin(dayT * Math.PI)) * 14;
  out.dusk = clamp((h - 17.2) / 1.8, 0, 1);
  out.dawn = clamp((7.6 - h) / 1.6, 0, 1);
  return out;
}
export const phaseName = (hour) =>
  hour < 8 ? 'Dawn bite' : hour < 11 ? 'Morning' : hour < 15 ? 'Midday' :
  hour < 17 ? 'Afternoon' : hour < 18.4 ? 'Golden hour' : 'Dusk';
