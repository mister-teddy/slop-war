// The Polar kingdom: ice cut into blocks, whalebone for beams, wool for warmth and a lantern in every window.
import type { Clips, Track } from '@slopwar/api';
import { FRONT, TAU, UP, add, fade, mul, poly, puffs, pulse, recoil3, spin, steam, sway, throb, type Fill, type V3, type View } from '@slopwar/api/kit';
import { b } from './ids.ts';
import { C, S, T } from './art.ts';
import { lantern, picture, plinth, shard } from './model.ts';

// --- masonry -----------------------------------------------------------------------

const DOME = [[0, 1], [0.3, 0.97], [0.6, 0.8], [0.85, 0.5], [1, 0.1]] as const;
/** A dome of ice blocks, its courses laid in half bond. */
function igloo(v: View, at: V3, r: number, h: number, near: number, o: { fill?: Fill; courses?: number; part?: string } = {}): void {
  const { courses = 4, part } = o;
  const named = part ? { part } : {};
  v.lathe(at, [0, 0, h], DOME.map(([t, q]): [number, number] => [t, q * r]), o.fill ?? T.ice, { near, ...named });
  const ring = (t: number): number => {
    const i = Math.max(1, DOME.findIndex(([x]) => x >= t));
    const [[a, p], [c, q]] = [DOME[i - 1]!, DOME[i]!];
    return (p + ((q - p) * (t - a)) / (c - a)) * r;
  };
  for (let i = 1; i < courses; i++) {
    const t = i / courses;
    v.hoop(add(at, [0, 0, h * t]), UP, ring(t), '#4f93c890', 0.022, { near: near + 1e-3, ...named });
  }
  for (let i = 0; i < courses - 1; i++) for (let k = 0; k < 6 - i; k++) {
    const g = (((k + (i % 2 ? 0.5 : 0.1)) / (6 - i)) * 0.9 + 0.05) * Math.PI;
    const [a, c] = [i / courses, (i + 1) / courses];
    v.line(add(at, [Math.cos(g) * ring(a), Math.sin(g) * ring(a), h * a]), add(at, [Math.cos(g) * ring(c), Math.sin(g) * ring(c), h * c]), '#4f93c890', 0.02, { near: near + 1e-3, ...named });
  }
  v.curve([add(at, [-0.72 * r, 0.3 * r, h * 0.4]), add(at, [-0.5 * r, 0.3 * r, h * 0.76]), add(at, [-0.12 * r, 0.24 * r, h * 0.95])], '#ffffffc0', 0.06, { near: near + 2e-3, ...named });
}

/** An arched door with the fire on inside, `w` half wide and `h` tall. */
function door(v: View, at: V3, w: number, h: number, near: number, frame: Fill = T.bone): void {
  const arch = (k: number, up = 0): V3[] => [add(at, [-w * k, 0, 0]), ...Array.from({ length: 9 }, (_, i): V3 => { const g = Math.PI * (1 - i / 8); return add(at, [Math.cos(g) * w * k, 0, h * 0.5 + up + Math.sin(g) * h * 0.5 * k]); }), add(at, [w * k, 0, 0])];
  poly(v, arch(1.35), typeof frame === 'string' ? frame : fade(v, add(at, [-w, 0, h]), add(at, [w, 0, 0]), frame), { near });
  poly(v, arch(1), fade(v, add(at, [0, 0, 0]), add(at, [0, 0, h]), [C.lamp, '#7a3b1c']), { near: near + 1e-3, part: 'fire' });
}

/** Knitted pennants on a string from `a` to `b`. */
function bunting(v: View, a: V3, z: V3, n: number, near: number, size = 0.11, part = 'flags'): void {
  const at = (t: number): V3 => add(add(a, mul(add(z, mul(a, -1)), t)), [0, 0, -0.14 * Math.sin(Math.PI * t)]);
  v.curve([at(0), at(0.25), at(0.5), at(0.75), at(1)], v.ink, 0.02, { near, part });
  for (let i = 0; i < n; i++) {
    const p = at((i + 0.5) / n);
    v.face([add(p, [-size * 0.6, 0, 0]), add(p, [size * 0.6, 0, 0]), add(p, [0, 0.01, -size * 1.5])], i % 2 ? C.snow : T.team, { near: near + 1e-3, both: true, part });
  }
}

