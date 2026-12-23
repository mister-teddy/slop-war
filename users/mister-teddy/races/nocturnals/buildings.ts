// The graveyard: nothing stands straight, everything drips wax, and somebody is always looking out.
import type { Clips, Track } from '@slopwar/api';
import { FRONT, UP, add, fade, flicker, poly, pulse, sway, type Tones, type V3, type View } from '@slopwar/api/kit';
import { b } from './ids.ts';
import { C, FX, S, T } from './art.ts';
import { candle, headstone, lace, lancet, picture, plot } from './model.ts';

const creep: Track[] = [
  { part: 'mist-a', period: 5.2, keys: [{ t: 0, dx: 0, alpha: 0.55 }, { t: 0.5, dx: 0.09, alpha: 0.8 }, { t: 1, dx: 0, alpha: 0.55 }] },
  { part: 'mist-b', period: 6.4, keys: [{ t: 0, dx: 0, alpha: 0.75 }, { t: 0.5, dx: -0.1, alpha: 0.5 }, { t: 1, dx: 0, alpha: 0.75 }] },
];
const MIST = [[0.1, 0.12, 0.3], [0.4, 0.13, 0.28], [0.24, 0.1, 0.24], [0.62, 0.1, 0.22], [0.92, 0.1, 0.22]] as const;
const blink = (part: string, period = 4.6): Track => ({ part, period, keys: [{ t: 0, alpha: 1 }, { t: 0.88, alpha: 1 }, { t: 0.92, alpha: 0 }, { t: 0.96, alpha: 1 }, { t: 1, alpha: 1 }] });
const lit = (...parts: string[]): Track[] => parts.map((p, i) => pulse(p, 0.8 + i * 0.7, 0.78));

/** Two eyes in a dark place (part `eyes`). */
function peek(v: View, at: V3, w: number, r: number, near: number, color: `#${string}` = C.moon): void {
  for (const k of [1, -1]) {
    v.glow(add(at, [w * k, 0, 0]), r * 2.2, color, { near, part: 'eyes' });
    v.disc(add(at, [w * k, 0, 0]), FRONT, r, color, { near: near + 1e-3, part: 'eyes' });
    v.disc(add(at, [w * k * 0.9, 0, 0]), FRONT, r * 0.42, C.ink, { near: near + 2e-3, part: 'eyes' });
  }
}

/** A pointed doorway with nobody's name on it. */
function doorway(v: View, at: V3, w: number, h: number, near: number): void {
  const P = (x: number, z: number): V3 => add(at, [x * w, 0, z * h]);
  const arch = (k: number): V3[] => [P(-k, 0), P(k, 0), P(k, 0.62), P(k * 0.62, 0.62 + k * 0.24), P(0, 0.72 + k * 0.28), P(-k * 0.62, 0.62 + k * 0.24), P(-k, 0.62)];
  poly(v, arch(1.28), T.slate[1], { near });
  poly(v, arch(1), C.dark, { near: near + 1e-3 });
}

/** A round tower that has given up on being vertical. */
function tower(v: View, at: V3, r: number, h: number, lean: number, near: number): void {
  const axis: V3 = [lean * h, 0, h];
  v.lathe(at, axis, [[0, r * 1.12], [0.1, r], [0.86, r * 0.92], [0.9, r * 1.16], [1, r * 1.16]], T.stone, { near, sharp: true });
  lancet(v, add(at, [lean * h * 0.55, r * 0.96, h * 0.5]), r * 0.3, r * 1.1, near + 0.01);
  const top = add(at, axis);
  v.lathe(top, [lean * h * 0.9, 0, h * 0.62], [[0, r * 1.36], [0.12, r * 1.2], [0.55, r * 0.5], [1, 0.012]], T.team, { near: near + 0.02 });
  v.line(add(top, [lean * h * 0.9, 0, h * 0.62]), add(top, [lean * h * 0.96, 0, h * 0.62 + 0.12]), T.iron[1], 0.03, { near: near + 0.019 });
}

// --- the crypt, in its three ages ----------------------------------------------------

