// Every sound is made from oscillators and one buffer of noise: no audio files,
// nothing fetched. The context is created on the first click, as browsers ask.

let ctx = null;
let muted = false;

function audio() {
  if (ctx === null) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, duration, { type = 'sine', gain = 0.06, slide = 0, delay = 0 } = {}) {
  const ac = audio();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + duration);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

function noise(duration, { gain = 0.05, cutoff = 1200, delay = 0 } = {}) {
  const ac = audio();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const frames = Math.max(1, Math.floor(ac.sampleRate * duration));
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < frames; i++) {
    // A deterministic pseudo-noise: the sound never depends on Math.random.
    last = (last * 16807 + (i % 97) * 13) % 2147483647;
    data[i] = (last / 2147483647) * 2 - 1;
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

const SOUNDS = {
  click: () => tone(520, 0.05, { type: 'square', gain: 0.03 }),
  beep: () => tone(880, 0.07, { type: 'square', gain: 0.035 }),
  dial: () => { noise(0.05, { gain: 0.03, cutoff: 2600 }); tone(320, 0.05, { type: 'triangle', gain: 0.03 }); },
  tick: () => { tone(1200, 0.03, { type: 'square', gain: 0.025 }); tone(700, 0.04, { type: 'square', gain: 0.02, delay: 0.28 }); },
  paper: () => noise(0.25, { gain: 0.05, cutoff: 3200 }),
  pickup: () => { tone(660, 0.09, { type: 'triangle', gain: 0.04 }); tone(990, 0.11, { type: 'triangle', gain: 0.03, delay: 0.07 }); },
  switch: () => tone(180, 0.06, { type: 'square', gain: 0.04, slide: -60 }),
  rain: () => noise(0.5, { gain: 0.012, cutoff: 800 }),
  unlock: () => { tone(220, 0.12, { type: 'triangle', gain: 0.05 }); tone(330, 0.18, { type: 'triangle', gain: 0.045, delay: 0.1 }); tone(440, 0.22, { type: 'triangle', gain: 0.04, delay: 0.2 }); },
  wrong: () => { tone(160, 0.16, { type: 'sawtooth', gain: 0.045, slide: -70 }); tone(110, 0.2, { type: 'sawtooth', gain: 0.035, delay: 0.12 }); },
  chain: () => { noise(0.35, { gain: 0.07, cutoff: 5200 }); tone(300, 0.12, { type: 'square', gain: 0.035, slide: -120 }); },
  metal: () => { tone(720, 0.08, { type: 'square', gain: 0.03 }); tone(480, 0.12, { type: 'triangle', gain: 0.04, delay: 0.05 }); },
  oil: () => tone(240, 0.18, { type: 'sine', gain: 0.03, slide: -80 }),
  door: () => { noise(1.1, { gain: 0.09, cutoff: 900 }); tone(90, 0.9, { type: 'sawtooth', gain: 0.05, slide: -30 }); tone(60, 1.2, { type: 'sine', gain: 0.05, delay: 0.2 }); },
  win: () => { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.5, { type: 'triangle', gain: 0.05, delay: i * 0.13 })); },
  lose: () => { [330, 262, 220, 165].forEach((f, i) => tone(f, 0.6, { type: 'sine', gain: 0.05, delay: i * 0.18 })); },
};

export function play(name) {
  const fn = SOUNDS[name];
  if (fn) fn();
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

export function toggleMuted() {
  muted = !muted;
  return muted;
}
