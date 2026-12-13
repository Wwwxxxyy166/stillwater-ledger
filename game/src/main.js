// main.js — boot, canvas scaling, input, the game loop, and drawing the rig
// (line, bobber, fish) over the scene. Also stages ?shot= screenshot states
// through the same state the real game uses, with a fixed seed.
import { W, H, WATER_Y, DAY_END, MINUTES_PER_SECOND, SPOTS } from './config.js';
import { makeRng, seedFromQuery, clamp } from './rng.js';
import { SPECIES, drawFish, fishPixelLength } from './species.js';
import { createState, say, sellCreel, buyGear, recordCatch } from './state.js';
import { drawScene, drawLine, drawBobber, rodTip } from './scene.js';
import { beginCharge, releaseCast, strike, updateFishing, spawnSplash, spawnRipple } from './fishing.js';
import {
  drawHud, drawPowerMeter, drawTensionMeter, drawMiniLedger, drawCatchCard,
  drawLedgerPanel, drawTitle, drawHelp, drawSummary, drawPause, drawFloaters, drawBiteCue,
} from './ledger.js';
import { ensureAudio, startAmbient, toggleMute, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const seed = seedFromQuery();
let restarts = 0;
let s = createState(makeRng(seed));
let buttons = [];
let holding = false;
let pointer = { x: W / 2, y: H / 2 };

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2;
  const oy = (rect.height - H * scale) / 2;
  return { x: (event.clientX - rect.left - ox) / scale, y: (event.clientY - rect.top - oy) / scale };
}

function restartDay() {
  restarts++;
  s = createState(makeRng(seed + restarts * 7919));
  s.screen = 'play';
  say(s, 'Dawn again. The ledger is blank, the lake is not.', 3);
}

function endDay() {
  s.overlay = null;
  s.screen = 'summary';
  s.phase = 'idle';
  s.fight = null; s.bobber = null;
  sfx.bell();
}

function handleButton(id) {
  ensureAudio(); startAmbient();
  if (id === 'start') { s.screen = 'play'; say(s, 'Hold SPACE to charge your first cast.', 3); sfx.page(); }
  else if (id === 'restart') restartDay();
  else if (id === 'ledger') { s.overlay = 'ledger'; sfx.page(); }
  else if (id === 'help') { s.overlay = 'help'; sfx.page(); }
  else if (id === 'close') { s.overlay = null; sfx.page(); }
  else if (id === 'sell') {
    const { total, count } = sellCreel(s);
    if (count) { say(s, `Sold ${count} fish for ${total} coins.`, 2.8); sfx.coin(); }
  } else if (id === 'endday') endDay();
  else if (id.startsWith('buy:')) {
    const result = buyGear(s, id.slice(4));
    if (result.ok) { say(s, `Bought the ${result.name}.`, 2.6); sfx.buy(); }
    else { say(s, result.reason, 2.6); sfx.deny(); }
  } else if (id.startsWith('spot:')) {
    changeSpot(Number(id.slice(5)));
  }
}

function changeSpot(index) {
  if (s.screen !== 'play' || s.overlay) return;
  if (s.phase !== 'idle' && s.phase !== 'caught') {
    say(s, 'Finish this cast before moving spots.', 2);
    return;
  }
  if (index === s.spotIndex) return;
  s.spotIndex = index;
  s.phase = 'idle';
  s.minutes += 8;
  say(s, `${SPOTS[index].name} — ${SPOTS[index].blurb}`, 3);
  sfx.page();
}

function pressDown() {
  ensureAudio(); startAmbient();
  if (s.screen === 'title') { handleButton('start'); return; }
  if (s.screen === 'summary') return;
  if (s.overlay) return;
  if (s.phase === 'idle') beginCharge(s);
  else if (s.phase === 'waiting' || s.phase === 'bite') strike(s);
  else if (s.phase === 'fighting') holding = true;
  else if (s.phase === 'caught') { s.phase = 'idle'; beginCharge(s); }
}
function pressUp() {
  if (s.phase === 'charging') releaseCast(s);
  holding = false;
}

canvas.addEventListener('pointerdown', (event) => {
  pointer = toGameCoords(event);
  const hit = buttons.find((b) => pointer.x >= b.x && pointer.x <= b.x + b.w && pointer.y >= b.y && pointer.y <= b.y + b.h);
  if (hit) { handleButton(hit.id); return; }
  pressDown();
});
canvas.addEventListener('pointerup', pressUp);
canvas.addEventListener('pointermove', (event) => { pointer = toGameCoords(event); });
canvas.addEventListener('pointerleave', () => { holding = false; });
// Losing the tab mid-fight should not leave the reel wound tight on return.
document.addEventListener('visibilitychange', () => { if (document.hidden) holding = false; });
window.addEventListener('blur', () => { holding = false; });

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') { event.preventDefault(); pressDown(); }
  else if (key === '1' || key === '2' || key === '3') changeSpot(Number(key) - 1);
  else if (key === 'l') {
    if (s.screen === 'play') {
      if (s.phase === 'fighting') say(s, 'Not while a fish is on!', 1.8);
      else { s.overlay = s.overlay === 'ledger' ? null : 'ledger'; sfx.page(); }
    }
  } else if (key === 'h') { s.overlay = s.overlay === 'help' ? null : 'help'; }
  else if (key === 'p') { if (s.screen === 'play') s.overlay = s.overlay === 'pause' ? null : 'pause'; }
  else if (key === 'm') { ensureAudio(); say(s, toggleMute() ? 'Sound off.' : 'Sound on.', 1.4); }
  else if (key === 'r') { if (s.screen !== 'title') restartDay(); }
  else if (key === 'escape') s.overlay = null;
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'Enter') pressUp();
});

