// ledger.js — everything written down: HUD, meters, the catch ledger and shop,
// title, help, catch card and the end-of-day summary. Paper, ink and coins.
import { W, H, WATER_Y, GEAR, SPOTS, FONT, SERIF, clockLabel, phaseName, dayPhase } from './config.js';
import { clamp } from './rng.js';
import { drawFish, fishPixelLength, RARITY_COLOR } from './species.js';
import { spot, gear, creelValue, dayWorth, creelCapacity, bestFish, dayGrade } from './state.js';
import { isMuted } from './audio.js';

const INK = '#2c2620';
const PAPER = '#f7efdb';
const PAPER_DARK = '#eadfc4';
const GOLD = '#c9932b';
const RED = '#c24b38';
const TEAL = '#1f5a6b';

function panel(ctx, x, y, w, h, r = 16, fill = 'rgba(247,239,219,0.96)') {
  ctx.save();
  ctx.shadowColor = 'rgba(8,18,26,0.4)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 6;
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(120,92,52,0.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.stroke();
}
function text(ctx, str, x, y, size, color = INK, weight = 600, align = 'left', font = FONT) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
  ctx.textAlign = 'left';
}
function button(ctx, buttons, id, x, y, w, h, label, opts = {}) {
  const fill = opts.disabled ? '#cbbd9d' : opts.primary ? RED : opts.dark ? TEAL : '#fffaf0';
  const fg = opts.disabled ? '#8a7c5f' : (opts.primary || opts.dark) ? '#fff8ea' : INK;
  ctx.save();
  ctx.shadowColor = 'rgba(8,18,26,0.3)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 11); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(120,92,52,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 11); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + (opts.size || 16) * 0.36, opts.size || 16, fg, 700, 'center');
  if (!opts.disabled) buttons.push({ id, x, y, w, h });
}

export function drawHud(ctx, s, buttons) {
  // Day card, top-left.
  panel(ctx, 18, 16, 318, 86, 14, 'rgba(20,36,48,0.78)');
  text(ctx, `☀ ${clockLabel(s.minutes)} · ${phaseName(s.minutes)}`, 36, 48, 23, '#fff6e0', 800);
  // Day progress as a sun track.
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.roundRect(36, 60, 282, 8, 4); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.roundRect(36, 60, 282 * dayPhase(s.minutes), 8, 4); ctx.fill();
  text(ctx, `🪙 ${s.coins} coins`, 36, 92, 17, '#ffd166', 800);
  text(ctx, `🐟 ${s.ledger.length} caught · creel ${s.creel.length}/${creelCapacity(s)}`, 168, 92, 15.5, '#e8f2f0', 700);

  // Spot tabs, top-centre.
  SPOTS.forEach((sp, i) => {
    const x = 430 + i * 148;
    const active = i === s.spotIndex;
    ctx.fillStyle = active ? 'rgba(247,239,219,0.97)' : 'rgba(20,36,48,0.66)';
    ctx.beginPath(); ctx.roundRect(x, 16, 140, 52, 13); ctx.fill();
    ctx.strokeStyle = active ? GOLD : 'rgba(255,255,255,0.25)'; ctx.lineWidth = active ? 2.4 : 1.2;
    ctx.beginPath(); ctx.roundRect(x, 16, 140, 52, 13); ctx.stroke();
    text(ctx, `${sp.key} · ${sp.name}`, x + 70, 40, 16.5, active ? INK : '#eef6f2', 800, 'center');
    text(ctx, i === 0 ? 'shallows' : i === 1 ? 'ambush water' : 'big & wary', x + 70, 60, 12.5, active ? '#7a6a4a' : 'rgba(230,242,240,0.75)', 600, 'center');
    buttons.push({ id: `spot:${i}`, x, y: 16, w: 140, h: 52 });
  });

  // Ledger + help buttons, top-right.
  button(ctx, buttons, 'ledger', 1086, 16, 118, 44, '▤ Ledger (L)', { size: 15 });
  button(ctx, buttons, 'help', 1214, 16, 50, 44, '?', { size: 19 });
  text(ctx, isMuted() ? '🔇 M' : '🔊 M', 1240, 84, 13, 'rgba(255,250,235,0.9)', 700, 'center');

  // Message toast.
  if (s.message && s.time < s.messageUntil) {
    ctx.font = `700 19px ${FONT}`;
    const w = Math.min(860, ctx.measureText(s.message).width + 44);
    const toastY = s.phase === 'fighting' ? 240 : 84;
    panel(ctx, W / 2 - w / 2, toastY, w, 42, 21, 'rgba(20,36,48,0.82)');
    text(ctx, s.message, W / 2, toastY + 28, 19, '#fff6e0', 700, 'center');
  }

  // Bottom hint bar, contextual.
  const hints = {
    idle: 'Hold SPACE / mouse to charge a cast · 1/2/3 change spot · L ledger & shop',
    charging: 'Release to cast — further is deeper, deeper is bigger…',
    casting: '…',
    waiting: 'Watch the bobber. Nibbles dip small. Strike only on the plunge!',
    bite: 'STRIKE! Press SPACE / click — now!',
    fighting: 'HOLD to reel · keep tension in the green · ease off when it runs red',
    caught: 'Lovely. Press SPACE to cast again, L to sell.',
  };
  const hint = hints[s.phase] || '';
  if (hint && s.screen === 'play' && !s.overlay) {
    ctx.font = `600 16px ${FONT}`;
    const w = ctx.measureText(hint).width + 40;
    ctx.fillStyle = 'rgba(14,28,38,0.72)';
    ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, H - 46, w, 34, 17); ctx.fill();
    text(ctx, hint, W / 2, H - 23, 16, s.phase === 'bite' ? '#ffd166' : '#eef6f2', 700, 'center');
  }
}

