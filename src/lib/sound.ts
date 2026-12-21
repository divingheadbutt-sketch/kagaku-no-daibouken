// Small, quiet sound effects made on the spot with Web Audio (no sound files).
// The idea is a plastic model kit: a soft tap when a ball is set down, a snap when a peg
// goes in, a dull "thunk" when it will not fit, and a short chime for a discovery.
// Everything respects settings.sound; nothing plays until the first tap (iPad rule).
import { getSave } from './store';

export type Sfx = 'place' | 'snap' | 'order' | 'refuse' | 'found' | 'quest' | 'badge';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const VOLUME = 0.22; // the whole app stays quiet; each voice is quieter still

function audio(): { ctx: AudioContext; out: GainNode } | null {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = VOLUME;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return { ctx, out: master! };
}

/** One decaying tone. */
function tone(a: { ctx: AudioContext; out: GainNode }, freq: number, at: number, len: number, gain = 0.5, type: OscillatorType = 'sine') {
  const o = a.ctx.createOscillator();
  const g = a.ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(a.out);
  o.start(at);
  o.stop(at + len + 0.02);
}

/** A very short band of noise: the "click" of plastic. */
function click(a: { ctx: AudioContext; out: GainNode }, at: number, freq: number, gain = 0.5) {
  const len = 0.035;
  const buf = a.ctx.createBuffer(1, Math.ceil(a.ctx.sampleRate * len), a.ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  const src = a.ctx.createBufferSource();
  src.buffer = buf;
  const f = a.ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = 4;
  const g = a.ctx.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(a.out);
  src.start(at);
}

export function play(kind: Sfx, detail = 1): void {
  if (!getSave().settings.sound) return;
  const a = audio();
  if (!a) return;
  const t = a.ctx.currentTime + 0.01;
  switch (kind) {
    case 'place':
      click(a, t, 1800, 0.35);
      tone(a, 520, t, 0.09, 0.12, 'triangle');
      break;
    case 'snap':
      click(a, t, 3200, 0.6);
      click(a, t + 0.045, 2400, 0.4);
      break;
    case 'order': // single → double → triple: one, two, three quick clicks going up
      for (let i = 0; i < detail; i++) click(a, t + i * 0.06, 2200 + i * 700, 0.5);
      break;
    case 'refuse':
      tone(a, 220, t, 0.16, 0.3, 'triangle');
      tone(a, 165, t + 0.09, 0.2, 0.25, 'triangle');
      break;
    case 'found': // three notes up, like a marimba
      [659, 784, 1047].forEach((f, i) => tone(a, f, t + i * 0.09, 0.35, 0.3));
      break;
    case 'quest':
      [784, 1047].forEach((f, i) => tone(a, f, t + i * 0.1, 0.4, 0.25));
      break;
    case 'badge':
      [523, 659, 784, 1047].forEach((f, i) => tone(a, f, t + i * 0.09, 0.5, 0.25));
      tone(a, 1568, t + 0.36, 0.6, 0.12);
      break;
  }
}
