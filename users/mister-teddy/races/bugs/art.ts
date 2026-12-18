// Handcrafted insectoid sprites and synth sounds for the Bugs swarm.
// Every bug has segmented chitin, articulated legs/wings/mandibles, facing +x within radius 1.6.
import type { Color, Shape, Sound, Sounds, TopSprite, Track } from '@slopwar/api';

const C = {
  chitin: '#342438',
  chitinLight: '#5a3d61',
  chitinDark: '#1c1220',
  amber: '#d99a32',
  amberGlow: '#ffd466',
  acid: '#a6f042',
  acidGlow: '#dcff80',
  wing: '#dcebf2aa',
  wingEdge: '#89a8b8',
  grub: '#d8cfa8',
  grubDark: '#9e926a',
  waspYellow: '#f2c430',
  eye: '#e83848',
  dark: '#141016',
  fire: '#96ffd8',
} as const;

const r2 = (v: number) => Math.round(v * 100) / 100;
const track = (part: string, period: number, keys: Track['keys']): Track => ({ part, period, keys });
export const sway = (part: string, period = 1.6, deg = 10): Track =>
  track(part, period, [{ t: 0, rotate: -deg }, { t: 0.5, rotate: deg }, { t: 1, rotate: -deg }]);
export const bob = (part: string, period = 0.5, dy = 0.05): Track =>
  track(part, period, [{ t: 0, dy: 0 }, { t: 0.5, dy }, { t: 1, dy: 0 }]);
export const pulse = (part: string, period = 1.6, s = 1.08): Track =>
  track(part, period, [{ t: 0, scale: 1 }, { t: 0.5, scale: s }, { t: 1, scale: 1 }]);
export const lunge = (part: string, period = 0.3, dx = 0.24): Track =>
  track(part, period, [{ t: 0, dx: 0 }, { t: 0.28, dx }, { t: 1, dx: 0 }]);
export const recoil = (part: string, period = 0.35, dx = -0.15): Track =>
  track(part, period, [{ t: 0, dx: 0 }, { t: 0.22, dx }, { t: 1, dx: 0 }]);

const legs6 = (spanY = 0.72, stroke: Color = C.chitinDark, w = 0.07): Shape[] => [
  { part: 'legs', shape: 'line', from: [-0.35, 0.2], to: [-0.62, spanY], stroke, width: w },
  { part: 'legs', shape: 'line', from: [0, 0.24], to: [0.05, spanY * 1.05], stroke, width: w },
  { part: 'legs', shape: 'line', from: [0.3, 0.2], to: [0.55, spanY * 0.9], stroke, width: w },
  { part: 'legs', shape: 'line', from: [-0.35, -0.2], to: [-0.62, -spanY], stroke, width: w },
  { part: 'legs', shape: 'line', from: [0, -0.24], to: [0.05, -spanY * 1.05], stroke, width: w },
  { part: 'legs', shape: 'line', from: [0.3, -0.2], to: [0.55, -spanY * 0.9], stroke, width: w },
];

// ---------------------------------------------------------------------------
// Tier 1 bugs
// ---------------------------------------------------------------------------

/** Worker Grub: plump segmented hive larva with antennae and tiny nippers. */
export const grubArt: TopSprite = {
  parts: [
    ...legs6(0.55, C.grubDark, 0.06),
    { part: 'tail', shape: 'ellipse', x: -0.58, y: 0, rx: 0.36, ry: 0.26, fill: C.grubDark, stroke: C.chitinDark, width: 0.04 },
    { part: 'body', shape: 'ellipse', x: -0.1, y: 0, rx: 0.5, ry: 0.36, fill: C.grub, stroke: C.chitinDark, width: 0.04 },
    { part: 'body', shape: 'ellipse', x: -0.1, y: 0, rx: 0.28, ry: 0.24, fill: 'team' },
    { part: 'head', shape: 'circle', x: 0.45, y: 0, r: 0.28, fill: 'team-dark', stroke: C.chitinDark, width: 0.04 },
    { part: 'head', shape: 'line', from: [0.64, 0.14], to: [0.95, 0.32], stroke: C.amber, width: 0.05 },
    { part: 'head', shape: 'line', from: [0.64, -0.14], to: [0.95, -0.32], stroke: C.amber, width: 0.05 },
    { part: 'head', shape: 'circle', x: 0.56, y: 0.14, r: 0.06, fill: C.eye },
    { part: 'head', shape: 'circle', x: 0.56, y: -0.14, r: 0.06, fill: C.eye },
  ],
  anim: {
    idle: [pulse('body', 1.6, 1.06), sway('tail', 1.8, 8)],
    move: [sway('legs', 0.3, 18), bob('tail', 0.35, 0.05), bob('body', 0.35, -0.03)],
    attack: [lunge('head', 0.35, 0.22)],
  },
};

