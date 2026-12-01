// Handcrafted botanical sprites and synth sounds for Plants.
// Every unit has its own silhouette (acorn walker, snapping flytrap, puffball bomb, walking
// saguaro, slithering acid pitcher, coiled vine-serpent, screaming mandrake, maple-seed
// glider, lotus dirigible, lantern mushroom, orchid wyvern, ironoak golem, floating worldtree).
// Sprite space: unit faces +x, collision radius 1, everything stays within 1.6.
import type { Color, Shape, Sound, Sounds, Sprite, Track } from '@slopwars/api';

const C = {
  bark: '#4e3521',
  barkDark: '#2c1c0f',
  barkLight: '#7a5838',
  leaf: '#3d8b37',
  leafDark: '#1f4f20',
  leafBright: '#6ec44a',
  vine: '#2c6b2f',
  thorn: '#e4d59c',
  maw: '#b82542',
  mawDark: '#691225',
  acid: '#a8f244',
  acidGlow: '#dcff78',
  petal: '#d95b8c',
  lotus: '#f0a6c4',
  spore: '#66f0d2',
  sporeGlow: '#b8fff0',
  gold: '#f5d44c',
  acorn: '#8c5a2b',
  acornCap: '#5c3818',
  eye: '#121512',
  white: '#f6f5ee',
} as const;

const r2 = (v: number) => Math.round(v * 100) / 100;
const track = (part: string, period: number, keys: Track['keys']): Track => ({ part, period, keys });
export const sway = (part: string, period = 2.0, deg = 8): Track =>
  track(part, period, [{ t: 0, rotate: -deg }, { t: 0.5, rotate: deg }, { t: 1, rotate: -deg }]);
export const bob = (part: string, period = 0.6, dy = 0.05): Track =>
  track(part, period, [{ t: 0, dy: 0 }, { t: 0.5, dy }, { t: 1, dy: 0 }]);
export const pulse = (part: string, period = 2.0, s = 1.08): Track =>
  track(part, period, [{ t: 0, scale: 1 }, { t: 0.5, scale: s }, { t: 1, scale: 1 }]);
export const lunge = (part: string, period = 0.35, dx = 0.24): Track =>
  track(part, period, [{ t: 0, dx: 0 }, { t: 0.28, dx }, { t: 1, dx: 0 }]);
export const recoil = (part: string, period = 0.4, dx = -0.15): Track =>
  track(part, period, [{ t: 0, dx: 0 }, { t: 0.22, dx }, { t: 1, dx: 0 }]);

// ---------------------------------------------------------------------------
// Tier 1 unit sprites
// ---------------------------------------------------------------------------

/** Acorn Seedling: glossy acorn walker with crosshatched cap, twin sprout-ears & root-feet. */
export const seedlingArt: Sprite = {
  parts: [
    { part: 'legL', shape: 'curve', start: [-0.1, 0.32], segments: [{ cp1: [-0.05, 0.72], to: [0.22, 0.68] }], stroke: C.bark, width: 0.1 },
    { part: 'legR', shape: 'curve', start: [-0.1, -0.32], segments: [{ cp1: [-0.05, -0.72], to: [0.22, -0.68] }], stroke: C.bark, width: 0.1 },
    { part: 'roots', shape: 'curve', start: [-0.45, 0.12], segments: [{ cp1: [-0.85, 0.25], to: [-1.0, 0.08] }], stroke: C.bark, width: 0.08 },
    { part: 'roots', shape: 'curve', start: [-0.45, -0.12], segments: [{ cp1: [-0.85, -0.25], to: [-1.0, -0.08] }], stroke: C.bark, width: 0.08 },
    { part: 'body', shape: 'ellipse', x: 0.1, y: 0, rx: 0.62, ry: 0.46, fill: { kind: 'radial', x: 0.25, y: -0.1, r: 0.65, stops: ['#c28446', C.acorn] }, stroke: C.barkDark, width: 0.05 },
    { part: 'cap', shape: 'ellipse', x: -0.28, y: 0, rx: 0.38, ry: 0.5, fill: 'team-dark', stroke: C.barkDark, width: 0.05 },
    { part: 'cap', shape: 'line', from: [-0.48, -0.32], to: [-0.08, 0.32], stroke: C.acornCap, width: 0.04 },
    { part: 'cap', shape: 'line', from: [-0.48, 0.32], to: [-0.08, -0.32], stroke: C.acornCap, width: 0.04 },
    { part: 'leafL', shape: 'ellipse', x: -0.38, y: 0.42, rx: 0.36, ry: 0.15, rotate: 42, fill: C.leafBright, stroke: C.leafDark, width: 0.03 },
    { part: 'leafR', shape: 'ellipse', x: -0.38, y: -0.42, rx: 0.36, ry: 0.15, rotate: -42, fill: 'team', stroke: C.leafDark, width: 0.03 },
    { part: 'tendril', shape: 'curve', start: [0.68, 0], segments: [{ cp1: [0.95, 0.18], to: [1.08, 0] }], stroke: C.acid, width: 0.06 },
    { part: 'body', shape: 'circle', x: 0.44, y: 0.18, r: 0.07, fill: C.eye },
    { part: 'body', shape: 'circle', x: 0.44, y: -0.18, r: 0.07, fill: C.eye },
  ],
  anim: {
    idle: [sway('leafL', 1.8, 10), sway('leafR', 1.8, -10), sway('tendril', 1.4, 12)],
    move: [sway('legL', 0.35, 22), sway('legR', 0.35, -22), sway('leafL', 0.4, 14), sway('leafR', 0.4, -14)],
    attack: [lunge('tendril', 0.4, 0.25), lunge('body', 0.4, 0.14)],
  },
};

