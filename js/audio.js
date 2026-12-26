let ctx = null;
let master = null;
let noiseBuffer = null;
let volume = 0.5;

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = volume;
  master.connect(ctx.destination);

  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return ctx;
}

export function setVolume(v) {
  volume = Math.max(0, Math.min(1, v));
  if (master) master.gain.value = volume;
}

export function getVolume() {
  return volume;
}

function tone({ type = 'square', freq = 440, freqEnd = null, dur = 0.1, vol = 0.3, delay = 0 }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol), t + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise({ dur = 0.1, vol = 0.3, filter = 'bandpass', freq = 1000, freqEnd = null, q = 1, delay = 0 }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const biquad = ctx.createBiquadFilter();
  biquad.type = filter;
  biquad.frequency.setValueAtTime(freq, t);
  if (freqEnd !== null) biquad.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t + dur);
  biquad.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol), t + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(biquad).connect(gain).connect(master);
  src.start(t);
  src.stop(t + dur + 0.02);
}

export function playSound(name) {
  if (!ctx || volume <= 0) return;
  switch (name) {
    case 'shoot':
      noise({ dur: 0.12, vol: 0.5, filter: 'bandpass', freq: 900, freqEnd: 300, q: 0.8 });
      tone({ type: 'square', freq: 170, freqEnd: 55, dur: 0.12, vol: 0.35 });
      tone({ type: 'sawtooth', freq: 2400, freqEnd: 700, dur: 0.03, vol: 0.12 });
      break;
    case 'empty':
      tone({ type: 'square', freq: 900, dur: 0.025, vol: 0.15 });
      break;
    case 'reload':
      noise({ dur: 0.04, vol: 0.25, filter: 'highpass', freq: 1800 });
      tone({ type: 'square', freq: 420, dur: 0.04, vol: 0.15 });
      noise({ dur: 0.04, vol: 0.25, filter: 'highpass', freq: 1500, delay: 0.55 });
      tone({ type: 'square', freq: 320, dur: 0.04, vol: 0.15, delay: 0.55 });
      noise({ dur: 0.05, vol: 0.3, filter: 'bandpass', freq: 900, delay: 1.25 });
      tone({ type: 'square', freq: 220, dur: 0.05, vol: 0.15, delay: 1.25 });
      break;
    case 'hit':
      tone({ type: 'square', freq: 1300, freqEnd: 900, dur: 0.04, vol: 0.12 });
      break;
    case 'kill':
      tone({ type: 'sawtooth', freq: 220, freqEnd: 55, dur: 0.28, vol: 0.25 });
      noise({ dur: 0.12, vol: 0.25, filter: 'lowpass', freq: 500 });
      break;
    case 'enemyHurt':
      tone({ type: 'sawtooth', freq: 160, freqEnd: 90, dur: 0.12, vol: 0.15 });
      break;
    case 'enemyShoot':
      noise({ dur: 0.1, vol: 0.2, filter: 'bandpass', freq: 500, freqEnd: 200 });
      tone({ type: 'square', freq: 120, freqEnd: 50, dur: 0.1, vol: 0.18 });
      break;
    case 'hurt':
      tone({ type: 'sine', freq: 120, freqEnd: 55, dur: 0.2, vol: 0.35 });
      noise({ dur: 0.15, vol: 0.25, filter: 'lowpass', freq: 350 });
      break;
    case 'foot':
      noise({ dur: 0.05, vol: 0.12, filter: 'lowpass', freq: 320 });
      break;
    case 'wave':
      tone({ type: 'sine', freq: 440, dur: 0.16, vol: 0.2 });
      tone({ type: 'sine', freq: 660, dur: 0.22, vol: 0.2, delay: 0.16 });
      break;
    case 'ui':
      tone({ type: 'square', freq: 700, dur: 0.03, vol: 0.1 });
      break;
    case 'win':
      [523, 659, 784, 1046].forEach((f, i) => tone({ type: 'square', freq: f, dur: 0.18, vol: 0.15, delay: i * 0.14 }));
      break;
    case 'lose':
      [392, 330, 262, 196].forEach((f, i) => tone({ type: 'sawtooth', freq: f, dur: 0.25, vol: 0.15, delay: i * 0.18 }));
      break;
  }
}
