// game.js — Emberlake Angler's state machine and scene composition.
// One day, dawn→dusk: aim & cast (depth picks the fish), read the bobber,
// hook on the bite, then win the tension duel. Between casts: move spots,
// swap bait, spend the stringer's value in the tackle shop, check the log.
import { W, H, DAY_START, DAY_END, DAY_SECONDS, START_COINS, BAITS, clamp, lerp } from './config.js';
import { SPOTS, spotById } from './spots.js';
import { SPECIES, rollFish, speciesById } from './species.js';
import { paletteAt } from './daycycle.js';
import { createFight, stepFight } from './fight.js';
import { Logbook } from './logbook.js';
import { shopRows, buyRow } from './shop.js';
import { Particles } from './particles.js';
import { drawSky } from './render-sky.js';
import { drawWater } from './render-water.js';
import { makeAmbient, updateAmbient, drawAmbient, drawFish } from './render-fish.js';
import { drawDock, drawAngler, drawLine, drawBobber, rodTip } from './render-angler.js';
import * as hud from './hud.js';

export class Game {
  constructor(rng, input, sound, { seeded = false } = {}) {
    this.rng = rng; this.input = input; this.sound = sound; this.seeded = seeded;
    this.particles = new Particles(rng);
    this.ambient = makeAmbient(rng, SPECIES);
    this.reset();
    if (!seeded) this.load();
  }
  reset() {
    this.s = {
      time: 0, hour: DAY_START + 0.15, day: 1, coins: START_COINS,
      gear: { rod: 0, line: 0, reel: 0 }, bait: 'worm',
      baitStock: { worm: 8, corn: 4, lure: 2 },
      spot: SPOTS[0], log: new Logbook(), lastCatch: null, muted: false,
    };
    this.mode = 'title';            // title|idle|charging|casting|waiting|bite|fight|landed|summary
    this.shopOpen = false; this.logOpen = false; this.paused = false;
    this.power = 0; this.bobber = { x: 760, y: 520 };
    this.castAnim = null; this.wait = null; this.fight = null;
    this.hooked = null; this.toast = null; this.needRelease = false;
    this.suppressCharge = false; this.reelSpin = 0; this.birdT = 4;
    this.leapFish = null; this.pendingSummary = false;
  }
  save() {
    if (this.seeded) return;
    try {
      const s = this.s;
      localStorage.setItem('emberlake-angler', JSON.stringify({
        coins: s.coins, gear: s.gear, baitStock: s.baitStock, day: s.day,
        entries: s.log.entries.slice(0, 40), best: s.log.best, totalCoins: s.log.totalCoins,
      }));
    } catch { /* private mode etc. — game still works */ }
  }
  load() {
    try {
      const d = JSON.parse(localStorage.getItem('emberlake-angler') || 'null');
      if (!d) return;
      Object.assign(this.s, { coins: d.coins ?? START_COINS, gear: d.gear, baitStock: d.baitStock, day: d.day || 1 });
      this.s.log.entries = d.entries || []; this.s.log.best = d.best || {};
      this.s.log.totalCoins = d.totalCoins || 0;
    } catch { /* ignore corrupt save */ }
  }

  // ---------- helpers ----------
  say(str, secs = 2.6) { this.toast = { str, until: this.s.time + secs }; }
  depthOf(power) { return clamp(power * (0.72 + this.s.gear.rod * 0.14), 0.04, 1); }
  bobberFor(depth) { return { x: 462 + depth * 590, y: 624 - depth * 198 }; }
  ensureBait() {
    if (this.s.baitStock[this.s.bait] > 0) return true;
    const alt = BAITS.find((b) => this.s.baitStock[b.id] > 0);
    if (alt) { this.s.bait = alt.id; this.say(`Out of bait — switched to ${alt.name}`); return true; }
    this.say('No bait left! Press B for the tackle shop 🛒', 3.4);
    this.sound.denied();
    return false;
  }
  setSpot(id) {
    if (this.s.spot.id === id) return;
    this.s.spot = spotById(id);
    this.say(`📍 ${this.s.spot.name} — ${this.s.spot.blurb}`, 3);
    this.sound.plop();
  }
  cycleSpot(dir) {
    const i = SPOTS.findIndex((p) => p.id === this.s.spot.id);
    this.setSpot(SPOTS[(i + dir + SPOTS.length) % SPOTS.length].id);
  }