/** Flytrap Snapling: ferocious Venus flytrap crawler with hinged toothed jaws that snap shut! */
export const snaplingArt: Sprite = {
  parts: [
    { part: 'tail', shape: 'curve', start: [-0.4, 0], segments: [{ cp1: [-0.85, 0.25], cp2: [-1.1, -0.25], to: [-1.42, 0] }], stroke: C.vine, width: 0.14 },
    { part: 'legs', shape: 'line', from: [-0.1, 0.3], to: [-0.35, 0.88], stroke: C.leafDark, width: 0.09 },
    { part: 'legs', shape: 'line', from: [-0.1, -0.3], to: [-0.35, -0.88], stroke: C.leafDark, width: 0.09 },
    { part: 'legs', shape: 'line', from: [0.22, 0.32], to: [0.35, 0.85], stroke: C.leafDark, width: 0.09 },
    { part: 'legs', shape: 'line', from: [0.22, -0.32], to: [0.35, -0.85], stroke: C.leafDark, width: 0.09 },
    { part: 'stem', shape: 'ellipse', x: -0.28, y: 0, rx: 0.48, ry: 0.34, fill: C.leaf, stroke: C.leafDark, width: 0.04 },
    // Left toothed flytrap jaw
    { part: 'jawL', shape: 'curve', start: [-0.05, 0.06], segments: [{ cp1: [0.45, 0.82], cp2: [0.95, 0.72], to: [1.18, 0.18] }, { cp1: [0.6, 0.34], to: [-0.05, 0.06] }], closed: true, fill: 'team', stroke: C.leafDark, width: 0.05 },
    { part: 'jawL', shape: 'ellipse', x: 0.56, y: 0.36, rx: 0.4, ry: 0.16, rotate: 16, fill: C.maw },
    { part: 'jawL', shape: 'poly', points: [[0.35, 0.48], [0.44, 0.72], [0.54, 0.52], [0.68, 0.74], [0.76, 0.48], [0.92, 0.64], [0.96, 0.36]], fill: C.thorn },
    // Right toothed flytrap jaw
    { part: 'jawR', shape: 'curve', start: [-0.05, -0.06], segments: [{ cp1: [0.45, -0.82], cp2: [0.95, -0.72], to: [1.18, -0.18] }, { cp1: [0.6, -0.34], to: [-0.05, -0.06] }], closed: true, fill: 'team', stroke: C.leafDark, width: 0.05 },
    { part: 'jawR', shape: 'ellipse', x: 0.56, y: -0.36, rx: 0.4, ry: 0.16, rotate: -16, fill: C.maw },
    { part: 'jawR', shape: 'poly', points: [[0.35, -0.48], [0.44, -0.72], [0.54, -0.52], [0.68, -0.74], [0.76, -0.48], [0.92, -0.64], [0.96, -0.36]], fill: C.thorn },
    { part: 'stem', shape: 'circle', x: 0.05, y: 0, r: 0.22, fill: 'team-light', stroke: C.leafDark, width: 0.04 },
  ],
  anim: {
    idle: [sway('jawL', 1.4, 6), sway('jawR', 1.4, -6), sway('tail', 1.2, 10)],
    move: [sway('legs', 0.25, 20), sway('tail', 0.3, 18), sway('jawL', 0.3, 8), sway('jawR', 0.3, -8)],
    attack: [
      track('jawL', 0.32, [{ t: 0, rotate: 16 }, { t: 0.35, rotate: -22 }, { t: 1, rotate: 16 }]),
      track('jawR', 0.32, [{ t: 0, rotate: -16 }, { t: 0.35, rotate: 22 }, { t: 1, rotate: -16 }]),
      lunge('stem', 0.32, 0.18),
    ],
  },
};

/** Spore Puffball: pressurized bioluminescent toadstool bomb with bulging vents & pulsing sac. */
export const puffballArt: Sprite = {
  parts: [
    { part: 'tendrils', shape: 'line', from: [-0.5, 0.3], to: [-1.05, 0.65], stroke: C.bark, width: 0.07 },
    { part: 'tendrils', shape: 'line', from: [-0.5, -0.3], to: [-1.05, -0.65], stroke: C.bark, width: 0.07 },
    { part: 'tendrils', shape: 'line', from: [-0.6, 0], to: [-1.2, 0], stroke: C.bark, width: 0.08 },
    { part: 'sac', shape: 'circle', x: 0.05, y: 0, r: 0.84, fill: { kind: 'radial', x: 0.2, y: -0.15, r: 0.9, stops: [C.acidGlow, '#5da822'] }, stroke: C.leafDark, width: 0.06 },
    { part: 'cap', shape: 'ellipse', x: -0.12, y: 0, rx: 0.56, ry: 0.64, fill: 'team-dark', stroke: C.leafDark, width: 0.04 },
    { part: 'pustules', shape: 'circle', x: 0.34, y: 0.28, r: 0.18, fill: C.acidGlow, stroke: C.leafDark, width: 0.03 },
    { part: 'pustules', shape: 'circle', x: 0.34, y: -0.28, r: 0.18, fill: C.acidGlow, stroke: C.leafDark, width: 0.03 },
    { part: 'pustules', shape: 'circle', x: -0.02, y: 0, r: 0.24, fill: 'team', stroke: C.acidGlow, width: 0.04 },
    { part: 'pustules', shape: 'circle', x: 0.56, y: 0, r: 0.14, fill: C.white },
  ],
  anim: {
    idle: [pulse('sac', 0.9, 1.09), pulse('pustules', 0.9, 1.15)],
    move: [sway('sac', 0.32, 12), sway('tendrils', 0.32, 18), pulse('pustules', 0.4, 1.18)],
    attack: [pulse('sac', 0.28, 1.45), pulse('pustules', 0.28, 1.5)],
  },
};

