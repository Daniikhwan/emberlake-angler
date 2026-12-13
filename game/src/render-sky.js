// render-sky.js — gradient sky, sun with glow, drifting clouds, layered
// mountain ridges with pine silhouettes and snow caps. Palette comes from
// daycycle.js, so dawn/golden-hour/dusk all re-light the same scene.
import { W, HORIZON } from './config.js';

// fixed ridge silhouettes (hand-placed peaks, not noise) for a composed frame
const FAR = [[0,300],[120,238],[240,286],[360,196],[470,268],[590,222],[700,282],[820,206],[930,272],[1050,232],[1160,288],[1280,246]];
const NEAR = [[0,332],[90,282],[210,318],[330,262],[450,314],[570,276],[690,322],[800,268],[920,316],[1040,280],[1150,320],[1280,292]];

function ridge(ctx, pts, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, HORIZON + 2);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.lineTo(W, HORIZON + 2); ctx.closePath(); ctx.fill();
}
function pines(ctx, pts, color, seedOff) {
  ctx.fillStyle = color;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    for (let t = 0.08; t < 1; t += 0.16) {
      const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
      const h = 16 + ((x * 7 + seedOff) % 13);
      ctx.beginPath();
      ctx.moveTo(x, y - h); ctx.lineTo(x - h * 0.34, y + 2); ctx.lineTo(x + h * 0.34, y + 2);
      ctx.closePath(); ctx.fill();
    }
  }
}

export function drawSky(ctx, pal, time) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  g.addColorStop(0, pal.skyTop); g.addColorStop(0.55, pal.skyMid); g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, HORIZON + 2);

  // sun + halo (clipped by the horizon as it sets)
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, HORIZON + 2); ctx.clip();
  const halo = ctx.createRadialGradient(pal.sunX, pal.sunY, 0, pal.sunX, pal.sunY, 260);
  halo.addColorStop(0, 'rgba(255,214,150,0.55)'); halo.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = halo; ctx.fillRect(pal.sunX - 260, pal.sunY - 260, 520, 520);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(pal.sunX, pal.sunY, pal.sunR, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // clouds: soft stacked ellipses drifting slowly, tinted by the hour
  ctx.save();
  const cloudCol = pal.dusk > 0.4 ? 'rgba(255,180,160,0.5)' : 'rgba(255,252,248,0.72)';
  ctx.fillStyle = cloudCol;
  const clouds = [[180, 84, 1.1], [520, 58, 0.8], [880, 96, 1.25], [1140, 64, 0.9], [700, 140, 0.6]];
  for (const [cx, cy, s] of clouds) {
    const x = ((cx + time * 4 * s) % (W + 320)) - 160;
    for (const [dx, dy, r] of [[0, 0, 42], [-38, 8, 30], [40, 9, 32], [4, -16, 30]]) {
      ctx.beginPath(); ctx.ellipse(x + dx * s, cy + dy * s, r * s * 1.5, r * s * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // birds at dawn/dusk
  if (pal.dawn > 0.15 || pal.dusk > 0.3) {
    ctx.strokeStyle = 'rgba(30,34,58,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 263 + time * 26) % (W + 120)) - 60;
      const by = 92 + i * 26 + Math.sin(time * 2 + i * 2) * 6;
      const flap = Math.sin(time * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by - flap); ctx.quadraticCurveTo(bx - 3, by + 3, bx, by);
      ctx.quadraticCurveTo(bx + 3, by + 3, bx + 11, by - flap); ctx.stroke();
    }
  }
  ctx.restore();

  ridge(ctx, FAR, pal.ridgeFar);
  // snow caps on the two tallest far peaks
  ctx.fillStyle = 'rgba(250,252,255,0.85)';
  for (const [x, y] of [[360, 196], [820, 206]]) {
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 30); ctx.lineTo(x, y); ctx.lineTo(x + 26, y + 30);
    ctx.lineTo(x + 9, y + 21); ctx.lineTo(x, y + 29); ctx.lineTo(x - 10, y + 20);
    ctx.closePath(); ctx.fill();
  }
  ridge(ctx, NEAR, pal.ridgeNear);
  pines(ctx, NEAR, pal.ridgeNear, 5);
  // mist band hugging the far shore at dawn
  if (pal.dawn > 0.05) {
    const mg = ctx.createLinearGradient(0, HORIZON - 46, 0, HORIZON + 10);
    mg.addColorStop(0, 'rgba(255,240,225,0)');
    mg.addColorStop(1, `rgba(255,240,225,${0.4 * pal.dawn})`);
    ctx.fillStyle = mg; ctx.fillRect(0, HORIZON - 46, W, 56);
  }
}
