// state.js — the whole day in one object: clock, coins, creel, ledger, gear.
import { DAY_START, GEAR, SPOTS } from './config.js';

export function createState(rng) {
  return {
    rng,
    screen: 'title',        // title | play | summary
    phase: 'idle',          // idle | charging | casting | waiting | bite | fighting | caught
    overlay: null,          // null | ledger | help | pause
    minutes: DAY_START,
    spotIndex: 0,
    coins: 25,
    earnedToday: 0,         // coins from selling, for the day's worth
    spentToday: 0,
    creel: [],              // fish caught, not yet sold
    ledger: [],             // every catch of the day, sold or not (the counted log)
    seenSpecies: new Set(),
    gearTier: { rod: 0, line: 0, bait: 0, creel: 0 },
    casts: 0, strikes: 0, escapes: 0, snapped: 0,
    message: '', messageUntil: 0,
    time: 0,
    // fishing rig
    power: 0, powerDir: 1, aim: 0.55,
    bobber: null,           // {x, y, vx, vy, landed, zone, dip}
    biteTimer: 0, nibbleTimer: 0, biteWindow: 0, pendingFish: null,
    fight: null,            // {fish, distance, tension, stamina, surge, surgeTimer, x, y}
    lastCatch: null, catchCardUntil: 0,
    particles: [], ripples: [], floaters: [],
    frozen: false,          // screenshot staging
  };
}

export const spot = (s) => SPOTS[s.spotIndex];
export function gear(s, id) {
  const track = GEAR.find((g) => g.id === id);
  return track.tiers[s.gearTier[id]];
}
export const creelCapacity = (s) => gear(s, 'creel').capacity;
export const creelFull = (s) => s.creel.length >= creelCapacity(s);
export const creelValue = (s) => s.creel.reduce((sum, f) => sum + f.value, 0);
export const ledgerValue = (s) => s.ledger.reduce((sum, f) => sum + f.value, 0);
// What the day was worth so far: coins banked from sales plus fish still in the creel.
export const dayWorth = (s) => s.earnedToday + creelValue(s);

export function bestFish(s) {
  return s.ledger.reduce((best, f) => (!best || f.value > best.value ? f : best), null);
}

export function say(s, text, seconds = 2.6) {
  s.message = text;
  s.messageUntil = s.time + seconds;
}

export function recordCatch(s, fish) {
  const isNew = !s.seenSpecies.has(fish.species.id);
  s.seenSpecies.add(fish.species.id);
  const entry = { ...fish, isNew, at: s.minutes, spot: spot(s).name };
  s.ledger.push(entry);
  s.creel.push(entry);
  s.lastCatch = entry;
  return entry;
}

export function sellCreel(s) {
  const total = creelValue(s);
  const count = s.creel.length;
  s.coins += total;
  s.earnedToday += total;
  s.creel = [];
  return { total, count };
}

export function buyGear(s, id) {
  const track = GEAR.find((g) => g.id === id);
  const tier = s.gearTier[id];
  if (tier >= track.tiers.length - 1) return { ok: false, reason: 'Already the best there is.' };
  const next = track.tiers[tier + 1];
  if (s.coins < next.cost) return { ok: false, reason: `Needs ${next.cost} coins — sell some fish first.` };
  s.coins -= next.cost;
  s.spentToday += next.cost;
  s.gearTier[id] = tier + 1;
  return { ok: true, name: next.name };
}

export function dayGrade(s) {
  const worth = dayWorth(s);
  const species = s.seenSpecies.size;
  if (worth >= 1400 || (worth >= 900 && species >= 7)) return { grade: 'S', line: 'A day the lake will talk about.' };
  if (worth >= 800) return { grade: 'A', line: 'The creel groaned. The ledger smiled.' };
  if (worth >= 480) return { grade: 'B', line: 'A good day, honestly earned.' };
  if (worth >= 260) return { grade: 'C', line: 'Supper, and a little left over.' };
  if (worth >= 110) return { grade: 'D', line: 'The fish mostly won. Mostly.' };
  return { grade: 'E', line: 'You watched water beautifully. That counts for something.' };
}
