// Birds palette and sounds: a travelling sky circus of striped canvas, brass, greasepaint and spotlights.
import type { Fx, Sound } from '@slopwar/api';
import type { Tones } from '@slopwar/api/kit';

export const C = {
  ink: '#2b1828',
  cream: '#fff1d2',
  gold: '#ffcf4a',
  darkGold: '#a86f16',
  steel: '#e3eaf2',
  wood: '#b9793f',
  rope: '#e2c08a',
  plum: '#5b2a5e',
  candy: '#ff7fae',
  mint: '#8ff0c8',
  spark: '#ffe27a',
  crystal: '#c9a2ff',
  white: '#ffffff',
} as const;

export const T = {
  team: ['team-light', 'team-dark'],
  cream: ['#fff8e6', '#d6b98c'],
  gold: ['#ffe48c', '#b57a1c'],
  steel: ['#f2f6fb', '#7e8a9c'],
  wood: ['#d79a5b', '#6e4022'],
  night: ['#5a5478', '#1e1930'],
  plum: ['#8d4a8c', '#3d1a42'],
  iron: ['#6a6678', '#24202e'],
  finch: ['#ffd36e', '#c8742a'],
  sparrow: ['#d69a68', '#7d4a2c'],
  dove: ['#ffffff', '#b9bdd2'],
  slate: ['#b7c6e0', '#5d6c92'],
  owl: ['#e0bd92', '#7f5836'],
  hawk: ['#c8794a', '#5f2d1c'],
  pelican: ['#fffaf0', '#c9b7a4'],
  crow: ['#55507a', '#171326'],
  rust: ['#ff8a5c', '#b23a24'],
  beak: ['#ffc15a', '#c9701a'],
  skin: ['#ffb9a0', '#c2645a'],
  candy: ['#ffb3d1', '#e0568f'],
  roc: ['#9a63b5', '#3a1c56'],
} as const satisfies Record<string, Tones>;

/** Effects: feathers, limelight, candy and hypnotic crystal. */
export const FX = {
  feather: { matter: 'feathers', color: '#fff1d2' },
  limelight: { matter: 'stars', color: '#fff0a8', glow: '#ffb0d0' },
  confetti: { matter: 'petals', color: '#ff7fae', glow: '#ffe27a' },
  steel: { matter: 'sparks', color: '#f4f8ff', glow: '#ffcf4a' },
  firework: { matter: 'sparks', color: '#ffd0f0', glow: '#ff5fa8' },
  crystal: { matter: 'stars', color: '#ecdcff', glow: '#a46bff' },
  steam: { matter: 'mist', color: '#ffffff' },
  candy: { matter: 'stars', color: '#8ff0c8', glow: '#ff7fae' },
  wood: { matter: 'splinters', color: '#d08a4a' },
} as const satisfies Record<string, Fx>;