// ---- drawing the rig over the scene ----
function drawRig(ctx2) {
  if (s.phase === 'idle' || s.phase === 'charging') {
    const tip = rodTip(s);
    const swing = Math.sin(s.time * 1.7) * 10;
    const bx = tip.x + 26 + swing;
    const by = WATER_Y + 26 + Math.sin(s.time * 2.1) * 3;
    drawLine(ctx2, s, bx, by - 8, s.phase === 'charging' ? 0.3 : 0.05);
    drawBobber(ctx2, bx, by, 0);
    spawnRippleOccasionally(bx, by + 8);
  } else if (s.bobber && (s.phase === 'casting' || s.phase === 'waiting' || s.phase === 'bite')) {
    const b = s.bobber;
    // A shadow circles the bait while you wait. Something is down there.
    if (s.phase === 'waiting' && s.pendingFish) {
      const a = s.time * 0.7;
      const sx = b.x + Math.cos(a) * 54;
      const sy = b.y + 26 + Math.sin(a * 1.7) * 10;
      ctx2.save();
      ctx2.globalAlpha = 0.34;
      ctx2.translate(sx, sy);
      drawFish(ctx2, { ...s.pendingFish.species, body: '#17303c', belly: '#17303c', fin: '#17303c', pattern: 'plain' },
        fishPixelLength(s.pendingFish.kg) * 0.9, { flip: Math.cos(a) > 0, wiggle: Math.sin(s.time * 5) });
      ctx2.restore();
    }
    drawLine(ctx2, s, b.x, b.y - 14, s.phase === 'bite' ? 0.42 : s.phase === 'casting' ? 0.18 : 0.07);
    drawBobber(ctx2, b.x, b.y, b.dip || 0);
  } else if (s.phase === 'fighting' && s.fight) {
    const f = s.fight;
    drawLine(ctx2, s, f.x - fishPixelLength(f.fish.kg) * 0.42, f.y - 6, f.tension);
    ctx2.save();
    ctx2.translate(f.x, f.y);
    const leapTilt = f.jump > 0 ? clamp(f.jumpVel / 700, -0.7, 0.7) : Math.sin(s.time * 4) * 0.12;
    ctx2.rotate(leapTilt);
    // Wet sheen halo so the fish reads against the water.
    ctx2.fillStyle = 'rgba(255,255,255,0.28)';
    ctx2.beginPath(); ctx2.ellipse(0, 6, fishPixelLength(f.fish.kg) * 0.58, 20, 0, 0, Math.PI * 2); ctx2.fill();
    drawFish(ctx2, f.fish.species, fishPixelLength(f.fish.kg),
      { flip: true, wiggle: Math.sin(s.time * 11) * (0.5 + f.surge) });
    ctx2.restore();
  }
}
let lastRippleAt = 0;
function spawnRippleOccasionally(x, y) {
  if (!s.frozen && s.time - lastRippleAt > 1.6) {
    lastRippleAt = s.time;
    spawnRipple(s, x, y, 26);
  }
}

function draw() {
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d1b24';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  buttons = [];
  drawScene(ctx, s);
  drawRig(ctx);
  drawBiteCue(ctx, s);
  drawFloaters(ctx, s);
  if (s.screen === 'title') {
    drawTitle(ctx, s, buttons);
  } else if (s.screen === 'summary') {
    drawHud(ctx, s, buttons);
    drawSummary(ctx, s, buttons);
  } else {
    drawHud(ctx, s, buttons);
    drawPowerMeter(ctx, s);
    drawTensionMeter(ctx, s);
    drawMiniLedger(ctx, s);
    drawCatchCard(ctx, s);
  }
  if (s.overlay === 'ledger') drawLedgerPanel(ctx, s, buttons);
  else if (s.overlay === 'help') drawHelp(ctx, s, buttons);
  else if (s.overlay === 'pause') drawPause(ctx);
}

let last = performance.now();
let statusTimer = 0;
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!s.frozen) {
    if (s.overlay !== 'pause') {
      s.time += dt;
      if (s.screen === 'play' && !s.overlay) {
        s.minutes += dt * MINUTES_PER_SECOND;
        updateFishing(s, dt, holding);
        if (s.minutes >= DAY_END && s.phase !== 'fighting' && s.phase !== 'caught') {
          say(s, 'Last light. Time to write up the day.', 3);
          endDay();
        }
      } else if (s.screen === 'title') {
        updateFishing(s, dt, false);
      }
    }
    statusTimer -= dt;
    if (statusTimer <= 0) {
      statusTimer = 1;
      statusEl.textContent = `${s.screen}, ${s.phase}, ${s.ledger.length} fish caught, ${s.coins} coins.`;
    }
  }
  draw();
  requestAnimationFrame(frame);
}