/** Needler Cactus: stocky walking saguaro with twin raised spiny arms & bright brow bloom. */
export const cactusArt: Sprite = {
  parts: [
    // Twin spiny cactus arms pointing forward
    { part: 'armL', shape: 'rect', x: -0.05, y: 0.38, w: 0.82, h: 0.28, round: 0.45, fill: C.leaf, stroke: C.leafDark, width: 0.04 },
    { part: 'armL', shape: 'poly', points: [[0.72, 0.42], [1.1, 0.52], [0.72, 0.62]], fill: C.thorn },
    { part: 'armR', shape: 'rect', x: -0.05, y: -0.66, w: 0.82, h: 0.28, round: 0.45, fill: C.leaf, stroke: C.leafDark, width: 0.04 },
    { part: 'armR', shape: 'poly', points: [[0.72, -0.42], [1.1, -0.52], [0.72, -0.62]], fill: C.thorn },
    // Ribbed cactus barrel body
    { part: 'body', shape: 'ellipse', x: -0.08, y: 0, rx: 0.66, ry: 0.54, fill: { kind: 'radial', x: 0.1, y: 0, r: 0.7, stops: [C.leafBright, C.leafDark] }, stroke: C.leafDark, width: 0.05 },
    { part: 'body', shape: 'line', from: [-0.62, 0], to: [0.46, 0], stroke: C.leafDark, width: 0.04 },
    { part: 'body', shape: 'line', from: [-0.48, 0.3], to: [0.34, 0.3], stroke: C.leafDark, width: 0.04 },
    { part: 'body', shape: 'line', from: [-0.48, -0.3], to: [0.34, -0.3], stroke: C.leafDark, width: 0.04 },
    // Bristling ivory spines
    { part: 'body', shape: 'line', from: [-0.72, 0], to: [-0.96, 0], stroke: C.thorn, width: 0.04 },
    { part: 'body', shape: 'line', from: [-0.55, 0.42], to: [-0.75, 0.62], stroke: C.thorn, width: 0.04 },
    { part: 'body', shape: 'line', from: [-0.55, -0.42], to: [-0.75, -0.62], stroke: C.thorn, width: 0.04 },
    // Bright team-colored desert flower crest
    { part: 'crest', shape: 'poly', points: [[0.45, 0], [0.16, 0.24], [0.22, 0.42], [-0.04, 0.2], [-0.24, 0.34], [-0.14, 0], [-0.24, -0.34], [-0.04, -0.2], [0.22, -0.42], [0.16, -0.24]], fill: 'team', stroke: 'team-dark', width: 0.03 },
    { part: 'crest', shape: 'circle', x: 0.08, y: 0, r: 0.14, fill: C.gold },
  ],
  anim: {
    idle: [pulse('crest', 2.2, 1.07), sway('armL', 2.4, 5), sway('armR', 2.4, -5)],
    move: [sway('body', 0.45, 8), lunge('armL', 0.45, 0.1), recoil('armR', 0.45, -0.1)],
    attack: [recoil('armL', 0.3, -0.16), recoil('armR', 0.3, -0.16), pulse('crest', 0.3, 1.15)],
  },
};

// ---------------------------------------------------------------------------
// Tier 2 unit sprites
// ---------------------------------------------------------------------------

/** Acid Pitcher: bulbous slithering Nepenthes jug brimming with glowing acid & a hinged lid. */
export const pitcherArt: Sprite = {
  parts: [
    { part: 'roots', shape: 'curve', start: [-0.5, 0.35], segments: [{ cp1: [-0.95, 0.68], to: [-1.32, 0.48] }], stroke: C.vine, width: 0.12 },
    { part: 'roots', shape: 'curve', start: [-0.5, -0.35], segments: [{ cp1: [-0.95, -0.68], to: [-1.32, -0.48] }], stroke: C.vine, width: 0.12 },
    { part: 'roots', shape: 'curve', start: [-0.65, 0], segments: [{ cp1: [-1.1, 0.15], to: [-1.42, -0.05] }], stroke: C.vine, width: 0.13 },
    // Bulbous pitcher jug body
    { part: 'jug', shape: 'curve', start: [-0.85, 0], segments: [{ cp1: [-0.8, 0.85], cp2: [0.35, 0.82], to: [0.85, 0.42] }, { cp1: [1.02, 0], to: [0.85, -0.42] }, { cp1: [0.35, -0.82], cp2: [-0.8, -0.85], to: [-0.85, 0] }], closed: true, fill: { kind: 'linear', from: [-0.85, 0], to: [0.95, 0], stops: ['team-dark', 'team'] }, stroke: C.leafDark, width: 0.06 },
    // Glowing translucent acid vat inside the pitcher mouth
    { part: 'acid', shape: 'ellipse', x: 0.42, y: 0, rx: 0.44, ry: 0.38, fill: { kind: 'radial', x: 0.48, y: 0, r: 0.46, stops: [C.acidGlow, '#5aa81c'] }, stroke: C.maw, width: 0.08 },
    { part: 'acid', shape: 'circle', x: 0.52, y: 0.14, r: 0.09, fill: C.white },
    { part: 'acid', shape: 'circle', x: 0.34, y: -0.14, r: 0.07, fill: C.white },
    // Hinged pitcher hood-lid arching over the mouth
    { part: 'lid', shape: 'ellipse', x: -0.1, y: 0, rx: 0.46, ry: 0.34, fill: C.leaf, stroke: 'team-light', width: 0.05 },
    { part: 'lid', shape: 'line', from: [-0.45, 0], to: [0.28, 0], stroke: C.maw, width: 0.05 },
  ],
  anim: {
    idle: [pulse('acid', 1.4, 1.1), sway('lid', 2.2, 5), sway('roots', 2.0, 6)],
    move: [bob('jug', 0.55, 0.04), sway('roots', 0.5, 16), pulse('acid', 0.55, 1.08)],
    attack: [recoil('lid', 0.45, -0.25), pulse('acid', 0.45, 1.28), recoil('jug', 0.45, -0.1)],
  },
};

