// Procedural sprites and synth sounds of the Fish race. Unit space: facing +x, collision
// circle radius 1. Team colour goes on shells, bells and fins; glows are bioluminescent cyan.
import type { Shape, Sound, Sprite, Track } from './ids.ts';

const C = {
  pearl: '#f4efe6',
  abyss: '#0e2a47',
  deep: '#163d5c',
  sea: '#2fa7b8',
  glow: '#9ff3ff',
  coral: '#ff7f6e',
  kelp: '#3c8f5a',
  shell: '#c9a36b',
  sand: '#e8d6a8',
  ink: '#1b1030',
  eye: '#101418',
  white: '#ffffff',
} as const;

// ---------------------------------------------------------------------------
// Animation helpers
// ---------------------------------------------------------------------------

/** Rotate back and forth by ±deg (fins, tentacles). */
const sway = (part: string, period: number, deg: number): Track => ({
  part, period, keys: [{ t: 0, rotate: -deg }, { t: 0.5, rotate: deg }, { t: 1, rotate: -deg }],
});
/** Bob up and down (sideways in top-down view). */
const bob = (part: string, period: number, dy: number): Track => ({
  part, period, keys: [{ t: 0, dy: 0 }, { t: 0.5, dy }, { t: 1, dy: 0 }],
});
/** Quick forward thrust and slow return. */
const lunge = (part: string, period: number, dx: number): Track => ({
  part, period, keys: [{ t: 0, dx: 0 }, { t: 0.25, dx }, { t: 1, dx: 0 }],
});
/** Breathe / glow pulse. */
const pulse = (part: string, period: number, s: number): Track => ({
  part, period, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: s }, { t: 1, scale: 1 }],
});

const eyes = (x: number, y: number, r = 0.07): Shape[] => [
  { shape: 'circle', x, y, r, fill: C.eye },
  { shape: 'circle', x, y: -y, r, fill: C.eye },
];

// ---------------------------------------------------------------------------
// Units
// ---------------------------------------------------------------------------

export const shrimpArt: Sprite = {
  parts: [
    { part: 'tail', shape: 'poly', points: [[-0.55, 0], [-1.0, 0.35], [-0.95, -0.35]], fill: 'team-light' },
    { part: 'legs', shape: 'line', from: [-0.1, -0.45], to: [-0.1, 0.45], stroke: C.coral, width: 0.06 },
    { part: 'legs', shape: 'line', from: [0.15, -0.45], to: [0.15, 0.45], stroke: C.coral, width: 0.06 },
    { part: 'body', shape: 'ellipse', x: 0, y: 0, rx: 0.65, ry: 0.32, fill: 'team', stroke: C.pearl, width: 0.04 },
    { part: 'body', shape: 'line', from: [-0.25, -0.3], to: [-0.25, 0.3], stroke: C.pearl, width: 0.03 },
    { part: 'body', shape: 'line', from: [0.05, -0.32], to: [0.05, 0.32], stroke: C.pearl, width: 0.03 },
    { part: 'antennae', shape: 'line', from: [0.6, 0.1], to: [1.25, 0.55], stroke: C.coral, width: 0.03 },
    { part: 'antennae', shape: 'line', from: [0.6, -0.1], to: [1.25, -0.55], stroke: C.coral, width: 0.03 },
    { part: 'pincer', shape: 'circle', x: 0.7, y: 0, r: 0.12, fill: C.glow },
    ...eyes(0.5, 0.18, 0.06),
  ],
  anim: {
    idle: [sway('antennae', 1.6, 8), sway('tail', 1.2, 6)],
    move: [sway('tail', 0.4, 15), sway('legs', 0.3, 12), sway('antennae', 0.8, 10)],
    attack: [lunge('pincer', 0.5, 0.2), pulse('pincer', 0.5, 1.4)],
  },
};

export const crabArt: Sprite = {
  parts: [
    { part: 'legs', shape: 'line', from: [-0.4, 0.5], to: [-0.8, 1.05], stroke: C.shell, width: 0.08 },
    { part: 'legs', shape: 'line', from: [-0.1, 0.6], to: [-0.3, 1.15], stroke: C.shell, width: 0.08 },
    { part: 'legs', shape: 'line', from: [-0.4, -0.5], to: [-0.8, -1.05], stroke: C.shell, width: 0.08 },
    { part: 'legs', shape: 'line', from: [-0.1, -0.6], to: [-0.3, -1.15], stroke: C.shell, width: 0.08 },
    { part: 'claw-l', shape: 'line', from: [0.3, 0.5], to: [0.85, 0.7], stroke: C.shell, width: 0.12 },
    { part: 'claw-l', shape: 'ellipse', x: 0.95, y: 0.72, rx: 0.3, ry: 0.2, fill: 'team-dark', stroke: C.pearl, width: 0.04 },
    { part: 'claw-r', shape: 'line', from: [0.3, -0.5], to: [0.85, -0.7], stroke: C.shell, width: 0.12 },
    { part: 'claw-r', shape: 'ellipse', x: 0.95, y: -0.72, rx: 0.3, ry: 0.2, fill: 'team-dark', stroke: C.pearl, width: 0.04 },
    { part: 'shell', shape: 'ellipse', x: 0, y: 0, rx: 0.7, ry: 0.85, fill: 'team', stroke: C.pearl, width: 0.06 },
    { part: 'shell', shape: 'poly', points: [[0.3, 0], [-0.2, 0.35], [-0.45, 0], [-0.2, -0.35]], fill: 'team-light' },
    { part: 'shell', shape: 'circle', x: -0.05, y: 0, r: 0.12, fill: C.glow },
    ...eyes(0.62, 0.2, 0.08),
  ],
  anim: {
    idle: [sway('claw-l', 2, 5), sway('claw-r', 2.2, 5)],
    move: [sway('legs', 0.3, 14), bob('shell', 0.3, 0.03)],
    attack: [lunge('claw-l', 0.55, 0.3), { part: 'claw-r', period: 0.55, keys: [{ t: 0, dx: 0 }, { t: 0.5, dx: 0 }, { t: 0.75, dx: 0.3 }, { t: 1, dx: 0 }] }],
  },
};

