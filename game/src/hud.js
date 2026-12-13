// hud.js — everything readable: top status bar, contextual prompt, cast
// power + tension meters, spot signs, and the panels (title, catch card,
// logbook, tackle shop, day summary, pause). Panels hug the edges/centre
// briefly; the water stays the star. Geometry is exported for click handling.
import { W, H, BAITS, fmtClock, clamp } from './config.js';
import { SPOTS } from './spots.js';
import { phaseName } from './daycycle.js';
import { roundRect } from './render-angler.js';
import { drawFish } from './render-fish.js';
import { speciesById } from './species.js';
import { shopRows } from './shop.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';
export const SHOP_PANEL = { x: 120, y: 104, w: 560, h: 512 };
export const shopRowRect = (i) => ({ x: SHOP_PANEL.x + 24, y: SHOP_PANEL.y + 92 + i * 66, w: SHOP_PANEL.w - 48, h: 58 });
export const LOG_PANEL = { x: 756, y: 104, w: 404, h: 512 };
export const SPOT_SIGNS = SPOTS.map((s, i) => ({ id: s.id, x: 828 + i * 148, y: 628, w: 140, h: 52 }));

function panel(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.shadowColor = 'rgba(8,14,28,0.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  ctx.fillStyle = 'rgba(18,28,46,0.92)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();
  if (title) {
    ctx.fillStyle = '#ffd166'; ctx.font = `800 30px ${FONT}`; ctx.textAlign = 'left';
    ctx.fillText(title, x + 26, y + 46);
  }
  ctx.restore();
}
const text = (ctx, str, x, y, size, color = '#f2f6fb', align = 'left', weight = 700) => {
  ctx.save(); ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align;
  ctx.fillStyle = color; ctx.fillText(str, x, y); ctx.restore();
};

export function drawHud(ctx, s) {
  // top bar
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, 74);
  g.addColorStop(0, 'rgba(12,20,38,0.78)'); g.addColorStop(1, 'rgba(12,20,38,0.45)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 74);
  ctx.fillStyle = 'rgba(255,209,102,0.5)'; ctx.fillRect(0, 73, W, 2);
  const sunIco = s.hour < 8 ? '🌅' : s.hour < 16.5 ? '☀️' : s.hour < 18.4 ? '🌇' : '🌆';
  text(ctx, `${sunIco} ${fmtClock(s.hour)}`, 22, 40, 34, '#fff');
  text(ctx, `Day ${s.day} · ${phaseName(s.hour)}`, 24, 64, 17, '#cfe0f2', 'left', 600);
  // day progress arc of the sun
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(230, 46); ctx.quadraticCurveTo(330, 2, 430, 46); ctx.stroke();
  const t = clamp((s.hour - 6) / 13, 0, 1);
  const sx = (1 - t) * (1 - t) * 230 + 2 * (1 - t) * t * 330 + t * t * 430;
  const sy = (1 - t) * (1 - t) * 46 + 2 * (1 - t) * t * 2 + t * t * 46;
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI * 2); ctx.fill();

  text(ctx, `📍 ${s.spot.name}`, W / 2, 38, 27, '#fff', 'center');
  text(ctx, s.spot.blurb, W / 2, 63, 16, '#cfe0f2', 'center', 600);

  text(ctx, `🪙 ${s.coins}`, W - 22, 40, 34, '#ffd166', 'right');
  text(ctx, `🎣 ${s.log.dayCount} caught today · ${s.log.dayCoins}🪙 value`, W - 24, 64, 17, '#cfe0f2', 'right', 600);

  // bait + gear chips, top-left under the bar (hidden behind panels/title art)
  if (!s.shopOpen) BAITS.forEach((b, i) => {
    const x = 18 + i * 128, y = 86;
    const active = s.bait === b.id;
    ctx.fillStyle = active ? 'rgba(255,209,102,0.92)' : 'rgba(14,24,42,0.72)';
    roundRect(ctx, x, y, 118, 40, 10); ctx.fill();
    text(ctx, `${i + 1} ${b.icon} ${b.name} ×${s.baitStock[b.id]}`, x + 59, y + 27, 18,
      active ? '#2c2110' : '#e8f0f8', 'center');
  });
  if (!s.shopOpen && !s.logOpen && s.mode !== 'title') {
    text(ctx, `🎣Rod Lv${s.gear.rod}  🧵Line Lv${s.gear.line}  ⚙️Reel Lv${s.gear.reel}`,
      22, 152, 17, 'rgba(240,248,255,0.92)', 'left', 700);
  }
  ctx.restore();

  if (!s.shopOpen && !s.logOpen) drawSpotSigns(ctx, s);
  // controls hint, bottom-left
  text(ctx, 'SPACE/click: cast · hook · reel   A/D: spot / steer   1-3: bait   B: shop   L: log   P: pause   M: mute',
    18, H - 14, 15, 'rgba(240,248,255,0.85)', 'left', 600);
}

