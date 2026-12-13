// render-angler.js — wooden dock, the angler (hat, jacket, boots, creel),
// a rod that bends with tension, the line (sagging when slack, humming when
// tight) and the red-and-white bobber. Also the tackle box + lantern props.
import { DOCK, ANGLER, ROD_BASE, ROD_LEN, clamp } from './config.js';

export function rodTip(rodAngle, bend) {
  // bend pulls the tip toward the fish (down-right) as tension rises
  const a = rodAngle + bend * 0.42;
  return {
    x: ROD_BASE.x + Math.cos(a) * ROD_LEN * (1 - bend * 0.1),
    y: ROD_BASE.y + Math.sin(a) * ROD_LEN * (1 - bend * 0.1) + bend * 26,
    ctrl: {
      x: ROD_BASE.x + Math.cos(rodAngle) * ROD_LEN * 0.55,
      y: ROD_BASE.y + Math.sin(rodAngle) * ROD_LEN * 0.55,
    },
  };
}

export function drawDock(ctx, pal, time) {
  ctx.save();
  // posts into the water
  ctx.fillStyle = '#4a3826';
  for (const px of [120, 210, 300, 372]) {
    ctx.fillRect(px, DOCK.y + 8, 16, 92);
    ctx.fillStyle = 'rgba(230,246,255,0.25)';
    ctx.beginPath(); ctx.ellipse(px + 8, DOCK.y + 96, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a3826';
  }
  // deck planks with gaps + warm top light
  for (let i = 0; i < 9; i++) {
    const x = DOCK.x + i * 34;
    const g = ctx.createLinearGradient(x, DOCK.y, x, DOCK.y + DOCK.plankH + 10);
    g.addColorStop(0, '#9a7350'); g.addColorStop(1, '#6b4c30');
    ctx.fillStyle = g;
    ctx.fillRect(x, DOCK.y, 31, DOCK.plankH + 8);
    ctx.fillStyle = 'rgba(255,220,170,0.35)'; ctx.fillRect(x, DOCK.y, 31, 3);
    ctx.fillStyle = 'rgba(40,26,14,0.6)';
    ctx.beginPath(); ctx.arc(x + 6, DOCK.y + 8, 2, 0, Math.PI * 2); ctx.arc(x + 25, DOCK.y + 8, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#543e28'; ctx.fillRect(DOCK.x - 4, DOCK.y + DOCK.plankH + 6, DOCK.w + 14, 10);
  // tackle box + bucket of bait + lantern (glows at dusk)
  ctx.fillStyle = '#b8452e'; roundRect(ctx, 128, DOCK.y - 34, 62, 34, 5); ctx.fill();
  ctx.fillStyle = '#8f3220'; roundRect(ctx, 128, DOCK.y - 40, 62, 12, 5); ctx.fill();
  ctx.strokeStyle = '#5e2013'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(159, DOCK.y - 40, 15, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#3f6d8e';
  ctx.beginPath(); ctx.moveTo(208, DOCK.y - 30); ctx.lineTo(238, DOCK.y - 30); ctx.lineTo(234, DOCK.y); ctx.lineTo(212, DOCK.y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d9e6ee'; ctx.fillRect(206, DOCK.y - 34, 34, 6);
  const glow = Math.max(pal.dusk, pal.dawn * 0.7);
  if (glow > 0.05) {
    const lg = ctx.createRadialGradient(356, DOCK.y - 26, 2, 356, DOCK.y - 26, 90);
    lg.addColorStop(0, `rgba(255,196,110,${0.55 * glow})`); lg.addColorStop(1, 'rgba(255,196,110,0)');
    ctx.fillStyle = lg; ctx.fillRect(266, DOCK.y - 116, 180, 180);
  }
  ctx.fillStyle = '#2e3444'; roundRect(ctx, 346, DOCK.y - 44, 20, 44, 4); ctx.fill();
  ctx.fillStyle = glow > 0.05 ? '#ffd166' : '#aebfd0';
  roundRect(ctx, 350, DOCK.y - 38, 12, 26, 3); ctx.fill();
  ctx.restore();
}

export function drawAngler(ctx, pose) {
  // pose: {lean, rodAngle, bend, reelSpin, time}
  const { x, feetY } = ANGLER;
  const lean = pose.lean || 0;
  const hipY = feetY - 74, shoulderY = feetY - 128;
  const shX = x + lean * 16;
  ctx.save();
  ctx.lineCap = 'round';
  // reflection/shadow on deck
  ctx.fillStyle = 'rgba(30,20,10,0.3)';
  ctx.beginPath(); ctx.ellipse(x + 8, feetY + 6, 46, 8, 0, 0, Math.PI * 2); ctx.fill();
  // legs + boots
  ctx.strokeStyle = '#3c4a5e'; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x - 14, feetY - 26); ctx.lineTo(x - 16, feetY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, hipY); ctx.lineTo(x + 22, feetY - 30); ctx.lineTo(x + 26, feetY - 4); ctx.stroke();
  ctx.fillStyle = '#2c2118';
  roundRect(ctx, x - 30, feetY - 10, 30, 10, 4); ctx.fill();
  roundRect(ctx, x + 14, feetY - 10, 32, 10, 4); ctx.fill();
  // jacket torso
  const jg = ctx.createLinearGradient(shX, shoulderY, shX, hipY + 10);
  jg.addColorStop(0, '#c95f36'); jg.addColorStop(1, '#9c4226');
  ctx.fillStyle = jg;
  ctx.beginPath();
  ctx.moveTo(shX - 24, shoulderY + 6);
  ctx.quadraticCurveTo(shX - 30, hipY, shX - 20, hipY + 14);
  ctx.lineTo(shX + 24, hipY + 14);
  ctx.quadraticCurveTo(shX + 30, shoulderY + 20, shX + 20, shoulderY);
  ctx.quadraticCurveTo(shX, shoulderY - 12, shX - 24, shoulderY + 6);
  ctx.fill();
  ctx.fillStyle = '#7e351e'; ctx.fillRect(shX - 22, hipY + 4, 46, 9);   // belt/hem
  ctx.fillStyle = '#e8b04a'; ctx.fillRect(shX - 4, shoulderY + 8, 6, 52); // zip
  // creel basket on the back hip
  ctx.fillStyle = '#b08a4a'; roundRect(ctx, shX - 44, hipY - 6, 26, 34, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(110,79,34,0.8)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(shX - 44, hipY - 6 + i * 8); ctx.lineTo(shX - 18, hipY - 6 + i * 8); ctx.stroke(); }
  // head + hat + scarf
  const headX = shX + 6 + lean * 6, headY = shoulderY - 26;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(headX, headY, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3a22';   // beard
  ctx.beginPath(); ctx.arc(headX + 6, headY + 9, 11, 0.2, 2.6); ctx.fill();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(headX + 13, headY + 1, 5, 0, Math.PI * 2); ctx.fill(); // nose
  ctx.fillStyle = '#14202e';
  ctx.beginPath(); ctx.arc(headX + 8, headY - 3, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a441';   // wide-brim hat
  ctx.beginPath(); ctx.ellipse(headX, headY - 12, 30, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(headX, headY - 12, 16, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#9c4226'; ctx.fillRect(headX - 16, headY - 17, 32, 6);
  ctx.fillStyle = '#3f7d6e';   // scarf
  roundRect(ctx, shX - 12, shoulderY - 12, 34, 13, 6); ctx.fill();
  // arms reaching to the rod grip
  ctx.strokeStyle = '#b4532e'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(shX + 14, shoulderY + 14);
  ctx.quadraticCurveTo(shX + 34, shoulderY + 44, ROD_BASE.x - 4, ROD_BASE.y + 4); ctx.stroke();
  ctx.strokeStyle = '#a34a28';
  ctx.beginPath(); ctx.moveTo(shX + 8, shoulderY + 20);
  ctx.quadraticCurveTo(shX + 26, shoulderY + 58, ROD_BASE.x - 26, ROD_BASE.y + 22); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(ROD_BASE.x - 4, ROD_BASE.y + 4, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ROD_BASE.x - 26, ROD_BASE.y + 22, 8, 0, Math.PI * 2); ctx.fill();
  // reel under the grip, spinning while reeling
  ctx.fillStyle = '#2e3444';
  ctx.beginPath(); ctx.arc(ROD_BASE.x - 14, ROD_BASE.y + 26, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c8d2de'; ctx.lineWidth = 3;
  const rs = pose.reelSpin || 0;
  ctx.beginPath(); ctx.moveTo(ROD_BASE.x - 14, ROD_BASE.y + 26);
  ctx.lineTo(ROD_BASE.x - 14 + Math.cos(rs) * 15, ROD_BASE.y + 26 + Math.sin(rs) * 15); ctx.stroke();
  ctx.fillStyle = '#e8b04a';
  ctx.beginPath(); ctx.arc(ROD_BASE.x - 14 + Math.cos(rs) * 15, ROD_BASE.y + 26 + Math.sin(rs) * 15, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // rod: tapered quadratic, bend grows with tension
  const tip = rodTip(pose.rodAngle, clamp(pose.bend || 0, 0, 1));
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const t0 = i / 14, t1 = (i + 1) / 14;
    const p0 = quad(ROD_BASE, tip.ctrl, tip, t0), p1 = quad(ROD_BASE, tip.ctrl, tip, t1);
    ctx.strokeStyle = i % 3 === 2 ? '#c8a24a' : '#5e4630';
    ctx.lineWidth = 6.5 * (1 - t0 * 0.78);
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
  }
  ctx.restore();
  return tip;
}

const quad = (a, c, b, t) => ({
  x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * c.x + t * t * b.x,
  y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * c.y + t * t * b.y,
});

// line from rod tip to a target (bobber / fish mouth); slack sags, tight hums
export function drawLine(ctx, tip, tx, ty, tension01, time) {
  ctx.save();
  const sag = (1 - tension01) * 64;
  const vib = tension01 > 0.55 ? Math.sin(time * 46) * (tension01 - 0.5) * 7 : 0;
  ctx.strokeStyle = tension01 > 0.82 ? 'rgba(255,120,110,0.95)' : 'rgba(240,248,255,0.88)';
  ctx.lineWidth = tension01 > 0.55 ? 2.2 : 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + tx) / 2, Math.max(tip.y, ty) + sag + vib, tx, ty);
  ctx.stroke();
  ctx.restore();
}

export function drawBobber(ctx, x, y, dip = 0, time = 0) {
  ctx.save();
  ctx.translate(x, y + dip + Math.sin(time * 2.4) * 1.6);
  ctx.fillStyle = 'rgba(20,40,70,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 8, 15, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4f0e6';
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#d84a3a';
  ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2e3444'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, -20); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, -22, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