export const archerArt: Sprite = {
  parts: [
    { part: 'tail', shape: 'poly', points: [[-0.6, 0], [-1.15, 0.45], [-1.05, 0], [-1.15, -0.45]], fill: 'team-dark' },
    { part: 'fin', shape: 'poly', points: [[-0.2, 0], [-0.55, 0.55], [0.15, 0.3]], fill: 'team-light' },
    { part: 'fin', shape: 'poly', points: [[-0.2, 0], [-0.55, -0.55], [0.15, -0.3]], fill: 'team-light' },
    { part: 'body', shape: 'ellipse', x: 0, y: 0, rx: 0.75, ry: 0.42, fill: 'team', stroke: C.pearl, width: 0.04 },
    { part: 'body', shape: 'line', from: [-0.3, -0.38], to: [-0.3, 0.38], stroke: C.abyss, width: 0.07 },
    { part: 'body', shape: 'line', from: [0.1, -0.4], to: [0.1, 0.4], stroke: C.abyss, width: 0.07 },
    { part: 'snout', shape: 'poly', points: [[0.65, 0.12], [1.05, 0], [0.65, -0.12]], fill: C.sand },
    { part: 'jet', shape: 'circle', x: 1.15, y: 0, r: 0.08, fill: C.glow },
    ...eyes(0.45, 0.2, 0.09),
  ],
  anim: {
    idle: [sway('tail', 1.4, 8), sway('fin', 1.8, 6)],
    move: [sway('tail', 0.35, 18), sway('fin', 0.5, 12)],
    attack: [pulse('jet', 0.4, 2), lunge('snout', 0.4, 0.08)],
  },
};

export const minnowArt: Sprite = {
  parts: [
    { part: 'tail', shape: 'poly', points: [[-0.4, 0], [-0.9, 0.35], [-0.9, -0.35]], fill: 'team-light' },
    { part: 'body', shape: 'ellipse', x: 0, y: 0, rx: 0.6, ry: 0.28, fill: 'team', stroke: C.glow, width: 0.05 },
    { part: 'glint', shape: 'circle', x: 0.35, y: 0, r: 0.1, fill: C.glow },
  ],
  anim: {
    idle: [sway('tail', 0.6, 15)],
    move: [sway('tail', 0.2, 25)],
    attack: [pulse('glint', 0.3, 1.8), lunge('body', 0.3, 0.12)],
  },
};

export const pufferArt: Sprite = {
  parts: [
    { part: 'spines', shape: 'poly', fill: C.sand, points: [
      [1.15, 0], [0.8, 0.3], [0.85, 0.85], [0.3, 0.8], [0, 1.15], [-0.3, 0.8], [-0.85, 0.85], [-0.8, 0.3],
      [-1.15, 0], [-0.8, -0.3], [-0.85, -0.85], [-0.3, -0.8], [0, -1.15], [0.3, -0.8], [0.85, -0.85], [0.8, -0.3],
    ] },
    { part: 'body', shape: 'circle', x: 0, y: 0, r: 0.85, fill: 'team', stroke: C.pearl, width: 0.05 },
    { part: 'body', shape: 'circle', x: -0.2, y: 0.25, r: 0.12, fill: 'team-dark' },
    { part: 'body', shape: 'circle', x: -0.3, y: -0.3, r: 0.1, fill: 'team-dark' },
    { part: 'body', shape: 'circle', x: 0.1, y: -0.05, r: 0.09, fill: 'team-dark' },
    { part: 'fin', shape: 'ellipse', x: -0.95, y: 0, rx: 0.2, ry: 0.35, fill: 'team-light' },
    { part: 'mouth', shape: 'circle', x: 0.82, y: 0, r: 0.1, fill: C.coral },
    ...eyes(0.55, 0.3, 0.1),
  ],
  anim: {
    idle: [pulse('body', 2.2, 1.05), pulse('spines', 2.2, 1.05), sway('fin', 0.8, 15)],
    move: [sway('fin', 0.3, 25), bob('body', 0.6, 0.04)],
    attack: [pulse('spines', 0.5, 1.25), pulse('body', 0.5, 1.12), pulse('mouth', 0.5, 1.5)],
  },
};

export const eelArt: Sprite = {
  parts: [
    { part: 'tail', shape: 'poly', points: [[-0.9, 0.12], [-1.5, 0], [-0.9, -0.12]], fill: 'team-dark' },
    { part: 'seg3', shape: 'ellipse', x: -0.75, y: 0, rx: 0.32, ry: 0.15, fill: 'team-dark' },
    { part: 'seg2', shape: 'ellipse', x: -0.3, y: 0, rx: 0.35, ry: 0.18, fill: 'team' },
    { part: 'seg1', shape: 'ellipse', x: 0.2, y: 0, rx: 0.38, ry: 0.2, fill: 'team' },
    { part: 'fin', shape: 'line', from: [-1.0, 0], to: [0.3, 0], stroke: C.glow, width: 0.04 },
    { part: 'head', shape: 'poly', points: [[0.45, 0.2], [1.1, 0.06], [1.1, -0.06], [0.45, -0.2]], fill: C.ink, stroke: 'team-light', width: 0.03 },
    { part: 'head', shape: 'line', from: [0.75, 0.05], to: [1.05, 0], stroke: C.glow, width: 0.03 },
    ...eyes(0.7, 0.1, 0.05),
  ],
  anim: {
    idle: [sway('tail', 1.4, 15), bob('seg3', 1.4, 0.06), bob('seg2', 1.4, -0.04)],
    move: [bob('seg1', 0.5, 0.06), bob('seg2', 0.5, -0.08), bob('seg3', 0.5, 0.1), sway('tail', 0.5, 25)],
    attack: [lunge('head', 0.35, 0.3), lunge('seg1', 0.35, 0.15)],
  },
};