/** A hanging of wool with a snowflake, `w` half wide. */
function hanging(v: View, at: V3, w: number, h: number, near: number, part = 'flags'): void {
  const P = (x: number, z: number): V3 => add(at, [x * w, 0, -z * h]);
  poly(v, [P(-1, 0), P(1, 0), P(1, 0.82), P(0.5, 1), P(0, 0.86), P(-0.5, 1), P(-1, 0.82)], fade(v, P(0, 0), P(0, 1), T.team), { near, part });
  for (const z of [0.1, 0.72]) v.line(P(-1, z), P(1, z), C.snow, 0.03, { near: near + 1e-3, part });
  for (const g of [0, 60, 120]) {
    const d: V3 = [Math.cos((g * Math.PI) / 180) * w * 0.62, 0, Math.sin((g * Math.PI) / 180) * w * 0.62];
    v.line(add(P(0, 0.41), d), add(P(0, 0.41), mul(d, -1)), C.snow, 0.03, { near: near + 2e-3, part });
  }
}

/** A beam of whalebone. */
const rib = (v: View, pts: readonly V3[], r: number, near: number): number => v.tube(pts, [r, r * 0.95, r * 0.8, r * 0.35], T.bone, { near });

const glowing = (parts: string[], period = 1.8): Track[] => parts.map((p, i) => pulse(p, period + i * 0.3, 0.72));

// --- the hearth, in its three ages ---------------------------------------------------

function hearth(v: View, age: 1 | 2 | 3): Clips {
  plinth(v, 1, 0.16, [[0.35, 0.13], [1.2, 0.1], [2.7, 0.15]]);
  if (age === 3) {
    // the lights come down to listen
    for (const [i, x] of [-0.52, 0, 0.52].entries()) {
      const color = [C.teal, C.violet, C.teal][i]!;
      v.paint(-3, [{ part: `veil${i}`, shape: 'poly', points: [v.at([x - 0.4, -0.5, 0.3]), v.at([x - 0.28, -0.5, 1.26]), v.at([x + 0.1, -0.5, 1.37]), v.at([x + 0.38, -0.5, 1.22]), v.at([x + 0.32, -0.5, 0.3])], fill: fade(v, [x, -0.5, 0.5], [x, -0.5, 1.36], [`${color}c0`, `${color}00`]) }]);
    }
  }
  if (age > 1) for (const k of [1, -1]) {
    shard(v, [0.78 * k, -0.42, 0.1], [0.05 * k, 0, age === 3 ? 1.24 : 0.96], 0.17, { near: -2, part: 'spires' });
    shard(v, [0.56 * k, -0.56, 0.1], [0.02 * k, 0, age === 3 ? 1.1 : 0.84], 0.13, { near: -2.1, fill: T.deep, part: 'spires' });
  }
  igloo(v, [0, -0.06, 0.14], 0.82, 0.96, 0, { courses: 5 });
  // a knitted band around the dome
  v.hoop([0, -0.06, 0.46], UP, 0.82, v.ink, 0.23, { near: 0.01 });
  v.hoop([0, -0.06, 0.46], UP, 0.82, 'team', 0.19, { near: 0.011 });
  v.curve(Array.from({ length: 17 }, (_, i): V3 => { const g = Math.PI * (0.02 + (i / 16) * 0.96); return [Math.cos(g) * 0.83, -0.06 + Math.sin(g) * 0.83, 0.46 + (i % 2 ? 0.1 : -0.1)]; }), C.snow, 0.03, { near: 0.012 });
  // whalebone over the door
  for (const k of [1, -1]) rib(v, [[0.44 * k, 0.78, 0.1], [0.5 * k, 0.76, 0.5], [0.34 * k, 0.72, 0.86], [0.04 * k, 0.7, 1.04]], 0.065, 3);
  igloo(v, [0, 0.52, 0.12], 0.38, 0.56, 2, { courses: 2 });
  door(v, [0, 0.93, 0.1], 0.2, 0.42, 2.5);
  if (age > 1) for (const k of [1, -1]) {
    igloo(v, [0.7 * k, 0.4, 0.12], 0.28, 0.5, 1.5, { courses: 1, fill: T.deep });
    v.disc([0.7 * k, 0.655, 0.32], FRONT, 0.07, C.lamp, { near: 1.6, stroke: T.bone[1], width: 0.03, part: 'fire' });
    if (age === 2) bunting(v, [0.7 * k, 0.42, 0.66], [0.2 * k, 0.7, 0.98], 3, 3.2, 0.13);
  }
  // the hearth itself, up where everyone can see it
  v.lathe([0, -0.06, 1.06], [0, 0, 0.16], [[0, 0.24], [1, 0.16]], T.brass, { near: 1, sharp: true });
  lantern(v, [0, -0.06, 1.38], age === 1 ? 0.95 : 1.15, { near: 1.1, halo: 0.36 });
  if (age === 3) for (const k of [1, -1]) shard(v, [0.2 * k, 0, 1.06], [0.3 * k, 0, 0.42], 0.08, { near: 1.05, part: 'spires' });
  return { idle: [...glowing(['light', 'fire']), ...(age > 1 ? [sway('flags', 2.6, 1.5)] : []), ...(age === 3 ? [0, 1, 2].flatMap((i) => [pulse(`veil${i}`, 3.4 + i * 0.7, 0.45)]) : [])] };
}