  // ---------- flow ----------
  startDay() {
    this.s.hour = DAY_START + 0.05;
    this.s.log.newDay();
    this.mode = 'idle'; this.pendingSummary = false;
    this.say(`🌅 Day ${this.s.day} — trout feed at dawn. Tight lines!`, 3.4);
  }
  releaseCast() {
    const depth = this.depthOf(this.power);
    const to = this.bobberFor(depth);
    const tip = rodTip(-0.62, 0);
    this.castAnim = { t: 0, dur: 0.68, from: { x: tip.x, y: tip.y }, to, depth, power: this.power };
    this.mode = 'casting';
    this.sound.cast();
  }
  landBobber() {
    const { depth, power } = this.castAnim;
    this.bobber = { ...this.castAnim.to };
    this.castAnim = null;
    this.particles.splash(this.bobber.x, this.bobber.y, 16, 0.7);
    this.particles.ring(this.bobber.x, this.bobber.y, 12);
    this.sound.plop();
    // the fish that will bite is decided now, by spot+hour+bait+depth
    const fish = rollFish(this.rng, {
      spotId: this.s.spot.id, hour: this.s.hour, baitId: this.s.bait,
      depth, sizeBonus: this.s.spot.sizeBonus,
    });
    const affinity = fish.species.baits[this.s.bait] ?? 1;
    const waitSecs = this.rng.range(2.0, 4.4) * this.s.spot.bitePace / Math.sqrt(affinity);
    // nearest ambient fish becomes the interested one, wearing the species' colours
    let near = this.ambient[0], best = 1e9;
    for (const f of this.ambient) {
      const d = Math.abs(f.x - this.bobber.x) + Math.abs(f.y - this.bobber.y);
      if (d < best) { best = d; near = f; }
    }
    near.sp = fish.species;
    near.size = clamp(52 + fish.kg * 26, 54, 150);
    this.wait = {
      fish, power, depth, t: 0, biteAt: waitSecs, nibbleAt: waitSecs * this.rng.range(0.35, 0.6),
      nibbled: false, dip: 0, watcher: near,
    };
    this.mode = 'waiting';
  }
  hookFish() {
    this.hooked = this.wait.fish;
    this.fight = createFight(this.hooked, this.wait.power, this.rng);
    this.wait = null;
    this.mode = 'fight';
    this.sound.hook(); this.sound.splash();
    this.particles.splash(this.bobber.x, this.bobber.y, 34, 1.15);
    this.say(`💪 ${this.hooked.species.name} on! Reel in bursts — release when it runs!`, 3);
  }
  loseFish(reason) {
    this.s.baitStock[this.s.bait] = Math.max(0, this.s.baitStock[this.s.bait] - 1);
    this.fight = null; this.wait = null; this.hooked = null;
    this.mode = 'idle';
    this.say(reason, 3.2);
    this.save();
    if (this.pendingSummary) this.endDay();
  }
  landFish() {
    const fish = this.hooked;
    this.s.baitStock[this.s.bait] = Math.max(0, this.s.baitStock[this.s.bait] - 1);
    this.s.coins += fish.coins;
    this.s.lastCatch = this.s.log.add(fish, this.s.hour);
    this.fight = null; this.hooked = null;
    this.mode = 'landed';
    this.sound.land(); this.sound.coin();
    if (this.s.lastCatch.record) this.sound.fanfare();
    this.particles.splash(430, 596, 40, 1.3);
    this.particles.text(640, 470, `+${fish.coins} 🪙`, '#ffd166', 40);
    this.save();
  }
  endDay() {
    this.mode = 'summary'; this.pendingSummary = false;
    this.shopOpen = this.logOpen = false;
    this.sound.fanfare();
    this.save();
  }