const tentacle = (n: number, y0: number, y1: number): Shape => ({
  part: `tent${n}`, shape: 'poly', points: [[-0.2, y0 - 0.08], [-1.3, y1], [-0.2, y0 + 0.08]], fill: 'team-dark',
});

export const octopusArt: Sprite = {
  parts: [
    tentacle(1, 0.35, 0.95), tentacle(2, 0.12, 0.4), tentacle(3, -0.12, -0.4), tentacle(4, -0.35, -0.95),
    { part: 'head', shape: 'ellipse', x: 0.15, y: 0, rx: 0.65, ry: 0.55, fill: 'team', stroke: C.pearl, width: 0.04 },
    { part: 'head', shape: 'circle', x: -0.05, y: 0.2, r: 0.08, fill: 'team-light' },
    { part: 'head', shape: 'circle', x: -0.1, y: -0.15, r: 0.06, fill: 'team-light' },
    { part: 'ink', shape: 'circle', x: 0.55, y: 0, r: 0.14, fill: C.ink, stroke: C.glow, width: 0.03 },
    ...eyes(0.45, 0.28, 0.09),
  ],
  anim: {
    idle: [sway('tent1', 2, 8), sway('tent2', 1.7, 10), sway('tent3', 1.9, 10), sway('tent4', 2.1, 8), pulse('head', 3, 1.04)],
    move: [sway('tent1', 0.6, 15), sway('tent2', 0.6, 18), sway('tent3', 0.6, 18), sway('tent4', 0.6, 15)],
    attack: [pulse('ink', 0.7, 1.8), pulse('head', 0.7, 0.94)],
  },
};

export const jellyArt: Sprite = {
  parts: [
    { part: 'tendrils', shape: 'line', from: [-0.2, 0.35], to: [-1.3, 0.5], stroke: C.glow, width: 0.03 },
    { part: 'tendrils', shape: 'line', from: [-0.2, 0.1], to: [-1.4, 0.15], stroke: C.glow, width: 0.03 },
    { part: 'tendrils', shape: 'line', from: [-0.2, -0.1], to: [-1.4, -0.15], stroke: C.glow, width: 0.03 },
    { part: 'tendrils', shape: 'line', from: [-0.2, -0.35], to: [-1.3, -0.5], stroke: C.glow, width: 0.03 },
    { part: 'bell', shape: 'ellipse', x: 0.15, y: 0, rx: 0.55, ry: 0.65, fill: '#9ff3ff66', stroke: 'team', width: 0.06 },
    { part: 'core', shape: 'circle', x: 0.2, y: 0, r: 0.22, fill: 'team-light' },
    { part: 'core', shape: 'circle', x: 0.2, y: 0, r: 0.1, fill: C.white },
  ],
  anim: {
    idle: [pulse('bell', 1.6, 1.08), sway('tendrils', 2.4, 6), pulse('core', 1.6, 1.25)],
    move: [pulse('bell', 0.7, 0.9), sway('tendrils', 0.7, 10)],
    attack: [pulse('core', 0.4, 1.5)],
  },
};

export const flyingfishArt: Sprite = {
  parts: [
    { part: 'wing-l', shape: 'poly', points: [[0.25, 0.15], [-0.5, 1.2], [-0.35, 0.2]], fill: 'team-light', stroke: C.pearl, width: 0.03 },
    { part: 'wing-r', shape: 'poly', points: [[0.25, -0.15], [-0.5, -1.2], [-0.35, -0.2]], fill: 'team-light', stroke: C.pearl, width: 0.03 },
    { part: 'tail', shape: 'poly', points: [[-0.6, 0], [-1.15, 0.3], [-1.0, 0], [-1.15, -0.3]], fill: 'team-dark' },
    { part: 'body', shape: 'ellipse', x: 0, y: 0, rx: 0.75, ry: 0.22, fill: 'team', stroke: C.pearl, width: 0.03 },
    { part: 'body', shape: 'line', from: [-0.6, 0], to: [0.6, 0], stroke: C.glow, width: 0.03 },
    { part: 'gun', shape: 'circle', x: 0.72, y: 0, r: 0.07, fill: C.glow },
    ...eyes(0.5, 0.1, 0.05),
  ],
  anim: {
    idle: [sway('wing-l', 0.9, 6), sway('wing-r', 0.9, 6), sway('tail', 1, 8)],
    move: [sway('wing-l', 0.25, 14), sway('wing-r', 0.25, 14), sway('tail', 0.3, 18)],
    attack: [pulse('gun', 0.25, 1.8)],
  },
};

export const mantaArt: Sprite = {
  parts: [
    { part: 'tail', shape: 'line', from: [-0.5, 0], to: [-1.5, 0], stroke: 'team-dark', width: 0.06 },
    { part: 'wings', shape: 'poly', points: [[0.8, 0], [0.1, 0.35], [-0.35, 1.35], [-0.55, 0.3], [-0.55, -0.3], [-0.35, -1.35], [0.1, -0.35]], fill: 'team', stroke: C.pearl, width: 0.04 },
    { part: 'wings', shape: 'poly', points: [[0.3, 0], [-0.25, 0.7], [-0.35, 0], [-0.25, -0.7]], fill: 'team-dark' },
    { part: 'horns', shape: 'line', from: [0.7, 0.15], to: [1.1, 0.3], stroke: 'team-dark', width: 0.08 },
    { part: 'horns', shape: 'line', from: [0.7, -0.15], to: [1.1, -0.3], stroke: 'team-dark', width: 0.08 },
    { part: 'spark', shape: 'circle', x: 0.8, y: 0, r: 0.12, fill: C.glow },
  ],
  anim: {
    idle: [pulse('wings', 2.4, 1.04), sway('tail', 2, 6)],
    move: [pulse('wings', 0.8, 0.92), sway('tail', 0.8, 10)],
    attack: [pulse('spark', 0.3, 1.9), sway('horns', 0.3, 5)],
  },
};

