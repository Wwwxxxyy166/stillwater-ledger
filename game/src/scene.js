// scene.js — painting the lake: sky by the hour, hills, reeds, animated water,
// the wooden dock, the angler, the rod, and the line with its sag and strain.
import { W, H, WATER_Y, ANGLER_X, ANGLER_Y, dayPhase, ZONES } from './config.js';
import { clamp, lerp, mixColor } from './rng.js';
import { spot } from './state.js';

// Sky palettes across the day: [top, horizon, waterTop, waterDeep, sun]
const SKIES = [
  { at: 0.0, top: '#3d5a80', horizon: '#f2b880', water: '#5d7f8c', deep: '#2c4a55', sun: '#ffd9a0' },
  { at: 0.22, top: '#5f9fd6', horizon: '#cfe8ef', water: '#4f93a8', deep: '#27606f', sun: '#fff3c4' },
  { at: 0.5, top: '#4a90d9', horizon: '#d8f0ee', water: '#3f8ea6', deep: '#1f5a6b', sun: '#fff8d6' },
  { at: 0.74, top: '#5a7fb8', horizon: '#f6c98b', water: '#4a7d8f', deep: '#274b5c', sun: '#ffdf9e' },
  { at: 0.9, top: '#3a4470', horizon: '#e8845c', water: '#3d5f73', deep: '#1d3448', sun: '#ff9e5e' },
  { at: 1.0, top: '#141c38', horizon: '#4a4468', water: '#24384c', deep: '#101e2e', sun: '#f4ead0' },
];
function skyAt(p) {
  let a = SKIES[0]; let b = SKIES[SKIES.length - 1];
  for (let i = 0; i < SKIES.length - 1; i++) {
    if (p >= SKIES[i].at && p <= SKIES[i + 1].at) { a = SKIES[i]; b = SKIES[i + 1]; break; }
  }
  const t = (p - a.at) / Math.max(0.0001, b.at - a.at);
  return {
    top: mixColor(a.top, b.top, t), horizon: mixColor(a.horizon, b.horizon, t),
    water: mixColor(a.water, b.water, t), deep: mixColor(a.deep, b.deep, t),
    sun: mixColor(a.sun, b.sun, t),
  };
}

export function rodTip(s) {
  const bend = s.phase === 'fighting' && s.fight ? s.fight.tension * 46
    : s.phase === 'charging' ? s.power * 30
    : s.phase === 'casting' ? -18 : 6;
  const sway = Math.sin(s.time * 1.3) * 3;
  return { x: ANGLER_X + 228 - bend * 0.55, y: ANGLER_Y - 218 + bend + sway };
}
export const handPos = () => ({ x: ANGLER_X + 42, y: ANGLER_Y - 62 });

function drawSky(ctx, s, sky, p) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, sky.top); g.addColorStop(1, sky.horizon);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y + 2);
  // Sun travels an arc; at last light it becomes a pale moon.
  const sunX = lerp(180, 1080, p);
  const sunY = WATER_Y - 60 - Math.sin(p * Math.PI) * 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, sky.sun);
  glow.addColorStop(0.35, 'rgba(255,214,150,0.35)');
  glow.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.globalAlpha = 0.55; ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(sunX, sunY, 190, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, p > 0.96 ? 24 : 34, 0, Math.PI * 2); ctx.fill();
  if (p > 0.9) { // early stars
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 60; i++) {
      const x = (i * 197) % W; const y = (i * 89) % 260;
      ctx.globalAlpha = (p - 0.9) * 8 * (0.4 + ((i * 31) % 10) / 14);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Drifting clouds, warm underneath.
  ctx.fillStyle = 'rgba(255,252,246,0.82)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + s.time * (4 + i)) % (W + 320)) - 160;
    const cy = 56 + (i % 3) * 52 + Math.sin(i * 2.1) * 12;
    const sc = 0.7 + (i % 3) * 0.28;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * sc, 20 * sc, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44 * sc, cy + 6 * sc, 52 * sc, 16 * sc, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48 * sc, cy + 8 * sc, 46 * sc, 14 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Birds, far off, in the morning and evening.
  if (p < 0.35 || p > 0.72) {
    ctx.strokeStyle = 'rgba(40,50,60,0.65)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 181 + s.time * 22) % (W + 120)) - 60;
      const by = 110 + (i % 3) * 34 + Math.sin(s.time * 2 + i) * 5;
      const flap = Math.sin(s.time * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }
  return { sunX, sunY };
}

function hillPath(ctx, baseY, amp, seedOff) {
  ctx.beginPath(); ctx.moveTo(0, WATER_Y + 2);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seedOff)) * amp - Math.sin(x * 0.011 + seedOff * 2) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, WATER_Y + 2); ctx.closePath();
}

