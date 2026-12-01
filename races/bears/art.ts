// Shared drawing and sound helpers. Everything is seen from above, facing +x; the
// collision circle has radius 1. Bears get round ears, a light snout and a dark nose.
import type { Paint, Shape, Sound, Track } from '@slopwars/api';

export const C = {
  brown: '#7a4a2a',
  darkBrown: '#4a2c18',
  grizzly: '#8b5a2b',
  kodiak: '#6b4226',
  black: '#2b2523',
  sun: '#3d2b1f',
  muzzle: '#d8b48a',
  nose: '#1a1110',
  pink: '#d98c8c',
  steel: '#8a9099',
  darkSteel: '#4d535c',
  brass: '#c9a03c',
  wood: '#9b6b3d',
  darkWood: '#6a4424',
  honey: '#f2b632',
  canvas: '#e8dcc0',
  fire: '#ff7a1a',
  glass: '#9fd3e6',
} as const;

/** A bear's head seen from above, snout towards +x. All shapes are named `part`. */
export function bearHead(x: number, y: number, s: number, fur: Paint, part = 'head', hat?: Paint): Shape[] {
  const shapes: Shape[] = [
    { part, shape: 'circle', x: x - 0.12 * s, y: y - 0.3 * s, r: 0.13 * s, fill: fur },
    { part, shape: 'circle', x: x - 0.12 * s, y: y + 0.3 * s, r: 0.13 * s, fill: fur },
    { part, shape: 'circle', x: x - 0.12 * s, y: y - 0.3 * s, r: 0.06 * s, fill: C.pink },
    { part, shape: 'circle', x: x - 0.12 * s, y: y + 0.3 * s, r: 0.06 * s, fill: C.pink },
    { part, shape: 'circle', x, y, r: 0.32 * s, fill: fur, stroke: C.nose, width: 0.03 },
    { part, shape: 'ellipse', x: x + 0.3 * s, y, rx: 0.17 * s, ry: 0.13 * s, fill: C.muzzle },
    { part, shape: 'circle', x: x + 0.44 * s, y, r: 0.055 * s, fill: C.nose },
    { part, shape: 'circle', x: x + 0.13 * s, y: y - 0.13 * s, r: 0.04 * s, fill: C.nose },
    { part, shape: 'circle', x: x + 0.13 * s, y: y + 0.13 * s, r: 0.04 * s, fill: C.nose },
  ];
  if (hat) {
    shapes.push(
      { part, shape: 'ellipse', x: x - 0.06 * s, y, rx: 0.22 * s, ry: 0.24 * s, fill: hat, stroke: C.nose, width: 0.02 },
      { part, shape: 'line', from: [x - 0.26 * s, y], to: [x + 0.14 * s, y], stroke: C.nose, width: 0.03 },
    );
  }
  return shapes;
}

/** Two front paws, named so walk cycles can swing them. */
export function paws(x: number, spread: number, r: number, fur: Paint): Shape[] {
  return [
    { part: 'paw-l', shape: 'circle', x, y: -spread, r, fill: fur, stroke: C.nose, width: 0.02 },
    { part: 'paw-r', shape: 'circle', x, y: spread, r, fill: fur, stroke: C.nose, width: 0.02 },
  ];
}