export const hammerheadArt: Sprite = {
  parts: [
    { part: 'tail', shape: 'poly', points: [[-0.8, 0], [-1.5, 0.55], [-1.3, 0], [-1.5, -0.4]], fill: 'team-dark' },
    { part: 'fins', shape: 'poly', points: [[0.1, 0.25], [-0.45, 0.95], [-0.2, 0.25]], fill: 'team-dark' },
    { part: 'fins', shape: 'poly', points: [[0.1, -0.25], [-0.45, -0.95], [-0.2, -0.25]], fill: 'team-dark' },
    { part: 'body', shape: 'ellipse', x: -0.1, y: 0, rx: 0.95, ry: 0.36, fill: 'team', stroke: C.pearl, width: 0.04 },
    { part: 'body', shape: 'poly', points: [[0, 0], [-0.35, 0.18], [-0.6, 0], [-0.35, -0.18]], fill: C.abyss },
    { part: 'head', shape: 'rect', x: 0.8, y: -0.75, w: 0.3, h: 1.5, round: 0.4, fill: 'team-dark', stroke: C.pearl, width: 0.04 },
    { part: 'head', shape: 'circle', x: 0.95, y: 0.7, r: 0.09, fill: C.glow },
    { part: 'head', shape: 'circle', x: 0.95, y: -0.7, r: 0.09, fill: C.glow },
    { part: 'armor', shape: 'line', from: [-0.6, 0.3], to: [0.5, 0.3], stroke: C.shell, width: 0.06 },
    { part: 'armor', shape: 'line', from: [-0.6, -0.3], to: [0.5, -0.3], stroke: C.shell, width: 0.06 },
  ],
  anim: {
    idle: [sway('tail', 1.8, 8), sway('head', 3, 3)],
    move: [sway('tail', 0.6, 18), sway('fins', 0.6, 6), sway('head', 0.6, 4)],
    attack: [lunge('head', 0.6, 0.25), pulse('head', 0.6, 1.06)],
  },
};

export const whaleArt: Sprite = {
  parts: [
    { part: 'flukes', shape: 'poly', points: [[-1.15, 0], [-1.6, 0.7], [-1.4, 0], [-1.6, -0.7]], fill: 'team-dark', stroke: C.pearl, width: 0.04 },
    { part: 'flippers', shape: 'ellipse', x: 0.1, y: 0.8, rx: 0.45, ry: 0.15, rotate: -25, fill: 'team-dark' },
    { part: 'flippers', shape: 'ellipse', x: 0.1, y: -0.8, rx: 0.45, ry: 0.15, rotate: 25, fill: 'team-dark' },
    { part: 'body', shape: 'ellipse', x: 0, y: 0, rx: 1.35, ry: 0.72, fill: 'team', stroke: C.pearl, width: 0.05 },
    { part: 'body', shape: 'ellipse', x: 0.2, y: 0, rx: 0.9, ry: 0.35, fill: C.deep },
    { part: 'hatch1', shape: 'circle', x: -0.3, y: 0.38, r: 0.12, fill: C.glow, stroke: C.abyss, width: 0.03 },
    { part: 'hatch2', shape: 'circle', x: 0.1, y: 0.42, r: 0.12, fill: C.glow, stroke: C.abyss, width: 0.03 },
    { part: 'hatch3', shape: 'circle', x: -0.3, y: -0.38, r: 0.12, fill: C.glow, stroke: C.abyss, width: 0.03 },
    { part: 'hatch4', shape: 'circle', x: 0.1, y: -0.42, r: 0.12, fill: C.glow, stroke: C.abyss, width: 0.03 },
    { part: 'blowhole', shape: 'circle', x: 0.6, y: 0, r: 0.1, fill: C.white },
    ...eyes(1.0, 0.4, 0.07),
  ],
  anim: {
    idle: [sway('flukes', 3, 6), sway('flippers', 3, 4), pulse('blowhole', 3, 1.4)],
    move: [sway('flukes', 1.4, 12), sway('flippers', 1.4, 8)],
    attack: [pulse('hatch1', 0.8, 1.6), pulse('hatch2', 0.8, 1.6), pulse('hatch3', 0.8, 1.6), pulse('hatch4', 0.8, 1.6)],
  },
};

