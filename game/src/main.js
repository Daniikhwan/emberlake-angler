// main.js — bootstrap: canvas, seeded RNG, input, sound, the frame loop,
// and the ?shot= showcase presets. Exposes window.__game for playtests.
import { W, H } from './config.js';
import { makeRng, seedFromUrl } from './random.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Game } from './game.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seeded = params.has('seed') || params.has('shot');
const rng = makeRng(seedFromUrl());
const input = new Input(canvas, W, H);
const sound = new Sound();
const game = new Game(rng, input, sound, { seeded });

const shot = params.get('shot');
if (shot) applyShot(game, shot);
window.__game = game;
window.__shotReady = false;

let last = performance.now(), frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  input.endFrame();
  game.draw(ctx);
  frames++;
  if (shot && frames >= 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
