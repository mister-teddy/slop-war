// Plants vs. Zombies–inspired handcrafted sprites & cheerful pop/plop/chime sounds!
// Potted units sit in terracotta flower pots while moving, and spread lush green lawn-leaves
// into the soil when planted! Every unit faces +x within sprite radius 1.6.
import type { Color, Shape, Sound, Sounds, Sprite, Track } from '@slopwars/api';

const C = {
  pot: '#c96b3b',
  potRim: '#e08652',
  potDark: '#7a3b1a',
  soil: '#4a311c',
  pea: '#6bd138',
  peaLight: '#9cf05a',
  peaDark: '#337a1a',
  ice: '#5cd6f5',
  iceLight: '#c4f6ff',
  iceDark: '#1c789c',
  cherry: '#d91e36',
  cherryBright: '#ff475e',
  cherryDark: '#750c19',
  chomp: '#7c349c',
  chompLight: '#b35ed9',
  chompMaw: '#d43578',
  nut: '#c98e4b',
  nutLight: '#e6b775',
  nutDark: '#754c1e',
  fume: '#8844b8',
  fumeDark: '#4a1c6e',
  fumeGas: '#c47cff',
  hypnoPink: '#ff5eb8',
  hypnoTeal: '#36f0d8',
  catGray: '#8a8f9c',
  catPink: '#f09cb8',
  pad: '#3b9636',
  padDark: '#1d591b',
  sun: '#ffd838',
  sunWarm: '#ff9e1c',
  corn: '#ffe047',
  cornDark: '#d49a16',
  flame: '#ff701c',
  flameHot: '#fff066',
  gloom: '#393268',
  gloomDark: '#1c183b',
  helmet: '#4a6834',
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

/** Classic expressive PvZ eyes (white sclera + dark pupils + catchlight). */
const pvzEyes = (part: string, x: number, y: number, r = 0.14): Shape[] => [
  { part, shape: 'circle', x, y, r, fill: C.white, stroke: C.black, width: 0.03 },
  { part, shape: 'circle', x, y: -y, r, fill: C.white, stroke: C.black, width: 0.03 },
  { part, shape: 'circle', x: r2(x + r * 0.28), y, r: r2(r * 0.55), fill: C.black },
  { part, shape: 'circle', x: r2(x + r * 0.28), y: -y, r: r2(r * 0.55), fill: C.black },
  { part, shape: 'circle', x: r2(x + r * 0.42), y: r2(y - r * 0.25), r: r2(r * 0.22), fill: C.white },
  { part, shape: 'circle', x: r2(x + r * 0.42), y: r2(-y - r * 0.25), r: r2(r * 0.22), fill: C.white },
];

/** Terracotta Flower Pot base (for waddling potted PvZ units). */
const potBase = (r = 0.72): Shape[] => [
  { part: 'base', shape: 'circle', x: -0.05, y: 0, r: r2(r + 0.08), fill: C.potRim, stroke: C.potDark, width: 0.05 },
  { part: 'base', shape: 'circle', x: -0.05, y: 0, r: r2(r - 0.05), fill: C.soil },
  { part: 'base', shape: 'circle', x: -0.05, y: 0, r: r2(r + 0.02), stroke: 'team', width: 0.07 },
];

/** Planted Lawn Base (replaces the flower pot when rooted into the soil!). */
const lawnBase = (r = 0.92): Shape[] => [
  { part: 'base', shape: 'circle', x: 0, y: 0, r: r2(r + 0.08), fill: C.soil, stroke: 'team', width: 0.07 },
  ...[45, 135, 225, 315].map((deg): Shape => {
    const a = (deg * Math.PI) / 180;
    return {
      part: 'base', shape: 'ellipse',
      x: r2(Math.cos(a) * r * 0.8), y: r2(Math.sin(a) * r * 0.8),
      rx: r2(r * 0.52), ry: r2(r * 0.24), rotate: deg,
      fill: C.pad, stroke: C.padDark, width: 0.04,
    };
  }),
];

// ---------------------------------------------------------------------------
// Tier 1 PvZ units
// ---------------------------------------------------------------------------

/** Mini Sunflower worker: cheerful golden PvZ sunflower in a little terracotta pot. */
export const sunSproutArt: Sprite = {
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
    ...pvzEyes('head', 0.2, 0.17, 0.11),
    { part: 'head', shape: 'curve', start: [0.34, -0.14], segments: [{ cp1: [0.46, 0], to: [0.34, 0.14] }], stroke: C.black, width: 0.04 },
  ],
  anim: {
    idle: [sway('petals', 2.0, 10), sway('head', 2.0, 6)],
    move: [sway('petals', 0.45, 16), bob('base', 0.45, 0.05)],
    attack: [lunge('head', 0.35, 0.18), pulse('petals', 0.35, 1.15)],
  },
};