export const turtleArt: Sprite = {
  parts: [
    { part: 'flipper-fl', shape: 'ellipse', x: 0.6, y: 0.95, rx: 0.5, ry: 0.18, rotate: -30, fill: 'team-dark' },
    { part: 'flipper-fr', shape: 'ellipse', x: 0.6, y: -0.95, rx: 0.5, ry: 0.18, rotate: 30, fill: 'team-dark' },
    { part: 'flipper-bl', shape: 'ellipse', x: -0.8, y: 0.75, rx: 0.32, ry: 0.14, rotate: 30, fill: 'team-dark' },
    { part: 'flipper-br', shape: 'ellipse', x: -0.8, y: -0.75, rx: 0.32, ry: 0.14, rotate: -30, fill: 'team-dark' },
    { part: 'head', shape: 'ellipse', x: 1.25, y: 0, rx: 0.35, ry: 0.25, fill: C.kelp, stroke: C.pearl, width: 0.04 },
    { part: 'head', shape: 'circle', x: 1.4, y: 0.12, r: 0.05, fill: C.eye },
    { part: 'head', shape: 'circle', x: 1.4, y: -0.12, r: 0.05, fill: C.eye },
    { part: 'shell', shape: 'ellipse', x: 0, y: 0, rx: 1.15, ry: 0.95, fill: 'team', stroke: C.shell, width: 0.08 },
    { part: 'shell', shape: 'poly', points: [[0.35, 0], [0.18, 0.3], [-0.18, 0.3], [-0.35, 0], [-0.18, -0.3], [0.18, -0.3]], fill: 'team-light', stroke: C.shell, width: 0.04 },
    { part: 'shell', shape: 'poly', points: [[0.95, 0], [0.55, 0.45], [0.35, 0], [0.55, -0.45]], fill: 'team-dark', stroke: C.shell, width: 0.04 },
    { part: 'shell', shape: 'poly', points: [[-0.95, 0], [-0.55, 0.45], [-0.35, 0], [-0.55, -0.45]], fill: 'team-dark', stroke: C.shell, width: 0.04 },
    { part: 'cannon', shape: 'rect', x: -0.25, y: -0.09, w: 0.9, h: 0.18, round: 0.3, fill: C.abyss, stroke: C.glow, width: 0.03 },
    { part: 'crown', shape: 'circle', x: 0, y: 0, r: 0.16, fill: C.glow, stroke: C.white, width: 0.03 },
  ],
  anim: {
    idle: [pulse('crown', 2.5, 1.3), sway('head', 4, 6)],
    move: [sway('flipper-fl', 1.2, 20), sway('flipper-fr', 1.2, 20), sway('flipper-bl', 1.2, 12), sway('flipper-br', 1.2, 12), sway('head', 1.2, 4)],
    attack: [lunge('cannon', 0.7, -0.15), pulse('crown', 0.7, 1.6)],
  },
};

// ---------------------------------------------------------------------------
// Buildings (footprint-sized; still drawn in -1.6..1.6)
// ---------------------------------------------------------------------------

/** Pistol Shrimp: slim body, one huge snapping claw that fires cavitation bubbles. */
export const pistolShrimpArt: Sprite = {
  parts: [
    { part: 'legs', shape: 'line', from: [-0.1, 0.2], to: [-0.25, 0.55], stroke: C.coral, width: 0.04 },
    { part: 'legs', shape: 'line', from: [-0.35, 0.2], to: [-0.5, 0.5], stroke: C.coral, width: 0.04 },
    { part: 'legs', shape: 'line', from: [-0.1, -0.2], to: [-0.25, -0.55], stroke: C.coral, width: 0.04 },
    { part: 'legs', shape: 'line', from: [-0.35, -0.2], to: [-0.5, -0.5], stroke: C.coral, width: 0.04 },
    { part: 'tail', shape: 'poly', points: [[-0.75, 0], [-1.2, 0.32], [-1.05, 0], [-1.2, -0.32]], fill: 'team-dark', stroke: C.pearl, width: 0.03 },
    { part: 'body', shape: 'ellipse', x: -0.2, y: 0, rx: 0.62, ry: 0.27, fill: 'team', stroke: C.pearl, width: 0.04 },
    { part: 'body', shape: 'line', from: [-0.45, -0.25], to: [-0.45, 0.25], stroke: 'team-dark', width: 0.03 },
    { part: 'body', shape: 'line', from: [-0.15, -0.27], to: [-0.15, 0.27], stroke: 'team-dark', width: 0.03 },
    { part: 'pincer', shape: 'ellipse', x: 0.4, y: -0.28, rx: 0.22, ry: 0.08, fill: 'team-light' },
    { part: 'claw', shape: 'ellipse', x: 0.6, y: 0.36, rx: 0.5, ry: 0.28, fill: C.coral, stroke: C.pearl, width: 0.04 },
    { part: 'claw', shape: 'poly', points: [[0.95, 0.2], [1.3, 0.3], [0.95, 0.42]], fill: 'team-light', stroke: C.pearl, width: 0.03 },
    { part: 'claw', shape: 'circle', x: 1.2, y: 0.3, r: 0.07, fill: C.glow },
    { part: 'feelers', shape: 'line', from: [0.35, 0.06], to: [1.35, -0.55], stroke: C.sand, width: 0.025 },
    { part: 'feelers', shape: 'line', from: [0.35, -0.06], to: [1.25, -0.8], stroke: C.sand, width: 0.025 },
    ...eyes(0.38, 0.12, 0.07),
  ],
  anim: {
    idle: [sway('feelers', 1.8, 8), sway('tail', 2.2, 6)],
    move: [sway('legs', 0.3, 14), sway('tail', 0.4, 12)],
    attack: [pulse('claw', 0.35, 1.25), lunge('claw', 0.35, 0.15)],
  },
};

/** Cavitation Bubble: a shimmering, collapsing sphere of superheated water. */
export const bubbleArt: Sprite = {
  parts: [
    { part: 'halo', shape: 'circle', x: 0, y: 0, r: 1.15, fill: '#9ff3ff22', stroke: 'team-light', width: 0.05 },
    { part: 'bubble', shape: 'circle', x: 0, y: 0, r: 0.8, fill: { kind: 'radial', x: -0.25, y: -0.25, r: 0.9, stops: [C.white, C.glow] }, stroke: C.white, width: 0.06 },
    { part: 'bubble', shape: 'circle', x: -0.3, y: -0.3, r: 0.16, fill: C.white },
  ],
  anim: {
    idle: [pulse('bubble', 0.35, 1.12), pulse('halo', 0.5, 1.2)],
    move: [pulse('bubble', 0.25, 1.15), pulse('halo', 0.3, 1.25)],
  },
};