/** Scythe Mantid: sleek praying-mantis runner with serrated raptorial scythes. */
export const mantidArt: TopSprite = {
  parts: [
    ...legs6(0.76, C.chitin, 0.07),
    { part: 'abdomen', shape: 'ellipse', x: -0.58, y: 0, rx: 0.54, ry: 0.26, fill: 'team-dark', stroke: C.chitinDark, width: 0.04 },
    { part: 'body', shape: 'ellipse', x: 0.04, y: 0, rx: 0.4, ry: 0.22, fill: 'team', stroke: C.chitinDark, width: 0.04 },
    { part: 'scytheL', shape: 'curve', start: [0.25, 0.15], segments: [{ cp1: [0.75, 0.65], to: [1.18, 0.22] }], stroke: C.amber, width: 0.12 },
    { part: 'scytheR', shape: 'curve', start: [0.25, -0.15], segments: [{ cp1: [0.75, -0.65], to: [1.18, -0.22] }], stroke: C.amber, width: 0.12 },
    { part: 'head', shape: 'poly', points: [[0.32, 0.22], [0.72, 0], [0.32, -0.22]], fill: 'team-light', stroke: C.chitinDark, width: 0.04 },
    { part: 'head', shape: 'circle', x: 0.5, y: 0.14, r: 0.07, fill: C.eye },
    { part: 'head', shape: 'circle', x: 0.5, y: -0.14, r: 0.07, fill: C.eye },
  ],
  anim: {
    idle: [sway('scytheL', 1.4, 8), sway('scytheR', 1.4, -8), sway('abdomen', 1.6, 5)],
    move: [sway('legs', 0.22, 22), sway('abdomen', 0.25, 10)],
    attack: [
      track('scytheL', 0.28, [{ t: 0, rotate: 18 }, { t: 0.35, rotate: -26 }, { t: 1, rotate: 18 }]),
      track('scytheR', 0.28, [{ t: 0, rotate: -18 }, { t: 0.35, rotate: 26 }, { t: 1, rotate: -18 }]),
      lunge('head', 0.28, 0.18),
    ],
  },
};

/** Bombardier Beetle: bloated rolling beetle with glowing volatile acid abdomen. */
export const bombardierArt: TopSprite = {
  parts: [
    ...legs6(0.74, C.chitinDark, 0.07),
    { part: 'sac', shape: 'circle', x: -0.18, y: 0, r: 0.72, fill: { kind: 'radial', x: -0.1, y: -0.1, r: 0.75, stops: [C.acidGlow, '#4f9c18'] }, stroke: C.chitinDark, width: 0.06 },
    { part: 'sac', shape: 'ellipse', x: -0.22, y: 0.34, rx: 0.36, ry: 0.18, rotate: 18, fill: 'team-dark' },
    { part: 'sac', shape: 'ellipse', x: -0.22, y: -0.34, rx: 0.36, ry: 0.18, rotate: -18, fill: 'team-dark' },
    { part: 'head', shape: 'ellipse', x: 0.58, y: 0, rx: 0.28, ry: 0.3, fill: 'team', stroke: C.chitinDark, width: 0.05 },
    { part: 'head', shape: 'circle', x: 0.68, y: 0.14, r: 0.06, fill: C.eye },
    { part: 'head', shape: 'circle', x: 0.68, y: -0.14, r: 0.06, fill: C.eye },
  ],
  anim: {
    idle: [pulse('sac', 0.9, 1.1)],
    move: [sway('sac', 0.3, 12), sway('legs', 0.28, 18)],
    attack: [pulse('sac', 0.25, 1.48)],
  },
};

/** Acid Termite: crested soldier termite with swollen venom-gland brow and pincers. */
export const spitterArt: TopSprite = {
  parts: [
    ...legs6(0.76, C.chitin, 0.08),
    { part: 'abdomen', shape: 'ellipse', x: -0.62, y: 0, rx: 0.52, ry: 0.36, fill: 'team-dark', stroke: C.chitinDark, width: 0.05 },
    { part: 'abdomen', shape: 'line', from: [-0.82, -0.3], to: [-0.82, 0.3], stroke: C.amber, width: 0.05 },
    { part: 'abdomen', shape: 'line', from: [-0.52, -0.34], to: [-0.52, 0.34], stroke: C.amber, width: 0.05 },
    { part: 'body', shape: 'ellipse', x: 0.02, y: 0, rx: 0.42, ry: 0.32, fill: 'team', stroke: C.chitinDark, width: 0.05 },
    { part: 'head', shape: 'ellipse', x: 0.54, y: 0, rx: 0.38, ry: 0.34, fill: { kind: 'radial', x: 0.6, y: 0, r: 0.4, stops: [C.acid, 'team-dark'] }, stroke: C.chitinDark, width: 0.05 },
    { part: 'head', shape: 'poly', points: [[0.84, 0.14], [1.22, 0.04], [0.84, -0.02]], fill: C.amber },
    { part: 'head', shape: 'poly', points: [[0.84, -0.14], [1.22, -0.04], [0.84, 0.02]], fill: C.amber },
  ],
  anim: {
    idle: [pulse('head', 1.8, 1.07), sway('abdomen', 2.0, 5)],
    move: [sway('legs', 0.32, 18), bob('abdomen', 0.36, 0.04)],
    attack: [lunge('head', 0.3, 0.2), recoil('body', 0.3, -0.08)],
  },
};

