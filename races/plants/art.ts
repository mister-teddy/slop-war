// Expressive, handcrafted living-garden sprites and cheerful pop/chime/boom sounds for Plants.
// Mobile units waddle in terracotta pots or cruise on lily pads; rooted garden turrets bloom
// directly out of lush soil-beds with animated snouts, jaws, slings, nozzles and petals.
import type { Color, Shape, Sound, Sounds, Sprite, Track } from '@slopwars/api';

const C = {
  pot: '#c96b3b',
  potRim: '#e08652',
  potDark: '#7a3b1a',
  soil: '#4a311c',
  leaf: '#6bd138',
  leafLight: '#9cf05a',
  leafDark: '#337a1a',
  frost: '#5cd6f5',
  frostLight: '#c4f6ff',
  frostDark: '#1c789c',
  berry: '#d91e36',
  berryBright: '#ff475e',
  berryDark: '#750c19',
  maw: '#7c349c',
  mawLight: '#b35ed9',
  mawInside: '#d43578',
  nut: '#c98e4b',
  nutLight: '#e6b775',
  nutDark: '#754c1e',
  cap: '#8844b8',
  capDark: '#4a1c6e',
  capGas: '#c47cff',
  dreamPink: '#ff5eb8',
  dreamTeal: '#36f0d8',
  reedGray: '#8a8f9c',
  reedPink: '#f09cb8',
  pad: '#3b9636',
  padDark: '#1d591b',
  sun: '#ffd838',
  sunWarm: '#ff9e1c',
  maize: '#ffe047',
  maizeDark: '#d49a16',
  flame: '#ff701c',
  flameHot: '#fff066',
  dusk: '#393268',
  duskDark: '#1c183b',
  white: '#ffffff',
  black: '#141418',
} as const;

const r2 = (v: number) => Math.round(v * 100) / 100;
const track = (part: string, period: number, keys: Track['keys']): Track => ({ part, period, keys });
export const sway = (part: string, period = 2.0, deg = 8): Track =>
  track(part, period, [{ t: 0, rotate: -deg }, { t: 0.5, rotate: deg }, { t: 1, rotate: -deg }]);
export const bob = (part: string, period = 0.5, dy = 0.05): Track =>
  track(part, period, [{ t: 0, dy: 0 }, { t: 0.5, dy }, { t: 1, dy: 0 }]);
export const pulse = (part: string, period = 1.6, s = 1.08): Track =>
  track(part, period, [{ t: 0, scale: 1 }, { t: 0.5, scale: s }, { t: 1, scale: 1 }]);
export const lunge = (part: string, period = 0.35, dx = 0.22): Track =>
  track(part, period, [{ t: 0, dx: 0 }, { t: 0.25, dx }, { t: 1, dx: 0 }]);
export const recoil = (part: string, period = 0.35, dx = -0.16): Track =>
  track(part, period, [{ t: 0, dx: 0 }, { t: 0.22, dx }, { t: 1, dx: 0 }]);

/** Expressive garden-character eyes (white sclera + dark pupils + catchlight). */
const eyes = (part: string, x: number, y: number, r = 0.14): Shape[] => [
  { part, shape: 'circle', x, y, r, fill: C.white, stroke: C.black, width: 0.03 },
  { part, shape: 'circle', x, y: -y, r, fill: C.white, stroke: C.black, width: 0.03 },
  { part, shape: 'circle', x: r2(x + r * 0.28), y, r: r2(r * 0.55), fill: C.black },
  { part, shape: 'circle', x: r2(x + r * 0.28), y: -y, r: r2(r * 0.55), fill: C.black },
  { part, shape: 'circle', x: r2(x + r * 0.42), y: r2(y - r * 0.25), r: r2(r * 0.22), fill: C.white },
  { part, shape: 'circle', x: r2(x + r * 0.42), y: r2(-y - r * 0.25), r: r2(r * 0.22), fill: C.white },
];

/** Terracotta clay pot base for mobile potted units. */
const potBase = (r = 0.7): Shape[] => [
  { part: 'base', shape: 'circle', x: -0.05, y: 0, r: r2(r + 0.08), fill: C.potRim, stroke: C.potDark, width: 0.05 },
  { part: 'base', shape: 'circle', x: -0.05, y: 0, r: r2(r - 0.05), fill: C.soil },
  { part: 'base', shape: 'circle', x: -0.05, y: 0, r: r2(r + 0.02), stroke: 'team', width: 0.07 },
];

