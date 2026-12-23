// The base: a hamster cage for robots. Clear tubes between the rooms, a wheel for the power and a bottle for the fuel.
import type { Clips, Track } from '@slopwar/api';
import { FRONT, UP, add, bolt, fade, flicker, mul, poly, puffs, pulse, recoil3, spin, steam, sway, throb, type Fill, type V3, type View } from '@slopwar/api/kit';
import { b } from './ids.ts';
import { C, FX, S, T } from './art.ts';
import { barrel, hole, lodger, picture, plate, ring, tray, tubeway, type Pilot } from './model.ts';

const blink: Track = { part: 'eyes', period: 4.2, keys: [{ t: 0, alpha: 1 }, { t: 0.88, alpha: 1 }, { t: 0.92, alpha: 0 }, { t: 0.96, alpha: 1 }, { t: 1, alpha: 1 }] };
const wall = (v: View, pts: readonly V3[], fill: Fill, near: number, part?: string): void => poly(v, pts, typeof fill === 'string' ? fill : fade(v, pts[0]!, pts[2]!, fill), { near, ...(part ? { part } : {}) });
/** Hazard stripes along a beam that faces south. */
const stripes = (v: View, x0: number, x1: number, y: number, z: number, h: number, near: number): void => {
  wall(v, [[x0, y, z], [x1, y, z], [x1, y, z + h], [x0, y, z + h]], C.hazard, near);
  for (let x = x0 + h * 0.4; x < x1 - h * 0.9; x += h * 1.5) wall(v, [[x, y + 0.01, z], [x + h * 0.5, y + 0.01, z], [x + h, y + 0.01, z + h], [x + h * 0.5, y + 0.01, z + h]], C.dark, near + 1e-3);
};
const mouse: Pilot = { fur: T.mouse, ears: 0.38 };
const hamster: Pilot = { fur: T.hamster, ears: 0.24 };

// --- the hangar, in its three ages ---------------------------------------------------

function hangar(v: View, age: 1 | 2 | 3): Clips {
  tray(v, 1);
  if (age === 3) {
    // a dish that is listening for cheese
    v.limb([0.58, -0.6, 0.4], [0.58, -0.6, 1.04], 0.06, T.steel, { near: -4 });
    v.disc([0.56, -0.56, 1.1], [-0.5, 0.8, 0.5], 0.27, T.white[0], { near: -3.9, part: 'dish', stroke: v.ink, width: 0.035 });
    v.disc([0.56, -0.54, 1.1], [-0.5, 0.8, 0.5], 0.15, T.steel[0], { near: -3.89, part: 'dish' });
    v.line([0.56, -0.54, 1.1], [0.44, -0.36, 1.2], T.joint[1], 0.04, { near: -3.88, part: 'dish' });
    v.mass([{ at: [0.44, -0.36, 1.21], r: 0.045 }], [C.lamp, C.signal], { near: -3.87, part: 'dish' });
  }
  if (age > 1) {
    // upstairs
    v.lathe([-0.56, -0.5, 0.05], [0, 0, 1.3], [[0, 0.26], [0.72, 0.26], [0.74, 0.32], [0.9, 0.26], [1, 0.06]], T.team, { near: -3, sharp: true });
    for (const x of [-0.7, -0.56, -0.42]) v.disc([x, -0.24, 1.12], FRONT, 0.055, C.lamp, { near: -2.9, stroke: v.ink, width: 0.028, part: 'lights' });
    tubeway(v, [[-0.3, -0.42, 1.08], [0.02, -0.44, 1.18], [0.3, -0.4, 0.8]], 0.09, -2.8);
  }
  // one long barrel of a roof, rib by rib
  const arch = (y: number, r: number): V3[] => Array.from({ length: 13 }, (_, i): V3 => { const g = Math.PI * (1 - i / 12); return [Math.cos(g) * r, y, 0.05 + Math.sin(g) * r * 1.02]; });
  for (const [i, y] of [-0.62, -0.44, -0.26, -0.08, 0.1].entries()) poly(v, arch(y, i % 2 ? 0.87 : 0.84), fade(v, [-0.6, y, 0.9], [0.8, y, 0.1], i % 2 ? T.team : T.white), { near: -2 + i * 0.1 });
  poly(v, arch(0.28, 0.88), fade(v, [-0.5, 0.28, 0.9], [0.6, 0.28, 0.05], T.team), { near: -1.1 });
  poly(v, arch(0.36, 0.8), fade(v, [-0.5, 0.36, 0.9], [0.6, 0.36, 0.05], T.white), { near: -1 });
  stripes(v, -0.8, 0.8, 0.39, 0.05, 0.1, -0.9);
  hole(v, 0, 0.41, 0.05, 0.3, 0);
  lodger(v, [0, 0.44, 0.3], 0.24, mouse, 0.1);
  for (const x of [-0.55, 0.55]) {
    v.disc([x, 0.4, 0.31], FRONT, 0.11, C.cyan, { near: 0, stroke: T.joint[1], width: 0.05, part: 'lights' });
    v.line([x - 0.05, 0.41, 0.34], [x + 0.01, 0.41, 0.39], '#ffffff', 0.03, { near: 0.01 });
  }
  // the way round the outside
  tubeway(v, [[-0.8, 0.1, 0.36], [-0.98, 0.3, 0.3], [-0.84, 0.6, 0.14]], 0.1, 1);
  // sign, cheese
  wall(v, [[-0.2, 0.4, 0.8], [0.2, 0.4, 0.8], [0.2, 0.4, 0.6], [-0.2, 0.4, 0.6]], T.team, 0.4);
  poly(v, [[-0.14, 0.42, 0.63], [0.15, 0.42, 0.63], [0.15, 0.42, 0.71], [-0.05, 0.42, 0.77]], T.cheddar[0], { near: 0.5 });
  for (const [x, z] of [[0.0, 0.68], [0.09, 0.66]] as const) v.disc([x, 0.43, z], FRONT, 0.018, T.cheddar[1], { near: 0.6 });
  if (age > 1) {
    v.limb([0.82, 0.5, 0.05], [0.82, 0.5, 1.0], 0.05, T.team, { near: 2 });
    v.limb([0.82, 0.5, 0.98], [0.46, 0.56, 1.06], 0.04, T.team, { near: 2.01 });
    v.line([0.46, 0.56, 1.04], [0.46, 0.58, 0.72], T.steel[1], 0.03, { near: 2.02, part: 'hook' });
    v.mass([{ at: [0.46, 0.58, 0.68], r: 0.07 }], T.brass, { near: 2.03, part: 'hook' });
  }
  return { idle: [blink, pulse('warmth', 2.4, 0.5), pulse('lights', 1.8, 0.6), ...(age > 1 ? [sway('hook', 2.8, 5)] : []), ...(age === 3 ? [sway('dish', 5, 9)] : [])] };
}