  // ---------- update ----------
  update(dt) {
    const s = this.s, inp = this.input;
    if (inp.wasPressed('KeyM')) { s.muted = !s.muted; this.sound.setMuted(s.muted); }
    if (inp.wasPressed('KeyP') && this.mode !== 'title') this.paused = !this.paused;
    if (this.paused) return;
    s.time += dt;
    if (!inp.held) { this.needRelease = false; this.suppressCharge = false; }

    if (this.showcase) { // ?shot= preset: hold the pose, keep water/particles alive
      updateAmbient(this.ambient, dt, s.time, null);
      this.particles.update(dt);
      return;
    }
    const panelsBlock = this.shopOpen || this.logOpen;
    // clock: runs while fishing, rests in panels/title/summary
    if (!['title', 'summary'].includes(this.mode) && !panelsBlock) {
      s.hour += dt * (DAY_END - DAY_START) / DAY_SECONDS;
      if (s.hour >= DAY_END) {
        s.hour = DAY_END;
        if (['idle', 'waiting', 'bite', 'charging'].includes(this.mode)) { this.wait = null; this.endDay(); }
        else this.pendingSummary = true;
      }
    }
    // dawn/dusk birdsong
    this.birdT -= dt;
    if (this.birdT <= 0) { this.birdT = this.rng.range(3, 8); if (s.hour < 9 || s.hour > 17) this.sound.bird(); }

    this.handleClicks();
    if (inp.wasPressed('KeyB') && ['idle', 'landed'].includes(this.mode)) {
      this.shopOpen = !this.shopOpen; if (this.shopOpen) this.logOpen = false;
    }
    if (inp.wasPressed('KeyL', 'Tab') && this.mode !== 'title') {
      this.logOpen = !this.logOpen; if (this.logOpen) this.shopOpen = false;
    }
    if (inp.wasPressed('KeyR') && this.mode !== 'title') {
      this.fight = this.wait = null; this.shopOpen = this.logOpen = false; this.startDay();
    }
    if (panelsBlock) { this.particles.update(dt); updateAmbient(this.ambient, dt, s.time, null); return; }

    const actPressed = inp.wasPressed('Space', 'Pointer');
    switch (this.mode) {
      case 'title':
        if (actPressed) {
          this.sound.ensure(); this.sound.startAmbience();
          this.leapFish = null; this.needRelease = true;
          this.startDay();
        }
        break;
      case 'summary':
        if (actPressed) { s.day++; this.needRelease = true; this.startDay(); this.save(); }
        break;
      case 'landed':
        if (actPressed) {
          this.needRelease = true;
          if (this.pendingSummary) this.endDay(); else this.mode = 'idle';
        }
        break;
      case 'idle': {
        if (inp.wasPressed('KeyA', 'ArrowLeft')) this.cycleSpot(-1);
        if (inp.wasPressed('KeyD', 'ArrowRight')) this.cycleSpot(1);
        BAITS.forEach((b, i) => { if (inp.wasPressed('Digit' + (i + 1))) { s.bait = b.id; this.say(`${b.icon} ${b.name} on the hook — loved by ${b.blurb}`); } });
        if (inp.held && !this.needRelease && !this.suppressCharge && this.ensureBait()) {
          this.mode = 'charging'; this.power = 0;
        }
        break;
      }
      case 'charging': {
        this.power = clamp(this.power + dt / 1.15, 0, 1);
        if (!inp.held) this.releaseCast();
        break;
      }
      case 'casting': {
        const c = this.castAnim;
        c.t += dt / c.dur;
        if (c.t >= 1) this.landBobber();
        break;
      }
      case 'waiting': {
        const w = this.wait;
        w.t += dt;
        w.dip = Math.max(0, w.dip - dt * 26);
        if (!w.nibbled && w.t >= w.nibbleAt) {
          w.nibbled = true; w.dip = 7; this.sound.nibble();
          this.particles.ring(this.bobber.x, this.bobber.y, 8);
        }
        if (actPressed) { // struck too soon
          this.particles.splash(this.bobber.x, this.bobber.y, 20, 0.8);
          this.sound.splash();
          this.loseFish('Too soon! It felt the hook and bolted. Wait for the dive…');
          this.needRelease = true;
        } else if (w.t >= w.biteAt) {
          this.mode = 'bite'; w.biteT = 0;
          w.biteWindow = w.fish.species.id === 'eel' || w.fish.species.id === 'pike' ? 0.78 : 0.95;
          this.sound.bite();
          this.particles.splash(this.bobber.x, this.bobber.y, 22, 0.9);
        }
        break;
      }
      case 'bite': {
        const w = this.wait;
        w.biteT += dt; w.dip = 16;
        if (actPressed) this.hookFish();
        else if (w.biteT > w.biteWindow) {
          this.sound.splash();
          this.loseFish('Too slow — it spat the hook. Tap the instant it dives!');
        }
        break;
      }
      case 'fight': {
        const reeling = inp.held && !this.needRelease;
        if (reeling) {
          this.reelSpin += dt * 14;
          if (Math.random() < dt * 9) this.sound.reelClick();
        }
        const ev = stepFight(this.fight, dt, {
          reeling, steer: inp.axis(), gear: s.gear, spot: s.spot, rng: this.rng,
        });
        const fp = this.fightFishPos();
        if (ev === 'telegraph') this.particles.ring(fp.x, fp.y + 14, 16);
        if (ev === 'surge') { this.sound.splash(); this.particles.splash(fp.x, fp.y + 12, 30, 1.1); }
        if (reeling && Math.random() < dt * 5) this.particles.splash(fp.x, fp.y + 12, 8, 0.6);
        if (ev === 'snap') { this.sound.snap(); this.loseFish('💥 SNAP! The line parted. Release while it runs!'); }
        else if (ev === 'snagged') { this.sound.snap(); this.loseFish('🪨 Snagged on the rocks! Steer with A/D at Rocky Point.'); }
        else if (ev === 'landed') this.landFish();
        break;
      }
    }
    const attract = this.wait ? { fish: this.wait.watcher, x: this.bobber.x, y: this.bobber.y } : null;
    updateAmbient(this.ambient, dt, s.time, attract);
    this.particles.update(dt);
  }

