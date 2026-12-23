// The nest: a harbour that lost an argument. Ships, cranes and car parks, moved in to and kept warm.
import type { Clips, Track } from '@slopwar/api';
import { FRONT, UP, add, bolt, fade, flicker, poly, puffs, pulse, recoil3, spin, steam, sway, throb, type Fill, type V3, type View } from '@slopwar/api/kit';
import { b } from './ids.ts';
import { C, FX, S, T } from './art.ts';
import { car, cone, container, coral, eggs, flats, girder, lighthouse, picture, pylon, rubble, street } from './model.ts';

const blink = (part = 'eyes', period = 4.4): Track => ({ part, period, keys: [{ t: 0, alpha: 1 }, { t: 0.88, alpha: 1 }, { t: 0.92, alpha: 0 }, { t: 0.96, alpha: 1 }, { t: 1, alpha: 1 }] });
const ripple: Track = { part: 'water', period: 3.2, keys: [{ t: 0, dx: 0, alpha: 0.9 }, { t: 0.5, dx: 0.1, alpha: 0.4 }, { t: 1, dx: 0, alpha: 0.9 }] };

/** Something at home in the dark (part `eyes`). */
function lodger(v: View, at: V3, w: number, r: number, near: number): void {
  for (const k of [1, -1]) {
    v.disc(add(at, [w * k, 0, 0]), FRONT, r, C.lamp, { near, part: 'eyes' });
    v.disc(add(at, [w * k * 0.86, 0, 0]), FRONT, r * 0.45, C.ink, { near: near + 1e-3, part: 'eyes' });
    v.line(add(at, [w * k * 0.4, 0, r * 0.5]), add(at, [w * k * 1.7, 0, r * 1.3]), C.dark, r * 0.6, { near: near + 2e-3 });
  }
}

/** A steel wall panel, flat to the south. */
const panel = (v: View, pts: readonly V3[], fill: Fill, near: number): void => poly(v, pts, typeof fill === 'string' ? fill : fade(v, pts[0]!, pts[2]!, fill), { near });

// --- the nest, in its three ages -----------------------------------------------------

function hull(v: View, age: 1 | 2 | 3): Clips {
  street(v, 1, { flood: [0.1, 0.62, 0.42], line: false });
  if (age === 3) {
    // a bridge that used to go somewhere
    for (const x of [0.3, 0.74]) girder(v, [x, -0.55, 0.05], [x, -0.55, 1.28], 0.06, -4.5, T.team);
    v.limb([0.28, -0.54, 1.06], [0.76, -0.54, 1.06], 0.045, T.team, { near: -4.4 });
    for (const [a, c] of [[[0.3, -0.55, 1.26], [-0.96, -0.4, 0.4]], [[0.3, -0.55, 1.1], [-0.6, -0.4, 0.42]], [[0.74, -0.55, 1.26], [0.98, -0.4, 0.6]]] as const) v.line(a, c, T.steel[1], 0.032, { near: -4.45 });
    v.mass([{ at: [0.3, -0.54, 1.3], r: 0.05 }], ['#ff9a8a', C.signal], { near: -4.3, part: 'beacon' });
    v.glow([0.3, -0.54, 1.3], 0.16, C.signal, { near: -4.35, part: 'beacon' });
  }
  if (age > 1) {
    flats(v, [-0.62, -0.42, 0.56], [0.22, 0.18, 0.54], { near: -4, rows: 3, cols: 2, roof: T.team });
    flats(v, [-0.18, -0.5, age === 3 ? 0.62 : 0.42], [0.18, 0.16, age === 3 ? 0.6 : 0.4], { near: -4.1, rows: 4, cols: 2, fill: T.glass });
  }
  // a freighter, parked by ear
  const W = (x: number, z: number, y = 0.2): V3 => [x, y, z];
  panel(v, [[-1.0, -0.1, 0.92], [0.86, -0.24, 0.66], [0.92, 0.2, 0.62], [-0.98, 0.2, 0.86]], T.rusty, -1);
  panel(v, [W(-1.02, 0.88), W(0.94, 0.62), W(0.88, 0.34), W(-0.86, 0.46)], T.team, 0);
  panel(v, [W(-0.86, 0.46), W(0.88, 0.34), W(0.78, 0.04), W(-0.62, 0.04)], ['#c4513d', '#5c1f1a'], 0.01);
  v.line(W(-0.86, 0.46, 0.21), W(0.88, 0.34, 0.21), C.foam, 0.035, { near: 0.02 });
  for (const x of [-0.66, 0.44, 0.62]) v.disc(W(x, 0.62 - (x + 0.6) * 0.12, 0.21), FRONT, 0.05, C.lamp, { near: 0.03, stroke: v.ink, width: 0.026, part: 'lights' });
  // the bite that let the water out and the family in
  const hole: V3[] = [W(-0.4, 0.58), W(-0.22, 0.68), W(-0.02, 0.6), W(0.16, 0.66), W(0.3, 0.5), W(0.26, 0.3), W(0.34, 0.08), W(-0.36, 0.08), W(-0.3, 0.3), W(-0.46, 0.42)];
  poly(v, hole, C.dark, { near: 0.1 });
  v.glow([0, 0.22, 0.3], 0.5, C.glow, { near: 0.11, part: 'warmth' });
  lodger(v, [0.02, 0.22, 0.47], 0.1, 0.058, 0.12);
  eggs(v, [[[-0.2, 0.26, 0.17], 0.09], [[0.2, 0.26, 0.17], 0.09], [[0.0, 0.32, 0.17], 0.105]], 0.2);
  // bridge and funnel
  v.box([0.58, -0.04, 0.86], [0.24, 0.16, 0.2], T.silver, { near: 0.3 });
  panel(v, [[0.38, 0.122, 1.0], [0.78, 0.122, 1.0], [0.78, 0.122, 0.88], [0.38, 0.122, 0.88]], T.glass, 0.31);
  v.cyl([0.64, -0.06, 1.06], [0.67, -0.06, 1.34], 0.1, T.team, { near: 0.29, cap: C.dark });
  v.paint(6, puffs(...v.at([0.67, -0.06, 1.4]), 2, 'steam', 0.1));
  // moved in: coral, chain and a very large anchor
  for (const [x, z, h] of age === 3 ? [[-0.86, 0.86, 0.6], [-0.5, 0.8, 0.44], [0.16, 0.72, 0.5]] as const : [[-0.84, 0.86, 0.42], [0.18, 0.72, 0.34]] as const) coral(v, [x, 0.04, z], [x - 0.08, 0.04, z + h], 0.08, { near: 0.4 });
  v.line(W(-0.78, 0.7, 0.22), [-0.76, 0.56, 0.14], T.steel[1], 0.045, { near: 0.5 });
  v.tube([[-0.94, 0.66, 0.26], [-0.86, 0.72, 0.1], [-0.72, 0.72, 0.1], [-0.62, 0.66, 0.26]], [0.012, 0.05, 0.05, 0.012], T.steel, { near: 4 });
  v.limb([-0.78, 0.7, 0.1], [-0.76, 0.6, 0.38], 0.035, T.steel, { near: 4.01 });
  if (age === 1) rubble(v, [[0.8, 0.52, 0.12], [0.62, 0.66, 0.08], [-0.4, 0.78, 0.07]], 5);
  return { idle: [ripple, blink(), pulse('warmth', 2.2, 0.5), throb('eggs', 1.7, 1.05), ...steam(2, 2.6, [0.12, -0.2]), ...(age === 3 ? [pulse('beacon', 1.2, 0.1)] : [])] };
}

