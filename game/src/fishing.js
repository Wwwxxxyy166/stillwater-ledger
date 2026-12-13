// fishing.js — the cast, the wait, reading the bite, and the fight on the line.
// The rule of the game: nibbles are questions, the plunge is the answer.
import { WATER_Y, SPOTS, zoneForDistance } from './config.js';
import { clamp, lerp } from './rng.js';
import { rollSpecies, rollFish } from './species.js';
import { gear, say, recordCatch, creelFull, spot } from './state.js';
import { rodTip } from './scene.js';
import { sfx } from './audio.js';

export function spawnSplash(s, x, y, count = 16, power = 1) {
  for (let i = 0; i < count; i++) {
    const a = s.rng.range(-Math.PI * 0.85, -Math.PI * 0.15);
    const v = s.rng.range(60, 230) * power;
    s.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      r: s.rng.range(1.6, 4.2), age: 0, life: s.rng.range(0.35, 0.8),
      color: s.rng.chance(0.3) ? '#ffffff' : '#cfeef2',
    });
  }
  s.ripples.push({ x, y: Math.max(y, WATER_Y + 6), age: 0, life: 1.1, maxR: 46 * power });
}
export function spawnRipple(s, x, y, maxR = 30) {
  s.ripples.push({ x, y, age: 0, life: 1.3, maxR });
}

export function beginCharge(s) {
  if (s.phase !== 'idle') return false;
  if (creelFull(s)) {
    say(s, 'Creel is full — press L to open the ledger and sell.', 3.2);
    sfx.deny();
    return false;
  }
  s.phase = 'charging';
  s.power = 0; s.powerDir = 1;
  return true;
}

export function releaseCast(s) {
  if (s.phase !== 'charging') return;
  const rod = gear(s, 'rod');
  const frac = clamp(s.power * rod.cast, 0.04, 1);
  const targetX = 445 + frac * 755;
  const tip = rodTip(s);
  s.bobber = {
    x: tip.x, y: tip.y, fromX: tip.x, fromY: tip.y,
    targetX, targetY: WATER_Y + 26 + frac * 120,
    t: 0, dur: 0.75 + frac * 0.45, frac, landed: false, dip: 0, dipVel: 0,
  };
  s.phase = 'casting';
  s.casts++;
  s.minutes += 3;
  sfx.cast();
}

function landBobber(s) {
  const b = s.bobber;
  b.landed = true; b.x = b.targetX; b.y = b.targetY;
  const zone = zoneForDistance(b.frac);
  b.zone = zone;
  const bait = gear(s, 'bait');
  const species = rollSpecies(s.rng, spot(s).id, zone.id, s.minutes, bait.rare);
  s.pendingFish = rollFish(s.rng, species);
  const waitBase = s.rng.range(2.4, 6.4);
  s.biteTimer = waitBase / (spot(s).biteRate * bait.attraction);
  s.nibbleTimer = s.rng.range(0.7, 1.6);
  s.nibbling = 0;
  s.phase = 'waiting';
  spawnSplash(s, b.x, b.y, 10, 0.7);
  sfx.plip();
  say(s, `${zone.name} — ${zone.note}. Watch the bobber…`, 2.4);
}

export function strike(s) {
  if (s.phase === 'waiting') {
    // Struck at a nibble, or at nothing. The lake notices.
    s.strikes++;
    if (s.nibbling > 0) {
      s.escapes++;
      say(s, 'Too eager — that was only a nibble. It spooked.', 2.8);
      sfx.escape();
      spawnSplash(s, s.bobber.x, s.bobber.y, 12, 0.8);
      endCast(s);
    } else {
      say(s, 'Nothing there yet. Patience…', 1.6);
      sfx.strike();
      s.biteTimer += 1.4;
      if (s.bobber) s.bobber.dipVel = -60;
    }
    return;
  }
  if (s.phase !== 'bite') return;
  s.strikes++;
  const fish = s.pendingFish;
  const b = s.bobber;
  s.fight = {
    fish,
    distance: 7 + b.frac * 17,       // metres of line out
    maxDistance: 7 + b.frac * 17,
    tension: 0.52,
    stamina: 100 * fish.species.stamina * (0.7 + fish.kg * 0.16),
    maxStamina: 100 * fish.species.stamina * (0.7 + fish.kg * 0.16),
    surge: 0, surgeTimer: s.rng.range(1.2, 2.4),
    strainTime: 0, slackTime: 0,
    x: b.x, y: b.y, jump: 0, jumpVel: 0,
    reelClickTimer: 0, creakTimer: 0,
  };
  s.phase = 'fighting';
  sfx.strike(); sfx.splash(1.1);
  spawnSplash(s, b.x, b.y, 26, 1.2);
  say(s, `Hooked! Something ${fish.kg > 2 ? 'heavy' : 'lively'} — hold to reel, ease off in the red.`, 2.8);
}

