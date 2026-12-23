// Bears palette and sounds.
import type { Fx, PaintColor, Sound } from '@slopwar/api';
import type { Tones } from '@slopwar/api/kit';

export const C = {
  nose: '#1a1110',
  ink: '#24170f',
  steel: '#c3ccd6',
  darkSteel: '#5b636e',
  iron: '#363c45',
  brass: '#f0c64e',
  darkBrass: '#a67c1e',
  copper: '#e08a52',
  darkCopper: '#8a4a22',
  wood: '#c08a55',
  darkWood: '#6d4526',
  plank: '#dcae74',
  stone: '#b4ada2',
  darkStone: '#6f685f',
  honey: '#ffc23a',
  canvas: '#f1e6c8',
  darkCanvas: '#b9a97f',
  fire: '#ff7a1a',
  flame: '#ffe66d',
  glass: '#a8e4f5',
  bolt: '#bfe8ff',
  leaf: '#4f9a3a',
  dirt: '#8a5a32',
  white: '#ffffff',
} as const;

export const T = {
  team: ['team-light', 'team-dark'],
  wood: ['#dcae74', '#7a4e2a'],
  bark: ['#a87650', '#54331f'],
  leather: ['#b06f42', '#5d3420'],
  canvas: ['#fbf3dc', '#b9a97f'],
  steel: ['#d6dde6', '#58606b'],
  iron: ['#79818c', '#2c3138'],
  brass: ['#f6d878', '#a67c1e'],
  copper: ['#f0a070', '#8a4a22'],
  honey: ['#ffd968', '#d98a16'],
} as const satisfies Record<string, Tones>;

/** A species: its coat, and what marks its face and limbs. */
export interface Kind { fur: Tones; muzzle: Tones; ears?: Tones; limbs?: Tones; /** Round the eyes. */ mask?: PaintColor; shaggy?: boolean }
const TAN: Tones = ['#ffe9c6', '#d3a678'];
const SOOT: Tones = ['#5d5868', '#211e2a'];
export const KIND = {
  grizzly: { fur: ['#d08c5a', '#7b4428'], muzzle: TAN },
  kodiak: { fur: ['#c06e40', '#5c2c1c'], muzzle: TAN, shaggy: true },
  golden: { fur: ['#fbdc9f', '#c08a4a'], muzzle: TAN },
  black: { fur: ['#6f6779', '#27232f'], muzzle: TAN },
  polar: { fur: ['#ffffff', '#aebfd6'], muzzle: ['#ffffff', '#d3deea'] },
  panda: { fur: ['#ffffff', '#c4c2d0'], muzzle: ['#ffffff', '#dcd8e2'], ears: SOOT, limbs: SOOT, mask: '#2f2b3a' },
  sun: { fur: ['#6b4a3e', '#281815'], muzzle: ['#ffd08a', '#cf8a44'] },
  moon: { fur: ['#5c5874', '#1c1a2c'], muzzle: ['#efe6da', '#aca095'], shaggy: true },
  spectacled: { fur: ['#85604e', '#35211b'], muzzle: ['#fff0cf', '#d6b083'], mask: '#ffe6b8' },
  sloth: { fur: ['#625b62', '#211d23'], muzzle: ['#ece5d8', '#a79c8e'], shaggy: true },
  spirit: { fur: ['#fff1d8', '#b99f82'], muzzle: ['#fffaf0', '#dfcdb2'] },
} as const satisfies Record<string, Kind>;

/** Effects: steel sparks on iron, honey, hearth fire and storm magic. */
export const FX = {
  steel: { matter: 'sparks', color: '#ffe2a0', glow: '#ffae4a' },
  honey: { matter: 'wax', color: '#f2b63c', glow: '#ffd98a' },
  storm: { matter: 'lightning', color: '#dcecff', glow: '#5f9bff' },
  star: { matter: 'stars', color: '#dcdcff', glow: '#6f7bff' },
  stone: { matter: 'splinters', color: '#a39a8c' },
  fire: { matter: 'embers', color: '#ffb04a', glow: '#ff6a1e' },
  wood: { matter: 'splinters', color: '#c08a55' },
  fur: { matter: 'dust', color: '#a8805a' },
  steam: { matter: 'mist', color: '#f2f6f8' },
} as const satisfies Record<string, Fx>;