/** Lush leafy soil bed base for rooted turret buildings. */
export const turfBed = (r = 1.0): Shape[] => [
  { part: 'bed', shape: 'circle', x: 0, y: 0, r: r2(r + 0.06), fill: C.soil, stroke: 'team', width: 0.08 },
  ...[45, 135, 225, 315].map((deg): Shape => {
    const a = (deg * Math.PI) / 180;
    return {
      part: 'bed', shape: 'ellipse',
      x: r2(Math.cos(a) * r * 0.8), y: r2(Math.sin(a) * r * 0.8),
      rx: r2(r * 0.5), ry: r2(r * 0.24), rotate: deg,
      fill: C.pad, stroke: C.padDark, width: 0.04,
    };
  }),
];

// ---------------------------------------------------------------------------
// Mobile Unit Sprites
// ---------------------------------------------------------------------------

/** Sun Sprout (worker): cheerful smiling golden blossom waddling in a tiny terracotta pot. */
export const sproutlingArt: Sprite = {
  parts: [
    ...potBase(0.62),
    ...Array.from({ length: 10 }, (_, i): Shape => {
      const a = (i / 10) * Math.PI * 2;
      return {
        part: 'petals', shape: 'ellipse',
        x: r2(Math.cos(a) * 0.62), y: r2(Math.sin(a) * 0.62),
        rx: 0.34, ry: 0.16, rotate: Math.round((a * 180) / Math.PI),
        fill: i % 2 === 0 ? C.sun : C.sunWarm, stroke: '#9c5c0c', width: 0.03,
      };
    }),
    { part: 'head', shape: 'circle', x: 0.05, y: 0, r: 0.46, fill: { kind: 'radial', x: 0.12, y: 0, r: 0.46, stops: ['#a3622a', '#633510'] }, stroke: '#4a2408', width: 0.04 },
    ...eyes('head', 0.2, 0.17, 0.11),
    { part: 'head', shape: 'curve', start: [0.34, -0.14], segments: [{ cp1: [0.46, 0], to: [0.34, 0.14] }], stroke: C.black, width: 0.04 },
  ],
  anim: {
    idle: [sway('petals', 2.0, 10), sway('head', 2.0, 6)],
    move: [sway('petals', 0.45, 16), bob('base', 0.45, 0.05)],
    attack: [lunge('head', 0.35, 0.18), pulse('petals', 0.35, 1.15)],
  },
};

/** Volley Sprout (mobile T1 shooter): nimble helmeted potted pod-slinger! */
export const tumblepeaArt: Sprite = {
  parts: [
    ...potBase(0.66),
    { part: 'crest', shape: 'ellipse', x: -0.68, y: 0, rx: 0.38, ry: 0.18, fill: C.leafLight, stroke: C.leafDark, width: 0.04 },
    { part: 'snout', shape: 'rect', x: 0.35, y: -0.22, w: 0.62, h: 0.44, round: 0.35, fill: C.leaf, stroke: C.leafDark, width: 0.05 },
    { part: 'snout', shape: 'ellipse', x: 0.98, y: 0, rx: 0.18, ry: 0.32, fill: C.leafLight, stroke: C.leafDark, width: 0.05 },
    { part: 'snout', shape: 'ellipse', x: 1.0, y: 0, rx: 0.1, ry: 0.2, fill: C.black },
    { part: 'head', shape: 'circle', x: 0.02, y: 0, r: 0.56, fill: { kind: 'radial', x: 0.14, y: -0.1, r: 0.6, stops: [C.leafLight, C.leaf] }, stroke: C.leafDark, width: 0.05 },
    { part: 'head', shape: 'rect', x: -0.28, y: -0.44, w: 0.22, h: 0.88, round: 0.4, fill: 'team', stroke: C.leafDark, width: 0.03 },
    ...eyes('head', 0.26, 0.24, 0.14),
  ],
  anim: {
    idle: [sway('head', 1.8, 6), sway('crest', 1.8, 10)],
    move: [bob('base', 0.4, 0.06), sway('head', 0.4, 9)],
    attack: [recoil('snout', 0.3, -0.22), pulse('snout', 0.3, 1.18), recoil('head', 0.3, -0.1)],
  },
};