export const hearthHall = b.building({
  name: 'Hearth Hall',
  desc: 'A dome of ice around one very old fire. Trains Shovellers.',
  role: 'townhall', footprint: 'large', hp: 1500, armor: 1, trains: ['shoveller'],
  art: picture((v) => hearth(v, 1)),
  sound: { ready: S.horn, death: S.crash },
});

export const greatHearth = b.building({
  name: 'Great Hearth',
  desc: 'More rooms, more bunting, a bigger fire. Unlocks tier 2.',
  role: 'tech', techLevel: 2, upgradeOf: 'hearth-hall', footprint: 'large', hp: 1900, armor: 1,
  art: picture((v) => hearth(v, 2)),
  sound: { ready: S.horn, death: S.crash },
});

export const auroraCourt = b.building({
  name: 'Aurora Court',
  desc: 'The northern lights moved in. Unlocks tier 3.',
  role: 'tech', techLevel: 3, upgradeOf: 'great-hearth', footprint: 'large', hp: 2300, armor: 2,
  art: picture((v) => hearth(v, 3)),
  sound: { ready: S.chime, death: S.crash },
});

// --- Warm Hut ----------------------------------------------------------------------

function warmHutArt(v: View): Clips {
  plinth(v, 0.98, 0.14, [[0.9, 0.13], [2.5, 0.17]]);
  igloo(v, [0, 0, 0.12], 0.72, 0.84, 0, { courses: 4 });
  // the hut wears a hat
  v.lathe([0, 0, 0.62], [0.04, 0, 0.86], [[0, 0.68], [0.25, 0.66], [0.6, 0.44], [1, 0.1]], T.team, { near: 1, part: 'hat' });
  v.hoop([0, 0, 0.66], UP, 0.68, v.ink, 0.25, { near: 1.1, part: 'hat' });
  v.hoop([0, 0, 0.66], UP, 0.68, C.snow, 0.2, { near: 1.11, part: 'hat' });
  for (let i = 0; i < 11; i++) {
    const g = Math.PI * (0.05 + (i / 10) * 0.9);
    v.line([Math.cos(g) * 0.69, Math.sin(g) * 0.69, 0.58], [Math.cos(g) * 0.69, Math.sin(g) * 0.69, 0.74], '#a9c6e0', 0.022, { near: 1.12, part: 'hat' });
  }
  for (const [z, r] of [[0.96, 0.6], [1.12, 0.48]] as const) v.hoop([0.015, 0, z], UP, r, C.snow, 0.045, { near: 1.05, part: 'hat' });
  v.mass([{ at: [0.06, 0, 1.52], r: 0.17 }], T.snow, { near: 1.2, part: 'hat' });
  door(v, [0, 0.74, 0.12], 0.2, 0.38, 2);
  lantern(v, [0.52, 0.72, 0.42], 0.75, { near: 2.2 });
  return { idle: [...glowing(['light', 'fire']), sway('hat', 3.2, 1)] };
}

export const warmHut = b.building({
  name: 'Warm Hut',
  desc: 'A hut with its own hat. Holds 8 supply.',
  role: 'supply', footprint: 'small', hp: 420, armor: 0,
  art: picture(warmHutArt),
  sound: { ready: S.thunk, death: S.crash },
});

// --- Steam Well --------------------------------------------------------------------