function makePeaArt(bodyA: Color, bodyB: Color, dark: Color, planted: boolean, frost = false): Sprite {
  const parts: Shape[] = [
    ...(planted ? lawnBase(0.86) : potBase(0.66)),
    // Back leaf crest (or icicles for Snow Pea)
    ...(frost ? [
      { part: 'crest', shape: 'poly', points: [[-0.4, 0.25], [-1.05, 0.42], [-0.62, 0.12], [-1.18, 0], [-0.62, -0.12], [-1.05, -0.42], [-0.4, -0.25]], fill: C.iceLight, stroke: C.iceDark, width: 0.04 } as Shape,
    ] : [
      { part: 'crest', shape: 'ellipse', x: -0.68, y: 0, rx: 0.38, ry: 0.18, fill: bodyA, stroke: dark, width: 0.04 } as Shape,
      ...(planted ? [
        { part: 'crest', shape: 'ellipse', x: -0.58, y: 0.28, rx: 0.32, ry: 0.14, rotate: 32, fill: 'team', stroke: dark, width: 0.03 } as Shape,
        { part: 'crest', shape: 'ellipse', x: -0.58, y: -0.28, rx: 0.32, ry: 0.14, rotate: -32, fill: 'team', stroke: dark, width: 0.03 } as Shape,
      ] : []),
    ]),
    // Iconic PvZ round pea-cannon snout!
    { part: 'snout', shape: 'rect', x: 0.35, y: -0.22, w: 0.62, h: 0.44, round: 0.35, fill: bodyB, stroke: dark, width: 0.05 },
    { part: 'snout', shape: 'ellipse', x: 0.98, y: 0, rx: 0.18, ry: 0.32, fill: bodyA, stroke: dark, width: 0.05 },
    { part: 'snout', shape: 'ellipse', x: 1.0, y: 0, rx: 0.1, ry: 0.2, fill: C.black },
    // Bulbous PvZ head
    { part: 'head', shape: 'circle', x: 0.02, y: 0, r: 0.56, fill: { kind: 'radial', x: 0.14, y: -0.1, r: 0.6, stops: [bodyA, bodyB] }, stroke: dark, width: 0.05 },
    // Team headband/collar accent
    { part: 'head', shape: 'rect', x: -0.28, y: -0.44, w: 0.2, h: 0.88, round: 0.4, fill: 'team', stroke: dark, width: 0.03 },
    ...pvzEyes('head', 0.26, 0.24, 0.14),
  ];
  return {
    parts,
    anim: {
      idle: [sway('head', 1.8, 6), sway('crest', 1.8, 10)],
      move: [bob('base', 0.45, 0.05), sway('head', 0.45, 8)],
      attack: [recoil('snout', 0.32, -0.22), pulse('snout', 0.32, 1.18), recoil('head', 0.32, -0.1)],
    },
  };
}

