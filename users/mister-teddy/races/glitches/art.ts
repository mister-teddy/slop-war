// Glitches palette and sounds: skin and stone under lacquered plates, and lime light where they come apart.
import type { Fx, Sound } from '@slopwar/api';
import type { Tones } from '@slopwar/api/kit';

export const C = {
  ink: '#1f1a2a',
  screen: '#16211d',
  lime: '#b8ff4d',
  amber: '#ffc04a',
  orange: '#ff8a3a',
  cyan: '#37e4ff',
  pink: '#ff4f9a',
  white: '#fffdf4',
} as const;

export const T = {
  team: ['team-light', 'team-dark'],
  putty: ['#fbf4e4', '#a8977f'],
  graphite: ['#77728c', '#2b2738'],
  night: ['#4c4766', '#15121f'],
  paper: ['#ffffff', '#b9bfcc'],
  brick: ['#ef8a62', '#9a3b2a'],
  beige: ['#efe3c2', '#8f8162'],
  moss: ['#cfe8a0', '#6f8f45'],
  // skins
  bone: ['#f1e8d6', '#8d7a62'],
  flesh: ['#e2a79a', '#7a3a44'],
  ox: ['#b9564a', '#40141a'],
  hide: ['#cf9a5c', '#5c3718'],
  plum: ['#8f6a9e', '#33203f'],
  slate: ['#8397a3', '#27323c'],
  olive: ['#a9ad5c', '#474a22'],
  storm: ['#8b94ab', '#262b3c'],
} as const satisfies Record<string, Tones>;

/** Effects: everything here breaks into little squares. */
export const FX = {
  pixel: { matter: 'pixels', color: '#fbf4e4', glow: '#b8ff4d' },
  lime: { matter: 'pixels', color: '#b8ff4d', glow: '#5fd83a' },
  error: { matter: 'pixels', color: '#ff4f9a', glow: '#37e4ff' },
  signal: { matter: 'lightning', color: '#d8ffe0', glow: '#5fe88a' },
  mail: { matter: 'pixels', color: '#ffffff', glow: '#8fd8ff' },
  fire: { matter: 'embers', color: '#ffd76a', glow: '#ff7a2a' },
  idle: { matter: 'mist', color: '#cfe8ff', glow: '#8fb8ff' },
} as const satisfies Record<string, Fx>;

const beep = (f: number, delay = 0, duration = 0.07, gain = 0.16) => ({ wave: 'square', freq: f, duration, delay, gain, filter: { type: 'lowpass', freq: 2600 } }) as const;
export const S = {
  click: [{ wave: 'noise', duration: 0.03, gain: 0.4, filter: { type: 'bandpass', freq: 2600 } }, { wave: 'noise', duration: 0.03, delay: 0.09, gain: 0.3, filter: { type: 'bandpass', freq: 1900 } }],
  hello: [beep(523), beep(784, 0.09), beep(1047, 0.18, 0.12)],
  off: [beep(784, 0, 0.08), beep(523, 0.1, 0.1), beep(262, 0.22, 0.24), { wave: 'noise', duration: 0.3, delay: 0.2, gain: 0.2, filter: { type: 'lowpass', freq: 900 } }],
  bark: [{ wave: 'saw', freq: [420, 160], duration: 0.11, gain: 0.3, filter: { type: 'bandpass', freq: 900 } }, { wave: 'square', freq: [300, 110], duration: 0.1, gain: 0.14 }],
  munch: [{ wave: 'noise', duration: 0.09, gain: 0.34, filter: { type: 'bandpass', freq: 1100 } }, beep(180, 0.04, 0.09, 0.2), { wave: 'noise', duration: 0.07, delay: 0.1, gain: 0.26, filter: { type: 'bandpass', freq: 1700 } }],
  paste: [beep(660, 0, 0.05), beep(660, 0.08, 0.05), { wave: 'sine', freq: [400, 1300], duration: 0.18, delay: 0.1, gain: 0.2 }],
  slurp: [{ wave: 'sine', freq: [260, 980], duration: 0.2, gain: 0.26 }, { wave: 'noise', duration: 0.16, gain: 0.16, filter: { type: 'bandpass', freq: 2100 } }],
  buffer: [0, 0.13, 0.26, 0.39].map((d) => beep(392, d, 0.05, 0.13)),
  swoosh: [{ wave: 'noise', duration: 0.24, attack: 0.06, gain: 0.3, filter: { type: 'bandpass', freq: 1600 } }, { wave: 'sine', freq: [700, 1300], duration: 0.16, gain: 0.12 }],
  pop: [{ wave: 'sine', freq: [240, 900], duration: 0.09, gain: 0.4 }, { wave: 'noise', duration: 0.05, gain: 0.25, filter: { type: 'highpass', freq: 1500 } }],
  thud: [{ wave: 'sine', freq: [120, 36], duration: 0.36, gain: 0.6 }, { wave: 'noise', duration: 0.14, gain: 0.34, filter: { type: 'lowpass', freq: 800 } }, beep(98, 0.02, 0.18, 0.16)],
  loop: [0, 0.1, 0.2, 0.3].map((d, i) => beep([330, 415, 494, 659][i]!, d, 0.09, 0.15)),
  crash: [{ wave: 'noise', duration: 0.6, gain: 0.46, filter: { type: 'lowpass', freq: 1300 } }, { wave: 'square', freq: [440, 44], duration: 0.55, gain: 0.18 }, { wave: 'sine', freq: [90, 30], duration: 0.6, gain: 0.5 }],
  ring: [beep(880, 0, 0.06), beep(1109, 0.07, 0.06), beep(880, 0.14, 0.06), beep(1109, 0.21, 0.08)],
} as const satisfies Record<string, Sound>;
