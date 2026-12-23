// Bugs palette and sounds: primitive aliens in ribbed chitin, bone and slime.
import type { Fx, Sound } from '@slopwar/api';
import type { Tones } from '@slopwar/api/kit';

export const C = {
  ink: '#1f0e12',
  bone: '#f3e6c4',
  slime: '#c8ff4a',
  acid: '#7fdc2a',
  amber: '#ffb52e',
  flesh: '#ff8f86',
  gut: '#5a1226',
  maw: '#2a0713',
  white: '#ffffff',
} as const;

export const T = {
  team: ['team-light', 'team-dark'],
  chitin: ['#c98a5e', '#4a1f22'],
  rust: ['#e8804c', '#7a2320'],
  flesh: ['#ffb3a2', '#b23a56'],
  gut: ['#a83a58', '#3d0b20'],
  bone: ['#fff8e2', '#b3935f'],
  slime: ['#efff9c', '#5fae1e'],
  amber: ['#ffe08a', '#d0641a'],
  mud: ['#a5794c', '#47301d'],
} as const satisfies Record<string, Tones>;

/** Effects: bone, bile, tar and burning spores. */
export const FX = {
  bone: { matter: 'bones', color: '#f3e6c4' },
  bile: { matter: 'goo', color: '#b8f03c', glow: '#8fdc2a' },
  tar: { matter: 'goo', color: '#54331f', glow: '#ff9a3c' },
  spore: { matter: 'embers', color: '#ffc04a', glow: '#ff5a1e' },
  shriek: { matter: 'mist', color: '#ff9f96' },
  web: { matter: 'wax', color: '#f4ecd8' },
  blood: { matter: 'goo', color: '#c8385e' },
  flesh: { matter: 'goo', color: '#6a2438', glow: '#d0566a' },
} as const satisfies Record<string, Fx>;

export const S = {
  nip: [{ wave: 'square', freq: [700, 260], duration: 0.06, gain: 0.2, filter: { type: 'lowpass', freq: 1800 } }],
  slash: [
    { wave: 'noise', duration: 0.12, attack: 0.02, gain: 0.35, filter: { type: 'bandpass', freq: 2600 } },
    { wave: 'triangle', freq: [900, 380], duration: 0.09, delay: 0.03, gain: 0.22 },
  ],
  hiss: [{ wave: 'noise', duration: 0.4, attack: 0.08, gain: 0.3, filter: { type: 'highpass', freq: 3200 } }],
  gurgle: [
    { wave: 'sine', freq: [140, 260], duration: 0.12, gain: 0.35 },
    { wave: 'sine', freq: [180, 320], duration: 0.12, delay: 0.12, gain: 0.32 },
    { wave: 'sine', freq: [120, 380], duration: 0.16, delay: 0.24, gain: 0.3 },
  ],
  burst: [
    { wave: 'sine', freq: [260, 50], duration: 0.3, gain: 0.55 },
    { wave: 'noise', duration: 0.45, gain: 0.55, filter: { type: 'lowpass', freq: 1500 } },
    { wave: 'noise', duration: 0.5, delay: 0.15, gain: 0.2, filter: { type: 'highpass', freq: 3000 } },
  ],
  spit: [
    { wave: 'noise', duration: 0.1, gain: 0.35, filter: { type: 'bandpass', freq: 1500 } },
    { wave: 'sine', freq: [620, 180], duration: 0.14, delay: 0.02, gain: 0.3 },
  ],
  tar: [
    { wave: 'sine', freq: [170, 55], duration: 0.34, gain: 0.5 },
    { wave: 'noise', duration: 0.3, delay: 0.1, gain: 0.32, filter: { type: 'lowpass', freq: 800 } },
  ],
  dig: [
    { wave: 'noise', duration: 0.5, attack: 0.05, gain: 0.45, filter: { type: 'lowpass', freq: 600 } },
    { wave: 'triangle', freq: [110, 60], duration: 0.4, gain: 0.35 },
  ],
  crunch: [
    { wave: 'noise', duration: 0.09, gain: 0.5, filter: { type: 'bandpass', freq: 1100 } },
    { wave: 'noise', duration: 0.12, delay: 0.09, gain: 0.45, filter: { type: 'bandpass', freq: 700 } },
    { wave: 'sine', freq: [240, 60], duration: 0.35, delay: 0.12, gain: 0.4 },
  ],
  shriek: [
    { wave: 'saw', freq: [900, 1900], duration: 0.22, attack: 0.03, gain: 0.16, filter: { type: 'bandpass', freq: 1900 } },
    { wave: 'saw', freq: [960, 1750], duration: 0.26, attack: 0.03, gain: 0.14, filter: { type: 'bandpass', freq: 2400 } },
  ],
  drone: [
    { wave: 'saw', freq: [98, 92], duration: 0.8, attack: 0.15, gain: 0.26, filter: { type: 'lowpass', freq: 520 } },
    { wave: 'saw', freq: [103, 99], duration: 0.8, attack: 0.15, gain: 0.24, filter: { type: 'lowpass', freq: 520 } },
  ],
  sting: [
    { wave: 'noise', duration: 0.07, gain: 0.32, filter: { type: 'highpass', freq: 2800 } },
    { wave: 'triangle', freq: [1500, 420], duration: 0.1, gain: 0.28 },
  ],
  wings: [
    { wave: 'saw', freq: [190, 230], duration: 0.4, attack: 0.08, gain: 0.16, filter: { type: 'bandpass', freq: 1000 } },
    { wave: 'saw', freq: [205, 245], duration: 0.4, attack: 0.08, gain: 0.14, filter: { type: 'bandpass', freq: 1300 } },
  ],
  blink: [
    { wave: 'sine', freq: [320, 760], duration: 0.18, gain: 0.3 },
    { wave: 'sine', freq: [760, 540], duration: 0.3, delay: 0.16, gain: 0.2 },
  ],
  hatch: [
    { wave: 'noise', duration: 0.06, gain: 0.4, filter: { type: 'bandpass', freq: 2200 } },
    { wave: 'noise', duration: 0.08, delay: 0.1, gain: 0.4, filter: { type: 'bandpass', freq: 1700 } },
    { wave: 'sine', freq: [300, 700], duration: 0.14, delay: 0.18, gain: 0.28 },
  ],
  spores: [
    { wave: 'noise', duration: 0.7, attack: 0.25, gain: 0.28, filter: { type: 'bandpass', freq: 1200 } },
    { wave: 'sine', freq: [420, 210], duration: 0.7, attack: 0.1, gain: 0.16 },
  ],
  slam: [
    { wave: 'sine', freq: [120, 40], duration: 0.35, gain: 0.7 },
    { wave: 'noise', duration: 0.2, gain: 0.45, filter: { type: 'lowpass', freq: 900 } },
  ],
  roar: [
    { wave: 'saw', freq: [150, 70], duration: 0.8, attack: 0.06, gain: 0.4, filter: { type: 'lowpass', freq: 780 } },
    { wave: 'noise', duration: 0.7, attack: 0.08, gain: 0.3, filter: { type: 'bandpass', freq: 520 } },
  ],
  squish: [
    { wave: 'noise', duration: 0.2, gain: 0.4, filter: { type: 'lowpass', freq: 900 } },
    { wave: 'sine', freq: [300, 80], duration: 0.22, gain: 0.35 },
  ],
} satisfies Record<string, Sound>;