// ---------------------------------------------------------------------------
// Tier 2 bugs
// ---------------------------------------------------------------------------

/** Armored Scarab: heavy plated beetle with curved horn and acid-spitting jaws. */
export const scarabArt: TopSprite = {
  parts: [
    ...legs6(0.95, C.chitinDark, 0.11),
    { part: 'shell', shape: 'ellipse', x: -0.15, y: 0, rx: 0.85, ry: 0.66, fill: { kind: 'radial', x: 0.05, y: 0, r: 0.85, stops: ['team', C.chitinDark] }, stroke: C.amber, width: 0.06 },
    { part: 'shell', shape: 'line', from: [-0.95, 0], to: [0.45, 0], stroke: C.chitinDark, width: 0.07 },
    { part: 'head', shape: 'ellipse', x: 0.64, y: 0, rx: 0.36, ry: 0.42, fill: 'team-dark', stroke: C.chitinDark, width: 0.05 },
    { part: 'horn', shape: 'poly', points: [[0.82, 0.22], [1.34, 0.36], [1.05, 0.12], [1.05, -0.12], [1.34, -0.36], [0.82, -0.22]], fill: C.amber, stroke: C.chitinDark, width: 0.04 },
    { part: 'head', shape: 'circle', x: 0.82, y: 0, r: 0.14, fill: C.acidGlow },
  ],
  anim: {
    idle: [sway('horn', 2.2, 5), pulse('shell', 2.4, 1.03)],
    move: [sway('legs', 0.42, 16), bob('shell', 0.42, 0.03)],
    attack: [lunge('horn', 0.4, 0.22), lunge('head', 0.4, 0.18)],
  },
};

/** Burrowing Antlion: flat armored sand-predator with giant serrated sickle mandibles. */
export const antlionArt: TopSprite = {
  parts: [
    ...legs6(0.95, C.chitin, 0.09),
    { part: 'body', shape: 'ellipse', x: -0.22, y: 0, rx: 0.78, ry: 0.62, fill: 'team-dark', stroke: C.chitinDark, width: 0.06 },
    { part: 'body', shape: 'poly', points: [[0.35, 0], [-0.2, 0.42], [-0.85, 0], [-0.2, -0.42]], fill: 'team' },
    { part: 'jawL', shape: 'curve', start: [0.42, 0.24], segments: [{ cp1: [1.0, 0.68], to: [1.38, 0.14] }], stroke: C.amber, width: 0.16 },
    { part: 'jawR', shape: 'curve', start: [0.42, -0.24], segments: [{ cp1: [1.0, -0.68], to: [1.38, -0.14] }], stroke: C.amber, width: 0.16 },
    { part: 'head', shape: 'circle', x: 0.48, y: 0, r: 0.28, fill: C.chitinLight, stroke: C.chitinDark, width: 0.04 },
    { part: 'head', shape: 'circle', x: 0.6, y: 0.14, r: 0.06, fill: C.eye },
    { part: 'head', shape: 'circle', x: 0.6, y: -0.14, r: 0.06, fill: C.eye },
  ],
  anim: {
    idle: [sway('jawL', 1.8, 6), sway('jawR', 1.8, -6)],
    move: [sway('legs', 0.35, 18), bob('body', 0.4, 0.04)],
    attack: [lunge('jawL', 0.3, 0.2), lunge('jawR', 0.3, 0.2)],
  },
};

export const antlionBurrowedArt: TopSprite = {
  parts: [
    { part: 'pit', shape: 'circle', x: 0, y: 0, r: 1.15, fill: '#3d2d20aa', stroke: C.chitinDark, width: 0.08 },
    { part: 'pit', shape: 'circle', x: 0, y: 0, r: 0.65, stroke: C.amber, width: 0.06 },
    { part: 'spines', shape: 'poly', points: [[0.4, 0.2], [1.28, 0.32], [0.65, 0], [1.28, -0.32], [0.4, -0.2]], fill: 'team', stroke: C.amber, width: 0.04 },
  ],
  anim: {
    idle: [pulse('pit', 2.4, 1.05)],
    attack: [lunge('spines', 0.26, 0.35)],
  },
};