/** Strangler Vine: serpentine segmented vine-beast with twin whipping barbed lashes. */
export const stranglerArt: Sprite = {
  parts: [
    { part: 'seg3', shape: 'ellipse', x: -0.92, y: 0.08, rx: 0.4, ry: 0.2, rotate: -10, fill: C.leafDark, stroke: C.barkDark, width: 0.04 },
    { part: 'seg2', shape: 'ellipse', x: -0.44, y: -0.06, rx: 0.44, ry: 0.26, rotate: 8, fill: C.vine, stroke: C.leafDark, width: 0.04 },
    { part: 'seg1', shape: 'ellipse', x: 0.08, y: 0, rx: 0.46, ry: 0.32, fill: 'team', stroke: C.leafDark, width: 0.05 },
    // Twin whipping barbed front tendrils
    { part: 'whipL', shape: 'curve', start: [0.35, 0.2], segments: [{ cp1: [0.85, 0.72], cp2: [1.15, 0.42], to: [1.45, 0.65] }], stroke: C.leafBright, width: 0.1 },
    { part: 'whipL', shape: 'poly', points: [[1.28, 0.56], [1.54, 0.72], [1.38, 0.45]], fill: C.maw },
    { part: 'whipR', shape: 'curve', start: [0.35, -0.2], segments: [{ cp1: [0.85, -0.72], cp2: [1.15, -0.42], to: [1.45, -0.65] }], stroke: C.leafBright, width: 0.1 },
    { part: 'whipR', shape: 'poly', points: [[1.28, -0.56], [1.54, -0.72], [1.38, -0.45]], fill: C.maw },
    // Crowned serpent bud head
    { part: 'head', shape: 'poly', points: [[0.2, 0.3], [0.92, 0.12], [0.92, -0.12], [0.2, -0.3]], fill: 'team-dark', stroke: C.thorn, width: 0.04 },
    { part: 'head', shape: 'circle', x: 0.58, y: 0.13, r: 0.07, fill: C.gold },
    { part: 'head', shape: 'circle', x: 0.58, y: -0.13, r: 0.07, fill: C.gold },
  ],
  anim: {
    idle: [sway('whipL', 1.6, 12), sway('whipR', 1.6, -12), bob('seg3', 1.4, 0.06)],
    move: [bob('seg1', 0.45, 0.06), bob('seg2', 0.45, -0.09), bob('seg3', 0.45, 0.12), sway('whipL', 0.45, 16), sway('whipR', 0.45, -16)],
    attack: [lunge('whipL', 0.32, 0.25), lunge('whipR', 0.32, 0.25), lunge('head', 0.32, 0.2)],
  },
};

/** Strangler Vine (Rooted ambush mode): camouflaged spiral briar ring coiled to strike. */
export const stranglerRootedArt: Sprite = {
  parts: [
    { part: 'ring', shape: 'circle', x: 0, y: 0, r: 1.05, fill: '#224a20aa', stroke: C.vine, width: 0.14 },
    { part: 'ring', shape: 'circle', x: 0, y: 0, r: 0.7, stroke: C.leafDark, width: 0.1 },
    { part: 'whipL', shape: 'curve', start: [0.1, 0.3], segments: [{ cp1: [0.75, 0.65], to: [1.32, 0.28] }], stroke: C.leafBright, width: 0.1 },
    { part: 'whipR', shape: 'curve', start: [0.1, -0.3], segments: [{ cp1: [0.75, -0.65], to: [1.32, -0.28] }], stroke: C.leafBright, width: 0.1 },
    { part: 'head', shape: 'circle', x: 0.15, y: 0, r: 0.38, fill: 'team-dark', stroke: C.thorn, width: 0.05 },
    { part: 'head', shape: 'circle', x: 0.32, y: 0.14, r: 0.08, fill: C.gold },
    { part: 'head', shape: 'circle', x: 0.32, y: -0.14, r: 0.08, fill: C.gold },
  ],
  anim: {
    idle: [pulse('ring', 2.4, 1.05), sway('whipL', 2.0, 8), sway('whipR', 2.0, -8)],
    attack: [lunge('whipL', 0.26, 0.35), lunge('whipR', 0.26, 0.35), lunge('head', 0.26, 0.22)],
  },
};

/** Screaming Mandrake: gnarled root-imp caster with fern-hair crest, raised arms & wailing maw. */
export const mandrakeArt: Sprite = {
  parts: [
    // Wild fern-frond crown sweeping backward
    { part: 'fronds', shape: 'ellipse', x: -0.58, y: 0.42, rx: 0.56, ry: 0.18, rotate: 34, fill: 'team', stroke: C.leafDark, width: 0.03 },
    { part: 'fronds', shape: 'ellipse', x: -0.58, y: -0.42, rx: 0.56, ry: 0.18, rotate: -34, fill: 'team', stroke: C.leafDark, width: 0.03 },
    { part: 'fronds', shape: 'ellipse', x: -0.72, y: 0, rx: 0.6, ry: 0.2, fill: 'team-light', stroke: C.leafDark, width: 0.03 },
    // Gnarled root casting arms
    { part: 'armL', shape: 'curve', start: [0.1, 0.42], segments: [{ cp1: [0.55, 0.92], to: [0.95, 0.62] }], stroke: C.barkLight, width: 0.14 },
    { part: 'armL', shape: 'circle', x: 0.98, y: 0.6, r: 0.12, fill: C.sporeGlow },
    { part: 'armR', shape: 'curve', start: [0.1, -0.42], segments: [{ cp1: [0.55, -0.92], to: [0.95, -0.62] }], stroke: C.barkLight, width: 0.14 },
    { part: 'armR', shape: 'circle', x: 0.98, y: -0.6, r: 0.12, fill: C.sporeGlow },
    // Twisted mandrake root head/torso
    { part: 'body', shape: 'ellipse', x: 0.06, y: 0, rx: 0.56, ry: 0.52, fill: { kind: 'radial', x: 0.15, y: 0, r: 0.6, stops: ['#a87d50', C.bark] }, stroke: C.barkDark, width: 0.06 },
    // Spectral glowing eyes & screaming hollow mouth
    { part: 'body', shape: 'circle', x: 0.25, y: 0.22, r: 0.1, fill: C.sporeGlow },
    { part: 'body', shape: 'circle', x: 0.25, y: -0.22, r: 0.1, fill: C.sporeGlow },
    { part: 'mouth', shape: 'ellipse', x: 0.44, y: 0, rx: 0.18, ry: 0.24, fill: C.mawDark, stroke: C.spore, width: 0.04 },
  ],
  anim: {
    idle: [sway('fronds', 2.0, 8), pulse('mouth', 1.6, 1.18), sway('armL', 1.8, 10), sway('armR', 1.8, -10)],
    move: [sway('body', 0.45, 10), sway('fronds', 0.45, 16), bob('armL', 0.45, 0.08), bob('armR', 0.45, -0.08)],
    attack: [pulse('mouth', 0.35, 1.5), lunge('armL', 0.35, 0.22), lunge('armR', 0.35, 0.22)],
  },
};