export const beachedHull = b.building({
  name: 'Beached Hull',
  desc: 'One careful owner, several careless ones. Trains Stowaways.',
  role: 'townhall', footprint: 'large', hp: 1500, armor: 1, trains: ['stowaway'],
  art: picture((v) => hull(v, 1)),
  sound: { ready: S.horn, death: S.collapse },
});

export const brokenQuarter = b.building({
  name: 'Broken Quarter',
  desc: 'They brought a street home. Unlocks tier 2.',
  role: 'tech', techLevel: 2, upgradeOf: 'beached-hull', footprint: 'large', hp: 1900, armor: 1,
  art: picture((v) => hull(v, 2)),
  sound: { ready: S.horn, death: S.collapse },
});

export const drownedSkyline = b.building({
  name: 'Drowned Skyline',
  desc: 'And then the bridge. Unlocks tier 3.',
  role: 'tech', techLevel: 3, upgradeOf: 'broken-quarter', footprint: 'large', hp: 2300, armor: 2,
  art: picture((v) => hull(v, 3)),
  sound: { ready: S.roar, death: S.collapse },
});

// --- Container Stack ---------------------------------------------------------------

function containerStackArt(v: View): Clips {
  street(v, 0.94, { flood: [-0.3, 0.68, 0.24], line: false });
  container(v, [-0.4, -0.2, 0.28], [0.44, 0.24, 0.22], T.rust, { near: 0, ribs: 5 });
  container(v, [0.46, -0.24, 0.28], [0.38, 0.22, 0.22], T.steel, { near: 0.1, ribs: 5 });
  container(v, [0.02, -0.26, 0.74], [0.46, 0.24, 0.22], T.team, { near: 0.5, ribs: 6 });
  container(v, [0.22, -0.3, 1.16], [0.38, 0.2, 0.18], ['#e8b04a', '#8a5a1c'], { near: 0.9, ribs: 4 });
  // the one with the door open is taken
  v.box([-0.36, 0.34, 0.28], [0.3, 0.26, 0.22], T.team, { near: 1.5 });
  panel(v, [[-0.62, 0.602, 0.46], [-0.1, 0.602, 0.46], [-0.1, 0.602, 0.1], [-0.62, 0.602, 0.1]], C.dark, 1.6);
  lodger(v, [-0.36, 0.61, 0.33], 0.1, 0.055, 1.7);
  eggs(v, [[[-0.52, 0.62, 0.15], 0.06], [[-0.22, 0.62, 0.15], 0.07]], 1.8);
  for (const [a, c] of [[-0.66, -0.92], [-0.06, 0.16]] as const) panel(v, [[a, 0.6, 0.5], [c, 0.74, 0.46], [c, 0.74, 0.08], [a, 0.6, 0.06]], T.team, 1.75);
  coral(v, [-0.18, -0.2, 0.96], [-0.28, -0.2, 1.34], 0.07, { near: 0.95 });
  car(v, [0.56, 0.46, 0.14], 1.1, ['#ff7a50', '#a3231c'], { near: 2.5 });
  cone(v, 0.24, 0.66, 0.22, 3);
  return { idle: [ripple, blink('eyes', 3.6), throb('eggs', 1.5, 1.06)] };
}

export const containerStack = b.building({
  name: 'Container Stack',
  desc: 'Room for 8 supply. Mind the one that hums.',
  role: 'supply', footprint: 'small', hp: 400, armor: 0,
  art: picture(containerStackArt),
  sound: { ready: S.clang, death: S.collapse },
});

// --- Cracked Tank ------------------------------------------------------------------