function steamWellArt(v: View): Clips {
  plinth(v, 1, 0.14, [[0.15, 0.14], [2.2, 0.16]]);
  // a well ring of ice blocks: a rim, the dark inside, and its front wall over the boiler's foot
  v.lathe([0, 0, 0.1], [0, 0, 0.26], [[0, 0.78], [1, 0.74]], T.ice, { near: -2, sharp: true });
  v.disc([0, 0, 0.36], UP, 0.74, '#dff4ff', { near: -1.9, stroke: v.ink, width: 0.024 });
  v.disc([0, 0, 0.36], UP, 0.6, T.deep[1], { near: -1.8, stroke: v.ink, width: 0.024 });
  for (let i = 0; i < 6; i++) {
    const g = Math.PI * ((i + 0.5) / 6);
    v.line([Math.cos(g) * 0.74, Math.sin(g) * 0.74, 0.34], [Math.cos(g) * 0.78, Math.sin(g) * 0.78, 0.12], '#4f93c8', 0.024, { near: -1.7 });
  }
  v.lathe([0, 0, 0.32], [0, 0, 0.84], [[0, 0.4], [0.12, 0.48], [0.7, 0.46], [0.92, 0.3], [1, 0.14]], T.brass, { near: 0 });
  for (const z of [0.5, 0.86]) v.hoop([0, 0, z], UP, 0.485, 'team', 0.1, { near: 0.1 });
  v.disc([0, 0.48, 0.66], FRONT, 0.16, '#fff6cf', { near: 0.3, stroke: T.iron[1], width: 0.05 });
  v.line([0, 0.5, 0.66], [0.08, 0.5, 0.75], '#e0483f', 0.035, { near: 0.31, part: 'needle' });
  for (const k of [1, -1]) {
    v.tube([[0.44 * k, 0.1, 0.8], [0.76 * k, 0.12, 0.92], [0.82 * k, 0.14, 0.6], [0.8 * k, 0.16, 0.12]], [0.075, 0.075, 0.075, 0.09], T.iron, { near: 1 });
    v.cyl([0.8 * k, 0.16, 0.38], [0.8 * k, 0.16, 0.46], 0.12, T.brass, { near: 1.1 });
  }
  v.cyl([0, 0, 1.06], [0, 0, 1.44], 0.14, T.iron, { near: 0.5, cap: C.nose });
  v.lathe([0, 0, 1.42], [0, 0, 0.14], [[0, 0.15], [1, 0.24]], T.team, { near: 0.6, sharp: true });
  v.paint(6, puffs(...v.at([0, 0, 1.62]), 3));
  return { idle: [...steam(3, 2, [0.12, -0.42]), { part: 'needle', period: 1.4, keys: [{ t: 0, rotate: -10 }, { t: 0.4, rotate: 22 }, { t: 1, rotate: -10 }] }] };
}

export const steamWell = b.building({
  name: 'Steam Well',
  desc: 'Taps the warm breath under the ice.',
  role: 'gas', footprint: 'medium', hp: 600, armor: 1,
  art: picture(steamWellArt),
  sound: { ready: S.frost, death: S.crash },
});

// --- Drill Yard --------------------------------------------------------------------

function drillYardArt(v: View): Clips {
  plinth(v, 1, 0.1, [[1.7, 0.12], [3.0, 0.15], [0.1, 0.1]]);
  // the longhouse: a roof of hide on whalebone, open in front
  for (const x of [-0.86, 0.86]) for (const y of [-0.66, -0.06]) v.limb([x, y, 0.06], [x, y, 0.62], 0.055, T.bone, { near: y < -0.3 ? -3 : -0.4 });
  v.box([0, -0.62, 0.36], [0.84, 0.06, 0.28], T.ice, { near: -2 });
  poly(v, [[-0.98, -0.74, 0.6], [0.98, -0.74, 0.6], [0.8, -0.38, 1.18], [-0.8, -0.38, 1.18]], T.team[1], { near: -1.5 });
  poly(v, [[-0.98, 0.02, 0.56], [0.98, 0.02, 0.56], [0.8, -0.38, 1.18], [-0.8, -0.38, 1.18]], fade(v, [-0.4, -0.38, 1.18], [0.3, 0.02, 0.5], T.team), { near: 0 });
  for (const x of [-0.6, -0.2, 0.2, 0.6]) v.line([x * 1.16, 0.025, 0.58], [x * 0.96, -0.375, 1.17], '#ffffff80', 0.03, { near: 0.01 });
  for (let i = 0; i < 9; i++) v.mass([{ at: [-0.9 + i * 0.225, 0.03, 0.55], r: [0.13, 0.05, 0.07 + (i % 3) * 0.015] }], T.snow, { near: 0.02 + i * 1e-3 });
  for (const k of [1, -1]) rib(v, [[0.8 * k, -0.38, 1.16], [0.92 * k, -0.38, 1.34], [0.86 * k, -0.38, 1.56], [0.66 * k, -0.38, 1.66]], 0.06, 0.1);
  hanging(v, [0, -0.02, 1.06], 0.26, 0.62, 0.3);
  // spears in a rack
  v.limb([-0.86, 0.34, 0.3], [-0.36, 0.34, 0.3], 0.03, T.wood, { near: 1 });
  for (const x of [-0.78, -0.61, -0.44]) {
    v.limb([x, 0.4, 0.06], [x, 0.3, 0.72], 0.022, T.wood, { near: 1.1 });
    v.blade([x, 0.3, 0.68], [x, 0.28, 0.94], 0.055, FRONT, T.bone, { near: 1.12, at: 0.35 });
  }
  // a snowman takes the blows
  const P: V3 = [0.42, 0.46, 0.1];
  v.mass([{ at: add(P, [0, 0, 0.18]), r: 0.26 }], T.snow, { near: 2, part: 'dummy' });
  v.mass([{ at: add(P, [0, 0, 0.5]), r: 0.19 }], T.snow, { near: 2.1, part: 'dummy' });
  v.mass([{ at: add(P, [0, 0, 0.78]), r: 0.145 }], T.snow, { near: 2.2, part: 'dummy' });
  for (const [r, c] of [[0.13, '#e0483f'], [0.085, C.snow], [0.04, '#e0483f']] as const) v.disc(add(P, [0, 0.2, 0.5]), FRONT, r, c, { near: 2.3 - r, part: 'dummy' });
  for (const x of [-0.05, 0.05]) v.disc(add(P, [x, 0.145, 0.82]), FRONT, 0.022, C.nose, { near: 2.3, part: 'dummy' });
  v.lathe(add(P, [0, 0.13, 0.77]), [0.02, 0.18, -0.02], [[0, 0.035], [1, 0.005]], T.beak, { near: 2.35, part: 'dummy' });
  for (const k of [1, -1]) v.line(add(P, [0.15 * k, 0.04, 0.54]), add(P, [0.4 * k, 0.06, 0.74]), T.wood[1], 0.035, { near: 2.05, part: 'dummy' });
  return { idle: [sway('flags', 3, 1.2), { part: 'dummy', period: 2.4, keys: [{ t: 0, rotate: 0 }, { t: 0.72, rotate: 0 }, { t: 0.78, rotate: 7 }, { t: 0.86, rotate: -3 }, { t: 1, rotate: 0 }] }] };
}