/** Thistlewing Glider: sleek winged maple-seed moth with veined translucent samara wings! */
export const thistlewingArt: Sprite = {
  parts: [
    // Feathered pappus tail-plumes
    { part: 'tail', shape: 'line', from: [-0.45, 0], to: [-1.35, 0.32], stroke: C.white, width: 0.05 },
    { part: 'tail', shape: 'line', from: [-0.45, 0], to: [-1.45, 0], stroke: C.white, width: 0.06 },
    { part: 'tail', shape: 'line', from: [-0.45, 0], to: [-1.35, -0.32], stroke: C.white, width: 0.05 },
    // Swept veined maple-seed samara wings
    { part: 'wingL', shape: 'curve', start: [0.3, 0.15], segments: [{ cp1: [0.45, 1.15], cp2: [-0.1, 1.52], to: [-0.48, 1.38] }, { cp1: [-0.65, 0.85], to: [-0.3, 0.15] }], closed: true, fill: { kind: 'linear', from: [0.2, 0.2], to: [-0.4, 1.45], stops: ['team', '#e8f5b8'] }, stroke: C.leafDark, width: 0.04 },
    { part: 'wingL', shape: 'line', from: [0.15, 0.25], to: [-0.3, 1.25], stroke: C.leafDark, width: 0.04 },
    { part: 'wingR', shape: 'curve', start: [0.3, -0.15], segments: [{ cp1: [0.45, -1.15], cp2: [-0.1, -1.52], to: [-0.48, -1.38] }, { cp1: [-0.65, -0.85], to: [-0.3, -0.15] }], closed: true, fill: { kind: 'linear', from: [0.2, -0.2], to: [-0.4, -1.45], stops: ['team', '#e8f5b8'] }, stroke: C.leafDark, width: 0.04 },
    { part: 'wingR', shape: 'line', from: [0.15, -0.25], to: [-0.3, -1.25], stroke: C.leafDark, width: 0.04 },
    // Tapered seed-pod fuselage
    { part: 'body', shape: 'ellipse', x: 0.08, y: 0, rx: 0.64, ry: 0.24, fill: 'team-dark', stroke: C.gold, width: 0.04 },
    { part: 'head', shape: 'poly', points: [[0.56, 0.16], [1.05, 0], [0.56, -0.16]], fill: C.gold },
  ],
  anim: {
    idle: [pulse('wingL', 1.2, 0.88), pulse('wingR', 1.2, 0.88), sway('tail', 1.4, 8)],
    move: [pulse('wingL', 0.34, 0.62), pulse('wingR', 0.34, 0.62), sway('tail', 0.4, 14)],
    attack: [lunge('head', 0.35, 0.22), pulse('wingL', 0.35, 1.12), pulse('wingR', 0.35, 1.12)],
  },
};

/** Lotus Airship: buoyant floating waterlily dirigible with sweeping lily-pad fins & nectar lantern. */
export const lotusPodArt: Sprite = {
  parts: [
    // Sweeping lily-pad side fins
    { part: 'padL', shape: 'ellipse', x: -0.1, y: 0.86, rx: 0.62, ry: 0.42, rotate: -14, fill: C.leaf, stroke: C.leafDark, width: 0.05 },
    { part: 'padR', shape: 'ellipse', x: -0.1, y: -0.86, rx: 0.62, ry: 0.42, rotate: 14, fill: C.leaf, stroke: C.leafDark, width: 0.05 },
    // Trailing root-cradle ribbons
    { part: 'ribbons', shape: 'line', from: [-0.75, 0.22], to: [-1.42, 0.35], stroke: C.vine, width: 0.07 },
    { part: 'ribbons', shape: 'line', from: [-0.75, -0.22], to: [-1.42, -0.35], stroke: C.vine, width: 0.07 },
    // Layered lotus petals forming an ovoid balloon hull
    { part: 'hull', shape: 'ellipse', x: 0.05, y: 0, rx: 0.96, ry: 0.68, fill: { kind: 'radial', x: 0.25, y: 0, r: 0.95, stops: [C.lotus, 'team'] }, stroke: 'team-dark', width: 0.06 },
    { part: 'hull', shape: 'ellipse', x: 0.12, y: 0, rx: 0.72, ry: 0.42, fill: 'team-light', stroke: C.petal, width: 0.04 },
    { part: 'hull', shape: 'line', from: [-0.85, 0], to: [0.95, 0], stroke: 'team-dark', width: 0.04 },
    // Glowing golden nectar lantern at the prow
    { part: 'lantern', shape: 'circle', x: 0.72, y: 0, r: 0.24, fill: { kind: 'radial', x: 0.72, y: 0, r: 0.24, stops: [C.white, C.gold] }, stroke: C.petal, width: 0.04 },
  ],
  anim: {
    idle: [pulse('hull', 2.4, 1.05), pulse('lantern', 1.6, 1.18), sway('ribbons', 2.2, 8)],
    move: [sway('padL', 0.8, 10), sway('padR', 0.8, -10), sway('ribbons', 0.7, 16)],
    attack: [pulse('lantern', 0.5, 1.35)],
  },
};