function crackedTankArt(v: View): Clips {
  street(v, 1, { line: false });
  v.mass([{ at: [0.12, 0.62, 0.07], r: [0.5, 0.26, 0.01] }, { at: [0.46, 0.5, 0.07], r: [0.32, 0.2, 0.01] }], ['#ff86a4', '#b52a55'], { near: -4, part: 'spill' });
  const tank = v.cyl([-0.08, -0.06, 0.06], [-0.08, -0.06, 0.94], 0.64, T.silver, { near: 0, cap: T.steel[0] });
  v.hoop([-0.08, -0.06, 0.74], UP, 0.645, v.ink, 0.24, { near: tank + 1e-3 });
  v.hoop([-0.08, -0.06, 0.74], UP, 0.645, 'team', 0.19, { near: tank + 2e-3 });
  v.hoop([-0.08, -0.06, 0.3], UP, 0.645, T.steel[1], 0.03, { near: tank + 1e-3 });
  // cracked, and it was not empty
  const y = (x: number): number => -0.06 + Math.sqrt(Math.max(0, 0.65 * 0.65 - (x + 0.08) ** 2));
  const P = (x: number, z: number): V3 => [x, y(x), z];
  poly(v, [P(0.02, 0.94), P(0.12, 0.8), P(0.06, 0.62), P(0.22, 0.46), P(0.18, 0.1), P(-0.06, 0.1), P(0.02, 0.36), P(-0.1, 0.54), P(-0.02, 0.74), P(-0.08, 0.94)], fade(v, P(0, 0.9), P(0.1, 0.1), [C.hot, C.glow]), { near: 0.1, part: 'spill' });
  v.glow([0.06, 0.6, 0.5], 0.6, C.glow, { near: 0.09, part: 'warmth' });
  v.tube([P(0.1, 0.24), [0.14, 0.66, 0.12], [0.24, 0.8, 0.08]], [0.1, 0.13, 0.08], T.coral, { near: 0.2, part: 'spill' });
  // pipes, a wheel, and a straw for somebody very big
  v.tube([[0.5, 0.0, 0.7], [0.82, 0.04, 0.7], [0.86, 0.06, 0.4], [0.86, 0.08, 0.08]], [0.08, 0.08, 0.08, 0.08], T.rusty, { near: 1 });
  v.disc([0.86, 0.17, 0.44], FRONT, 0.15, T.team[1], { near: 1.1, stroke: v.ink, width: 0.03, part: 'valve' });
  v.disc([0.86, 0.18, 0.44], FRONT, 0.09, T.asphalt[1], { near: 1.11, part: 'valve' });
  for (const g of [0.2, 1.77]) v.line([0.86 + Math.cos(g) * 0.13, 0.19, 0.44 + Math.sin(g) * 0.13], [0.86 - Math.cos(g) * 0.13, 0.19, 0.44 - Math.sin(g) * 0.13], 'team-light', 0.04, { near: 1.12, part: 'valve' });
  v.tube([[-0.3, -0.1, 0.92], [-0.36, -0.1, 1.36], [-0.7, -0.1, 1.5]], [0.075, 0.075, 0.075], ['#ff9db3', '#ffffff'], { near: 0.5 });
  coral(v, [-0.62, 0.34, 0.06], [-0.78, 0.4, 0.5], 0.08, { near: 2 });
  for (const [i, x] of [-0.02, 0.3].entries()) v.mass([{ at: [x, 0.66 - i * 0.08, 0.1], r: 0.06 }], [C.hot, C.glow], { near: 2.2, part: `bubble-${i}` });
  cone(v, -0.42, 0.7, 0.22, 3);
  rubble(v, [[0.7, 0.72, 0.09]], 3);
  return { idle: [pulse('spill', 2.4, 0.75), pulse('warmth', 2.4, 0.5), spin('valve', 7), throb('bubble-0', 1.3, 1.5), throb('bubble-1', 1.8, 1.5)] };
}

export const crackedTank = b.building({
  name: 'Cracked Tank',
  desc: 'Whatever was in it, they like it.',
  role: 'gas', footprint: 'medium', hp: 600, armor: 1,
  art: picture(crackedTankArt),
  sound: { ready: S.hiss, death: S.collapse },
});

// --- Dry Dock ----------------------------------------------------------------------