function crypt(v: View, age: 1 | 2 | 3): Clips {
  plot(v, 1, MIST);
  if (age > 1) {
    // the moon rents the room upstairs
    const at: V3 = [age === 3 ? -0.36 : 0.5, -0.5, age === 3 ? 1.02 : 0.96];
    v.glow(at, 0.7, C.moon, { near: -4, part: 'moon' });
    v.disc(at, FRONT, 0.48, '#fff3bd', { near: -3.95, stroke: v.ink, width: 0.035 });
    for (const [x, z, r] of [[-0.2, 0.18, 0.1], [0.16, 0.26, 0.07], [-0.3, -0.06, 0.06]] as const) v.disc(add(at, [x, 0.01, z]), FRONT, r, '#e6cf86', { near: -3.94 });
    tower(v, [-0.72, -0.16, 0.08], 0.19, 0.8, -0.08, -1.5);
  }
  if (age === 3) {
    // a clock that only knows one time
    const at: V3 = [0.62, -0.26, 0.08];
    v.lathe(at, [0.1, 0, 0.98], [[0, 0.33], [0.08, 0.28], [0.94, 0.26], [1, 0.33]], T.slate, { near: -1.6, sharp: true });
    v.lathe(add(at, [0.1, 0, 0.98]), [0.08, 0, 0.42], [[0, 0.38], [0.14, 0.32], [0.55, 0.12], [1, 0.012]], T.team, { near: -1.58 });
    const face = add(at, [0.08, 0.29, 0.76]);
    v.glow(face, 0.36, C.flame, { near: -1.57, part: 'moon' });
    v.disc(face, FRONT, 0.2, '#fff6d2', { near: -1.56, stroke: v.ink, width: 0.04 });
    v.line(face, add(face, [0, 0, 0.15]), v.ink, 0.03, { near: -1.55 });
    v.line(face, add(face, [0.004, 0, 0.1]), v.ink, 0.045, { near: -1.55 });
    v.line(face, add(face, [0.12, 0, -0.06]), C.wine, 0.018, { near: -1.54, part: 'hand' });
  }
  // a stone house with a steep hat
  v.box([0, -0.04, 0.42], [0.52, 0.42, 0.32], T.stone, { near: 0 });
  for (const [x, z, w] of [[-0.4, 0.34, 0.1], [0.38, 0.52, 0.09]] as const) v.line([x - w, 0.385, z], [x + w, 0.385, z], T.stone[1], 0.022, { near: 0.01 });
  const [e, r]: [number, number] = [0.68, 1.3];
  for (const k of [-1, 1]) poly(v, [[e * k, 0.5, 0.66], [0, 0.5, r], [0, -0.52, r], [e * k, -0.52, 0.66]], fade(v, [0, 0, r], [e * k, 0, 0.66], T.velvet), { near: 0.5 });
  poly(v, [[-0.56, 0.44, 0.72], [0.56, 0.44, 0.72], [0, 0.44, 1.2]], fade(v, [0, 0.44, 1.2], [0, 0.44, 0.72], T.stone), { near: 0.6 });
  for (const k of [-1, 1]) {
    v.limb([e * k, 0.52, 0.65], [0, 0.52, r + 0.02], 0.05, T.team, { near: 0.62 });
    v.mass([{ at: [e * k * 1.02, 0.54, 0.66], r: 0.08 }], T.bone, { near: 0.63 });
  }
  v.lathe([0, 0.52, r], [0, 0, 0.24], [[0, 0.07], [0.35, 0.035], [0.55, 0.075], [1, 0.006]], T.bone, { near: 0.64 });
  v.glow([0, 0.46, 0.9], 0.26, C.flame, { near: 0.65, part: 'glow' });
  v.disc([0, 0.46, 0.89], FRONT, 0.12, C.flame, { near: 0.66, stroke: T.slate[1], width: 0.045 });
  for (const g of [0.4, 1.18]) v.line([Math.cos(g * 2) * 0.11, 0.47, 0.89 + Math.sin(g * 2) * 0.11], [-Math.cos(g * 2) * 0.11, 0.47, 0.89 - Math.sin(g * 2) * 0.11], T.slate[1], 0.022, { near: 0.67 });
  // the door, its curtains, and who is behind them
  doorway(v, [0, 0.4, 0.12], 0.25, 0.56, 1);
  peek(v, [0, 0.42, 0.4], 0.085, 0.05, 1.1);
  for (const k of [-1, 1]) poly(v, [[0.25 * k, 0.43, 0.56], [0.06 * k, 0.43, 0.6], [0.13 * k, 0.43, 0.42], [0.2 * k, 0.43, 0.34], [0.12 * k, 0.43, 0.13], [0.25 * k, 0.43, 0.13]], fade(v, [0.1 * k, 0.43, 0.6], [0.25 * k, 0.43, 0.13], T.team), { near: 1.2, part: 'drapes' });
  for (const k of [-1, 1]) v.lathe([0.4 * k, 0.5, 0.1], [0.02 * k, 0, 0.58], [[0, 0.1], [0.12, 0.07], [0.86, 0.062], [1, 0.11]], T.stone, { near: 1.3, sharp: true });
  v.box([0, 0.62, 0.13], [0.36, 0.12, 0.04], T.slate, { near: 1.4 });
  headstone(v, [-0.72, 0.52, 0.1], 0.14, 0.4, -0.16, 2);
  for (const [i, [x, y, h]] of ([[-0.5, 0.74, 0.2], [0.5, 0.74, 0.24]] as const).entries()) candle(v, [x, y, 0.1], h, 0.05, 3 + i * 0.01);
  return { idle: [...creep, blink('eyes'), ...lit('flame', 'glow'), sway('drapes', 3.6, 1.2), ...(age > 1 ? [pulse('moon', 3.4, 0.7)] : []), ...(age === 3 ? [{ part: 'hand', period: 6, keys: [{ t: 0, rotate: 0 }, { t: 1, rotate: 360 }] }] : [])] };
}

export const oldCrypt = b.building({
  name: 'Old Crypt',
  desc: 'The door is open. It was not open before. Trains Sextons, and grave mist creeps out around it.',
  role: 'townhall', footprint: 'large', hp: 1500, armor: 1, spread: 10, trains: ['sexton'],
  art: picture((v) => crypt(v, 1)),
  sound: { ready: S.bell, death: S.crumble },
});

export const moonMausoleum = b.building({
  name: 'Moon Mausoleum',
  desc: 'The moon has taken a room at the back. Unlocks tier 2.',
  role: 'tech', techLevel: 2, upgradeOf: 'old-crypt', footprint: 'large', hp: 1900, armor: 1, spread: 12,
  art: picture((v) => crypt(v, 2)),
  sound: { ready: S.bell, death: S.crumble },
});

export const midnightCourt = b.building({
  name: 'Midnight Court',
  desc: 'The clock stopped at twelve and nobody complained. Unlocks tier 3.',
  role: 'tech', techLevel: 3, upgradeOf: 'moon-mausoleum', footprint: 'large', hp: 2300, armor: 2, spread: 14,
  art: picture((v) => crypt(v, 3)),
  sound: { ready: S.organ, death: S.crumble },
});

// --- Candle Row --------------------------------------------------------------------