export function drawPowerMeter(ctx, s) {
  if (s.phase !== 'charging') return;
  const x = 440; const y = 636; const w = 520; const h = 26;
  panel(ctx, x - 18, y - 44, w + 36, 92, 14, 'rgba(20,36,48,0.8)');
  text(ctx, 'CAST POWER', x, y - 16, 14, '#cfe6e2', 800);
  const zoneNames = ['shallows', 'reed edge', 'deep channel'];
  const bounds = [0, 0.38, 0.72, 1];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = ['#7fb069', '#e8b04b', '#4a90d9'][i];
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x + w * bounds[i], y, w * (bounds[i + 1] - bounds[i]) - 3, h);
    ctx.globalAlpha = 1;
    text(ctx, zoneNames[i], x + w * (bounds[i] + bounds[i + 1]) / 2, y + h + 20, 13, '#eef6f2', 700, 'center');
  }
  const px = x + w * clamp(s.power, 0, 1);
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath(); ctx.moveTo(px, y - 8); ctx.lineTo(px - 8, y - 20); ctx.lineTo(px + 8, y - 20); ctx.closePath(); ctx.fill();
  ctx.fillRect(px - 2, y - 4, 4, h + 8);
}

export function drawTensionMeter(ctx, s) {
  if (s.phase !== 'fighting' || !s.fight) return;
  const f = s.fight;
  const x = 390; const y = 138; const w = 500; const h = 30;
  panel(ctx, x - 20, y - 52, w + 40, 144, 16, 'rgba(20,36,48,0.84)');
  text(ctx, `🎣 ${f.fish.species.name} · ${f.fish.kg.toFixed(2)} kg`, x, y - 22, 19, '#fff6e0', 800);
  text(ctx, `${f.distance.toFixed(1)} m of line out`, x + w, y - 22, 16, '#cfe6e2', 700, 'right');
  // Track: slack | safe | strain, with the needle.
  const zones = [[0, 0.32, '#5b7d8c', 'SLACK'], [0.32, 0.82, '#58a05c', 'SAFE — REEL!'], [0.82, 1.2, '#c24b38', 'SNAP!']];
  for (const [a, b, color, label] of zones) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x + w * (a / 1.2), y, w * ((b - a) / 1.2) - 3, h, 6); ctx.fill();
    text(ctx, label, x + w * ((a + b) / 2 / 1.2), y + 20, 13.5, '#ffffff', 800, 'center');
  }
  const nx = x + w * clamp(f.tension / 1.2, 0, 1);
  ctx.fillStyle = '#fff8ea';
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(nx, y - 10); ctx.lineTo(nx - 9, y - 24); ctx.lineTo(nx + 9, y - 24); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillRect(nx - 2.5, y - 6, 5, h + 12);
  if (f.strainTime > 0.05) text(ctx, '⚠ LINE STRAINING!', x + w / 2, y + h + 24, 16, '#ff9e7d', 900, 'center');
  else if (f.slackTime > 0.2) text(ctx, '⚠ TOO SLACK — REEL!', x + w / 2, y + h + 24, 16, '#ffd166', 900, 'center');
  else if (f.surge > 0.45) text(ctx, 'It runs! Ease off…', x + w / 2, y + h + 24, 16, '#ffd166', 800, 'center');
  // Fish stamina.
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath(); ctx.roundRect(x, y + h + 34, w, 9, 4); ctx.fill();
  ctx.fillStyle = '#6fc3df';
  ctx.beginPath(); ctx.roundRect(x, y + h + 34, w * clamp(f.stamina / f.maxStamina, 0, 1), 9, 4); ctx.fill();
  text(ctx, 'fish stamina', x + 10, y + h + 42, 11.5, 'rgba(10,30,40,0.75)', 800);
}

