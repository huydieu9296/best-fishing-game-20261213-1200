// WebAudio synth: every sound is generated, no audio files, no network.
// The context is created lazily on the first user gesture.

let ctx = null;
let muted = false;

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(); const g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, freq = 900, delay = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

const SOUNDS = {
  start: () => { tone(523, 0.14, 'triangle', 0.1); tone(784, 0.2, 'triangle', 0.1, null, 0.1); },
  cast: () => noise(0.28, 0.06, 1400),
  splash: () => noise(0.32, 0.14, 700),
  nibble: () => tone(880, 0.07, 'sine', 0.05),
  bite: () => { tone(1175, 0.12, 'square', 0.07); tone(1568, 0.16, 'square', 0.07, null, 0.09); },
  hook: () => tone(392, 0.16, 'triangle', 0.12, 587),
  perfect: () => { tone(784, 0.12, 'triangle', 0.12); tone(1047, 0.12, 'triangle', 0.12, null, 0.08); tone(1319, 0.22, 'triangle', 0.12, null, 0.16); },
  reel: () => tone(190 + Math.random() * 60, 0.045, 'square', 0.025),
  warn: () => tone(660, 0.1, 'square', 0.06),
  surge: () => noise(0.4, 0.1, 500),
  snap: () => { noise(0.12, 0.18, 2400); tone(220, 0.3, 'sawtooth', 0.08, 70, 0.03); },
  escape: () => tone(440, 0.3, 'sine', 0.09, 220),
  caught: () => { tone(659, 0.14, 'triangle', 0.12); tone(880, 0.14, 'triangle', 0.12, null, 0.1); tone(1175, 0.3, 'triangle', 0.13, null, 0.2); },
  coin: () => { tone(988, 0.09, 'square', 0.06); tone(1319, 0.18, 'square', 0.06, null, 0.07); },
  buy: () => { tone(587, 0.1, 'triangle', 0.11); tone(880, 0.18, 'triangle', 0.11, null, 0.08); },
  contract: () => { tone(784, 0.12, 'triangle', 0.12); tone(988, 0.12, 'triangle', 0.12, null, 0.09); tone(1319, 0.3, 'triangle', 0.13, null, 0.18); },
  denied: () => tone(196, 0.18, 'square', 0.07),
  walk: () => noise(0.15, 0.05, 400),
  dayEnd: () => { tone(523, 0.3, 'triangle', 0.11); tone(659, 0.3, 'triangle', 0.11, null, 0.22); tone(784, 0.55, 'triangle', 0.12, null, 0.44); },
};

export function play(name) {
  const fn = SOUNDS[name];
  if (fn) { try { fn(); } catch { /* audio is decoration */ } }
}