/** Blastberry: twin furious crimson explosive berries joined by a sizzling stem! */
export const blastberryArt: Sprite = {
  parts: [
    { part: 'stem', shape: 'curve', start: [-0.08, 0.42], segments: [{ cp1: [-0.62, 0.25], to: [-0.95, 0] }], stroke: C.leafDark, width: 0.12 },
    { part: 'stem', shape: 'curve', start: [-0.08, -0.42], segments: [{ cp1: [-0.62, -0.25], to: [-0.95, 0] }], stroke: C.leafDark, width: 0.12 },
    { part: 'stem', shape: 'ellipse', x: -0.95, y: -0.22, rx: 0.3, ry: 0.14, rotate: -35, fill: C.leaf, stroke: C.leafDark, width: 0.04 },
    { part: 'spark', shape: 'circle', x: -1.08, y: 0.06, r: 0.18, fill: C.flameHot, stroke: C.flame, width: 0.06 },
    { part: 'berryL', shape: 'circle', x: 0.16, y: 0.46, r: 0.5, fill: { kind: 'radial', x: 0.3, y: 0.34, r: 0.52, stops: [C.berryBright, C.berry] }, stroke: C.berryDark, width: 0.06 },
    { part: 'berryL', shape: 'circle', x: 0.35, y: 0.58, r: 0.1, fill: C.white },
    { part: 'berryL', shape: 'circle', x: 0.35, y: 0.34, r: 0.1, fill: C.white },
    { part: 'berryL', shape: 'line', from: [0.22, 0.68], to: [0.44, 0.52], stroke: C.black, width: 0.06 },
    { part: 'berryL', shape: 'line', from: [0.22, 0.24], to: [0.44, 0.4], stroke: C.black, width: 0.06 },
    { part: 'berryR', shape: 'circle', x: 0.16, y: -0.46, r: 0.5, fill: { kind: 'radial', x: 0.3, y: -0.58, r: 0.52, stops: [C.berryBright, C.berry] }, stroke: C.berryDark, width: 0.06 },
    { part: 'berryR', shape: 'circle', x: 0.35, y: -0.34, r: 0.1, fill: C.white },
    { part: 'berryR', shape: 'circle', x: 0.35, y: -0.58, r: 0.1, fill: C.white },
    { part: 'berryR', shape: 'line', from: [0.22, -0.24], to: [0.44, -0.4], stroke: C.black, width: 0.06 },
    { part: 'berryR', shape: 'line', from: [0.22, -0.68], to: [0.44, -0.52], stroke: C.black, width: 0.06 },
    { part: 'stem', shape: 'circle', x: -0.68, y: 0, r: 0.2, fill: 'team', stroke: C.berryDark, width: 0.04 },
  ],
  anim: {
    idle: [pulse('berryL', 0.65, 1.08), pulse('berryR', 0.65, 1.08), pulse('spark', 0.3, 1.4)],
    move: [sway('berryL', 0.3, 12), sway('berryR', 0.3, -12), pulse('spark', 0.2, 1.45)],
    attack: [pulse('berryL', 0.24, 1.45), pulse('berryR', 0.24, 1.45), pulse('spark', 0.24, 1.8)],
  },
};

/** Shellnut Roller: sturdy bowling chestnut tank with determined grin! */
export const shellnutArt: Sprite = {
  parts: [
    ...potBase(0.76),
    { part: 'nut', shape: 'ellipse', x: 0.02, y: 0, rx: 0.78, ry: 0.88, fill: { kind: 'radial', x: 0.2, y: -0.15, r: 0.9, stops: [C.nutLight, C.nut] }, stroke: C.nutDark, width: 0.08 },
    { part: 'nut', shape: 'rect', x: -0.55, y: -0.68, w: 0.26, h: 1.36, round: 0.4, fill: 'team', stroke: C.nutDark, width: 0.04 },
    ...eyes('nut', 0.28, 0.26, 0.17),
    { part: 'nut', shape: 'curve', start: [0.56, -0.2], segments: [{ cp1: [0.64, 0], to: [0.56, 0.2] }], stroke: C.nutDark, width: 0.06 },
  ],
  anim: {
    idle: [pulse('nut', 2.4, 1.04)],
    move: [sway('nut', 0.45, 14)],
    attack: [lunge('nut', 0.38, 0.26)],
  },
};

