// audio.js — procedural WebAudio sounds, no audio files.
// The AudioContext is created on the first user gesture so loading is
// never blocked; Mute (M key or the Mute button) silences everything.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch (e) {
    ctx = null;
  }
}

function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, freq) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start(t0);
}

// One entry point: play(name, muted). No sound plays while muted.
export function play(name, muted) {
  if (muted) return;
  ensureAudio();
  if (!ctx) return;
  switch (name) {
    case 'plant': // soft plip
      tone(520, 0.12, 'sine', 0.25, 0, 340);
      break;
    case 'water': // filtered-noise splash
      noiseBurst(0.35, 0.22, 900);
      tone(300, 0.18, 'sine', 0.08, 0, 180);
      break;
    case 'harvest': // two-note chime
      tone(660, 0.14, 'triangle', 0.22);
      tone(990, 0.22, 'triangle', 0.2, 0.09);
      break;
    case 'pest': // tiny blip
      tone(880, 0.07, 'square', 0.1, 0, 440);
      break;
    case 'buy': // coin tick
      tone(1180, 0.08, 'sine', 0.18);
      break;
    case 'sleep': // gentle night arpeggio
      [392, 494, 587, 784].forEach((f, i) => tone(f, 0.3, 'sine', 0.14, i * 0.11));
      break;
    case 'festival': // small fanfare
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, i * 0.12));
      tone(1319, 0.5, 'triangle', 0.2, 0.5);
      break;
    case 'error': // dull thud
      tone(160, 0.15, 'sine', 0.15, 0, 110);
      break;
    default:
      break;
  }
}
