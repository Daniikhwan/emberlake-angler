// species.js — the eight Emberlake species: where and when they feed, what
// bait they love, how hard they fight, what they are worth, and how they look.
// pickSpecies() folds spot + hour + bait + cast depth into one weighted table,
// so reading the lake (not mashing) is what fills the logbook.

export const SPECIES = [
  { id: 'perch', name: 'Ember Perch', shape: 'perch', minKg: 0.15, maxKg: 0.9,
    coinsPerKg: 55, strength: 0.55, stamina: 0.7,
    spots: { shallows: 10, channel: 3, rocky: 5 },
    baits: { worm: 1.8, corn: 0.7, lure: 0.8 },
    hours: [[6, 11, 1.5], [11, 16, 1], [16, 19, 1.3]], depthPref: 0.3,
    colors: { body: '#e07b39', belly: '#ffd9a8', fin: '#b34a1e', stripe: '#7a3312', pattern: 'bars' } },
  { id: 'trout', name: 'Dawn Trout', shape: 'trout', minKg: 0.4, maxKg: 2.4,
    coinsPerKg: 85, strength: 0.95, stamina: 1.0,
    spots: { shallows: 5, channel: 8, rocky: 4 },
    baits: { worm: 1.6, corn: 0.5, lure: 1.3 },
    hours: [[6, 9.5, 2.4], [9.5, 15, 0.7], [15, 19, 1.4]], depthPref: 0.55,
    colors: { body: '#7fa8a0', belly: '#f2e3c8', fin: '#d98a68', stripe: '#e88ca0', pattern: 'spots' } },
  { id: 'carp', name: 'Reed Carp', shape: 'carp', minKg: 0.8, maxKg: 4.5,
    coinsPerKg: 48, strength: 1.05, stamina: 1.5,
    spots: { shallows: 9, channel: 4, rocky: 2 },
    baits: { worm: 1.1, corn: 2.2, lure: 0.3 },
    hours: [[6, 10, 1], [10, 16, 1.6], [16, 19, 1.2]], depthPref: 0.35,
    colors: { body: '#b08a4a', belly: '#e8d2a0', fin: '#8a652e', stripe: '#6e4f22', pattern: 'scales' } },
  { id: 'bass', name: 'Sunback Bass', shape: 'bass', minKg: 0.5, maxKg: 3.2,
    coinsPerKg: 78, strength: 1.15, stamina: 1.1,
    spots: { shallows: 4, channel: 5, rocky: 8 },
    baits: { worm: 0.8, corn: 0.6, lure: 2.0 },
    hours: [[6, 9, 0.8], [9, 16, 1.7], [16, 19, 1.1]], depthPref: 0.5,
    colors: { body: '#5d7d43', belly: '#e6e8c8', fin: '#40582c', stripe: '#2e4420', pattern: 'band' } },
  { id: 'pike', name: 'Rocky Pike', shape: 'pike', minKg: 0.9, maxKg: 5.5,
    coinsPerKg: 95, strength: 1.45, stamina: 1.2,
    spots: { shallows: 1, channel: 4, rocky: 10 },
    baits: { worm: 0.4, corn: 0.2, lure: 2.4 },
    hours: [[6, 10, 1.4], [10, 15, 0.9], [15, 19, 1.6]], depthPref: 0.6,
    colors: { body: '#6b7f4e', belly: '#dfe3bc', fin: '#4c5c36', stripe: '#e8e4b0', pattern: 'beans' } },
  { id: 'catfish', name: 'Channel Catfish', shape: 'catfish', minKg: 1.2, maxKg: 7.5,
    coinsPerKg: 70, strength: 1.35, stamina: 1.9,
    spots: { shallows: 1, channel: 10, rocky: 3 },
    baits: { worm: 1.9, corn: 0.8, lure: 0.5 },
    hours: [[6, 12, 0.5], [12, 16.5, 0.9], [16.5, 19, 2.6]], depthPref: 0.85,
    colors: { body: '#5a6274', belly: '#c9cdd6', fin: '#3e4454', stripe: '#2c313e', pattern: 'plain' } },
  { id: 'eel', name: 'Mist Eel', shape: 'eel', minKg: 0.3, maxKg: 1.8,
    coinsPerKg: 120, strength: 0.9, stamina: 1.3,
    spots: { shallows: 2, channel: 6, rocky: 5 },
    baits: { worm: 1.4, corn: 0.3, lure: 1.6 },
    hours: [[6, 8, 1.8], [8, 16, 0.4], [16, 19, 2.0]], depthPref: 0.75,
    colors: { body: '#7d8b99', belly: '#d7dde2', fin: '#5a6875', stripe: '#46525e', pattern: 'plain' } },
  { id: 'koi', name: 'Golden Koi', shape: 'koi', minKg: 0.6, maxKg: 2.8,
    coinsPerKg: 320, strength: 1.0, stamina: 1.0, rare: true,
    spots: { shallows: 0.55, channel: 0.2, rocky: 0.2 },
    baits: { worm: 0.7, corn: 2.2, lure: 0.2 },
    hours: [[6, 7.5, 2.2], [7.5, 16.5, 0.12], [16.5, 19, 2.6]], depthPref: 0.4,
    colors: { body: '#f2a81d', belly: '#ffe9b8', fin: '#e07b1e', stripe: '#fff3d0', pattern: 'patches' } },
];

const hourFactor = (sp, hour) => {
  for (const [a, b, f] of sp.hours) if (hour >= a && hour < b) return f;
  return 0.4;
};

// Full weight table for the current situation — also used by the balance sim.
export function speciesWeights({ spotId, hour, baitId, depth = 0.5 }) {
  return SPECIES.map((sp) => {
    const depthFit = 1 - Math.abs(depth - sp.depthPref) * 0.85;
    const w = (sp.spots[spotId] || 0.2) * (sp.baits[baitId] ?? 1) *
      hourFactor(sp, hour) * Math.max(0.12, depthFit);
    return { sp, w };
  });
}

// Roll one hooked fish: species, weight (skewed small, spot-scaled), length, value.
export function rollFish(rng, situation) {
  const { sp } = rng.weighted(speciesWeights(situation));
  const t = Math.pow(rng.next(), 1.6);                 // most fish are modest
  const kg = +(sp.minKg + (sp.maxKg - sp.minKg) * t * (situation.sizeBonus || 1)).toFixed(2);
  const cm = Math.round(14 + Math.cbrt(kg) * 26 + rng.range(-2, 2));
  const coins = Math.max(4, Math.round(kg * sp.coinsPerKg));
  return { species: sp, kg, cm, coins };
}
export const speciesById = (id) => SPECIES.find((s) => s.id === id);
