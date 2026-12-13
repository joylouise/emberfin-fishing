// audio.js — Emberfin WebAudio synth: every sound is generated, no assets.
// Gentle lake ambience (filtered noise + occasional bird chirps) under short
// effects for casting, splashes, nibbles, the hook, reeling and the catch.

let ctx = null;
let master = null;
let muted = false;
let ambienceTimer = null;

export function initAudio() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startAmbience();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  gain.gain.setValueAtTime(vol || 0.15, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol, filterFreq) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq || 900;
  const gain = ctx.createGain();
  gain.gain.value = vol || 0.2;
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

function startAmbience() {
  // Slow lapping water: looping filtered noise with a breathing gain LFO.
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.97 + (Math.random() * 2 - 1) * 0.03;
    data[i] = last * 2.4;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 520;
  const gain = ctx.createGain();
  gain.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
  // Distant birds now and then.
  ambienceTimer = setInterval(() => {
    if (Math.random() < 0.55) chirp();
  }, 4200);
}

function chirp() {
  const base = 2100 + Math.random() * 900;
  tone(base, 0.12, 'sine', 0.035, base * 1.35);
  setTimeout(() => tone(base * 1.15, 0.1, 'sine', 0.03, base * 0.9), 150);
}

export const sfx = {
  cast() { noiseBurst(0.35, 0.12, 1600); tone(320, 0.3, 'sine', 0.05, 720); },
  splash(big) { noiseBurst(big ? 0.5 : 0.28, big ? 0.3 : 0.16, 750); },
  nibble() { tone(880, 0.07, 'triangle', 0.08, 660); },
  bite() { tone(1180, 0.14, 'triangle', 0.16, 1560); setTimeout(() => tone(1560, 0.16, 'triangle', 0.14), 110); },
  hook() { noiseBurst(0.18, 0.2, 1200); tone(240, 0.22, 'triangle', 0.16, 480); },
  reelTick() { tone(1500 + Math.random() * 500, 0.03, 'square', 0.018); },
  snap() { noiseBurst(0.12, 0.3, 2600); tone(900, 0.3, 'sawtooth', 0.08, 160); },
  escape() { tone(520, 0.4, 'sine', 0.12, 220); noiseBurst(0.4, 0.14, 700); },
  catchJingle(rarity) {
    const notes = [523, 659, 784, 1046, 1318];
    const count = 3 + Math.min(2, rarity);
    for (let i = 0; i < count; i++) {
      setTimeout(() => tone(notes[i], 0.34, 'triangle', 0.15), i * 115);
    }
  },
  coin() { tone(1568, 0.09, 'square', 0.05); setTimeout(() => tone(2093, 0.16, 'square', 0.045), 70); },
  quest() { [659, 880, 1174].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.13), i * 110)); },
  ui() { tone(700, 0.06, 'triangle', 0.06, 900); },
  dayEnd() { [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.13), i * 180)); },
};
