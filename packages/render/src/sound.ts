import type { Sound, Tone } from '@slopwars/api';

/** Gain of a tone that doesn't set one. */
const DEFAULT_GAIN = 0.3;
/** Attack of a tone that doesn't set one (seconds): just enough to avoid a click. */
const DEFAULT_ATTACK = 0.005;
const DEFAULT_FREQ = 440;
/** Exponential ramps can't reach 0; this is "silent". */
const SILENT = 0.0001;
const NOISE_SECONDS = 2;

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

/** Two seconds of white noise from a fixed seed (same samples every time), cached per context. */
function noiseBuffer(ac: BaseAudioContext): AudioBuffer {
  let buf = noiseBuffers.get(ac);
  if (buf) return buf;
  const length = Math.max(1, Math.floor(ac.sampleRate * NOISE_SECONDS));
  buf = ac.createBuffer(1, length, ac.sampleRate);
  const data = buf.getChannelData(0);
  let seed = 0x2f6b1d3a;
  for (let i = 0; i < length; i++) {
    // xorshift32
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    data[i] = ((seed >>> 0) / 0xffffffff) * 2 - 1;
  }
  noiseBuffers.set(ac, buf);
  return buf;
}

const OSC_TYPE: Record<Exclude<Tone['wave'], 'noise'>, OscillatorType> = {
  sine: 'sine', square: 'square', saw: 'sawtooth', triangle: 'triangle',
};

const positiveFreq = (f: number) => Math.max(1, Math.min(f, 22000));

/** Schedule one tone into `out`. Returns when it stops (context seconds). */
function playTone(ac: BaseAudioContext, tone: Tone, out: AudioNode, t0: number): number {
  const start = t0 + Math.max(0, tone.delay ?? 0);
  const duration = Math.max(0.01, tone.duration);
  const end = start + duration;
  const attack = Math.min(Math.max(0, tone.attack ?? DEFAULT_ATTACK), duration * 0.9);
  const peak = Math.max(SILENT, Math.min(1, tone.gain ?? DEFAULT_GAIN));

  let src: AudioScheduledSourceNode;
  if (tone.wave === 'noise') {
    const n = ac.createBufferSource();
    n.buffer = noiseBuffer(ac);
    n.loop = true;
    src = n;
  } else {
    const osc = ac.createOscillator();
    osc.type = OSC_TYPE[tone.wave] ?? 'sine';
    const f = tone.freq ?? DEFAULT_FREQ;
    const [f0, f1] = Array.isArray(f) ? f : [f, f];
    osc.frequency.setValueAtTime(positiveFreq(f0), start);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(positiveFreq(f1), end);
    src = osc;
  }

  // Envelope: silent -> linear attack to `gain` -> exponential decay to ~0 at the end.
  const env = ac.createGain();
  env.gain.setValueAtTime(0, start);
  env.gain.linearRampToValueAtTime(peak, start + attack);
  env.gain.exponentialRampToValueAtTime(SILENT, end);

  let node: AudioNode = src;
  if (tone.filter) {
    const filter = ac.createBiquadFilter();
    filter.type = tone.filter.type;
    filter.frequency.setValueAtTime(positiveFreq(tone.filter.freq), start);
    node.connect(filter);
    node = filter;
  }
  node.connect(env);
  env.connect(out);
  src.start(start);
  src.stop(end + 0.02);
  return end + 0.02;
}

/**
 * Play a Sound: every tone starts together (plus its own `delay`), each an oscillator or
 * white noise with an optional exponential frequency sweep [start, end], an attack ramp
 * up to its gain, then an exponential decay to silence over its `duration`, through an
 * optional BiquadFilter. `gain` scales the whole sound, `pan` (-1..1) places it left/right,
 * `at` schedules it (AudioContext seconds; default now).
 */
export function playSound(ac: AudioContext, sound: Sound, opts: { gain?: number; pan?: number; at?: number } = {}): void {
  if (!sound?.length) return;
  const t0 = Math.max(ac.currentTime, opts.at ?? ac.currentTime);
  const master = ac.createGain();
  master.gain.value = Math.max(0, opts.gain ?? 1);
  let tail: AudioNode = master;
  if (typeof ac.createStereoPanner === 'function') {
    const panner = ac.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, opts.pan ?? 0));
    master.connect(panner);
    tail = panner;
  }
  tail.connect(ac.destination);
  let last = t0;
  for (const tone of sound) last = Math.max(last, playTone(ac, tone, master, t0));
  // Free the shared nodes once the last tone has finished.
  setTimeout(() => {
    master.disconnect();
    if (tail !== master) tail.disconnect();
  }, (last - ac.currentTime + 0.1) * 1000);
}