export const drillYard = b.building({
  name: 'Drill Yard',
  desc: 'Where penguins learn to stand still on purpose. Trains the line and the casters.',
  role: 'production', footprint: 'medium', hp: 1100, armor: 1,
  trains: ['shieldwall', 'long-shot', 'lamp-ermine', 'aurora-fox'],
  art: picture(drillYardArt),
  sound: { ready: S.horn, death: S.crash },
});

// --- Sled Works --------------------------------------------------------------------

function sledWorksArt(v: View): Clips {
  plinth(v, 1, 0.1, [[0.7, 0.13], [2.35, 0.15]]);
  // a barn of planks with a wool roof
  v.box([-0.26, -0.34, 0.42], [0.62, 0.42, 0.36], T.wood, { near: -2 });
  for (const x of [-0.7, -0.44, -0.18, 0.08]) v.line([x, 0.085, 0.08], [x, 0.085, 0.76], '#4a2f20', 0.018, { near: -1.9 });
  poly(v, [[-0.26, 0.09, 1.3], [-0.98, 0.09, 0.74], [-0.98, -0.8, 0.74], [-0.26, -0.8, 1.3]], T.team[0], { near: -1.5 });
  poly(v, [[-0.26, 0.09, 1.3], [0.46, 0.09, 0.74], [0.46, -0.8, 0.74], [-0.26, -0.8, 1.3]], T.team[1], { near: -1.5 });
  poly(v, [[-0.9, 0.095, 0.76], [-0.26, 0.095, 1.26], [0.38, 0.095, 0.76]], fade(v, [-0.5, 0.1, 1.2], [0.2, 0.1, 0.7], T.bone), { near: -1.4 });
  v.line([-0.98, 0.12, 0.74], [-0.26, 0.12, 1.3], C.snow, 0.075, { near: -1.3 });
  v.line([0.46, 0.12, 0.74], [-0.26, 0.12, 1.3], C.snow, 0.075, { near: -1.3 });
  door(v, [-0.26, 0.1, 0.1], 0.3, 0.56, -1.2, T.iron);
  const gear = (x: number, z: number, r: number, part: string): void => {
    v.paint(-1, [{ part, shape: 'poly', points: Array.from({ length: 24 }, (_, i): [number, number] => { const g = (i / 24) * TAU; const q = i % 4 < 2 ? r : r * 0.78; const [px, py] = v.at([x + Math.cos(g) * q, 0.12, z]); return [Math.round(px * 1e3) / 1e3, Math.round((py - Math.sin(g) * q * 0.8) * 1e3) / 1e3]; }), fill: T.brass[0], stroke: v.ink, width: 0.022 }]);
    v.disc([x, 0.13, z], FRONT, r * 0.36, T.iron[1], { near: -0.99, part });
  };
  gear(-0.26, 1.0, 0.14, 'gear');
  // a crane of whalebone lifts a new runner
  rib(v, [[0.62, -0.3, 0.06], [0.66, -0.3, 0.8], [0.6, -0.1, 1.36], [0.4, 0.24, 1.5]], 0.075, 0);
  v.line([0.42, 0.24, 1.48], [0.42, 0.24, 0.92], v.ink, 0.024, { near: 0.1, part: 'load' });
  v.tube([[0.1, 0.24, 0.86], [0.4, 0.24, 0.9], [0.7, 0.24, 0.88], [0.86, 0.24, 1.06]], [0.045, 0.045, 0.045, 0.03], T.iron, { near: 0.2, part: 'load' });
  // the sled they are working on
  for (const y of [0.42, 0.76]) v.tube([[-0.46, y, 0.16], [0.2, y, 0.16], [0.58, y, 0.18], [0.72, y, 0.42]], [0.04, 0.04, 0.04, 0.03], T.wood, { near: y > 0.6 ? 3.2 : 3 });
  for (const x of [-0.36, -0.06, 0.24]) v.box([x, 0.59, 0.29], [0.1, 0.24, 0.03], T.wood, { near: 3.1 + x * 0.01 });
  v.cyl([-0.24, 0.58, 0.42], [0.12, 0.58, 0.6], 0.12, T.brass, { near: 3.4, cap: C.nose });
  lantern(v, [-0.84, 0.3, 0.6], 0.8, { near: 1 });
  v.limb([-0.84, 0.28, 0.06], [-0.84, 0.28, 0.86], 0.03, T.wood, { near: 0.9 });
  return { idle: [...glowing(['light', 'fire']), spin('gear', 6), v.track('load', 3.6, [{ t: 0, move: [0, 0, 0] }, { t: 0.5, move: [0, 0, 0.1] }, { t: 1, move: [0, 0, 0] }])] };
}