// Compact ledger card shown while a fish is on / just landed: the counted day.
export function drawMiniLedger(ctx, s) {
  if (!(s.phase === 'fighting' || s.phase === 'caught') || s.overlay) return;
  const x = 934; const y = 520; const w = 328; const h = 150;
  panel(ctx, x, y, w, h, 14);
  text(ctx, '▤ THE LEDGER', x + 18, y + 30, 16, '#7a5c2e', 900);
  text(ctx, `${s.ledger.length} caught`, x + w - 18, y + 30, 15, INK, 800, 'right');
  ctx.strokeStyle = 'rgba(150,120,70,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x + 16, y + 40); ctx.lineTo(x + w - 16, y + 40); ctx.stroke();
  const rows = s.ledger.slice(-3);
  if (!rows.length) text(ctx, 'No fish yet — this one could be first.', x + 18, y + 68, 14.5, '#7a6a4a', 600);
  rows.forEach((f, i) => {
    const ry = y + 66 + i * 24;
    ctx.fillStyle = RARITY_COLOR[f.species.rarity];
    ctx.beginPath(); ctx.arc(x + 26, ry - 5, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, f.species.name, x + 40, ry, 15, INK, 700);
    text(ctx, `${f.kg.toFixed(2)} kg`, x + 196, ry, 14, '#7a6a4a', 600);
    text(ctx, `${f.value}c`, x + w - 18, ry, 15, GOLD, 800, 'right');
  });
  ctx.strokeStyle = 'rgba(150,120,70,0.5)';
  ctx.beginPath(); ctx.moveTo(x + 16, y + h - 36); ctx.lineTo(x + w - 16, y + h - 36); ctx.stroke();
  text(ctx, 'Day so far', x + 18, y + h - 12, 15.5, INK, 800);
  text(ctx, `${dayWorth(s)} coins`, x + w - 18, y + h - 12, 17, RED, 900, 'right');
}

export function drawCatchCard(ctx, s) {
  if (s.phase !== 'caught' || !s.lastCatch) return;
  const f = s.lastCatch;
  const appear = clamp(1 - (s.catchCardUntil - s.time) / 3.4, 0, 1);
  const pop = appear < 0.14 ? 0.82 + (appear / 0.14) * 0.18 : 1;
  const w = 460; const h = 252;
  const x = W / 2 - w / 2; const y = 150;
  ctx.save();
  ctx.translate(W / 2, y + h / 2); ctx.scale(pop, pop); ctx.translate(-W / 2, -(y + h / 2));
  panel(ctx, x, y, w, h, 20);
  text(ctx, f.isNew ? '✦ NEW SPECIES! ✦' : 'CAUGHT!', W / 2, y + 42, 21, f.isNew ? GOLD : RED, 900, 'center');
  ctx.save();
  ctx.translate(W / 2, y + 112);
  drawFish(ctx, f.species, Math.min(300, fishPixelLength(f.kg) * 1.25), { wiggle: Math.sin(s.time * 6) * 0.7 });
  ctx.restore();
  text(ctx, f.species.name, W / 2, y + 182, 30, INK, 800, 'center', SERIF);
  text(ctx, `${f.kg.toFixed(2)} kg · ${f.cm} cm${f.trophy ? ' · 🏆 trophy!' : ''} · ${f.species.rarity}`,
    W / 2, y + 210, 17, RARITY_COLOR[f.species.rarity] === '#9fb8a4' ? '#5d7d5a' : '#7a5c8f', 800, 'center');
  text(ctx, `worth ${f.value} coins`, W / 2, y + 236, 19, GOLD, 900, 'center');
  ctx.restore();
}

