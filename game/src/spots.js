// spots.js — the three fishing spots on Emberlake. Each spot changes the
// species table, bite pace, depth profile and hazards, so moving matters.
export const SPOTS = [
  {
    id: 'shallows', name: 'Reed Shallows', depth: '0.5–2 m',
    blurb: 'Warm reeds. Fast bites, small fish, koi at golden hour.',
    bitePace: 0.75,          // multiplier on wait time (lower = faster)
    sizeBonus: 0.9, snag: 0,
    skyTint: '#ffd9a0',
  },
  {
    id: 'channel', name: 'Deep Channel', depth: '4–9 m',
    blurb: 'Cold deep water. Slow bites, the biggest fish live here.',
    bitePace: 1.45, sizeBonus: 1.35, snag: 0,
    skyTint: '#9fd0ff',
  },
  {
    id: 'rocky', name: 'Rocky Point', depth: '1–4 m',
    blurb: 'Pike ambush the rocks — but a running fish can snag your line.',
    bitePace: 1.0, sizeBonus: 1.1, snag: 1.35,
    skyTint: '#ffb08a',
  },
];
export const spotById = (id) => SPOTS.find((s) => s.id === id) || SPOTS[0];