function endCast(s) {
  s.phase = 'idle';
  s.bobber = null;
  s.pendingFish = null;
  s.fight = null;
  s.power = 0;
}

function landFish(s) {
  const fish = s.fight.fish;
  const entry = recordCatch(s, fish);
  s.phase = 'caught';
  s.catchCardUntil = s.time + 3.4;
  s.minutes += 5;
  sfx.splash(1.3);
  sfx.catchChime(fish.species.rarity === 'rare' || fish.species.rarity === 'legendary');
  spawnSplash(s, 430, WATER_Y + 70, 30, 1.3);
  s.floaters.push({ text: `+${entry.value} coins`, x: 430, y: WATER_Y + 30, age: 0, life: 1.8, color: '#ffd166' });
  s.fight = null;
  s.bobber = null;
  s.pendingFish = null;
}

function loseFish(s, reason) {
  s.escapes++;
  if (reason === 'snap') {
    s.snapped++;
    say(s, 'The line snapped! Ease off when the tension runs red.', 3.2);
    sfx.snap();
  } else if (reason === 'slack') {
    say(s, 'Too much slack — it shook the hook free.', 3.0);
    sfx.escape();
  } else {
    say(s, 'It slipped away at the last moment…', 2.6);
    sfx.escape();
  }
  if (s.fight) spawnSplash(s, s.fight.x, Math.max(s.fight.y, WATER_Y + 8), 20, 1);
  endCast(s);
}

function updateFight(s, dt, holding) {
  const f = s.fight;
  const sp = f.fish.species;
  const rod = gear(s, 'rod');
  const line = gear(s, 'line');
  const tired = 1 - f.stamina / f.maxStamina;

  // Surges: the fish runs, harder when fresh and strong.
  f.surgeTimer -= dt;
  if (f.surgeTimer <= 0) {
    f.surge = s.rng.range(0.5, 1) * sp.surges * (1 - tired * 0.55);
    f.surgeTimer = s.rng.range(1.5, 3.1) / (0.6 + sp.surges * 0.5);
    if (f.surge > 0.55) { spawnSplash(s, f.x, WATER_Y + 14, 14, 0.9); sfx.splash(0.7); }
  }
  f.surge = Math.max(0, f.surge - dt * 0.85);

  // Tension: reeling winds it up, the fish pulls it up, resting lets it fall.
  const pull = 0.16 + sp.strength * 0.14 + f.surge * 0.34;
  if (holding) {
    f.tension += dt * (0.62 / rod.control + pull * 0.55);
    f.reelClickTimer -= dt;
    if (f.reelClickTimer <= 0) { sfx.reelClick(); f.reelClickTimer = 0.09; }
  } else {
    f.tension += dt * (pull - 0.85);
  }
  f.tension = clamp(f.tension, 0, 1.25);

  const inSafe = f.tension >= 0.32 && f.tension <= 0.82;
  if (holding && inSafe) {
    const gain = (1.5 + tired * 2.4) * (0.75 + f.tension * 0.5);
    f.distance -= gain * dt;
    f.stamina -= dt * (7 + f.tension * 9);
  } else if (holding && f.tension > 0.82) {
    f.distance -= 0.55 * dt; // grinding against a running fish barely helps
    f.stamina -= dt * 3;
  } else {
    f.distance += dt * (f.surge * 1.7 - 0.12); // it takes line back on a run
  }
  f.stamina = clamp(f.stamina, 0, f.maxStamina);
  f.distance = clamp(f.distance, 0, 34);

  // Strain and slack are both ways to lose the fish.
  const snapAt = 0.98 * line.strength > 1.18 ? 1.18 : 0.82 + line.strength * 0.16;
  if (f.tension > snapAt) {
    f.strainTime += dt;
    f.creakTimer -= dt;
    if (f.creakTimer <= 0) { sfx.creak(f.tension); f.creakTimer = 0.22; }
    if (f.strainTime > 0.65) return loseFish(s, 'snap');
  } else f.strainTime = Math.max(0, f.strainTime - dt * 1.6);

  if (f.tension < 0.16 && f.stamina > f.maxStamina * 0.25) {
    f.slackTime += dt;
    if (f.slackTime > 1.5) return loseFish(s, 'slack');
  } else f.slackTime = Math.max(0, f.slackTime - dt * 1.4);

  // Where the fish is on screen: closer as distance falls, leaping on surges.
  const frac = clamp(f.distance / 26, 0, 1);
  f.x = lerp(455, 1150, frac);
  const surfaceY = WATER_Y + 34 + frac * 105;
  if (f.surge > 0.62 && f.jump <= 0 && s.rng.chance(dt * 1.6)) {
    f.jumpVel = -s.rng.range(240, 360);
    f.jump = 1;
    sfx.splash(0.9);
  }
  if (f.jump > 0) {
    f.y += f.jumpVel * dt;
    f.jumpVel += 980 * dt;
    if (f.y >= surfaceY) { f.y = surfaceY; f.jump = 0; spawnSplash(s, f.x, surfaceY, 18, 1); sfx.splash(0.8); }
  } else {
    f.y = surfaceY + Math.sin(s.time * 3.2) * 5 - f.surge * 16;
    if (s.rng.chance(dt * 2.2)) spawnRipple(s, f.x + s.rng.range(-24, 24), surfaceY + 8, 34);
  }
  if (f.distance <= 0.9) landFish(s);
}

