// Nocturnals palette and sounds: velvet, candle wax, crooked stone, old lace and eyes in the dark.
import type { Fx, Sound } from '@slopwar/api';
import type { Tones } from '@slopwar/api/kit';

export const C = {
  ink: '#150c22',
  dark: '#1d1430',
  lace: '#f3ebf7',
  moon: '#ffe98a',
  flame: '#ffc24d',
  ghost: '#a5f2ff',
  sick: '#b6f05a',
  wine: '#b3264a',
  violet: '#c48bff',
} as const;

export const T = {
  team: ['team-light', 'team-dark'],
  velvet: ['#80549a', '#2c1743'],
  night: ['#5a5a86', '#1f1c3a'],
  wax: ['#fffbe6', '#dcb981'],
  stone: ['#b4bbd0', '#585d7a'],
  slate: ['#7d849f', '#363a55'],
  bone: ['#fbf6e6', '#b9ae95'],
  wood: ['#7d5647', '#33201d'],
  iron: ['#8b91ab', '#2d3045'],
  soil: ['#5d5478', '#2a2340'],
  mole: ['#77708f', '#2f2942'],
  pink: ['#ffc2c8', '#c77a8c'],
  raccoon: ['#b3b2c2', '#5b5870'],
  mask: ['#4b475e', '#1c192a'],
  quill: ['#fff4dc', '#a88f72'],
  porcupine: ['#94786a', '#443029'],
  jackal: ['#c7a684', '#6b4d38'],
  loris: ['#dcbb9a', '#8a6449'],
  bat: ['#8b72a8', '#372650'],
  possum: ['#f7f2f6', '#a69db3'],
  hyena: ['#c9ab86', '#6e533d'],
  ghost: ['#eafcff', '#7fc4e8'],
} as const satisfies Record<string, Tones>;

/** Effects: cold mist, wax, bone dust and moths. */
export const FX = {
  mist: { matter: 'mist', color: '#8f9fdc', glow: '#a9b8ff' },
  bone: { matter: 'bones', color: '#f4eedc' },
  wax: { matter: 'wax', color: '#ffeec2', glow: '#ffc24d' },
  scrap: { matter: 'sparks', color: '#ffe9c0', glow: '#ffb45a' },
  curse: { matter: 'mist', color: '#b58bff', glow: '#8a4dff' },
  frost: { matter: 'snow', color: '#dff8ff', glow: '#7fc4ff' },
  plague: { matter: 'goo', color: '#b6f05a', glow: '#8fd63a' },
  wine: { matter: 'goo', color: '#c22c52', glow: '#ff4d78' },
  grave: { matter: 'mist', color: '#5b5f94', glow: '#8d9cf0' },
} as const satisfies Record<string, Fx>;

export const S = {
  creak: [{ wave: 'saw', freq: [210, 330], duration: 0.35, attack: 0.06, gain: 0.16, filter: { type: 'bandpass', freq: 700 } }],
  scratch: [
    { wave: 'noise', duration: 0.06, gain: 0.34, filter: { type: 'bandpass', freq: 2600 } },
    { wave: 'noise', duration: 0.07, delay: 0.07, gain: 0.3, filter: { type: 'bandpass', freq: 2100 } },
  ],
  clank: [
    { wave: 'triangle', freq: [640, 560], duration: 0.16, gain: 0.26 },
    { wave: 'square', freq: [380, 350], duration: 0.08, gain: 0.1 },
    { wave: 'noise', duration: 0.05, gain: 0.26, filter: { type: 'highpass', freq: 2200 } },
  ],
  quill: [{ wave: 'noise', duration: 0.1, gain: 0.3, filter: { type: 'highpass', freq: 3200 } }],
  rattle: [
    { wave: 'triangle', freq: 1100, duration: 0.04, gain: 0.24 },
    { wave: 'triangle', freq: 880, duration: 0.04, delay: 0.06, gain: 0.24 },
    { wave: 'triangle', freq: 1250, duration: 0.04, delay: 0.12, gain: 0.24 },
    { wave: 'triangle', freq: 760, duration: 0.05, delay: 0.19, gain: 0.24 },
  ],
  whisper: [
    { wave: 'noise', duration: 0.5, attack: 0.15, gain: 0.2, filter: { type: 'bandpass', freq: 3000 } },
    { wave: 'sine', freq: [620, 440], duration: 0.5, attack: 0.1, gain: 0.1 },
  ],
  chill: [
    { wave: 'noise', duration: 0.4, attack: 0.05, gain: 0.24, filter: { type: 'highpass', freq: 3600 } },
    { wave: 'sine', freq: [1500, 700], duration: 0.45, gain: 0.14 },
  ],
  squeak: [{ wave: 'sine', freq: [2300, 3100], duration: 0.09, gain: 0.14 }, { wave: 'sine', freq: [2600, 2000], duration: 0.09, delay: 0.1, gain: 0.12 }],
  flap: [{ wave: 'noise', duration: 0.13, attack: 0.03, gain: 0.3, filter: { type: 'lowpass', freq: 600 } }],
  cackle: [
    { wave: 'saw', freq: [520, 380], duration: 0.09, gain: 0.2, filter: { type: 'bandpass', freq: 1300 } },
    { wave: 'saw', freq: [560, 390], duration: 0.09, delay: 0.12, gain: 0.2, filter: { type: 'bandpass', freq: 1300 } },
    { wave: 'saw', freq: [610, 360], duration: 0.16, delay: 0.24, gain: 0.2, filter: { type: 'bandpass', freq: 1300 } },
  ],
  chop: [
    { wave: 'noise', duration: 0.06, gain: 0.45, filter: { type: 'highpass', freq: 1400 } },
    { wave: 'sine', freq: [150, 55], duration: 0.18, gain: 0.5 },
  ],
  organ: [
    { wave: 'square', freq: 110, duration: 0.9, attack: 0.04, gain: 0.1, filter: { type: 'lowpass', freq: 900 } },
    { wave: 'square', freq: 131, duration: 0.9, delay: 0.04, attack: 0.04, gain: 0.1, filter: { type: 'lowpass', freq: 900 } },
    { wave: 'square', freq: 165, duration: 0.9, delay: 0.08, attack: 0.04, gain: 0.1, filter: { type: 'lowpass', freq: 1200 } },
  ],
  bell: [
    { wave: 'sine', freq: 220, duration: 1.2, gain: 0.32 },
    { wave: 'sine', freq: 523, duration: 0.8, gain: 0.14 },
    { wave: 'triangle', freq: 880, duration: 0.3, gain: 0.08 },
  ],
  glass: [
    { wave: 'triangle', freq: [1900, 1300], duration: 0.14, gain: 0.16 },
    { wave: 'noise', duration: 0.22, gain: 0.3, filter: { type: 'bandpass', freq: 1500 } },
  ],
  sigh: [{ wave: 'triangle', freq: [360, 140], duration: 0.6, attack: 0.08, gain: 0.26, filter: { type: 'lowpass', freq: 1000 } }],
  crumble: [
    { wave: 'noise', duration: 0.5, gain: 0.5, filter: { type: 'lowpass', freq: 900 } },
    { wave: 'sine', freq: [110, 38], duration: 0.5, gain: 0.45 },
  ],
} satisfies Record<string, Sound>;
