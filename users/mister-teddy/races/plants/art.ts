// Plants palette and sounds: a sunny garden with a mind of its own.
import type { Fx, Sound } from '@slopwar/api';
import type { Tones } from '@slopwar/api/kit';

export const C = {
  ink: '#1f3a1c',
  lime: '#d6f77a',
  sun: '#ffe04a',
  honey: '#ffb21f',
  blush: '#ff8fa3',
  lilac: '#f0dcff',
  sky: '#8fdcff',
  frost: '#e2f8ff',
  soil: '#5a3820',
  mouth: '#6b1f2e',
  black: '#1b2417',
  white: '#ffffff',
} as const;

export const T = {
  team: ['team-light', 'team-dark'],
  petal: ['team', 'team-light'],
  leaf: ['#b6f060', '#3f9a2c'],
  moss: ['#86c94a', '#2f6b26'],
  stem: ['#c4ee7a', '#5aa234'],
  pea: ['#efffa0', '#7cc832'],
  pumpkin: ['#ffbe52', '#e2701a'],
  root: ['#fffaf0', '#dcc7b8'],
  turnip: ['#d98be0', '#8a3f9c'],
  hair: ['#ffffff', '#d9d2cc'],
  radish: ['#ff9ec4', '#d92f6e'],
  cream: ['#fffdf0', '#f0d9b0'],
  wood: ['#c99560', '#74472a'],
  bark: ['#b98a5e', '#5f3d28'],
  honey: ['#fff0a0', '#ff9d1f'],
  ember: ['#ffd45a', '#f0482a'],
  fire: ['#ff9a2a', '#e0301a'],
  sky: ['#dff6ff', '#58b6ea'],
  clay: ['#ffb07c', '#c75a32'],
  stone: ['#e6e6d8', '#94988a'],
} as const satisfies Record<string, Tones>;

/** Effects: leaves, petals, sunshine, juice and cool mint. */
export const FX = {
  leaf: { matter: 'leaves', color: '#7fd63f' },
  petal: { matter: 'petals', color: '#ff9ac2', glow: '#ffd0e4' },
  sun: { matter: 'stars', color: '#fff0a0', glow: '#ffc23a' },
  juice: { matter: 'goo', color: '#f2452f', glow: '#ff9a80' },
  water: { matter: 'goo', color: '#8fdcff' },
  pollen: { matter: 'dust', color: '#ffe27a', glow: '#ffe04a' },
  mint: { matter: 'snow', color: '#c8fff0', glow: '#8fdcff' },
  hot: { matter: 'embers', color: '#ff9a3c', glow: '#ff5a1e' },
  lavender: { matter: 'petals', color: '#b99aff', glow: '#d8c8ff' },
  pumpkin: { matter: 'goo', color: '#ff9a2e', glow: '#ffd08a' },
  husk: { matter: 'splinters', color: '#8fb04a' },
  meadow: { matter: 'petals', color: '#569a44', glow: '#ffe6f2' },
} as const satisfies Record<string, Fx>;