function candleRowArt(v: View): Clips {
  plot(v, 0.94, [[0.14, 0.12, 0.26], [0.42, 0.11, 0.26]]);
  // one long tomb, buried in its own wax
  v.box([0, 0, 0.24], [0.72, 0.36, 0.14], T.slate, { near: 0 });
  v.box([0, 0, 0.42], [0.8, 0.42, 0.05], T.stone, { near: 0.1 });
  poly(v, [[-0.24, 0.43, 0.46], [0.24, 0.43, 0.46], [0.24, 0.43, 0.2], [0, 0.43, 0.08], [-0.24, 0.43, 0.2]], fade(v, [0, 0.43, 0.46], [0, 0.43, 0.08], T.team), { near: 0.2, part: 'drapes' });
  v.curve([[-0.24, 0.44, 0.2], [0, 0.44, 0.08], [0.24, 0.44, 0.2]], C.lace, 0.045, { near: 0.21, part: 'drapes' });
  v.mass([{ at: [-0.42, 0.02, 0.48], r: [0.28, 0.24, 0.07] }, { at: [0.06, -0.04, 0.48], r: [0.32, 0.26, 0.07] }, { at: [0.5, 0.04, 0.48], r: [0.24, 0.22, 0.07] }], T.wax, { near: 0.3 });
  for (const [x, l] of [[-0.6, 0.2], [-0.46, 0.12], [0.42, 0.22], [0.58, 0.13]] as const) v.limb([x, 0.4, 0.48], [x, 0.43, 0.48 - l], 0.05, T.wax, { near: 0.31 });
  for (const [i, [x, y, h, r]] of ([[0.04, -0.16, 0.86, 0.13], [-0.36, -0.14, 0.58, 0.11], [0.42, -0.12, 0.66, 0.11], [-0.58, 0.1, 0.34, 0.09], [-0.18, 0.14, 0.4, 0.1], [0.24, 0.16, 0.3, 0.09], [0.6, 0.12, 0.42, 0.09]] as const).entries()) {
    const part = i % 2 ? 'flame' : 'flame-b';
    candle(v, [x, y, 0.48], h, r, 1 + i * 0.01 + y, { flame: part, halo: 0.34 });
    if (i === 0) v.hoop([x, y, 0.86], UP, r * 1.04, 'team', 0.09, { near: 1.005 + y });
  }
  // the biggest one has a face when nobody is looking
  for (const k of [1, -1]) v.disc([0.04 + 0.05 * k, -0.02, 1.08], FRONT, 0.026, C.ink, { near: 0.86, part: 'eyes' });
  v.curve([[-0.01, -0.02, 0.99], [0.04, -0.02, 0.965], [0.09, -0.02, 0.99]], C.ink, 0.022, { near: 0.86 });
  return { idle: [...creep, ...lit('flame', 'flame-b'), blink('eyes', 3.8), sway('drapes', 3, 1.4)] };
}

export const candleRow = b.building({
  name: 'Candle Row',
  desc: 'Room for 8 supply. One candle each, and the mist follows the light.',
  role: 'supply', footprint: 'small', hp: 380, armor: 0, spread: 5,
  art: picture(candleRowArt),
  sound: { ready: S.whisper, death: S.glass },
});

// --- Fog Well ----------------------------------------------------------------------

function fogWellArt(v: View): Clips {
  plot(v, 1, [[0.08, 0.14, 0.34], [0.42, 0.14, 0.32], [0.25, 0.13, 0.36], [0.6, 0.12, 0.26], [0.9, 0.12, 0.26]]);
  const ring: V3 = [0, 0.04, 0.08];
  v.lathe(ring, [0, 0, 0.5], [[0, 0.64], [0.3, 0.6], [0.85, 0.6], [0.86, 0.68], [1, 0.68]], T.stone, { near: 0, sharp: true });
  for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) {
    const g = Math.PI * ((i + (row ? 0.5 : 0.15)) / 6);
    const [c, s] = [Math.cos(g) * 0.61, 0.04 + Math.sin(g) * 0.61];
    v.line([c, s, 0.16 + row * 0.17], [c, s, 0.29 + row * 0.17], T.stone[1], 0.024, { near: 0.01 });
  }
  v.hoop([0, 0.04, 0.34], UP, 0.606, 'team', 0.07, { near: 0.012 });
  v.disc([0, 0.04, 0.58], UP, 0.56, C.dark, { near: 0.1, stroke: v.ink, width: 0.03 });
  v.glow([0, 0.02, 0.62], 0.6, '#8f9fdc', { near: 0.11, part: 'glow' });
  peek(v, [0, 0.2, 0.6], 0.12, 0.06, 0.12);
  // cold air climbs out and changes its mind
  v.mass([{ at: [-0.3, 0.16, 0.62], r: [0.26, 0.18, 0.12] }, { at: [-0.46, 0.44, 0.46], r: [0.17, 0.12, 0.16] }, { at: [-0.5, 0.56, 0.22], r: [0.2, 0.12, 0.1] }], ['#dfe5ff', '#8b97d2'], { near: 0.3, part: 'mist-a', outline: false });
  // a crooked roof on two posts, and a rope that has been chewed
  for (const [x, t] of [[-0.56, -0.5], [0.56, 0.62]] as const) v.limb([x, 0, 0.3], [t, -0.04, 1.2], 0.055, T.wood, { near: x < 0 ? -0.5 : 0.4 });
  v.cyl([-0.52, -0.02, 1.02], [0.58, -0.02, 1.06], 0.05, T.wood, { near: 0.5 });
  v.line([0.02, 0, 1.02], [0.02, 0.02, 0.86], T.bone[1], 0.03, { near: 0.52, part: 'bucket' });
  v.lathe([0.02, 0.02, 0.64], [0, 0, 0.22], [[0, 0.1], [1, 0.15]], T.wood, { near: 0.53, part: 'bucket', sharp: true });
  v.hoop([0.02, 0.02, 0.74], UP, 0.13, T.iron[0], 0.035, { near: 0.531, part: 'bucket' });
  for (const [k, far] of [[-1, 1], [1, 0]] as const) poly(v, [[-0.82, 0.42 * k, 1.1], [0.86, 0.42 * k, 1.2], [0.72, -0.02, 1.56], [-0.62, -0.02, 1.46]], fade(v, [0, 0, 1.5], [0, 0.42 * k, 1.1], T.team), { near: far ? 0.55 : 0.6 });
  for (const [x, z] of [[-0.44, 1.2], [0.04, 1.28], [0.46, 1.26]] as const) v.line([x - 0.18, 0.3, z], [x + 0.18, 0.3, z + 0.02], T.velvet[1], 0.024, { near: 0.61 });
  candle(v, [0.52, 0.42, 0.58], 0.16, 0.06, 1);
  return { idle: [...creep, pulse('glow', 2.6, 0.5), blink('eyes', 5), sway('bucket', 2.8, 5), ...lit('flame')] };
}

