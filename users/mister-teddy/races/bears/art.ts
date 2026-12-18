// Bears palette, sounds and screen-space tracks, plus the 2D pieces of buildings (lit from the top left).
// Tracks turn and scale a part about its own bounding-box centre, so each moving piece is its own part.
import { radialGradient, type Paint, type PaintColor, type Shape, type Sound, type Track } from '@slopwar/api';

export const C = {
  nose: '#1a1110',
  ink: '#24170f',
  muzzle: '#f0d3a8',
  muzzleDark: '#c9a174',
  pink: '#e89a9a',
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
  spirit: '#8ff5e0',
  bolt: '#bfe8ff',
  moss: '#6a9a3a',
  leaf: '#4f9a3a',
  dirt: '#8a5a32',
  white: '#ffffff',
} as const;

/** Fur: a light and a dark tone. */
export type Fur = readonly [PaintColor, PaintColor];
export const FUR = {
  brown: ['#c88a56', '#76462a'],
  black: ['#6e6058', '#2a2320'],
  sun: ['#a8703f', '#4e2f1a'],
  grizzly: ['#e2ab6c', '#8a5830'],
  kodiak: ['#b4733f', '#5c361b'],
  elder: ['#c2ae94', '#5e5044'],
  steel: ['#d6dde6', '#58606b'],
  team: ['team-light', 'team-dark'],
  wood: ['#dcae74', '#7a4e2a'],
  copper: ['#f0a070', '#8a4a22'],
  brass: ['#f6d878', '#a67c1e'],
  iron: ['#79818c', '#2c3138'],
  canvas: ['#fbf3dc', '#b9a97f'],
  night: ['#525a7a', '#1c1f30'],
} as const satisfies Record<string, Fur>;

const r2 = (v: number): number => Math.round(v * 1000) / 1000;
const pt = (x: number, y: number): [number, number] => [r2(x), r2(y)];
const w = (v: number): number => Math.max(0.01, r2(v));

/** Top-left lit round fill for fur, metal or anything round. */
export const shade = (x: number, y: number, r: number, [hi, lo]: Fur): Paint =>
  radialGradient(r2(x - r * 0.35), r2(y - r * 0.4), w(r * 1.4), [hi, lo]);

// --- machines & effects -------------------------------------------------------------

/** A cog with up to 6 teeth, for `spin`. */
export function gear(x: number, y: number, r: number, teeth: number, part: string, fill: Paint = shade(x, y, r, FUR.brass)): Shape[] {
  const n = Math.min(teeth, 6) * 4;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = i % 4 < 2 ? r : r * 0.78;
    pts.push(pt(x + Math.cos(a) * rr, y + Math.sin(a) * rr));
  }
  return [
    { part, shape: 'poly', points: pts, fill, stroke: C.ink, width: w(r * 0.07) },
    { part, shape: 'circle', x: r2(x), y: r2(y), r: w(r * 0.3), fill: C.iron, stroke: C.ink, width: w(r * 0.05) },
  ];
}

/** A soft glow that fades to nothing. */
const glow = (x: number, y: number, r: number, color: Color6, part: string): Shape =>
  ({ part, shape: 'circle', x: r2(x), y: r2(y), r: w(r), fill: radialGradient(r2(x), r2(y), w(r), [`${color}cc`, `${color}00`]) });
type Color6 = `#${string}`;

/** A jagged lightning bolt from (x0, y0) to (x1, y1). */
export function bolt(x0: number, y0: number, x1: number, y1: number, part: string, color: Color6 = C.bolt): Shape[] {
  const pts: [number, number][] = [];
  const n = 5;
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const j = i === 0 || i === n ? 0 : i % 2 ? 0.08 : -0.08;
    pts.push(pt(x0 + (x1 - x0) * f + j, y0 + (y1 - y0) * f - j));
  }
  return [
    glow(x1, y1, 0.24, color, part),
    { part, shape: 'poly', points: [...pts, ...pts.slice(1, -1).reverse().map(([x, y]) => pt(x + 0.03, y + 0.035))], fill: color, stroke: C.white, width: 0.02 },
  ];
}

