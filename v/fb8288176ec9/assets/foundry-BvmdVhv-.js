const e=`// Foundry machines: a hot rod that breathes fire and stands up, a clockwork trap, siege armour, a harpooner on its
// moose and the walking iron bear.
import { area, damage, mode, sequence, status, type Clips } from '@slopwar/api';
import { b } from '../ids.ts';
import { UP, add, beast, flame3, flash, flash3, flicker, folk, groove, model, mul, pulse, steam, steam3, sway, wheel3, type Tones, type V3, type View } from '@slopwar/api/kit';
import { C, FX, KIND, S, T } from '../art.ts';
import { aviator, bearHead, claws, facing } from '../model.ts';

// --- Firecart ----------------------------------------------------------------------

/** The Firecart from the wheels up, around \`at\`: a hood with a bear's face for a grille, and its driver. */
function hotrod(v: View, at: V3): (V3)[] {
  const P = (x: number, y: number, z: number): V3 => add(at, [x, y, z]);
  const hood = v.lathe(P(-0.7, 0, 0), [1.16, 0, 0.04], [[0, 0.2], [0.3, 0.33], [0.72, 0.38], [1, 0.3]], T.team, { part: 'body', flat: 1.12 });
  v.hoop(P(-0.1, 0, 0.02), [1, 0, 0.04], 0.37, 'team-light', 0.06, { part: 'body', near: hood + 1e-3, flat: 1.12 });
  for (const y of [1, -1]) if (v.sees([0, y, 0.3]) > 0) v.tube([P(0.16, 0.4 * y, 0), P(-0.36, 0.44 * y, -0.02), P(-0.84, 0.4 * y, 0.16)], [0.055, 0.055, 0.075], T.steel, { part: 'body', near: hood + 2e-3 });
  const f = bearHead(v, P(0.56, 0, 0.12), { kind: { fur: T.team, muzzle: T.brass }, s: 1.16, part: 'head', iris: '#ffd23c', brow: 0.9, mouth: 'roar', lift: 6 });
  // the driver, scarf in the wind
  const seat = v.lathe(P(-0.32, 0, 0.2), [0, 0, 0.44], [[0, 0.24], [0.5, 0.24], [1, 0.13]], T.leather, { part: 'driver', near: v.near(P(-0.32, 0, 0.44)) + 0.05 });
  v.tube([P(-0.42, 0, 0.62), P(-0.7, 0.06, 0.74), P(-0.98, -0.05, 0.62)], [0.06, 0.07, 0.1], T.canvas, { part: 'scarf', near: v.near(P(-0.5, 0, 0.6)) });
  v.hoop(P(-0.31, 0, 0.6), UP, 0.17, v.ink, 0.13, { part: 'driver', near: seat + 1e-3 });
  v.hoop(P(-0.31, 0, 0.6), UP, 0.17, T.canvas[0], 0.085, { part: 'driver', near: seat + 2e-3 });
  aviator(v, bearHead(v, P(-0.26, 0, 0.86), { kind: KIND.sloth, s: 0.94, part: 'driver', plain: true }), 'driver');
  flame3(v, f.at(0.46, 0, -0.24), 0.56, -4);
  return [f.at(0, 0, -0.2), P(-0.32, 0, 0.3), P(-0.4, 0, 0.6)];
}
const rideOn = (v: View, [face, seat, neck]: V3[], hit: number): Clips => groove(v, [{ part: 'head', at: face!, loose: 1.3 }, { part: 'driver', at: seat!, loose: 2.2 }, { part: 'scarf', at: neck!, loose: 5 }], {
  beat: 1.2, step: 0.3, hop: 0.05, sway: 1.6, eyes: 'head', hit, hidden: ['flame'], attack: [flicker('flame', 0.15), sway('flame', hit, 12)],
});

function firecartArt(v: View): Clips {
  const joints = hotrod(v, [0, 0, 0.42]);
  for (const y of [1, -1]) {
    wheel3(v, [-0.44, 0.46 * y, 0.3], 0.3, 0.11, { part: 'body' });
    wheel3(v, [0.36, 0.46 * y, 0.22], 0.22, 0.09, { part: 'body' });
  }
  return rideOn(v, joints, 1.79);
}

/** Up on two piston legs, still smiling. */
function walkerArt(v: View): Clips {
  for (const [y, part] of [[1, 'legs-a'], [-1, 'legs-b']] as const) {
    const [hip, knee, ankle, foot]: V3[] = [[-0.12, 0.34 * y, 0.92], [0.2, 0.42 * y, 0.6], [-0.16, 0.4 * y, 0.3], [0.04, 0.4 * y, 0.08]];
    const near = v.near(knee!);
    v.mass([{ at: foot!, r: [0.25, 0.16, 0.09] }], T.iron, { part, near: near - 1e-3 });
    v.tube([ankle!, foot!], [0.07, 0.07], T.steel, { part, near: near - 5e-4 });
    v.tube([hip!, knee!], [0.13, 0.11], T.team, { part, near });
    v.tube([knee!, ankle!], [0.08, 0.07], T.steel, { part, near: near + 1e-3 });
    v.mass([{ at: knee!, r: 0.12 }], T.brass, { part, near: near + 2e-3 });
  }
  const joints = hotrod(v, [-0.04, 0, 1.0]);
  return rideOn(v, joints, 1.43);
}

export const firecart = b.unit({
  name: 'Firecart',
  desc: 'Speedy flame kart: its jet burns everything in a line, best against light units. Stands up on piston legs into a slow, sturdy walker that sweeps flames in a wide arc.',
  tier: 2, from: 'foundry', requires: ['armory'], gas: 'none',
  supply: 2, hp: 90, armor: 0, speed: 5.2, sight: 10, size: 'medium', attributes: ['light', 'mech'],
  weapons: [{ name: 'Flame Jet', damage: 8, cooldown: 1.79, range: 5, targets: 'ground', bonus: { light: 6 }, line: { width: 0.6 } }],
  modes: {
    walker: {
      name: 'Walker', switchTime: 1.5, speed: 3.15, armor: 1,
      weapons: [{ name: 'Flame Sweep', damage: 18, cooldown: 1.43, range: 2, targets: 'ground', bonus: { light: 12 }, cone: { arc: 90 } }],
      art: model(walkerArt, 1.14),
    },
  },
  abilities: {
    'stand-up': { name: 'Stand Up', desc: 'Becomes a slow, armored walker that sweeps flames in a wide arc.', target: 'self', effect: mode('walker') },
    'roll-out': { name: 'Roll Out', desc: 'Back to a fast kart with a long flame jet.', target: 'self', effect: mode('base') },
  },
  art: model(firecartArt, 1.2),
  sound: { attack: S.flame, death: S.crash, ready: S.steam, ability: { 'stand-up': S.clank, 'roll-out': S.steam } },
});

// --- Snaptrap ----------------------------------------------------------------------

function snaptrapArt(v: View): Clips {
  for (const [x, y, part] of [[1, 1, 'legs-a'], [1, -1, 'legs-b'], [-1, -1, 'legs-a'], [-1, 1, 'legs-b']] as const) v.mass([{ at: [0.24 * x, 0.32 * y, 0.1], r: [0.19, 0.15, 0.11] }], T.brass, { part });
  const h = bearHead(v, [-0.04, 0, 0.6], { kind: { fur: T.team, muzzle: T.steel }, s: 1.62, part: 'body', iris: '#ffb02e', brow: 1.1, mouth: 'roar', lift: 8 });
  // all jaw: a band of steel, and in front its teeth
  v.hoop(h.at(0, 0, -0.27), h.way([-0.1, 0, 1]), 0.33 * h.s, v.ink, 0.17 * h.s, { part: 'body', near: h.on([-1, 0, 0], 1) });
  v.hoop(h.at(0, 0, -0.27), h.way([-0.1, 0, 1]), 0.33 * h.s, T.steel[0], 0.125 * h.s, { part: 'body', near: h.on([-1, 0, 0], 1) + 1e-5 });
  const arc = (k: number, r: number, z: number): V3 => h.at(0.02 + 0.43 * r * Math.cos(k * 1.3), 0.36 * r * Math.sin(k * 1.3), z);
  if (v.sees(h.way([1, 0, 0])) > -0.2) v.face([...Array.from({ length: 9 }, (_, i) => arc(1 - i / 4, 1.05, -0.38)), ...Array.from({ length: 13 }, (_, i) => arc(i / 6 - 1, 1, i % 2 ? -0.15 : -0.28))], T.steel, { part: 'body', both: true, near: h.on([1, 0, 0], 12), width: 0.03 });
  for (const y of [1, -1]) if (v.sees(h.way([0.3, y, 0.2])) > 0) v.disc(h.at(0.1, 0.35 * y, -0.27), h.way([0.4, y, 0.1]), 0.12, C.brass, { part: 'body', near: h.on([0, y, 0], 14), stroke: v.ink, width: 0.03 });
  for (const y of [0.12, -0.12]) v.disc(h.at(0.12, y, 0.27), h.way([0.4, y * 2, 1]), 0.04, C.brass, { part: 'body', near: h.on([0.4, 0, 1], 3), stroke: v.ink, width: 0.016 });
  // wound up
  const key = h.at(-0.06, 0, 0.27);
  const near = v.near(key) + 0.02;
  v.limb(key, add(key, [0, 0, 0.3]), 0.045, T.brass, { part: 'key', near });
  for (const k of [1, -1]) v.disc(add(add(key, facing(v, 0.14 * k)), [0, 0, 0.36]), [v.s, v.c, 0.4], 0.12, \`\${C.brass}00\`, { part: 'key', both: true, near: near + 1e-3, stroke: v.ink, width: 0.11 });
  for (const k of [1, -1]) v.disc(add(add(key, facing(v, 0.14 * k)), [0, 0, 0.36]), [v.s, v.c, 0.4], 0.12, \`\${C.brass}00\`, { part: 'key', both: true, near: near + 2e-3, stroke: C.brass, width: 0.06 });
  return groove(v, [{ part: 'key', at: key, loose: 4 }], { beat: 0.9, step: 0.28, hop: 0.16, sway: 3.4 });
}

/** Dug in: only its open teeth and something sweet. */
function armedArt(v: View): Clips {
  v.disc([0, 0, 0.02], UP, 0.94, '#7a5232', { part: 'body', near: -4, stroke: '#4e321b', width: 0.05 });
  v.disc([0, 0, 0.05], UP, 0.78, C.steel, { part: 'body', near: -3, stroke: v.ink, width: 0.035 });
  v.disc([0, 0, 0.05], UP, 0.62, C.iron, { part: 'body', near: -2.9, stroke: v.ink, width: 0.03 });
  v.disc([0, 0, 0.08], UP, 0.44, 'team', { part: 'body', near: -2.8, stroke: v.ink, width: 0.035 });
  for (let i = 0; i < 16; i++) {
    const g = ((i + 0.5) / 16) * Math.PI * 2;
    const on = (r: number, t: number, z: number): V3 => [r * Math.cos(g) - t * Math.sin(g), r * Math.sin(g) + t * Math.cos(g), z];
    v.face([on(0.7, 0.12, 0.05), on(0.7, -0.12, 0.05), on(0.8, 0, 0.36)], T.steel, { part: 'jaws', both: true, width: 0.026 });
  }
  v.glow([0, 0, 0.3], 0.6, C.honey, { part: 'lure', near: -0.4 });
  const pot = v.lathe([0, 0, 0.08], [0, 0, 0.46], [[0, 0.17], [0.4, 0.27], [0.8, 0.2], [1, 0.23]], T.leather, { part: 'body', near: 0 });
  v.disc([0, 0, 0.54], UP, 0.22, C.honey, { part: 'body', near: pot + 1e-3, stroke: v.ink, width: 0.03 });
  v.tube([[0.08, 0.2, 0.54], [0.11, 0.25, 0.4], [0.1, 0.27, 0.26]], [0.07, 0.055, 0.06], T.honey, { part: 'body', near: pot + 2e-3, width: 0.024 });
  flash3(v, [0, 0, 0.5], 1.4);
  const snap = v.track('jaws', 1, [{ t: 0, stretch: 1, scale: 1 }, { t: 0.08, stretch: 2.3, scale: 0.7 }, { t: 0.45, stretch: 2.1, scale: 0.7 }, { t: 1, stretch: 1, scale: 1 }]);
  return { idle: [pulse('lure', 1.8, 0.3), { part: 'flash', period: 1, keys: [{ t: 0, alpha: 0 }, { t: 1, alpha: 0 }] }], move: [], attack: [snap, flash('flash', 1)], death: groove(v, [{ part: 'jaws', at: [0, 0, 0] }], { hidden: ['flash'] }).death };
}

export const snaptrap = b.unit({
  name: 'Snaptrap',
  desc: 'Clockwork jaw trap. Digs in to arm itself: hidden, it snaps at anything within 5 tiles, ground or air, then rewinds for 29 seconds.',
  tier: 2, from: 'foundry', requires: ['armory'],
  supply: 2, hp: 90, armor: 0, speed: 3.9, sight: 7, size: 'small', attributes: ['light', 'mech'],
  modes: {
    surface: { name: 'Surface', switchTime: 0.7 },
    armed: {
      name: 'Armed', switchTime: 2.2, speed: 0, hidden: true,
      weapons: [{ name: 'Snap', damage: 125, cooldown: 29, range: 5, targets: 'both', splash: { radius: 1.5, falloff: 'linear' } }],
      art: model(armedArt),
    },
  },
  abilities: {
    'dig-in': { name: 'Dig In', desc: 'Burrows and arms: hidden and still, it snaps at enemies within 5 tiles.', target: 'self', effect: mode('armed') },
    'dig-out': { name: 'Dig Out', desc: 'Climbs back out to move.', target: 'self', effect: mode('surface') },
  },
  art: model(snaptrapArt),
  sound: { attack: S.snap, death: S.crash, ready: S.tick, ability: { 'dig-in': S.tick, 'dig-out': S.clank } },
});

// --- Siege Crawler -----------------------------------------------------------------

/** A gunner's head: ear muffs and a grim look. */
function gunner(v: View, at: V3, s: number): void {
  const h = bearHead(v, at, { kind: KIND.black, s, brow: 0.8, mouth: 'grit', ears: false });
  const up = h.way([-0.1, 0, 1]);
  v.hoop(h.at(-0.06, 0, 0.06), h.way([1, 0, 0.1]), 0.345 * s, v.ink, 0.1 * s, { part: 'head', near: h.near + (v.sees(up) > 0 ? 6e-3 : -6e-3) });
  v.hoop(h.at(-0.06, 0, 0.06), h.way([1, 0, 0.1]), 0.345 * s, C.brass, 0.055 * s, { part: 'head', near: h.near + 6.1e-3 });
  for (const y of [1, -1]) {
    const cup = h.at(-0.04, 0.31 * y, 0.08);
    v.mass([{ at: cup, r: [0.15 * s, 0.09 * s, 0.17 * s] }], T.team, { part: 'head', near: v.onto(h.near, h.way([0.1, y, 0]), 70) });
  }
}

function crawlerArt(v: View): Clips {
  const f = folk(v, { skin: T.iron, torso: T.steel, legs: T.iron, feet: T.steel, hands: T.iron, s: 1.12, hip: 0.46, hunch: 0.24, bulk: 1.5, belly: 1.02, arm: 1.16, grip: [[0.34, 0.68, -0.44], [0.4, -0.66, -0.4]] });
  // plate over plate, a furnace for a heart
  v.lathe(add(f.hips, [0, 0, -0.06]), [0.14, 0, 0.72], [[0, 0.44], [0.4, 0.55], [0.8, 0.56], [1, 0.34]], T.team, { part: 'body', near: f.body + 1e-3, flat: 1.16 });
  v.hoop(add(f.hips, [0.02, 0, 0.06]), UP, 0.5, v.ink, 0.16, { part: 'body', near: f.body + 2e-3, flat: 1.16 });
  v.hoop(add(f.hips, [0.02, 0, 0.06]), UP, 0.5, T.steel[0], 0.1, { part: 'body', near: f.body + 3e-3, flat: 1.16 });
  if (v.sees([1, 0, 0]) > 0) {
    const heart = add(f.chest, [0.5, 0, -0.2]);
    v.disc(heart, [1, 0, 0.05], 0.17, C.fire, { part: 'body', near: f.body + 4e-3, stroke: C.darkBrass, width: 0.07 });
    v.glow(heart, 0.3, '#ffb43a', { part: 'fire', near: f.body + 5e-3 });
  }
  f.hands.forEach((hand, i) => claws(v, add(hand, [0.08, 0, -0.06]), [0.72, 0, -0.5], 0.26, f.near[i]! + 1e-3, i ? 'arm-l' : 'arm-r'));
  f.shoulders.forEach((sh, i) => v.lathe(add(sh, [0, (i ? 1 : -1) * 0.06, -0.08]), [0, (i ? -1 : 1) * 0.16, 0.34], [[0, 0.33], [0.5, 0.31], [0.85, 0.2], [1, 0.06]], T.team, { part: i ? 'arm-l' : 'arm-r', near: f.near[i]! + 2e-3 }));
  // the boiler
  const boiler = add(f.chest, [-0.46, 0, -0.2]);
  v.cyl(boiler, add(boiler, [0, 0, 0.5]), 0.27, T.copper, { part: 'body', cap: C.darkCopper });
  v.cyl(add(boiler, [-0.04, -0.16, 0.44]), add(boiler, [-0.04, -0.16, 0.9]), 0.075, T.iron, { part: 'body', cap: C.nose });
  steam3(v, add(boiler, [-0.04, -0.16, 0.96]));
  gunner(v, add(f.head, [0.04, 0, 0.0]), 1.2);
  // the gun on its shoulder
  const G = (x: number): V3 => add(f.shoulders[0], [x, 0.24, 0.22]);
  const near = f.near[0] + 0.12;
  v.limb(add(f.shoulders[0], [0, 0.02, 0.06]), G(0), 0.09, T.iron, { part: 'arm-r', near: near - 1e-3 });
  v.cyl(G(-0.36), G(0.72), 0.16, T.iron, { part: 'arm-r', near, cap: C.nose });
  v.cyl(G(0.6), G(0.84), 0.205, T.brass, { part: 'arm-r', near: near + (v.sees([1, 0, 0]) > 0 ? 1e-3 : -1e-3), cap: C.nose });
  flash3(v, G(1.02), 1.5);
  return groove(v, [{ part: 'head', at: add(f.chest, [0, 0, 0.2]), loose: 1.2 }, { part: 'arm-r', at: f.shoulders[0], loose: 1.7 }, { part: 'arm-l', at: f.shoulders[1], loose: 1.7 }], { beat: 2.4, step: 0.6, hop: 0.05, sway: 1.8, eyes: 'head', hit: 1.04, force: -0.7, hidden: ['flash'], idle: steam(2, 1.6), move: [], attack: [flash('flash', 1.04)] });
}

/** Down on all fours: the bear is the carriage, the mortar rides on its back. */
function bracedArt(v: View): Clips {
  const f = beast(v, { fur: T.steel, legs: T.iron, paws: T.steel, s: 1.1, hip: 0.3, len: 0.42, girth: 0.42, chest: 1.04, leg: 0.16, neck: [0.42, 0, 0.1], neckR: 0.26 });
  v.lathe([-0.5, 0, 0.5], [0.94, 0, 0.03], [[0, 0.42], [0.5, 0.49], [1, 0.48]], T.team, { part: 'body', near: f.body + 1e-3 });
  for (const x of [-0.4, 0.34]) v.hoop([x, 0, 0.5], [1, 0, 0], 0.475, T.steel[0], 0.07, { part: 'body', near: f.body + 2e-3 });
  // struts, planted
  for (const y of [1, -1]) {
    const pad: V3 = [-0.1, 1.06 * y, 0.05];
    v.mass([{ at: pad, r: [0.22, 0.15, 0.07] }], T.iron, { part: 'legs-a' });
    v.tube([[-0.08, 0.42 * y, 0.6], [-0.08, 0.86 * y, 0.62], pad], [0.085, 0.075, 0.07], T.steel, { part: 'legs-a', near: v.near(pad) + 0.02 });
  }
  gunner(v, add(f.head, [0.06, 0, 0.0]), 1.24);
  const [seat, d]: [V3, V3] = [add(f.back, [-0.3, 0, -0.02]), [0.42, 0, 0.92]];
  const B = (k: number): V3 => add(seat, mul(d, k));
  const near = v.near(f.back) + 0.16;
  v.cyl(add(f.back, [-0.24, 0, -0.06]), add(f.back, [-0.24, 0, 0.12]), 0.36, T.brass, { part: 'gun', near: near - 1e-3, cap: C.darkBrass });
  v.cyl(B(0), B(0.98), 0.27, T.iron, { part: 'gun', near, cap: C.nose });
  v.hoop(B(0.36), d, 0.28, v.ink, 0.17, { part: 'gun', near: near + 1e-3 });
  v.hoop(B(0.36), d, 0.28, 'team', 0.12, { part: 'gun', near: near + 2e-3 });
  v.cyl(B(0.84), B(1.08), 0.33, T.brass, { part: 'gun', near: near + 3e-3, cap: C.nose });
  flash3(v, B(1.22), 2);
  return groove(v, [{ part: 'head', at: f.head, loose: 1.4 }, { part: 'gun', at: seat, loose: 1.6 }], { beat: 3, sway: 1, eyes: 'head', hit: 2.14, force: -0.7, hidden: ['flash'], attack: [flash('flash', 2.14)] });
}

export const crawler = b.unit({
  name: 'Siege Crawler',
  desc: 'A bear in a steam exosuit with a shoulder cannon, strong against armored. Braced, it is the strongest siege gun there is: it kneels, plants its struts and lobs boulders 13 tiles that splash on impact; it cannot hit anything closer than 2 tiles.',
  tier: 2, from: 'foundry', requires: ['armory'],
  supply: 3, hp: 250, armor: 2, speed: 3.15, sight: 11, size: 'large', attributes: ['armored', 'mech'],
  weapons: [{ name: 'Steam Cannon', damage: 15, cooldown: 1.04, range: 7, targets: 'ground', bonus: { armored: 10 }, projectile: { speed: 25, look: 'shell' } }],
  modes: {
    braced: {
      name: 'Braced', switchTime: 2.7, speed: 0,
      weapons: [{
        name: 'Boulder Mortar', damage: 56, cooldown: 2.14, range: 13, minRange: 2, targets: 'ground', bonus: { armored: 34, structure: 30 },
        splash: { radius: 1.5, falloff: 'linear' }, projectile: { speed: 14, look: 'shell' },
      }],
      art: model(bracedArt, 1.15),
    },
  },
  abilities: {
    brace: { name: 'Brace', desc: 'Plants its struts: 13 range splash mortar, but it cannot move.', target: 'self', effect: mode('braced') },
    unbrace: { name: 'Unbrace', desc: 'Folds back up to move.', target: 'self', effect: mode('base') },
  },
  art: model(crawlerArt, 1.15),
  sound: { attack: S.cannon, death: S.crash, ready: S.horn, ability: { brace: S.clank, unbrace: S.steam } },
});

// --- Harpooner ---------------------------------------------------------------------

const MOOSE: Tones = ['#8d6547', '#33211a'];
const SHANK: Tones = ['#d3bda3', '#7a6450'];
const ANTLER: Tones = ['#f3ddb0', '#a5835a'];

function harpoonerArt(v: View): Clips {
  const m = beast(v, { fur: MOOSE, paws: T.iron, s: 1.05, hip: 0.78, len: 0.44, girth: 0.34, chest: 1.2, leg: 0.085, neck: [0.34, 0, 0.3], neckR: 0.2 });
  // a blanket in its colours
  v.lathe([-0.5, 0, 0.92], [0.72, 0, 0.02], [[0, 0.36], [0.5, 0.37], [1, 0.39]], T.team, { part: 'body', near: m.body + 1e-3 });
  for (const x of [-0.46, 0.18]) v.hoop([x, 0, 0.93], [1, 0, 0], 0.385, C.honey, 0.055, { part: 'body', near: m.body + 2e-3 });
  // the moose: more nose than sense
  const H = add(m.head, [0.02, 0, 0.02]);
  const near = v.mass([{ at: H, r: [0.23, 0.2, 0.22] }, { at: add(H, [0.24, 0, -0.1]), r: [0.24, 0.15, 0.15], pitch: -28 }, { at: add(H, [0.44, 0, -0.2]), r: [0.16, 0.17, 0.15], fill: SHANK }], MOOSE, { part: 'head' });
  v.lathe(add(H, [0.12, 0, -0.18]), [0.02, 0, -0.34], [[0, 0.09], [0.5, 0.08], [1, 0.01]], MOOSE, { part: 'head', near: near - 1e-3 });
  for (const y of [1, -1]) {
    v.disc(add(H, [0.58, 0.07 * y, -0.17]), [1, 0.5 * y, 0.2], 0.035, C.nose, { part: 'head', near: near + 1e-3 });
    v.eye(near, add(H, [0.17, 0.13 * y, 0.1]), [0.8, 0.6 * y, 0.3], 0.09, { part: 'head' });
    v.blade(add(H, [-0.06, 0.16 * y, 0.12]), add(H, [-0.16, 0.44 * y, 0.14]), 0.07, [0.6, 0, 1], MOOSE, { part: 'head', near: v.near(add(H, [-0.06, 0.2 * y, 0.1])) });
    // antlers: a beam, and a palm swept back with points along its edge
    const root = add(H, [-0.02, 0.1 * y, 0.16]);
    const palm = add(H, [-0.14, 0.5 * y, 0.42]);
    const back = v.near(palm);
    v.tube([root, add(H, [-0.02, 0.3 * y, 0.2]), palm], [0.05, 0.055, 0.08], ANTLER, { part: 'head', near: back - 1e-3, width: 0.026 });
    const [out, rise]: [V3, V3] = [[-0.28, 0.86 * y, 0.42], [-0.62, -0.1 * y, 0.78]];
    v.face(Array.from({ length: 17 }, (_, i) => {
      const g = ((-62 + i * 14.5) * Math.PI) / 180;
      const r = (i % 2 ? 0.17 : 0) + 1 / Math.hypot(Math.cos(g) / 0.34, Math.sin(g) / 0.27);
      return add(palm, add(mul(out, Math.cos(g) * r), mul(rise, Math.sin(g) * r)));
    }), ANTLER, { part: 'head', both: true, near: back, width: 0.03 });
  }
  // the gun between its antlers
  const G = (x: number, z = 0): V3 => add(H, [x, 0, 0.36 + z]);
  const gun = near + 0.1;
  v.limb(G(0, -0.16), G(0), 0.06, T.iron, { part: 'gun', near: gun - 1e-3 });
  v.tube([G(-0.24), G(-0.5, -0.06), add(m.back, [0.02, 0.1, 0.34])], [0.025, 0.022, 0.025], ['#e8d3a4', '#9c7f4c'], { part: 'gun', near: gun - 2e-3, width: 0.02 });
  v.limb(G(0.3), G(0.74), 0.035, T.wood, { part: 'gun', near: gun });
  v.face([G(0.7, 0.13), G(1.0), G(0.7, -0.13), G(0.78)], T.steel, { part: 'gun', both: true, near: gun + 1e-3, width: 0.026 });
  v.cyl(G(-0.24), G(0.42), 0.1, T.brass, { part: 'gun', near: gun + 2e-3, cap: C.nose });
  // an old sailor, far from the sea
  const seat = add(m.back, [-0.2, 0, -0.04]);
  const coat = v.lathe(add(seat, [0, 0, -0.06]), [0.04, 0, 0.62], [[0, 0.4], [0.4, 0.34], [0.8, 0.27], [1, 0.16]], T.team, { part: 'rider', near: v.near(add(seat, [0, 0, 0.3])) + 0.1 });
  for (const y of [1, -1]) v.tube([add(seat, [0.06, 0.24 * y, 0.38]), add(seat, [0.24, 0.32 * y, 0.22]), add(seat, [0.44, 0.16 * y, 0.2])], [0.12, 0.1, 0.09], T.team, { part: 'rider', near: v.onto(coat, [0.4, y, 0], 20) });
  const h = bearHead(v, add(seat, [0.12, 0, 0.82]), { kind: KIND.polar, s: 1.0, part: 'rider', brow: 0.4, plain: true, ears: false });
  const [hat, up] = [h.near + 6e-3, h.way([-0.14, 0, 1])];
  v.disc(h.at(-0.08, 0, 0.17), h.way([-0.42, 0, 1]), 0.47, 'team-dark', { part: 'rider', both: true, near: v.sees(h.way([1, 0, 0.2])) > 0 ? hat - 1e-4 : hat, stroke: v.ink, width: 0.03 });
  v.lathe(h.at(-0.02, 0, 0.16), mul(up, 0.3), [[0, 0.33], [0.5, 0.3], [0.85, 0.18], [1, 0.05]], T.team, { part: 'rider', near: hat + 1e-4 });
  flash3(v, G(0.5), 0.9);
  return groove(v, [{ part: 'head', at: add(m.chest, [0.2, 0, 0.2]), loose: 1.4 }, { part: 'gun', at: add(m.chest, [0.2, 0, 0.2]), loose: 1.4 }, { part: 'rider', at: seat, loose: 2 }], { beat: 2.6, step: 0.46, hop: 0.07, sway: 1.8, hit: 0.8, force: 0.6, hidden: ['flash'], attack: [flash('flash', 0.8)] });
}

export const harpooner = b.unit({
  name: 'Harpooner',
  desc: 'A grizzly riding a bull moose with a harpoon gun between its antlers, hits ground and air. Harpoon Lock hooks an enemy and reels in 15 damage every second for 10 seconds while it stays close.',
  tier: 2, from: 'foundry', requires: ['armory'],
  supply: 3, hp: 160, armor: 1, speed: 4.1, sight: 11, size: 'large', attributes: ['armored', 'mech'],
  weapons: [{ name: 'Hook Shot', damage: 14, cooldown: 0.8, range: 5, targets: 'both', projectile: { speed: 30, look: 'spike' } }],
  abilities: {
    'lock-on': {
      name: 'Harpoon Lock', fx: FX.steel, desc: 'Hooks an enemy within 7 tiles: 15 damage every second for 10 seconds. Breaks if it gets 15 tiles away.',
      target: 'enemy', range: 7, cooldown: 15, effect: { kind: 'channel', duration: 10, every: 1, effect: damage(15), leash: 15 },
    },
  },
  art: model(harpoonerArt, 1.1),
  sound: { attack: S.harpoon, death: S.crash, ready: S.steam, ability: { 'lock-on': S.harpoon } },
});

// --- Iron Kodiak -------------------------------------------------------------------

const IRON_CLAWS = 1.1;

function ironKodiakArt(v: View): Clips {
  const f = beast(v, { fur: T.steel, legs: T.iron, paws: T.steel, s: 1.0, hip: 0.56, len: 0.42, girth: 0.42, chest: 1.18, rump: 1.02, leg: 0.19, neck: [0.46, 0, 0.0], neckR: 0.32 });
  f.paws.forEach((paw, i) => claws(v, add(paw, [0.18, 0, 0.04]), [0.95, 0, -0.16], 0.4, v.near([0.44, i ? -0.27 : 0.27, 0.28]) + 2e-3, i ? 'legs-b' : 'legs-a', T.brass));
  const band = (at: V3, n: V3, r: number, near: number): void => {
    v.hoop(at, n, r, v.ink, 0.1, { part: 'body', near });
    v.hoop(at, n, r, C.brass, 0.055, { part: 'body', near: near + 1e-4 });
  };
  // enamel over iron: a plate for the back, one for each shoulder
  v.lathe([-0.62, 0, 0.7], [0.62, 0, 0.05], [[0, 0.42], [0.5, 0.45], [1, 0.47]], T.team, { part: 'body', near: f.body + 1e-3 });
  band([-0.6, 0, 0.7], [1, 0, 0.08], 0.43, f.body + 2e-3);
  band([-0.02, 0, 0.75], [1, 0, 0.08], 0.475, f.body + 2e-3);
  for (const y of [1, -1]) {
    const [sh, axis]: [V3, V3] = [[0.4, 0.3 * y, 0.86], [-0.04, 0.26 * y, 0.3]];
    const over = (k: number): number => v.onto(f.body, [0.2, y, 0.5], 60 + k);
    v.lathe(sh, axis, [[0, 0.38], [0.5, 0.34], [0.85, 0.21], [1, 0.05]], T.team, { part: 'body', near: over(0) });
    band(add(sh, mul(axis, 0.06)), axis, 0.375, over(1));
    for (const x of [-0.18, 0, 0.18]) v.disc(add(sh, [x, 0.24 * y, 0.2 - x * x * 2]), [x * 2, y, 0.8], 0.042, C.brass, { part: 'body', near: over(4), stroke: v.ink, width: 0.018 });
    // chimneys
    const pipe: V3 = [-0.1, 0.24 * y, 1.06];
    v.cyl(pipe, add(pipe, [-0.12, 0.03 * y, 0.4]), 0.09, T.iron, { part: 'body', near: v.near(pipe) + 0.1, cap: C.fire });
  }
  steam3(v, [-0.24, 0.27, 1.54], 1);
  const h = bearHead(v, add(f.head, [0.06, 0, 0.0]), { kind: { fur: T.steel, muzzle: T.iron }, s: 1.36, iris: '#ffb02e', brow: 1, mouth: 'roar', lift: 12 });
  // a crest of enamel and a furnace behind the teeth
  if (v.sees(h.way([0.3, 0, 1])) > 0) v.face([h.at(0.29, 0.05, 0.13), h.at(0.29, -0.05, 0.13), h.at(0.16, -0.15, 0.27), h.at(-0.12, -0.13, 0.28), h.at(-0.12, 0.13, 0.28), h.at(0.16, 0.15, 0.27)], T.team, { part: 'head', both: true, near: h.on([0.4, 0, 1], 9), width: 0.034 });
  if (v.sees(h.way([1, 0, 0])) > 0) v.glow(h.at(0.36, 0, -0.26), 0.32, '#ff9a3a', { part: 'fire', near: h.on([1, 0, 0], 20) });
  // where the paw went through
  for (const k of [-0.16, 0, 0.16]) v.curve([add([1.1, 0, 0.9], facing(v, k + 0.26)), add([1.3, 0, 0.5], facing(v, k + 0.06)), add([1.14, 0, 0.06], facing(v, k - 0.26))], '#fff6da', 0.07, { part: 'slash', near: 9 });
  const slash = { part: 'slash', period: IRON_CLAWS, keys: [{ t: 0, alpha: 0, scale: 0.7 }, { t: 0.28, alpha: 0, scale: 0.7 }, { t: 0.36, alpha: 1, scale: 1 }, { t: 0.62, alpha: 0, scale: 1.2 }, { t: 1, alpha: 0, scale: 0.7 }] };
  const swipe = v.track('legs-a', IRON_CLAWS, [{ t: 0, move: [0, 0, 0] }, { t: 0.2, move: [-0.06, 0, 0.34] }, { t: 0.36, move: [0.34, 0, 0.04] }, { t: 0.6, move: [0.2, 0, 0] }, { t: 1, move: [0, 0, 0] }]);
  return groove(v, [{ part: 'head', at: f.head, loose: 1.3 }], { beat: 3, step: 0.8, hop: 0.05, sway: 1.4, eyes: 'head', hit: IRON_CLAWS, force: 1.3, hidden: ['slash'], idle: [pulse('fire', 1.4, 0.4), ...steam(1, 1.8)], move: [pulse('fire', 0.8, 0.4)], attack: [slash, swipe] });
}

export const ironKodiak = b.unit({
  name: 'Iron Kodiak',
  desc: 'A massive steel bear built to stand in front. Quake Stomp stuns everything close.',
  tier: 3, from: 'foundry', requires: ['observatory'], gas: 'high',
  supply: 6, hp: 780, armor: 5, speed: 2.8, sight: 11, size: 'massive', attributes: ['armored', 'mech', 'massive'],
  weapons: [{ name: 'Iron Claws', damage: 23, hits: 2, cooldown: IRON_CLAWS, range: 1, targets: 'ground' }],
  abilities: {
    quake: {
      name: 'Quake Stomp', fx: FX.stone, desc: 'Stomps the ground: 30 damage and a 1.5 second stun to enemies within 2.5 tiles.',
      target: 'self', cooldown: 30, effect: area(2.5, 'enemies', sequence(damage(30), status({ stun: true }, 1.5))),
    },
  },
  art: model(ironKodiakArt, 2),
  sound: { attack: S.punch, death: S.crash, ready: S.horn, ability: { quake: S.punch } },
});
`;export{e as default};
