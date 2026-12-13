// particles.js — splash droplets, expanding ripples, floating coin text and
// drifting dawn mist. Pure eye-candy, updated/drawn by the main loop.
export class Particles {
  constructor(rng) { this.rng = rng; this.drops = []; this.rings = []; this.texts = []; }
  splash(x, y, n = 26, power = 1) {
    for (let i = 0; i < n; i++) {
      const a = this.rng.range(-Math.PI * 0.85, -Math.PI * 0.15);
      const sp = this.rng.range(60, 300) * power;
      this.drops.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: this.rng.range(0.5, 1.1), r: this.rng.range(1.4, 3.6) });
    }
    this.ring(x, y, 10 + power * 16);
  }
  ring(x, y, r = 14) { this.rings.push({ x, y, r, life: 1 }); }
  text(x, y, str, color = '#ffe9a8', size = 30) {
    this.texts.push({ x, y, str, color, size, life: 1.6 });
  }
  update(dt) {
    for (const d of this.drops) { d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt; }
    this.drops = this.drops.filter((d) => d.life > 0);
    for (const r of this.rings) { r.r += 62 * dt; r.life -= dt * 0.75; }
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const t of this.texts) { t.y -= 42 * dt; t.life -= dt; }
    this.texts = this.texts.filter((t) => t.life > 0);
  }
  draw(ctx) {
    ctx.save();
    for (const r of this.rings) {
      ctx.strokeStyle = `rgba(235,248,255,${0.55 * r.life})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(240,250,255,0.9)';
    for (const d of this.drops) {
      ctx.globalAlpha = Math.min(1, d.life * 2);
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, t.life);
      ctx.font = `800 ${t.size}px system-ui, sans-serif`;
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,26,40,0.75)';
      ctx.strokeText(t.str, t.x, t.y);
      ctx.fillStyle = t.color; ctx.fillText(t.str, t.x, t.y);
    }
    ctx.restore();
  }
}