/** Brood Cicada: wide-eyed sonic caster with veined gossamer wings & glowing spore sac. */
export const cicadaArt: TopSprite = {
  parts: [
    { part: 'wingL', shape: 'ellipse', x: -0.25, y: 0.56, rx: 0.82, ry: 0.3, rotate: 22, fill: C.wing, stroke: C.wingEdge, width: 0.04 },
    { part: 'wingR', shape: 'ellipse', x: -0.25, y: -0.56, rx: 0.82, ry: 0.3, rotate: -22, fill: C.wing, stroke: C.wingEdge, width: 0.04 },
    { part: 'sac', shape: 'ellipse', x: -0.36, y: 0, rx: 0.62, ry: 0.42, fill: { kind: 'radial', x: -0.3, y: 0, r: 0.62, stops: [C.acidGlow, 'team-dark'] }, stroke: C.chitinDark, width: 0.05 },
    { part: 'body', shape: 'ellipse', x: 0.28, y: 0, rx: 0.42, ry: 0.38, fill: 'team', stroke: C.chitinDark, width: 0.05 },
    { part: 'body', shape: 'circle', x: 0.52, y: 0.28, r: 0.14, fill: C.eye, stroke: C.chitinDark, width: 0.03 },
    { part: 'body', shape: 'circle', x: 0.52, y: -0.28, r: 0.14, fill: C.eye, stroke: C.chitinDark, width: 0.03 },
  ],
  anim: {
    idle: [pulse('sac', 1.4, 1.12), sway('wingL', 0.4, 5), sway('wingR', 0.4, -5)],
    move: [sway('wingL', 0.16, 12), sway('wingR', 0.16, -12), pulse('sac', 0.8, 1.08)],
    attack: [pulse('sac', 0.35, 1.32), lunge('body', 0.35, 0.16)],
  },
};

/** Glaive Wasp: banded yellow-and-team hornet with rapid buzzing wings and stinger tail. */
export const waspArt: TopSprite = {
  parts: [
    { part: 'wingL', shape: 'ellipse', x: -0.05, y: 0.82, rx: 0.36, ry: 0.72, rotate: -18, fill: C.wing, stroke: C.wingEdge, width: 0.04 },
    { part: 'wingR', shape: 'ellipse', x: -0.05, y: -0.82, rx: 0.36, ry: 0.72, rotate: 18, fill: C.wing, stroke: C.wingEdge, width: 0.04 },
    { part: 'tail', shape: 'ellipse', x: -0.62, y: 0, rx: 0.56, ry: 0.28, fill: C.waspYellow, stroke: C.dark, width: 0.05 },
    { part: 'tail', shape: 'line', from: [-0.88, -0.22], to: [-0.88, 0.22], stroke: C.dark, width: 0.1 },
    { part: 'tail', shape: 'line', from: [-0.56, -0.26], to: [-0.56, 0.26], stroke: C.dark, width: 0.1 },
    { part: 'tail', shape: 'poly', points: [[-1.12, 0.08], [-1.48, 0], [-1.12, -0.08]], fill: C.dark },
    { part: 'body', shape: 'ellipse', x: 0.14, y: 0, rx: 0.38, ry: 0.28, fill: 'team', stroke: C.dark, width: 0.05 },
    { part: 'head', shape: 'circle', x: 0.62, y: 0, r: 0.24, fill: 'team-dark', stroke: C.dark, width: 0.04 },
    { part: 'head', shape: 'circle', x: 0.68, y: 0.14, r: 0.08, fill: C.eye },
    { part: 'head', shape: 'circle', x: 0.68, y: -0.14, r: 0.08, fill: C.eye },
  ],
  anim: {
    idle: [pulse('wingL', 0.2, 0.72), pulse('wingR', 0.2, 0.72), sway('tail', 1.2, 6)],
    move: [pulse('wingL', 0.12, 0.55), pulse('wingR', 0.12, 0.55), sway('tail', 0.4, 12)],
    attack: [lunge('head', 0.3, 0.2), sway('tail', 0.3, 18)],
  },
};