export const mouseHole = b.building({
  name: 'Mouse Hole',
  desc: 'Small door, very large room. Builds Toolboxes.',
  role: 'townhall', footprint: 'large', hp: 1500, armor: 1, trains: ['toolbox'],
  art: picture((v) => hangar(v, 1)),
  sound: { ready: S.servo, death: S.wreck },
});

export const machineHall = b.building({
  name: 'Machine Hall',
  desc: 'Upstairs, a crane and better tools. Opens the second round of upgrades.',
  role: 'tech', techLevel: 2, upgradeOf: 'mouse-hole', footprint: 'large', hp: 1900, armor: 1,
  art: picture((v) => hangar(v, 2)),
  sound: { ready: S.servo, death: S.wreck },
});

export const missionControl = b.building({
  name: 'Mission Control',
  desc: 'Everyone has a headset and a biscuit. Opens the last upgrades.',
  role: 'tech', techLevel: 3, upgradeOf: 'machine-hall', footprint: 'large', hp: 2300, armor: 2,
  art: picture((v) => hangar(v, 3)),
  sound: { ready: S.charge, death: S.wreck },
});

// --- Treadmill ---------------------------------------------------------------------

function treadmillArt(v: View): Clips {
  tray(v, 0.96);
  const hub: V3 = [0, -0.12, 0.82];
  // a wheel, somebody in it, and a bulb to prove it
  for (const k of [1, -1]) v.limb([0.5 * k, -0.4, 0.05], [0.08 * k, -0.34, 0.84], 0.055, T.team, { near: -4 });
  v.disc(add(hub, [0, -0.14, 0]), FRONT, 0.72, '#cfe9ee', { near: -3.8, stroke: v.ink, width: 0.05 });
  for (let i = 0; i < 6; i++) { const g = (i / 6) * Math.PI; v.line(add(hub, [Math.cos(g) * 0.54, -0.12, Math.sin(g) * 0.68]), add(hub, [-Math.cos(g) * 0.54, -0.12, -Math.sin(g) * 0.68]), T.steel[1], 0.035, { near: -3.7, part: 'spokes' }); }
  const run = add(hub, [0, 0.05, -0.3]);
  for (const [x, k] of [[0.16, 0.12], [-0.18, -0.12], [0.08, -0.08], [-0.12, 0.1]] as const) v.limb(add(run, [x, 0, -0.12]), add(run, [x + k, 0, -0.27]), 0.045, T.cream, { near: -2, part: 'feet' });
  v.mass([{ at: add(run, [-0.1, 0, 0.0]), r: [0.3, 0.2, 0.21] }, { at: add(run, [0.0, 0.05, -0.08]), r: [0.2, 0.18, 0.11], fill: T.cream }], T.hamster, { near: -1.9, part: 'runner' });
  v.mass([{ at: add(run, [0.24, 0.04, 0.13]), r: [0.18, 0.17, 0.17] }, { at: add(run, [0.33, 0.08, 0.07]), r: [0.12, 0.13, 0.1], fill: T.cream }], T.hamster, { near: -1.8, part: 'runner' });
  v.disc(add(run, [0.16, 0.1, 0.29]), FRONT, 0.07, T.hamster[0], { near: -1.7, part: 'runner', stroke: v.ink, width: 0.025 });
  v.disc(add(run, [0.3, 0.2, 0.17]), FRONT, 0.032, C.ink, { near: -1.6, part: 'runner' });
  v.disc(add(run, [0.44, 0.16, 0.1]), FRONT, 0.03, C.pink, { near: -1.6, part: 'runner' });
  ring(v, add(hub, [0, 0.14, 0]), FRONT, 0.7, 0.1, 'team', { part: 'rim', back: -0.4, front: -0.38 });
  v.disc(add(hub, [0, 0.16, 0]), FRONT, 0.1, T.brass[0], { near: -0.2, stroke: v.ink, width: 0.035 });
  for (const k of [1, -1]) v.limb([0.56 * k, 0.34, 0.05], [0.06 * k, 0.12, 0.82], 0.055, T.team, { near: -0.3 });
  // batteries
  for (const [i, x] of [0.52, 0.76].entries()) {
    v.cyl([x, 0.52, 0.05], [x, 0.52, 0.36], 0.12, i ? T.steel : T.pine, { near: 1 + i * 0.1, cap: T.brass[0] });
    v.hoop([x, 0.52, 0.16], UP, 0.122, C.green, 0.06, { near: 1.05 + i * 0.1, part: 'lights' });
  }
  v.tube([[0.52, 0.52, 0.4], [0.3, 0.6, 0.5], [-0.3, 0.6, 0.2], [-0.54, 0.5, 0.32]], [0.025, 0.025, 0.025, 0.025], T.joint, { near: 0.9 });
  v.lathe([-0.56, 0.5, 0.05], [0, 0, 0.24], [[0, 0.13], [1, 0.1]], T.team, { near: 1.2 });
  v.glow([-0.56, 0.5, 0.42], 0.34, C.lamp, { near: 1.25, part: 'lights' });
  v.mass([{ at: [-0.56, 0.5, 0.42], r: [0.14, 0.14, 0.16] }], ['#ffffff', C.hazard], { near: 1.3 });
  return { idle: [spin('spokes', 1.4), pulse('lights', 1.1, 0.55), v.track('runner', 0.36, [{ t: 0, move: [0, 0, 0] }, { t: 0.5, move: [0.01, 0, 0.05] }, { t: 1, move: [0, 0, 0] }]), v.track('feet', 0.18, [{ t: 0, move: [-0.05, 0, 0] }, { t: 0.5, move: [0.05, 0, 0.03] }, { t: 1, move: [-0.05, 0, 0] }])] };
}