/** Reedpaw: cat-eared marsh reed skimming across the sky on a floating lily pad! */
export const reedpawArt: Sprite = {
  parts: [
    { part: 'pad', shape: 'circle', x: -0.05, y: 0, r: 1.02, fill: { kind: 'radial', x: 0.1, y: 0, r: 1.02, stops: [C.leaf, C.padDark] }, stroke: C.padDark, width: 0.06 },
    { part: 'pad', shape: 'poly', points: [[0.0, 0], [-1.05, 0.24], [-1.05, -0.24]], fill: C.padDark },
    { part: 'tail', shape: 'curve', start: [-0.35, 0], segments: [{ cp1: [-0.88, 0.38], to: [-1.32, 0.12] }], stroke: C.leaf, width: 0.12 },
    { part: 'tail', shape: 'ellipse', x: -1.26, y: 0.14, rx: 0.28, ry: 0.14, rotate: 20, fill: C.nutDark, stroke: C.black, width: 0.03 },
    { part: 'head', shape: 'poly', points: [[-0.08, 0.38], [-0.45, 0.78], [0.22, 0.52]], fill: C.reedGray, stroke: C.black, width: 0.04 },
    { part: 'head', shape: 'poly', points: [[-0.08, -0.38], [-0.45, -0.78], [0.22, -0.52]], fill: C.reedGray, stroke: C.black, width: 0.04 },
    { part: 'head', shape: 'poly', points: [[-0.06, 0.44], [-0.3, 0.66], [0.12, 0.5]], fill: C.reedPink },
    { part: 'head', shape: 'poly', points: [[-0.06, -0.44], [-0.3, -0.66], [0.12, -0.5]], fill: C.reedPink },
    { part: 'head', shape: 'circle', x: 0.12, y: 0, r: 0.55, fill: 'team', stroke: C.black, width: 0.05 },
    { part: 'head', shape: 'circle', x: 0.16, y: 0, r: 0.44, fill: C.reedGray },
    ...eyes('head', 0.32, 0.2, 0.13),
    { part: 'head', shape: 'circle', x: 0.52, y: 0, r: 0.07, fill: C.reedPink },
  ],
  anim: {
    idle: [sway('tail', 1.4, 14), pulse('pad', 2.0, 1.04)],
    move: [sway('tail', 0.45, 24), bob('pad', 0.5, 0.05)],
    attack: [lunge('head', 0.3, 0.2), sway('tail', 0.3, 22)],
  },
};

/** Emberpod: fiery flame-crested potted cannon spitting blazing splash embers! */
export const cinderpodArt: Sprite = {
  parts: [
    ...potBase(0.72),
    { part: 'flame', shape: 'poly', points: [[-0.38, 0.34], [-1.18, 0.44], [-0.72, 0.14], [-1.32, 0], [-0.72, -0.14], [-1.18, -0.44], [-0.38, -0.34]], fill: { kind: 'linear', from: [-0.4, 0], to: [-1.32, 0], stops: [C.flame, C.flameHot] }, stroke: C.berryDark, width: 0.04 },
    { part: 'snout', shape: 'rect', x: 0.38, y: -0.24, w: 0.66, h: 0.48, round: 0.35, fill: C.flame, stroke: C.berryDark, width: 0.05 },
    { part: 'snout', shape: 'ellipse', x: 1.04, y: 0, rx: 0.2, ry: 0.34, fill: C.flameHot, stroke: C.berryDark, width: 0.05 },
    { part: 'snout', shape: 'ellipse', x: 1.06, y: 0, rx: 0.11, ry: 0.2, fill: C.black },
    { part: 'head', shape: 'circle', x: 0.02, y: 0, r: 0.6, fill: { kind: 'radial', x: 0.16, y: -0.1, r: 0.64, stops: [C.flameHot, C.flame] }, stroke: C.berryDark, width: 0.05 },
    { part: 'head', shape: 'rect', x: -0.3, y: -0.46, w: 0.22, h: 0.92, round: 0.4, fill: 'team', stroke: C.berryDark, width: 0.03 },
    ...eyes('head', 0.28, 0.25, 0.15),
  ],
  anim: {
    idle: [pulse('flame', 0.7, 1.15), sway('head', 1.8, 6)],
    move: [bob('base', 0.42, 0.05), pulse('flame', 0.4, 1.18)],
    attack: [recoil('snout', 0.32, -0.22), pulse('flame', 0.32, 1.3), recoil('head', 0.32, -0.1)],
  },
};

/** Dreamcap: swirling neon pink-and-teal mushroom caster. */
export const dreamcapArt: Sprite = {
  parts: [
    ...potBase(0.66),
    { part: 'cap', shape: 'circle', x: 0, y: 0, r: 0.76, fill: { kind: 'radial', x: 0, y: 0, r: 0.76, stops: [C.dreamTeal, C.dreamPink] }, stroke: C.capDark, width: 0.06 },
    { part: 'swirl', shape: 'circle', x: 0, y: 0, r: 0.54, stroke: 'team', width: 0.1 },
    { part: 'swirl', shape: 'circle', x: 0, y: 0, r: 0.3, stroke: C.dreamTeal, width: 0.09 },
    { part: 'swirl', shape: 'circle', x: 0, y: 0, r: 0.12, fill: C.white },
    ...eyes('cap', 0.32, 0.24, 0.15),
  ],
  anim: {
    idle: [pulse('swirl', 1.4, 1.16), pulse('cap', 1.8, 1.06)],
    move: [sway('cap', 0.5, 12), pulse('swirl', 0.6, 1.18)],
    attack: [pulse('swirl', 0.35, 1.38), pulse('cap', 0.35, 1.15)],
  },
};