export const sledWorks = b.building({
  name: 'Sled Works',
  desc: 'If it slides, flies or rams, it was bolted together here.',
  role: 'production', requires: ['great-hearth'], footprint: 'medium', hp: 1200, armor: 1,
  trains: ['sled-mortar', 'puffin-scout', 'reindeer-lancer', 'storm-albatross', 'ice-breaker'],
  art: picture(sledWorksArt),
  sound: { ready: S.clang, death: S.crash },
});

// --- Hall of Names -----------------------------------------------------------------

function hallOfNamesArt(v: View): Clips {
  plinth(v, 1, 0.12, [[1.57, 0.14], [3.1, 0.12]]);
  v.lathe([0, 0.06, 0.1], [0, 0, 0.16], [[0, 0.72], [1, 0.62]], T.ice, { near: -3, sharp: true });
  // the ribs of something enormous
  for (const [i, y] of [-0.62, -0.3, 0.04].entries()) for (const k of [1, -1]) {
    const h = 1.44 - i * 0.14;
    rib(v, [[0.78 * k, y, 0.08], [0.94 * k, y, h * 0.5], [0.66 * k, y, h * 0.94], [0.1 * k, y, h]], 0.085 - i * 0.008, -2 + i);
  }
  hanging(v, [-0.52, 0.07, 1.0], 0.15, 0.6, 0.4);
  hanging(v, [0.52, 0.07, 1.0], 0.15, 0.6, 0.4);
  // two carved in ice stand guard, one great lamp between them
  v.box([0, 0.12, 0.38], [0.3, 0.18, 0.14], T.deep, { near: 1 });
  v.line([-0.18, 0.31, 0.38], [0.18, 0.31, 0.38], 'team-light', 0.035, { near: 1.1, part: 'runes' });
  v.line([-0.1, 0.31, 0.3], [0.1, 0.31, 0.3], 'team-light', 0.03, { near: 1.1, part: 'runes' });
  lantern(v, [0, 0.12, 0.78], 1.35, { near: 1.2, halo: 0.5 });
  for (const k of [1, -1]) {
    v.box([0.66 * k, 0.6, 0.16], [0.19, 0.17, 0.1], T.deep, { near: 2 });
    v.lathe([0.66 * k, 0.6, 0.24], [0, 0, 0.52], [[0, 0.16], [0.5, 0.18], [1, 0.08]], T.ice, { near: 2.1 });
    v.mass([{ at: [0.66 * k, 0.62, 0.82], r: 0.13 }], T.ice, { near: 2.2 });
    for (const y of [0.05, -0.05]) v.line([0.66 * k + y, 0.74, 0.78], [0.66 * k + y * 1.2, 0.76, 0.6], T.bone[0], 0.035, { near: 2.3 });
  }
  return { idle: [...glowing(['light', 'runes'], 2.2), sway('flags', 2.8, 1)] };
}

export const hallOfNames = b.building({
  name: 'Hall of Names',
  desc: 'Say one of the two names out loud and it comes. Calls heroes, and calls them back.',
  role: 'production', footprint: 'medium', hp: 900, armor: 1, trains: ['old-tusk', 'borealis'],
  art: picture(hallOfNamesArt),
  sound: { ready: S.chime, death: S.crash },
});