export const treadmill = b.building({
  name: 'Treadmill',
  desc: 'Power for 8 supply, as long as nobody tells the hamster it goes nowhere.',
  role: 'supply', footprint: 'small', hp: 400, armor: 0,
  art: picture(treadmillArt),
  sound: { ready: S.squeak, death: S.clunk },
});

// --- Drip Bottle -------------------------------------------------------------------

function dripBottleArt(v: View): Clips {
  tray(v, 1);
  for (const [x, y] of [[-0.6, -0.42], [0.6, -0.42]] as const) v.limb([x, y, 0.05], [x * 0.84, y + 0.06, 1.24], 0.055, T.team, { near: -4 });
  // upside down, half full
  const at: V3 = [0, -0.16, 0.5];
  v.lathe(at, [0, 0, 1.0], [[0, 0.16], [0.14, 0.4], [0.2, 0.46], [0.9, 0.46], [1, 0.36]], ['#e8fbff', '#8fc4d4'], { near: 0 });
  v.lathe(at, [0, 0, 0.66], [[0, 0.14], [0.2, 0.37], [0.3, 0.42], [1, 0.42]], ['#ffc46a', '#e0651a'], { near: 0.1, part: 'fuel', stroke: false });
  v.disc(add(at, [0, 0, 0.66]), UP, 0.42, '#ffdc9a', { near: 0.11, part: 'fuel' });
  for (const [i, [x, z]] of ([[-0.14, 0.34], [0.16, 0.22], [0.04, 0.46]] as const).entries()) v.disc(add(at, [x, 0.4, z]), FRONT, 0.05, '#ffe9c0', { near: 0.12, part: `bubble-${i}` });
  v.line(add(at, [-0.28, 0.34, 0.3]), add(at, [-0.28, 0.34, 0.84]), '#ffffffc0', 0.07, { near: 0.2 });
  v.hoop(add(at, [0, 0, 0.8]), UP, 0.47, v.ink, 0.13, { near: 0.21 });
  v.hoop(add(at, [0, 0, 0.8]), UP, 0.47, 'team', 0.08, { near: 0.22 });
  v.lathe(add(at, [0, 0, -0.1]), [0, 0, 0.18], [[0, 0.13], [1, 0.2]], T.team, { near: 0.23 });
  // the spout, with the little ball
  v.tube([add(at, [0, 0, 0.02]), add(at, [0.04, 0.2, -0.1]), add(at, [0.12, 0.5, -0.2])], [0.09, 0.075, 0.06], T.steel, { near: 0.5 });
  v.mass([{ at: add(at, [0.13, 0.54, -0.22]), r: 0.055 }], T.brass, { near: 0.6 });
  v.mass([{ at: [0.13, 0.42, 0.2], r: [0.04, 0.04, 0.06] }], ['#ffe2a8', '#e0651a'], { near: 0.7, part: 'drop' });
  // the bowl
  v.lathe([0.13, 0.5, 0.05], [0, 0, 0.13], [[0, 0.24], [1, 0.32]], T.white, { near: 1 });
  v.disc([0.13, 0.5, 0.18], UP, 0.29, '#ffa63a', { near: 1.1, stroke: v.ink, width: 0.03 });
  lodger(v, [-0.56, 0.5, 0.24], 0.24, { fur: T.gerbil, ears: 0.26 }, 1.2);
  // cans, filled
  for (const [i, [x, y]] of ([[0.62, 0.36], [0.78, 0.54]] as const).entries()) {
    v.box([x, y, 0.2], [0.11, 0.08, 0.15], i ? T.team : T.pine, { near: 2 + i });
    v.line([x - 0.05, y, 0.39], [x + 0.05, y, 0.39], T.joint[1], 0.04, { near: 2.1 + i });
  }
  return { idle: [blink, v.track('drop', 1.6, [{ t: 0, move: [0, 0, 0.06], alpha: 0 }, { t: 0.3, move: [0, 0, 0.04], alpha: 1 }, { t: 0.55, move: [0, 0, -0.02], alpha: 1 }, { t: 0.62, move: [0, 0, -0.04], alpha: 0 }, { t: 1, move: [0, 0, 0.06], alpha: 0 }]), ...[0, 1, 2].map((i) => v.track(`bubble-${i}`, 1.7 + i * 0.5, [{ t: 0, move: [0, 0, -0.1], alpha: 0 }, { t: 0.3, move: [0, 0, 0], alpha: 0.9 }, { t: 1, move: [0, 0, 0.2], alpha: 0 }]))] };
}