/** Glowgourd: warm glowing wooden-framed pumpkin lantern floating on a lily pad! */
export const glowgourdArt: Sprite = {
  parts: [
    { part: 'pad', shape: 'circle', x: 0, y: 0, r: 0.92, fill: C.pad, stroke: C.padDark, width: 0.06 },
    { part: 'glow', shape: 'circle', x: 0, y: 0, r: 0.78, fill: { kind: 'radial', x: 0, y: 0, r: 0.78, stops: [C.white, C.sun] }, stroke: C.sunWarm, width: 0.05 },
    { part: 'frame', shape: 'rect', x: -0.62, y: -0.62, w: 1.24, h: 1.24, round: 0.22, stroke: C.nutDark, width: 0.12 },
    { part: 'frame', shape: 'line', from: [-0.62, 0], to: [0.62, 0], stroke: C.nutDark, width: 0.08 },
    { part: 'frame', shape: 'line', from: [0, -0.62], to: [0, 0.62], stroke: C.nutDark, width: 0.08 },
    { part: 'frame', shape: 'circle', x: 0, y: 0, r: 0.24, fill: 'team', stroke: C.nutDark, width: 0.05 },
    ...eyes('glow', 0.25, 0.2, 0.11),
  ],
  anim: {
    idle: [pulse('glow', 1.4, 1.15), sway('frame', 2.6, 5)],
    move: [pulse('glow', 0.8, 1.2), bob('pad', 0.6, 0.05)],
    attack: [pulse('glow', 0.4, 1.38)],
  },
};

/** Duskcap: armored 8-nozzle dark-indigo mushroom juggernaut! */
export const duskcapArt: Sprite = {
  parts: [
    ...potBase(0.95),
    ...Array.from({ length: 8 }, (_, i): Shape => {
      const a = (i / 8) * Math.PI * 2;
      return {
        part: 'nozzles', shape: 'ellipse',
        x: r2(Math.cos(a) * 1.04), y: r2(Math.sin(a) * 1.04),
        rx: 0.28, ry: 0.18, rotate: Math.round((a * 180) / Math.PI),
        fill: C.capGas, stroke: C.duskDark, width: 0.05,
      };
    }),
    { part: 'cap', shape: 'circle', x: 0, y: 0, r: 0.88, fill: { kind: 'radial', x: 0.15, y: 0, r: 0.88, stops: [C.cap, C.dusk] }, stroke: C.duskDark, width: 0.07 },
    { part: 'cap', shape: 'circle', x: -0.38, y: 0.36, r: 0.16, fill: 'team' },
    { part: 'cap', shape: 'circle', x: -0.38, y: -0.36, r: 0.16, fill: 'team' },
    { part: 'cap', shape: 'circle', x: 0.05, y: 0.5, r: 0.14, fill: 'team-light' },
    { part: 'cap', shape: 'circle', x: 0.05, y: -0.5, r: 0.14, fill: 'team-light' },
    { part: 'cap', shape: 'circle', x: 0.34, y: 0.24, r: 0.16, fill: C.sun, stroke: C.black, width: 0.04 },
    { part: 'cap', shape: 'circle', x: 0.34, y: -0.24, r: 0.16, fill: C.sun, stroke: C.black, width: 0.04 },
    { part: 'cap', shape: 'circle', x: 0.4, y: 0.24, r: 0.07, fill: C.black },
    { part: 'cap', shape: 'circle', x: 0.4, y: -0.24, r: 0.07, fill: C.black },
  ],
  anim: {
    idle: [pulse('nozzles', 1.6, 1.07), pulse('cap', 1.8, 1.04)],
    move: [sway('cap', 0.55, 8)],
    attack: [pulse('nozzles', 0.32, 1.24), pulse('cap', 0.32, 1.1)],
  },
};

