// audio.js — every sound is synthesised with WebAudio; no audio files, no network.
let ctx = null;
let master = null;
let muted = false;
let ambientNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  if (!ensureAudio()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain = 0.2, filterFreq = 1200, delay = 0, type = 'bandpass') {
  if (!ensureAudio()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type; filter.frequency.value = filterFreq; filter.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.35, 0.12, 900); tone(320, 0.3, 'sine', 0.03, 140); },
  plip() { tone(620, 0.14, 'sine', 0.16, 180); noise(0.08, 0.05, 2400); },
  nibble() { tone(880, 0.07, 'sine', 0.05, 520); },
  bite() { noise(0.28, 0.3, 700); tone(240, 0.22, 'triangle', 0.18, 90); },
  strike() { noise(0.16, 0.16, 1500); },
  splash(big = 1) { noise(0.4 * big, 0.22 * big, 650); noise(0.25, 0.1, 1800, 0.05); },
  reelClick() { tone(1500 + Math.random() * 500, 0.03, 'square', 0.025); },
  creak(tension) { tone(90 + tension * 160, 0.16, 'sawtooth', 0.02 + tension * 0.035, 70 + tension * 120); },
  snap() { noise(0.12, 0.3, 3000, 0, 'highpass'); tone(900, 0.25, 'triangle', 0.12, 120); },
  escape() { noise(0.35, 0.14, 800); tone(420, 0.3, 'sine', 0.06, 160, 0.05); },
  catchChime(rare = false) {
    tone(659, 0.35, 'sine', 0.14);
    tone(880, 0.4, 'sine', 0.14, null, 0.09);
    tone(1318, 0.55, 'sine', 0.12, null, 0.18);
    if (rare) { tone(1760, 0.7, 'sine', 0.1, null, 0.3); tone(1046, 0.6, 'triangle', 0.08, null, 0.36); }
  },
  coin() { tone(1568, 0.12, 'square', 0.05); tone(2093, 0.22, 'square', 0.045, null, 0.07); },
  buy() { sfx.coin(); tone(784, 0.25, 'triangle', 0.1, null, 0.12); },
  deny() { tone(196, 0.18, 'triangle', 0.1, 147); },
  page() { noise(0.12, 0.06, 2600); },
  bell() { tone(1175, 1.1, 'sine', 0.1); tone(1568, 0.9, 'sine', 0.05, null, 0.02); },
};

// Gentle looping water: filtered noise with a slow swell. Started on first input.
export function startAmbient() {
  if (!ensureAudio() || ambientNodes) return;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 520;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start(); lfo.start();
  ambientNodes = { src, lfo };
}