/** Balloon Beetle: huge open-elytra flying beetle ferrying ground troops. */
export const juneBugArt: TopSprite = {
  parts: [
    { part: 'wingL', shape: 'ellipse', x: -0.1, y: 0.92, rx: 0.68, ry: 0.46, rotate: -15, fill: C.wing, stroke: C.wingEdge, width: 0.04 },
    { part: 'wingR', shape: 'ellipse', x: -0.1, y: -0.92, rx: 0.68, ry: 0.46, rotate: 15, fill: C.wing, stroke: C.wingEdge, width: 0.04 },
    { part: 'shellL', shape: 'ellipse', x: -0.2, y: 0.5, rx: 0.72, ry: 0.32, rotate: 24, fill: 'team', stroke: C.chitinDark, width: 0.05 },
    { part: 'shellR', shape: 'ellipse', x: -0.2, y: -0.5, rx: 0.72, ry: 0.32, rotate: -24, fill: 'team', stroke: C.chitinDark, width: 0.05 },
    { part: 'body', shape: 'ellipse', x: 0.05, y: 0, rx: 0.78, ry: 0.5, fill: 'team-dark', stroke: C.amber, width: 0.05 },
    { part: 'head', shape: 'circle', x: 0.85, y: 0, r: 0.28, fill: C.chitin, stroke: C.chitinDark, width: 0.04 },
  ],
  anim: {
    idle: [pulse('wingL', 0.35, 0.78), pulse('wingR', 0.35, 0.78)],
    move: [pulse('wingL', 0.2, 0.6), pulse('wingR', 0.2, 0.6), bob('body', 0.6, 0.04)],
    attack: [pulse('body', 0.5, 1.08)],
  },
};

/** Lantern Firefly: glowing-abdomen night beetle detector. */
export const fireflyArt: TopSprite = {
  parts: [
    { part: 'wingL', shape: 'ellipse', x: 0.02, y: 0.65, rx: 0.32, ry: 0.58, rotate: -15, fill: C.wing, stroke: C.wingEdge, width: 0.04 },
    { part: 'wingR', shape: 'ellipse', x: 0.02, y: -0.65, rx: 0.32, ry: 0.58, rotate: 15, fill: C.wing, stroke: C.wingEdge, width: 0.04 },
    { part: 'lantern', shape: 'ellipse', x: -0.58, y: 0, rx: 0.48, ry: 0.34, fill: { kind: 'radial', x: -0.62, y: 0, r: 0.5, stops: ['#ffffff', C.fire] }, stroke: C.amber, width: 0.04 },
    { part: 'body', shape: 'ellipse', x: 0.16, y: 0, rx: 0.38, ry: 0.26, fill: 'team', stroke: C.dark, width: 0.04 },
    { part: 'head', shape: 'circle', x: 0.6, y: 0, r: 0.2, fill: 'team-dark' },
  ],
  anim: {
    idle: [pulse('lantern', 1.4, 1.2), pulse('wingL', 0.25, 0.75), pulse('wingR', 0.25, 0.75)],
    move: [pulse('lantern', 0.9, 1.24), pulse('wingL', 0.14, 0.55), pulse('wingR', 0.14, 0.55)],
    attack: [pulse('lantern', 0.4, 1.38)],
  },
};

// ---------------------------------------------------------------------------
// Tier 3 bugs
// ---------------------------------------------------------------------------

/** Dread Dragonfly: colossal four-winged hunter with long iridescent tail. */
export const dragonflyArt: TopSprite = {
  parts: [
    // Four long swept veined dragonfly wings
    { part: 'wingL', shape: 'ellipse', x: 0.15, y: 0.9, rx: 0.28, ry: 0.68, rotate: -8, fill: { kind: 'linear', from: [0.15, 0.25], to: [0.15, 1.56], stops: ['team', C.wing] }, stroke: C.chitinDark, width: 0.04 },
    { part: 'wingL', shape: 'ellipse', x: -0.28, y: 0.84, rx: 0.26, ry: 0.62, rotate: 12, fill: { kind: 'linear', from: [-0.28, 0.25], to: [-0.28, 1.45], stops: ['team-light', C.wing] }, stroke: C.chitinDark, width: 0.04 },
    { part: 'wingR', shape: 'ellipse', x: 0.15, y: -0.9, rx: 0.28, ry: 0.68, rotate: 8, fill: { kind: 'linear', from: [0.15, -0.25], to: [0.15, -1.56], stops: ['team', C.wing] }, stroke: C.chitinDark, width: 0.04 },
    { part: 'wingR', shape: 'ellipse', x: -0.28, y: -0.84, rx: 0.26, ry: 0.62, rotate: -12, fill: { kind: 'linear', from: [-0.28, -0.25], to: [-0.28, -1.45], stops: ['team-light', C.wing] }, stroke: C.chitinDark, width: 0.04 },
    // Long segmented tail
    { part: 'tail', shape: 'rect', x: -1.45, y: -0.12, w: 1.15, h: 0.24, round: 0.4, fill: 'team-dark', stroke: C.chitinDark, width: 0.04 },
    { part: 'tail', shape: 'line', from: [-1.15, -0.12], to: [-1.15, 0.12], stroke: C.amber, width: 0.05 },
    { part: 'tail', shape: 'line', from: [-0.75, -0.12], to: [-0.75, 0.12], stroke: C.amber, width: 0.05 },
    // Armored thorax & giant compound eyes
    { part: 'body', shape: 'ellipse', x: 0.08, y: 0, rx: 0.56, ry: 0.34, fill: 'team', stroke: C.chitinDark, width: 0.05 },
    { part: 'head', shape: 'circle', x: 0.72, y: 0, r: 0.32, fill: C.chitin, stroke: C.chitinDark, width: 0.05 },
    { part: 'head', shape: 'circle', x: 0.84, y: 0.2, r: 0.15, fill: C.eye },
    { part: 'head', shape: 'circle', x: 0.84, y: -0.2, r: 0.15, fill: C.eye },
  ],
  anim: {
    idle: [pulse('wingL', 0.24, 0.8), pulse('wingR', 0.24, 0.8), sway('tail', 1.6, 5)],
    move: [pulse('wingL', 0.14, 0.6), pulse('wingR', 0.14, 0.6), sway('tail', 0.5, 10)],
    attack: [lunge('head', 0.35, 0.24), pulse('wingL', 0.35, 1.1), pulse('wingR', 0.35, 1.1)],
  },
};

