// Polar palette and sounds: carved ice, knitted wool, whalebone and brass lanterns.
import type { Fx, Sound } from '@slopwar/api';
import type { Tones } from '@slopwar/api/kit';

export const C = {
  ink: '#15263f',
  snow: '#ffffff',
  sky: '#bfe9ff',
  lamp: '#ffd36a',
  beak: '#ff9f3c',
  nose: '#1b2233',
  teal: '#58f0c8',
  violet: '#a98bff',
  rose: '#ff9db8',
} as const;

export const T = {
  team: ['team-light', 'team-dark'],
  navy: ['#54709c', '#1a2b4a'],
  cream: ['#ffffff', '#cfdcea'],
  snow: ['#ffffff', '#bcd3e8'],
  ice: ['#f0fcff', '#79bfe8'],
  deep: ['#a9dcf8', '#3f7db8'],
  beak: ['#ffc65c', '#e27a26'],
  bone: ['#fff8e6', '#cbb591'],
  brass: ['#ffe29a', '#b07a1e'],
  iron: ['#c3cfdd', '#55637a'],
  wood: ['#c1926a', '#6b452e'],
  seal: ['#b7c4d2', '#5f7088'],
  ermine: ['#fffaf0', '#d9c8ae'],
  walrus: ['#d09a80', '#7d4c40'],
  deer: ['#c39a74', '#6f4d38'],
  husky: ['#93a2b8', '#3f4c63'],
  aurora: ['#8dffd8', '#7a6cf0'],
} as const satisfies Record<string, Tones>;

/** Effects: snow, ice splinters, wool and lamplight. */
export const FX = {
  snow: { matter: 'snow', color: '#eaf7ff', glow: '#9fdcff' },
  ice: { matter: 'snow', color: '#bfeaff', glow: '#5fb8f0' },
  iron: { matter: 'sparks', color: '#ffe9b8', glow: '#ffb45a' },
  shot: { matter: 'dust', color: '#dfe8f2', glow: '#ffd36a' },
  lamp: { matter: 'embers', color: '#ffd36a', glow: '#ffb03a' },
  aurora: { matter: 'stars', color: '#a8ffe4', glow: '#7a8cff' },
  storm: { matter: 'lightning', color: '#d6f4ff', glow: '#7fb8ff' },
  bone: { matter: 'splinters', color: '#efe2c6' },
  frost: { matter: 'mist', color: '#dff4ff', glow: '#a8dcff' },
} as const satisfies Record<string, Fx>;

export const S = {
  honk: [
    { wave: 'saw', freq: [330, 250], duration: 0.14, gain: 0.26, filter: { type: 'bandpass', freq: 900 } },
    { wave: 'saw', freq: [360, 240], duration: 0.18, delay: 0.17, gain: 0.26, filter: { type: 'bandpass', freq: 900 } },
  ],
  thunk: [
    { wave: 'noise', duration: 0.08, gain: 0.34, filter: { type: 'lowpass', freq: 1300 } },
    { wave: 'triangle', freq: [260, 130], duration: 0.12, gain: 0.34 },
  ],
  clang: [
    { wave: 'triangle', freq: [1250, 1180], duration: 0.22, gain: 0.2 },
    { wave: 'noise', duration: 0.06, gain: 0.3, filter: { type: 'highpass', freq: 2500 } },
  ],
  shot: [
    { wave: 'noise', duration: 0.12, gain: 0.5, filter: { type: 'lowpass', freq: 2600 } },
    { wave: 'triangle', freq: [180, 60], duration: 0.16, gain: 0.45 },
  ],
  bark: [
    { wave: 'saw', freq: [420, 210], duration: 0.09, gain: 0.3, filter: { type: 'lowpass', freq: 1600 } },
    { wave: 'saw', freq: [460, 220], duration: 0.1, delay: 0.15, gain: 0.28, filter: { type: 'lowpass', freq: 1600 } },
  ],
  chime: [
    { wave: 'sine', freq: 1175, duration: 0.4, gain: 0.2 },
    { wave: 'sine', freq: 1760, duration: 0.45, delay: 0.08, gain: 0.16 },
    { wave: 'sine', freq: 2349, duration: 0.35, delay: 0.16, gain: 0.1 },
  ],
  frost: [
    { wave: 'noise', duration: 0.45, attack: 0.06, gain: 0.26, filter: { type: 'highpass', freq: 3600 } },
    { wave: 'sine', freq: [2100, 1500], duration: 0.35, gain: 0.1 },
    { wave: 'triangle', freq: [900, 1500], duration: 0.2, delay: 0.1, gain: 0.1 },
  ],
  mortar: [
    { wave: 'sine', freq: [150, 42], duration: 0.4, gain: 0.6 },
    { wave: 'noise', duration: 0.28, gain: 0.45, filter: { type: 'lowpass', freq: 900 } },
  ],
  squawk: [{ wave: 'square', freq: [700, 480], duration: 0.13, gain: 0.14, filter: { type: 'bandpass', freq: 1500 } }],
  gallop: [
    { wave: 'noise', duration: 0.05, gain: 0.35, filter: { type: 'lowpass', freq: 700 } },
    { wave: 'noise', duration: 0.05, delay: 0.1, gain: 0.3, filter: { type: 'lowpass', freq: 700 } },
    { wave: 'triangle', freq: [900, 420], duration: 0.15, delay: 0.14, gain: 0.2 },
  ],
  thunder: [
    { wave: 'noise', duration: 0.1, gain: 0.5, filter: { type: 'highpass', freq: 2200 } },
    { wave: 'noise', duration: 0.6, delay: 0.05, gain: 0.45, filter: { type: 'lowpass', freq: 500 } },
  ],
  bellow: [
    { wave: 'saw', freq: [130, 82], duration: 0.55, attack: 0.05, gain: 0.34, filter: { type: 'lowpass', freq: 620 } },
    { wave: 'saw', freq: [98, 70], duration: 0.6, delay: 0.1, attack: 0.05, gain: 0.28, filter: { type: 'lowpass', freq: 420 } },
  ],
  crash: [
    { wave: 'noise', duration: 0.35, gain: 0.55, filter: { type: 'bandpass', freq: 1900 } },
    { wave: 'sine', freq: [120, 40], duration: 0.45, gain: 0.5 },
    { wave: 'triangle', freq: [1800, 600], duration: 0.25, delay: 0.05, gain: 0.12 },
  ],
  sigh: [{ wave: 'triangle', freq: [420, 170], duration: 0.5, attack: 0.06, gain: 0.28, filter: { type: 'lowpass', freq: 1200 } }],
  horn: [
    { wave: 'saw', freq: 196, duration: 0.5, attack: 0.06, gain: 0.2, filter: { type: 'lowpass', freq: 900 } },
    { wave: 'saw', freq: 294, duration: 0.6, delay: 0.2, attack: 0.06, gain: 0.2, filter: { type: 'lowpass', freq: 1100 } },
  ],
} satisfies Record<string, Sound>;
