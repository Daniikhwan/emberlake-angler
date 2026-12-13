// render-fish.js — one painter for all eight species. Shape, fins, whiskers,
// patterns and colours come from species.js, so a pike reads as a pike and
// the golden koi is unmistakable the second it breaks the surface.
// drawFish(ctx, species, x, y, sizePx, angle, flip, opts{shadow, wiggle, alpha})
export function drawFish(ctx, sp, x, y, size, angle = 0, flip = 1, opts = {}) {
  const c = sp.colors;
  const wig = opts.wiggle || 0;                 // tail-beat phase
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.scale(flip, 1);
  ctx.globalAlpha = opts.alpha ?? 1;
  const L = size, Hh = size * (sp.shape === 'eel' ? 0.16 : sp.shape === 'perch' || sp.shape === 'carp' ? 0.52 : sp.shape === 'pike' ? 0.3 : 0.42);
  const body = opts.shadow ? 'rgba(16,34,54,0.55)' : c.body;
  const belly = opts.shadow ? 'rgba(16,34,54,0.4)' : c.belly;
  const fin = opts.shadow ? 'rgba(16,34,54,0.5)' : c.fin;
  const tailSwing = Math.sin(wig) * L * 0.09;

  // tail fin
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.lineTo(-L * 0.64, -Hh * 0.54 + tailSwing);
  ctx.lineTo(-L * 0.56, tailSwing * 0.6);
  ctx.lineTo(-L * 0.64, Hh * 0.54 + tailSwing);
  ctx.closePath(); ctx.fill();
  // dorsal fin
  ctx.beginPath();
  const dorsal = { perch: 0.8, trout: 0.36, carp: 0.44, bass: 0.5, pike: 0.3, catfish: 0.34, eel: 0.2, koi: 0.44 }[sp.shape] ?? 0.45;
  ctx.moveTo(-L * 0.28, -Hh * 0.42);
  ctx.quadraticCurveTo(0, -Hh * (0.78 + dorsal * 0.5), L * 0.22, -Hh * 0.4);
  ctx.quadraticCurveTo(0, -Hh * 0.28, -L * 0.28, -Hh * 0.42);
  ctx.fill();

  // body silhouette per shape family
  const grad = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.62, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (sp.shape === 'eel') {
    const w1 = Math.sin(wig) * Hh * 0.8, w2 = Math.sin(wig + 1.6) * Hh * 0.8;
    ctx.moveTo(-L * 0.55, w1);
    ctx.quadraticCurveTo(-L * 0.1, -Hh * 0.7 + w2, L * 0.34, -Hh * 0.42);
    ctx.quadraticCurveTo(L * 0.58, 0, L * 0.34, Hh * 0.42);
    ctx.quadraticCurveTo(-L * 0.1, Hh * 0.7 + w2, -L * 0.55, w1);
  } else if (sp.shape === 'pike') {
    ctx.moveTo(-L * 0.46, 0);
    ctx.quadraticCurveTo(-L * 0.1, -Hh * 0.55, L * 0.28, -Hh * 0.34);
    ctx.lineTo(L * 0.62, -Hh * 0.1);            // long duckbill snout
    ctx.lineTo(L * 0.62, Hh * 0.12);
    ctx.lineTo(L * 0.28, Hh * 0.36);
    ctx.quadraticCurveTo(-L * 0.1, Hh * 0.55, -L * 0.46, 0);
  } else {
    ctx.moveTo(-L * 0.46, 0);
    ctx.quadraticCurveTo(-L * 0.12, -Hh * 0.58, L * 0.2, -Hh * 0.46);
    ctx.quadraticCurveTo(L * 0.52, -Hh * 0.2, L * 0.52, 0);
    ctx.quadraticCurveTo(L * 0.52, Hh * 0.24, L * 0.18, Hh * 0.48);
    ctx.quadraticCurveTo(-L * 0.14, Hh * 0.56, -L * 0.46, 0);
  }
  ctx.closePath(); ctx.fill();

  if (!opts.shadow) {
    // patterns, clipped to the body
    ctx.save(); ctx.clip();
    ctx.fillStyle = c.stripe;
    if (c.pattern === 'bars') {
      ctx.globalAlpha *= 0.55;
      for (let i = 0; i < 5; i++) ctx.fillRect(-L * 0.34 + i * L * 0.16, -Hh * 0.6, L * 0.07, Hh * 1.2);
    } else if (c.pattern === 'spots' || c.pattern === 'beans') {
      if (sp.id === 'trout') ctx.fillStyle = '#33504a'; // dark speckles, pink stripe below
      ctx.globalAlpha *= 0.75;
      for (let i = 0; i < 26; i++) {
        const px = -L * 0.4 + ((i * 61) % 97) / 97 * L * 0.85;
        const py = -Hh * 0.36 + ((i * 29 + 13) % 73) / 73 * Hh * 0.68;
        ctx.beginPath(); ctx.ellipse(px, py, L * 0.02, Hh * 0.07, 0.4, 0, Math.PI * 2); ctx.fill();
      }
      if (sp.id === 'trout') { // pink lateral stripe
        ctx.globalAlpha = 0.8; ctx.fillStyle = c.stripe;
        ctx.fillRect(-L * 0.46, -Hh * 0.06, L * 0.98, Hh * 0.13);
      }
    } else if (c.pattern === 'scales') {
      ctx.strokeStyle = c.stripe; ctx.globalAlpha *= 0.4; ctx.lineWidth = 1.6;
      for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(-L * 0.36 + i * L * 0.13 + (r % 2) * L * 0.06, -Hh * 0.3 + r * Hh * 0.2, L * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    } else if (c.pattern === 'band') {
      ctx.globalAlpha *= 0.8;
      ctx.fillRect(-L * 0.46, -Hh * 0.05, L * 0.98, Hh * 0.16);
    } else if (c.pattern === 'patches') {
      ctx.globalAlpha *= 0.95;
      for (const [px, py, r] of [[-0.2, -0.15, 0.16], [0.12, 0.12, 0.2], [0.34, -0.2, 0.13], [-0.02, -0.32, 0.11]]) {
        ctx.beginPath(); ctx.ellipse(px * L, py * Hh * 1.6, r * L, r * Hh * 1.5, 0.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
    ctx.globalAlpha = opts.alpha ?? 1;
    // pectoral fin, gill curve, eye, mouth
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(L * 0.14, Hh * 0.16);
    ctx.quadraticCurveTo(L * 0.02, Hh * 0.55, -L * 0.08, Hh * 0.42);
    ctx.quadraticCurveTo(L * 0.04, Hh * 0.2, L * 0.14, Hh * 0.16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,28,40,0.35)'; ctx.lineWidth = Math.max(1.4, L * 0.014);
    ctx.beginPath(); ctx.arc(L * 0.24, 0, Hh * 0.4, -1.1, 1.1); ctx.stroke();
    const eyeX = sp.shape === 'pike' ? L * 0.34 : L * 0.38;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(eyeX, -Hh * 0.14, Math.max(2.4, L * 0.035), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14202e';
    ctx.beginPath(); ctx.arc(eyeX + L * 0.01, -Hh * 0.14, Math.max(1.4, L * 0.02), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,28,40,0.55)'; ctx.lineWidth = Math.max(1.4, L * 0.013);
    ctx.beginPath();
    if (sp.shape === 'catfish') {
      ctx.arc(L * 0.46, Hh * 0.14, L * 0.05, 0.2, 2.4);
      ctx.stroke();
      ctx.lineWidth = Math.max(1.6, L * 0.016);   // whiskers
      for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
        ctx.beginPath(); ctx.moveTo(L * 0.48, Hh * 0.08 * s);
        ctx.quadraticCurveTo(L * 0.66, Hh * (0.3 + i * 0.22) * s, L * 0.6, Hh * (0.62 + i * 0.3) * s);
        ctx.stroke();
      }
    } else if (sp.shape === 'carp' || sp.shape === 'koi') {
      ctx.arc(L * 0.5, Hh * 0.05, L * 0.035, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.moveTo(L * 0.4, Hh * 0.12); ctx.quadraticCurveTo(L * 0.52, Hh * 0.06, L * 0.52, -Hh * 0.02); ctx.stroke();
    }
  }
  ctx.restore();
}

// ambient fish cruising under the surface (coloured silhouettes, species-tinted)
export function makeAmbient(rng, speciesList) {
  const fish = [];
  for (let i = 0; i < 9; i++) {
    fish.push({
      sp: speciesList[i % speciesList.length],
      x: rng.range(420, 1220), y: rng.range(400, 660),
      dir: rng.chance(0.5) ? 1 : -1, speed: rng.range(14, 34),
      size: rng.range(42, 82), phase: rng.range(0, 9),
    });
  }
  return fish;
}
export function updateAmbient(fish, dt, time, attract) {
  for (const f of fish) {
    if (attract && f === attract.fish) {
      // the interested fish homes in on the bobber
      const dx = attract.x - f.x, dy = attract.y + 26 - f.y;
      f.x += dx * Math.min(1, dt * 1.6); f.y += dy * Math.min(1, dt * 1.6);
      f.dir = dx >= 0 ? 1 : -1;
    } else {
      f.x += f.dir * f.speed * dt;
      f.y += Math.sin(time * 0.9 + f.phase) * 6 * dt;
      if (f.x > 1260) f.dir = -1;
      if (f.x < 400) f.dir = 1;
      f.y = Math.max(392, Math.min(680, f.y));
    }
  }
}
export function drawAmbient(ctx, fish, time) {
  for (const f of fish) {
    const depthFade = 0.2 + (f.y - 392) / 288 * 0.26;
    drawFish(ctx, f.sp, f.x, f.y, f.size, Math.sin(time + f.phase) * 0.05, f.dir,
      { alpha: depthFade, wiggle: time * 5 + f.phase });
  }
}