/** Lantern Glowcap: bioluminescent floating mushroom jellyfish with undulating glowing filaments. */
export const glowcapArt: Sprite = {
  parts: [
    { part: 'filL', shape: 'curve', start: [-0.2, 0.32], segments: [{ cp1: [-0.75, 0.68], cp2: [-1.05, 0.22], to: [-1.42, 0.45] }], stroke: C.spore, width: 0.06 },
    { part: 'filC', shape: 'curve', start: [-0.3, 0], segments: [{ cp1: [-0.8, 0.2], cp2: [-1.1, -0.2], to: [-1.48, 0] }], stroke: C.sporeGlow, width: 0.07 },
    { part: 'filR', shape: 'curve', start: [-0.2, -0.32], segments: [{ cp1: [-0.75, -0.68], cp2: [-1.05, -0.22], to: [-1.42, -0.45] }], stroke: C.spore, width: 0.06 },
    // Luminous mushroom bell dome
    { part: 'cap', shape: 'circle', x: 0.18, y: 0, r: 0.68, fill: { kind: 'radial', x: 0.28, y: 0, r: 0.68, stops: [C.sporeGlow, 'team'] }, stroke: 'team-dark', width: 0.05 },
    { part: 'cap', shape: 'circle', x: 0.28, y: 0, r: 0.34, fill: C.sporeGlow },
    { part: 'cap', shape: 'circle', x: -0.1, y: 0.34, r: 0.1, fill: C.white },
    { part: 'cap', shape: 'circle', x: -0.1, y: -0.34, r: 0.1, fill: C.white },
    { part: 'cap', shape: 'circle', x: 0.52, y: 0.24, r: 0.08, fill: C.white },
    { part: 'cap', shape: 'circle', x: 0.52, y: -0.24, r: 0.08, fill: C.white },
  ],
  anim: {
    idle: [pulse('cap', 1.8, 1.09), sway('filL', 1.6, 12), sway('filC', 1.4, -10), sway('filR', 1.6, -12)],
    move: [pulse('cap', 0.7, 1.12), sway('filL', 0.6, 20), sway('filC', 0.55, 18), sway('filR', 0.6, -20)],
    attack: [pulse('cap', 0.4, 1.25)],
  },
};

// ---------------------------------------------------------------------------
// Tier 3 unit sprites
// ---------------------------------------------------------------------------

/** Dire Snapdragon: soaring carnivorous orchid-wyvern with swept crimson petal wings & dragon jaws! */
export const snapdragonArt: Sprite = {
  parts: [
    // Whipping thorny dragon-vine tail
    { part: 'tail', shape: 'curve', start: [-0.45, 0], segments: [{ cp1: [-0.95, 0.3], cp2: [-1.2, -0.25], to: [-1.52, 0.05] }], stroke: C.vine, width: 0.14 },
    { part: 'tail', shape: 'poly', points: [[-1.35, 0.18], [-1.58, 0.05], [-1.35, -0.12]], fill: C.maw },
    // Massive swept bat-like veined orchid wings
    { part: 'wingL', shape: 'poly', points: [[0.35, 0.25], [0.55, 0.95], [0.15, 1.54], [-0.25, 1.38], [-0.45, 1.05], [-0.65, 0.72], [-0.35, 0.25]], fill: { kind: 'linear', from: [0.2, 0.25], to: [0, 1.52], stops: ['team', C.maw] }, stroke: C.mawDark, width: 0.05 },
    { part: 'wingL', shape: 'line', from: [0.25, 0.3], to: [0.12, 1.42], stroke: C.gold, width: 0.04 },
    { part: 'wingR', shape: 'poly', points: [[0.35, -0.25], [0.55, -0.95], [0.15, -1.54], [-0.25, -1.38], [-0.45, -1.05], [-0.65, -0.72], [-0.35, -0.25]], fill: { kind: 'linear', from: [0.2, -0.25], to: [0, -1.52], stops: ['team', C.maw] }, stroke: C.mawDark, width: 0.05 },
    { part: 'wingR', shape: 'line', from: [0.25, -0.3], to: [0.12, -1.42], stroke: C.gold, width: 0.04 },
    // Muscular floral torso
    { part: 'body', shape: 'ellipse', x: 0.02, y: 0, rx: 0.68, ry: 0.36, fill: 'team-dark', stroke: C.leafDark, width: 0.05 },
    // Dragon-snout snapdragon jaws
    { part: 'jawL', shape: 'poly', points: [[0.42, 0.05], [0.85, 0.42], [1.46, 0.18], [0.75, 0.14]], fill: C.petal, stroke: C.mawDark, width: 0.04 },
    { part: 'jawR', shape: 'poly', points: [[0.42, -0.05], [0.85, -0.42], [1.46, -0.18], [0.75, -0.14]], fill: C.petal, stroke: C.mawDark, width: 0.04 },
    { part: 'head', shape: 'circle', x: 0.68, y: 0, r: 0.24, fill: C.gold, stroke: C.mawDark, width: 0.04 },
  ],
  anim: {
    idle: [pulse('wingL', 1.5, 0.86), pulse('wingR', 1.5, 0.86), sway('tail', 1.6, 10)],
    move: [pulse('wingL', 0.48, 0.58), pulse('wingR', 0.48, 0.58), sway('tail', 0.5, 16)],
    attack: [
      track('jawL', 0.4, [{ t: 0, rotate: 0 }, { t: 0.35, rotate: 24 }, { t: 1, rotate: 0 }]),
      track('jawR', 0.4, [{ t: 0, rotate: 0 }, { t: 0.35, rotate: -24 }, { t: 1, rotate: 0 }]),
      lunge('head', 0.4, 0.22),
    ],
  },
};