export const fogWell = b.building({
  name: 'Fog Well',
  desc: 'Send the bucket down empty, pull it up full of cold air and opinions.',
  role: 'gas', footprint: 'medium', hp: 600, armor: 1,
  art: picture(fogWellArt),
  sound: { ready: S.whisper, death: S.crumble },
});

// --- Open Graves -------------------------------------------------------------------

function openGravesArt(v: View): Clips {
  plot(v, 1, [[0.06, 0.12, 0.3], [0.45, 0.12, 0.3], [0.7, 0.1, 0.26]]);
  // iron railings and a gate with the family colours
  for (const k of [-1, 1]) {
    v.box([0.36 * k, -0.6, 0.56], [0.09, 0.09, 0.46], T.stone, { near: -3 });
    v.lathe([0.36 * k, -0.6, 1.02], [0, 0, 0.2], [[0, 0.13], [0.3, 0.07], [0.55, 0.1], [1, 0.012]], T.stone, { near: -2.95 });
    for (const [i, x] of [0.52, 0.66, 0.8].entries()) { v.line([x * k, -0.52 + i * 0.12, 0.1], [x * k, -0.52 + i * 0.12, 0.74 - i * 0.05], T.iron[1], 0.035, { near: -2.9 }); v.blade([x * k, -0.52 + i * 0.12, 0.7 - i * 0.05], [x * k, -0.52 + i * 0.12, 0.88 - i * 0.05], 0.045, FRONT, T.iron, { near: -2.89 }); }
    v.line([0.44 * k, -0.52, 0.5], [0.86 * k, -0.2, 0.44], T.iron[1], 0.03, { near: -2.88 });
  }
  v.curve([[-0.36, -0.58, 0.98], [-0.2, -0.58, 1.28], [0, -0.58, 1.38], [0.2, -0.58, 1.28], [0.36, -0.58, 0.98]], T.iron[1], 0.05, { near: -2.87 });
  poly(v, [[-0.24, -0.55, 1.2], [0.24, -0.55, 1.2], [0.24, -0.55, 0.66], [0.12, -0.55, 0.56], [0, -0.55, 0.68], [-0.12, -0.55, 0.56], [-0.24, -0.55, 0.66]], fade(v, [0, -0.55, 1.2], [0, -0.55, 0.56], T.team), { near: -2.8, part: 'flags' });
  v.disc([0, -0.54, 0.98], FRONT, 0.09, C.moon, { near: -2.79, part: 'flags' });
  v.disc([0.045, -0.54, 1.0], FRONT, 0.075, T.velvet[1], { near: -2.78, part: 'flags' });
  // three beds, unmade
  for (const [i, [x, y]] of ([[-0.56, -0.06], [0.06, 0.06], [0.62, 0.0]] as const).entries()) {
    headstone(v, [x, y - 0.18, 0.1], 0.17, 0.42 + (i % 2) * 0.1, [-0.14, 0.08, 0.2][i]!, -1 + i * 0.01);
    v.face([[x - 0.17, y - 0.1, 0.13], [x + 0.17, y - 0.1, 0.13], [x + 0.19, y + 0.42, 0.13], [x - 0.19, y + 0.42, 0.13]], C.dark, { near: -0.9 + i * 0.01, both: true });
    v.mass([{ at: [x + 0.02, y + 0.48, 0.16], r: [0.22, 0.09, 0.09] }], T.soil, { near: 1 + i * 0.01 });
  }
  peek(v, [-0.56, 0.14, 0.18], 0.06, 0.036, 0.2);
  // one of them is up already
  v.limb([0.08, 0.36, 0.1], [0.12, 0.36, 0.46], 0.06, T.raccoon, { near: 0.5, part: 'paw' });
  v.mass([{ at: [0.13, 0.37, 0.52], r: [0.09, 0.07, 0.1] }], T.mask, { near: 0.51, part: 'paw' });
  for (const k of [-0.06, 0, 0.06]) v.limb([0.13 + k, 0.38, 0.56], [0.13 + k * 1.8, 0.38, 0.68], 0.025, T.mask, { near: 0.52, part: 'paw' });
  // and the spade is still warm
  v.limb([0.44, 0.62, 0.12], [0.36, 0.54, 0.78], 0.03, T.wood, { near: 2 });
  v.limb([0.29, 0.54, 0.77], [0.43, 0.54, 0.79], 0.03, T.wood, { near: 2.01 });
  v.mass([{ at: [0.5, 0.64, 0.14], r: [0.26, 0.17, 0.15] }], T.soil, { near: 2.1 });
  candle(v, [-0.8, 0.46, 0.1], 0.24, 0.06, 2.2);
  candle(v, [-0.68, 0.56, 0.1], 0.13, 0.05, 2.3);
  return { idle: [...creep, ...lit('flame'), sway('flags', 3, 1.8), blink('eyes', 3.4), { part: 'paw', period: 3.6, keys: [{ t: 0, rotate: 0, dy: 0 }, { t: 0.5, rotate: 0, dy: 0 }, { t: 0.6, rotate: 12, dy: -0.03 }, { t: 0.7, rotate: -10, dy: 0 }, { t: 0.8, rotate: 10, dy: -0.03 }, { t: 1, rotate: 0, dy: 0 }] }] };
}

export const openGraves = b.building({
  name: 'Open Graves',
  desc: 'Freshly dug, briefly occupied. Trains everyone who claws, bites or hooks.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1,
  trains: ['scrap-raccoon', 'quill-porcupine', 'playing-possum', 'hyena-butcher'],
  art: picture(openGravesArt),
  sound: { ready: S.creak, death: S.crumble },
});

// --- Moth Parlour ------------------------------------------------------------------