/** Goliath Rhino Beetle: colossal armored tank with huge sweeping crescent horn! */
export const rhinoArt: TopSprite = {
  parts: [
    ...legs6(1.22, C.chitinDark, 0.16),
    { part: 'shell', shape: 'ellipse', x: -0.25, y: 0, rx: 1.0, ry: 0.86, fill: { kind: 'radial', x: 0, y: 0, r: 1.0, stops: ['team', C.chitinDark] }, stroke: C.chitinDark, width: 0.08 },
    { part: 'shell', shape: 'line', from: [-1.2, 0], to: [0.45, 0], stroke: C.chitinDark, width: 0.09 },
    { part: 'shell', shape: 'ellipse', x: 0.35, y: 0, rx: 0.48, ry: 0.68, fill: 'team-dark', stroke: C.amber, width: 0.06 },
    // Colossal rhinoceros horn & twin side tusks
    { part: 'horn', shape: 'poly', points: [[0.58, 0.24], [1.56, 0.12], [1.56, -0.12], [0.58, -0.24]], fill: C.amber, stroke: C.chitinDark, width: 0.06 },
    { part: 'horn', shape: 'poly', points: [[0.62, 0.42], [1.28, 0.68], [0.95, 0.26]], fill: C.amberGlow, stroke: C.chitinDark, width: 0.04 },
    { part: 'horn', shape: 'poly', points: [[0.62, -0.42], [1.28, -0.68], [0.95, -0.26]], fill: C.amberGlow, stroke: C.chitinDark, width: 0.04 },
  ],
  anim: {
    idle: [sway('horn', 2.4, 5), pulse('shell', 2.4, 1.03)],
    move: [sway('legs', 0.55, 16), bob('shell', 0.55, 0.04)],
    attack: [lunge('horn', 0.48, 0.28), sway('horn', 0.48, 16)],
  },
};

/** Sovereign Hive Moth (Flagship): colossal giant Saturniid moth with glowing eyespot wings! */
export const mothQueenArt: TopSprite = {
  parts: [
    // Giant sculpted Saturniid moth wings with glowing eyespots
    { part: 'wingL', shape: 'curve', start: [0.4, 0.2], segments: [{ cp1: [0.75, 1.35], cp2: [-0.2, 1.58], to: [-0.75, 1.42] }, { cp1: [-1.25, 0.95], to: [-0.5, 0.2] }], closed: true, fill: { kind: 'radial', x: -0.15, y: 0.85, r: 0.95, stops: ['team', C.chitinDark] }, stroke: C.amber, width: 0.06 },
    { part: 'wingL', shape: 'circle', x: -0.15, y: 0.9, r: 0.26, fill: C.amberGlow, stroke: C.chitinDark, width: 0.06 },
    { part: 'wingL', shape: 'circle', x: -0.15, y: 0.9, r: 0.1, fill: C.eye },
    { part: 'wingR', shape: 'curve', start: [0.4, -0.2], segments: [{ cp1: [0.75, -1.35], cp2: [-0.2, -1.58], to: [-0.75, -1.42] }, { cp1: [-1.25, -0.95], to: [-0.5, -0.2] }], closed: true, fill: { kind: 'radial', x: -0.15, y: -0.85, r: 0.95, stops: ['team', C.chitinDark] }, stroke: C.amber, width: 0.06 },
    { part: 'wingR', shape: 'circle', x: -0.15, y: -0.9, r: 0.26, fill: C.amberGlow, stroke: C.chitinDark, width: 0.06 },
    { part: 'wingR', shape: 'circle', x: -0.15, y: -0.9, r: 0.1, fill: C.eye },
    // Regal furry thorax & golden feathered antennae
    { part: 'body', shape: 'ellipse', x: -0.1, y: 0, rx: 0.82, ry: 0.36, fill: 'team-dark', stroke: C.amber, width: 0.05 },
    { part: 'crown', shape: 'circle', x: 0.62, y: 0, r: 0.3, fill: C.amberGlow, stroke: C.chitinDark, width: 0.05 },
    { part: 'crown', shape: 'curve', start: [0.82, 0.12], segments: [{ cp1: [1.18, 0.45], to: [1.42, 0.36] }], stroke: C.amberGlow, width: 0.09 },
    { part: 'crown', shape: 'curve', start: [0.82, -0.12], segments: [{ cp1: [1.18, -0.45], to: [1.42, -0.36] }], stroke: C.amberGlow, width: 0.09 },
  ],
  anim: {
    idle: [pulse('wingL', 1.8, 0.84), pulse('wingR', 1.8, 0.84), pulse('crown', 1.4, 1.12)],
    move: [pulse('wingL', 0.75, 0.56), pulse('wingR', 0.75, 0.56), lunge('crown', 1.2, 0.06)],
    attack: [pulse('crown', 0.45, 1.3), pulse('wingL', 0.45, 1.12), pulse('wingR', 0.45, 1.12)],
  },
};