/** Ironoak Colossus: broad-shouldered ancient oak golem with swinging timber club-arms & glowing heartwood! */
export const treantArt: Sprite = {
  parts: [
    // Heavy buttress root feet
    { part: 'roots', shape: 'poly', points: [[-0.4, 0.55], [-1.05, 0.95], [-0.85, 0.35]], fill: C.barkDark },
    { part: 'roots', shape: 'poly', points: [[-0.4, -0.55], [-1.05, -0.95], [-0.85, -0.35]], fill: C.barkDark },
    // Huge articulated oak-bough club arms
    { part: 'armL', shape: 'curve', start: [-0.05, 0.65], segments: [{ cp1: [0.45, 1.32], to: [1.18, 0.88] }], stroke: C.bark, width: 0.32 },
    { part: 'armL', shape: 'ellipse', x: 1.12, y: 0.82, rx: 0.34, ry: 0.24, rotate: -25, fill: C.barkLight, stroke: C.barkDark, width: 0.05 },
    { part: 'armL', shape: 'circle', x: 0.65, y: 1.08, r: 0.22, fill: C.leaf },
    { part: 'armR', shape: 'curve', start: [-0.05, -0.65], segments: [{ cp1: [0.45, -1.32], to: [1.18, -0.88] }], stroke: C.bark, width: 0.32 },
    { part: 'armR', shape: 'ellipse', x: 1.12, y: -0.82, rx: 0.34, ry: 0.24, rotate: 25, fill: C.barkLight, stroke: C.barkDark, width: 0.05 },
    { part: 'armR', shape: 'circle', x: 0.65, y: -1.08, r: 0.22, fill: C.leaf },
    // Broad gnarled oak trunk & canopy shoulders
    { part: 'body', shape: 'ellipse', x: -0.06, y: 0, rx: 0.78, ry: 0.9, fill: { kind: 'radial', x: 0.1, y: 0, r: 0.9, stops: [C.barkLight, C.barkDark] }, stroke: C.barkDark, width: 0.07 },
    { part: 'canopy', shape: 'circle', x: -0.42, y: 0.56, r: 0.42, fill: C.leaf, stroke: C.leafDark, width: 0.05 },
    { part: 'canopy', shape: 'circle', x: -0.42, y: -0.56, r: 0.42, fill: C.leaf, stroke: C.leafDark, width: 0.05 },
    { part: 'canopy', shape: 'circle', x: -0.55, y: 0, r: 0.48, fill: 'team', stroke: C.leafDark, width: 0.05 },
    // Glowing amber heartwood brow & eyes
    { part: 'head', shape: 'circle', x: 0.26, y: 0, r: 0.38, fill: 'team-dark', stroke: C.barkDark, width: 0.05 },
    { part: 'head', shape: 'circle', x: 0.46, y: 0.15, r: 0.09, fill: C.acidGlow },
    { part: 'head', shape: 'circle', x: 0.46, y: -0.15, r: 0.09, fill: C.acidGlow },
  ],
  anim: {
    idle: [pulse('canopy', 2.6, 1.05), sway('armL', 2.4, 5), sway('armR', 2.4, -5)],
    move: [sway('body', 0.7, 7), lunge('armL', 0.7, 0.16), recoil('armR', 0.7, -0.16)],
    attack: [
      track('armL', 0.55, [{ t: 0, rotate: -15 }, { t: 0.32, rotate: 32 }, { t: 1, rotate: -15 }]),
      track('armR', 0.55, [{ t: 0, rotate: 15 }, { t: 0.65, rotate: -32 }, { t: 1, rotate: 15 }]),
      lunge('head', 0.55, 0.16),
    ],
  },
};

/** Sovereign Worldbloom: floating biosphere canopy island trailing aerial vines & solar crown! */
export const worldbloomArt: Sprite = {
  parts: [
    // Trailing aerial root-curtains
    { part: 'vines', shape: 'line', from: [-0.8, 0.55], to: [-1.52, 0.72], stroke: C.vine, width: 0.07 },
    { part: 'vines', shape: 'line', from: [-0.9, 0], to: [-1.56, 0], stroke: C.vine, width: 0.09 },
    { part: 'vines', shape: 'line', from: [-0.8, -0.55], to: [-1.52, -0.72], stroke: C.vine, width: 0.07 },
    // Outer ring of colossal floating boughs & petals
    { part: 'canopy', shape: 'circle', x: 0, y: 0, r: 1.32, fill: C.leafDark, stroke: C.barkDark, width: 0.07 },
    ...Array.from({ length: 8 }, (_, i): Shape => {
      const a = (i / 8) * Math.PI * 2;
      return {
        part: 'petals', shape: 'ellipse',
        x: r2(Math.cos(a) * 0.92), y: r2(Math.sin(a) * 0.92),
        rx: 0.54, ry: 0.28, rotate: Math.round((a * 180) / Math.PI),
        fill: i % 2 === 0 ? 'team' : C.leafBright, stroke: C.leafDark, width: 0.04,
      };
    }),
    // Inner terraced golden heartwood citadel
    { part: 'core', shape: 'circle', x: 0, y: 0, r: 0.76, fill: { kind: 'radial', x: 0.1, y: 0, r: 0.76, stops: ['team-light', 'team-dark'] }, stroke: C.gold, width: 0.07 },
    { part: 'crown', shape: 'poly', points: [[0.58, 0], [0.22, 0.22], [0, 0.58], [-0.22, 0.22], [-0.58, 0], [-0.22, -0.22], [0, -0.58], [0.22, -0.22]], fill: C.gold, stroke: C.white, width: 0.03 },
    { part: 'crown', shape: 'circle', x: 0, y: 0, r: 0.22, fill: C.white },
    // Orbiting luminous spore-moons
    { part: 'orbit', shape: 'circle', x: 1.36, y: 0, r: 0.14, fill: C.sporeGlow, stroke: C.gold, width: 0.03 },
    { part: 'orbit', shape: 'circle', x: -0.68, y: 1.18, r: 0.14, fill: C.sporeGlow, stroke: C.gold, width: 0.03 },
    { part: 'orbit', shape: 'circle', x: -0.68, y: -1.18, r: 0.14, fill: C.sporeGlow, stroke: C.gold, width: 0.03 },
  ],
  anim: {
    idle: [
      track('orbit', 6, [{ t: 0, rotate: 0 }, { t: 0.5, rotate: 180 }, { t: 1, rotate: 360 }]),
      sway('petals', 4, 8),
      pulse('crown', 1.8, 1.18),
      sway('vines', 2.4, 8),
    ],
    move: [
      track('orbit', 3, [{ t: 0, rotate: 0 }, { t: 0.5, rotate: 180 }, { t: 1, rotate: 360 }]),
      sway('vines', 0.9, 16),
      pulse('crown', 1.2, 1.15),
    ],
    attack: [pulse('crown', 0.45, 1.38), pulse('core', 0.45, 1.12)],
  },
};