/** Maize Mortar (Flagship): colossal wheeled golden-corn siege engine! */
export const maizeMortarArt: Sprite = {
  scale: 0.95,
  parts: [
    { part: 'wheels', shape: 'rect', x: -0.95, y: 0.68, w: 0.65, h: 0.32, round: 0.35, fill: C.nutDark, stroke: C.black, width: 0.05 },
    { part: 'wheels', shape: 'rect', x: -0.95, y: -1.0, w: 0.65, h: 0.32, round: 0.35, fill: C.nutDark, stroke: C.black, width: 0.05 },
    { part: 'wheels', shape: 'rect', x: 0.25, y: 0.68, w: 0.65, h: 0.32, round: 0.35, fill: C.nutDark, stroke: C.black, width: 0.05 },
    { part: 'wheels', shape: 'rect', x: 0.25, y: -1.0, w: 0.65, h: 0.32, round: 0.35, fill: C.nutDark, stroke: C.black, width: 0.05 },
    { part: 'hull', shape: 'rect', x: -1.1, y: -0.76, w: 2.0, h: 1.52, round: 0.28, fill: C.nut, stroke: C.nutDark, width: 0.07 },
    { part: 'husks', shape: 'ellipse', x: -0.22, y: 0.64, rx: 1.02, ry: 0.34, rotate: 12, fill: C.leaf, stroke: C.leafDark, width: 0.05 },
    { part: 'husks', shape: 'ellipse', x: -0.22, y: -0.64, rx: 1.02, ry: 0.34, rotate: -12, fill: C.leaf, stroke: C.leafDark, width: 0.05 },
    { part: 'hull', shape: 'rect', x: -0.95, y: -0.58, w: 0.34, h: 1.16, round: 0.3, fill: 'team', stroke: C.nutDark, width: 0.04 },
    { part: 'cob', shape: 'ellipse', x: 0.24, y: 0, rx: 1.24, ry: 0.56, fill: { kind: 'radial', x: 0.5, y: -0.1, r: 1.24, stops: ['#fff494', C.maize] }, stroke: C.maizeDark, width: 0.07 },
    { part: 'cob', shape: 'line', from: [-0.45, -0.42], to: [-0.45, 0.42], stroke: C.maizeDark, width: 0.05 },
    { part: 'cob', shape: 'line', from: [0.05, -0.52], to: [0.05, 0.52], stroke: C.maizeDark, width: 0.05 },
    { part: 'cob', shape: 'line', from: [0.55, -0.46], to: [0.55, 0.46], stroke: C.maizeDark, width: 0.05 },
    { part: 'cob', shape: 'line', from: [-0.7, 0], to: [1.2, 0], stroke: C.maizeDark, width: 0.04 },
    ...eyes('cob', 0.72, 0.24, 0.16),
  ],
  anim: {
    idle: [pulse('cob', 2.0, 1.04), sway('husks', 2.4, 5)],
    move: [bob('hull', 0.65, 0.04), sway('wheels', 0.65, 6)],
    attack: [recoil('cob', 0.55, -0.28), pulse('husks', 0.55, 1.1)],
  },
};

// ---------------------------------------------------------------------------
// Rooted Living-Plant Turret Sprites (Buildings!)
// ---------------------------------------------------------------------------

function rootedSpitterArt(light: Color, main: Color, dark: Color, frost = false): Sprite {
  return {
    parts: [
      ...turfBed(1.0),
      ...(frost ? [
        { part: 'crest', shape: 'poly', points: [[-0.45, 0.3], [-1.2, 0.48], [-0.68, 0.14], [-1.32, 0], [-0.68, -0.14], [-1.2, -0.48], [-0.45, -0.3]], fill: C.frostLight, stroke: C.frostDark, width: 0.05 } as Shape,
      ] : [
        { part: 'crest', shape: 'ellipse', x: -0.78, y: 0, rx: 0.42, ry: 0.2, fill: light, stroke: dark, width: 0.04 } as Shape,
        { part: 'crest', shape: 'ellipse', x: -0.64, y: 0.34, rx: 0.36, ry: 0.15, rotate: 32, fill: 'team', stroke: dark, width: 0.04 } as Shape,
        { part: 'crest', shape: 'ellipse', x: -0.64, y: -0.34, rx: 0.36, ry: 0.15, rotate: -32, fill: 'team', stroke: dark, width: 0.04 } as Shape,
      ]),
      { part: 'snout', shape: 'rect', x: 0.38, y: -0.26, w: 0.72, h: 0.52, round: 0.35, fill: main, stroke: dark, width: 0.05 },
      { part: 'snout', shape: 'ellipse', x: 1.12, y: 0, rx: 0.22, ry: 0.38, fill: light, stroke: dark, width: 0.05 },
      { part: 'snout', shape: 'ellipse', x: 1.15, y: 0, rx: 0.12, ry: 0.24, fill: C.black },
      { part: 'head', shape: 'circle', x: 0.0, y: 0, r: 0.64, fill: { kind: 'radial', x: 0.15, y: -0.1, r: 0.68, stops: [light, main] }, stroke: dark, width: 0.06 },
      { part: 'head', shape: 'rect', x: -0.32, y: -0.5, w: 0.22, h: 1.0, round: 0.4, fill: 'team', stroke: dark, width: 0.04 },
      ...eyes('head', 0.28, 0.26, 0.16),
    ],
    anim: {
      idle: [sway('head', 2.0, 6), sway('crest', 2.0, 9)],
      attack: [recoil('snout', 0.3, -0.24), pulse('snout', 0.3, 1.2), recoil('head', 0.3, -0.1)],
    },
  };
}