function dryDockArt(v: View): Clips {
  street(v, 1, { line: false });
  // a concrete trough with the tide still in it
  v.box([0, -0.16, 0.2], [0.84, 0.6, 0.14], T.concrete, { near: -4 });
  panel(v, [[-0.66, 0.3, 0.345], [0.66, 0.3, 0.345], [0.66, -0.62, 0.345], [-0.66, -0.62, 0.345]], ['#7fd6dc', '#23657f'], -3.9);
  v.line([-0.5, -0.1, 0.35], [-0.1, -0.12, 0.35], C.foam, 0.035, { near: -3.85, part: 'water' });
  v.line([0.1, 0.12, 0.35], [0.5, 0.1, 0.35], C.foam, 0.035, { near: -3.85, part: 'water' });
  for (const k of [1, -1]) for (const y of [0.1, -0.2]) v.line([0.67 * k, y, 0.35], [0.83 * k, y, 0.35], C.road, 0.05, { near: -3.8 });
  // somebody is having a bath
  v.mass([{ at: [-0.02, -0.16, 0.42], r: [0.36, 0.3, 0.2] }], T.hide, { near: -3, part: 'bather' });
  v.mass([{ at: [0.02, 0.08, 0.5], r: [0.22, 0.18, 0.15] }], T.hide, { near: -2.9, part: 'bather' });
  lodger(v, [0.02, 0.25, 0.56], 0.085, 0.046, -2.8);
  v.curve([[-0.12, 0.25, 0.44], [0.02, 0.28, 0.42], [0.16, 0.25, 0.44]], C.ink, 0.03, { near: -2.79 });
  for (const x of [-0.24, 0.0]) coral(v, [x, -0.2, 0.58], [x - 0.08, -0.22, 0.86], 0.055, { near: -2.95 });
  // the gantry
  for (const k of [1, -1]) { girder(v, [0.8 * k, -0.62, 0.3], [0.7 * k, -0.3, 1.24], 0.055, -4.2); girder(v, [0.84 * k, 0.32, 0.3], [0.72 * k, -0.02, 1.24], 0.065, 0.5); }
  v.box([0, -0.12, 1.3], [0.9, 0.13, 0.1], T.team, { near: 1 });
  for (const x of [-0.72, -0.36, 0, 0.36]) panel(v, [[x, 0.012, 1.22], [x + 0.16, 0.012, 1.22], [x + 0.26, 0.012, 1.38], [x + 0.1, 0.012, 1.38]], C.road, 1.1);
  v.line([0.36, 0.0, 1.2], [0.36, 0.02, 0.9], T.steel[1], 0.035, { near: 1.2, part: 'hook' });
  v.tube([[0.36, 0.02, 0.92], [0.36, 0.02, 0.76], [0.46, 0.02, 0.7], [0.5, 0.02, 0.8]], [0.05, 0.05, 0.045, 0.01], T.steel, { near: 1.21, part: 'hook' });
  eggs(v, [[[-0.72, 0.6, 0.16], 0.12], [[-0.5, 0.68, 0.14], 0.1]], 3);
  car(v, [0.5, 0.64, 0.14], 1.1, T.steel, { near: 3.1 });
  return { idle: [ripple, blink('eyes', 3.2), sway('hook', 2.6, 5), throb('eggs', 1.6, 1.05), v.track('bather', 3, [{ t: 0, move: [0, 0, 0] }, { t: 0.5, move: [0, 0, 0.03] }, { t: 1, move: [0, 0, 0] }])] };
}

export const dryDock = b.building({
  name: 'Dry Dock',
  desc: 'It is not dry and nothing docks. Trains everyone who walks in from the sea.',
  role: 'production', footprint: 'medium', hp: 1100, armor: 1,
  trains: ['speed-bump', 'hydrant', 'rush-hour', 'foghorn'],
  art: picture(dryDockArt),
  sound: { ready: S.clang, death: S.collapse },
});

// --- Substation --------------------------------------------------------------------

function substationArt(v: View): Clips {
  street(v, 1, { line: false });
  v.box([0, -0.1, 0.1], [0.88, 0.62, 0.05], T.concrete, { near: -4 });
  for (const [x, k] of [[-0.56, 1], [0.56, 0.9]] as const) pylon(v, [x, -0.4, 0.14], [x * 0.96, -0.4, 1.5 * k], 0.2, 'body', -3);
  // two transformers, one of them sitting on something
  for (const [i, x] of [-0.36, 0.38].entries()) {
    const near = v.box([x, 0.06, 0.42], [0.25, 0.22, 0.26], i ? T.steel : T.team, { near: 0 + i * 0.1 });
    for (const z of [0.28, 0.46]) v.line([x - 0.2, 0.285, z], [x + 0.2, 0.285, z], i ? T.steel[1] : 'team-dark', 0.04, { near: near + 1e-3 });
    for (const dx of [-0.13, 0.13]) {
      v.lathe([x + dx, 0.02, 0.68], [0, 0, 0.3], [[0, 0.06], [0.2, 0.09], [0.4, 0.05], [0.6, 0.085], [0.8, 0.045], [1, 0.06]], T.bone, { near: near + 0.02 });
      v.glow([x + dx, 0.02, 1.0], 0.18, C.glow, { near: near + 0.021, part: 'spark' });
      v.mass([{ at: [x + dx, 0.02, 1.0], r: 0.055 }], [C.hot, C.glow], { near: near + 0.022, part: 'spark' });
    }
  }
  v.paint(1.4, bolt(...v.at([-0.23, 0.02, 1.0]), ...v.at([0.25, 0.02, 1.0]), 'arc', C.hot));
  // eels like it warm
  v.tube([[-0.04, 0.1, 0.16], [0.04, 0.24, 0.46], [-0.06, 0.32, 0.62], [0.02, 0.36, 0.8]], [0.16, 0.14, 0.12, 0.11], T.eel, { near: 1, part: 'eel' });
  v.mass([{ at: [0.02, 0.38, 0.84], r: [0.16, 0.14, 0.12] }], T.eel, { near: 1.1, part: 'eel' });
  lodger(v, [0.02, 0.5, 0.88], 0.065, 0.04, 1.2);
  // a fence that did its best
  for (const x of [-0.8, -0.52, 0.52, 0.8]) v.line([x, 0.52, 0.06], [x, 0.52, 0.42], T.steel[1], 0.035, { near: 2 });
  for (const [a, c] of [[-0.86, -0.46], [0.46, 0.86]] as const) for (const z of [0.18, 0.36]) v.line([a, 0.52, z], [c, 0.52, z + (a < 0 ? 0.0 : 0.03)], T.steel[0], 0.026, { near: 2.1 });
  poly(v, [[0.58, 0.54, 0.44], [0.78, 0.54, 0.16], [0.38, 0.54, 0.16]], C.road, { near: 2.2 });
  poly(v, [[0.6, 0.55, 0.38], [0.53, 0.55, 0.27], [0.58, 0.55, 0.27], [0.55, 0.55, 0.19], [0.64, 0.55, 0.3], [0.59, 0.55, 0.3]], C.ink, { near: 2.3 });
  eggs(v, [[[-0.6, 0.68, 0.14], 0.1]], 3);
  return { idle: [flicker('arc', 0.5), pulse('spark', 0.8, 0.5), blink('eyes', 3.8), sway('eel', 2.8, 4), throb('eggs', 1.6, 1.05)] };
}