/** Torpedo Ray: a flat electric disc with two glowing kidney organs and a whip tail. */
export const torpedoRayArt: Sprite = {
  parts: [
    { part: 'tail', shape: 'curve', start: [-0.6, 0], segments: [{ cp1: [-1.0, 0.3], to: [-1.45, 0] }], stroke: 'team-dark', width: 0.08 },
    { part: 'disc', shape: 'ellipse', x: 0.05, y: 0, rx: 0.72, ry: 0.9, fill: 'team', stroke: C.pearl, width: 0.04 },
    { part: 'organs', shape: 'ellipse', x: 0.1, y: 0.42, rx: 0.3, ry: 0.18, fill: C.glow, stroke: C.white, width: 0.02 },
    { part: 'organs', shape: 'ellipse', x: 0.1, y: -0.42, rx: 0.3, ry: 0.18, fill: C.glow, stroke: C.white, width: 0.02 },
    { part: 'disc', shape: 'circle', x: 0.25, y: 0, r: 0.16, fill: 'team-light' },
    ...eyes(0.5, 0.18, 0.06),
  ],
  anim: {
    idle: [pulse('organs', 1.2, 1.15), pulse('disc', 2.6, 1.03), sway('tail', 1.6, 12)],
    move: [pulse('disc', 0.6, 0.94), sway('tail', 0.5, 18)],
    attack: [pulse('organs', 0.3, 1.5)],
  },
};

/** Storm Siphonophore: a ring of fused zooid bells around a crackling charge, trailing stingers. */
export const siphonophoreArt: Sprite = {
  parts: [
    { part: 'stingers', shape: 'line', from: [-0.5, 0.45], to: [-1.45, 0.75], stroke: C.glow, width: 0.035 },
    { part: 'stingers', shape: 'line', from: [-0.6, 0.15], to: [-1.5, 0.25], stroke: C.glow, width: 0.035 },
    { part: 'stingers', shape: 'line', from: [-0.6, -0.15], to: [-1.5, -0.25], stroke: C.glow, width: 0.035 },
    { part: 'stingers', shape: 'line', from: [-0.5, -0.45], to: [-1.45, -0.75], stroke: C.glow, width: 0.035 },
    { part: 'bells', shape: 'circle', x: 0.55, y: 0, r: 0.3, fill: '#9ff3ff55', stroke: 'team', width: 0.06 },
    { part: 'bells', shape: 'circle', x: 0.17, y: 0.52, r: 0.3, fill: '#9ff3ff55', stroke: 'team', width: 0.06 },
    { part: 'bells', shape: 'circle', x: 0.17, y: -0.52, r: 0.3, fill: '#9ff3ff55', stroke: 'team', width: 0.06 },
    { part: 'bells', shape: 'circle', x: -0.45, y: 0.32, r: 0.3, fill: '#9ff3ff55', stroke: 'team', width: 0.06 },
    { part: 'bells', shape: 'circle', x: -0.45, y: -0.32, r: 0.3, fill: '#9ff3ff55', stroke: 'team', width: 0.06 },
    { part: 'core', shape: 'circle', x: 0, y: 0, r: 0.42, fill: { kind: 'radial', x: 0, y: 0, r: 0.42, stops: [C.white, 'team-light'] } },
  ],
  anim: {
    idle: [{ part: 'bells', period: 6, keys: [{ t: 0, rotate: 0 }, { t: 1, rotate: 360 }] }, pulse('core', 0.8, 1.18), sway('stingers', 2, 8)],
    move: [{ part: 'bells', period: 3, keys: [{ t: 0, rotate: 0 }, { t: 1, rotate: 360 }] }, sway('stingers', 0.6, 14)],
    attack: [pulse('core', 0.3, 1.45), pulse('bells', 0.3, 1.1)],
  },
};

/** Abyssal Oarfish: a ribbon-long silver serpent with a crimson crest that crackles with lightning. */
export const oarfishArt: Sprite = {
  parts: [
    { part: 'ribbon', shape: 'curve', start: [0.9, 0], segments: [{ cp1: [0.2, 0.55], to: [-0.4, 0] }, { cp1: [-0.95, -0.55], to: [-1.5, 0] }], stroke: 'team', width: 0.34 },
    { part: 'ribbon', shape: 'curve', start: [0.9, 0], segments: [{ cp1: [0.2, 0.55], to: [-0.4, 0] }, { cp1: [-0.95, -0.55], to: [-1.5, 0] }], stroke: C.pearl, width: 0.08 },
    { part: 'crest', shape: 'poly', points: [[1.05, 0.1], [0.55, 0.62], [0.65, 0.18], [0.2, 0.5], [0.4, 0.05]], fill: C.coral, stroke: C.glow, width: 0.03 },
    { part: 'head', shape: 'ellipse', x: 1.0, y: 0, rx: 0.32, ry: 0.2, fill: 'team-light', stroke: C.pearl, width: 0.04 },
    { part: 'head', shape: 'circle', x: 1.25, y: 0, r: 0.06, fill: C.glow },
    ...eyes(1.08, 0.1, 0.05),
  ],
  anim: {
    idle: [sway('ribbon', 2.4, 6), pulse('crest', 1.4, 1.08)],
    move: [sway('ribbon', 0.9, 10)],
    attack: [pulse('crest', 0.4, 1.35), pulse('head', 0.4, 1.12)],
  },
};

const coralBranch = (part: string, x: number, y: number, dx: number, dy: number): Shape => ({
  part, shape: 'line', from: [x, y], to: [x + dx, y + dy], stroke: C.coral, width: 0.1,
});

export const throneArt: Sprite = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 1.4, fill: C.sand, stroke: C.shell, width: 0.06 },
    coralBranch('coral', -0.9, -0.9, -0.4, -0.5), coralBranch('coral', 0.9, -0.9, 0.4, -0.5),
    coralBranch('coral', -0.9, 0.9, -0.4, 0.5), coralBranch('coral', 0.9, 0.9, 0.4, 0.5),
    { shape: 'poly', points: [[0, 1.1], [0.95, 0.55], [0.95, -0.55], [0, -1.1], [-0.95, -0.55], [-0.95, 0.55]], fill: 'team', stroke: C.pearl, width: 0.06 },
    { shape: 'circle', x: 0, y: 0, r: 0.55, fill: C.deep, stroke: C.pearl, width: 0.05 },
    { part: 'pearl', shape: 'circle', x: 0, y: 0, r: 0.32, fill: C.pearl, stroke: C.glow, width: 0.06 },
  ],
  anim: { idle: [pulse('pearl', 3, 1.15), sway('coral', 4, 3)] },
};