export const S = {
  splash: [
    { wave: 'noise', duration: 0.18, attack: 0.02, gain: 0.3, filter: { type: 'bandpass', freq: 2200 } },
    { wave: 'sine', freq: [500, 900], duration: 0.09, delay: 0.05, gain: 0.25 },
    { wave: 'sine', freq: [700, 1200], duration: 0.08, delay: 0.13, gain: 0.2 },
  ],
  boing: [
    { wave: 'triangle', freq: [220, 520], duration: 0.14, gain: 0.35 },
    { wave: 'triangle', freq: [520, 330], duration: 0.16, delay: 0.12, gain: 0.3 },
  ],
  plop: [
    { wave: 'sine', freq: [520, 160], duration: 0.14, gain: 0.45 },
    { wave: 'noise', duration: 0.2, delay: 0.1, gain: 0.25, filter: { type: 'lowpass', freq: 1100 } },
  ],
  flick: [
    { wave: 'triangle', freq: [1300, 700], duration: 0.06, gain: 0.26 },
    { wave: 'noise', duration: 0.05, gain: 0.2, filter: { type: 'highpass', freq: 3600 } },
  ],
  grumble: [
    { wave: 'saw', freq: [170, 130], duration: 0.14, gain: 0.24, filter: { type: 'lowpass', freq: 900 } },
    { wave: 'saw', freq: [190, 120], duration: 0.2, delay: 0.17, gain: 0.24, filter: { type: 'lowpass', freq: 900 } },
  ],
  pop: [
    { wave: 'sine', freq: [240, 760], duration: 0.1, gain: 0.5 },
    { wave: 'noise', duration: 0.35, delay: 0.08, gain: 0.55, filter: { type: 'lowpass', freq: 1700 } },
    { wave: 'sine', freq: [190, 44], duration: 0.35, delay: 0.08, gain: 0.5 },
  ],
  rustle: [
    { wave: 'noise', duration: 0.16, attack: 0.03, gain: 0.32, filter: { type: 'bandpass', freq: 2800 } },
    { wave: 'noise', duration: 0.22, delay: 0.14, attack: 0.03, gain: 0.3, filter: { type: 'bandpass', freq: 2100 } },
  ],
  bell: [
    { wave: 'sine', freq: 1047, duration: 0.5, gain: 0.26 },
    { wave: 'sine', freq: 1568, duration: 0.45, delay: 0.09, gain: 0.2 },
    { wave: 'sine', freq: 2637, duration: 0.3, delay: 0.09, gain: 0.08 },
  ],
  buzz: [
    { wave: 'saw', freq: [240, 380], duration: 0.18, attack: 0.02, gain: 0.17, filter: { type: 'bandpass', freq: 1200 } },
    { wave: 'triangle', freq: [1400, 800], duration: 0.06, delay: 0.14, gain: 0.2 },
  ],
  flare: [
    { wave: 'noise', duration: 0.32, attack: 0.03, gain: 0.4, filter: { type: 'bandpass', freq: 900 } },
    { wave: 'saw', freq: [130, 80], duration: 0.3, gain: 0.18, filter: { type: 'lowpass', freq: 700 } },
  ],
  lull: [
    { wave: 'triangle', freq: 659, duration: 0.35, attack: 0.04, gain: 0.2 },
    { wave: 'triangle', freq: 523, duration: 0.35, delay: 0.18, attack: 0.04, gain: 0.2 },
    { wave: 'triangle', freq: 392, duration: 0.55, delay: 0.36, attack: 0.04, gain: 0.2 },
  ],
  yawn: [{ wave: 'triangle', freq: [520, 210], duration: 0.7, attack: 0.18, gain: 0.32, filter: { type: 'lowpass', freq: 1400 } }],
  bark: [
    { wave: 'saw', freq: [360, 170], duration: 0.09, gain: 0.34, filter: { type: 'lowpass', freq: 1500 } },
    { wave: 'noise', duration: 0.07, gain: 0.25, filter: { type: 'bandpass', freq: 1100 } },
    { wave: 'saw', freq: [400, 180], duration: 0.1, delay: 0.16, gain: 0.3, filter: { type: 'lowpass', freq: 1500 } },
  ],
  lash: [
    { wave: 'noise', duration: 0.2, attack: 0.08, gain: 0.36, filter: { type: 'bandpass', freq: 1700 } },
    { wave: 'noise', duration: 0.04, delay: 0.18, gain: 0.42, filter: { type: 'highpass', freq: 3000 } },
  ],
  creak: [
    { wave: 'saw', freq: [95, 150], duration: 0.4, attack: 0.06, gain: 0.24, filter: { type: 'bandpass', freq: 700 } },
    { wave: 'saw', freq: [140, 85], duration: 0.5, delay: 0.32, gain: 0.24, filter: { type: 'bandpass', freq: 600 } },
  ],
  crack: [
    { wave: 'noise', duration: 0.12, gain: 0.5, filter: { type: 'bandpass', freq: 1500 } },
    { wave: 'triangle', freq: [900, 300], duration: 0.2, delay: 0.04, gain: 0.25 },
    { wave: 'noise', duration: 0.4, delay: 0.1, gain: 0.35, filter: { type: 'lowpass', freq: 900 } },
  ],
  sling: [
    { wave: 'triangle', freq: [140, 460], duration: 0.16, gain: 0.4 },
    { wave: 'noise', duration: 0.24, delay: 0.08, attack: 0.05, gain: 0.28, filter: { type: 'bandpass', freq: 1300 } },
  ],
  toot: [{ wave: 'square', freq: [392, 440], duration: 0.12, attack: 0.01, gain: 0.18, filter: { type: 'lowpass', freq: 1700 } }],
  frost: [
    { wave: 'noise', duration: 0.4, attack: 0.08, gain: 0.26, filter: { type: 'highpass', freq: 3400 } },
    { wave: 'sine', freq: [1900, 2500], duration: 0.3, delay: 0.05, gain: 0.1 },
  ],
} satisfies Record<string, Sound>;