  handleClicks() {
    const s = this.s;
    for (const c of this.input.clicks) {
      if (this.shopOpen) {
        const rows = shopRows(s);
        let hit = false;
        rows.forEach((row, i) => {
          const r = hud.shopRowRect(i);
          if (c.x >= r.x && c.x <= r.x + r.w && c.y >= r.y && c.y <= r.y + r.h) {
            hit = true;
            const res = buyRow(s, row);
            if (res === 'bought') { this.sound.buy(); this.say(`Bought: ${row.name}`); this.save(); }
            else if (res === 'poor') { this.sound.denied(); this.say('Not enough coins — catch more fish! 🎣'); }
            else this.sound.denied();
          }
        });
        if (!hit) this.shopOpen = false;
        this.suppressCharge = true;
        continue;
      }
      if (this.logOpen) { this.logOpen = false; this.suppressCharge = true; continue; }
      if (this.mode === 'idle') {
        for (const sign of hud.SPOT_SIGNS) {
          if (c.x >= sign.x && c.x <= sign.x + sign.w && c.y >= sign.y && c.y <= sign.y + sign.h) {
            this.setSpot(sign.id); this.suppressCharge = true;
          }
        }
        BAITS.forEach((b, i) => {
          const x = 18 + i * 128;
          if (c.x >= x && c.x <= x + 118 && c.y >= 86 && c.y <= 126) { s.bait = b.id; this.suppressCharge = true; }
        });
      }
    }
  }

  fightFishPos() {
    const f = this.fight;
    const t = clamp(f.distance / 100, 0, 1);
    const leap = f.phase === 'surge' ? Math.sin(clamp(1 - f.phaseT, 0, 1) * Math.PI) * 34 : 0;
    return {
      x: lerp(448, 1010, t) + f.angle * 46,
      y: lerp(606, 452, t) - leap + Math.sin(this.s.time * 6) * 4,
      size: clamp(84 + f.fish.kg * 30, 92, 210),
    };
  }
  castBobberPos() {
    const c = this.castAnim;
    const t = clamp(c.t, 0, 1);
    return {
      x: lerp(c.from.x, c.to.x, t),
      y: lerp(c.from.y, c.to.y, t) - Math.sin(t * Math.PI) * (150 + c.power * 130),
    };
  }
  rodPose() {
    const s = this.s;
    switch (this.mode) {
      case 'charging': return { rodAngle: -0.62 - this.power * 0.5, bend: this.power * 0.35, lean: -this.power * 0.5, reelSpin: this.reelSpin };
      case 'casting': return { rodAngle: -0.62 + Math.sin(clamp(this.castAnim.t, 0, 1) * Math.PI) * 0.55, bend: 0.12, lean: 0.5, reelSpin: this.reelSpin };
      case 'fight': return {
        rodAngle: -0.52 + this.fight.angle * 0.16,
        bend: clamp(this.fight.tension / 108, 0.08, 1),
        lean: clamp(this.fight.tension / 160, 0, 0.75), reelSpin: this.reelSpin,
      };
      case 'landed': return { rodAngle: -0.95, bend: 0.1, lean: 0.2, reelSpin: this.reelSpin };
      case 'waiting': case 'bite': return { rodAngle: -0.56, bend: this.mode === 'bite' ? 0.3 : 0.05, lean: 0.12, reelSpin: this.reelSpin };
      default: return { rodAngle: -0.62 + Math.sin(s.time * 0.8) * 0.03, bend: 0.03, lean: 0, reelSpin: this.reelSpin };
    }
  }
  prompt() {
    const s = this.s;
    switch (this.mode) {
      case 'idle': return s.baitStock[s.bait] > 0
        ? 'Hold SPACE / press & hold to cast'
        : 'No bait! Press B for the tackle shop';
      case 'charging': return 'Release to throw — deeper water, bigger fish';
      case 'waiting': return this.wait?.nibbled ? 'Something\'s tasting it… wait… wait…' : 'Watch the bobber…';
      case 'bite': return '❗ NOW! Tap SPACE to hook it!';
      case 'fight': return this.fight.phase === 'surge' ? 'RELEASE — it\'s running!' : 'Hold to reel · release on the run';
      default: return null;
    }
  }