function drawSpotSigns(ctx, s) {
  for (const sign of SPOT_SIGNS) {
    const spot = SPOTS.find((p) => p.id === sign.id);
    const active = s.spot.id === sign.id;
    ctx.save();
    ctx.fillStyle = '#543e28'; ctx.fillRect(sign.x + sign.w / 2 - 5, sign.y + sign.h - 4, 10, 26);
    ctx.fillStyle = active ? '#c95f36' : 'rgba(84,62,40,0.92)';
    roundRect(ctx, sign.x, sign.y, sign.w, sign.h, 8); ctx.fill();
    ctx.strokeStyle = active ? '#ffd166' : 'rgba(255,255,255,0.35)'; ctx.lineWidth = active ? 3 : 1.5;
    roundRect(ctx, sign.x, sign.y, sign.w, sign.h, 8); ctx.stroke();
    text(ctx, (active ? '● ' : '') + spot.name, sign.x + sign.w / 2, sign.y + 24, 16.5, '#fff', 'center');
    text(ctx, spot.depth + (spot.snag ? ' · ⚠ snags' : ''), sign.x + sign.w / 2, sign.y + 43, 14, '#ffe9c8', 'center', 600);
    ctx.restore();
  }
}

export function drawPrompt(ctx, str, hot = false, time = 0) {
  ctx.save();
  ctx.font = `800 30px ${FONT}`;
  const w = ctx.measureText(str).width + 56;
  const x = (W - w) / 2, y = H - 92 + (hot ? Math.sin(time * 10) * 2 : 0);
  ctx.fillStyle = hot ? 'rgba(216,74,58,0.94)' : 'rgba(14,24,42,0.82)';
  roundRect(ctx, x, y, w, 52, 26); ctx.fill();
  ctx.strokeStyle = hot ? '#ffd166' : 'rgba(255,209,102,0.6)'; ctx.lineWidth = 2.4;
  roundRect(ctx, x, y, w, 52, 26); ctx.stroke();
  text(ctx, str, W / 2, y + 36, 30, '#fff', 'center', 800);
  ctx.restore();
}

export function drawPowerMeter(ctx, power01) {
  const x = 470, y = 596, w = 340, h = 26;
  ctx.save();
  text(ctx, 'CAST POWER', x + w / 2, y - 12, 19, '#fff', 'center', 800);
  ctx.fillStyle = 'rgba(14,24,42,0.8)'; roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 12); ctx.fill();
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#57c785'); g.addColorStop(0.65, '#ffd166'); g.addColorStop(1, '#e05252');
  ctx.fillStyle = g; roundRect(ctx, x, y, Math.max(10, w * power01), h, 8); ctx.fill();
  // depth zone ticks: shallows / mid / deep
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const t of [0.33, 0.66]) ctx.fillRect(x + w * t, y - 2, 3, h + 4);
  text(ctx, 'shallow', x + w * 0.16, y + h + 24, 15, '#e8f0f8', 'center', 600);
  text(ctx, 'mid', x + w * 0.5, y + h + 24, 15, '#e8f0f8', 'center', 600);
  text(ctx, 'deep', x + w * 0.84, y + h + 24, 15, '#e8f0f8', 'center', 600);
  ctx.restore();
}