export const peashooterArt = makePeaArt(C.peaLight, C.pea, C.peaDark, false, false);
export const peashooterPlantedArt = makePeaArt(C.peaLight, C.pea, C.peaDark, true, false);
export const snowPeaArt = makePeaArt(C.iceLight, C.ice, C.iceDark, false, true);
export const snowPeaPlantedArt = makePeaArt(C.iceLight, C.ice, C.iceDark, true, true);

/** Cherry Bomb: twin furious crimson PvZ cherries joined by a green stem & sizzling spark! */
export const cherryBombArt: Sprite = {
  parts: [
    { part: 'stem', shape: 'curve', start: [-0.08, 0.42], segments: [{ cp1: [-0.62, 0.25], to: [-0.95, 0] }], stroke: C.peaDark, width: 0.12 },
    { part: 'stem', shape: 'curve', start: [-0.08, -0.42], segments: [{ cp1: [-0.62, -0.25], to: [-0.95, 0] }], stroke: C.peaDark, width: 0.12 },
    { part: 'stem', shape: 'ellipse', x: -0.95, y: -0.22, rx: 0.3, ry: 0.14, rotate: -35, fill: C.pea, stroke: C.peaDark, width: 0.04 },
    { part: 'spark', shape: 'circle', x: -1.08, y: 0.06, r: 0.18, fill: C.flameHot, stroke: C.flame, width: 0.06 },
    // Left angry cherry
    { part: 'cherryL', shape: 'circle', x: 0.16, y: 0.46, r: 0.5, fill: { kind: 'radial', x: 0.3, y: 0.34, r: 0.52, stops: [C.cherryBright, C.cherry] }, stroke: C.cherryDark, width: 0.06 },
    { part: 'cherryL', shape: 'circle', x: 0.35, y: 0.58, r: 0.1, fill: C.white },
    { part: 'cherryL', shape: 'circle', x: 0.35, y: 0.34, r: 0.1, fill: C.white },
    { part: 'cherryL', shape: 'line', from: [0.22, 0.68], to: [0.44, 0.52], stroke: C.black, width: 0.06 },
    { part: 'cherryL', shape: 'line', from: [0.22, 0.24], to: [0.44, 0.4], stroke: C.black, width: 0.06 },
    // Right angry cherry
    { part: 'cherryR', shape: 'circle', x: 0.16, y: -0.46, r: 0.5, fill: { kind: 'radial', x: 0.3, y: -0.58, r: 0.52, stops: [C.cherryBright, C.cherry] }, stroke: C.cherryDark, width: 0.06 },
    { part: 'cherryR', shape: 'circle', x: 0.35, y: -0.34, r: 0.1, fill: C.white },
    { part: 'cherryR', shape: 'circle', x: 0.35, y: -0.58, r: 0.1, fill: C.white },
    { part: 'cherryR', shape: 'line', from: [0.22, -0.24], to: [0.44, -0.4], stroke: C.black, width: 0.06 },
    { part: 'cherryR', shape: 'line', from: [0.22, -0.68], to: [0.44, -0.52], stroke: C.black, width: 0.06 },
    // Team ribbon around the stem junction
    { part: 'stem', shape: 'circle', x: -0.68, y: 0, r: 0.2, fill: 'team', stroke: C.cherryDark, width: 0.04 },
  ],
  anim: {
    idle: [pulse('cherryL', 0.65, 1.08), pulse('cherryR', 0.65, 1.08), pulse('spark', 0.3, 1.4)],
    move: [sway('cherryL', 0.3, 12), sway('cherryR', 0.3, -12), pulse('spark', 0.2, 1.45)],
    attack: [pulse('cherryL', 0.24, 1.45), pulse('cherryR', 0.24, 1.45), pulse('spark', 0.24, 1.8)],
  },
};