export function updateFishing(s, dt, holding) {
  // Particles and ripples always settle.
  for (const pt of s.particles) { pt.age += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 620 * dt; }
  s.particles = s.particles.filter((pt) => pt.age < pt.life);
  for (const r of s.ripples) r.age += dt;
  s.ripples = s.ripples.filter((r) => r.age < r.life);
  for (const fl of s.floaters) { fl.age += dt; fl.y -= 34 * dt; }
  s.floaters = s.floaters.filter((fl) => fl.age < fl.life);

  switch (s.phase) {
    case 'charging': {
      s.power += s.powerDir * dt * 1.15;
      if (s.power >= 1) { s.power = 1; s.powerDir = -1; }
      if (s.power <= 0) { s.power = 0; s.powerDir = 1; }
      break;
    }
    case 'casting': {
      const b = s.bobber;
      b.t += dt / b.dur;
      const t = clamp(b.t, 0, 1);
      b.x = lerp(b.fromX, b.targetX, t);
      b.y = lerp(b.fromY, b.targetY, t) - Math.sin(t * Math.PI) * (150 + b.frac * 90);
      if (b.t >= 1) landBobber(s);
      break;
    }
    case 'waiting': {
      const b = s.bobber;
      b.dipVel += (-b.dip * 90 - b.dipVel * 7) * dt;
      b.dip += b.dipVel * dt;
      b.y = b.targetY + Math.sin(s.time * 1.8 + b.x) * 2.4;
      s.nibbleTimer -= dt;
      if (s.nibbling > 0) s.nibbling -= dt;
      if (s.nibbleTimer <= 0 && s.biteTimer > 0.55) {
        // A nibble: small dip, small ripple, a held breath. Not the bite.
        s.nibbling = 0.42;
        b.dipVel = 46;
        spawnRipple(s, b.x, b.y + 6, 22);
        sfx.nibble();
        s.nibbleTimer = s.rng.range(0.8, 2.0);
      }
      s.biteTimer -= dt;
      if (s.biteTimer <= 0) {
        s.phase = 'bite';
        const rarity = s.pendingFish.species.rarity;
        s.biteWindow = rarity === 'legendary' ? 0.62 : rarity === 'rare' ? 0.74 : 0.92;
        b.dip = 17; b.dipVel = 130;
        spawnSplash(s, b.x, b.y, 16, 0.9);
        sfx.bite();
      }
      break;
    }
    case 'bite': {
      const b = s.bobber;
      b.dip = Math.min(22, b.dip + dt * 60);
      if (s.rng.chance(dt * 14)) spawnRipple(s, b.x + s.rng.range(-8, 8), b.y + 8, 30);
      s.biteWindow -= dt;
      if (s.biteWindow <= 0) {
        s.escapes++;
        say(s, 'Too slow — the bobber pops back up, empty.', 2.8);
        sfx.escape();
        spawnSplash(s, b.x, b.y, 10, 0.7);
        endCast(s);
      }
      break;
    }
    case 'fighting':
      updateFight(s, dt, holding);
      break;
    case 'caught':
      if (s.time > s.catchCardUntil) { s.phase = 'idle'; }
      break;
    default:
      break;
  }
}

export { SPOTS };