export const substation = b.building({
  name: 'Substation',
  desc: 'Warm floor, free electricity, terrible neighbours. Trains the ones who glow.',
  role: 'production', requires: ['broken-quarter'], footprint: 'medium', hp: 950, armor: 1,
  trains: ['blackout', 'landlady'],
  art: picture(substationArt),
  sound: { ready: S.zap, death: S.collapse },
});

// --- Demolition Site ---------------------------------------------------------------

function demolitionSiteArt(v: View): Clips {
  street(v, 1);
  // half a block of flats, floors showing
  const floors = [[0.1, 0.62], [0.42, 0.56], [0.74, 0.4], [1.06, 0.2]] as const;
  v.box([-0.42, -0.66, 0.68], [0.46, 0.06, 0.62], T.concrete, { near: -4 });
  for (const [i, [z, w]] of floors.entries()) {
    v.box([-0.86 + w, -0.34, z], [w, 0.3, 0.035], T.concrete, { near: -3.5 + i * 0.1 });
    if (i < 3) panel(v, [[-0.84, -0.59, z + 0.28], [-0.9 + w * 1.7, -0.59, z + 0.28], [-0.9 + w * 1.7, -0.59, z + 0.04], [-0.84, -0.59, z + 0.04]], i % 2 ? ['#e8c98a', '#a87c45'] : ['#8fc4c9', '#46808c'], -3.48 + i * 0.1);
    v.line([-0.88 + w * 2, -0.12, z], [-0.72 + w * 2, -0.08, z - 0.08], T.rusty[0], 0.03, { near: -3.3 });
  }
  v.line([-0.84, -0.06, 0.12], [-0.84, -0.06, 1.1], T.concrete[1], 0.07, { near: -3 });
  v.glow([-0.5, -0.3, 0.62], 0.22, C.lamp, { near: -2.9, part: 'lights' });
  // the crane, and what it is for
  girder(v, [0.62, -0.42, 0.06], [0.62, -0.42, 1.52], 0.07, -2.5, T.team);
  girder(v, [0.94, -0.44, 1.36], [-0.28, -0.3, 1.52], 0.055, -2.4, T.team);
  v.line([0.62, -0.42, 1.7], [-0.2, -0.3, 1.54], T.steel[1], 0.026, { near: -2.45 });
  v.line([0.62, -0.42, 1.5], [0.62, -0.42, 1.72], T.steel[1], 0.05, { near: -2.45 });
  v.box([0.86, -0.4, 1.28], [0.12, 0.1, 0.1], T.concrete, { near: -2.3 });
  v.line([-0.08, -0.3, 1.46], [-0.02, -0.1, 0.9], T.steel[1], 0.035, { near: -1, part: 'ball' });
  v.mass([{ at: [0, -0.08, 0.74], r: 0.22 }], T.steel, { near: -0.9, part: 'ball' });
  v.line([-0.1, 0.1, 0.82], [0.02, 0.12, 0.86], '#ffffff', 0.035, { near: -0.89, part: 'ball' });
  // hoardings
  for (const [i, x] of [-0.72, -0.4].entries()) {
    v.box([x, 0.34, 0.26], [0.15, 0.025, 0.2], T.team, { near: 1 + i * 0.01 });
    v.line([x - 0.09, 0.37, 0.2], [x + 0.09, 0.37, 0.34], C.foam, 0.045, { near: 1.1 });
  }
  // someone asleep in the rubble
  v.mass([{ at: [0.36, 0.22, 0.24], r: [0.36, 0.26, 0.2] }], T.sand, { near: 1.5, part: 'sleeper' });
  for (const x of [0.16, 0.36, 0.56]) v.blade([x + 0.05, 0.2, 0.38], [x - 0.06, 0.2, 0.58], 0.09, FRONT, T.coral, { near: 1.45, part: 'sleeper' });
  v.mass([{ at: [0.66, 0.36, 0.2], r: [0.17, 0.15, 0.13] }], T.sand, { near: 1.6, part: 'sleeper' });
  v.curve([[0.62, 0.5, 0.24], [0.67, 0.51, 0.21], [0.72, 0.5, 0.24]], C.ink, 0.028, { near: 1.7, part: 'sleeper' });
  rubble(v, [[0.04, 0.42, 0.12], [-0.12, 0.52, 0.08], [0.9, 0.2, 0.1], [0.14, 0.6, 0.07]], 2);
  cone(v, -0.16, 0.7, 0.2, 4);
  return { idle: [pulse('lights', 2.6, 0.4), { part: 'ball', period: 3, keys: [{ t: 0, rotate: -8 }, { t: 0.5, rotate: 8 }, { t: 1, rotate: -8 }] }, throb('sleeper', 3, 1.03)] };
}

export const demolitionSite = b.building({
  name: 'Demolition Site',
  desc: 'Planning permission was not sought. Trains the ones that need the room.',
  role: 'production', requires: ['broken-quarter'], footprint: 'medium', hp: 1200, armor: 1,
  trains: ['jet-lag', 'wrecking-ball', 'downtown'],
  art: picture(demolitionSiteArt),
  sound: { ready: S.clang, death: S.collapse },
});

// --- Sinkhole ----------------------------------------------------------------------