export const dripBottle = b.building({
  name: 'Drip Bottle',
  desc: 'Fuel, a drop at a time. Tapping the little ball helps.',
  role: 'gas', footprint: 'medium', hp: 600, armor: 1,
  art: picture(dripBottleArt),
  sound: { ready: S.splash, death: S.wreck },
});

// --- Assembly Line -----------------------------------------------------------------

function assemblyLineArt(v: View): Clips {
  tray(v, 1, { shavings: false });
  // two arms over a belt, and half a colleague on it
  v.box([0, -0.62, 0.58], [0.84, 0.08, 0.54], T.white, { near: -4 });
  wall(v, [[-0.78, -0.53, 0.98], [0.78, -0.53, 0.98], [0.78, -0.53, 0.72], [-0.78, -0.53, 0.72]], T.team, -3.9);
  for (const [i, x] of [-0.6, -0.36, 0.36, 0.6].entries()) v.disc([x, -0.52, 0.85], FRONT, 0.07, i % 2 ? C.green : C.hazard, { near: -3.8, stroke: v.ink, width: 0.028, part: i % 2 ? 'lights' : 'eyes' });
  v.box([0, 0.12, 0.17], [0.92, 0.34, 0.12], T.joint, { near: -3 });
  for (const x of [-0.7, -0.35, 0, 0.35, 0.7]) v.line([x, -0.2, 0.295], [x, 0.44, 0.295], T.steel[1], 0.035, { near: -2.9, part: 'belt' });
  stripes(v, -0.92, 0.92, 0.465, 0.07, 0.12, -2.8);
  // the colleague
  const k: V3 = [0, 0.1, 0.3];
  plate(v, add(k, [0, 0, 0.0]), [0.2, 0.16], [0.32, 0.22], 0.42, T.cheddar, { near: -1 });
  wall(v, [add(k, [-0.16, 0.24, 0.3]), add(k, [0.16, 0.24, 0.3]), add(k, [0.12, 0.2, 0.12]), add(k, [-0.12, 0.2, 0.12])], T.team, -0.9);
  v.disc(add(k, [0, 0, 0.43]), UP, 0.17, C.dark, { near: -0.8, stroke: T.steel[0], width: 0.045 });
  v.tube([add(k, [-0.34, 0, 0.32]), add(k, [-0.44, 0.06, 0.12])], [0.08, 0.1], T.joint, { near: -0.95 });
  for (const s of [1, -1]) {
    const part = s > 0 ? 'arm-r' : 'arm-l';
    const elbow: V3 = [0.62 * s, -0.12, 1.22];
    const tip: V3 = [0.34 * s, 0.12, 0.76];
    v.box([0.7 * s, -0.3, 0.34], [0.12, 0.12, 0.1], T.team, { near: -0.7 });
    v.tube([[0.7 * s, -0.3, 0.42], elbow], [0.09, 0.075], T.pine, { near: -0.6, part });
    v.tube([elbow, tip], [0.075, 0.05], T.pine, { near: -0.5, part });
    v.mass([{ at: elbow, r: 0.1 }], T.joint, { near: -0.45, part });
    v.limb(tip, add(tip, [-0.05 * s, 0.02, -0.08]), 0.03, T.steel, { near: -0.4, part });
  }
  v.glow([0.28, 0.16, 0.66], 0.26, C.cyan, { near: 0, part: 'weld' });
  v.glow([-0.28, 0.16, 0.66], 0.26, C.cyan, { near: 0, part: 'weld' });
  // quality control
  lodger(v, [0.62, 0.66, 0.24], 0.23, { fur: T.squirrel, ears: 0.18 }, 1);
  v.box([-0.6, 0.68, 0.16], [0.18, 0.1, 0.1], T.team, { near: 1 });
  v.disc([-0.6, 0.79, 0.16], FRONT, 0.05, T.brass[0], { near: 1.1, stroke: v.ink, width: 0.02 });
  return { idle: [blink, pulse('lights', 1.4, 0.4), flicker('weld', 0.9), sway('arm-r', 2.2, 3), sway('arm-l', 2.8, -3), v.track('belt', 1.8, [{ t: 0, move: [0, 0, 0] }, { t: 1, move: [0.35, 0, 0] }])] };
}

