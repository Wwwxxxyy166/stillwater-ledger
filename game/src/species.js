// species.js — the fish of Stillwater: who lives where, what they are worth,
// how hard they fight, and how each one is drawn (shape, colour, pattern).
import { clamp } from './rng.js';

// spots / zones / times are affinity weights (0 = never). fight: strength and
// stamina scale the reel fight. value is coins per kilogram, roughly.
export const SPECIES = [
  {
    id: 'sunbleak', name: 'Sunbleak', rarity: 'common',
    spots: { dock: 10, reeds: 6, channel: 2 }, zones: { shallows: 10, edge: 5, deep: 1 },
    times: { dawn: 8, morning: 10, midday: 10, afternoon: 8, dusk: 5, night: 1 },
    kg: [0.08, 0.45], valuePerKg: 55, strength: 0.35, stamina: 0.5, surges: 0.4,
    body: '#e8c96a', belly: '#fff3cf', fin: '#d99a3d', pattern: 'plain', shape: 'round', note: 'A coin of sunlight with fins.',
  },
  {
    id: 'reedperch', name: 'Reed Perch', rarity: 'common',
    spots: { dock: 5, reeds: 11, channel: 4 }, zones: { shallows: 4, edge: 10, deep: 3 },
    times: { dawn: 9, morning: 8, midday: 5, afternoon: 7, dusk: 9, night: 3 },
    kg: [0.25, 1.1], valuePerKg: 70, strength: 0.55, stamina: 0.8, surges: 0.7,
    body: '#7fa653', belly: '#e9e4b8', fin: '#c75b39', pattern: 'bars', shape: 'deep', note: 'Striped, spiny, and proud of both.',
  },
  {
    id: 'mudcarp', name: 'Mud Carp', rarity: 'common',
    spots: { dock: 8, reeds: 7, channel: 6 }, zones: { shallows: 6, edge: 8, deep: 7 },
    times: { dawn: 7, morning: 7, midday: 8, afternoon: 8, dusk: 7, night: 5 },
    kg: [0.8, 3.4], valuePerKg: 42, strength: 0.8, stamina: 1.5, surges: 0.5,
    body: '#9a7b4f', belly: '#d9c49a', fin: '#6f5636', pattern: 'scales', shape: 'heavy', note: 'Slow, stubborn, surprisingly strong.',
  },
  {
    id: 'glassminnow', name: 'Glass Minnow', rarity: 'common',
    spots: { dock: 9, reeds: 8, channel: 3 }, zones: { shallows: 10, edge: 6, deep: 1 },
    times: { dawn: 10, morning: 9, midday: 6, afternoon: 7, dusk: 8, night: 2 },
    kg: [0.04, 0.2], valuePerKg: 90, strength: 0.25, stamina: 0.35, surges: 0.9,
    body: '#bcd8dd', belly: '#f2fbfc', fin: '#8fb6bf', pattern: 'stripe', shape: 'slim', note: 'Nearly see-through. Nearly a fish.',
  },
  {
    id: 'amberjack', name: 'Amber Jack', rarity: 'uncommon',
    spots: { dock: 3, reeds: 6, channel: 8 }, zones: { shallows: 1, edge: 6, deep: 9 },
    times: { dawn: 6, morning: 8, midday: 9, afternoon: 8, dusk: 6, night: 2 },
    kg: [0.7, 2.6], valuePerKg: 95, strength: 1.0, stamina: 1.2, surges: 1.1,
    body: '#c98a3d', belly: '#f4ddae', fin: '#8a5a24', pattern: 'stripe', shape: 'torpedo', note: 'Built like it has somewhere to be.',
  },
  {
    id: 'willowpike', name: 'Willow Pike', rarity: 'uncommon',
    spots: { dock: 1, reeds: 10, channel: 5 }, zones: { shallows: 2, edge: 10, deep: 5 },
    times: { dawn: 10, morning: 7, midday: 4, afternoon: 6, dusk: 10, night: 4 },
    kg: [1.2, 4.8], valuePerKg: 110, strength: 1.25, stamina: 1.1, surges: 1.5,
    body: '#5d7d4a', belly: '#cfd8a8', fin: '#425c33', pattern: 'spots', shape: 'long', note: 'It was watching your bobber. It still is.',
  },
  {
    id: 'embertrout', name: 'Ember Trout', rarity: 'uncommon',
    spots: { dock: 2, reeds: 5, channel: 9 }, zones: { shallows: 1, edge: 5, deep: 9 },
    times: { dawn: 9, morning: 6, midday: 3, afternoon: 5, dusk: 10, night: 6 },
    kg: [0.5, 2.2], valuePerKg: 140, strength: 1.05, stamina: 1.0, surges: 1.3,
    body: '#8a6a52', belly: '#e8b48a', fin: '#c2542e', pattern: 'speckle', shape: 'torpedo', note: 'Orange as the last minute of sunset.',
  },
  {
    id: 'oldbell', name: 'Old Bell Catfish', rarity: 'rare',
    spots: { dock: 1, reeds: 3, channel: 9 }, zones: { shallows: 0, edge: 3, deep: 11 },
    times: { dawn: 4, morning: 3, midday: 2, afternoon: 4, dusk: 9, night: 12 },
    kg: [2.5, 8.5], valuePerKg: 120, strength: 1.6, stamina: 2.2, surges: 0.8,
    body: '#4d5a66', belly: '#9fb0ac', fin: '#333f47', pattern: 'plain', shape: 'heavy', whiskers: true,
    note: 'The dock bell rings when it rolls. Nobody knows why.',
  },
  {
    id: 'mirrorcarp', name: 'Mirror Carp', rarity: 'rare',
    spots: { dock: 4, reeds: 6, channel: 7 }, zones: { shallows: 3, edge: 7, deep: 8 },
    times: { dawn: 8, morning: 6, midday: 5, afternoon: 7, dusk: 9, night: 5 },
    kg: [1.5, 5.5], valuePerKg: 165, strength: 1.3, stamina: 1.9, surges: 0.9,
    body: '#c7a24d', belly: '#f6e3ae', fin: '#9a7a33', pattern: 'mirror', shape: 'heavy',
    note: 'Scales like dropped coins. The market pays accordingly.',
  },
  {
    id: 'moonkoi', name: 'Moon Koi', rarity: 'legendary',
    spots: { dock: 1, reeds: 2, channel: 6 }, zones: { shallows: 0, edge: 2, deep: 8 },
    times: { dawn: 3, morning: 1, midday: 0, afternoon: 2, dusk: 8, night: 14 },
    kg: [1.0, 3.8], valuePerKg: 420, strength: 1.45, stamina: 1.6, surges: 1.6,
    body: '#f2ead8', belly: '#ffffff', fin: '#d8c9a3', pattern: 'koi', shape: 'round',
    note: 'White as a held breath. Sell it, or keep the story?',
  },
];