export const beaconArt: Sprite = {
  parts: [
    { shape: 'poly', points: [[0.9, 0], [0.5, 0.75], [-0.6, 0.85], [-0.9, 0], [-0.6, -0.85], [0.5, -0.75]], fill: 'team', stroke: C.shell, width: 0.06 },
    { shape: 'line', from: [-0.8, 0], to: [0.6, 0.6], stroke: C.shell, width: 0.04 },
    { shape: 'line', from: [-0.8, 0], to: [0.6, -0.6], stroke: C.shell, width: 0.04 },
    { shape: 'line', from: [-0.8, 0], to: [0.85, 0], stroke: C.shell, width: 0.04 },
    { part: 'pearl', shape: 'circle', x: 0, y: 0, r: 0.35, fill: C.pearl, stroke: C.glow, width: 0.08 },
  ],
  anim: { idle: [pulse('pearl', 2, 1.2)] },
};

export const ventArt: Sprite = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 1.2, fill: C.abyss, stroke: 'team', width: 0.12 },
    { shape: 'poly', points: [[0.5, 0.2], [0.2, 0.6], [-0.3, 0.5], [-0.55, 0], [-0.3, -0.5], [0.2, -0.6], [0.5, -0.2]], fill: C.shell },
    { part: 'plume', shape: 'circle', x: 0, y: 0, r: 0.3, fill: '#7be0c8aa' },
    { part: 'plume2', shape: 'circle', x: 0.15, y: 0.1, r: 0.18, fill: '#d0fff4aa' },
  ],
  anim: { idle: [pulse('plume', 1.2, 1.5), bob('plume2', 1.2, 0.2)] },
};

export const grottoArt: Sprite = {
  parts: [
    { shape: 'ellipse', x: 0, y: 0, rx: 1.4, ry: 1.2, fill: C.shell, stroke: C.sand, width: 0.06 },
    { shape: 'ellipse', x: 0.4, y: 0, rx: 0.8, ry: 0.7, fill: C.abyss },
    { shape: 'poly', points: [[-1.2, 0.6], [-0.5, 1.1], [0.2, 0.9], [-0.4, 0.4]], fill: 'team' },
    { shape: 'poly', points: [[-1.2, -0.6], [-0.5, -1.1], [0.2, -0.9], [-0.4, -0.4]], fill: 'team' },
    { part: 'eggs', shape: 'circle', x: 0.3, y: 0.2, r: 0.15, fill: C.glow },
    { part: 'eggs', shape: 'circle', x: 0.55, y: -0.15, r: 0.13, fill: C.glow },
    { part: 'eggs', shape: 'circle', x: 0.15, y: -0.25, r: 0.11, fill: C.glow },
  ],
  anim: { idle: [pulse('eggs', 2.4, 1.2)] },
};

export const skyreefArt: Sprite = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 1.35, fill: C.deep, stroke: 'team', width: 0.1 },
    { part: 'arch', shape: 'ellipse', x: 0, y: 0, rx: 1.0, ry: 0.4, fill: 'team-light' },
    { part: 'arch', shape: 'ellipse', x: 0, y: 0, rx: 0.4, ry: 1.0, fill: 'team-light' },
    { shape: 'circle', x: 0, y: 0, r: 0.35, fill: C.glow, stroke: C.white, width: 0.04 },
    coralBranch('fronds', 0.9, 0.9, 0.35, 0.35), coralBranch('fronds', -0.9, -0.9, -0.35, -0.35),
  ],
  anim: { idle: [{ part: 'arch', period: 8, keys: [{ t: 0, rotate: 0 }, { t: 0.5, rotate: 90 }, { t: 1, rotate: 180 }] }, sway('fronds', 3, 5)] },
};

export const abyssForgeArt: Sprite = {
  parts: [
    { shape: 'rect', x: -1.4, y: -1.2, w: 2.8, h: 2.4, round: 0.3, fill: C.abyss, stroke: C.shell, width: 0.08 },
    { shape: 'rect', x: -0.9, y: -0.25, w: 1.8, h: 0.5, round: 0.5, fill: 'team' },
    { shape: 'rect', x: -0.25, y: -0.9, w: 0.5, h: 1.8, round: 0.5, fill: 'team' },
    { part: 'heart', shape: 'circle', x: 0, y: 0, r: 0.4, fill: C.coral, stroke: C.glow, width: 0.06 },
  ],
  anim: { idle: [pulse('heart', 1.5, 1.25)] },
};

export const tideArchiveArt: Sprite = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 1.3, fill: C.sand, stroke: C.shell, width: 0.06 },
    { part: 'spiral', shape: 'circle', x: 0, y: 0, r: 0.95, fill: 'team', stroke: C.pearl, width: 0.05 },
    { part: 'spiral', shape: 'circle', x: 0.2, y: 0.1, r: 0.6, fill: 'team-light', stroke: C.pearl, width: 0.04 },
    { part: 'spiral', shape: 'circle', x: 0.35, y: 0.15, r: 0.3, fill: 'team-dark', stroke: C.pearl, width: 0.04 },
    { shape: 'circle', x: 0.4, y: 0.18, r: 0.1, fill: C.glow },
  ],
  anim: { idle: [sway('spiral', 6, 25)] },
};