export const assemblyLine = b.building({
  name: 'Assembly Line',
  desc: 'In goes a tin, out comes a colleague. Builds Big Cheese, Nutcracker and Sawmill.',
  role: 'production', footprint: 'medium', hp: 1100, armor: 1,
  trains: ['big-cheese', 'nutcracker', 'sawmill'],
  art: picture(assemblyLineArt),
  sound: { ready: S.clunk, death: S.wreck },
});

// --- Launch Tube -------------------------------------------------------------------

function launchTubeArt(v: View): Clips {
  tray(v, 1);
  // a tube that points at the horizon, with a queue in it
  const [a, z]: [V3, V3] = [[-0.62, -0.1, 0.36], [0.56, -0.36, 1.18]];
  const d = add(z, mul(a, -1));
  const p = (k: number): V3 => add(a, mul(d, k));
  for (const [k, x] of [[0.3, -0.3], [0.78, 0.34]] as const) for (const y of [-0.42, 0.02]) v.limb([x, y, 0.05], add(p(k), [0, y * 0.3, -0.16]), 0.05, T.team, { near: y < -0.2 ? -4 : -1 });
  v.disc(z, d, 0.33, C.dark, { near: -3.6, both: true });
  v.tube([p(0), p(1)], [0.33, 0.33], ['#e4fbff', '#7cc4d6'], { near: -3 });
  // next, please
  const q = p(0.46);
  v.mass([{ at: q, r: [0.24, 0.2, 0.2], pitch: 34 }], T.night, { near: -2.8, part: 'next' });
  v.mass([{ at: add(q, [0.18, 0.02, 0.14]), r: 0.14 }], T.rat, { near: -2.7, part: 'next' });
  v.disc(add(q, [0.24, 0.12, 0.2]), FRONT, 0.03, C.ink, { near: -2.6, part: 'next' });
  v.disc(add(q, [0.1, 0.1, 0.27]), FRONT, 0.055, T.rat[0], { near: -2.6, part: 'next', stroke: v.ink, width: 0.02 });
  v.tube([p(0.06), p(0.94)].map((c) => add(c, [-0.08, 0, 0.17])), [0.05, 0.05], '#ffffffa0', { near: -2.5, stroke: false });
  for (const [i, k] of [0.02, 0.34, 0.66, 0.96].entries()) {
    v.hoop(p(k), d, 0.35, v.ink, 0.16, { near: -2.4 + i * 1e-2 });
    v.hoop(p(k), d, 0.35, i % 2 ? T.white[0] : 'team', 0.11, { near: -2.39 + i * 1e-2 });
    v.mass([{ at: add(p(k), [0.06, 0.3, 0.06]), r: 0.045 }], [C.lamp, C.signal], { near: -2.3, part: `count-${i}` });
  }
  // the big red button is for everyone
  v.lathe(a, [-0.24, 0.05, -0.17], [[0, 0.34], [1, 0.24]], T.joint, { near: -2.2 });
  v.paint(3, puffs(...v.at([-0.86, 0.1, 0.28]), 2, 'steam', 0.15));
  plate(v, [0.52, 0.54, 0.05], [0.24, 0.14], [0.2, 0.1], 0.24, T.team, { near: 1 });
  v.lathe([0.52, 0.54, 0.29], [0, 0, 0.08], [[0, 0.12], [1, 0.1]], ['#ff8a78', '#c23020'], { near: 1.1, part: 'button' });
  lodger(v, [0.12, 0.62, 0.24], 0.23, hamster, 1.2);
  stripes(v, -0.82, -0.2, 0.62, 0.06, 0.13, 1);
  return { idle: [blink, ...steam(2, 2, [-0.3, -0.2]), ...[0, 1, 2, 3].map((i): Track => ({ part: `count-${i}`, period: 2, keys: [0, 1, 2, 3].map((k) => ({ t: k / 4, alpha: k === i ? 1 : 0.25 })).concat({ t: 1, alpha: i === 0 ? 1 : 0.25 }) })), v.track('next', 1.4, [{ t: 0, move: [0, 0, 0] }, { t: 0.5, move: [0.02, 0, 0.015] }, { t: 1, move: [0, 0, 0] }])] };
}

export const launchTube = b.building({
  name: 'Launch Tube',
  desc: 'Three, two, squeak. Builds Wheelhouse, Night Shift, Long Division and Tailwind.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1,
  trains: ['wheelhouse', 'night-shift', 'long-division', 'tailwind'],
  art: picture(launchTubeArt),
  sound: { ready: S.jet, death: S.wreck },
});

// --- Body Shop ---------------------------------------------------------------------