function drawHillsAndReeds(ctx, s, p) {
  const sp = spot(s);
  ctx.fillStyle = mixColor(sp.hillFar, '#2c3a52', p > 0.85 ? (p - 0.85) * 4 : 0);
  hillPath(ctx, WATER_Y - 66, 118, 1.4); ctx.fill();
  ctx.fillStyle = mixColor(sp.hill, '#22304a', p > 0.85 ? (p - 0.85) * 4 : 0);
  hillPath(ctx, WATER_Y - 18, 74, 4.2); ctx.fill();
  // Pine silhouettes on the near hill.
  ctx.fillStyle = 'rgba(28,48,40,0.85)';
  for (let i = 0; i < 26; i++) {
    const x = 30 + i * 50 + ((i * 37) % 23);
    const y = WATER_Y - 26 - Math.abs(Math.sin(x * 0.004 + 4.2)) * 74 - Math.sin(x * 0.011 + 8.4) * 22;
    const hgt = 26 + ((i * 53) % 26);
    ctx.beginPath();
    ctx.moveTo(x, y - hgt); ctx.lineTo(x - 9, y); ctx.lineTo(x + 9, y); ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 1.5, y, 3, 7);
  }
  // Reed beds at the waterline, thicker at the Reed Edge spot.
  const reedCount = s.spotIndex === 1 ? 90 : 46;
  ctx.lineCap = 'round';
  for (let i = 0; i < reedCount; i++) {
    const side = i % 3 === 0 ? 1 : 0;
    const x = side ? W - ((i * 61) % 300) : ((i * 47) % 210);
    const hgt = 44 + ((i * 71) % 58);
    const sway = Math.sin(s.time * 1.1 + i * 0.7) * 5;
    ctx.strokeStyle = i % 4 === 0 ? '#6d8f4e' : '#4d7340';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 16);
    ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y - hgt * 0.6, x + sway, WATER_Y - hgt);
    ctx.stroke();
    if (i % 5 === 0) { // cattail head
      ctx.fillStyle = '#7a5230';
      ctx.beginPath(); ctx.ellipse(x + sway, WATER_Y - hgt + 8, 4, 13, sway * 0.02, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawWater(ctx, s, sky, sunX, p) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, sky.water); g.addColorStop(1, sky.deep);
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Sun glitter path.
  for (let i = 0; i < 90; i++) {
    const row = i % 18;
    const y = WATER_Y + 8 + row * 15 + Math.sin(s.time * 1.6 + i) * 2;
    const spread = 26 + row * 9;
    const x = sunX + Math.sin(i * 12.9898) * spread + Math.sin(s.time * 0.9 + i * 2.3) * 8;
    const wdt = 12 + ((i * 29) % 34) * (0.4 + row / 18);
    ctx.fillStyle = sky.sun;
    ctx.globalAlpha = 0.1 + 0.22 * Math.abs(Math.sin(s.time * 2 + i * 1.7)) * (1 - row / 24);
    ctx.beginPath(); ctx.ellipse(x, y, wdt, 2.2, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Gentle moving wave lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 26 + row * 38;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.02 + s.time * 1.4 + row * 1.8) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Lily pads near the reeds.
  for (let i = 0; i < 7; i++) {
    const x = 90 + ((i * 167) % 1020);
    const y = WATER_Y + 58 + ((i * 83) % 150);
    const r = 15 + ((i * 31) % 15);
    ctx.fillStyle = i % 2 ? '#4e7d4a' : '#5d8f52';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, r, 0.5 + Math.sin(s.time + i) * 0.05, Math.PI * 2 - 0.4);
    ctx.closePath(); ctx.fill();
    if (i % 3 === 0) {
      ctx.fillStyle = '#f2a7bb';
      ctx.beginPath(); ctx.ellipse(x + 3, y - 4, 6, 8, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(x + 3, y - 5, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Zone hints while aiming: three quiet bands of water.
  if ((s.phase === 'idle' || s.phase === 'charging') && s.screen === 'play' && !s.overlay) {
    const x0 = 430; const x1 = 1210;
    const labels = ['SHALLOWS · small & quick', 'REED EDGE · mixed', 'DEEP CHANNEL · big & wary'];
    ctx.font = '600 13px ' + '"Avenir Next", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ZONES.forEach((z, i) => {
      const zx = x0 + (x1 - x0) * z.from;
      const zw = (x1 - x0) * (z.to - z.from);
      ctx.fillStyle = `rgba(255,255,255,${0.05 + i * 0.035})`;
      ctx.fillRect(zx, WATER_Y + 4, zw - 3, H - WATER_Y - 8);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText(labels[i], zx + zw / 2, H - 18);
    });
    ctx.textAlign = 'left';
  }
  // Ripples left by bobber, nibbles and splashes.
  for (const r of s.ripples) {
    const t = r.age / r.life;
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - t)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 6 + t * r.maxR, (6 + t * r.maxR) * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawDock(ctx, s) {
  const deckY = ANGLER_Y + 6;
  // Posts going into the water, with reflections.
  ctx.fillStyle = '#5d4630';
  for (const px of [150, 300, 430]) {
    ctx.fillRect(px, deckY, 16, 150);
    ctx.fillStyle = 'rgba(70,52,34,0.4)';
    ctx.fillRect(px + 2, deckY + 118, 12, 66);
    ctx.fillStyle = '#5d4630';
  }
  // Planks.
  for (let i = 0; i < 7; i++) {
    const x = 96 + i * 58;
    ctx.fillStyle = i % 2 ? '#8a6a48' : '#7d5f3f';
    ctx.beginPath();
    ctx.moveTo(x, deckY); ctx.lineTo(x + 54, deckY); ctx.lineTo(x + 66, deckY + 30); ctx.lineTo(x + 8, deckY + 30);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(50,36,20,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,230,190,0.16)';
    ctx.beginPath(); ctx.moveTo(x + 6, deckY + 7); ctx.lineTo(x + 52, deckY + 7); ctx.stroke();
  }
  ctx.fillStyle = '#6b5136';
  ctx.fillRect(92, deckY + 28, 420, 12);
  // Bucket, creel and a lantern that wakes up at dusk.
  ctx.fillStyle = '#b8c4c9';
  ctx.beginPath(); ctx.moveTo(158, deckY - 34); ctx.lineTo(196, deckY - 34); ctx.lineTo(190, deckY); ctx.lineTo(164, deckY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8fa3ab'; ctx.fillRect(156, deckY - 38, 42, 7);
  ctx.strokeStyle = '#7c929c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(177, deckY - 36, 19, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#a67c4e';
  ctx.beginPath(); ctx.roundRect(356, deckY - 40, 58, 40, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(80,55,28,0.7)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(356, deckY - 40 + i * 10); ctx.lineTo(414, deckY - 40 + i * 10); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(385, deckY - 40, 20, Math.PI, 0); ctx.stroke();
  const p = dayPhase(s.minutes);
  if (p > 0.72) {
    const glow = ctx.createRadialGradient(472, deckY - 30, 2, 472, deckY - 30, 90);
    glow.addColorStop(0, 'rgba(255,190,90,0.85)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(472, deckY - 30, 90, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#3c4650'; ctx.fillRect(462, deckY - 48, 20, 34);
  ctx.fillStyle = p > 0.72 ? '#ffcf7d' : '#cfe0e4'; ctx.fillRect(466, deckY - 42, 12, 20);
  ctx.fillStyle = '#3c4650'; ctx.fillRect(459, deckY - 54, 26, 7);
}

function drawAngler(ctx, s) {
  const x = ANGLER_X; const feet = ANGLER_Y;
  const lean = s.phase === 'fighting' ? -7 : s.phase === 'charging' ? -s.power * 8 : 2;
  const bob = Math.sin(s.time * 1.6) * 1.6;
  ctx.save();
  ctx.translate(x, feet + bob * 0.3);
  ctx.rotate(lean * Math.PI / 180);
  // Legs and boots.
  ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -58); ctx.lineTo(-16, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -58); ctx.lineTo(24, -4); ctx.stroke();
  ctx.fillStyle = '#33291f';
  ctx.beginPath(); ctx.roundRect(-30, -10, 30, 11, 5); ctx.fill();
  ctx.beginPath(); ctx.roundRect(12, -10, 32, 11, 5); ctx.fill();
  // Jacket body.
  const jacket = ctx.createLinearGradient(0, -128, 0, -50);
  jacket.addColorStop(0, '#c95f38'); jacket.addColorStop(1, '#a34a2c');
  ctx.fillStyle = jacket;
  ctx.beginPath();
  ctx.moveTo(-24, -52); ctx.quadraticCurveTo(-30, -108, -12, -126);
  ctx.lineTo(18, -126); ctx.quadraticCurveTo(32, -104, 26, -52);
  ctx.quadraticCurveTo(0, -44, -24, -52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b04b'; ctx.fillRect(-24, -66, 50, 8); // belt stripe
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-3, -126, 6, 62); // zip
  // Head, hat, beard.
  ctx.fillStyle = '#e0a878';
  ctx.beginPath(); ctx.arc(4, -142, 19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8d2c4';
  ctx.beginPath(); ctx.ellipse(12, -128, 13, 12, 0.3, 0, Math.PI * 2); ctx.fill(); // beard
  ctx.fillStyle = '#e0a878';
  ctx.beginPath(); ctx.ellipse(16, -140, 7, 5, 0, 0, Math.PI * 2); ctx.fill(); // nose side
  ctx.fillStyle = '#17202a';
  ctx.beginPath(); ctx.arc(14, -146, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6d8f4e';
  ctx.beginPath(); ctx.ellipse(2, -156, 34, 8, -0.06, 0, Math.PI * 2); ctx.fill(); // brim
  ctx.beginPath(); ctx.roundRect(-18, -178, 42, 26, 9); ctx.fill(); // crown
  ctx.fillStyle = '#54703c'; ctx.fillRect(-18, -160, 42, 7);
  // Arms reaching to the rod grip.
  const hand = { x: 42, y: -62 };
  ctx.strokeStyle = '#b65330'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(14, -112); ctx.quadraticCurveTo(38, -96, hand.x, hand.y); ctx.stroke();
  ctx.strokeStyle = '#a34a2c';
  ctx.beginPath(); ctx.moveTo(6, -104); ctx.quadraticCurveTo(30, -80, hand.x - 8, hand.y + 8); ctx.stroke();
  ctx.fillStyle = '#e0a878';
  ctx.beginPath(); ctx.arc(hand.x, hand.y, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hand.x - 9, hand.y + 9, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // The rod itself: a tapered curve that bends under load.
  const tip = rodTip(s);
  const grip = handPos();
  const tension = s.phase === 'fighting' && s.fight ? s.fight.tension : 0;
  ctx.strokeStyle = '#5a4632'; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const t0 = i / 5; const t1 = (i + 1) / 5;
    const pt = (t) => ({
      x: lerp(grip.x - 26, tip.x, t),
      y: lerp(grip.y + 16, tip.y, t) + Math.sin(t * Math.PI) * tension * 26 - Math.sin(t * Math.PI) * 6,
    });
    ctx.lineWidth = lerp(7, 2, t0);
    ctx.beginPath(); const a = pt(t0); const b = pt(t1);
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  // Reel.
  ctx.fillStyle = '#3c4650';
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 20, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c8d4da'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 20, 7, s.time * (s.phase === 'fighting' ? 9 : 0), s.time * (s.phase === 'fighting' ? 9 : 0) + 4); ctx.stroke();
}

// Line from rod tip to a point, sagging when slack, straight and trembling when taut.
export function drawLine(ctx, s, toX, toY, tension) {
  const tip = rodTip(s);
  const sag = lerp(74, 2, clamp(tension, 0, 1));
  const tremble = tension > 0.72 ? Math.sin(s.time * 46) * (tension - 0.72) * 9 : 0;
  const midX = (tip.x + toX) / 2 + tremble;
  const midY = (tip.y + toY) / 2 + sag;
  ctx.strokeStyle = tension > 0.85 ? 'rgba(255,120,90,0.95)' : 'rgba(250,250,240,0.88)';
  ctx.lineWidth = tension > 0.6 ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, toX, toY);
  ctx.stroke();
}

export function drawBobber(ctx, x, y, dip = 0) {
  ctx.save();
  ctx.translate(x, y + dip);
  ctx.fillStyle = '#f4f1e6';
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-1.6, -20, 3.2, 13);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, -21, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawScene(ctx, s) {
  const p = dayPhase(s.minutes);
  const sky = skyAt(p);
  const { sunX } = drawSky(ctx, s, sky, p);
  drawHillsAndReeds(ctx, s, p);
  drawWater(ctx, s, sky, sunX, p);
  drawDock(ctx, s);
  drawAngler(ctx, s);
  // Splash particles.
  for (const pt of s.particles) {
    ctx.globalAlpha = clamp(1 - pt.age / pt.life, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Soft vignette to keep the eye on the water.
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(10,20,30,0)'); v.addColorStop(1, 'rgba(10,20,30,0.28)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