// ---------------------------------------------------------------------------
// Sounds: chittering clicks, wasp buzzes, acid pops and beetle slams.
/** Swarm Cricket: a fat brood cricket with a swollen egg-sac abdomen and long hind legs. */
export const cricketArt: TopSprite = {
  parts: [
    { part: 'hind', shape: 'line', from: [-0.2, 0.3], to: [-1.0, 0.85], stroke: C.chitin, width: 0.12 },
    { part: 'hind', shape: 'line', from: [-0.2, -0.3], to: [-1.0, -0.85], stroke: C.chitin, width: 0.12 },
    ...legs6(0.62, C.chitinDark, 0.06),
    { part: 'sac', shape: 'ellipse', x: -0.55, y: 0, rx: 0.62, ry: 0.5, fill: 'team-dark', stroke: C.chitinDark, width: 0.05 },
    { part: 'sac', shape: 'circle', x: -0.7, y: 0.18, r: 0.12, fill: C.amberGlow },
    { part: 'sac', shape: 'circle', x: -0.45, y: -0.2, r: 0.1, fill: C.amberGlow },
    { part: 'sac', shape: 'circle', x: -0.85, y: -0.12, r: 0.09, fill: C.amberGlow },
    { part: 'body', shape: 'ellipse', x: 0.15, y: 0, rx: 0.38, ry: 0.3, fill: 'team', stroke: C.chitinDark, width: 0.04 },
    { part: 'head', shape: 'circle', x: 0.55, y: 0, r: 0.22, fill: C.chitinLight, stroke: C.chitinDark, width: 0.04 },
    { part: 'feelers', shape: 'line', from: [0.7, 0.08], to: [1.4, 0.6], stroke: C.amber, width: 0.03 },
    { part: 'feelers', shape: 'line', from: [0.7, -0.08], to: [1.4, -0.6], stroke: C.amber, width: 0.03 },
    { part: 'head', shape: 'circle', x: 0.65, y: 0.12, r: 0.05, fill: C.eye },
    { part: 'head', shape: 'circle', x: 0.65, y: -0.12, r: 0.05, fill: C.eye },
  ],
  anim: {
    idle: [pulse('sac', 1.4, 1.06), sway('feelers', 1.6, 10)],
    move: [sway('legs', 0.3, 18), sway('hind', 0.4, 10)],
    attack: [pulse('sac', 0.5, 1.2)],
  },
};

/** Locust: a lean green hopper that spits acid. */
export const locustArt: TopSprite = {
  parts: [
    ...legs6(0.55, C.chitinDark, 0.05),
    { part: 'wings', shape: 'ellipse', x: -0.35, y: 0.16, rx: 0.55, ry: 0.14, rotate: 8, fill: C.wing, stroke: C.wingEdge, width: 0.02 },
    { part: 'wings', shape: 'ellipse', x: -0.35, y: -0.16, rx: 0.55, ry: 0.14, rotate: -8, fill: C.wing, stroke: C.wingEdge, width: 0.02 },
    { part: 'body', shape: 'ellipse', x: -0.1, y: 0, rx: 0.65, ry: 0.2, fill: 'team', stroke: C.chitinDark, width: 0.04 },
    { part: 'head', shape: 'circle', x: 0.55, y: 0, r: 0.18, fill: C.acid, stroke: C.chitinDark, width: 0.03 },
    { part: 'head', shape: 'circle', x: 0.62, y: 0.1, r: 0.05, fill: C.eye },
    { part: 'head', shape: 'circle', x: 0.62, y: -0.1, r: 0.05, fill: C.eye },
  ],
  anim: {
    idle: [sway('wings', 0.8, 4)],
    move: [sway('legs', 0.2, 20), sway('wings', 0.15, 10)],
    attack: [lunge('head', 0.25, 0.15)],
  },
};

