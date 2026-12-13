// shots.js — deterministic showcase scenes for screenshots (?shot=...&seed=1).
// Each preset drops the game into a rich, representative moment: dawn title
// with a trout leaping on the line, a mid-fight pike at hot tension, a record
// catch beside the open logbook, and the golden-hour tackle shop.
import { speciesById } from './species.js';
import { spotById } from './spots.js';
import { createFight } from './fight.js';

function seedLog(game, catches) {
  const s = game.s;
  s.log.entries = []; s.log.best = {}; s.log.dayCount = 0; s.log.dayCoins = 0; s.log.totalCoins = 0;
  for (const [id, kg] of catches) {
    const sp = speciesById(id);
    const coins = Math.max(4, Math.round(kg * sp.coinsPerKg));
    s.log.add({ species: sp, kg, cm: Math.round(14 + Math.cbrt(kg) * 26), coins }, s.hour);
  }
}

export function applyShot(game, name) {
  const s = game.s;
  game.showcase = true;
  game.shopOpen = game.logOpen = false;
  if (name === 'start') {
    s.hour = 6.55; s.day = 2; s.coins = 128; s.spot = spotById('shallows');
    s.gear = { rod: 1, line: 0, reel: 0 };
    seedLog(game, [['trout', 1.42], ['perch', 0.61]]);
    game.mode = 'title';
    game.leapFish = { sp: speciesById('trout'), x: 1008, y: 474, size: 188, angle: -0.62 };
    game.particles.splash(1008, 566, 34, 1.15);
    game.particles.ring(1008, 566, 28);
  } else if (name === 'fight') {
    s.hour = 10.4; s.day = 2; s.coins = 286; s.spot = spotById('rocky');
    s.bait = 'lure'; s.gear = { rod: 1, line: 1, reel: 1 };
    seedLog(game, [['perch', 0.72], ['trout', 1.18], ['carp', 2.3], ['bass', 1.64],
      ['perch', 0.44], ['trout', 0.96], ['bass', 2.05]]);
    const fish = { species: speciesById('pike'), kg: 3.84, cm: 74, coins: 365 };
    game.hooked = fish;
    game.fight = createFight(fish, 0.8, game.rng);
    Object.assign(game.fight, { distance: 47, tension: 79, phase: 'surge', phaseT: 0.55, angle: 0.3 });
    game.mode = 'fight';
    const fp = game.fightFishPos();
    game.particles.splash(fp.x, fp.y + 16, 42, 1.35);
    game.particles.ring(fp.x, fp.y + 20, 30);
  } else if (name === 'catch') {
    s.hour = 7.25; s.day = 2; s.coins = 342; s.spot = spotById('channel');
    s.gear = { rod: 1, line: 1, reel: 0 };
    seedLog(game, [['perch', 0.58], ['carp', 1.9], ['bass', 1.22], ['eel', 0.84], ['trout', 1.05]]);
    const fish = { species: speciesById('trout'), kg: 2.16, cm: 52, coins: 184 };
    s.lastCatch = s.log.add(fish, s.hour);
    game.mode = 'landed';
    game.logOpen = true;
  } else if (name === 'shop') {
    s.hour = 17.65; s.day = 2; s.coins = 486; s.spot = spotById('shallows');
    s.bait = 'corn'; s.baitStock = { worm: 3, corn: 6, lure: 1 };
    s.gear = { rod: 1, line: 1, reel: 0 };
    seedLog(game, [['trout', 1.42], ['carp', 2.85], ['bass', 1.7], ['perch', 0.66],
      ['catfish', 3.4], ['carp', 1.35], ['eel', 1.02], ['bass', 2.2]]);
    game.mode = 'idle';
    game.shopOpen = true;
    game.logOpen = true;
  }
}
