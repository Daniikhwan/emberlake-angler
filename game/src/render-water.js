// render-water.js — the lake surface: depth gradient, animated wavelets,
// the sun's glitter path, and per-spot dressing (reeds / channel buoys /
// rocks with a snag warning). Ambient fish shadows are drawn by render-fish.
import { W, H, HORIZON } from './config.js';

export function drawWater(ctx, pal, time, spotId) {
  const g = ctx.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, pal.waterTop); g.addColorStop(0.35, pal.waterTop); g.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = g; ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // deep channel: a darker trench band running out from the dock
  if (spotId === 'channel') {
    ctx.save();
    ctx.fillStyle = 'rgba(10,30,58,0.35)';
    ctx.beginPath();
    ctx.moveTo(430, H); ctx.lineTo(760, HORIZON + 6); ctx.lineTo(900, HORIZON + 6); ctx.lineTo(1010, H);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // sun glitter: short bright dashes clustered under the sun, denser near shore
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 130; i++) {
    const row = (i * 37 % 100) / 100;                       // 0 far → 1 near
    const y = HORIZON + 8 + row * row * (H - HORIZON - 30);
    const spread = 26 + row * 190;
    const wob = Math.sin(time * 2.2 + i * 1.93) * 14;
    const x = pal.sunX + ((i * 61 % 100) / 100 - 0.5) * 2 * spread + wob;
    const len = 8 + row * 30 * (0.6 + 0.4 * Math.sin(time * 3 + i));
    ctx.strokeStyle = `rgba(255,226,170,${0.14 + row * 0.4})`;
    ctx.lineWidth = 1.6 + row * 2.4;
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
  }
  // general wavelets across the whole surface
  for (let i = 0; i < 90; i++) {
    const row = ((i * 53) % 100) / 100;
    const y = HORIZON + 14 + row * (H - HORIZON - 40);
    const x = ((i * 173 + time * (10 + row * 22)) % (W + 80)) - 40;
    const len = 14 + row * 44;
    ctx.strokeStyle = `rgba(230,246,255,${0.05 + row * 0.13})`;
    ctx.lineWidth = 1.4 + row * 1.8;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len / 2, y - 3 - row * 3, x + len, y); ctx.stroke();
  }
  ctx.restore();

  if (spotId === 'shallows') drawReeds(ctx, time);
  if (spotId === 'channel') drawBuoys(ctx, time);
  if (spotId === 'rocky') drawRocks(ctx, time);
}

function drawReeds(ctx, time) {
  ctx.save();
  for (let i = 0; i < 46; i++) {
    const side = i < 23 ? 0 : 1;
    const x = side ? 1050 + (i - 23) * 10 + ((i * 29) % 7) : 18 + i * 9 + ((i * 31) % 7);
    const baseY = 640 + ((i * 41) % 60);
    const h = 92 + ((i * 37) % 70);
    const sway = Math.sin(time * 1.3 + i * 0.9) * 7;
    ctx.strokeStyle = i % 3 ? 'rgba(62,102,58,0.92)' : 'rgba(92,130,66,0.92)';
    ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.4, baseY - h * 0.6, x + sway, baseY - h); ctx.stroke();
    if (i % 4 === 0) { // cattail head
      ctx.strokeStyle = 'rgba(104,72,40,0.95)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x + sway * 0.92, baseY - h + 16); ctx.lineTo(x + sway, baseY - h - 4); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawBuoys(ctx, time) {
  ctx.save();
  for (const [x, y, s] of [[760, 372, 0.7], [858, 398, 0.9], [700, 438, 1.1]]) {
    const bob = Math.sin(time * 1.8 + x) * 3;
    ctx.fillStyle = 'rgba(20,40,70,0.35)';
    ctx.beginPath(); ctx.ellipse(x, y + 12 * s, 26 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d84a3a';
    ctx.beginPath(); ctx.moveTo(x - 15 * s, y + bob); ctx.lineTo(x + 15 * s, y + bob);
    ctx.lineTo(x + 8 * s, y - 18 * s + bob); ctx.lineTo(x - 8 * s, y - 18 * s + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4f0e6'; ctx.fillRect(x - 12 * s, y - 9 * s + bob, 24 * s, 6 * s);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(x, y - 24 * s + bob, 4.4 * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawRocks(ctx, time) {
  ctx.save();
  const rocks = [[1010, 612, 120, 74], [1130, 648, 150, 88], [940, 664, 96, 58], [1220, 600, 110, 70]];
  for (const [x, y, w, h] of rocks) {
    ctx.fillStyle = 'rgba(230,246,255,0.28)';
    ctx.beginPath(); ctx.ellipse(x, y + h * 0.34, w * 0.62, 10, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createLinearGradient(x, y - h, x, y + h * 0.4);
    g.addColorStop(0, '#8a8fa0'); g.addColorStop(1, '#4c5164');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y + h * 0.36); ctx.lineTo(x - w * 0.34, y - h * 0.42);
    ctx.lineTo(x - w * 0.05, y - h * 0.72); ctx.lineTo(x + w * 0.3, y - h * 0.4);
    ctx.lineTo(x + w / 2, y + h * 0.36); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.05, y - h * 0.72); ctx.lineTo(x + w * 0.3, y - h * 0.4);
    ctx.lineTo(x + w * 0.06, y - h * 0.1); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