/** Chomper: iconic purple PvZ toothy flytrap titan with spiked collar leaves! */
export const chomperArt: Sprite = {
  parts: [
    ...potBase(0.76),
    // Spiky green leaf collar behind the head
    ...[-120, -155, 155, 120].map((deg): Shape => {
      const a = (deg * Math.PI) / 180;
      return { part: 'collar', shape: 'ellipse', x: r2(Math.cos(a) * 0.72), y: r2(Math.sin(a) * 0.72), rx: 0.42, ry: 0.18, rotate: deg, fill: C.pea, stroke: C.peaDark, width: 0.04 };
    }),
    // Huge purple Chomper head & snapping white-fanged jaws
    { part: 'jawL', shape: 'curve', start: [-0.2, 0.06], segments: [{ cp1: [0.45, 0.98], cp2: [1.02, 0.84], to: [1.26, 0.16] }, { cp1: [0.55, 0.36], to: [-0.2, 0.06] }], closed: true, fill: C.chomp, stroke: '#3d1452', width: 0.06 },
    { part: 'jawL', shape: 'poly', points: [[0.32, 0.48], [0.44, 0.78], [0.58, 0.52], [0.74, 0.78], [0.88, 0.46], [1.06, 0.62], [1.08, 0.28]], fill: C.white },
    { part: 'jawR', shape: 'curve', start: [-0.2, -0.06], segments: [{ cp1: [0.45, -0.98], cp2: [1.02, -0.84], to: [1.26, -0.16] }, { cp1: [0.55, -0.36], to: [-0.2, -0.06] }], closed: true, fill: C.chomp, stroke: '#3d1452', width: 0.06 },
    { part: 'jawR', shape: 'poly', points: [[0.32, -0.48], [0.44, -0.78], [0.58, -0.52], [0.74, -0.78], [0.88, -0.46], [1.06, -0.62], [1.08, -0.28]], fill: C.white },
    { part: 'head', shape: 'ellipse', x: -0.18, y: 0, rx: 0.52, ry: 0.46, fill: { kind: 'radial', x: -0.1, y: 0, r: 0.54, stops: [C.chompLight, C.chomp] }, stroke: '#3d1452', width: 0.05 },
    { part: 'head', shape: 'ellipse', x: 0.45, y: 0, rx: 0.34, ry: 0.22, fill: C.chompMaw },
    { part: 'head', shape: 'poly', points: [[-0.55, 0.28], [-0.95, 0.35], [-0.68, 0], [-0.95, -0.35], [-0.55, -0.28]], fill: 'team' },
  ],
  anim: {
    idle: [sway('jawL', 1.5, 7), sway('jawR', 1.5, -7)],
    move: [bob('base', 0.45, 0.05), sway('jawL', 0.45, 9), sway('jawR', 0.45, -9)],
    attack: [
      track('jawL', 0.42, [{ t: 0, rotate: 22 }, { t: 0.32, rotate: -26 }, { t: 1, rotate: 22 }]),
      track('jawR', 0.42, [{ t: 0, rotate: -22 }, { t: 0.32, rotate: 26 }, { t: 1, rotate: -22 }]),
      lunge('head', 0.42, 0.22),
    ],
  },
};

// ---------------------------------------------------------------------------
// Tier 2 PvZ units
// ---------------------------------------------------------------------------

function makeWallNutArt(planted: boolean): Sprite {
  return {
    parts: [
      ...(planted ? lawnBase(1.0) : potBase(0.76)),
      { part: 'nut', shape: 'ellipse', x: 0.02, y: 0, rx: 0.78, ry: 0.88, fill: { kind: 'radial', x: 0.2, y: -0.15, r: 0.9, stops: [C.nutLight, C.nut] }, stroke: C.nutDark, width: 0.08 },
      { part: 'nut', shape: 'rect', x: -0.55, y: -0.68, w: 0.26, h: 1.36, round: 0.4, fill: 'team', stroke: C.nutDark, width: 0.04 },
      ...pvzEyes('nut', 0.28, 0.26, 0.17),
      { part: 'nut', shape: 'curve', start: [0.56, -0.2], segments: [{ cp1: [0.64, 0], to: [0.56, 0.2] }], stroke: C.nutDark, width: 0.06 },
    ],
    anim: {
      idle: [pulse('nut', 2.4, 1.04)],
      move: [sway('nut', 0.5, 12)],
      attack: [lunge('nut', 0.4, 0.24)],
    },
  };
}
export const wallNutArt = makeWallNutArt(false);
export const wallNutPlantedArt = makeWallNutArt(true);

