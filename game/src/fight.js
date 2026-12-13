// fight.js — the reel-in duel, as a pure model (no canvas) so the balance
// sim can prove it: reeling gains line but builds tension; the fish telegraphs
// a surge, then runs — reeling through a run spikes tension toward a snap,
// releasing lets it cool while the fish takes line back. Stamina drains as
// the fish is worked, so late surges are weaker. Mashing = snapped line.
import { clamp } from './config.js';

export function createFight(fish, castPower, rng) {
  const kg = fish.kg, sp = fish.species;
  return {
    fish,
    distance: 36 + castPower * 50,        // metres of line out, 0 = landed
    tension: 18,                          // 0..100+, snap past the line limit
    stamina: sp.stamina * (0.7 + kg * 0.35),
    maxStamina: sp.stamina * (0.7 + kg * 0.35),
    phase: 'calm',                        // calm | telegraph | surge
    phaseT: rng.range(1.6, 2.8),
    angle: 0,                             // -1..1, steered with A/D
    fishAngle: rng.range(-0.5, 0.5),      // where the fish wants to run
    snagRisk: 0,
    overTensionT: 0,
    elapsed: 0,
  };
}

// gear: {rod, line, reel} levels 0..3. Returns events: 'surge'|'telegraph'|
// 'snap'|'landed'|'snagged' (or null). Mutates f.
export function stepFight(f, dt, { reeling, steer = 0, gear, spot, rng }) {
  const sp = f.fish.species;
  const tired = 1 - 0.55 * (1 - f.stamina / f.maxStamina);   // 1 → 0.45
  f.elapsed += dt;
  f.angle = clamp(f.angle + steer * dt * 1.6, -1, 1);
  f.phaseT -= dt;
  let event = null;
  if (f.phaseT <= 0) {
    if (f.phase === 'calm') { f.phase = 'telegraph'; f.phaseT = 0.55; f.fishAngle = rng.range(-1, 1); event = 'telegraph'; }
    else if (f.phase === 'telegraph') { f.phase = 'surge'; f.phaseT = rng.range(0.8, 1.3) * tired; event = 'surge'; }
    else { f.phase = 'calm'; f.phaseT = rng.range(1.7, 3.0) / Math.max(0.5, tired); }
  }
  const surging = f.phase === 'surge';
  const pull = sp.strength * (0.55 + f.fish.kg * 0.22) * tired;

  if (reeling) {
    const winch = (13 + gear.reel * 3.5) / (0.7 + pull * 0.32);
    f.distance -= winch * dt * (surging ? 0.25 : 1);
    f.tension += dt * (10 + pull * 6.5 - gear.rod * 2) * (surging ? 3.4 : 1);
    f.stamina -= dt * 0.22 * (surging ? 0.4 : 1);
  } else {
    f.tension -= dt * 40;
    f.distance += dt * (surging ? 6 * pull : 1.1 * pull);
    f.stamina -= dt * (surging ? 0.3 : 0.02);
  }
  // steering your rod toward the fish's run keeps it off the rocks
  const misaligned = Math.abs(f.fishAngle - f.angle);
  if (spot.snag > 0 && surging && misaligned > 0.7) f.snagRisk += dt * spot.snag * misaligned;
  else f.snagRisk = Math.max(0, f.snagRisk - dt * 0.18);
  f.tension = clamp(f.tension, 0, 130);
  f.distance = clamp(f.distance, 0, 120);

  const limit = 100 + gear.line * 9;
  if (f.tension > limit) { f.overTensionT += dt; if (f.overTensionT > 0.32) return 'snap'; }
  else f.overTensionT = Math.max(0, f.overTensionT - dt * 2);
  if (f.snagRisk > 1) return 'snagged';
  if (f.distance <= 0.5) return 'landed';
  return event;
}
export const tensionState = (f, gear) => {
  const limit = 100 + gear.line * 9;
  return f.tension > limit * 0.82 ? 'danger' : f.tension > limit * 0.55 ? 'hot' : 'safe';
};