export const S = {
  peck: [
    { wave: 'noise', duration: 0.05, gain: 0.35, filter: { type: 'bandpass', freq: 2200 } },
    { wave: 'triangle', freq: [900, 500], duration: 0.07, gain: 0.25 },
  ],
  chirp: [
    { wave: 'sine', freq: [1800, 2600], duration: 0.08, gain: 0.25 },
    { wave: 'sine', freq: [2400, 1900], duration: 0.1, delay: 0.1, gain: 0.22 },
  ],
  squawk: [
    { wave: 'saw', freq: [900, 420], duration: 0.22, gain: 0.25, filter: { type: 'bandpass', freq: 1300 } },
    { wave: 'noise', duration: 0.14, gain: 0.18, filter: { type: 'highpass', freq: 2500 } },
  ],
  fall: [
    { wave: 'sine', freq: [1300, 220], duration: 0.55, gain: 0.25 },
    { wave: 'noise', duration: 0.2, delay: 0.5, gain: 0.3, filter: { type: 'lowpass', freq: 700 } },
  ],
  knife: [
    { wave: 'noise', duration: 0.09, attack: 0.02, gain: 0.35, filter: { type: 'highpass', freq: 3200 } },
    { wave: 'triangle', freq: [2400, 1700], duration: 0.12, delay: 0.05, gain: 0.18 },
  ],
  bell: [
    { wave: 'noise', duration: 0.05, gain: 0.5, filter: { type: 'bandpass', freq: 900 } },
    { wave: 'sine', freq: 1568, duration: 0.6, delay: 0.06, gain: 0.3 },
    { wave: 'sine', freq: 3140, duration: 0.35, delay: 0.06, gain: 0.12 },
  ],
  whip: [
    { wave: 'noise', duration: 0.12, attack: 0.08, gain: 0.25, filter: { type: 'bandpass', freq: 1800 } },
    { wave: 'square', freq: [2600, 300], duration: 0.05, delay: 0.12, gain: 0.35 },
  ],
  boom: [
    { wave: 'noise', duration: 0.5, gain: 0.7, filter: { type: 'lowpass', freq: 700 } },
    { wave: 'sine', freq: [160, 40], duration: 0.45, gain: 0.6 },
    { wave: 'sine', freq: [900, 1500], duration: 0.2, delay: 0.15, gain: 0.15 },
  ],
  hypno: [
    { wave: 'sine', freq: [330, 440], duration: 0.7, attack: 0.15, gain: 0.25 },
    { wave: 'sine', freq: [445, 325], duration: 0.7, attack: 0.15, gain: 0.22 },
  ],
  sweet: [
    { wave: 'sine', freq: 784, duration: 0.12, gain: 0.25 },
    { wave: 'sine', freq: 988, duration: 0.12, delay: 0.1, gain: 0.25 },
    { wave: 'sine', freq: 1319, duration: 0.2, delay: 0.2, gain: 0.25 },
  ],
  crystal: [
    { wave: 'triangle', freq: [1046, 1568], duration: 0.6, attack: 0.1, gain: 0.2 },
    { wave: 'sine', freq: [2093, 2637], duration: 0.7, attack: 0.2, gain: 0.12 },
  ],
  swoosh: [{ wave: 'noise', duration: 0.3, attack: 0.12, gain: 0.35, filter: { type: 'bandpass', freq: 1100 } }],
  organ: [
    { wave: 'square', freq: 523, duration: 0.2, gain: 0.12, filter: { type: 'lowpass', freq: 2400 } },
    { wave: 'square', freq: 659, duration: 0.2, delay: 0.18, gain: 0.12, filter: { type: 'lowpass', freq: 2400 } },
    { wave: 'square', freq: 784, duration: 0.2, delay: 0.36, gain: 0.12, filter: { type: 'lowpass', freq: 2400 } },
    { wave: 'noise', duration: 0.3, delay: 0.5, gain: 0.15, filter: { type: 'highpass', freq: 3000 } },
  ],
  stomp: [
    { wave: 'sine', freq: [110, 38], duration: 0.4, gain: 0.7 },
    { wave: 'noise', duration: 0.25, gain: 0.4, filter: { type: 'lowpass', freq: 500 } },
  ],
  fanfare: [
    { wave: 'saw', freq: 392, duration: 0.14, gain: 0.2, filter: { type: 'lowpass', freq: 1800 } },
    { wave: 'saw', freq: 523, duration: 0.14, delay: 0.14, gain: 0.2, filter: { type: 'lowpass', freq: 1800 } },
    { wave: 'saw', freq: 784, duration: 0.4, delay: 0.28, gain: 0.22, filter: { type: 'lowpass', freq: 2200 } },
  ],
  drumroll: [
    { wave: 'noise', duration: 0.5, attack: 0.3, gain: 0.3, filter: { type: 'bandpass', freq: 700 } },
    { wave: 'noise', duration: 0.4, delay: 0.5, gain: 0.35, filter: { type: 'highpass', freq: 3500 } },
  ],
  roar: [
    { wave: 'saw', freq: [260, 90], duration: 0.8, attack: 0.05, gain: 0.35, filter: { type: 'lowpass', freq: 900 } },
    { wave: 'saw', freq: [900, 300], duration: 0.6, gain: 0.15, filter: { type: 'bandpass', freq: 1500 } },
  ],
  crash: [
    { wave: 'noise', duration: 0.8, gain: 0.6, filter: { type: 'lowpass', freq: 1300 } },
    { wave: 'triangle', freq: [500, 60], duration: 0.7, gain: 0.3 },
  ],
} satisfies Record<string, Sound>;