function makeFumeArt(planted: boolean): Sprite {
  return {
    parts: [
      ...(planted ? lawnBase(0.9) : potBase(0.7)),
      // Wide purple fume-nozzle snout!
      { part: 'nozzle', shape: 'rect', x: 0.38, y: -0.24, w: 0.6, h: 0.48, round: 0.25, fill: C.fume, stroke: C.fumeDark, width: 0.05 },
      { part: 'nozzle', shape: 'ellipse', x: 0.98, y: 0, rx: 0.18, ry: 0.36, fill: C.fumeGas, stroke: C.fumeDark, width: 0.05 },
      { part: 'nozzle', shape: 'ellipse', x: 1.0, y: 0, rx: 0.1, ry: 0.22, fill: C.fumeDark },
      // Chunky domed purple mushroom cap
      { part: 'cap', shape: 'circle', x: -0.02, y: 0, r: 0.68, fill: { kind: 'radial', x: 0.1, y: -0.1, r: 0.72, stops: [C.fumeGas, C.fume] }, stroke: C.fumeDark, width: 0.06 },
      { part: 'cap', shape: 'circle', x: -0.34, y: 0.32, r: 0.15, fill: 'team' },
      { part: 'cap', shape: 'circle', x: -0.34, y: -0.32, r: 0.15, fill: 'team' },
      { part: 'cap', shape: 'circle', x: -0.45, y: 0, r: 0.14, fill: 'team-light' },
      ...pvzEyes('cap', 0.26, 0.24, 0.14),
      { part: 'cap', shape: 'line', from: [0.18, 0.38], to: [0.36, 0.16], stroke: C.fumeDark, width: 0.05 },
      { part: 'cap', shape: 'line', from: [0.18, -0.38], to: [0.36, -0.16], stroke: C.fumeDark, width: 0.05 },
    ],
    anim: {
      idle: [pulse('cap', 2.0, 1.05), pulse('nozzle', 2.0, 1.06)],
      move: [bob('base', 0.48, 0.05), sway('cap', 0.48, 8)],
      attack: [recoil('nozzle', 0.35, -0.18), pulse('nozzle', 0.35, 1.25)],
    },
  };
}
export const fumeShroomArt = makeFumeArt(false);
export const fumeShroomPlantedArt = makeFumeArt(true);

/** Hypno-shroom: hypnotic swirling neon pink-and-teal spiral PvZ mushroom! */
export const hypnoShroomArt: Sprite = {
  parts: [
    ...potBase(0.66),
    { part: 'cap', shape: 'circle', x: 0, y: 0, r: 0.76, fill: { kind: 'radial', x: 0, y: 0, r: 0.76, stops: [C.hypnoTeal, C.hypnoPink] }, stroke: C.fumeDark, width: 0.06 },
    { part: 'swirl', shape: 'circle', x: 0, y: 0, r: 0.54, stroke: 'team', width: 0.1 },
    { part: 'swirl', shape: 'circle', x: 0, y: 0, r: 0.3, stroke: C.hypnoTeal, width: 0.09 },
    { part: 'swirl', shape: 'circle', x: 0, y: 0, r: 0.12, fill: C.white },
    ...pvzEyes('cap', 0.32, 0.24, 0.15),
  ],
  anim: {
    idle: [pulse('swirl', 1.4, 1.16), pulse('cap', 1.8, 1.06)],
    move: [sway('cap', 0.5, 12), pulse('swirl', 0.6, 1.18)],
    attack: [pulse('swirl', 0.35, 1.38), pulse('cap', 0.35, 1.15)],
  },
};