export function drawTensionMeter(ctx, f, gear, time) {
  const x = 340, y = 578, w = 460, h = 34;
  const limit = 100 + gear.line * 9;
  const t01 = clamp(f.tension / (limit * 1.15), 0, 1);
  ctx.save();
  text(ctx, f.phase === 'surge' ? '⚠ IT\'S RUNNING — RELEASE!' :
    f.phase === 'telegraph' ? 'It turns… get ready to release' : 'LINE TENSION — hold to reel',
    x + w / 2, y - 14, 22, f.phase === 'surge' ? '#ff9a8a' : '#fff', 'center', 800);
  ctx.fillStyle = 'rgba(14,24,42,0.85)'; roundRect(ctx, x - 8, y - 8, w + 16, h + 16, 14); ctx.fill();
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#57c785'); g.addColorStop(0.55, '#ffd166'); g.addColorStop(0.82, '#f08a3c'); g.addColorStop(1, '#e05252');
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; roundRect(ctx, x, y, w, h, 9); ctx.fill();
  ctx.save(); roundRect(ctx, x, y, w, h, 9); ctx.clip();
  ctx.fillStyle = g; ctx.fillRect(x, y, w * t01, h);
  if (f.tension > limit * 0.82) { // danger stripes pulse
    ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.2 * Math.sin(time * 14)})`;
    for (let i = 0; i < 10; i++) ctx.fillRect(x + w * t01 - 60 + i * 14, y, 6, h);
  }
  ctx.restore();
  // snap line marker
  const snapX = x + w * (limit / (limit * 1.15));
  ctx.fillStyle = '#fff'; ctx.fillRect(snapX - 2, y - 6, 4, h + 12);
  text(ctx, 'SNAP', snapX, y - 34, 15, '#ff9a8a', 'center', 800);
  // distance + stamina readouts on one line under the bar
  text(ctx, `🐟 ${f.distance.toFixed(0)} m out`, x, y + h + 28, 18, '#e8f0f8', 'left', 700);
  const st = clamp(f.stamina / f.maxStamina, 0, 1);
  text(ctx, 'fish stamina', x + w - 160, y + h + 28, 15, '#cfe0f2', 'right', 600);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; roundRect(ctx, x + w - 150, y + h + 16, 150, 10, 5); ctx.fill();
  ctx.fillStyle = '#7ec8e8'; roundRect(ctx, x + w - 150, y + h + 16, 150 * st, 10, 5); ctx.fill();
  if (f.snagRisk > 0.15) text(ctx, '⚠ drifting toward the rocks — steer with A/D!', x + w / 2, y - 46, 20, '#ffb08a', 'center', 800);
  ctx.restore();
}

export function drawTitle(ctx, s, time) {
  ctx.save();
  const g = ctx.createLinearGradient(0, 74, 0, 430);
  g.addColorStop(0, 'rgba(10,18,36,0.42)'); g.addColorStop(1, 'rgba(10,18,36,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 74, W, 360);
  ctx.textAlign = 'center';
  ctx.font = `900 96px ${FONT}`;
  ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(16,26,46,0.85)';
  ctx.strokeText('EMBERLAKE ANGLER', W / 2, 196);
  const tg = ctx.createLinearGradient(0, 110, 0, 200);
  tg.addColorStop(0, '#ffe9a8'); tg.addColorStop(0.55, '#ffb36b'); tg.addColorStop(1, '#e87a4a');
  ctx.fillStyle = tg; ctx.fillText('EMBERLAKE ANGLER', W / 2, 196);
  text(ctx, 'One lake. One day. Dawn to dusk — how heavy is your stringer?', W / 2, 240, 27, '#fff', 'center', 700);
  const lines = [
    '🎣  HOLD Space to charge the cast — release to throw. Depth picks the fish.',
    '❗  Wait for the bite, then tap Space the instant the bobber dives.',
    '💪  Reel in bursts. When it runs, RELEASE — or the line snaps.',
    '🪙  Sell the day\'s catch, upgrade gear, chase the Golden Koi at golden hour.',
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2, 292 + i * 34, 22, '#eaf2fb', 'center', 600));
  const pulse = 1 + Math.sin(time * 3.2) * 0.03;
  ctx.translate(W / 2, 472); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#c95f36'; roundRect(ctx, -190, -30, 380, 60, 30); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; roundRect(ctx, -190, -30, 380, 60, 30); ctx.stroke();
  text(ctx, '▶  PRESS SPACE / CLICK TO FISH', 0, 10, 25, '#fff', 'center', 800);
  ctx.restore();
}

export function drawCatchCard(ctx, s) {
  const e = s.lastCatch; if (!e) return;
  const sp = speciesById(e.id);
  const x = s.logOpen ? 56 : 330, y = 150, w = s.logOpen ? 660 : 620, h = 360;
  panel(ctx, x, y, w, h, e.record ? '🏆 NEW RECORD!' : '🎣 CAUGHT!');
  drawFish(ctx, sp, x + w / 2, y + 168, 330, -0.06, 1, { wiggle: s.time * 6 });
  text(ctx, e.name, x + w / 2, y + 268, 44, sp.rare ? '#ffd166' : '#fff', 'center', 900);
  text(ctx, `${e.kg.toFixed(2)} kg   ·   ${e.cm} cm   ·   +${e.coins} 🪙`, x + w / 2, y + 312, 30, '#ffe9a8', 'center', 800);
  text(ctx, `Stringer today: ${s.log.dayCount} fish · ${s.log.dayCoins}🪙   —   Space to keep fishing`,
    x + w / 2, y + 346, 19, '#cfe0f2', 'center', 600);
}

export function drawLogPanel(ctx, s) {
  const { x, y, w, h } = LOG_PANEL;
  panel(ctx, x, y, w, h, '📖 Catch log');
  text(ctx, `Today: ${s.log.dayCount} fish · ${s.log.dayCoins}🪙 value`, x + 26, y + 74, 19, '#ffd166', 'left', 800);
  text(ctx, '🏆 = record', x + w - 24, y + 74, 15, '#8aa2bc', 'right', 600);
  const rows = s.log.entries.slice(0, 8);
  if (!rows.length) text(ctx, 'Nothing yet — the lake is waiting.', x + 26, y + 116, 20, '#cfe0f2');
  rows.forEach((e, i) => {
    const ry = y + 112 + i * 35;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.06)'; roundRect(ctx, x + 16, ry - 24, w - 32, 33, 8); ctx.fill(); }
    drawFish(ctx, speciesById(e.id), x + 54, ry - 7, 58, 0, 1, {});
    text(ctx, e.name, x + 94, ry, 18, e.record ? '#ffd166' : '#fff');
    text(ctx, `${e.kg.toFixed(2)}kg`, x + w - 100, ry, 18, '#cfe0f2', 'right', 600);
    text(ctx, `${e.coins}🪙`, x + w - 22, ry, 18, '#ffd166', 'right', 800);
  });
  const by = y + 112 + 8 * 35 + 4;
  text(ctx, `Species found: ${s.log.speciesCount()} / 8`, x + 26, by + 6, 20, '#fff', 'left', 800);
  const all = ['perch', 'trout', 'carp', 'bass', 'pike', 'catfish', 'eel', 'koi'];
  all.forEach((id, i) => {
    const sp = speciesById(id);
    const cx = x + 54 + (i % 4) * 92, cy = by + 38 + Math.floor(i / 4) * 48;
    const got = s.log.best[id];
    drawFish(ctx, sp, cx, cy, 62, 0, 1, got ? {} : { shadow: true, alpha: 0.5 });
    text(ctx, got ? got.toFixed(1) + 'kg' : '???', cx, cy + 27, 13.5, got ? '#ffe9a8' : '#8aa2bc', 'center', 700);
  });
}

export function drawShopPanel(ctx, s) {
  const { x, y, w, h } = SHOP_PANEL;
  panel(ctx, x, y, w, h, '🛒 Dockside tackle shop');
  text(ctx, `🪙 ${s.coins}`, x + w - 26, y + 46, 28, '#ffd166', 'right', 900);
  text(ctx, 'Catch value becomes gear. Gear changes the cast and the fight.', x + 26, y + 76, 17, '#cfe0f2', 'left', 600);
  shopRows(s).forEach((row, i) => {
    const r = shopRowRect(i);
    const afford = row.price != null && s.coins >= row.price;
    ctx.fillStyle = afford ? 'rgba(255,209,102,0.14)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
    ctx.strokeStyle = afford ? 'rgba(255,209,102,0.65)' : 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.6;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke();
    text(ctx, row.icon, r.x + 34, r.y + 40, 30, '#fff', 'center');
    text(ctx, row.name, r.x + 66, r.y + 28, 21, '#fff');
    text(ctx, row.blurb, r.x + 66, r.y + 50, 16, '#a9c2dc', 'left', 600);
    text(ctx, row.price == null ? 'MAX' : `${row.price} 🪙`, r.x + r.w - 20, r.y + 38, 24,
      afford ? '#ffd166' : '#7d92ad', 'right', 900);
  });
  text(ctx, 'Click a row to buy · B / click outside to close', x + w / 2, y + h - 16, 16, '#8aa2bc', 'center', 600);
}

export function drawSummary(ctx, s) {
  const x = 340, y = 120, w = 600, h = 440;
  panel(ctx, x, y, w, h, `🌆 Day ${s.day} — dusk on Emberlake`);
  const heavy = s.log.heaviest();
  const lines = [
    ['Fish caught today', `${s.log.dayCount}`],
    ['Value of today\'s stringer', `${s.log.dayCoins} 🪙`],
    ['Heaviest fish', heavy ? `${heavy.name} · ${heavy.kg.toFixed(2)} kg` : '—'],
    ['Species in the logbook', `${s.log.speciesCount()} / 8`],
    ['Coins in pocket', `${s.coins} 🪙`],
  ];
  lines.forEach(([k, v], i) => {
    text(ctx, k, x + 44, y + 116 + i * 48, 23, '#cfe0f2', 'left', 600);
    text(ctx, v, x + w - 44, y + 116 + i * 48, 25, '#fff', 'right', 800);
  });
  text(ctx, s.log.rating(), x + w / 2, y + 116 + 5 * 48 + 16, 30, '#ffd166', 'center', 900);
  text(ctx, 'Space — dawn of the next day (gear, coins & logbook carry over)',
    x + w / 2, y + h - 30, 18, '#cfe0f2', 'center', 600);
}

export function drawPause(ctx, s) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,28,0.55)'; ctx.fillRect(0, 0, W, H);
  text(ctx, '⏸ PAUSED', W / 2, 320, 64, '#fff', 'center', 900);
  text(ctx, 'P to resume · R restart the day · M mute ' + (s.muted ? '(muted)' : ''), W / 2, 372, 24, '#cfe0f2', 'center', 600);
  ctx.restore();
}

export function drawBiteMark(ctx, x, y, time) {
  ctx.save();
  const bob = Math.sin(time * 16) * 4;
  ctx.font = `900 64px ${FONT}`; ctx.textAlign = 'center';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(20,26,40,0.85)';
  ctx.strokeText('!', x, y - 46 + bob);
  ctx.fillStyle = '#ffd166'; ctx.fillText('!', x, y - 46 + bob);
  ctx.restore();
}