// --- animation tracks -----------------------------------------------------------
export const bob = (part: string, period = 1.6, amount = 0.03): Track => ({
  part, period, keys: [{ t: 0, dy: 0 }, { t: 0.5, dy: amount }, { t: 1, dy: 0 }],
});
export const breathe = (part: string, period = 2): Track => ({
  part, period, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.04 }, { t: 1, scale: 1 }],
});
export const walk = (period = 0.5, stride = 0.15): Track[] => [
  { part: 'paw-l', period, keys: [{ t: 0, dx: stride }, { t: 0.5, dx: -stride }, { t: 1, dx: stride }] },
  { part: 'paw-r', period, keys: [{ t: 0, dx: -stride }, { t: 0.5, dx: stride }, { t: 1, dx: -stride }] },
];
export const recoil = (part: string, period = 0.4, kick = 0.12): Track => ({
  part, period, keys: [{ t: 0, dx: 0 }, { t: 0.15, dx: -kick }, { t: 1, dx: 0 }],
});
export const spin = (part: string, period = 0.3): Track => ({
  part, period, keys: [{ t: 0, rotate: 0 }, { t: 0.5, rotate: 180 }, { t: 1, rotate: 0 }],
});
export const sway = (part: string, period = 2, deg = 6): Track => ({
  part, period, keys: [{ t: 0, rotate: -deg }, { t: 0.5, rotate: deg }, { t: 1, rotate: -deg }],
});
export const lunge = (part: string, period = 0.6, reach = 0.15): Track => ({
  part, period, keys: [{ t: 0, dx: 0 }, { t: 0.3, dx: reach }, { t: 1, dx: 0 }],
});

// --- sounds (tiny synth recipes) -------------------------------------------------
export const S = {
  rifle: [
    { wave: 'noise', duration: 0.08, gain: 0.5, filter: { type: 'highpass', freq: 1800 } },
    { wave: 'square', freq: [900, 300], duration: 0.05, gain: 0.2 },
  ],
  torch: [{ wave: 'noise', duration: 0.25, gain: 0.3, filter: { type: 'bandpass', freq: 2500 } }],
  cannon: [
    { wave: 'noise', duration: 0.35, gain: 0.7, filter: { type: 'lowpass', freq: 600 } },
    { wave: 'sine', freq: [120, 40], duration: 0.35, gain: 0.6 },
  ],
  boulder: [
    { wave: 'noise', duration: 0.6, gain: 0.8, filter: { type: 'lowpass', freq: 400 } },
    { wave: 'sine', freq: [90, 30], duration: 0.6, gain: 0.7 },
    { wave: 'noise', duration: 0.4, delay: 0.45, gain: 0.5, filter: { type: 'lowpass', freq: 900 } },
  ],
  flame: [
    { wave: 'noise', duration: 0.5, attack: 0.05, gain: 0.5, filter: { type: 'bandpass', freq: 700 } },
    { wave: 'saw', freq: [80, 60], duration: 0.5, gain: 0.15 },
  ],
  sap: [
    { wave: 'sine', freq: [300, 900], duration: 0.12, gain: 0.4 },
    { wave: 'noise', duration: 0.1, delay: 0.1, gain: 0.3, filter: { type: 'lowpass', freq: 1200 } },
  ],
  rockets: [
    { wave: 'noise', duration: 0.4, attack: 0.05, gain: 0.4, filter: { type: 'bandpass', freq: 1500 } },
    { wave: 'saw', freq: [400, 1200], duration: 0.3, gain: 0.15 },
  ],
  guns: [
    { wave: 'square', freq: [600, 200], duration: 0.04, gain: 0.25 },
    { wave: 'square', freq: [600, 200], duration: 0.04, delay: 0.08, gain: 0.25 },
    { wave: 'square', freq: [600, 200], duration: 0.04, delay: 0.16, gain: 0.25 },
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
  dig: [
    { wave: 'noise', duration: 0.15, gain: 0.4, filter: { type: 'lowpass', freq: 800 } },
    { wave: 'noise', duration: 0.15, delay: 0.25, gain: 0.4, filter: { type: 'lowpass', freq: 800 } },
    { wave: 'noise', duration: 0.15, delay: 0.5, gain: 0.4, filter: { type: 'lowpass', freq: 800 } },
  ],
  clank: [
    { wave: 'triangle', freq: [520, 480], duration: 0.2, gain: 0.3 },
    { wave: 'triangle', freq: [780, 700], duration: 0.15, delay: 0.1, gain: 0.25 },
  ],
} satisfies Record<string, Sound>;