/** Cattail: adorable cat-eared PvZ reed plant riding a flying lily pad! */
export const cattailArt: Sprite = {
  parts: [
    // Flying notched green lily pad raft!
    { part: 'pad', shape: 'circle', x: -0.05, y: 0, r: 1.02, fill: { kind: 'radial', x: 0.1, y: 0, r: 1.02, stops: [C.pea, C.padDark] }, stroke: C.padDark, width: 0.06 },
    { part: 'pad', shape: 'poly', points: [[0.0, 0], [-1.05, 0.24], [-1.05, -0.24]], fill: C.padDark },
    // Curled brown cattail tail-spike trailing behind
    { part: 'tail', shape: 'curve', start: [-0.35, 0], segments: [{ cp1: [-0.88, 0.38], to: [-1.32, 0.12] }], stroke: C.pea, width: 0.12 },
    { part: 'tail', shape: 'ellipse', x: -1.26, y: 0.14, rx: 0.28, ry: 0.14, rotate: 20, fill: C.nutDark, stroke: C.black, width: 0.03 },
    // Cute cat-eared gray beanie head with team scarf!
    { part: 'head', shape: 'poly', points: [[-0.08, 0.38], [-0.45, 0.78], [0.22, 0.52]], fill: C.catGray, stroke: C.black, width: 0.04 },
    { part: 'head', shape: 'poly', points: [[-0.08, -0.38], [-0.45, -0.78], [0.22, -0.52]], fill: C.catGray, stroke: C.black, width: 0.04 },
    { part: 'head', shape: 'poly', points: [[-0.06, 0.44], [-0.3, 0.66], [0.12, 0.5]], fill: C.catPink },
    { part: 'head', shape: 'poly', points: [[-0.06, -0.44], [-0.3, -0.66], [0.12, -0.5]], fill: C.catPink },
    { part: 'head', shape: 'circle', x: 0.12, y: 0, r: 0.55, fill: 'team', stroke: C.black, width: 0.05 },
    { part: 'head', shape: 'circle', x: 0.16, y: 0, r: 0.44, fill: C.catGray },
    ...pvzEyes('head', 0.32, 0.2, 0.13),
    { part: 'head', shape: 'circle', x: 0.52, y: 0, r: 0.07, fill: C.catPink },
  ],
  anim: {
    idle: [sway('tail', 1.4, 14), pulse('pad', 2.0, 1.04)],
    move: [sway('tail', 0.45, 24), bob('pad', 0.5, 0.05)],
    attack: [lunge('head', 0.3, 0.2), sway('tail', 0.3, 22)],
  },
};

/** Plantern: classic wooden-framed glowing PvZ lantern on a floating lily pad! */
export const planternArt: Sprite = {
  parts: [
    { part: 'pad', shape: 'circle', x: 0, y: 0, r: 0.92, fill: C.pad, stroke: C.padDark, width: 0.06 },
    { part: 'glow', shape: 'circle', x: 0, y: 0, r: 0.78, fill: { kind: 'radial', x: 0, y: 0, r: 0.78, stops: [C.white, C.sun] }, stroke: C.sunWarm, width: 0.05 },
    // Iconic wooden lantern ribs & team crest
    { part: 'frame', shape: 'rect', x: -0.62, y: -0.62, w: 1.24, h: 1.24, round: 0.22, stroke: C.nutDark, width: 0.12 },
    { part: 'frame', shape: 'line', from: [-0.62, 0], to: [0.62, 0], stroke: C.nutDark, width: 0.08 },
    { part: 'frame', shape: 'line', from: [0, -0.62], to: [0, 0.62], stroke: C.nutDark, width: 0.08 },
    { part: 'frame', shape: 'circle', x: 0, y: 0, r: 0.24, fill: 'team', stroke: C.nutDark, width: 0.05 },
    ...pvzEyes('glow', 0.25, 0.2, 0.11),
  ],
  anim: {
    idle: [pulse('glow', 1.4, 1.15), sway('frame', 2.6, 5)],
    move: [pulse('glow', 0.8, 1.2), bob('pad', 0.6, 0.05)],
    attack: [pulse('glow', 0.4, 1.38)],
  },
};