/** Steam puffs `${prefix}0..n` at a stack's mouth, for `steam`. */
export const puffs = (x: number, y: number, n: number, prefix = 'steam', r = 0.12): Shape[] =>
  Array.from({ length: n }, (_, i): Shape => ({ part: `${prefix}${i}`, shape: 'circle', x: r2(x), y: r2(y), r: w(r * (1 - i * 0.12)), fill: '#f6f2ead8' }));

// --- animation tracks ---------------------------------------------------------------

const clamp = (v: number): number => Math.max(-0.5, Math.min(0.5, v));

export const bob = (part: string, period = 1, dy = 0.03): Track => ({
  part, period, keys: [{ t: 0, dy: 0 }, { t: 0.5, dy: clamp(dy) }, { t: 1, dy: 0 }],
});
export const drift = (part: string, period = 1, dx = 0.03): Track => ({
  part, period, keys: [{ t: 0, dx: 0 }, { t: 0.5, dx: clamp(dx) }, { t: 1, dx: 0 }],
});
export const sway = (part: string, period = 2, deg = 6): Track => ({
  part, period, keys: [{ t: 0, rotate: -deg }, { t: 0.5, rotate: deg }, { t: 1, rotate: -deg }],
});
/** Full turns, clockwise: a wheel rolling right. */
export const spin = (part: string, period = 0.4): Track => ({
  part, period: Math.max(0.1, period), keys: [{ t: 0, rotate: 0 }, { t: 1, rotate: 360 }],
});
/** A propeller blur flickering. */
export const whirl = (part: string, period = 0.12): Track => ({
  part, period: Math.max(0.1, period), keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.75 }, { t: 1, scale: 1 }],
});
export const pulse = (part: string, period = 1, lo = 0.4): Track => ({
  part, period, keys: [{ t: 0, alpha: lo }, { t: 0.5, alpha: 1 }, { t: 1, alpha: lo }],
});
export const throb = (part: string, period = 1, big = 1.2): Track => ({
  part, period, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: big }, { t: 1, scale: 1 }],
});
export const recoil = (part: string, period = 0.5, kick = 0.12): Track => ({
  part, period, keys: [{ t: 0, dx: 0 }, { t: 0.12, dx: clamp(-kick) }, { t: 1, dx: 0 }],
});
/** Hidden for the whole clip (a muzzle flash outside the attack clip). */
export const hide = (part: string): Track => ({ part, period: 1, keys: [{ t: 0, alpha: 0 }, { t: 1, alpha: 0 }] });
/** A flash at the start of every period. */
export const flash = (part: string, period: number): Track => ({
  part, period, keys: [{ t: 0, alpha: 1, scale: 1.1 }, { t: 0.2, alpha: 0, scale: 0.8 }, { t: 1, alpha: 0 }],
});
/** Flickers on and off quickly (flames). */
export const flicker = (part: string, period = 0.2): Track => ({
  part, period, keys: [{ t: 0, alpha: 1, scale: 1 }, { t: 0.5, alpha: 0.75, scale: 0.9 }, { t: 1, alpha: 1, scale: 1 }],
});
/** Puffs rising and drifting back from a stack. */
export const steam = (n: number, period = 1.6, to: readonly [number, number] = [-0.25, -0.5], prefix = 'steam'): Track[] =>
  Array.from({ length: n }, (_, i): Track => ({
    part: `${prefix}${i}`, period: r2(period * (1 + i * 0.21)),
    keys: [{ t: 0, dx: 0, dy: 0, scale: 0.4, alpha: 0.9 }, { t: 1, dx: clamp(to[0]), dy: clamp(to[1]), scale: 1.8, alpha: 0 }],
  }));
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
  thunder: [
    { wave: 'noise', duration: 0.9, attack: 0.02, gain: 0.8, filter: { type: 'lowpass', freq: 500 } },
    { wave: 'saw', freq: [2000, 100], duration: 0.2, gain: 0.25 },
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
  snore: [
    { wave: 'saw', freq: [70, 90], duration: 0.8, attack: 0.3, gain: 0.3, filter: { type: 'lowpass', freq: 300 } },
    { wave: 'noise', duration: 0.6, delay: 0.9, attack: 0.2, gain: 0.2, filter: { type: 'lowpass', freq: 600 } },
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