function moth(v: View, at: V3, s: number, near: number, part: string): void {
  for (const k of [1, -1]) {
    v.blade(at, add(at, [0.2 * s * k, 0.02, 0.11 * s]), 0.12 * s, FRONT, T.wax, { near, part, at: 0.7 });
    v.blade(at, add(at, [0.13 * s * k, 0.02, -0.09 * s]), 0.08 * s, FRONT, T.team, { near: near - 1e-3, part, at: 0.7 });
  }
  v.mass([{ at, r: [0.03 * s, 0.03 * s, 0.07 * s] }], T.mask, { near: near + 1e-3, part });
}

function mothParlourArt(v: View): Clips {
  plot(v, 1, MIST);
  v.disc([0, 0.1, 0.13], UP, 0.76, T.velvet[0], { near: -3, stroke: C.lace, width: 0.05 });
  // a lamp the size of a house, because the moths asked
  v.lathe([0, -0.26, 0.1], [0.02, 0, 0.26], [[0, 0.3], [0.4, 0.2], [1, 0.08]], T.iron, { near: -2 });
  v.limb([0.02, -0.26, 0.3], [0.05, -0.24, 0.96], 0.05, T.iron, { near: -1.9 });
  v.glow([0.05, -0.1, 0.78], 1.0, C.flame, { near: -1.85, part: 'glow' });
  v.disc([0.05, -0.2, 0.78], [0, 0.4, -1], 0.6, '#ffe7a6', { near: -1.8, both: true });
  const shade = v.lathe([0.05, -0.24, 0.78], [0.05, 0, 0.62], [[0, 0.82], [0.3, 0.62], [0.72, 0.4], [1, 0.3]], T.team, { near: -1.5 });
  for (const g of [0.14, 0.32, 0.5, 0.68, 0.86]) {
    const [c, s] = [Math.cos(g * Math.PI), Math.sin(g * Math.PI)];
    v.curve([[0.05 + c * 0.81, -0.24 + s * 0.81, 0.79], [0.07 + c * 0.6, -0.24 + s * 0.6, 0.99], [0.1 + c * 0.3, -0.24 + s * 0.3, 1.39]], T.velvet[1], 0.024, { near: shade + 1e-3 });
  }
  lace(v, [0.05, -0.24, 0.79], 0.82, 0.13, { near: shade + 2e-3 });
  v.hoop([0.1, -0.24, 1.39], UP, 0.3, C.lace, 0.05, { near: shade + 3e-3 });
  // a wing chair with someone small and patient in it
  const seat: V3 = [-0.1, 0.34, 0.12];
  v.box(add(seat, [0, 0.04, 0.12]), [0.25, 0.2, 0.09], T.velvet, { near: 1 });
  v.blade(add(seat, [0, -0.12, 0.1]), add(seat, [0, -0.14, 0.78]), 0.3, FRONT, T.velvet, { near: 0.9, at: 0.6 });
  for (const k of [1, -1]) v.mass([{ at: add(seat, [0.27 * k, 0.05, 0.26]), r: [0.07, 0.19, 0.08] }], T.velvet, { near: 1.1 });
  v.mass([{ at: add(seat, [0, 0.02, 0.3]), r: [0.13, 0.11, 0.13] }], T.loris, { near: 1.05 });
  v.mass([{ at: add(seat, [0, 0.04, 0.48]), r: [0.17, 0.13, 0.14] }], T.loris, { near: 1.06 });
  peek(v, add(seat, [0, 0.17, 0.48]), 0.066, 0.052, 1.07, '#ffd76a');
  // a table for one
  v.disc([0.5, 0.46, 0.34], UP, 0.19, T.wood[0], { near: 2, stroke: v.ink, width: 0.03 });
  v.limb([0.5, 0.46, 0.1], [0.5, 0.46, 0.32], 0.035, T.wood, { near: 1.9 });
  candle(v, [0.56, 0.42, 0.35], 0.16, 0.045, 2.1);
  v.lathe([0.42, 0.5, 0.35], [0, 0, 0.09], [[0, 0.04], [1, 0.07]], T.bone, { near: 2.2 });
  moth(v, [-0.62, 0.3, 0.86], 1, 3, 'moth-a');
  moth(v, [0.72, 0.16, 0.7], 0.8, 3, 'moth-b');
  moth(v, [0.34, 0.4, 0.98], 0.7, 3, 'moth-a');
  const fly = (part: string, p: number, k: number): Track => ({ part, period: p, keys: [{ t: 0, dx: 0, dy: 0 }, { t: 0.25, dx: 0.1 * k, dy: -0.08 }, { t: 0.5, dx: 0.02 * k, dy: -0.02 }, { t: 0.75, dx: -0.08 * k, dy: -0.1 }, { t: 1, dx: 0, dy: 0 }] });
  return { idle: [...creep, ...lit('flame'), pulse('glow', 2.8, 0.75), blink('eyes', 5.5), fly('moth-a', 3.1, 1), fly('moth-b', 2.4, -1)] };
}

export const mothParlour = b.building({
  name: 'Moth Parlour',
  desc: 'Tea at midnight, curses at one. Trains the ones with good manners and bad intentions.',
  role: 'production', requires: ['moon-mausoleum'], footprint: 'medium', hp: 900, armor: 1,
  trains: ['bone-jackal', 'lace-loris'],
  art: picture(mothParlourArt),
  sound: { ready: S.whisper, death: S.glass },
});

// --- Belfry ------------------------------------------------------------------------

