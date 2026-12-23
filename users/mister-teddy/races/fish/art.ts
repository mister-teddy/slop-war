// Fish palette and sounds: creatures of a cosmic ocean, nebula skin and starlight.
import type { Fx, Sound } from '@slopwar/api';
import type { Tones } from '@slopwar/api/kit';

export const C = {
  ink: '#150a33',
  star: '#fff6d8',
  cyan: '#7ff4ff',
  pink: '#ff8be6',
  gold: '#ffd46b',
  violet: '#a884ff',
  mint: '#8dffd0',
  void: '#0a0620',
  white: '#ffffff',
} as const;

export const T = {
  team: ['team-light', 'team-dark'],
  nebula: ['#a98bff', '#2a1468'],
  deep: ['#5f6ff0', '#150c48'],
  rose: ['#ffb0ea', '#8a2aa8'],
  ice: ['#e6fcff', '#58a8ea'],
  teal: ['#9dffe9', '#1c5fa6'],
  sun: ['#fff6c0', '#ff8f3c'],
  ember: ['#ffd792', '#e2467c'],
  rock: ['#c2b2d6', '#4b3b6c'],
  moon: ['#fffdf0', '#a99ad6'],
  dark: ['#43328c', '#0c0628'],
} as const satisfies Record<string, Tones>;

/** Effects: starlight, nebula dust, solar fire and dark matter. */
export const FX = {
  star: { matter: 'stars', color: '#fff6d8', glow: '#7ff4ff' },
  nebula: { matter: 'stars', color: '#f0d8ff', glow: '#a884ff' },
  solar: { matter: 'embers', color: '#ffd46b', glow: '#ff7a2a' },
  dark: { matter: 'mist', color: '#3c2486', glow: '#7a4ae0' },
  ion: { matter: 'lightning', color: '#e6fbff', glow: '#4fd4ff' },
  comet: { matter: 'snow', color: '#bff6ff', glow: '#7ff4ff' },
  mend: { matter: 'stars', color: '#d8ffe8', glow: '#5fe0a8' },
} as const satisfies Record<string, Fx>;

export const S = {
  pinch: [
    { wave: 'triangle', freq: [1500, 900], duration: 0.05, gain: 0.25 },
    { wave: 'sine', freq: [1800, 2400], duration: 0.08, delay: 0.04, gain: 0.16 },
  ],
  rock: [
    { wave: 'triangle', freq: [220, 90], duration: 0.18, gain: 0.45 },
    { wave: 'noise', duration: 0.12, gain: 0.35, filter: { type: 'lowpass', freq: 1400 } },
  ],
  comet: [
    { wave: 'sine', freq: [1600, 420], duration: 0.3, attack: 0.01, gain: 0.3 },
    { wave: 'noise', duration: 0.26, attack: 0.02, gain: 0.25, filter: { type: 'bandpass', freq: 2600 } },
  ],
  twinkle: [
    { wave: 'sine', freq: 1568, duration: 0.18, gain: 0.2 },
    { wave: 'sine', freq: 2093, duration: 0.2, delay: 0.09, gain: 0.18 },
    { wave: 'sine', freq: 2637, duration: 0.3, delay: 0.18, gain: 0.15 },
  ],
  swoop: [
    { wave: 'sine', freq: [320, 980], duration: 0.35, attack: 0.06, gain: 0.28 },
    { wave: 'noise', duration: 0.35, attack: 0.1, gain: 0.16, filter: { type: 'bandpass', freq: 1700 } },
  ],
  dart: [
    { wave: 'triangle', freq: [2200, 1100], duration: 0.09, gain: 0.24 },
    { wave: 'noise', duration: 0.07, gain: 0.18, filter: { type: 'highpass', freq: 3500 } },
  ],
  flares: [
    { wave: 'noise', duration: 0.3, attack: 0.02, gain: 0.4, filter: { type: 'bandpass', freq: 1200 } },
    { wave: 'saw', freq: [260, 90], duration: 0.25, gain: 0.2, filter: { type: 'lowpass', freq: 900 } },
  ],
  nova: [
    { wave: 'sine', freq: [140, 36], duration: 0.6, gain: 0.7 },
    { wave: 'noise', duration: 0.7, attack: 0.01, gain: 0.5, filter: { type: 'lowpass', freq: 1500 } },
    { wave: 'sine', freq: [900, 2400], duration: 0.3, gain: 0.16 },
  ],
  zap: [
    { wave: 'square', freq: [1400, 300], duration: 0.12, gain: 0.2 },
    { wave: 'noise', duration: 0.16, gain: 0.3, filter: { type: 'highpass', freq: 2400 } },
  ],
  hum: [
    { wave: 'saw', freq: [110, 165], duration: 0.6, attack: 0.15, gain: 0.22, filter: { type: 'lowpass', freq: 700 } },
    { wave: 'sine', freq: [220, 330], duration: 0.6, attack: 0.15, gain: 0.18 },
  ],
  pulsar: [
    { wave: 'sine', freq: 660, duration: 0.07, gain: 0.28 },
    { wave: 'sine', freq: 660, duration: 0.07, delay: 0.16, gain: 0.24 },
    { wave: 'sine', freq: 660, duration: 0.07, delay: 0.32, gain: 0.2 },
  ],
  chime: [
    { wave: 'sine', freq: 784, duration: 0.7, gain: 0.3 },
    { wave: 'sine', freq: 1175, duration: 0.6, delay: 0.08, gain: 0.2 },
  ],
  choir: [
    { wave: 'triangle', freq: [440, 466], duration: 0.6, attack: 0.12, gain: 0.2 },
    { wave: 'triangle', freq: [659, 698], duration: 0.6, attack: 0.16, gain: 0.16 },
    { wave: 'sine', freq: 1318, duration: 0.5, attack: 0.2, gain: 0.08 },
  ],
  eclipse: [
    { wave: 'sine', freq: [220, 880], duration: 0.3, attack: 0.05, gain: 0.32 },
    { wave: 'saw', freq: [880, 1760], duration: 0.22, delay: 0.12, gain: 0.12, filter: { type: 'bandpass', freq: 2200 } },
  ],
  whale: [
    { wave: 'sine', freq: [180, 320], duration: 0.7, attack: 0.12, gain: 0.4 },
    { wave: 'sine', freq: [320, 140], duration: 0.9, delay: 0.6, attack: 0.1, gain: 0.36 },
  ],
  deep: [
    { wave: 'sine', freq: [62, 48], duration: 1.1, attack: 0.2, gain: 0.55 },
    { wave: 'saw', freq: [124, 96], duration: 1, attack: 0.25, gain: 0.16, filter: { type: 'lowpass', freq: 420 } },
  ],
  moonshot: [
    { wave: 'sine', freq: [130, 44], duration: 0.4, gain: 0.65 },
    { wave: 'sine', freq: [1200, 500], duration: 0.3, gain: 0.18 },
  ],
  vortex: [
    { wave: 'noise', duration: 1, attack: 0.3, gain: 0.35, filter: { type: 'bandpass', freq: 600 } },
    { wave: 'sine', freq: [300, 90], duration: 1, attack: 0.1, gain: 0.25 },
  ],
  fade: [
    { wave: 'sine', freq: [1200, 180], duration: 0.5, gain: 0.28 },
    { wave: 'noise', duration: 0.5, gain: 0.3, filter: { type: 'lowpass', freq: 1300 } },
    { wave: 'sine', freq: 2093, duration: 0.3, delay: 0.3, gain: 0.1 },
  ],
} satisfies Record<string, Sound>;