// --- sounds (tiny synth recipes) -----------------------------------------------------
export const S = {
  sling: [
    { wave: 'saw', freq: [500, 1400], duration: 0.08, gain: 0.2, filter: { type: 'bandpass', freq: 1500 } },
    { wave: 'noise', duration: 0.05, delay: 0.06, gain: 0.25, filter: { type: 'highpass', freq: 2500 } },
  ],
  chop: [
    { wave: 'noise', duration: 0.06, gain: 0.6, filter: { type: 'bandpass', freq: 1400 } },
    { wave: 'triangle', freq: [260, 120], duration: 0.18, gain: 0.35 },
  ],
  whack: [
    { wave: 'noise', duration: 0.06, gain: 0.5, filter: { type: 'bandpass', freq: 1400 } },
    { wave: 'triangle', freq: [300, 140], duration: 0.15, gain: 0.35 },
  ],
  slash: [
    { wave: 'noise', duration: 0.1, attack: 0.02, gain: 0.4, filter: { type: 'highpass', freq: 2500 } },
    { wave: 'noise', duration: 0.1, delay: 0.12, gain: 0.35, filter: { type: 'highpass', freq: 3000 } },
  ],
  bolt: [
    { wave: 'triangle', freq: [320, 260], duration: 0.12, gain: 0.35 },
    { wave: 'noise', duration: 0.12, delay: 0.04, gain: 0.25, filter: { type: 'highpass', freq: 3500 } },
  ],
  flame: [
    { wave: 'noise', duration: 0.5, attack: 0.05, gain: 0.5, filter: { type: 'bandpass', freq: 700 } },
    { wave: 'saw', freq: [80, 60], duration: 0.5, gain: 0.15 },
  ],
  snap: [
    { wave: 'square', freq: [900, 200], duration: 0.06, gain: 0.4 },
    { wave: 'noise', duration: 0.4, delay: 0.04, gain: 0.7, filter: { type: 'lowpass', freq: 900 } },
  ],
  tick: [
    { wave: 'triangle', freq: 1800, duration: 0.03, gain: 0.2 },
    { wave: 'triangle', freq: 1500, duration: 0.03, delay: 0.25, gain: 0.2 },
  ],
  cannon: [
    { wave: 'noise', duration: 0.35, gain: 0.7, filter: { type: 'lowpass', freq: 600 } },
    { wave: 'sine', freq: [120, 40], duration: 0.35, gain: 0.6 },
  ],
  mortar: [
    { wave: 'noise', duration: 0.6, gain: 0.8, filter: { type: 'lowpass', freq: 380 } },
    { wave: 'sine', freq: [80, 25], duration: 0.6, gain: 0.7 },
    { wave: 'noise', duration: 0.4, delay: 0.4, gain: 0.4, filter: { type: 'highpass', freq: 2500 } },
  ],
  harpoon: [
    { wave: 'noise', duration: 0.15, gain: 0.45, filter: { type: 'bandpass', freq: 1100 } },
    { wave: 'square', freq: [700, 300], duration: 0.3, delay: 0.05, gain: 0.15 },
  ],
  zap: [
    { wave: 'saw', freq: [1800, 200], duration: 0.18, gain: 0.25, filter: { type: 'highpass', freq: 600 } },
    { wave: 'noise', duration: 0.15, gain: 0.3, filter: { type: 'highpass', freq: 3000 } },
  ],
  punch: [
    { wave: 'sine', freq: [140, 50], duration: 0.3, gain: 0.7 },
    { wave: 'noise', duration: 0.2, gain: 0.5, filter: { type: 'lowpass', freq: 700 } },
    { wave: 'noise', duration: 0.3, delay: 0.05, gain: 0.3, filter: { type: 'highpass', freq: 3000 } },
  ],
  rockets: [
    { wave: 'noise', duration: 0.4, attack: 0.05, gain: 0.4, filter: { type: 'bandpass', freq: 1500 } },
    { wave: 'saw', freq: [400, 1200], duration: 0.3, gain: 0.15 },
  ],
  sting: [
    { wave: 'saw', freq: [900, 1500], duration: 0.08, gain: 0.15, filter: { type: 'bandpass', freq: 1600 } },
    { wave: 'saw', freq: [900, 1500], duration: 0.08, delay: 0.1, gain: 0.15, filter: { type: 'bandpass', freq: 1600 } },
  ],
  bombs: [
    { wave: 'sine', freq: [600, 120], duration: 0.3, gain: 0.3 },
    { wave: 'noise', duration: 0.3, delay: 0.25, gain: 0.5, filter: { type: 'lowpass', freq: 800 } },
  ],
  broadside: [
    { wave: 'noise', duration: 0.12, gain: 0.5, filter: { type: 'lowpass', freq: 900 } },
    { wave: 'noise', duration: 0.12, delay: 0.1, gain: 0.45, filter: { type: 'lowpass', freq: 800 } },
    { wave: 'noise', duration: 0.12, delay: 0.2, gain: 0.4, filter: { type: 'lowpass', freq: 700 } },
  ],
  heal: [
    { wave: 'sine', freq: 660, duration: 0.15, gain: 0.3 },
    { wave: 'sine', freq: 880, duration: 0.2, delay: 0.12, gain: 0.3 },
  ],
  growl: [
    { wave: 'saw', freq: [140, 70], duration: 0.7, attack: 0.05, gain: 0.4, filter: { type: 'lowpass', freq: 500 } },
    { wave: 'noise', duration: 0.6, gain: 0.2, filter: { type: 'lowpass', freq: 300 } },
  ],
  roar: [
    { wave: 'saw', freq: [110, 180], duration: 0.4, attack: 0.05, gain: 0.5, filter: { type: 'lowpass', freq: 700 } },
    { wave: 'saw', freq: [180, 60], duration: 0.7, delay: 0.35, gain: 0.5, filter: { type: 'lowpass', freq: 600 } },
    { wave: 'noise', duration: 0.9, gain: 0.25, filter: { type: 'lowpass', freq: 400 } },
  ],
  crash: [
    { wave: 'noise', duration: 0.9, gain: 0.7, filter: { type: 'lowpass', freq: 1500 } },
    { wave: 'square', freq: [300, 40], duration: 0.8, gain: 0.25 },
  ],
  whistle: [
    { wave: 'sine', freq: [1200, 1600], duration: 0.15, gain: 0.25 },
    { wave: 'sine', freq: [1600, 1200], duration: 0.15, delay: 0.17, gain: 0.25 },
  ],
  horn: [
    { wave: 'saw', freq: 196, duration: 0.6, attack: 0.05, gain: 0.3, filter: { type: 'lowpass', freq: 1200 } },
    { wave: 'saw', freq: 247, duration: 0.6, attack: 0.05, gain: 0.25, filter: { type: 'lowpass', freq: 1200 } },
  ],
  steam: [
    { wave: 'noise', duration: 0.5, attack: 0.1, gain: 0.35, filter: { type: 'highpass', freq: 3000 } },
    { wave: 'triangle', freq: 220, duration: 0.3, gain: 0.2 },
  ],
  clank: [
    { wave: 'triangle', freq: [520, 480], duration: 0.2, gain: 0.3 },
    { wave: 'triangle', freq: [780, 700], duration: 0.15, delay: 0.1, gain: 0.25 },
  ],
  chime: [
    { wave: 'sine', freq: [880, 1320], duration: 0.5, attack: 0.05, gain: 0.25 },
    { wave: 'triangle', freq: [1320, 1760], duration: 0.6, delay: 0.1, gain: 0.15 },
  ],
  drum: [
    { wave: 'sine', freq: [150, 60], duration: 0.25, gain: 0.6 },
    { wave: 'sine', freq: [150, 60], duration: 0.25, delay: 0.3, gain: 0.5 },
    { wave: 'sine', freq: [170, 60], duration: 0.3, delay: 0.6, gain: 0.6 },
  ],
  hush: [
    { wave: 'noise', duration: 0.8, attack: 0.3, gain: 0.25, filter: { type: 'bandpass', freq: 500 } },
    { wave: 'sine', freq: [300, 150], duration: 0.8, gain: 0.15 },
  ],
  aurora: [
    { wave: 'sine', freq: [440, 880], duration: 1.4, attack: 0.4, gain: 0.25 },
    { wave: 'triangle', freq: [660, 1320], duration: 1.4, attack: 0.4, gain: 0.15 },
  ],
  buzz: [
    { wave: 'saw', freq: [210, 230], duration: 0.6, attack: 0.1, gain: 0.18, filter: { type: 'bandpass', freq: 900 } },
    { wave: 'saw', freq: [225, 205], duration: 0.6, attack: 0.1, gain: 0.14, filter: { type: 'bandpass', freq: 1100 } },
  ],
  prop: [{ wave: 'saw', freq: [70, 90], duration: 0.6, attack: 0.1, gain: 0.2, filter: { type: 'lowpass', freq: 400 } }],
} satisfies Record<string, Sound>;
