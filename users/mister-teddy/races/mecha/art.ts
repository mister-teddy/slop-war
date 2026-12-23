// Mecha palette and sounds: enamel paint, dark joints, clear plastic tubes and a small warm light in the cockpit.
import type { Fx, Sound } from '@slopwar/api';
import type { Tones } from '@slopwar/api/kit';

export const C = {
  ink: '#15181f',
  dark: '#1b212b',
  cyan: '#7ff0ff',
  ice: '#e6fdff',
  hazard: '#ffc93c',
  lamp: '#fff3c4',
  signal: '#ff5a3c',
  green: '#7df0a0',
  pink: '#ff9db3',
  tooth: '#fffdf2',
} as const;

export const T = {
  team: ['team-light', 'team-dark'],
  joint: ['#6d7686', '#262b36'],
  steel: ['#c3ccd8', '#5c6675'],
  white: ['#fbfaf4', '#a7aebb'],
  cheddar: ['#ffd76a', '#c07a18'],
  walnut: ['#b98a62', '#5a3522'],
  pine: ['#ffb06a', '#b04f1e'],
  slate: ['#9fb2c8', '#46566e'],
  night: ['#5b5a78', '#1d1b30'],
  sage: ['#a9d3bd', '#4b7f70'],
  mint: ['#dff5ea', '#86b3a8'],
  sky: ['#e4eef6', '#8ba3ba'],
  rubber: ['#565d6b', '#1a1e26'],
  brass: ['#ffe08a', '#b07a22'],
  wood: ['#e8c08a', '#94602f'],
  water: ['#a9f0f5', '#3a9ab4'],
  // the pilots
  mouse: ['#d9d3cf', '#8f8681'],
  hamster: ['#f7c98c', '#c07c3a'],
  squirrel: ['#e08a55', '#93431f'],
  beaver: ['#a87650', '#5b361f'],
  rat: ['#8b8794', '#45414f'],
  dormouse: ['#f0c08f', '#b2783f'],
  capybara: ['#c39a6e', '#7a5433'],
  guinea: ['#fdf6ea', '#c2ad95'],
  gerbil: ['#ecd2a4', '#a98650'],
  glider: ['#b7b9d6', '#62648a'],
  cream: ['#fff6e4', '#d8bf9c'],
} as const satisfies Record<string, Tones>;

/** Effects: machine sparks, jet fire, coolant and lab light. */
export const FX = {
  spark: { matter: 'sparks', color: '#ffe08a', glow: '#ffb03a' },
  scrap: { matter: 'splinters', color: '#b9c3d0' },
  jet: { matter: 'embers', color: '#ffcf6a', glow: '#ff7a2a' },
  volt: { matter: 'lightning', color: '#e6fdff', glow: '#5ad8ff' },
  water: { matter: 'goo', color: '#8fe6f0', glow: '#e6fdff' },
  steam: { matter: 'mist', color: '#ffffff', glow: '#bff2f5' },
  shavings: { matter: 'splinters', color: '#e8c08a' },
  mend: { matter: 'stars', color: '#c9ffd9', glow: '#7df0a0' },
  smoke: { matter: 'dust', color: '#6b6780' },
} as const satisfies Record<string, Fx>;

