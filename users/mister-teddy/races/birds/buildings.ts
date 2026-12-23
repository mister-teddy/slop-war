// The fairground, modelled in 3D and drawn once from the south: striped canvas, bunting, brass and light bulbs.
import { type Clips, type PaintColor, type Track } from '@slopwar/api';
import { b } from './ids.ts';
import { FRONT, ORDER, UP, add, bob, fade, flicker, mul, poly, puffs, pulse, shade, spin, steam, sub, sway, throb, type Fill, type Profile, type Tones, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from './art.ts';
import { picture, star } from './model.ts';

const SAWDUST: Tones = ['#f0d09a', '#b98d55'];
const COPPER: Tones = ['#ffb37a', '#9a4f2a'];
const GLOW = '#ffd76a';

/** The circus ring every building stands in: a striped kerb around sawdust. */
function ring(v: View, x: number, y: number, r: number, h = 0.1, n = 24): void {
  v.disc([x + 0.04, y - 0.05, 0], UP, r * 0.98, '#0000002e', ORDER);
  const kerb: Profile = [[0, r], [1, r]];
  v.lathe([x, y, 0], [0, 0, h], kerb, T.cream, { ...ORDER, sharp: true });
  v.gores([x, y, 0], [0, 0, h], kerb, n, ['team', null], { ...ORDER, sharp: true });
  v.disc([x, y, h], UP, r, 'team-dark', { ...ORDER, stroke: C.ink, width: 0.02 });
  v.disc([x, y, h], UP, r * 0.9, shade(...v.at([x, y, h]), r, SAWDUST), ORDER);
}
/** A striped tent: walls `wall` tall, a scalloped eave and a sweeping roof `roof` tall. */
function tent(v: View, at: V3, r: number, wall: number, roof: number, n = 16): V3 {
  const sides: Profile = [[0, r * 0.88], [1, r * 0.9]];
  v.lathe(at, [0, 0, wall], sides, T.cream, { ...ORDER, sharp: true });
  v.gores(at, [0, 0, wall], sides, n, ['team', null], { ...ORDER, sharp: true });
  const eave = add(at, [0, 0, wall * 0.94]);
  const top: Profile = [[0, r], [0.3, r * 0.68], [0.65, r * 0.28], [1, 0.03]];
  v.lathe(eave, [0, 0, roof], top, T.cream, ORDER);
  v.gores(eave, [0, 0, roof], top, n, [null, 'team'], ORDER);
  v.hoop(eave, UP, r, C.gold, 0.045, ORDER);
  return add(eave, [0, 0, roof]);
}
/** A tent flap standing open on the front of a round wall. */
function flapDoor(v: View, x: number, y: number, z: number, w: number, h: number): void {
  poly(v, [[x - w, y, z], [x - w * 0.75, y, z + h * 0.7], [x, y, z + h], [x + w * 0.75, y, z + h * 0.7], [x + w, y, z]], '#3a1f38');
  v.glow([x, y + 0.01, z + h * 0.3], w * 1.1, GLOW, { ...ORDER, part: 'lights' });
  for (const k of [-1, 1]) poly(v, [[x + k * w * 1.25, y + 0.02, z], [x + k * w * 0.9, y + 0.02, z + h * 0.8], [x, y + 0.02, z + h * 1.06], [x + k * w * 0.5, y + 0.02, z + h * 0.45], [x + k * w * 0.62, y + 0.02, z]], k < 0 ? 'team-light' : 'team');
}
function pennant(v: View, p: V3, h = 0.3, part = 'flag'): void {
  v.line(p, add(p, [0, 0, h]), C.gold, 0.03, ORDER);
  poly(v, [add(p, [0.01, 0, h]), add(p, [h * 0.95, 0, h * 0.72]), add(p, [0.01, 0, h * 0.42])], 'team', { part });
  v.mass([{ at: add(p, [0, 0, h + 0.02]), r: 0.035 }], T.gold, ORDER);
}
/** A sagging string of little flags. */
function bunting(v: View, a: V3, c: V3, n: number, sag = 0.12): void {
  const p = (t: number): V3 => add(add(a, mul(sub(c, a), t)), [0, 0, -sag * 4 * t * (1 - t)]);
  v.curve([a, p(0.25), p(0.5), p(0.75), c], C.rope, 0.02, ORDER);
  for (let i = 0; i < n; i++) {
    const q = p((i + 0.5) / n);
    poly(v, [add(q, [-0.045, 0, 0]), add(q, [0.045, 0, 0]), add(q, [0, 0, -0.11])], ['team', C.cream, C.gold][i % 3] as PaintColor);
  }
}
/** Light bulbs that blink together. */
function bulbs(v: View, pts: readonly V3[], part = 'lights', r = 0.028): void {
  for (const p of pts) v.disc(p, FRONT, r, C.spark, { ...ORDER, part, stroke: C.darkGold, width: 0.01 });
}
const arc = (x: number, y: number, z: number, r: number, n: number, from = 0, to = Math.PI): V3[] =>
  Array.from({ length: n }, (_, i): V3 => { const g = from + ((to - from) * i) / (n - 1); return [x + Math.cos(g) * r, y, z + Math.sin(g) * r]; });
const lively = (...more: Track[]): Clips => ({
  idle: [pulse('lights', 1.6, 0.5), sway('flag', 2, 9), ...more],
  attack: [pulse('lights', 0.5, 0.4), sway('flag', 0.8, 14), ...more],
});

// --- Ring Tent ---------------------------------------------------------------------

function nestArt(v: View): Clips {
  ring(v, 0, 0.02, 0.96);
  const top = tent(v, [0, -0.06, 0.1], 0.74, 0.44, 0.86);
  pennant(v, top, 0.24);
  flapDoor(v, 0, 0.6, 0.1, 0.17, 0.42);
  for (const x of [-0.72, 0.72]) {
    v.limb([x, 0.5, 0.1], [x, 0.5, 0.62], 0.028, T.gold, ORDER);
    v.mass([{ at: [x, 0.5, 0.66], r: 0.06 }], T.team, ORDER);
  }
  bunting(v, [-0.72, 0.5, 0.6], [-0.1, 0.62, 0.62], 5);
  bunting(v, [0.1, 0.62, 0.62], [0.72, 0.5, 0.6], 5);
  v.cyl([-0.5, 0.62, 0.1], [-0.5, 0.62, 0.26], 0.1, T.team, { ...ORDER, cap: C.cream });
  star(v, [-0.5, 0.725, 0.18], FRONT, 0.06, C.gold, ORDER);
  return lively();
}

export const nest = b.building({
  name: 'Ring Tent',
  desc: 'Where the show begins. Trains Riggers and takes in the takings.',
  role: 'townhall',
  footprint: 'large', hp: 1500, armor: 1,
  trains: ['gleaner'],
  art: picture(nestArt),
  sound: { ready: S.fanfare, death: S.crash },
});

// --- Two-Ring Tent -----------------------------------------------------------------

function greatNestArt(v: View): Clips {
  ring(v, 0, 0.02, 0.97);
  for (const x of [-0.56, 0.56]) pennant(v, tent(v, [x, -0.22, 0.1], 0.36, 0.38, 0.5, 12), 0.18, 'flag');
  tent(v, [0, -0.06, 0.1], 0.66, 0.56, 0.42, 16);
  const top = tent(v, [0, -0.06, 0.88], 0.36, 0.16, 0.54, 12);
  pennant(v, top, 0.18);
  bulbs(v, arc(0, 0.54, 0.4, 0.3, 7));
  flapDoor(v, 0, 0.54, 0.1, 0.18, 0.46);
  bunting(v, [-0.8, 0.42, 0.62], [-0.3, 0.52, 0.66], 4);
  bunting(v, [0.3, 0.52, 0.66], [0.8, 0.42, 0.62], 4);
  for (const x of [-0.8, 0.8]) v.limb([x, 0.42, 0.1], [x, 0.42, 0.66], 0.028, T.gold, ORDER);
  return lively();
}

export const greatNest = b.building({
  name: 'Two-Ring Tent',
  desc: 'A second ring under a taller roof. Unlocks tier 2.',
  role: 'tech', upgradeOf: 'nest',
  techLevel: 2, footprint: 'large', hp: 2000, armor: 1,
  art: picture(greatNestArt),
  sound: { ready: S.fanfare, death: S.crash },
});

// --- Three-Ring Tent ---------------------------------------------------------------

function elderNestArt(v: View): Clips {
  ring(v, 0, 0.02, 0.98, 0.12, 20);
  for (const x of [-0.6, 0.6]) pennant(v, tent(v, [x, -0.3, 0.12], 0.34, 0.5, 0.5, 8), 0.18);
  tent(v, [0, -0.1, 0.12], 0.68, 0.5, 0.4, 14);
  tent(v, [0, -0.1, 0.82], 0.42, 0.12, 0.27, 10);
  const top = tent(v, [0, -0.1, 1.06], 0.22, 0.08, 0.22, 8);
  v.glow(add(top, [0, 0, 0.06]), 0.22, GLOW, { ...ORDER, part: 'lights' });
  star(v, add(top, [0, 0, 0.07]), [0, 1, 0.5], 0.12, C.gold, ORDER);
  for (const x of [-0.7, 0.7]) tent(v, [x, 0.36, 0.12], 0.22, 0.26, 0.36, 8);
  poly(v, [[-0.3, 0.56, 0.12], ...arc(0, 0.56, 0.36, 0.3, 9).reverse(), [0.3, 0.56, 0.12]], 'team-dark');
  bulbs(v, arc(0, 0.57, 0.38, 0.27, 5));
  flapDoor(v, 0, 0.58, 0.12, 0.17, 0.42);
  for (const [x, k] of [[-0.42, -1], [0.42, 1]] as const) {
    poly(v, [[x, 0.62, 0.2], [x + k * 0.1, 0.62, 1.5], [x + k * 0.42, 0.62, 1.4]], fade(v, [x, 0.62, 0.2], [x + k * 0.25, 0.62, 1.45], ['#fff3b0a0', '#fff3b000']), { stroke: false, part: k < 0 ? 'beam-l' : 'beam-r' });
    v.cyl([x - 0.05, 0.62, 0.12], [x + 0.05, 0.62, 0.26], 0.08, T.iron, { ...ORDER, cap: C.spark, edges: false });
  }
  return lively(sway('beam-l', 3, 7), sway('beam-r', 3.7, 7));
}

export const elderNest = b.building({
  name: 'Three-Ring Tent',
  desc: 'Three roofs, searchlights and a gold star. Unlocks tier 3.',
  role: 'tech', upgradeOf: 'great-nest',
  techLevel: 3, footprint: 'large', hp: 2500, armor: 2,
  art: picture(elderNestArt),
  sound: { ready: S.fanfare, death: S.crash },
});

// --- Podium ------------------------------------------------------------------------

function perchArt(v: View): Clips {
  ring(v, 0, 0.08, 0.9, 0.12, 20);
  const tub = (z: number, r: number, h: number, a: PaintColor): void => {
    const side: Profile = [[0, r], [1, r * 0.82]];
    v.lathe([0, 0.02, z], [0, 0, h], side, T.cream, { ...ORDER, sharp: true });
    v.gores([0, 0.02, z], [0, 0, h], side, 14, [a, null], { ...ORDER, sharp: true });
    v.disc([0, 0.02, z + h], UP, r * 0.82, C.gold, { ...ORDER, stroke: C.ink, width: 0.022 });
    v.disc([0, 0.02, z + h], UP, r * 0.7, 'team', ORDER);
  };
  tub(0.12, 0.66, 0.34, 'team');
  tub(0.46, 0.42, 0.32, 'team-dark');
  star(v, [0, 0.02, 0.785], UP, 0.24, C.cream, ORDER);
  v.limb([0, 0.02, 0.78], [0, 0.02, 1.5], 0.035, T.gold, ORDER);
  poly(v, [[0.02, 0.02, 1.48], [0.56, 0.02, 1.32], [0.02, 0.02, 1.1]], 'team', { part: 'flag' });
  v.mass([{ at: [0, 0.02, 1.54], r: 0.07 }], T.gold, ORDER);
  bulbs(v, Array.from({ length: 7 }, (_, i): V3 => { const g = Math.PI * (0.08 + 0.14 * i); return [Math.cos(g) * 0.62, 0.02 + Math.sin(g) * 0.62, 0.3]; }), 'lights', 0.04);
  return lively();
}

export const perch = b.building({
  name: 'Podium',
  desc: 'A painted tub with room for more performers. Provides supply.',
  role: 'supply',
  footprint: 'small', hp: 400, armor: 0,
  art: picture(perchArt),
  sound: { ready: S.drumroll, death: S.crash },
});

// --- Lemonade Boiler ---------------------------------------------------------------

function sapWellArt(v: View): Clips {
  ring(v, 0, 0.04, 0.94);
  v.box([-0.52, 0.02, 0.32], [0.26, 0.2, 0.22], T.wood, ORDER);
  for (const [x, y, z] of [[-0.62, -0.02, 0.58], [-0.46, 0.04, 0.58], [-0.54, 0.08, 0.68]] as const) v.lathe([x - 0.1, y, z], [0.2, 0, 0.02], [[0, 0.01], [0.2, 0.06], [0.5, 0.085], [0.8, 0.06], [1, 0.01]], ['#fff27a', '#e0a818'], ORDER);
  const at: V3 = [0.2, -0.08, 0.1];
  v.lathe(at, [0, 0, 1.1], [[0, 0.46], [0.08, 0.48], [0.7, 0.48], [0.88, 0.34], [1, 0.1]], COPPER, ORDER);
  for (const z of [0.16, 0.72]) v.hoop(add(at, [0, 0, z]), UP, 0.485, C.gold, 0.06, ORDER);
  poly(v, arc(0.2, 0.41, 0.5, 0.2, 12, 0, Math.PI * 1.84), '#fff6c0', { stroke: C.darkGold });
  poly(v, arc(0.2, 0.412, 0.5, 0.18, 9, Math.PI, Math.PI * 2), '#ffd93b', { part: 'juice', stroke: false });
  for (const [x, z, part] of [[0.14, 0.44, 'fizz0'], [0.26, 0.4, 'fizz1']] as const) v.disc([x, 0.42, z], FRONT, 0.026, C.white, { ...ORDER, part });
  v.cyl([0.2, -0.08, 1.16], [0.2, -0.08, 1.38], 0.07, T.gold, { ...ORDER, cap: C.ink });
  v.limb([0.2, 0.42, 0.26], [0.2, 0.6, 0.26], 0.035, T.gold, ORDER);
  v.lathe([0.2, 0.62, 0.1], [0, 0, 0.14], [[0, 0.07], [1, 0.095]], '#d9f4ff', { ...ORDER, sharp: true });
  const roof: Profile = [[0, 0.44], [1, 0.03]];
  for (const x of [-0.8, -0.26]) v.line([x, 0.24, 0.1], [x, 0.24, 0.92], C.gold, 0.035, ORDER);
  v.lathe([-0.53, 0.06, 0.9], [0, 0, 0.36], roof, T.cream, { ...ORDER, sharp: true });
  v.gores([-0.53, 0.06, 0.9], [0, 0, 0.36], roof, 12, ['team', null], { ...ORDER, sharp: true });
  pennant(v, [-0.53, 0.06, 1.24], 0.18);
  v.paint(0, puffs(...v.at([0.2, -0.08, 1.4]), 2));
  return lively(...steam(2, 2, [-0.1, -0.4]), bob('fizz0', 0.9, -0.08), bob('fizz1', 1.3, -0.1), throb('juice', 1.8, 1.04));
}

export const sapWell = b.building({
  name: 'Lemonade Boiler',
  desc: 'Fizzes gas from a vent into lemonade.',
  role: 'gas',
  footprint: 'medium', hp: 600, armor: 1,
  art: picture(sapWellArt),
  sound: { ready: S.sweet, death: S.crash },
});

// --- Performers' Wagon -------------------------------------------------------------

/** A wheel facing the camera. */
function cartWheel(v: View, x: number, y: number, r: number, part?: string): void {
  const o = part ? { ...ORDER, part } : ORDER;
  v.disc([x, y, r], FRONT, r, C.gold, { ...o, stroke: C.ink, width: 0.03 });
  v.disc([x, y + 0.005, r], FRONT, r * 0.72, '#5b3220', o);
  for (let i = 0; i < 3; i++) { const g = (i / 3) * Math.PI; v.line([x + Math.cos(g) * r * 0.75, y + 0.01, r + Math.sin(g) * r * 0.75], [x - Math.cos(g) * r * 0.75, y + 0.01, r - Math.sin(g) * r * 0.75], C.gold, 0.035, o); }
  v.disc([x, y + 0.02, r], FRONT, r * 0.24, 'team', { ...o, stroke: C.ink, width: 0.014 });
}
function roostArt(v: View): Clips {
  poly(v, [[-0.9, 0.7, 0], [0.9, 0.7, 0], [0.98, -0.4, 0], [-0.82, -0.4, 0]], '#0000002e', { stroke: false });
  v.box([0, 0, 0.62], [0.82, 0.42, 0.34], T.team, ORDER);
  v.box([0, 0.02, 0.26], [0.88, 0.46, 0.05], T.gold, ORDER);
  const front = 0.425;
  for (const x of [-0.74, 0.74]) poly(v, [[x - 0.05, front, 0.3], [x - 0.05, front, 0.95], [x + 0.05, front, 0.95], [x + 0.05, front, 0.3]], C.gold);
  // the bowed roof
  const bow = (y: number): V3[] => Array.from({ length: 9 }, (_, i): V3 => { const t = i / 8; return [-0.94 + 1.88 * t, y, 0.94 + Math.sin(Math.PI * t) * 0.3]; });
  poly(v, [...bow(0.5), ...bow(-0.46).reverse()], fade(v, [-0.9, -0.4, 1.2], [0.9, 0.5, 0.95], ['#fff8e6', '#d6b98c']));
  [1, 3, 5].forEach((i) => { const [p, q] = [bow(0.5), bow(-0.46)]; poly(v, [p[i]!, p[i + 1]!, q[i + 1]!, q[i]!], 'team', { stroke: false }); });
  v.paint(0, [{ shape: 'curve', start: v.at([-0.94, 0.5, 0.94]), segments: [{ cp1: v.at([0, 0.5, 1.54]), to: v.at([0.94, 0.5, 0.94]) }], stroke: C.gold, width: 0.05 }]);
  bulbs(v, bow(0.52).slice(1, -1).map((p) => add(p, [0, 0, -0.06])));
  // window, door and steps
  for (const x of [-0.44]) {
    poly(v, [[x - 0.17, front, 0.52], [x - 0.17, front, 0.82], [x + 0.17, front, 0.82], [x + 0.17, front, 0.52]], '#ffe9a0', { part: 'lights', stroke: C.darkGold });
    for (const k of [-1, 1]) poly(v, [[x + k * 0.17, front + 0.01, 0.84], [x + k * 0.02, front + 0.01, 0.84], [x + k * 0.15, front + 0.01, 0.52], [x + k * 0.17, front + 0.01, 0.52]], C.candy);
  }
  poly(v, [[0.22, front, 0.3], [0.22, front, 0.8], [0.36, front, 0.88], [0.5, front, 0.8], [0.5, front, 0.3]], fade(v, [0.36, front, 0.88], [0.36, front, 0.3], ['#d79a5b', '#6e4022']));
  star(v, [0.36, front + 0.02, 0.66], FRONT, 0.09, C.gold, ORDER);
  star(v, [-0.06, front + 0.02, 0.64], FRONT, 0.14, C.cream, ORDER);
  for (const [i, z] of [0.2, 0.1].entries()) v.box([0.36, 0.54 + i * 0.12, z / 2 + 0.02], [0.17, 0.06, z / 2 + 0.02], T.wood, ORDER);
  cartWheel(v, -0.52, 0.56, 0.24);
  cartWheel(v, 0.68, 0.56, 0.2);
  v.cyl([-0.6, -0.2, 1.08], [-0.6, -0.2, 1.36], 0.06, T.iron, { ...ORDER, cap: C.ink });
  v.paint(0, puffs(...v.at([-0.6, -0.2, 1.38]), 2));
  pennant(v, [0.62, -0.1, 1.08], 0.28);
  return lively(...steam(2, 2.2, [-0.2, -0.4]));
}

export const roost = b.building({
  name: 'Performers\' Wagon',
  desc: 'Trains Tumblers, Knife Throwers and, at tier 2, Fortune Tellers.',
  role: 'production',
  footprint: 'medium', hp: 1000, armor: 1,
  trains: ['flitterling', 'magpie', 'crow'],
  art: picture(roostArt),
  sound: { ready: S.organ, death: S.crash },
});

// --- Cannon Store ------------------------------------------------------------------

function dovecoteArt(v: View): Clips {
  ring(v, 0, 0.06, 0.92, 0.12, 20);
  // the cannon, muzzle to the sky
  v.box([-0.12, -0.1, 0.24], [0.3, 0.26, 0.14], T.wood, ORDER);
  const [a, axis]: [V3, V3] = [[-0.34, -0.12, 0.26], [0.72, 0.18, 0.92]];
  v.lathe(a, axis, [[0, 0.16], [0.12, 0.27], [0.5, 0.24], [0.86, 0.22], [0.9, 0.28], [1, 0.28]], T.iron, { ...ORDER, part: 'barrel' });
  for (const t of [0.24, 0.62]) v.hoop(add(a, mul(axis, t)), axis, 0.255, t < 0.5 ? 'team' : C.gold, 0.06, { ...ORDER, part: 'barrel' });
  v.disc(add(a, mul(axis, 1.01)), axis, 0.2, '#171020', { ...ORDER, part: 'barrel', both: true, stroke: C.ink, width: 0.02 });
  star(v, [-0.08, 0.17, 0.62], [-0.2, 1, 0.1], 0.13, C.gold, { ...ORDER, part: 'barrel' });
  cartWheel(v, -0.22, 0.3, 0.27);
  for (const [x, y, z] of [[0.4, 0.32, 0.24], [0.66, 0.3, 0.24], [0.53, 0.5, 0.24], [0.53, 0.38, 0.44]] as const) {
    v.mass([{ at: [x, y, z], r: 0.13 }], T.iron, ORDER);
    v.disc([x - 0.04, y + 0.06, z + 0.09], [-0.3, 0.6, 0.8], 0.03, '#ffffff90', ORDER);
  }
  v.curve([[-0.36, -0.1, 0.4], [-0.52, 0, 0.58], [-0.6, 0.04, 0.46]], C.rope, 0.035, ORDER);
  v.glow([-0.6, 0.04, 0.46], 0.14, C.spark, { ...ORDER, part: 'spark' });
  star(v, [-0.6, 0.04, 0.46], FRONT, 0.07, C.spark, { ...ORDER, part: 'spark' });
  return { idle: [flicker('spark', 0.2)], attack: [flicker('spark', 0.12), throb('barrel', 0.5, 1.05)] };
}

export const dovecote = b.building({
  name: 'Cannon Store',
  desc: 'Lets Tumblers climb into a cannonball and become Cannon Doves.',
  role: 'utility', requires: ['roost'],
  footprint: 'small', hp: 600, armor: 1,
  art: picture(dovecoteArt),
  sound: { ready: S.boom, death: S.boom },
});

// --- Hall of Mirrors ---------------------------------------------------------------

function mirror(v: View, x: number, y: number, z: number, w: number, h: number, part: string): void {
  const frame = (k: number): V3[] => [[x - w * k, y, z], [x - w * k, y, z + h * 0.62], ...arc(x, y, z + h * 0.62, w * k, 7).reverse(), [x + w * k, y, z]];
  poly(v, frame(1.22), fade(v, [x - w, y, z + h], [x + w, y, z], T.gold));
  poly(v, frame(0.95), fade(v, [x - w, y, z + h], [x + w, y, z], ['#f4fbff', '#8fb4d8']), { part });
  v.line([x - w * 0.5, y + 0.01, z + h * 0.3], [x + w * 0.1, y + 0.01, z + h * 0.8], '#ffffffc0', 0.05, { ...ORDER, part });
}
function owleryArt(v: View): Clips {
  ring(v, 0, 0.04, 0.95);
  v.box([0, -0.12, 0.5], [0.74, 0.3, 0.4], T.plum, ORDER);
  v.box([0, -0.12, 0.92], [0.8, 0.35, 0.04], T.gold, ORDER);
  for (const x of [-0.52, 0.52]) mirror(v, x, 0.2, 0.14, 0.15, 0.62, 'glint');
  // the spiral gate
  v.disc([0, 0.2, 1.02], FRONT, 0.42, C.gold, { ...ORDER, stroke: C.ink, width: 0.025 });
  [[0.38, C.cream], [0.3, C.plum], [0.22, C.cream], [0.14, C.plum], [0.06, C.cream]].forEach(([r, c], i) => v.disc([i % 2 ? 0.02 : 0, 0.205 + i * 0.002, 1.02 + (i % 2 ? 0.02 : 0)], FRONT, r as number, c as PaintColor, { ...ORDER, part: 'swirl' }));
  bulbs(v, arc(0, 0.22, 1.02, 0.4, 12, 0, Math.PI * 1.84));
  poly(v, [[-0.17, 0.21, 0.1], [-0.17, 0.21, 0.42], ...arc(0, 0.21, 0.42, 0.17, 7).reverse(), [0.17, 0.21, 0.1]], '#2a1838');
  v.glow([0, 0.22, 0.28], 0.18, C.crystal, { ...ORDER, part: 'lights' });
  for (const x of [-0.7, 0.7]) pennant(v, [x, -0.1, 0.95], 0.34);
  mirror(v, -0.4, 0.62, 0.1, 0.1, 0.36, 'glint');
  return lively({ part: 'swirl', period: 3, keys: [{ t: 0, rotate: 0, scale: 1 }, { t: 0.5, rotate: 180, scale: 0.92 }, { t: 1, rotate: 360, scale: 1 }] }, pulse('glint', 2.4, 0.75));
}

export const owlery = b.building({
  name: 'Hall of Mirrors',
  desc: 'Unlocks Hypnotists and researches Stand Still.',
  role: 'research', requires: ['great-nest'],
  footprint: 'medium', hp: 900, armor: 1,
  art: picture(owleryArt),
  sound: { ready: S.hypno, death: S.crash },
});

// --- Trapeze Rig -------------------------------------------------------------------

function aerieArt(v: View): Clips {
  ring(v, 0, 0.04, 0.95);
  const [l, r, y, h] = [-0.7, 0.7, -0.06, 1.42];
  // safety net
  poly(v, [[l + 0.1, 0.42, 0.42], [r - 0.1, 0.42, 0.42], [r - 0.18, -0.34, 0.42], [l + 0.18, -0.34, 0.42]], '#fff1d255', { stroke: C.rope });
  for (let i = 1; i < 6; i++) { const x = l + 0.12 + i * 0.193; v.line([x, 0.42, 0.42], [x * 0.93, -0.34, 0.42], C.rope, 0.012, ORDER); }
  for (const q of [-0.1, 0.16]) v.line([l + 0.13, q, 0.42], [r - 0.13, q, 0.42], C.rope, 0.012, ORDER);
  for (const [x, z] of [[l + 0.1, 0.42], [r - 0.1, 0.42]] as const) v.limb([x, 0.42, 0.1], [x, 0.42, z], 0.022, T.gold, ORDER);
  for (const x of [l, r]) {
    const side: Profile = [[0, 0.05], [1, 0.05]];
    v.lathe([x, y, 0.1], [0, 0, h], side, T.cream, { ...ORDER, sharp: true });
    for (let z = 0.2; z < h; z += 0.22) v.line([x - 0.045, y + 0.05, z], [x + 0.045, y + 0.05, z + 0.08], 'team', 0.06, ORDER);
    const k = x < 0 ? 1 : -1;
    v.box([x + k * 0.1, y, 0.96], [0.17, 0.13, 0.03], T.wood, ORDER);
    v.mass([{ at: [x, y, h + 0.14], r: 0.065 }], T.gold, ORDER);
  }
  v.line([l, y, h + 0.06], [r, y, h + 0.06], C.gold, 0.045, ORDER);
  bunting(v, [l, y + 0.04, h + 0.02], [r, y + 0.04, h + 0.02], 9, 0.1);
  for (const x of [-0.13, 0.13]) v.line([x * 0.8, y, h + 0.04], [x, y + 0.05, 0.8], C.rope, 0.02, { ...ORDER, part: 'swing' });
  v.limb([-0.17, y + 0.05, 0.8], [0.17, y + 0.05, 0.8], 0.026, T.gold, { ...ORDER, part: 'swing' });
  v.cyl([0.5, 0.66, 0.1], [0.5, 0.66, 0.24], 0.12, T.team, { ...ORDER, cap: C.cream });
  star(v, [0.5, 0.66, 0.245], UP, 0.09, C.gold, ORDER);
  const top = tent(v, [-0.46, 0.62, 0.1], 0.22, 0.2, 0.3, 10);
  pennant(v, top, 0.14);
  const swing = (p: number, d: number): Track => ({ part: 'swing', period: p, keys: [{ t: 0, rotate: -d, dx: d * 0.0055 }, { t: 0.5, rotate: d, dx: -d * 0.0055 }, { t: 1, rotate: -d, dx: d * 0.0055 }] });
  return { idle: [sway('flag', 2, 9), swing(2.4, 16)], attack: [sway('flag', 0.8, 14), swing(1.2, 30)] };
}

export const aerie = b.building({
  name: 'Trapeze Rig',
  desc: 'Trains High Strikers, Parasol Herons, Hypnotists, Trapeze Hawks and Candy Pelicans. At tier 3 a Trapeze Hawk can become a Ringmaster.',
  role: 'production', requires: ['great-nest'],
  footprint: 'medium', hp: 1100, armor: 1,
  trains: ['woodpecker', 'heron', 'owl', 'hawk', 'pelican'],
  art: picture(aerieArt),
  sound: { ready: S.swoosh, death: S.crash },
});

// --- Parade Ring -------------------------------------------------------------------

function stompingGroundArt(v: View): Clips {
  ring(v, 0, 0.02, 0.98, 0.16, 28);
  v.disc([0, 0.02, 0.165], UP, 0.6, '#c99d63', ORDER);
  star(v, [0, 0.02, 0.17], UP, 0.44, 'team', ORDER);
  for (const g of [0.9, 1.15, 1.4]) v.disc([Math.cos(g * Math.PI) * 0.74, 0.02 + Math.sin(g * Math.PI) * 0.74, 0.17], UP, 0.05, '#a87c46', ORDER);
  // the gate at the back
  for (const x of [-0.46, 0.46]) {
    v.box([x, -0.56, 0.6], [0.13, 0.12, 0.46], T.team, ORDER);
    v.box([x, -0.56, 1.08], [0.17, 0.16, 0.04], T.gold, ORDER);
    v.mass([{ at: [x, -0.56, 1.2], r: 0.1 }], T.gold, ORDER);
    star(v, [x, -0.43, 0.72], FRONT, 0.1, C.cream, ORDER);
  }
  const sign = [...arc(0, -0.5, 0.86, 0.42, 9), ...arc(0, -0.5, 0.86, 0.25, 9).reverse()];
  poly(v, sign, T.cream[0]);
  bulbs(v, arc(0, -0.48, 0.86, 0.335, 9), 'lights', 0.034);
  // podium drums and a plume stand
  for (const [x, y, k] of [[-0.6, 0.38, 1], [0.62, 0.36, 0.8]] as const) {
    const side: Profile = [[0, 0.2 * k], [1, 0.16 * k]];
    v.lathe([x, y, 0.16], [0, 0, 0.24 * k], side, T.cream, { ...ORDER, sharp: true });
    v.gores([x, y, 0.16], [0, 0, 0.24 * k], side, 12, ['team', null], { ...ORDER, sharp: true });
    v.disc([x, y, 0.16 + 0.24 * k], UP, 0.16 * k, C.gold, { ...ORDER, stroke: C.ink, width: 0.02 });
  }
  for (const k of [-1, 0, 1]) v.blade([0.62, 0.36, 0.36], [0.62 + k * 0.16, 0.36, 0.74 - Math.abs(k) * 0.06], 0.07, FRONT, k ? 'team' : T.cream, { ...ORDER, part: 'plume', at: 0.7 });
  bunting(v, [-0.96, 0.1, 0.5], [-0.46, -0.46, 0.92], 5);
  bunting(v, [0.46, -0.46, 0.92], [0.96, 0.1, 0.5], 5);
  for (const x of [-0.95, 0.95]) v.limb([x, 0.1, 0.1], [x, 0.1, 0.52], 0.026, T.gold, ORDER);
  return lively(sway('plume', 1.8, 6));
}

export const stompingGround = b.building({
  name: 'Parade Ring',
  desc: 'Trains the Calliope, the only act on foot.',
  role: 'production', requires: ['elder-nest'],
  footprint: 'large', hp: 1600, armor: 2,
  trains: ['ostrich'],
  art: picture(stompingGroundArt),
  sound: { ready: S.organ, death: S.crash },
});

// --- Grand Wheel -------------------------------------------------------------------

function skyThroneArt(v: View): Clips {
  ring(v, 0, 0.1, 0.96, 0.1, 26);
  const [y, z, r] = [-0.12, 0.98, 0.66];
  for (const x of [-0.42, 0.42]) v.limb([x, y - 0.1, 0.1], [0, y - 0.1, z], 0.04, T.gold, ORDER);
  const on = (g: number, k = 1): V3 => [Math.cos(g) * r * k, y, z + Math.sin(g) * r * k];
  for (let i = 0; i < 8; i++) v.line([0, y, z], on((i / 8) * Math.PI * 2), C.cream, 0.026, { ...ORDER, part: 'wheel' });
  const [cx, cy] = v.at([0, y, z]);
  for (const [k, w, c] of [[1, 0.05, C.gold], [0.62, 0.03, 'team']] as const) v.paint(0, [{ part: 'wheel', shape: 'ellipse', x: cx, y: cy, rx: r * k, ry: r * k * 0.8, fill: '#ffffff00', stroke: c, width: w }]);
  for (let i = 0; i < 8; i++) {
    const p = on((i / 8) * Math.PI * 2 + 0.2);
    v.mass([{ at: p, r: 0.105 }], i % 2 ? T.cream : T.team, { ...ORDER, part: 'wheel' });
  }
  for (let i = 0; i < 8; i++) v.disc(add(on((i / 8) * Math.PI * 2 + 0.6), [0, 0.02, 0]), FRONT, 0.026, C.spark, { ...ORDER, part: 'wheel' });
  for (const x of [-0.5, 0.5]) v.limb([x, y + 0.14, 0.1], [0, y + 0.14, z], 0.045, T.gold, ORDER);
  v.disc([0, y + 0.17, z], FRONT, 0.14, 'team', { ...ORDER, stroke: C.gold, width: 0.04 });
  star(v, [0, y + 0.18, z], FRONT, 0.1, C.cream, ORDER);
  v.box([0, 0.34, 0.24], [0.5, 0.16, 0.14], T.team, ORDER);
  v.box([0, 0.34, 0.4], [0.55, 0.2, 0.03], T.gold, ORDER);
  bulbs(v, [-0.4, -0.24, -0.08, 0.08, 0.24, 0.4].map((x): V3 => [x, 0.51, 0.3]), 'lights', 0.034);
  const booth = tent(v, [0.66, 0.42, 0.1], 0.24, 0.26, 0.34, 10);
  pennant(v, booth, 0.14);
  pennant(v, tent(v, [-0.66, 0.42, 0.1], 0.24, 0.26, 0.34, 10), 0.14);
  // it turns in the plane of the screen, so its rim stays in place
  return { idle: [spin('wheel', 10), pulse('lights', 1.6, 0.5), sway('flag', 2, 9)], attack: [spin('wheel', 5), pulse('lights', 0.5, 0.4), sway('flag', 0.8, 14)] };
}

export const skyThrone = b.building({
  name: 'Grand Wheel',
  desc: 'Raises the one and only Big Top.',
  role: 'production', requires: ['elder-nest'],
  footprint: 'large', hp: 1800, armor: 2,
  trains: ['roc'],
  art: picture(skyThroneArt),
  sound: { ready: S.fanfare, death: S.crash },
});

// --- Knife Wheel -------------------------------------------------------------------

function thornbriarArt(v: View): Clips {
  ring(v, 0, 0.1, 0.88, 0.12, 20);
  for (const x of [-0.34, 0.34]) v.limb([x * 1.5, -0.1, 0.12], [x * 0.4, -0.04, 0.9], 0.05, T.wood, ORDER);
  const at: V3 = [0, 0.02, 0.86];
  v.cyl(add(at, [0, -0.1, 0.02]), at, 0.6, T.wood, { ...ORDER, cap: C.cream });
  const n: V3 = [0, 1, 0.12];
  for (const [r, c] of [[0.58, 'team'], [0.43, C.cream], [0.29, 'team'], [0.15, C.gold]] as const) v.disc(add(at, [0, 0.01, 0]), n, r, c, { ...ORDER, part: 'board', stroke: C.ink, width: 0.018 });
  for (let i = 0; i < 6; i++) {
    const g = (i / 6) * Math.PI * 2 + 0.3;
    const p = add(at, [Math.cos(g) * 0.42, 0.02, Math.sin(g) * 0.42]);
    v.blade(p, add(p, [Math.cos(g) * 0.24, 0.12, Math.sin(g) * 0.24]), 0.05, FRONT, T.steel, { ...ORDER, part: 'board', at: 0.4 });
    v.mass([{ at: p, r: 0.036 }], T.wood, { ...ORDER, part: 'board' });
  }
  v.box([-0.52, 0.52, 0.2], [0.16, 0.1, 0.08], T.wood, ORDER);
  for (const k of [-1, 0, 1]) v.blade([-0.52 + k * 0.07, 0.52, 0.28], [-0.52 + k * 0.1, 0.52, 0.52], 0.036, FRONT, T.steel, { ...ORDER, at: 0.4 });
  star(v, [0.5, 0.5, 0.13], UP, 0.16, 'team', ORDER);
  return { idle: [spin('board', 6)], attack: [spin('board', 1.2)] };
}

export const thornbriar = b.building({
  name: 'Knife Wheel',
  desc: 'A spinning board that flings its knives at ground attackers.',
  role: 'defense', requires: ['roost'],
  footprint: 'small', hp: 400, armor: 1,
  weapons: [{ name: 'Flung Knife', fx: FX.steel, damage: 16, cooldown: 1.2, range: 7, targets: 'ground', bonus: { armored: 6 }, projectile: { speed: 15, look: 'spike' } }],
  art: picture(thornbriarArt),
  sound: { attack: S.knife, ready: S.knife, death: S.crash },
});

// --- Firework Stand ----------------------------------------------------------------

function rocket(v: View, x: number, y: number, z: number, h: number, body: Fill, part: string): void {
  v.line([x, y, z], [x, y, z + h * 0.4], C.rope, 0.03, { ...ORDER, part });
  v.lathe([x, y, z + h * 0.34], [0, 0, h * 0.5], [[0, 0.095], [1, 0.095]], body, { ...ORDER, part, sharp: true });
  v.hoop([x, y, z + h * 0.5], UP, 0.095, C.gold, 0.04, { ...ORDER, part });
  v.lathe([x, y, z + h * 0.8], [0, 0, h * 0.24], [[0, 0.13], [1, 0.01]], T.gold, { ...ORDER, part, sharp: true });
}
function quillSpireArt(v: View): Clips {
  ring(v, 0, 0.08, 0.9, 0.12, 20);
  v.box([0, -0.02, 0.4], [0.52, 0.3, 0.26], T.team, ORDER);
  rocket(v, -0.34, -0.12, 0.56, 0.86, T.cream, 'r0');
  rocket(v, 0.34, -0.12, 0.56, 0.86, T.cream, 'r1');
  rocket(v, 0, -0.16, 0.56, 1.04, T.team, 'r2');
  rocket(v, -0.17, 0.08, 0.56, 0.72, T.candy, 'r3');
  rocket(v, 0.17, 0.08, 0.56, 0.72, T.steel, 'r4');
  v.box([0, 0.2, 0.62], [0.58, 0.1, 0.06], T.gold, ORDER);
  star(v, [0, 0.3, 0.4], FRONT, 0.17, C.gold, ORDER);
  for (const x of [-0.34, 0.34]) star(v, [x, 0.3, 0.38], FRONT, 0.09, C.cream, ORDER);
  v.curve([[0.5, 0.3, 0.6], [0.66, 0.44, 0.44], [0.6, 0.56, 0.24]], C.rope, 0.03, ORDER);
  v.glow([0.6, 0.56, 0.24], 0.14, C.spark, { ...ORDER, part: 'spark' });
  star(v, [0.6, 0.56, 0.24], FRONT, 0.07, C.spark, { ...ORDER, part: 'spark' });
  const launch = (part: string, delay: number): Track => ({ part, period: 1, keys: [{ t: 0, dy: 0, alpha: 1 }, { t: delay, dy: 0, alpha: 1 }, { t: delay + 0.2, dy: -0.4, alpha: 0 }, { t: delay + 0.21, dy: 0, alpha: 0 }, { t: 1, dy: 0, alpha: 1 }] });
  return { idle: [flicker('spark', 0.2)], attack: [flicker('spark', 0.1), launch('r3', 0.05), launch('r4', 0.4)] };
}

export const quillSpire = b.building({
  name: 'Firework Stand',
  desc: 'Launches rockets at anything in the air.',
  role: 'defense', requires: ['roost'],
  footprint: 'small', hp: 400, armor: 0,
  weapons: [{ name: 'Rocket Pair', fx: FX.firework, damage: 9, hits: 2, cooldown: 1, range: 7, targets: 'air', bonus: { light: 4 }, projectile: { speed: 18, look: 'feather' } }],
  art: picture(quillSpireArt),
  sound: { attack: S.boom, ready: S.drumroll, death: S.boom },
});