// ---------------------------------------------------------------------------
// Tier 3 PvZ super-plants
// ---------------------------------------------------------------------------

function makeWinterMelonArt(planted: boolean): Sprite {
  return {
    parts: [
      ...(planted ? lawnBase(1.16) : potBase(0.92)),
      // Leafy catapult sling arm holding a frosty striped melon behind!
      { part: 'sling', shape: 'curve', start: [0.1, 0], segments: [{ cp1: [-0.6, 0.15], to: [-1.18, 0] }], stroke: C.peaDark, width: 0.18 },
      { part: 'sling', shape: 'circle', x: -1.12, y: 0, r: 0.36, fill: { kind: 'radial', x: -1.06, y: -0.08, r: 0.36, stops: [C.iceLight, C.ice] }, stroke: C.iceDark, width: 0.05 },
      // Huge striped icy Winter Melon body!
      { part: 'body', shape: 'ellipse', x: 0.18, y: 0, rx: 0.86, ry: 0.78, fill: { kind: 'radial', x: 0.32, y: -0.15, r: 0.9, stops: [C.iceLight, C.ice] }, stroke: C.iceDark, width: 0.07 },
      { part: 'body', shape: 'line', from: [-0.55, 0.38], to: [0.82, 0.38], stroke: C.iceDark, width: 0.08 },
      { part: 'body', shape: 'line', from: [-0.55, -0.38], to: [0.82, -0.38], stroke: C.iceDark, width: 0.08 },
      { part: 'body', shape: 'rect', x: -0.32, y: -0.68, w: 0.22, h: 1.36, round: 0.4, fill: 'team', stroke: C.iceDark, width: 0.04 },
      ...pvzEyes('body', 0.46, 0.28, 0.17),
    ],
    anim: {
      idle: [sway('sling', 2.2, 7), pulse('body', 2.4, 1.04)],
      move: [bob('base', 0.6, 0.05), sway('sling', 0.6, 12)],
      attack: [lunge('sling', 0.5, 0.45), pulse('body', 0.5, 1.08)],
    },
  };
}
export const winterMelonArt = makeWinterMelonArt(false);
export const winterMelonPlantedArt = makeWinterMelonArt(true);