// --- Harpoon Tower -----------------------------------------------------------------

function harpoonTowerArt(v: View): Clips {
  plinth(v, 0.96, 0.12, [[0.4, 0.17], [2.0, 0.13]]);
  v.lathe([0, 0, 0.08], [0, 0, 1.0], [[0, 0.56], [0.4, 0.44], [0.86, 0.4], [1, 0.5]], T.ice, { near: 0 });
  for (const [z, r] of [[0.34, 0.49], [0.6, 0.44], [0.82, 0.42]] as const) v.hoop([0, 0, z], UP, r, '#4f93c890', 0.024, { near: 0.1 });
  v.disc([0, 0.44, 0.5], FRONT, 0.09, C.lamp, { near: 0.2, stroke: T.bone[1], width: 0.035, part: 'fire' });
  v.lathe([0, 0, 1.04], [0, 0, 0.2], [[0, 0.48], [0.25, 0.56], [1, 0.56]], T.team, { near: 0.5, sharp: true });
  for (let i = 0; i < 7; i++) {
    const g = Math.PI * (i / 6);
    v.box([Math.cos(g) * 0.5, Math.sin(g) * 0.5, 1.3], [0.08, 0.05, 0.08], T.ice, { near: 0.6 + Math.sin(g) * 0.3 });
  }
  // the launcher
  v.cyl([0, 0, 1.2], [0, 0, 1.44], 0.13, T.iron, { near: 0.55 });
  v.box([0.04, 0.1, 1.5], [0.36, 0.09, 0.06], T.wood, { near: 1.2, part: 'gun' });
  v.tube([[0.22, -0.32, 1.5], [0.34, 0.0, 1.56], [0.36, 0.22, 1.54], [0.2, 0.46, 1.44]], [0.03, 0.05, 0.05, 0.02], T.bone, { near: 1.25, part: 'gun' });
  v.limb([-0.3, 0.1, 1.6], [0.7, 0.1, 1.6], 0.028, T.iron, { near: 1.3, part: 'gun' });
  v.blade([0.62, 0.1, 1.6], [0.94, 0.1, 1.6], 0.1, [0, 0.8, 0.5], T.bone, { near: 1.31, at: 0.3, part: 'gun' });
  return { idle: [pulse('fire', 1.9, 0.7), sway('gun', 5, 3)], attack: [recoil3(v, 'gun', 1.4, 0.14), pulse('fire', 1.9, 0.7)] };
}

export const harpoonTower = b.building({
  name: 'Harpoon Tower',
  desc: 'Watches ground and sky, and spots what is hidden.',
  role: 'defense', footprint: 'small', hp: 480, armor: 1, detector: true,
  weapons: [{ name: 'Harpoon', fx: { matter: 'splinters', color: '#efe2c6' }, damage: 22, cooldown: 1.4, range: 7.5, targets: 'both', bonus: { armored: 8 }, projectile: { speed: 20, look: 'spike' } }],
  art: picture(harpoonTowerArt),
  sound: { attack: S.thunk, ready: S.clang, death: S.crash },
});

// --- Snow Fort ---------------------------------------------------------------------

function snowFortArt(v: View): Clips {
  plinth(v, 0.98, 0.1, [[1.2, 0.12], [2.9, 0.16]]);
  const wall = [[0, 0.86], [0.3, 0.88], [0.8, 0.8], [1, 0.7]] as const;
  v.lathe([0, 0, 0.06], [0, 0, 0.5], wall, T.snow, { near: 0 });
  v.disc([0, 0, 0.56], UP, 0.7, '#a9c6e0', { near: 0.1, stroke: v.ink, width: 0.024 });
  // slits with someone behind each of them
  for (const g of [0.22, 0.5, 0.78]) {
    const n: V3 = [Math.cos(g * Math.PI), Math.sin(g * Math.PI), 0.1];
    const p = add(mul(n, 0.86), [0, 0, 0.24]);
    const s: V3 = [-n[1], n[0], 0];
    v.face([add(p, mul(s, 0.17)), add(p, mul(s, -0.17)), add(add(p, mul(s, -0.17)), [0, 0, 0.15]), add(add(p, mul(s, 0.17)), [0, 0, 0.15])], C.nose, { near: 1, both: true });
    for (const k of [0.07, -0.07]) v.disc(add(add(p, mul(s, k)), [0, 0.01, 0.075]), FRONT, 0.03, C.lamp, { near: 1.1, part: 'fire' });
  }
  for (let i = 0; i < 9; i++) {
    const g = Math.PI * (i / 8);
    v.mass([{ at: [Math.cos(g) * 0.74, Math.sin(g) * 0.74, 0.6], r: [0.15, 0.13, 0.12] }], i % 2 ? T.team : T.snow, { near: 2 + Math.sin(g) });
  }
  for (const x of [-0.18, 0.14, -0.02]) v.mass([{ at: [x, x * 0.3, x === -0.02 ? 0.78 : 0.62], r: 0.14 }], T.snow, { near: x === -0.02 ? 1.45 : 1.4 });
  v.limb([0.3, -0.34, 0.5], [0.3, -0.34, 1.5], 0.032, T.bone, { near: 0.3 });
  v.face([[0.3, -0.34, 1.48], [0.92, -0.34, 1.34], [0.3, -0.34, 1.06]], T.team, { near: 0.35, both: true, part: 'flags' });
  return { idle: [pulse('fire', 2.4, 0.5), sway('flags', 1.6, 4)] };
}