function bodyShopArt(v: View): Clips {
  tray(v, 1);
  // a garage with the door rolled up
  v.box([0, -0.34, 0.56], [0.86, 0.4, 0.5], T.mint, { near: -4 });
  wall(v, [[-0.68, 0.065, 0.9], [0.68, 0.065, 0.9], [0.68, 0.065, 0.06], [-0.68, 0.065, 0.06]], '#33414d', -3.9);
  v.glow([0, 0.07, 0.66], 0.5, C.lamp, { near: -3.85, part: 'warmth' });
  for (const z of [0.82, 0.9, 0.98]) v.line([-0.72, 0.09, z], [0.72, 0.09, z], z === 0.9 ? T.steel[0] : T.steel[1], 0.09, { near: -3 });
  v.box([0, -0.34, 1.11], [0.92, 0.46, 0.06], T.team, { near: -3.5 });
  v.mass([{ at: [-0.44, -0.3, 1.32], r: [0.2, 0.15, 0.12] }, { at: [-0.32, -0.26, 1.48], r: 0.11 }], ['#ffe873', '#e8a91c'], { near: -3.4 });
  v.blade([-0.24, -0.2, 1.47], [-0.1, -0.2, 1.45], 0.09, UP, T.pine, { near: -3.39 });
  v.disc([-0.29, -0.15, 1.51], FRONT, 0.022, C.ink, { near: -3.38 });
  // shelves of arms and legs
  for (const [i, x] of [-0.48, -0.22].entries()) v.tube([[x, 0.08, 0.72], [x + 0.04, 0.1, 0.52], [x - 0.02, 0.1, 0.34]], [0.075, 0.06, 0.09], i ? T.pine : T.slate, { near: -3.6 });
  // someone in for a respray
  const at: V3 = [0.28, 0.12, 0.06];
  for (const x of [-0.14, 0.14]) plate(v, add(at, [x, 0, 0]), [0.1, 0.1], [0.07, 0.07], 0.22, T.joint, { near: -2.5 });
  plate(v, add(at, [0, 0, 0.22]), [0.2, 0.14], [0.27, 0.18], 0.32, T.sage, { near: -2.4 });
  wall(v, [add(at, [-0.21, 0.165, 0.36]), add(at, [0.0, 0.175, 0.4]), add(at, [0.06, 0.18, 0.5]), add(at, [-0.24, 0.18, 0.5])], T.team, -2.3);
  lodger(v, add(at, [0, 0.06, 0.62]), 0.17, { fur: T.capybara, ears: 0.12, face: T.capybara }, -2.2);
  // the sprayer
  v.tube([[-0.44, 0.44, 0.34], [-0.5, 0.36, 0.72], [-0.2, 0.36, 0.66]], [0.045, 0.045, 0.045], T.joint, { near: 1, part: 'spray' });
  v.lathe([-0.22, 0.36, 0.66], [0.13, 0, -0.03], [[0, 0.05], [1, 0.1]], T.brass, { near: 1.1, part: 'spray' });
  v.glow([0.02, 0.36, 0.6], 0.26, '#7ff0ff', { near: 1.2, part: 'paint' });
  for (const [i, [x, y, c]] of ([[-0.62, 0.52, T.team], [-0.4, 0.62, T.cheddar], [-0.66, 0.74, T.water]] as const).entries()) {
    v.cyl([x, y, 0.05], [x, y, 0.27], 0.11, T.steel, { near: 1.5 + i, cap: c[0] });
    v.hoop([x, y, 0.16], UP, 0.112, c[0], 0.1, { near: 1.6 + i });
  }
  lodger(v, [0.06, 0.7, 0.24], 0.22, { fur: T.guinea, ears: 0.17, face: T.hamster }, 3);
  tubeway(v, [[0.9, -0.2, 0.7], [0.98, 0.2, 0.5], [0.76, 0.56, 0.16]], 0.1, 2);
  return { idle: [blink, pulse('warmth', 2.8, 0.6), pulse('paint', 1.5, 0.05), sway('spray', 1.5, 6)] };
}

export const bodyShop = b.building({
  name: 'Body Shop',
  desc: 'Dents out, bath in. Builds Slow Sunday, Spare Parts and Second Opinion.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1,
  trains: ['slow-sunday', 'spare-parts', 'second-opinion'],
  art: picture(bodyShopArt),
  sound: { ready: S.clunk, death: S.wreck },
});

// --- Pellet Gun --------------------------------------------------------------------

