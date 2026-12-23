// Druids palette and sounds: birch bark, rune stone, moonlight on water and every red there is in October.
import type { Fx, Sound } from '@slopwar/api';
import type { Tones } from '@slopwar/api/kit';

export const C = {
  ink: '#231512',
  bark: '#4b3a33',
  moon: '#d9f6ff',
  rune: '#7ff0dc',
  amber: '#ffb43a',
  crimson: '#c8322b',
  gold: '#f2b134',
  eye: '#ffd75e',
  nose: '#3a2320',
} as const;

export const T = {
  team: ['team-light', 'team-dark'],
  birch: ['#fbf4e6', '#b9a894'],
  oak: ['#a8714a', '#4d2c20'],
  root: ['#8a6148', '#3d251d'],
  crimson: ['#ee5a3c', '#8f1d22'],
  gold: ['#ffd257', '#c9731c'],
  rust: ['#f08a3a', '#9a3d18'],
  plum: ['#a54560', '#4b1830'],
  moss: ['#a9a94e', '#55562a'],
  stone: ['#b9bcc6', '#5c6070'],
  slate: ['#858a9b', '#3a3e50'],
  earth: ['#7c5642', '#3a241d'],
  water: ['#c9f7ff', '#3f8fc2'],
  linen: ['#fff3d6', '#c9ad83'],
  bone: ['#f7ead0', '#b39a77'],
  hare: ['#d9b48c', '#8a5f42'],
  marten: ['#8f5a3c', '#46261b'],
  stag: ['#bd7a4c', '#6b3a26'],
  jay: ['#6fb2ea', '#2a4c94'],
  fawn: ['#e2a56b', '#9a5a34'],
  moose: ['#7e5a4a', '#3a2621'],
  lynx: ['#eef0f6', '#9aa0b6'],
  silver: ['#ffffff', '#a9b4cc'],
  cream: ['#fff6e2', '#dcc3a0'],
} as const satisfies Record<string, Tones>;

/** Effects: leaves for every occasion, moonlight for the solemn ones. */
export const FX = {
  leaves: { matter: 'leaves', color: '#e5532f' },
  gold: { matter: 'leaves', color: '#f2b134' },
  splinters: { matter: 'splinters', color: '#cfa57a' },
  stone: { matter: 'dust', color: '#a9a6a6' },
  moon: { matter: 'stars', color: '#d9f6ff', glow: '#8fd8ff' },
  rain: { matter: 'stars', color: '#b9ffe9', glow: '#5fe0c0' },
  thorn: { matter: 'goo', color: '#b8c64a', glow: '#8fa52a' },
  gust: { matter: 'feathers', color: '#9ccdf5', glow: '#7fc0ff' },
} as const satisfies Record<string, Fx>;

export const S = {
  bow: [
    { wave: 'triangle', freq: [520, 180], duration: 0.09, gain: 0.3 },
    { wave: 'noise', duration: 0.12, delay: 0.02, gain: 0.2, filter: { type: 'highpass', freq: 3400 } },
  ],
  rustle: [
    { wave: 'noise', duration: 0.18, attack: 0.04, gain: 0.26, filter: { type: 'highpass', freq: 2600 } },
    { wave: 'noise', duration: 0.2, delay: 0.14, attack: 0.05, gain: 0.2, filter: { type: 'highpass', freq: 3300 } },
  ],
  creak: [
    { wave: 'saw', freq: [150, 95], duration: 0.4, attack: 0.05, gain: 0.2, filter: { type: 'bandpass', freq: 520 } },
    { wave: 'saw', freq: [210, 130], duration: 0.3, delay: 0.22, attack: 0.04, gain: 0.16, filter: { type: 'bandpass', freq: 700 } },
  ],
  thud: [
    { wave: 'sine', freq: [120, 42], duration: 0.3, gain: 0.55 },
    { wave: 'noise', duration: 0.14, gain: 0.3, filter: { type: 'lowpass', freq: 700 } },
  ],
  grind: [
    { wave: 'noise', duration: 0.45, attack: 0.06, gain: 0.36, filter: { type: 'bandpass', freq: 420 } },
    { wave: 'sine', freq: [80, 48], duration: 0.45, gain: 0.4 },
  ],
  fling: [
    { wave: 'saw', freq: [130, 260], duration: 0.16, gain: 0.18, filter: { type: 'lowpass', freq: 900 } },
    { wave: 'noise', duration: 0.24, delay: 0.1, attack: 0.05, gain: 0.3, filter: { type: 'bandpass', freq: 900 } },
  ],
  gust: [{ wave: 'noise', duration: 0.5, attack: 0.16, gain: 0.32, filter: { type: 'bandpass', freq: 1100 } }],
  chirr: [
    { wave: 'square', freq: [1500, 1900], duration: 0.06, gain: 0.08 },
    { wave: 'square', freq: [1700, 1300], duration: 0.08, delay: 0.08, gain: 0.08 },
    { wave: 'square', freq: [1500, 1900], duration: 0.06, delay: 0.18, gain: 0.08 },
  ],
  bell: [
    { wave: 'sine', freq: 392, duration: 1.1, gain: 0.26 },
    { wave: 'sine', freq: 587, duration: 0.9, delay: 0.08, gain: 0.18 },
    { wave: 'sine', freq: 988, duration: 0.6, delay: 0.16, gain: 0.1 },
  ],
  horn: [
    { wave: 'saw', freq: [146, 174], duration: 0.7, attack: 0.12, gain: 0.2, filter: { type: 'lowpass', freq: 700 } },
    { wave: 'triangle', freq: [220, 261], duration: 0.7, attack: 0.14, gain: 0.22 },
  ],
  bellow: [{ wave: 'saw', freq: [240, 120], duration: 0.55, attack: 0.07, gain: 0.28, filter: { type: 'bandpass', freq: 600 } }],
  purr: [
    { wave: 'saw', freq: [96, 84], duration: 0.4, attack: 0.05, gain: 0.18, filter: { type: 'lowpass', freq: 420 } },
    { wave: 'triangle', freq: [480, 330], duration: 0.22, delay: 0.06, gain: 0.16 },
  ],
  sigh: [{ wave: 'triangle', freq: [420, 170], duration: 0.5, attack: 0.06, gain: 0.24, filter: { type: 'lowpass', freq: 1200 } }],
  fall: [
    { wave: 'saw', freq: [170, 60], duration: 0.55, gain: 0.24, filter: { type: 'bandpass', freq: 480 } },
    { wave: 'noise', duration: 0.5, delay: 0.3, gain: 0.42, filter: { type: 'lowpass', freq: 900 } },
    { wave: 'sine', freq: [90, 36], duration: 0.4, delay: 0.34, gain: 0.5 },
  ],
  drip: [{ wave: 'sine', freq: [900, 1500], duration: 0.08, gain: 0.2 }, { wave: 'sine', freq: [700, 1200], duration: 0.09, delay: 0.16, gain: 0.16 }],
} satisfies Record<string, Sound>;
