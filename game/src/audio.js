// Tiny WebAudio sound kit: every sound is synthesized, nothing loads.
// Created lazily on the first user gesture so browsers allow it.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.05);
}

function noise(dur, gain = 0.1, freq = 900, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const len = Math.max(1, (c.sampleRate * dur) | 0);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}

export const sfx = {
  cast() { noise(0.35, 0.05, 2400); tone(660, 0.25, 'sine', 0.03, 1180); },
  splash(big = false) { noise(big ? 0.5 : 0.28, big ? 0.16 : 0.09, big ? 700 : 1100); },
  plip() { tone(920, 0.09, 'sine', 0.07, 520); },
  nibble() { tone(1180, 0.06, 'triangle', 0.05, 900); },
  bite() { tone(1320, 0.12, 'square', 0.05); tone(1760, 0.16, 'square', 0.05, null, 0.09); },
  hook() { noise(0.18, 0.12, 1600); tone(440, 0.14, 'triangle', 0.08, 720); },
  reelTick() { tone(2100, 0.03, 'square', 0.018); },
  surge() { noise(0.4, 0.1, 600); tone(196, 0.35, 'sawtooth', 0.04, 147); },
  snap() { noise(0.12, 0.18, 3200); tone(1560, 0.2, 'sawtooth', 0.05, 320); },
  escape() { tone(520, 0.3, 'sine', 0.07, 240); noise(0.3, 0.06, 800, 0.05); },
  catchFish(rare = false) {
    const base = rare ? [659, 880, 1108, 1318] : [523, 659, 784];
    base.forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, null, i * 0.09));
    noise(0.45, 0.1, 900);
  },
  coin() { tone(1568, 0.09, 'square', 0.045); tone(2093, 0.18, 'square', 0.045, null, 0.07); },
  buy() { tone(784, 0.1, 'triangle', 0.08); tone(1046, 0.16, 'triangle', 0.08, null, 0.08); },
  deny() { tone(220, 0.16, 'square', 0.05, 185); },
  dayEnd() { [392, 523, 659, 523].forEach((f, i) => tone(f, 0.3, 'sine', 0.07, null, i * 0.16)); },
};