export const sanctumArt: Sprite = {
  parts: [
    { shape: 'poly', points: [[1.4, 0], [0.7, 1.2], [-0.7, 1.2], [-1.4, 0], [-0.7, -1.2], [0.7, -1.2]], fill: C.abyss, stroke: 'team', width: 0.1 },
    { shape: 'poly', points: [[0.9, 0], [0.45, 0.78], [-0.45, 0.78], [-0.9, 0], [-0.45, -0.78], [0.45, -0.78]], fill: 'team-dark' },
    { part: 'eye', shape: 'ellipse', x: 0, y: 0, rx: 0.5, ry: 0.3, fill: C.pearl },
    { part: 'eye', shape: 'circle', x: 0, y: 0, r: 0.18, fill: C.glow, stroke: C.abyss, width: 0.04 },
  ],
  anim: { idle: [pulse('eye', 3.5, 1.15)] },
};

export const nacreForgeArt: Sprite = {
  parts: [
    { shape: 'rect', x: -1.3, y: -1.1, w: 2.6, h: 2.2, round: 0.5, fill: C.shell, stroke: C.sand, width: 0.06 },
    { shape: 'ellipse', x: 0, y: 0, rx: 0.95, ry: 0.75, fill: 'team', stroke: C.pearl, width: 0.05 },
    { part: 'anvil', shape: 'rect', x: -0.4, y: -0.175, w: 0.8, h: 0.35, round: 0.2, fill: C.pearl },
    { part: 'spark', shape: 'circle', x: 0.45, y: 0.3, r: 0.08, fill: C.glow },
  ],
  anim: { idle: [pulse('spark', 0.8, 1.8), bob('anvil', 1.6, 0.05)] },
};

export const coralSpireArt: Sprite = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 1.0, fill: C.sand, stroke: C.shell, width: 0.06 },
    coralBranch('branches', 0, 0, 0.8, 0.5), coralBranch('branches', 0, 0, -0.6, 0.7),
    coralBranch('branches', 0, 0, -0.5, -0.8), coralBranch('branches', 0, 0, 0.7, -0.6),
    { shape: 'circle', x: 0, y: 0, r: 0.45, fill: 'team', stroke: C.pearl, width: 0.05 },
    { part: 'tip', shape: 'circle', x: 0, y: 0, r: 0.2, fill: C.glow },
  ],
  anim: { idle: [sway('branches', 3, 4), pulse('tip', 2, 1.2)], attack: [pulse('tip', 0.4, 1.9)] },
};

export const sonarPolypArt: Sprite = {
  parts: [
    { part: 'ring', shape: 'circle', x: 0, y: 0, r: 1.1, stroke: C.glow, width: 0.04 },
    { shape: 'circle', x: 0, y: 0, r: 0.75, fill: 'team', stroke: C.pearl, width: 0.05 },
    { part: 'tendrils', shape: 'line', from: [0, 0], to: [0, 0.95], stroke: 'team-light', width: 0.06 },
    { part: 'tendrils', shape: 'line', from: [0, 0], to: [0.8, -0.5], stroke: 'team-light', width: 0.06 },
    { part: 'tendrils', shape: 'line', from: [0, 0], to: [-0.8, -0.5], stroke: 'team-light', width: 0.06 },
    { shape: 'circle', x: 0, y: 0, r: 0.28, fill: C.pearl, stroke: C.glow, width: 0.05 },
  ],
  anim: { idle: [pulse('ring', 1.5, 1.4), sway('tendrils', 2.5, 10)] },
};

// ---------------------------------------------------------------------------
// Sounds: bubbly pops, sonar pings, whale-song sweeps.
// ---------------------------------------------------------------------------

/** A rising bubble pop. */
const pop = (f: number, delay = 0, gain = 0.35): Sound[number] => ({
  wave: 'sine', freq: [f, f * 2.2], duration: 0.08, delay, attack: 0.005, gain,
});
/** A sonar ping with a quieter echo. */
const ping = (f: number, gain = 0.3): Sound => [
  { wave: 'sine', freq: f, duration: 0.35, attack: 0.01, gain },
  { wave: 'sine', freq: f, duration: 0.3, delay: 0.25, attack: 0.01, gain: gain * 0.4 },
];
const splash = (gain = 0.3, cutoff = 1800): Sound[number] => ({
  wave: 'noise', duration: 0.25, gain, filter: { type: 'lowpass', freq: cutoff },
});

export const sounds = {
  bubbles: (base: number): Sound => [pop(base), pop(base * 1.3, 0.06), pop(base * 0.9, 0.12)],
  ready: (base: number): Sound => [...ping(base), pop(base / 2, 0.1, 0.2)],
  death: (base: number): Sound => [
    { wave: 'triangle', freq: [base, base / 4], duration: 0.6, gain: 0.35 },
    splash(0.25),
    pop(base * 1.5, 0.1, 0.2), pop(base * 1.8, 0.2, 0.15),
  ],
  snap: (base: number): Sound => [{ wave: 'square', freq: [base * 2, base], duration: 0.05, gain: 0.2, filter: { type: 'lowpass', freq: 3000 } }, splash(0.15, 2500)],
  jet: (base: number): Sound => [{ wave: 'noise', duration: 0.15, gain: 0.25, filter: { type: 'bandpass', freq: base * 4 } }, pop(base)],
  beam: (base: number): Sound => [{ wave: 'saw', freq: [base, base * 1.5], duration: 0.3, gain: 0.15, filter: { type: 'lowpass', freq: 2400 } }, { wave: 'sine', freq: base * 2, duration: 0.3, gain: 0.15 }],
  song: (base: number): Sound => [
    { wave: 'sine', freq: [base, base * 1.5], duration: 1.2, attack: 0.3, gain: 0.3 },
    { wave: 'triangle', freq: [base * 1.5, base], duration: 1.0, delay: 0.4, attack: 0.2, gain: 0.2, filter: { type: 'lowpass', freq: 900 } },
  ],
  ping,
};