function sinkholeArt(v: View): Clips {
  street(v, 1);
  const ring = (k: number, z: number): V3[] => Array.from({ length: 12 }, (_, i): V3 => { const g = (i / 12) * Math.PI * 2; const r = k * (0.62 + ((i * 7) % 5) * 0.022); return [Math.cos(g) * r, -0.06 + Math.sin(g) * r * 0.86, z]; });
  poly(v, ring(1.1, 0.075), T.concrete[1], { near: -4 });
  poly(v, ring(1, 0.07), fade(v, [0, -0.6, 0], [0, 0.5, 0], ['#5c1735', '#160812']), { near: -3.9 });
  v.glow([0, 0.0, 0.0], 0.72, C.glow, { near: -3.8, part: 'warmth' });
  // it goes down a long way, and something is coming up it
  v.mass([{ at: [0, -0.06, 0.16], r: [0.42, 0.3, 0.3] }], T.fur, { near: -3, part: 'guest' });
  for (const k of [1, -1]) {
    v.tube([[0.28 * k, -0.02, 0.1], [0.52 * k, 0.12, 0.3], [0.62 * k, 0.34, 0.16]], [0.11, 0.1, 0.09], T.fur, { near: -2, part: 'guest' });
    v.mass([{ at: [0.63 * k, 0.4, 0.13], r: [0.15, 0.12, 0.09] }], T.belly, { near: -1.9, part: 'guest' });
    coral(v, [0.22 * k, -0.1, 0.4], [0.36 * k, -0.12, 0.74], 0.07, { near: -2.95, part: 'guest' });
  }
  lodger(v, [0, 0.22, 0.28], 0.15, 0.08, -2.5);
  for (let i = 0; i < 5; i++) v.limb([-0.2 + i * 0.1, -0.02, 0.42], [-0.24 + i * 0.12, -0.02, 0.6 + (i % 2) * 0.08], 0.03, T.gold, { near: -2.6, part: 'guest' });
  // the road gave up all round it
  car(v, [-0.6, -0.42, 0.22], 1.2, ['#e8b04a', '#8a5a1c'], { near: -3.5 });
  v.limb([0.72, -0.5, 0.06], [0.58, -0.38, 0.98], 0.035, T.steel, { near: -3.6 });
  v.limb([0.58, -0.38, 0.98], [0.32, -0.32, 1.0], 0.03, T.steel, { near: -3.59 });
  v.glow([0.3, -0.3, 0.96], 0.24, C.lamp, { near: -3.58, part: 'lights' });
  v.mass([{ at: [0.32, -0.3, 0.97], r: [0.1, 0.07, 0.045] }], [C.lamp, '#d9b35a'], { near: -3.57 });
  // barriers, for what they are worth
  for (const [x, y, k] of [[-0.6, 0.72, 0.04], [0.42, 0.78, -0.03]] as const) {
    for (const d of [-0.2, 0.2]) v.line([x + d, y, 0.06], [x + d, y, 0.34], T.steel[1], 0.04, { near: 3 });
    panel(v, [[x - 0.3, y + 0.02, 0.4 + k], [x + 0.3, y + 0.02, 0.4 - k], [x + 0.3, y + 0.02, 0.24 - k], [x - 0.3, y + 0.02, 0.24 + k]], T.team, 3.1);
    for (const d of [-0.18, 0.02]) panel(v, [[x + d, y + 0.03, 0.25], [x + d + 0.09, y + 0.03, 0.25], [x + d + 0.17, y + 0.03, 0.39], [x + d + 0.08, y + 0.03, 0.39]], C.foam, 3.2);
    v.mass([{ at: [x + 0.2, y, 0.45], r: 0.05 }], ['#ffd9a0', '#ff8a2a'], { near: 3.3, part: 'lights' });
  }
  cone(v, -0.08, 0.78, 0.24, 4);
  return { idle: [pulse('warmth', 2.6, 0.45), blink('eyes', 3.6), pulse('lights', 0.9, 0.35), v.track('guest', 3.6, [{ t: 0, move: [0, 0, -0.03] }, { t: 0.5, move: [0, 0, 0.05] }, { t: 1, move: [0, 0, -0.03] }])] };
}

export const sinkhole = b.building({
  name: 'Sinkhole',
  desc: 'The road went down and royalty came up. Calls heroes, and calls them back.',
  role: 'production', footprint: 'medium', hp: 900, armor: 1, trains: ['kingstone', 'faultline'],
  art: picture(sinkholeArt),
  sound: { ready: S.roar, death: S.collapse },
});

// --- Lighthouse --------------------------------------------------------------------