function belfryArt(v: View): Clips {
  plot(v, 1, MIST);
  // four posts that lean on each other for support
  for (const [x, y] of [[-0.5, -0.5], [0.56, -0.5], [-0.62, 0.3], [0.62, 0.3]] as const) v.limb([x, y, 0.1], [x * 0.66 + 0.06, y * 0.62 - 0.06, 1.06], 0.07, T.wood, { near: y < 0 ? -3 : 0.5 });
  v.limb([-0.6, 0.3, 0.2], [0.48, 0.16, 0.88], 0.04, T.wood, { near: 0.4 });
  v.limb([0.6, 0.3, 0.2], [-0.4, 0.16, 0.86], 0.04, T.wood, { near: 0.41 });
  v.box([0, -0.12, 0.26], [0.38, 0.3, 0.18], T.wood, { near: -1 });
  doorway(v, [0, 0.19, 0.1], 0.14, 0.34, -0.9);
  // the bell
  const bell: V3 = [0.05, 0.1, 0.56];
  v.line([0.06, -0.02, 1.08], [0.05, 0, 0.98], T.iron[1], 0.05, { near: 0.9, part: 'bell' });
  v.lathe(bell, [0, 0, 0.42], [[0, 0.32], [0.16, 0.25], [0.6, 0.18], [0.92, 0.12], [1, 0.03]], ['#ffd98a', '#8a5a2a'], { near: 1, part: 'bell' });
  v.hoop(add(bell, [0, 0, 0.1]), UP, 0.27, v.ink, 0.1, { near: 1.01, part: 'bell' });
  v.hoop(add(bell, [0, 0, 0.1]), UP, 0.27, 'team', 0.065, { near: 1.02, part: 'bell' });
  v.mass([{ at: add(bell, [0, 0.1, -0.06]), r: 0.075 }], T.iron, { near: 1.03, part: 'bell' });
  // a steep hat of slates
  v.box([0.05, -0.08, 1.1], [0.52, 0.42, 0.045], T.wood, { near: 1.5 });
  const tip: V3 = [0.2, -0.16, 1.86];
  const corner = [[-0.5, 0.14, 1.12], [0.6, 0.14, 1.12], [0.62, -0.52, 1.12], [-0.52, -0.52, 1.12]] as const satisfies readonly V3[];
  poly(v, [corner[1], corner[2], tip], fade(v, tip, corner[1], T.velvet), { near: 1.59 });
  poly(v, [corner[0], corner[3], tip], fade(v, tip, corner[0], T.team), { near: 1.59 });
  poly(v, [corner[0], corner[1], tip], fade(v, tip, [0, 0.14, 1.12], T.team), { near: 1.6 });
  for (const [z, w] of [[1.28, 0.4], [1.46, 0.27], [1.62, 0.15]] as const) v.line([0.05 + (z - 1.12) * 0.2 - w, 0.14 - (z - 1.12) * 0.4, z], [0.05 + (z - 1.12) * 0.2 + w, 0.14 - (z - 1.12) * 0.4, z], T.velvet[1], 0.024, { near: 1.61 });
  v.line(tip, add(tip, [0.03, 0, 0.16]), T.iron[1], 0.03, { near: 1.55 });
  // guests, hanging
  for (const [i, [x, y]] of ([[-0.42, 0.36], [0.5, 0.38], [-0.24, 0.4]] as const).entries()) {
    const at: V3 = [x, y, 0.98 - (i % 2) * 0.02];
    const part = i % 2 ? 'hang-a' : 'hang-b';
    v.blade(at, add(at, [0, 0.02, -0.34]), 0.12, FRONT, T.bat, { near: 2, part, at: 0.45 });
    v.mass([{ at: add(at, [0, 0.03, -0.32]), r: [0.075, 0.06, 0.07] }], T.bat, { near: 2.01, part });
    for (const k of [1, -1]) { v.blade(add(at, [0.04 * k, 0.03, -0.36]), add(at, [0.07 * k, 0.03, -0.47]), 0.035, FRONT, T.bat, { near: 2.005, part }); v.disc(add(at, [0.03 * k, 0.1, -0.33]), FRONT, 0.018, C.moon, { near: 2.02, part }); }
  }
  // a spare wheel and a trunk going somewhere
  v.disc([-0.74, 0.5, 0.36], [0.2, 1, 0.2], 0.26, T.wood[1], { near: 2.98, stroke: v.ink, width: 0.03 });
  v.disc([-0.74, 0.51, 0.36], [0.2, 1, 0.2], 0.19, C.dark, { near: 2.985 });
  for (const g of [0.1, 0.77, 1.43]) v.line([-0.74 + Math.cos(g * 2) * 0.22, 0.5, 0.36 + Math.sin(g * 2) * 0.22], [-0.74 - Math.cos(g * 2) * 0.22, 0.5, 0.36 - Math.sin(g * 2) * 0.22], T.wood[0], 0.03, { near: 2.99 });
  v.box([0.6, 0.58, 0.2], [0.2, 0.12, 0.1], T.velvet, { near: 3 });
  candle(v, [0.62, 0.56, 0.3], 0.14, 0.05, 3.1);
  return { idle: [...creep, ...lit('flame'), sway('bell', 2.4, 7), sway('hang-a', 2.8, 4), sway('hang-b', 3.4, 4)] };
}

export const belfry = b.building({
  name: 'Belfry',
  desc: 'Anything that flies, rolls or sleeps upside down. Ring twice for service.',
  role: 'production', requires: ['moon-mausoleum'], footprint: 'medium', hp: 1100, armor: 1,
  trains: ['gargoyle-bat', 'hearse', 'vesper'],
  art: picture(belfryArt),
  sound: { ready: S.bell, death: S.crumble },
});

// --- Velvet Casket -----------------------------------------------------------------