export function drawLedgerPanel(ctx, s, buttons) {
  ctx.fillStyle = 'rgba(10,22,32,0.45)';
  ctx.fillRect(0, 0, W, H);
  const x = 700; const y = 26; const w = 552; const h = 668;
  panel(ctx, x, y, w, h, 18);
  // Ruled paper lines.
  ctx.strokeStyle = 'rgba(150,140,110,0.28)'; ctx.lineWidth = 1;
  for (let ly = y + 92; ly < y + h - 16; ly += 27) {
    ctx.beginPath(); ctx.moveTo(x + 18, ly); ctx.lineTo(x + w - 18, ly); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(194,75,56,0.45)';
  ctx.beginPath(); ctx.moveTo(x + 54, y + 70); ctx.lineTo(x + 54, y + h - 16); ctx.stroke();

  text(ctx, 'Stillwater Ledger', x + 72, y + 48, 31, INK, 800, 'left', SERIF);
  text(ctx, `${clockLabel(s.minutes)} · ${spot(s).name}`, x + w - 24, y + 46, 16, '#7a6a4a', 700, 'right');
  button(ctx, buttons, 'close', x + w - 64, y + 58, 44, 36, '✕', { size: 16 });

  // Catch log (left column of the panel).
  text(ctx, `Catch log — ${s.ledger.length} fish`, x + 72, y + 84, 17, TEAL, 900);
  const rows = s.ledger.slice(-9);
  if (!rows.length) {
    text(ctx, 'Nothing yet. The water is patient;', x + 72, y + 116, 15.5, '#7a6a4a', 600);
    text(ctx, 'you can be too.', x + 72, y + 140, 15.5, '#7a6a4a', 600);
  }
  rows.forEach((f, i) => {
    const ry = y + 114 + i * 27;
    ctx.fillStyle = RARITY_COLOR[f.species.rarity];
    ctx.beginPath(); ctx.arc(x + 82, ry - 5, 5.5, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${f.species.name}${f.isNew ? ' ✦' : ''}`, x + 96, ry, 15.5, INK, 700);
    text(ctx, `${f.kg.toFixed(2)} kg`, x + 292, ry, 14, '#7a6a4a', 600, 'right');
    text(ctx, `${f.value}c`, x + 344, ry, 15, GOLD, 800, 'right');
  });
  const logBottom = y + 114 + Math.max(rows.length, 2) * 27 + 8;
  text(ctx, `In creel: ${s.creel.length}/${creelCapacity(s)} fish · ${creelValue(s)}c`, x + 72, logBottom + 18, 15.5, INK, 800);
  text(ctx, `Day so far: ${dayWorth(s)} coins`, x + 72, logBottom + 44, 17, RED, 900);

  button(ctx, buttons, 'sell', x + 360, y + 96, 168, 52,
    s.creel.length ? `Sell all · ${creelValue(s)}c` : 'Creel empty',
    { primary: !!s.creel.length, disabled: !s.creel.length, size: 16 });
  text(ctx, `🪙 ${s.coins} coins in pocket`, x + 444, y + 176, 16, GOLD, 900, 'center');
  text(ctx, `earned ${s.earnedToday}c · spent ${s.spentToday}c`, x + 444, y + 200, 13.5, '#7a6a4a', 600, 'center');

  // Shop (bottom half): four gear tracks.
  const shopY = y + 376;
  text(ctx, 'Tackle shop', x + 72, shopY, 19, TEAL, 900);
  GEAR.forEach((track, i) => {
    const gy = shopY + 14 + i * 52;
    const tier = s.gearTier[track.id];
    const current = track.tiers[tier];
    const next = track.tiers[tier + 1];
    ctx.fillStyle = 'rgba(255,252,242,0.75)';
    ctx.beginPath(); ctx.roundRect(x + 64, gy, w - 92, 47, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(150,120,70,0.4)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(x + 64, gy, w - 92, 47, 10); ctx.stroke();
    text(ctx, `${track.icon} ${track.name}`, x + 78, gy + 21, 15.5, INK, 900);
    text(ctx, current.name + ' · ' + track.describe(current), x + 78, gy + 40, 12.5, '#7a6a4a', 600);
    // Tier pips.
    for (let p = 0; p < track.tiers.length; p++) {
      ctx.fillStyle = p <= tier ? GOLD : '#d8c9a3';
      ctx.beginPath(); ctx.arc(x + 262 + p * 15, gy + 16, 4.6, 0, Math.PI * 2); ctx.fill();
    }
    if (next) {
      button(ctx, buttons, `buy:${track.id}`, x + w - 190, gy + 6, 150, 36,
        `${next.name} · ${next.cost}c`, { dark: s.coins >= next.cost, disabled: s.coins < next.cost, size: 12.5 });
    } else {
      text(ctx, '★ finest', x + w - 104, gy + 31, 15, GOLD, 900, 'center');
    }
  });

  button(ctx, buttons, 'endday', x + 64, y + h - 58, 220, 44, '🌙 End the day', { size: 15.5 });
  button(ctx, buttons, 'close', x + w - 240, y + h - 58, 212, 44, 'Back to fishing (L)', { primary: true, size: 15.5 });
}

export function drawTitle(ctx, s, buttons) {
  const x = 66; const y = 92; const w = 560; const h = 470;
  panel(ctx, x, y, w, h, 22, 'rgba(247,239,219,0.95)');
  text(ctx, '🎣', x + w / 2, y + 76, 44, INK, 400, 'center');
  text(ctx, 'Stillwater Ledger', x + w / 2, y + 132, 52, INK, 800, 'center', SERIF);
  text(ctx, 'One lake. One day. Every fish written down.', x + w / 2, y + 166, 19, '#7a5c2e', 700, 'center', SERIF);
  const lines = [
    'Cast into shallows, reed edge or the deep channel.',
    'Nibbles dip small — strike only on the plunge.',
    'Fight the fish: hold to reel, keep tension in the green,',
    'ease off when it runs red or the line will snap.',
    'Sell the creel, buy better tackle, and see what',
    'the day was worth when the light goes.',
  ];
  lines.forEach((line, i) => text(ctx, line, x + w / 2, y + 208 + i * 27, 17.5, '#4a4033', 600, 'center'));
  button(ctx, buttons, 'start', x + w / 2 - 150, y + 382, 300, 54, '☀ Start at dawn (Space)', { primary: true, size: 19 });
  text(ctx, 'SPACE / mouse: cast · strike · reel    1/2/3: spots    L: ledger & shop', x + w / 2, y + 462, 13.5, '#7a6a4a', 700, 'center');
}

export function drawHelp(ctx, s, buttons) {
  ctx.fillStyle = 'rgba(10,22,32,0.5)'; ctx.fillRect(0, 0, W, H);
  const x = 300; const y = 96; const w = 680; const h = 520;
  panel(ctx, x, y, w, h, 20);
  text(ctx, 'How to fish Stillwater', x + w / 2, y + 54, 32, INK, 800, 'center', SERIF);
  const rows = [
    ['Hold SPACE / mouse', 'Charge the cast. The meter shows shallows → deep.'],
    ['Release', 'Cast. Deeper water holds bigger, warier fish.'],
    ['Watch the bobber', 'Nibbles dip a little with a small ripple — do not strike.'],
    ['The plunge', 'Bobber dives, splash, “!” — strike at once (SPACE / click).'],
    ['Hold to reel', 'Keep tension in the green. Red strains and snaps the line;'],
    ['', 'slack lets the fish shake the hook. Surges mean ease off.'],
    ['1 · 2 · 3', 'Old Dock, Reed Edge, Deep Channel — different fish.'],
    ['L', 'Ledger & shop: sell the creel, buy rod, line, bait, creel.'],
    ['Time', 'Dawn and dusk feed best. Rare fish wake at last light.'],
    ['P · M · H · R', 'Pause · mute · help · restart the day.'],
  ];
  rows.forEach(([key, desc], i) => {
    const ry = y + 102 + i * 36;
    text(ctx, key, x + 44, ry, 16.5, RED, 900);
    text(ctx, desc, x + 252, ry, 16, '#4a4033', 600);
  });
  button(ctx, buttons, 'close', x + w / 2 - 110, y + h - 66, 220, 46, 'Back (H)', { primary: true, size: 16 });
}

export function drawSummary(ctx, s, buttons) {
  ctx.fillStyle = 'rgba(10,18,34,0.42)'; ctx.fillRect(0, 0, W, H);
  const x = 330; const y = 70; const w = 620; const h = 580;
  panel(ctx, x, y, w, h, 22);
  const { grade, line } = dayGrade(s);
  const best = bestFish(s);
  text(ctx, '🌙 The day, written down', x + w / 2, y + 58, 36, INK, 800, 'center', SERIF);
  text(ctx, line, x + w / 2, y + 92, 18, '#7a5c2e', 700, 'center', SERIF);
  // Grade stamp.
  ctx.save();
  ctx.translate(x + w - 104, y + 150); ctx.rotate(0.16);
  ctx.strokeStyle = RED; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();
  text(ctx, grade, 0, 24, 62, RED, 900, 'center', SERIF);
  ctx.restore();

  const stats = [
    ['Fish caught', `${s.ledger.length}`],
    ['Species found', `${s.seenSpecies.size} of 10`],
    ['Casts made', `${s.casts}`],
    ['Fish lost', `${s.escapes} (${s.snapped} snapped lines)`],
    ['Coins earned selling', `${s.earnedToday}c`],
    ['Still in the creel', `${s.creel.length} fish · ${creelValue(s)}c`],
    ['Spent on tackle', `${s.spentToday}c`],
  ];
  stats.forEach(([k, v], i) => {
    const ry = y + 148 + i * 38;
    text(ctx, k, x + 64, ry, 18, '#4a4033', 600);
    text(ctx, v, x + w - 190, ry, 18, INK, 900, 'right');
    ctx.strokeStyle = 'rgba(150,140,110,0.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 60, ry + 12); ctx.lineTo(x + w - 186, ry + 12); ctx.stroke();
  });
  if (best) {
    text(ctx, 'Best fish of the day', x + 64, y + 440, 17, TEAL, 900);
    ctx.save(); ctx.translate(x + 170, y + 486);
    drawFish(ctx, best.species, Math.min(210, fishPixelLength(best.kg)), {});
    ctx.restore();
    text(ctx, `${best.species.name} — ${best.kg.toFixed(2)} kg · ${best.value}c`, x + 300, y + 480, 19, INK, 800);
    text(ctx, `“${best.species.note}”`, x + 300, y + 508, 15, '#7a6a4a', 600, 'left', SERIF);
  }
  text(ctx, `THE DAY WAS WORTH  ${dayWorth(s)} COINS`, x + w / 2, y + 548 - 14, 24, RED, 900, 'center');
  button(ctx, buttons, 'restart', x + w / 2 - 170, y + h - 62, 340, 48, '☀ Fish another day (R)', { primary: true, size: 17 });
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(10,22,32,0.45)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 210, 280, 420, 150, 20);
  text(ctx, '⏸ Paused', W / 2, 348, 36, INK, 800, 'center', SERIF);
  text(ctx, 'The lake waits. Press P to return.', W / 2, 388, 17, '#7a6a4a', 600, 'center');
}

export function drawFloaters(ctx, s) {
  for (const fl of s.floaters) {
    ctx.globalAlpha = clamp(1 - fl.age / fl.life, 0, 1);
    text(ctx, fl.text, fl.x, fl.y, 26, fl.color, 900, 'center');
  }
  ctx.globalAlpha = 1;
}

export function drawBiteCue(ctx, s) {
  if (s.phase === 'bite' && s.bobber) {
    const bounce = Math.abs(Math.sin(s.time * 10)) * 10;
    text(ctx, '!', s.bobber.x, s.bobber.y - 44 - bounce, 52, '#ffd166', 900, 'center', SERIF);
  } else if (s.phase === 'waiting' && s.nibbling > 0 && s.bobber) {
    text(ctx, '…', s.bobber.x, s.bobber.y - 34, 30, 'rgba(255,250,235,0.9)', 900, 'center');
  }
}

export { WATER_Y };
