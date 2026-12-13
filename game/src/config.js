// config.js — every tunable number in one place: canvas, day clock, spots, gear, zones.
export const W = 1280;
export const H = 720;
export const WATER_Y = 438;          // surface line of the lake
export const DOCK_X = 118;           // left edge of the wooden dock
export const ANGLER_X = 252;
export const ANGLER_Y = 512;         // feet on the dock planks
export const DAY_START = 6 * 60;     // 06:00 in minutes
export const DAY_END = 20 * 60 + 30; // last light, 20:30
export const MINUTES_PER_SECOND = 2.6; // a full day lasts about five and a half minutes

// Three places to stand. Each favours different fish and has its own mood.
export const SPOTS = [
  {
    id: 'dock', name: 'Old Dock', key: '1',
    blurb: 'Sun-warmed shallows. Easy fish, honest coins.',
    skyTint: '#ffd9a0', hill: '#4a6b57', hillFar: '#7d9b84',
    depth: 0.35, biteRate: 1.15,
  },
  {
    id: 'reeds', name: 'Reed Edge', key: '2',
    blurb: 'Ambush water. Patient fish hide in the green.',
    skyTint: '#ffe9b8', hill: '#3d6350', hillFar: '#6f9478',
    depth: 0.6, biteRate: 0.95,
  },
  {
    id: 'channel', name: 'Deep Channel', key: '3',
    blurb: 'Cold and dark. The big ones cruise here at dusk.',
    skyTint: '#f4c99b', hill: '#33505c', hillFar: '#5d7d84',
    depth: 1.0, biteRate: 0.8,
  },
];

// Where the bobber lands decides who can find it.
export const ZONES = [
  { id: 'shallows', name: 'Shallows', from: 0.0, to: 0.38, note: 'small, quick fish' },
  { id: 'edge', name: 'Reed edge', from: 0.38, to: 0.72, note: 'mixed water' },
  { id: 'deep', name: 'Deep channel', from: 0.72, to: 1.01, note: 'big, wary fish' },
];
export function zoneForDistance(frac) {
  return ZONES.find((z) => frac >= z.from && frac < z.to) || ZONES[1];
}

// Gear is bought with coins from sold fish. Each line is one upgrade track.
export const GEAR = [
  {
    id: 'rod', name: 'Rod', icon: '↝',
    tiers: [
      { name: 'Bamboo pole', cost: 0, cast: 1.0, control: 1.0 },
      { name: 'Cane rod', cost: 90, cast: 1.14, control: 1.18 },
      { name: 'Split-cane rod', cost: 240, cast: 1.28, control: 1.38 },
      { name: 'Master rod', cost: 520, cast: 1.45, control: 1.65 },
    ],
    describe: (t) => `cast ×${t.cast.toFixed(2)} · tension control ×${t.control.toFixed(2)}`,
  },
  {
    id: 'line', name: 'Line', icon: '∿',
    tiers: [
      { name: 'Cotton line', cost: 0, strength: 1.0 },
      { name: 'Waxed line', cost: 70, strength: 1.25 },
      { name: 'Silk line', cost: 190, strength: 1.55 },
      { name: 'Braided line', cost: 420, strength: 2.0 },
    ],
    describe: (t) => `holds ×${t.strength.toFixed(2)} tension`,
  },
  {
    id: 'bait', name: 'Bait & lures', icon: '✦',
    tiers: [
      { name: 'Bread crust', cost: 0, attraction: 1.0, rare: 1.0 },
      { name: 'Garden worms', cost: 60, attraction: 1.25, rare: 1.2 },
      { name: 'Brass spinner', cost: 180, attraction: 1.4, rare: 1.7 },
      { name: 'Moonlit fly', cost: 400, attraction: 1.6, rare: 2.4 },
    ],
    describe: (t) => `bites ×${t.attraction.toFixed(2)} · rare fish ×${t.rare.toFixed(2)}`,
  },
  {
    id: 'creel', name: 'Creel', icon: '▦',
    tiers: [
      { name: 'Cloth sack', cost: 0, capacity: 6 },
      { name: 'Wicker creel', cost: 80, capacity: 10 },
      { name: 'Deep creel', cost: 200, capacity: 16 },
      { name: 'Market crate', cost: 380, capacity: 26 },
    ],
    describe: (t) => `holds ${t.capacity} fish before you must sell`,
  },
];

export const FONT = '"Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif';
export const SERIF = 'Georgia, "Iowan Old Style", "Times New Roman", serif';

export function clockLabel(minutes) {
  const m = Math.max(0, Math.min(24 * 60 - 1, Math.floor(minutes)));
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

// 0 = dawn, 0.5 = noon, 1 = night. Drives sky, light and which fish feed.
export function dayPhase(minutes) {
  return Math.max(0, Math.min(1, (minutes - DAY_START) / (DAY_END - DAY_START)));
}
export function phaseName(minutes) {
  const p = dayPhase(minutes);
  if (p < 0.14) return 'Dawn';
  if (p < 0.38) return 'Morning';
  if (p < 0.58) return 'Midday';
  if (p < 0.8) return 'Afternoon';
  if (p < 0.94) return 'Dusk';
  return 'Last light';
}