function velvetCasketArt(v: View): Clips {
  plot(v, 1, MIST);
  v.box([0, 0.06, 0.16], [0.72, 0.52, 0.06], T.slate, { near: -3 });
  v.box([0, -0.04, 0.28], [0.54, 0.38, 0.06], T.stone, { near: -2.9 });
  poly(v, [[-0.2, 0.36, 0.34], [0.2, 0.36, 0.34], [0.3, 0.72, 0.13], [-0.3, 0.72, 0.13]], fade(v, [0, 0.36, 0.34], [0, 0.72, 0.13], T.team), { near: -2.5 });
  // stood upright, lid off, light on
  const box = (k: number, y: number): V3[] => [[-0.2 * k, y, 0.34], [0.2 * k, y, 0.34], [0.4 * k, y, 1.16], [0.24 * k, y, 0.34 + 1.2 * k], [-0.24 * k, y, 0.34 + 1.2 * k], [-0.4 * k, y, 1.16]];
  v.face([[0.52, -0.42, 0.34], [0.84, -0.36, 0.34], [1.0, -0.42, 1.0], [0.78, -0.46, 1.42], [0.46, -0.46, 1.4], [0.38, -0.44, 1.04]], T.wood, { near: -2, both: true });
  poly(v, box(1.12, -0.2), T.wood[1], { near: -1.6 });
  poly(v, box(1.1, -0.08), fade(v, [0, 0, 1.6], [0, 0, 0.3], T.wood), { near: -1.5 });
  poly(v, box(0.9, -0.06), fade(v, [0, 0, 1.4], [0, 0, 0.3], T.team), { near: -1.4 });
  v.glow([0, 0, 0.98], 0.6, C.violet, { near: -1.3, part: 'glow' });
  // buttoned velvet
  for (const [x, z] of [[-0.18, 0.84], [0.18, 0.84], [0, 0.66]] as const) v.disc([x, -0.04, z], FRONT, 0.024, C.flame, { near: -1.35 });
  // a cloak with nobody in it, waiting
  v.blade([0, 0.0, 1.16], [0, 0.04, 0.42], 0.3, FRONT, T.night, { near: -1.2, at: 0.75, part: 'cloak' });
  for (const k of [1, -1]) v.blade([0.03 * k, 0.02, 1.02], [0.24 * k, 0.02, 1.3], 0.13, FRONT, T.velvet, { near: -1.19, part: 'cloak' });
  peek(v, [0, 0.05, 1.12], 0.07, 0.042, -1.1, '#ff9a8a');
  // candle stands, and roses that were red this morning
  for (const k of [1, -1]) {
    v.limb([0.66 * k, 0.4, 0.2], [0.66 * k, 0.4, 0.62], 0.035, T.iron, { near: 1 });
    v.tube([[0.5 * k, 0.4, 0.72], [0.56 * k, 0.4, 0.6], [0.76 * k, 0.4, 0.6], [0.82 * k, 0.4, 0.72]], [0.025, 0.03, 0.03, 0.025], T.iron, { near: 1.1 });
    for (const [i, x] of [0.5, 0.66, 0.82].entries()) candle(v, [x * k, 0.4, i === 1 ? 0.62 : 0.7], i === 1 ? 0.24 : 0.14, 0.042, 1.2 + i * 0.01, { halo: 0.2 });
  }
  for (const [x, y] of [[-0.34, 0.66], [0.36, 0.7]] as const) {
    v.line([x + 0.12, y + 0.05, 0.14], [x, y, 0.2], '#4d6a3c', 0.03, { near: 3 });
    v.mass([{ at: [x, y, 0.23], r: 0.065 }], ['#e24a6c', '#7c1734'], { near: 3.1 });
  }
  return { idle: [...creep, ...lit('flame', 'glow'), blink('eyes', 4), sway('cloak', 3.6, 1.6)] };
}

export const velvetCasket = b.building({
  name: 'Velvet Casket',
  desc: 'Knock three times. Calls heroes, and calls them back, which they are used to.',
  role: 'production', footprint: 'medium', hp: 900, armor: 1, trains: ['count-flitter', 'lady-wither'],
  art: picture(velvetCasketArt),
  sound: { ready: S.organ, death: S.crumble },
});

// --- Watching Stone ----------------------------------------------------------------

function watchingStoneArt(v: View): Clips {
  plot(v, 0.9, [[0.1, 0.12, 0.28], [0.42, 0.12, 0.28]]);
  v.box([0, 0, 0.2], [0.46, 0.36, 0.1], T.slate, { near: 0 });
  headstone(v, [0.02, 0.06, 0.28], 0.4, 1.12, 0.05, 1);
  const eye: V3 = [0.06, 0.09, 0.92];
  v.glow(eye, 0.56, C.moon, { near: 1.1, part: 'glow' });
  const lid = (z: number): V3[] => [add(eye, [-0.3, 0, 0]), add(eye, [-0.15, 0.01, z]), add(eye, [0.15, 0.01, z]), add(eye, [0.3, 0, 0])];
  poly(v, [...lid(0.19), ...lid(-0.17).reverse().slice(1, 3)], '#fff3bd', { near: 1.2 });
  v.disc(add(eye, [0, 0.02, 0]), FRONT, 0.135, 'team', { near: 1.3, part: 'eye', stroke: v.ink, width: 0.025 });
  v.disc(add(eye, [0, 0.03, 0]), FRONT, 0.062, C.ink, { near: 1.31, part: 'eye' });
  v.disc(add(eye, [-0.045, 0.04, 0.05]), FRONT, 0.028, '#ffffff', { near: 1.32, part: 'eye' });
  // ivy, a crack, and a sash someone tied on for luck
  v.curve([[-0.36, 0.08, 0.3], [-0.42, 0.08, 0.62], [-0.3, 0.08, 0.86], [-0.34, 0.08, 1.1]], '#4d6a3c', 0.035, { near: 1.4 });
  for (const [x, z] of [[-0.42, 0.46], [-0.36, 0.7], [-0.28, 0.92], [-0.38, 1.02]] as const) v.blade([x, 0.09, z], [x + 0.11, 0.1, z + 0.05], 0.06, FRONT, ['#8fb06a', '#4d6a3c'], { near: 1.41 });
  v.curve([[0.36, 0.08, 1.12], [0.26, 0.08, 1.16], [0.3, 0.08, 1.24], [0.2, 0.08, 1.3]], T.slate[1], 0.026, { near: 1.15 });
  poly(v, [[-0.4, 0.1, 0.62], [0.44, 0.1, 0.5], [0.44, 0.1, 0.38], [-0.4, 0.1, 0.5]], fade(v, [-0.4, 0, 0.5], [0.4, 0, 0.4], T.team), { near: 1.5 });
  for (const [x, y, h] of [[-0.34, 0.42, 0.18], [0.34, 0.42, 0.24], [0.5, 0.34, 0.13]] as const) candle(v, [x, y, y > 0.4 ? 0.12 : 0.1], h, 0.055, 2 + y);
  return {
    idle: [...creep, ...lit('flame', 'glow'), { part: 'eye', period: 5, keys: [{ t: 0, dx: 0 }, { t: 0.2, dx: 0.09 }, { t: 0.45, dx: 0.09 }, { t: 0.55, dx: -0.09 }, { t: 0.85, dx: -0.09 }, { t: 1, dx: 0 }] }],
    attack: [{ part: 'eye', period: 1.4, keys: [{ t: 0, scale: 1 }, { t: 0.08, scale: 1.3 }, { t: 0.4, scale: 1 }, { t: 1, scale: 1 }] }, flicker('glow', 0.7)],
  };
}