// ---------------------------------------------------------------------------

export const chitter = (f: number): Sound => [
  { wave: 'square', freq: [f, f * 1.4], duration: 0.04, gain: 0.24, filter: { type: 'bandpass', freq: f * 1.5 } },
  { wave: 'square', freq: [f * 1.2, f * 0.8], duration: 0.04, delay: 0.06, gain: 0.22, filter: { type: 'bandpass', freq: f * 1.5 } },
];
export const buzz = (f: number): Sound => [
  { wave: 'saw', freq: [f, f * 1.1], duration: 0.22, gain: 0.24, filter: { type: 'bandpass', freq: f * 2 } },
  { wave: 'noise', duration: 0.18, gain: 0.14, filter: { type: 'highpass', freq: 2400 } },
];
export const hiss = (f: number): Sound => [
  { wave: 'noise', duration: 0.24, gain: 0.35, filter: { type: 'bandpass', freq: f } },
  { wave: 'saw', freq: [f * 0.5, f * 0.2], duration: 0.2, gain: 0.25, filter: { type: 'lowpass', freq: f } },
];
export const pop = (f: number): Sound => [
  { wave: 'sine', freq: [f, f * 0.2], duration: 0.25, gain: 0.5 },
  { wave: 'noise', duration: 0.3, gain: 0.4, filter: { type: 'lowpass', freq: 1000 } },
];
export const thud = (f: number): Sound => [
  { wave: 'sine', freq: [f, f * 0.5], duration: 0.5, gain: 0.6 },
  { wave: 'noise', duration: 0.22, gain: 0.22, filter: { type: 'lowpass', freq: 420 } },
];
export const squishDeath = (f: number): Sound => [
  { wave: 'saw', freq: [f, f * 0.25], duration: 0.32, gain: 0.3, filter: { type: 'lowpass', freq: f * 2 } },
  { wave: 'noise', duration: 0.22, delay: 0.05, gain: 0.25, filter: { type: 'bandpass', freq: 1400 } },
];

export const voice = (attack: Sound, death: Sound, ready: Sound, ability?: Record<string, Sound>): Sounds =>
  ability ? { attack, death, ready, ability } : { attack, death, ready };

// ---------------------------------------------------------------------------
// Buildings: chitinous organic hive mounds and brood eggs.
// ---------------------------------------------------------------------------

export function hiveMound(r: number, extra: Shape[] = []): Shape[] {
  const rr = Math.min(r, 1.5);
  return [
    { part: 'hive', shape: 'circle', x: 0, y: 0, r: rr, fill: C.chitin, stroke: C.chitinDark, width: 0.08 },
    { part: 'ribs', shape: 'circle', x: 0, y: 0, r: r2(rr * 0.8), stroke: C.chitinLight, width: 0.06 },
    { part: 'core', shape: 'circle', x: 0, y: 0, r: r2(rr * 0.58), fill: 'team-dark', stroke: 'team', width: 0.07 },
    ...extra,
  ];
}

export const broodEggs = (x: number, y: number, s = 1): Shape[] => [
  { part: 'eggs', shape: 'ellipse', x: r2(x - 0.2 * s), y: r2(y + 0.12 * s), rx: r2(0.18 * s), ry: r2(0.13 * s), rotate: 20, fill: C.amberGlow, stroke: C.chitinDark, width: 0.02 },
  { part: 'eggs', shape: 'ellipse', x: r2(x + 0.18 * s), y: r2(y + 0.1 * s), rx: r2(0.18 * s), ry: r2(0.13 * s), rotate: -15, fill: 'team-light', stroke: C.chitinDark, width: 0.02 },
  { part: 'eggs', shape: 'ellipse', x: r2(x), y: r2(y - 0.18 * s), rx: r2(0.17 * s), ry: r2(0.13 * s), rotate: 80, fill: C.grub, stroke: C.chitinDark, width: 0.02 },
];

export const buildingSounds = (f: number): Sounds => ({
  ready: chitter(f),
  death: [{ wave: 'noise', duration: 0.7, gain: 0.45, filter: { type: 'lowpass', freq: 600 } }, ...squishDeath(f)],
});