export const S = {
  servo: [
    { wave: 'square', freq: [180, 420], duration: 0.22, attack: 0.02, gain: 0.1, filter: { type: 'lowpass', freq: 1400 } },
    { wave: 'saw', freq: [90, 60], duration: 0.3, gain: 0.2, filter: { type: 'lowpass', freq: 500 } },
    { wave: 'triangle', freq: [1700, 2300], duration: 0.07, delay: 0.26, gain: 0.16 },
    { wave: 'triangle', freq: [2100, 1600], duration: 0.08, delay: 0.35, gain: 0.14 },
  ],
  punch: [
    { wave: 'sine', freq: [140, 38], duration: 0.28, gain: 0.55 },
    { wave: 'triangle', freq: [520, 480], duration: 0.3, gain: 0.16 },
    { wave: 'noise', duration: 0.08, gain: 0.32, filter: { type: 'highpass', freq: 1500 } },
  ],
  crunch: [
    { wave: 'noise', duration: 0.12, gain: 0.45, filter: { type: 'bandpass', freq: 900 } },
    { wave: 'square', freq: [160, 70], duration: 0.16, gain: 0.18, filter: { type: 'lowpass', freq: 700 } },
    { wave: 'noise', duration: 0.08, delay: 0.1, gain: 0.3, filter: { type: 'bandpass', freq: 1600 } },
  ],
  saw: [
    { wave: 'saw', freq: [340, 420], duration: 0.3, attack: 0.03, gain: 0.18, filter: { type: 'bandpass', freq: 1500 } },
    { wave: 'noise', duration: 0.28, attack: 0.02, gain: 0.26, filter: { type: 'bandpass', freq: 2600 } },
  ],
  rattle: [0, 0.07].flatMap((delay) => [
    { wave: 'noise', duration: 0.05, delay, gain: 0.34, filter: { type: 'bandpass', freq: 1500 } },
    { wave: 'square', freq: [260, 120], duration: 0.05, delay, gain: 0.12 },
  ] as const),
  rail: [
    { wave: 'saw', freq: [2200, 140], duration: 0.24, gain: 0.22, filter: { type: 'lowpass', freq: 3000 } },
    { wave: 'sine', freq: [180, 50], duration: 0.34, gain: 0.45 },
    { wave: 'noise', duration: 0.1, gain: 0.35, filter: { type: 'highpass', freq: 1200 } },
  ],
  blade: [
    { wave: 'saw', freq: [900, 2600], duration: 0.12, gain: 0.12, filter: { type: 'bandpass', freq: 2200 } },
    { wave: 'noise', duration: 0.12, gain: 0.3, filter: { type: 'highpass', freq: 3000 } },
  ],
  cannon: [
    { wave: 'sine', freq: [110, 32], duration: 0.45, gain: 0.6 },
    { wave: 'noise', duration: 0.3, gain: 0.42, filter: { type: 'lowpass', freq: 1000 } },
  ],
  jet: [
    { wave: 'noise', duration: 0.6, attack: 0.08, gain: 0.34, filter: { type: 'bandpass', freq: 1100 } },
    { wave: 'saw', freq: [120, 320], duration: 0.6, attack: 0.08, gain: 0.12, filter: { type: 'lowpass', freq: 900 } },
  ],
  splash: [
    { wave: 'noise', duration: 0.3, attack: 0.02, gain: 0.32, filter: { type: 'bandpass', freq: 1300 } },
    { wave: 'sine', freq: [320, 620], duration: 0.18, delay: 0.05, gain: 0.18 },
  ],
  charge: [
    { wave: 'sine', freq: [300, 1200], duration: 0.4, attack: 0.05, gain: 0.2 },
    { wave: 'triangle', freq: [600, 1800], duration: 0.4, attack: 0.05, gain: 0.12 },
  ],
  squeak: [{ wave: 'triangle', freq: [1800, 2500], duration: 0.08, gain: 0.2 }, { wave: 'triangle', freq: [2300, 1700], duration: 0.09, delay: 0.1, gain: 0.18 }],
  clunk: [
    { wave: 'triangle', freq: [300, 260], duration: 0.2, gain: 0.26 },
    { wave: 'noise', duration: 0.07, gain: 0.32, filter: { type: 'lowpass', freq: 1500 } },
  ],
  wreck: [
    { wave: 'noise', duration: 0.7, gain: 0.46, filter: { type: 'lowpass', freq: 900 } },
    { wave: 'sine', freq: [100, 30], duration: 0.6, gain: 0.5 },
    { wave: 'square', freq: [900, 120], duration: 0.5, gain: 0.1, filter: { type: 'lowpass', freq: 1200 } },
    { wave: 'triangle', freq: [2400, 1200], duration: 0.2, delay: 0.3, gain: 0.14 },
  ],
} satisfies Record<string, Sound>;