export const watchingStone = b.building({
  name: 'Watching Stone',
  desc: 'Here lies nobody. Sees what hides, and its look is cold enough to hurt.',
  role: 'defense', footprint: 'small', hp: 440, armor: 1, detector: true,
  weapons: [{ name: 'Cold Look', fx: FX.frost, damage: 19, cooldown: 1.4, range: 7, targets: 'both', slow: { amount: 0.2, duration: 1.5 }, projectile: { speed: 15, look: 'spirit' } }],
  art: picture(watchingStoneArt),
  sound: { attack: S.chill, ready: S.whisper, death: S.crumble },
});

// --- Night School ------------------------------------------------------------------

function nightSchoolArt(v: View): Clips {
  plot(v, 1, MIST);
  // shelves of books nobody returned
  v.box([-0.1, -0.5, 0.62], [0.66, 0.14, 0.54], T.wood, { near: -3 });
  const spines: readonly Tones[] = [T.team, T.velvet, T.wax, T.night, T.team, T.stone, T.velvet];
  for (const [row, z] of [0.24, 0.6, 0.9].entries()) for (let i = 0; i < 8; i++) {
    const [x, h] = [-0.66 + i * 0.16, 0.2 + ((i * 7 + row * 3) % 4) * 0.02];
    poly(v, [[x, -0.35, z], [x + 0.12, -0.35, z], [x + 0.12, -0.35, z + h], [x, -0.35, z + h]], fade(v, [x, -0.35, z + h], [x, -0.35, z], spines[(i * 3 + row * 5) % spines.length]!), { near: -2.9 });
  }
  // the book that reads you
  v.lathe([0.02, 0.18, 0.1], [0, 0, 0.42], [[0, 0.34], [0.14, 0.18], [0.8, 0.14], [1, 0.3]], T.stone, { near: 0, sharp: true });
  const at: V3 = [0.02, 0.24, 0.62];
  const P = (x: number, z: number, lift = 0): V3 => add(at, [x, z * -0.24, z * 0.4 + lift]);
  poly(v, [P(-0.66, -0.52), P(0.66, -0.52), P(0.66, 0.56), P(-0.66, 0.56)], fade(v, P(-0.6, 0.5), P(0.6, -0.5), T.team), { near: 1 });
  for (const k of [1, -1]) {
    poly(v, [P(0, -0.42), P(0.3 * k, -0.48, 0.05), P(0.58 * k, -0.44), P(0.58 * k, 0.48), P(0.3 * k, 0.46, 0.05), P(0, 0.48)], fade(v, P(0.5 * k, 0.4), P(0, -0.4), T.wax), { near: 1.1 });
    for (const z of [0.3, 0.16, 0.02, -0.12]) v.line(P(0.12 * k, z, 0.02), P((0.5 - (z === -0.12 ? 0.2 : 0)) * k, z, 0.02), '#9a7f9c', 0.022, { near: 1.11 });
  }
  poly(v, [P(0, -0.42), P(0.22, -0.4, 0.2), P(0.26, 0.44, 0.24), P(0, 0.48)], fade(v, P(0, 0.4), P(0.26, 0, 0.2), T.wax), { near: 1.2, part: 'page' });
  v.glow(P(0, 0.05, 0.12), 0.56, C.violet, { near: 1.05, part: 'glow' });
  // ink, a quill, and last year's best pupil
  v.lathe([0.72, 0.42, 0.1], [0, 0, 0.24], [[0, 0.14], [0.6, 0.15], [0.8, 0.08], [1, 0.1]], T.iron, { near: 2 });
  v.blade([0.72, 0.42, 0.3], [0.94, 0.36, 0.94], 0.12, FRONT, T.team, { near: 1.99, part: 'quill', at: 0.6, vein: C.lace });
  v.mass([{ at: [-0.72, 0.42, 0.26], r: [0.17, 0.15, 0.15] }, { at: [-0.72, 0.5, 0.14], r: [0.1, 0.09, 0.07] }], T.bone, { near: 2 });
  for (const k of [1, -1]) v.disc([-0.72 + 0.065 * k, 0.56, 0.27], FRONT, 0.045, v.ink, { near: 2.1 });
  candle(v, [-0.72, 0.4, 0.38], 0.16, 0.055, 2.2);
  candle(v, [0.74, -0.44, 0.1], 0.52, 0.075, -2);
  return { idle: [...creep, ...lit('flame', 'glow'), sway('quill', 2.2, 4), { part: 'page', period: 4, keys: [{ t: 0, scale: 1, alpha: 1 }, { t: 0.6, scale: 1 }, { t: 0.7, scale: 0.94, rotate: -3 }, { t: 0.8, scale: 1.02, rotate: 2 }, { t: 1, scale: 1, rotate: 0 }] }] };
}

export const nightSchool = b.building({
  name: 'Night School',
  desc: 'Lessons in quills, cleavers and cold air. Attendance is eternal.',
  role: 'research', footprint: 'medium', hp: 800, armor: 1,
  art: picture(nightSchoolArt),
  sound: { ready: S.whisper, death: S.crumble },
});