function pelletGunArt(v: View): Clips {
  tray(v, 0.9);
  plate(v, [0, -0.02, 0.05], [0.5, 0.42], [0.36, 0.3], 0.34, T.white, { near: -2 });
  v.hoop([0, -0.02, 0.4], UP, 0.34, v.ink, 0.17, { near: -1.9 });
  v.hoop([0, -0.02, 0.4], UP, 0.34, 'team', 0.12, { near: -1.8 });
  // breakfast, in a jar, on top of a gun
  v.mass([{ at: [0, -0.02, 0.62], r: [0.32, 0.28, 0.24] }], T.team, { near: -1, part: 'gun' });
  v.lathe([-0.02, -0.08, 0.8], [0, 0, 0.44], [[0, 0.14], [0.3, 0.28], [0.9, 0.28], [1, 0.2]], ['#eafcff', '#9fd2de'], { near: -0.9, part: 'gun' });
  for (const [x, z] of [[-0.14, 0.94], [0.02, 0.92], [0.14, 0.96], [-0.06, 1.04], [0.1, 1.06]] as const) v.mass([{ at: [x, 0.08, z], r: [0.07, 0.05, 0.05] }], T.wood, { near: -0.8, part: 'gun' });
  v.lathe([-0.02, -0.08, 1.22], [0, 0, 0.08], [[0, 0.24], [1, 0.2]], T.pine, { near: -0.7, part: 'gun' });
  for (const x of [-0.13, 0.13]) barrel(v, [x, 0.16, 0.6], [x * 1.05, 0.62, 0.5], 0.075, 'gun', -0.5);
  v.glow([0, 0.68, 0.5], 0.3, '#ffcf7a', { near: 0.5, part: 'flash' });
  // sees round corners
  v.limb([0.4, -0.2, 0.3], [0.52, -0.2, 0.86], 0.03, T.steel, { near: -3 });
  v.disc([0.52, -0.16, 0.92], [0.3, 1, 0.4], 0.15, C.cyan, { near: -2.9, part: 'eye', stroke: T.joint[1], width: 0.05 });
  lodger(v, [-0.5, 0.46, 0.22], 0.2, mouse, 1);
  return { idle: [blink, pulse('eye', 1.8, 0.45), { part: 'flash', period: 1, keys: [{ t: 0, alpha: 0 }, { t: 1, alpha: 0 }] }], attack: [recoil3(v, 'gun', 1.1, 0.08), { part: 'flash', period: 1.1, keys: [{ t: 0, alpha: 1 }, { t: 0.12, alpha: 0 }, { t: 1, alpha: 0 }] }] };
}

export const pelletGun = b.building({
  name: 'Pellet Gun',
  desc: 'Sees what hides and serves it breakfast.',
  role: 'defense', footprint: 'small', hp: 480, armor: 1, detector: true,
  weapons: [{ name: 'Pellets', fx: FX.shavings, damage: 10, hits: 2, cooldown: 1.1, range: 7.5, targets: 'both', projectile: { speed: 22, look: 'pea' } }],
  art: picture(pelletGunArt),
  sound: { attack: S.rattle, ready: S.squeak, death: S.wreck },
});

// --- Charging Mat ------------------------------------------------------------------

function chargingMatArt(v: View): Clips {
  tray(v, 0.96, { shavings: false });
  v.disc([0, 0.04, 0.09], UP, 0.76, T.joint[1], { near: -4, stroke: v.ink, width: 0.04 });
  v.disc([0, 0.04, 0.1], UP, 0.66, 'team', { near: -3.9 });
  v.disc([0, 0.04, 0.11], UP, 0.5, '#103a4a', { near: -3.8 });
  for (const [i, r] of [0.42, 0.26].entries()) v.disc([0, 0.04, 0.12], UP, r, '#00000000', { near: -3.7, stroke: C.green, width: 0.055, part: `coil-${i}` });
  v.glow([0, 0.04, 0.14], 0.6, C.green, { near: -3.6, part: 'light' });
  poly(v, [[0.1, -0.18, 0.13], [-0.16, 0.1, 0.13], [0.0, 0.1, 0.13], [-0.08, 0.3, 0.13], [0.18, 0.0, 0.13], [0.02, 0.0, 0.13]], C.lamp, { near: -3.5, stroke: v.ink });
  // four posts and what jumps between them
  for (const [i, [x, y]] of ([[-0.6, -0.42], [0.6, -0.42], [-0.62, 0.46], [0.62, 0.46]] as const).entries()) {
    const near = y < 0 ? -3 : 1;
    v.lathe([x, y, 0.08], [0, 0, 0.5], [[0, 0.12], [0.3, 0.08], [0.36, 0.12], [0.5, 0.07], [0.64, 0.11], [0.78, 0.06], [1, 0.08]], T.white, { near: near + i * 0.1 });
    v.mass([{ at: [x, y, 0.64], r: 0.1 }], [C.ice, C.green], { near: near + i * 0.1 + 0.05 });
  }
  v.paint(-2, bolt(...v.at([-0.56, -0.42, 0.64]), ...v.at([0.56, -0.42, 0.64]), 'arc', '#c9ffd9'));
  v.paint(2, bolt(...v.at([-0.62, 0.46, 0.64]), ...v.at([-0.6, -0.42, 0.64]), 'arc', '#c9ffd9'));
  // a plug from somewhere
  v.tube([[0.3, 0.74, 0.1], [0.0, 0.86, 0.12], [-0.34, 0.76, 0.12]], [0.03, 0.03, 0.03], T.joint, { near: 3 });
  v.box([-0.42, 0.74, 0.14], [0.1, 0.07, 0.07], T.pine, { near: 3.1 });
  return { idle: [throb('coil-0', 1.4, 1.12), throb('coil-1', 1.4, 1.3), pulse('light', 1.4, 0.35), flicker('arc', 0.7)] };
}

export const chargingMat = b.building({
  name: 'Charging Mat',
  desc: 'Park a robot next to it and go and have a sandwich. Machines close by heal.',
  role: 'utility', footprint: 'small', hp: 420, armor: 1,
  aura: { radius: 5, affects: 'allies', status: { hot: 4 }, only: { attributes: ['mech'] }, fx: FX.mend },
  art: picture(chargingMatArt),
  sound: { ready: S.charge, death: S.clunk },
});

// --- Wind Tunnel -------------------------------------------------------------------

