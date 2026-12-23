// Monster palette and sounds: sea-cold hide, barnacles, coral that glows from inside, and a city in pieces.
import type { Fx, Sound } from '@slopwar/api';
import type { Tones } from '@slopwar/api/kit';

export const C = {
  ink: '#0e151c',
  dark: '#141d27',
  glow: '#ff5f8a',
  hot: '#ffc2cf',
  road: '#ffd23f',
  foam: '#eafcff',
  lamp: '#fff0b0',
  signal: '#ff4438',
  moss: '#6f9a55',
} as const;

export const T = {
  team: ['team-light', 'team-dark'],
  hide: ['#6a9a9c', '#1c3a45'],
  moss: ['#9bab62', '#39491f'],
  rust: ['#d58058', '#5e2c25'],
  sand: ['#e2c793', '#86663f'],
  plum: ['#8c6f9c', '#35264a'],
  eel: ['#4a5f8c', '#161f38'],
  fur: ['#626e86', '#1d2432'],
  silver: ['#dfe5ec', '#8390a0'],
  belly: ['#f2e2c2', '#ae9470'],
  coral: ['#ff9db3', '#c42f5f'],
  bone: ['#fbf4e2', '#b7a98c'],
  concrete: ['#cdd0ce', '#747b7f'],
  asphalt: ['#656c78', '#2a2f39'],
  steel: ['#aebccb', '#465364'],
  rusty: ['#b8744f', '#5a3022'],
  glass: ['#b9ecf5', '#3d86a5'],
  rubber: ['#4a505c', '#171b22'],
  gold: ['#ffe27a', '#b9791c'],
} as const satisfies Record<string, Tones>;

/** Effects: rubble, sea water, steam and coral light. */
export const FX = {
  rubble: { matter: 'dust', color: '#c9ccc9' },
  brick: { matter: 'splinters', color: '#b9bdbb' },
  brine: { matter: 'goo', color: '#7fd6dc', glow: '#eafcff' },
  coral: { matter: 'sparks', color: '#ffc2cf', glow: '#ff5f8a' },
  volt: { matter: 'lightning', color: '#ffe3ea', glow: '#ff5f8a' },
  steam: { matter: 'mist', color: '#f4fbff', glow: '#ff9db3' },
  warm: { matter: 'embers', color: '#ff8fa6', glow: '#ff5f8a' },
  fuel: { matter: 'embers', color: '#ffb347', glow: '#ff5a2a' },
} as const satisfies Record<string, Fx>;

export const S = {
  roar: [
    { wave: 'saw', freq: [130, 48], duration: 0.9, attack: 0.05, gain: 0.4, filter: { type: 'lowpass', freq: 700 } },
    { wave: 'square', freq: [92, 40], duration: 0.9, attack: 0.05, gain: 0.2, filter: { type: 'lowpass', freq: 420 } },
    { wave: 'noise', duration: 0.7, attack: 0.08, gain: 0.25, filter: { type: 'bandpass', freq: 600 } },
  ],
  bark: [
    { wave: 'saw', freq: [260, 120], duration: 0.18, gain: 0.32, filter: { type: 'lowpass', freq: 1100 } },
    { wave: 'noise', duration: 0.1, gain: 0.2, filter: { type: 'bandpass', freq: 900 } },
  ],
  horn: [
    { wave: 'saw', freq: 87, duration: 1.1, attack: 0.08, gain: 0.3, filter: { type: 'lowpass', freq: 520 } },
    { wave: 'triangle', freq: 131, duration: 1.1, attack: 0.08, gain: 0.26 },
  ],
  spit: [
    { wave: 'noise', duration: 0.16, attack: 0.01, gain: 0.36, filter: { type: 'bandpass', freq: 1700 } },
    { wave: 'sine', freq: [520, 210], duration: 0.14, gain: 0.2 },
  ],
  thud: [
    { wave: 'sine', freq: [120, 40], duration: 0.26, gain: 0.55 },
    { wave: 'noise', duration: 0.1, gain: 0.3, filter: { type: 'lowpass', freq: 800 } },
  ],
  clang: [
    { wave: 'triangle', freq: [420, 390], duration: 0.4, gain: 0.26 },
    { wave: 'square', freq: [611, 590], duration: 0.18, gain: 0.08 },
    { wave: 'noise', duration: 0.07, gain: 0.3, filter: { type: 'highpass', freq: 1800 } },
  ],
  zap: [
    { wave: 'saw', freq: [1500, 180], duration: 0.16, gain: 0.2, filter: { type: 'bandpass', freq: 1900 } },
    { wave: 'noise', duration: 0.12, gain: 0.34, filter: { type: 'highpass', freq: 2600 } },
  ],
  hiss: [{ wave: 'noise', duration: 0.7, attack: 0.08, gain: 0.32, filter: { type: 'highpass', freq: 2400 } }],
  engine: [
    { wave: 'saw', freq: [70, 150], duration: 0.4, gain: 0.26, filter: { type: 'lowpass', freq: 700 } },
    { wave: 'square', freq: [880, 860], duration: 0.12, delay: 0.1, gain: 0.08 },
  ],
  squelch: [
    { wave: 'sine', freq: [180, 420], duration: 0.16, gain: 0.3 },
    { wave: 'noise', duration: 0.14, gain: 0.2, filter: { type: 'lowpass', freq: 1200 } },
  ],
  chirp: [{ wave: 'triangle', freq: [700, 1100], duration: 0.08, gain: 0.2 }, { wave: 'triangle', freq: [900, 600], duration: 0.1, delay: 0.09, gain: 0.18 }],
  collapse: [
    { wave: 'noise', duration: 0.8, gain: 0.5, filter: { type: 'lowpass', freq: 700 } },
    { wave: 'sine', freq: [90, 30], duration: 0.7, gain: 0.5 },
    { wave: 'triangle', freq: [360, 330], duration: 0.3, delay: 0.12, gain: 0.12 },
  ],
  groan: [{ wave: 'saw', freq: [150, 70], duration: 0.6, attack: 0.06, gain: 0.24, filter: { type: 'lowpass', freq: 600 } }],
} satisfies Record<string, Sound>;