export const snowFort = b.building({
  name: 'Snow Fort',
  desc: 'Four fit inside and shoot out. The snowballs are a warning.',
  role: 'defense', footprint: 'small', hp: 620, armor: 2, cargo: 4,
  art: picture(snowFortArt),
  sound: { ready: S.thunk, death: S.crash },
});

// --- Wool Mill ---------------------------------------------------------------------

function woolMillArt(v: View): Clips {
  plinth(v, 1, 0.12, [[2.4, 0.16], [0.2, 0.12]]);
  igloo(v, [-0.3, -0.3, 0.1], 0.6, 0.92, 0, { courses: 4 });
  door(v, [-0.3, 0.32, 0.12], 0.17, 0.36, 1);
  // sails knitted by whoever lost the bet
  const hub: V3 = [-0.3, 0.2, 1.1];
  v.limb([-0.3, -0.2, 1.06], hub, 0.05, T.wood, { near: 1.4 });
  for (let i = 0; i < 4; i++) {
    const g = (i / 4) * TAU + 0.5;
    const [d, s]: [V3, V3] = [[Math.cos(g), 0, Math.sin(g)], [-Math.sin(g), 0, Math.cos(g)]];
    const P = (a: number, k: number): V3 => add(add(hub, mul(d, a)), mul(s, k));
    v.face([P(0.12, 0.02), P(0.62, 0.02), P(0.62, 0.24), P(0.16, 0.2)], i % 2 ? T.team : T.snow, { near: 1.5, both: true, part: 'sails' });
    v.line(hub, P(0.66, 0), T.wood[1], 0.04, { near: 1.52, part: 'sails' });
  }
  v.disc(hub, FRONT, 0.08, C.lamp, { near: 1.6, stroke: v.ink, width: 0.02 });
  // balls of wool the size of a penguin
  const ball = (at: V3, r: number, fill: Fill, near: number, part: string): void => {
    v.mass([{ at, r }], fill, { near, part });
    for (const [a, h] of [[0.5, 0.2], [0.1, -0.05], [-0.4, 0.15]] as const) v.curve([add(at, [-r * 0.9, r * 0.3, r * a]), add(at, [0, r, r * (a + h + 0.2)]), add(at, [r * 0.9, r * 0.3, r * (a - 0.1)])], '#ffffff70', 0.03, { near: near + 1e-3, part });
    v.curve([add(at, [-r * 0.3, r * 0.5, r * 0.85]), add(at, [r * 0.35, r, 0]), add(at, [-r * 0.1, r * 0.5, -r * 0.85])], '#1b223340', 0.03, { near: near + 2e-3, part });
  };
  ball([0.5, -0.1, 0.42], 0.34, T.navy, 2, 'yarn-b');
  ball([0.66, 0.44, 0.34], 0.25, T.team, 3, 'yarn-a');
  ball([0.24, 0.56, 0.28], 0.19, ['#fff0d4', '#dcb98c'], 3.2, 'yarn-c');
  v.curve([[0.62, 0.68, 0.16], [0.4, 0.86, 0.12], [0.06, 0.8, 0.12], [-0.3, 0.9, 0.12]], 'team', 0.035, { near: 4 });
  for (const k of [1, -1]) v.limb([0.5 - 0.3 * k, -0.16, 0.18], [0.5 + 0.34 * k, 0, 1.06], 0.028, T.bone, { near: 1.9 + k * 0.01 });
  return { idle: [spin('sails', 9), pulse('fire', 2, 0.7), throb('yarn-a', 3, 1.02)] };
}

export const woolMill = b.building({
  name: 'Wool Mill',
  desc: 'Warmer coats, longer barrels, better manners. All research happens here.',
  role: 'research', footprint: 'medium', hp: 800, armor: 1,
  art: picture(woolMillArt),
  sound: { ready: S.chime, death: S.crash },
});