function windTunnelArt(v: View): Clips {
  tray(v, 1);
  // a fan, a tube, and a very small robot being brave
  for (const x of [-0.3, 0.5]) { v.limb([x, -0.36, 0.05], [x, -0.3, 0.46], 0.05, T.joint, { near: -4 }); v.limb([x, 0.18, 0.05], [x, 0.1, 0.4], 0.05, T.joint, { near: -1 }); }
  const at = (x: number, z = 0): V3 => [x, -0.1, 0.68 + z];
  v.lathe(at(-0.06), [0.9, 0, 0], [[0, 0.38], [0.84, 0.38], [1, 0.5]], ['#eafcff', '#86c8d8'], { near: -3, sharp: true });
  // the model
  plate(v, at(0.4, -0.2), [0.1, 0.08], [0.15, 0.1], 0.24, T.cheddar, { near: -2.8, part: 'model' });
  v.mass([{ at: at(0.4, 0.12), r: 0.09 }], [C.ice, C.cyan], { near: -2.7, part: 'model' });
  for (const k of [1, -1]) { v.limb(at(0.4 + 0.15 * k, 0.0), at(0.4 + 0.24 * k, -0.1), 0.035, T.team, { near: -2.75, part: 'model' }); v.limb(at(0.4 + 0.07 * k, -0.2), at(0.4 + 0.08 * k, -0.31), 0.04, T.joint, { near: -2.76, part: 'model' }); }
  for (const [i, [x, z]] of ([[0.12, 0.2], [0.18, -0.06], [0.1, -0.22]] as const).entries()) v.curve([add(at(x, z), [0, 0.3, 0]), add(at(x + 0.14, z + 0.03), [0, 0.3, 0]), add(at(x + 0.3, z), [0, 0.3, 0])], '#ffffff', 0.04, { near: -2.5, part: `gust-${i}` });
  v.line(add(at(0.0, 0.26), [0, 0.2, 0]), add(at(0.72, 0.26), [0, 0.2, 0]), '#ffffffb0', 0.06, { near: -2.4 });
  for (const x of [0.02, 0.7]) { v.hoop(at(x), [1, 0, 0], 0.4, v.ink, 0.16, { near: -2.3 }); v.hoop(at(x), [1, 0, 0], 0.4, 'team', 0.11, { near: -2.29 }); }
  // the fan end
  v.cyl(at(-0.62), at(-0.06), 0.44, T.white, { near: -2, cap: T.white[1] });
  v.hoop(at(-0.2), [1, 0, 0], 0.445, 'team', 0.13, { near: -1.9 });
  const f = add(at(-0.44), [0, 0.42, 0.04]);
  v.disc(f, [0, 1, 0.2], 0.24, C.dark, { near: -1.8, stroke: T.steel[0], width: 0.05 });
  for (let i = 0; i < 4; i++) { const g = (i / 4) * Math.PI * 2; v.line(f, add(f, [Math.cos(g) * 0.19, 0.01, Math.sin(g) * 0.19]), T.steel[0], 0.09, { near: -1.7, part: 'fan' }); }
  v.disc(add(f, [0, 0.02, 0]), [0, 1, 0.2], 0.065, T.brass[0], { near: -1.6, stroke: v.ink, width: 0.025 });
  // taking notes
  lodger(v, [0.34, 0.56, 0.26], 0.24, { fur: T.dormouse, ears: 0.28 }, 1);
  wall(v, [[0.6, 0.6, 0.42], [0.88, 0.6, 0.46], [0.92, 0.6, 0.14], [0.64, 0.6, 0.1]], T.wood, 1.1);
  wall(v, [[0.64, 0.61, 0.38], [0.85, 0.61, 0.41], [0.88, 0.61, 0.17], [0.67, 0.61, 0.14]], '#fffdf2', 1.2);
  for (const z of [0.32, 0.26, 0.2]) v.line([0.69, 0.62, z], [0.82, 0.62, z + 0.015], T.steel[1], 0.022, { near: 1.3 });
  plate(v, [-0.5, 0.56, 0.05], [0.24, 0.14], [0.2, 0.1], 0.24, T.team, { near: 1 });
  for (const [i, x] of [-0.6, -0.5, -0.4].entries()) v.disc([x, 0.69, 0.2], FRONT, 0.035, [C.green, C.hazard, C.signal][i]!, { near: 1.1, part: 'lights' });
  return { idle: [blink, spin('fan', 0.5), pulse('lights', 0.9, 0.4), v.track('model', 0.5, [{ t: 0, move: [0, 0, 0] }, { t: 0.5, move: [0.02, 0, 0.01], pitch: 3 }, { t: 1, move: [0, 0, 0] }]), ...[0, 1, 2].map((i) => v.track(`gust-${i}`, 0.7 + i * 0.13, [{ t: 0, move: [-0.1, 0, 0], alpha: 0 }, { t: 0.4, move: [0.08, 0, 0], alpha: 0.9 }, { t: 1, move: [0.3, 0, 0], alpha: 0 }]))] };
}

export const windTunnel = b.building({
  name: 'Wind Tunnel',
  desc: 'Every robot goes through once a year, and comes out better.',
  role: 'research', footprint: 'medium', hp: 800, armor: 1,
  art: picture(windTunnelArt),
  sound: { ready: S.jet, death: S.wreck },
});