function lighthouseArt(v: View): Clips {
  street(v, 0.9, { flood: [0.3, 0.6, 0.26], line: false });
  for (const [i, [x, y, r]] of ([[-0.3, 0.1, 0.26], [0.26, 0.12, 0.28], [0, 0.26, 0.24], [-0.02, -0.16, 0.34]] as const).entries()) v.mass([{ at: [x, y, 0.14], r: [r, r * 0.9, r * 0.8] }], T.asphalt, { near: i === 3 ? -2 : 1 + i * 0.1 });
  lighthouse(v, [0, 0, 0.16], [0.03, 0, 1.34], 0.3, 'body', 0);
  // the keeper is new
  v.disc([0.02, 0.2, 1.2], FRONT, 0.135, C.lamp, { near: 0.5, part: 'eye', stroke: v.ink, width: 0.03 });
  v.disc([0.03, 0.22, 1.2], FRONT, 0.06, C.glow, { near: 0.51, part: 'eye' });
  v.disc([0.03, 0.23, 1.2], FRONT, 0.03, C.ink, { near: 0.52, part: 'eye' });
  // and has long arms
  v.tube([[-0.46, 0.3, 0.1], [-0.36, 0.36, 0.44], [0.12, 0.32, 0.56], [0.34, 0.1, 0.78]], [0.13, 0.11, 0.09, 0.05], T.plum, { near: 2, part: 'arm' });
  v.tube([[0.3, 0.06, 0.8], [0.06, -0.1, 0.92], [-0.24, 0.02, 0.98], [-0.42, 0.1, 1.2]], [0.05, 0.05, 0.06, 0.016], T.plum, { near: 0.3, part: 'arm' });
  for (const [x, z] of [[-0.3, 0.43], [-0.12, 0.47], [0.08, 0.5]] as const) v.disc([x, 0.45, z], FRONT, 0.04, T.coral[0], { near: 2.1, part: 'arm', stroke: T.coral[1], width: 0.018 });
  coral(v, [0.46, 0.24, 0.2], [0.58, 0.26, 0.56], 0.065, { near: 2 });
  panel(v, [[-0.08, 0.27, 0.42], [0.1, 0.27, 0.42], [0.1, 0.27, 0.18], [-0.08, 0.27, 0.18]], C.dark, 0.6);
  return {
    idle: [ripple, pulse('lamp', 2.2, 0.35), sway('arm', 3.4, 2), { part: 'eye', period: 4.6, keys: [{ t: 0, dx: 0 }, { t: 0.2, dx: 0.05 }, { t: 0.45, dx: 0.05 }, { t: 0.55, dx: -0.06 }, { t: 0.85, dx: -0.06 }, { t: 1, dx: 0 }] }],
    attack: [recoil3(v, 'arm', 1.3, 0.1), throb('lamp', 1.3, 1.3)],
  };
}

export const lighthouseTower = b.building({
  name: 'Lighthouse',
  desc: 'Sees what hides. The keeper throws what is left of the rocks.',
  role: 'defense', footprint: 'small', hp: 460, armor: 1, detector: true,
  weapons: [{ name: 'Loose Rock', fx: FX.brick, damage: 20, cooldown: 1.3, range: 7.5, targets: 'both', bonus: { light: 6 }, projectile: { speed: 20, look: 'stone' } }],
  art: picture(lighthouseArt),
  sound: { attack: S.thud, ready: S.horn, death: S.collapse },
});

// --- Parking Garage ----------------------------------------------------------------

function parkingGarageArt(v: View): Clips {
  street(v, 0.96, { line: false });
  for (const [i, z] of [0.1, 0.46, 0.82].entries()) {
    v.box([0, -0.12, z], [0.78 - i * 0.03, 0.54, 0.045], T.concrete, { near: -1 + i });
    panel(v, [[-0.74 + i * 0.03, 0.43, z + 0.15], [0.74 - i * 0.03, 0.43, z + 0.15], [0.74 - i * 0.03, 0.43, z + 0.02], [-0.74 + i * 0.03, 0.43, z + 0.02]], i === 1 ? T.team : T.concrete, -0.5 + i);
    if (i === 2) break;
    panel(v, [[-0.72, 0.36, z + 0.32], [0.72, 0.36, z + 0.32], [0.72, 0.36, z + 0.12], [-0.72, 0.36, z + 0.12]], C.dark, -0.7 + i);
    for (const x of [-0.72, -0.24, 0.24, 0.72]) v.line([x, 0.4, z + 0.05], [x, 0.4, z + 0.34], T.concrete[0], 0.075, { near: -0.6 + i });
  }
  // every bay is taken, and none of it by cars
  for (const [x, z] of [[-0.48, 0.34], [0.0, 0.34], [0.48, 0.34], [-0.48, 0.7], [0.48, 0.7]] as const) for (const k of [0.05, -0.05]) v.disc([x + k, 0.37, z], FRONT, 0.034, C.lamp, { near: -0.55 + (z > 0.5 ? 1 : 0), part: k > 0 === x > 0 ? 'eyes' : 'eyes-b' });
  car(v, [-0.36, -0.2, 0.94], 1.15, ['#ff7a50', '#a3231c'], { near: 2.2 });
  car(v, [0.3, -0.36, 0.94], 1.1, T.steel, { near: 2.1 });
  coral(v, [0.56, 0.0, 0.86], [0.68, 0.0, 1.26], 0.075, { near: 2.4 });
  // a sign that has been chewed
  v.limb([-0.82, 0.56, 0.06], [-0.82, 0.56, 0.6], 0.035, T.steel, { near: 3 });
  v.box([-0.82, 0.58, 0.72], [0.16, 0.03, 0.16], T.team, { near: 3.1 });
  car(v, [-0.82, 0.63, 0.7], 0.5, C.foam, { near: 3.2 });
  // the ramp, and the barrier nobody lifts
  panel(v, [[0.3, 0.44, 0.12], [0.68, 0.44, 0.12], [0.84, 0.82, 0.06], [0.36, 0.82, 0.06]], T.asphalt, 2.5);
  v.box([0.24, 0.66, 0.2], [0.05, 0.05, 0.13], C.road, { near: 3 });
  v.line([0.24, 0.7, 0.3], [0.86, 0.72, 0.42], v.ink, 0.075, { near: 3.1, part: 'gate' });
  v.line([0.24, 0.7, 0.3], [0.86, 0.72, 0.42], C.foam, 0.048, { near: 3.11, part: 'gate' });
  for (const k of [0.3, 0.6]) v.line([0.24 + k * 0.62, 0.71, 0.3 + k * 0.12], [0.3 + k * 0.62, 0.71, 0.312 + k * 0.12], C.signal, 0.05, { near: 3.12, part: 'gate' });
  return { idle: [blink('eyes', 3.8), blink('eyes-b', 5.2), sway('gate', 2.8, 2)] };
}