export const podspitterArt = rootedSpitterArt(C.leafLight, C.leaf, C.leafDark, false);
export const frostpodArt = rootedSpitterArt(C.frostLight, C.frost, C.frostDark, true);

/** Rooted Snapmaw Turret: giant purple toothy flytrap bursting from lush leaves! */
export const snapmawArt: Sprite = {
  parts: [
    ...turfBed(1.08),
    { part: 'jawL', shape: 'curve', start: [-0.25, 0.08], segments: [{ cp1: [0.48, 1.12], cp2: [1.08, 0.94], to: [1.38, 0.18] }, { cp1: [0.6, 0.42], to: [-0.25, 0.08] }], closed: true, fill: C.maw, stroke: '#3d1452', width: 0.06 },
    { part: 'jawL', shape: 'poly', points: [[0.34, 0.55], [0.48, 0.88], [0.64, 0.58], [0.82, 0.88], [0.96, 0.52], [1.16, 0.7], [1.18, 0.32]], fill: C.white },
    { part: 'jawR', shape: 'curve', start: [-0.25, -0.08], segments: [{ cp1: [0.48, -1.12], cp2: [1.08, -0.94], to: [1.38, -0.18] }, { cp1: [0.6, -0.42], to: [-0.25, -0.08] }], closed: true, fill: C.maw, stroke: '#3d1452', width: 0.06 },
    { part: 'jawR', shape: 'poly', points: [[0.34, -0.55], [0.48, -0.88], [0.64, -0.58], [0.82, -0.88], [0.96, -0.52], [1.16, -0.7], [1.18, -0.32]], fill: C.white },
    { part: 'head', shape: 'ellipse', x: -0.22, y: 0, rx: 0.58, ry: 0.52, fill: { kind: 'radial', x: -0.12, y: 0, r: 0.6, stops: [C.mawLight, C.maw] }, stroke: '#3d1452', width: 0.06 },
    { part: 'head', shape: 'ellipse', x: 0.48, y: 0, rx: 0.38, ry: 0.25, fill: C.mawInside },
    { part: 'head', shape: 'poly', points: [[-0.64, 0.34], [-1.1, 0.42], [-0.78, 0], [-1.1, -0.42], [-0.64, -0.34]], fill: 'team' },
  ],
  anim: {
    idle: [sway('jawL', 1.6, 8), sway('jawR', 1.6, -8)],
    attack: [
      track('jawL', 0.4, [{ t: 0, rotate: 24 }, { t: 0.32, rotate: -28 }, { t: 1, rotate: 24 }]),
      track('jawR', 0.4, [{ t: 0, rotate: -24 }, { t: 0.32, rotate: 28 }, { t: 1, rotate: -24 }]),
      lunge('head', 0.4, 0.22),
    ],
  },
};

/** Rooted Puffcap Turret: chunky purple mushroom blasting wide piercing spore lines! */
export const puffcapArt: Sprite = {
  parts: [
    ...turfBed(1.06),
    { part: 'nozzle', shape: 'rect', x: 0.42, y: -0.28, w: 0.68, h: 0.56, round: 0.25, fill: C.cap, stroke: C.capDark, width: 0.05 },
    { part: 'nozzle', shape: 'ellipse', x: 1.12, y: 0, rx: 0.22, ry: 0.42, fill: C.capGas, stroke: C.capDark, width: 0.05 },
    { part: 'nozzle', shape: 'ellipse', x: 1.15, y: 0, rx: 0.12, ry: 0.26, fill: C.capDark },
    { part: 'cap', shape: 'circle', x: -0.04, y: 0, r: 0.78, fill: { kind: 'radial', x: 0.12, y: -0.1, r: 0.82, stops: [C.capGas, C.cap] }, stroke: C.capDark, width: 0.06 },
    { part: 'cap', shape: 'circle', x: -0.4, y: 0.36, r: 0.18, fill: 'team' },
    { part: 'cap', shape: 'circle', x: -0.4, y: -0.36, r: 0.18, fill: 'team' },
    { part: 'cap', shape: 'circle', x: -0.52, y: 0, r: 0.16, fill: 'team-light' },
    ...eyes('cap', 0.28, 0.26, 0.16),
    { part: 'cap', shape: 'line', from: [0.18, 0.44], to: [0.42, 0.18], stroke: C.capDark, width: 0.06 },
    { part: 'cap', shape: 'line', from: [0.18, -0.44], to: [0.42, -0.18], stroke: C.capDark, width: 0.06 },
  ],
  anim: {
    idle: [pulse('cap', 2.0, 1.05), pulse('nozzle', 2.0, 1.06)],
    attack: [recoil('nozzle', 0.35, -0.2), pulse('nozzle', 0.35, 1.26)],
  },
};