// ---- screenshot staging: genuine states, seeded, frozen for the camera ----
function seedLedger(entries) {
  for (const [id, kg, value, at] of entries) {
    const species = SPECIES.find((sp) => sp.id === id);
    const entry = recordCatch(s, {
      species, kg, cm: Math.round(16 + Math.cbrt(kg) * 25), value, trophy: kg > species.kg[1] * 0.8,
    });
    entry.at = at;
    entry.isNew = species.rarity === 'rare' || species.rarity === 'legendary';
  }
}
function stageShot(name) {
  s.frozen = true;
  s.screen = 'play';
  s.time = 42;
  if (name === 'cover') {
    s.minutes = 17 * 60 + 38; s.spotIndex = 1; s.coins = 96; s.earnedToday = 112;
    seedLedger([['sunbleak', 0.32, 18, 430], ['reedperch', 0.74, 52, 560], ['amberjack', 1.35, 128, 820], ['mudcarp', 1.9, 80, 990]]);
    s.creel = s.ledger.slice(2);
    const species = SPECIES.find((sp) => sp.id === 'willowpike');
    s.phase = 'fighting';
    s.fight = {
      fish: { species, kg: 2.85, cm: 74, value: 314, trophy: false },
      distance: 11.4, maxDistance: 21, tension: 0.68,
      stamina: 58, maxStamina: 118, surge: 0.62, surgeTimer: 2,
      strainTime: 0, slackTime: 0, x: 842, y: 452, jump: 1, jumpVel: -60,
      reelClickTimer: 0, creakTimer: 0,
    };
    say(s, 'Hooked! A Willow Pike, leaping at the reed edge…', 99);
    spawnSplash(s, 842, 512, 30, 1.25);
    spawnRipple(s, 842, 518, 64); spawnRipple(s, 790, 530, 40);
    for (const pt of s.particles) { pt.x += pt.vx * 0.16; pt.y += pt.vy * 0.16 + 9; }
  } else if (name === 'fight') {
    s.minutes = 10 * 60 + 24; s.spotIndex = 2; s.coins = 143; s.earnedToday = 86;
    seedLedger([['glassminnow', 0.12, 11, 420], ['embertrout', 0.96, 134, 540]]);
    s.creel = s.ledger.slice(1);
    const species = SPECIES.find((sp) => sp.id === 'embertrout');
    s.phase = 'fighting';
    s.fight = {
      fish: { species, kg: 1.72, cm: 58, value: 241, trophy: false },
      distance: 16.8, maxDistance: 24, tension: 0.9,
      stamina: 74, maxStamina: 104, surge: 0.95, surgeTimer: 1.4,
      strainTime: 0.3, slackTime: 0, x: 862, y: 498, jump: 0, jumpVel: 0,
      reelClickTimer: 0, creakTimer: 0,
    };
    say(s, 'It runs for the deep water — ease off!', 99);
    spawnSplash(s, 862, 518, 34, 1.35);
    spawnRipple(s, 862, 524, 72); spawnRipple(s, 800, 536, 44);
    for (const pt of s.particles) { pt.x += pt.vx * 0.13; pt.y += pt.vy * 0.13 + 6; }
  } else if (name === 'ledger') {
    s.minutes = 16 * 60 + 12; s.spotIndex = 1; s.coins = 214; s.earnedToday = 196; s.spentToday = 150;
    s.gearTier = { rod: 1, line: 0, bait: 1, creel: 0 };
    seedLedger([
      ['sunbleak', 0.28, 15, 405], ['glassminnow', 0.14, 13, 470], ['reedperch', 0.88, 62, 585],
      ['mudcarp', 2.2, 92, 720], ['amberjack', 1.5, 143, 845], ['reedperch', 0.61, 43, 930],
      ['mirrorcarp', 2.65, 437, 955],
    ]);
    s.creel = s.ledger.slice(2);
    s.phase = 'waiting';
    s.bobber = { x: 606, y: 530, targetX: 606, targetY: 530, frac: 0.42, landed: true, dip: 3, dipVel: 0 };
    s.pendingFish = { species: SPECIES.find((sp) => sp.id === 'willowpike'), kg: 1.8, cm: 66, value: 198 };
    s.overlay = 'ledger';
    spawnRipple(s, 606, 538, 38);
  } else if (name === 'dusk') {
    s.screen = 'title';
    s.minutes = 18 * 60 + 52; s.spotIndex = 0;
    s.phase = 'casting';
    s.bobber = { x: 918, y: 246, fromX: 480, fromY: 300, targetX: 1020, targetY: 548, t: 0.55, dur: 1, frac: 0.76, landed: false, dip: 0, dipVel: 0 };
    spawnRipple(s, 1020, 552, 30);
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
requestAnimationFrame(frame);