export const RARITY_COLOR = { common: '#9fb8a4', uncommon: '#6fc3df', rare: '#c39bff', legendary: '#ffd166' };
export const RARITY_WEIGHT = { common: 1, uncommon: 0.55, rare: 0.2, legendary: 0.045 };

export function timeKey(minutes) {
  const h = minutes / 60;
  if (h < 8) return 'dawn';
  if (h < 11.5) return 'morning';
  if (h < 14.5) return 'midday';
  if (h < 17.5) return 'afternoon';
  if (h < 19.6) return 'dusk';
  return 'night';
}

// Pick who takes the bait, given where and when the bobber landed.
export function rollSpecies(rng, spotId, zoneId, minutes, rareBoost) {
  return rng.weighted(SPECIES, (s) => {
    const base = (s.spots[spotId] || 0) * (s.zones[zoneId] || 0) * (s.times[timeKey(minutes)] || 0);
    const rare = s.rarity === 'common' ? 1 : Math.pow(rareBoost, s.rarity === 'legendary' ? 2 : 1);
    return base * RARITY_WEIGHT[s.rarity] * rare;
  });
}

// Roll one individual fish: weight (skewed small), length, coin value.
export function rollFish(rng, species) {
  const t = Math.pow(rng.next(), 1.6);
  const kg = species.kg[0] + t * (species.kg[1] - species.kg[0]);
  const cm = Math.round(14 + Math.cbrt(kg) * 26 + rng.range(-2, 2));
  const trophy = t > 0.86;
  const value = Math.max(2, Math.round(kg * species.valuePerKg * (trophy ? 1.6 : 1)));
  return { species, kg: Math.round(kg * 100) / 100, cm, value, trophy };
}