/** Gloom-shroom: huge dark-indigo PvZ mushroom surrounded by 8 radially pointing fume nozzles! */
export const gloomShroomArt: Sprite = {
  parts: [
    ...lawnBase(1.05),
    ...Array.from({ length: 8 }, (_, i): Shape => {
      const a = (i / 8) * Math.PI * 2;
      return {
        part: 'nozzles', shape: 'ellipse',
        x: r2(Math.cos(a) * 1.04), y: r2(Math.sin(a) * 1.04),
        rx: 0.28, ry: 0.18, rotate: Math.round((a * 180) / Math.PI),
        fill: C.fumeGas, stroke: C.gloomDark, width: 0.05,
      };
    }),
    { part: 'cap', shape: 'circle', x: 0, y: 0, r: 0.88, fill: { kind: 'radial', x: 0.15, y: 0, r: 0.88, stops: [C.fume, C.gloom] }, stroke: C.gloomDark, width: 0.07 },
    { part: 'cap', shape: 'circle', x: -0.38, y: 0.36, r: 0.16, fill: 'team' },
    { part: 'cap', shape: 'circle', x: -0.38, y: -0.36, r: 0.16, fill: 'team' },
    { part: 'cap', shape: 'circle', x: 0.05, y: 0.5, r: 0.14, fill: 'team-light' },
    { part: 'cap', shape: 'circle', x: 0.05, y: -0.5, r: 0.14, fill: 'team-light' },
    // Angry glowing yellow Gloom-shroom eyes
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

/** Cob Cannon (Flagship): colossal wheeled golden corn-cob ICBM launcher with husked barrel! */
export const cobCannonArt: Sprite = {
  scale: 0.95,
  parts: [
    // Heavy oak carriage & chunky wheels
    { part: 'wheels', shape: 'rect', x: -0.95, y: 0.68, w: 0.65, h: 0.32, round: 0.35, fill: C.nutDark, stroke: C.black, width: 0.05 },
    { part: 'wheels', shape: 'rect', x: -0.95, y: -1.0, w: 0.65, h: 0.32, round: 0.35, fill: C.nutDark, stroke: C.black, width: 0.05 },
    { part: 'wheels', shape: 'rect', x: 0.25, y: 0.68, w: 0.65, h: 0.32, round: 0.35, fill: C.nutDark, stroke: C.black, width: 0.05 },
    { part: 'wheels', shape: 'rect', x: 0.25, y: -1.0, w: 0.65, h: 0.32, round: 0.35, fill: C.nutDark, stroke: C.black, width: 0.05 },
    { part: 'hull', shape: 'rect', x: -1.1, y: -0.76, w: 2.0, h: 1.52, round: 0.28, fill: C.nut, stroke: C.nutDark, width: 0.07 },
    // Leafy corn husks cradling the giant golden Cob Missile!
    { part: 'husks', shape: 'ellipse', x: -0.22, y: 0.64, rx: 1.02, ry: 0.34, rotate: 12, fill: C.pea, stroke: C.peaDark, width: 0.05 },
    { part: 'husks', shape: 'ellipse', x: -0.22, y: -0.64, rx: 1.02, ry: 0.34, rotate: -12, fill: C.pea, stroke: C.peaDark, width: 0.05 },
    { part: 'hull', shape: 'rect', x: -0.95, y: -0.58, w: 0.34, h: 1.16, round: 0.3, fill: 'team', stroke: C.nutDark, width: 0.04 },
    // Giant buttered Golden Corn-Cob ICBM!
    { part: 'cob', shape: 'ellipse', x: 0.24, y: 0, rx: 1.24, ry: 0.56, fill: { kind: 'radial', x: 0.5, y: -0.1, r: 1.24, stops: ['#fff494', C.corn] }, stroke: C.cornDark, width: 0.07 },
    { part: 'cob', shape: 'line', from: [-0.45, -0.42], to: [-0.45, 0.42], stroke: C.cornDark, width: 0.05 },
    { part: 'cob', shape: 'line', from: [0.05, -0.52], to: [0.05, 0.52], stroke: C.cornDark, width: 0.05 },
    { part: 'cob', shape: 'line', from: [0.55, -0.46], to: [0.55, 0.46], stroke: C.cornDark, width: 0.05 },
    { part: 'cob', shape: 'line', from: [-0.7, 0], to: [1.2, 0], stroke: C.cornDark, width: 0.04 },
    ...pvzEyes('cob', 0.72, 0.24, 0.16),
  ],
  anim: {
    idle: [pulse('cob', 2.0, 1.04), sway('husks', 2.4, 5)],
    move: [bob('hull', 0.65, 0.04), sway('wheels', 0.65, 6)],
    attack: [recoil('cob', 0.55, -0.28), pulse('husks', 0.55, 1.1)],
  },
};

// ---------------------------------------------------------------------------
// Sounds: cheerful PvZ plops, splats, icy chimes, cherry booms & corn launches!
// ---------------------------------------------------------------------------

export const peaPlop = (f: number): Sound => [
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