export const parkingGarage = b.building({
  name: 'Parking Garage',
  desc: 'Four fit inside and throw things from between the pillars.',
  role: 'defense', footprint: 'small', hp: 580, armor: 2, cargo: 4,
  art: picture(parkingGarageArt),
  sound: { ready: S.engine, death: S.collapse },
});

// --- Boiler Room -------------------------------------------------------------------

function boilerRoomArt(v: View): Clips {
  street(v, 1, { line: false });
  // two walls left standing
  panel(v, [[-0.9, -0.6, 0.06], [-0.9, -0.6, 1.0], [-0.5, -0.6, 1.16], [-0.1, -0.6, 0.9], [0.3, -0.6, 1.06], [0.86, -0.6, 0.6], [0.86, -0.6, 0.06]], T.rusty, -4);
  for (const [x, z] of [[-0.7, 0.8], [-0.4, 0.94], [-0.1, 0.72], [0.4, 0.8], [0.66, 0.56]] as const) v.line([x - 0.09, -0.59, z], [x + 0.09, -0.59, z], T.rusty[1], 0.04, { near: -3.9 });
  // the boiler is alive in the sense that it is hungry
  const at: V3 = [-0.12, -0.02, 0.1];
  v.lathe(at, [0, 0, 1.06], [[0, 0.4], [0.1, 0.54], [0.7, 0.54], [0.9, 0.36], [1, 0.14]], T.steel, { near: 0 });
  v.hoop([-0.12, -0.02, 0.78], UP, 0.55, v.ink, 0.17, { near: 0.01 });
  v.hoop([-0.12, -0.02, 0.78], UP, 0.55, 'team', 0.12, { near: 0.011 });
  v.glow([-0.12, 0.54, 0.4], 0.62, C.glow, { near: 0.05, part: 'fire' });
  poly(v, [[-0.42, 0.5, 0.5], [-0.12, 0.54, 0.6], [0.18, 0.5, 0.5], [0.12, 0.52, 0.22], [-0.12, 0.54, 0.16], [-0.36, 0.52, 0.22]], fade(v, [0, 0.5, 0.6], [0, 0.5, 0.16], [C.hot, C.glow]), { near: 0.1, part: 'fire' });
  for (const x of [-0.32, -0.19, -0.05, 0.08]) v.lathe([x, 0.55, 0.53], [0, 0, -0.17], [[0, 0.055], [1, 0.006]], T.bone, { near: 0.2 });
  for (const x of [-0.26, -0.12, 0.02]) v.lathe([x, 0.56, 0.2], [0, 0, 0.15], [[0, 0.05], [1, 0.006]], T.bone, { near: 0.21 });
  for (const [x, r] of [[-0.3, 0.085], [0.06, 0.085]] as const) {
    v.disc([x, 0.5, 0.98], [0, 1, 0.3], r, C.foam, { near: 0.3, stroke: T.gold[1], width: 0.035 });
    v.line([x, 0.52, 0.98], [x + 0.045, 0.52, 1.02], C.signal, 0.022, { near: 0.31, part: x < 0 ? 'needle-a' : 'needle-b' });
  }
  // pipes to wherever they were going
  v.cyl([-0.12, -0.02, 1.12], [-0.12, -0.02, 1.5], 0.12, T.rusty, { near: -0.1, cap: C.dark });
  v.paint(6, puffs(...v.at([-0.12, 0, 1.56]), 3, 'steam', 0.13));
  v.tube([[0.36, 0.0, 0.62], [0.66, 0.04, 0.62], [0.7, 0.06, 0.34], [0.72, 0.1, 0.1]], [0.09, 0.09, 0.09, 0.09], T.gold, { near: 0.5 });
  v.tube([[-0.62, -0.06, 0.3], [-0.84, 0.0, 0.32], [-0.86, 0.02, 0.7], [-0.84, 0, 0.92]], [0.07, 0.07, 0.07, 0.07], T.gold, { near: 0.4 });
  v.disc([0.7, 0.18, 0.4], FRONT, 0.14, '#c23a2a', { near: 0.6, part: 'valve', stroke: v.ink, width: 0.03 });
  for (const g of [0.3, 1.87]) v.line([0.7 + Math.cos(g) * 0.12, 0.2, 0.4 + Math.sin(g) * 0.12], [0.7 - Math.cos(g) * 0.12, 0.2, 0.4 - Math.sin(g) * 0.12], '#ff8a78', 0.035, { near: 0.61, part: 'valve' });
  // homework
  v.box([0.6, 0.6, 0.18], [0.22, 0.14, 0.11], T.team, { near: 3 });
  coral(v, [0.6, 0.58, 0.28], [0.66, 0.58, 0.6], 0.06, { near: 3.1 });
  eggs(v, [[[-0.7, 0.5, 0.15], 0.11], [[-0.52, 0.64, 0.13], 0.09]], 3);
  rubble(v, [[0.24, 0.72, 0.08], [-0.86, 0.72, 0.07]], 3);
  return { idle: [pulse('fire', 1.2, 0.7), ...steam(3, 2.4, [0.14, -0.3]), spin('valve', 6), throb('eggs', 1.6, 1.05), sway('needle-a', 0.8, 14)] };
}

export const boilerRoom = b.building({
  name: 'Boiler Room',
  desc: 'Feed it something and it gives you an idea.',
  role: 'research', footprint: 'medium', hp: 800, armor: 1,
  art: picture(boilerRoomArt),
  sound: { ready: S.hiss, death: S.collapse },
});