// ---------------------------------------------------------------------------
// Sounds: organic rustles, snaps, acid hisses, shriek chimes and timber booms.
// ---------------------------------------------------------------------------

export const rustle = (f: number): Sound => [
  { wave: 'noise', duration: 0.14, gain: 0.28, filter: { type: 'bandpass', freq: f } },
  { wave: 'triangle', freq: [f * 0.4, f * 0.6], duration: 0.08, gain: 0.22 },
];
export const snap = (f: number): Sound => [
  { wave: 'noise', duration: 0.08, gain: 0.4, filter: { type: 'highpass', freq: f } },
  { wave: 'saw', freq: [f * 0.7, f * 0.25], duration: 0.12, gain: 0.3, filter: { type: 'lowpass', freq: f * 1.5 } },
];
export const hiss = (f: number): Sound => [
  { wave: 'noise', duration: 0.28, gain: 0.35, filter: { type: 'bandpass', freq: f } },
  { wave: 'sine', freq: [f * 0.45, f * 0.18], duration: 0.25, gain: 0.28 },
];
export const pop = (f: number): Sound => [
  { wave: 'sine', freq: [f, f * 0.25], duration: 0.25, gain: 0.5 },
  { wave: 'noise', duration: 0.3, gain: 0.4, filter: { type: 'lowpass', freq: 1000 } },
];
export const shriek = (f: number): Sound => [
  { wave: 'saw', freq: [f, f * 1.45], duration: 0.32, attack: 0.04, gain: 0.28, filter: { type: 'bandpass', freq: f * 1.6 } },
  { wave: 'sine', freq: [f * 1.5, f * 0.9], duration: 0.36, delay: 0.08, gain: 0.25 },
];
export const chime = (f: number): Sound => [
  { wave: 'sine', freq: [f, f * 1.15], duration: 0.25, attack: 0.04, gain: 0.35 },
  { wave: 'triangle', freq: [f * 1.5, f * 1.3], duration: 0.3, delay: 0.12, gain: 0.25 },
];
export const timberBoom = (f: number): Sound => [
  { wave: 'sine', freq: [f, f * 0.55], duration: 0.55, attack: 0.04, gain: 0.6 },
  { wave: 'triangle', freq: [f * 1.8, f * 0.9], duration: 0.45, gain: 0.28 },
  { wave: 'noise', duration: 0.25, gain: 0.2, filter: { type: 'lowpass', freq: 380 } },
];
export const witherDeath = (f: number): Sound => [
  { wave: 'noise', duration: 0.35, gain: 0.3, filter: { type: 'bandpass', freq: f } },
  { wave: 'triangle', freq: [f * 0.5, f * 0.15], duration: 0.4, gain: 0.3 },
];

export const voice = (attack: Sound, death: Sound, ready: Sound, ability?: Record<string, Sound>): Sounds =>
  ability ? { attack, death, ready, ability } : { attack, death, ready };

// ---------------------------------------------------------------------------
// Buildings: living root beds, canopies and seed pods on spreading moss.
// ---------------------------------------------------------------------------

const BARK: Color = '#4f3b26';
const MOSS: Color = '#2f6a2e';

/** A round root-ringed living bed with team-coloured heartwood. */
export function rootBed(r: number, extra: Shape[] = []): Shape[] {
  const rr = Math.min(r, 1.5);
  return [
    { part: 'roots', shape: 'circle', x: 0, y: 0, r: rr, fill: MOSS, stroke: BARK, width: 0.08 },
    { part: 'roots', shape: 'line', from: [r2(-rr * 0.95), 0], to: [r2(rr * 0.95), 0], stroke: BARK, width: 0.07 },
    { part: 'roots', shape: 'line', from: [0, r2(-rr * 0.95)], to: [0, r2(rr * 0.95)], stroke: BARK, width: 0.07 },
    { part: 'heart', shape: 'circle', x: 0, y: 0, r: r2(rr * 0.65), fill: 'team-dark', stroke: 'team', width: 0.06 },
    ...extra,
  ];
}

/** Cluster of glowing seed pods at (x, y). */
export const pods = (x: number, y: number, s = 1): Shape[] => [
  { part: 'pods', shape: 'ellipse', x: r2(x - 0.2 * s), y: r2(y + 0.12 * s), rx: r2(0.18 * s), ry: r2(0.13 * s), rotate: 20, fill: '#b8e868', stroke: '#3c6a20', width: 0.02 },
  { part: 'pods', shape: 'ellipse', x: r2(x + 0.18 * s), y: r2(y + 0.1 * s), rx: r2(0.18 * s), ry: r2(0.13 * s), rotate: -15, fill: 'team-light', stroke: '#3c6a20', width: 0.02 },
  { part: 'pods', shape: 'ellipse', x: r2(x), y: r2(y - 0.18 * s), rx: r2(0.17 * s), ry: r2(0.13 * s), rotate: 80, fill: '#d8f290', stroke: '#3c6a20', width: 0.02 },
];

export const buildingSounds = (f: number): Sounds => ({
  ready: rustle(f),
  death: [{ wave: 'noise', duration: 0.7, gain: 0.45, filter: { type: 'lowpass', freq: 550 } }, ...witherDeath(f)],
});