  // ---------- draw ----------
  draw(ctx) {
    const s = this.s;
    const pal = paletteAt(s.hour);
    drawSky(ctx, pal, s.time);
    drawWater(ctx, pal, s.time, s.spot.id);
    drawAmbient(ctx, this.ambient, s.time);
    drawDock(ctx, pal, s.time);

    const pose = this.rodPose();
    const tip = rodTip(pose.rodAngle, pose.bend);
    // line + bobber / fish, under the angler's hands but over the water
    if (this.mode === 'casting') {
      const p = this.castBobberPos();
      drawLine(ctx, tip, p.x, p.y, 0.25, s.time);
      drawBobber(ctx, p.x, p.y, 0, s.time);
    } else if (this.mode === 'waiting' || this.mode === 'bite') {
      drawLine(ctx, tip, this.bobber.x, this.bobber.y - 16, this.mode === 'bite' ? 0.6 : 0.14, s.time);
      drawBobber(ctx, this.bobber.x, this.bobber.y, this.wait?.dip || 0, s.time);
      if (this.mode === 'bite') hud.drawBiteMark(ctx, this.bobber.x, this.bobber.y, s.time);
    } else if (this.mode === 'fight') {
      const fp = this.fightFishPos();
      const sp = this.fight.fish.species;
      drawFish(ctx, sp, fp.x, fp.y, fp.size,
        this.fight.phase === 'surge' ? 0.35 : Math.sin(s.time * 7) * 0.16, -1,
        { wiggle: s.time * 16 });
      drawLine(ctx, tip, fp.x - fp.size * 0.42, fp.y - 6, clamp(this.fight.tension / 110, 0, 1), s.time);
    } else if (this.leapFish) {
      const lf = this.leapFish;
      drawFish(ctx, lf.sp, lf.x, lf.y, lf.size, lf.angle, -1, { wiggle: s.time * 12 });
      drawLine(ctx, tip, lf.x - lf.size * 0.4, lf.y - 10, 0.72, s.time);
      drawBobber(ctx, lf.x - 120, lf.y + 96, 4, s.time);
    } else if (this.mode === 'idle' || this.mode === 'charging') {
      // bait dangling from the rod tip, ready to throw
      const bx = tip.x + 6, by = tip.y + 74 + Math.sin(s.time * 2.2) * 5;
      drawLine(ctx, tip, bx, by - 18, 0.05, s.time);
      drawBobber(ctx, bx, by, 0, s.time);
    }
    drawAngler(ctx, pose);
    this.particles.draw(ctx);

    const view = { ...s, mode: this.mode, shopOpen: this.shopOpen, logOpen: this.logOpen };
    hud.drawHud(ctx, view);
    if (this.mode === 'charging') hud.drawPowerMeter(ctx, this.power);
    if (this.mode === 'fight') hud.drawTensionMeter(ctx, this.fight, s.gear, s.time);
    const prompt = this.mode === 'fight' ? null : this.prompt(); // tension meter carries the fight text
    if (prompt && !this.shopOpen && !this.logOpen) {
      hud.drawPrompt(ctx, prompt, this.mode === 'bite' || (this.mode === 'fight' && this.fight.phase === 'surge'), s.time);
    }
    if (this.toast && s.time < this.toast.until && this.mode !== 'title') {
      hud.drawPrompt(ctx, this.toast.str, false, s.time);
    }
    if (this.mode === 'landed') hud.drawCatchCard(ctx, view);
    if (this.logOpen) hud.drawLogPanel(ctx, view);
    if (this.shopOpen) hud.drawShopPanel(ctx, view);
    if (this.mode === 'summary') hud.drawSummary(ctx, view);
    if (this.mode === 'title') hud.drawTitle(ctx, view, s.time);
    if (this.paused) hud.drawPause(ctx, view);
  }
}
export { speciesById };