/** Rooted Frostmelon Catapult Turret: giant striped icy melon lobbing freezing siege artillery! */
export const frostmelonArt: Sprite = {
  parts: [
    ...turfBed(1.16),
    { part: 'sling', shape: 'curve', start: [0.1, 0], segments: [{ cp1: [-0.62, 0.18], to: [-1.18, 0] }], stroke: C.leafDark, width: 0.2 },
    { part: 'sling', shape: 'circle', x: -1.12, y: 0, r: 0.38, fill: { kind: 'radial', x: -1.04, y: -0.08, r: 0.38, stops: [C.frostLight, C.frost] }, stroke: C.frostDark, width: 0.05 },
    { part: 'body', shape: 'ellipse', x: 0.2, y: 0, rx: 0.88, ry: 0.82, fill: { kind: 'radial', x: 0.35, y: -0.15, r: 0.92, stops: [C.frostLight, C.frost] }, stroke: C.frostDark, width: 0.07 },
    { part: 'body', shape: 'line', from: [-0.55, 0.4], to: [0.85, 0.4], stroke: C.frostDark, width: 0.09 },
    { part: 'body', shape: 'line', from: [-0.55, -0.4], to: [0.85, -0.4], stroke: C.frostDark, width: 0.09 },
    { part: 'body', shape: 'rect', x: -0.32, y: -0.72, w: 0.24, h: 1.44, round: 0.4, fill: 'team', stroke: C.frostDark, width: 0.04 },
    ...eyes('body', 0.48, 0.28, 0.18),
  ],
  anim: {
    idle: [sway('sling', 2.2, 8), pulse('body', 2.4, 1.04)],
    attack: [lunge('sling', 0.48, 0.45), pulse('body', 0.48, 1.08)],
  },
};

// ---------------------------------------------------------------------------
// Sounds: bright botanical pops, icy chimes, crunch bites, puff bursts & booms.
// ---------------------------------------------------------------------------

export const podPlop = (f: number): Sound => [
  { wave: 'sine', freq: [f, f * 1.45], duration: 0.08, gain: 0.36 },
  { wave: 'triangle', freq: [f * 0.7, f * 0.35], duration: 0.06, delay: 0.04, gain: 0.22 },
];
export const iceChime = (f: number): Sound => [
  { wave: 'sine', freq: [f, f * 1.3], duration: 0.14, gain: 0.3 },
  { wave: 'triangle', freq: [f * 2, f * 1.7], duration: 0.18, delay: 0.05, gain: 0.2 },
];
export const chompSound = (f: number): Sound => [
  { wave: 'saw', freq: [f, f * 0.3], duration: 0.16, gain: 0.4, filter: { type: 'lowpass', freq: 1200 } },
  { wave: 'noise', duration: 0.1, delay: 0.04, gain: 0.32, filter: { type: 'bandpass', freq: 900 } },
];
export const fumePuff = (f: number): Sound => [
  { wave: 'noise', duration: 0.25, gain: 0.34, filter: { type: 'bandpass', freq: f } },
  { wave: 'sine', freq: [f * 0.4, f * 0.2], duration: 0.22, gain: 0.28 },
];
export const kaboom = (f: number): Sound => [
  { wave: 'sine', freq: [f, 35], duration: 0.45, gain: 0.65 },
  { wave: 'noise', duration: 0.42, gain: 0.55, filter: { type: 'lowpass', freq: 950 } },
];
export const sunny = (f: number): Sound => [
  { wave: 'sine', freq: [f, f * 1.25], duration: 0.18, gain: 0.3 },
  { wave: 'sine', freq: [f * 1.25, f * 1.5], duration: 0.2, delay: 0.12, gain: 0.28 },
];
export const wiltDeath = (f: number): Sound => [
  { wave: 'triangle', freq: [f, f * 0.28], duration: 0.36, gain: 0.32 },
  { wave: 'noise', duration: 0.22, gain: 0.2, filter: { type: 'bandpass', freq: 1100 } },
];

export const voice = (attack: Sound, death: Sound, ready: Sound, ability?: Record<string, Sound>): Sounds =>
  ability ? { attack, death, ready, ability } : { attack, death, ready };

export const buildingSounds = (f: number): Sounds => ({
  ready: sunny(f),
  death: [{ wave: 'noise', duration: 0.65, gain: 0.42, filter: { type: 'lowpass', freq: 650 } }, ...wiltDeath(f)],
});
