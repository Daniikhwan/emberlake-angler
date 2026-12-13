// audio.js — every sound is synthesized with WebAudio: cast whoosh, plop,
// nibble, bite sting, reel clicks, splashes, coin chime, dawn birdsong and
// a soft water bed. No audio files, no network. M toggles mute.
export class Sound {
  constructor() { this.ctx = null; this.muted = false; this.ambienceOn = false; }
  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return false; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }
  tone(freq, dur, { type = 'sine', vol = 0.16, slide = 0, delay = 0 } = {}) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  noise(dur, { vol = 0.14, freq = 900, q = 0.8, delay = 0, slideTo = 0 } = {}) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, (dur * this.ctx.sampleRate) | 0);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    if (slideTo) f.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t0);
  }
  cast() { this.noise(0.34, { vol: 0.10, freq: 500, slideTo: 1900, q: 1.6 }); }
  plop() { this.tone(340, 0.16, { vol: 0.18, slide: -230 }); this.noise(0.12, { vol: 0.07, freq: 700 }); }
  nibble() { this.tone(620, 0.07, { type: 'triangle', vol: 0.08 }); }
  bite() { this.tone(880, 0.12, { type: 'square', vol: 0.10 }); this.tone(1174, 0.2, { type: 'square', vol: 0.10, delay: 0.09 }); }
  hook() { this.noise(0.2, { vol: 0.14, freq: 1200, slideTo: 400 }); this.tone(220, 0.18, { type: 'triangle', vol: 0.14, slide: 160 }); }
  reelClick() { this.noise(0.03, { vol: 0.05, freq: 2600, q: 3 }); }
  splash(big = false) { this.noise(big ? 0.5 : 0.28, { vol: big ? 0.2 : 0.12, freq: 800, slideTo: 300 }); }
  snap() { this.noise(0.1, { vol: 0.2, freq: 3200, q: 2 }); this.tone(1400, 0.25, { vol: 0.08, slide: -1100 }); }
  land() { this.tone(120, 0.22, { type: 'triangle', vol: 0.2, slide: -50 }); this.splash(true); }
  coin() { this.tone(1318, 0.1, { type: 'triangle', vol: 0.12 }); this.tone(1760, 0.22, { type: 'triangle', vol: 0.12, delay: 0.08 }); }
  buy() { this.coin(); this.tone(880, 0.14, { type: 'triangle', vol: 0.1, delay: 0.16 }); }
  denied() { this.tone(196, 0.18, { type: 'square', vol: 0.07 }); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.34, { type: 'triangle', vol: 0.13, delay: i * 0.13 })); }
  bird() {
    const f = 2200 + Math.random() * 900;
    this.tone(f, 0.09, { vol: 0.035, slide: 500 });
    this.tone(f * 1.15, 0.08, { vol: 0.03, slide: -400, delay: 0.12 });
  }
  startAmbience() {
    if (this.ambienceOn || !this.ensure()) return;
    this.ambienceOn = true;
    const len = 2 * this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.03 * w) / 1.03; d[i] = last * 3.2; }
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 480;
    const g = this.ctx.createGain(); g.gain.value = 0.05;
    const lfo = this.ctx.createOscillator(), lg = this.ctx.createGain();
    lfo.frequency.value = 0.14; lg.gain.value = 0.02;
    lfo.connect(lg).connect(g.gain);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(); lfo.start();
    this.ambGain = g;
  }
  setMuted(m) { this.muted = m; if (this.ambGain) this.ambGain.gain.value = m ? 0 : 0.05; }
}