// Draw a fish facing right, centred on (0,0), `len` pixels nose to tail.
export function drawFish(ctx, species, len, opts = {}) {
  const flip = opts.flip ? -1 : 1;
  const wiggle = opts.wiggle || 0;
  const hRatio = { round: 0.52, deep: 0.58, heavy: 0.46, slim: 0.3, torpedo: 0.38, long: 0.3 }[species.shape] || 0.42;
  const h = len * hRatio;
  ctx.save();
  ctx.scale(flip, 1);
  ctx.rotate(wiggle * 0.06);

  // Tail fin, forked, sweeping with the wiggle.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.quadraticCurveTo(-len * 0.56, -h * 0.62 + wiggle * 6, -len * 0.58, -h * 0.72 + wiggle * 8);
  ctx.quadraticCurveTo(-len * 0.48, 0, -len * 0.58, h * 0.72 + wiggle * 8);
  ctx.quadraticCurveTo(-len * 0.56, h * 0.62 + wiggle * 6, -len * 0.38, 0);
  ctx.fill();

  // Body silhouette.
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(len * 0.5, 0);
    ctx.bezierCurveTo(len * 0.34, -h * 0.55, -len * 0.1, -h * 0.62, -len * 0.42, -h * 0.16);
    ctx.bezierCurveTo(-len * 0.46, 0, -len * 0.46, 0, -len * 0.42, h * 0.16);
    ctx.bezierCurveTo(-len * 0.1, h * 0.62, len * 0.34, h * 0.55, len * 0.5, 0);
    ctx.closePath();
  };
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.55, species.body);
  grad.addColorStop(1, species.belly);
  bodyPath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Pattern, clipped to the body.
  ctx.save();
  bodyPath();
  ctx.clip();
  ctx.globalAlpha = 0.5;
  if (species.pattern === 'bars') {
    ctx.fillStyle = '#2f4423';
    for (let i = 0; i < 5; i++) {
      const x = len * (0.28 - i * 0.16);
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.035, h * 0.62, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'spots' || species.pattern === 'speckle') {
    ctx.fillStyle = species.pattern === 'speckle' ? '#e4572e' : '#dfe6b0';
    for (let i = 0; i < 26; i++) {
      const x = len * (0.42 - ((i * 37) % 80) / 100);
      const y = (((i * 53) % 70) / 100 - 0.35) * h;
      ctx.beginPath();
      ctx.arc(x, y, len * 0.016 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'stripe') {
    ctx.fillStyle = species.fin;
    ctx.fillRect(-len * 0.45, -h * 0.07, len * 0.95, h * 0.14);
  } else if (species.pattern === 'scales' || species.pattern === 'mirror') {
    ctx.strokeStyle = species.pattern === 'mirror' ? '#fff0bf' : 'rgba(60,44,20,0.55)';
    ctx.lineWidth = species.pattern === 'mirror' ? 3 : 1.6;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        const x = len * (0.36 - col * 0.12) + (row % 2) * len * 0.05;
        const y = -h * 0.36 + row * h * 0.24;
        ctx.beginPath();
        ctx.arc(x, y, len * (species.pattern === 'mirror' ? 0.075 : 0.055), 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'koi') {
    ctx.fillStyle = '#d96f4e';
    ctx.beginPath(); ctx.ellipse(len * 0.18, -h * 0.18, len * 0.16, h * 0.3, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-len * 0.2, h * 0.14, len * 0.13, h * 0.26, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3c3c44';
    ctx.beginPath(); ctx.ellipse(-len * 0.02, -h * 0.3, len * 0.07, h * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Sheen along the back.
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(len * 0.05, -h * 0.34, len * 0.34, h * 0.13, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dorsal and pectoral fins.
  ctx.fillStyle = species.fin;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.moveTo(len * 0.12, -h * 0.46);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.85, -len * 0.26, -h * 0.42);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.34, len * 0.12, -h * 0.46);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.22, h * 0.22);
  ctx.quadraticCurveTo(len * 0.05, h * 0.62, -len * 0.08, h * 0.5);
  ctx.quadraticCurveTo(len * 0.08, h * 0.3, len * 0.22, h * 0.22);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Gill curve, eye, mouth.
  ctx.strokeStyle = 'rgba(30,30,30,0.35)';
  ctx.lineWidth = Math.max(1.2, len * 0.012);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#17202a';
  ctx.beginPath(); ctx.arc(len * 0.37, -h * 0.14, Math.max(2, len * 0.028), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(len * 0.38, -h * 0.17, Math.max(0.8, len * 0.01), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(30,30,30,0.55)';
  ctx.beginPath();
  ctx.arc(len * 0.47, h * 0.05, len * 0.035, 0.4, 2.4);
  ctx.stroke();
  if (species.whiskers) {
    ctx.strokeStyle = 'rgba(240,240,230,0.85)';
    ctx.lineWidth = Math.max(1.2, len * 0.014);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, h * 0.08 * s);
      ctx.quadraticCurveTo(len * 0.66, h * 0.22 * s, len * 0.78, h * 0.1 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function fishPixelLength(kg) {
  return clamp(52 + Math.cbrt(kg) * 74, 56, 230);
}
