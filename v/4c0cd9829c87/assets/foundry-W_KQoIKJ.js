const e=`// Foundry machines: a flame kart that stands up, a burrowing jaw trap, siege artillery, a harpoon
// buggy and the walking iron bear.
import { area, damage, mode, sequence, status } from '@slopwar/api';
import { b } from '../ids.ts';
import { add, bob3, flame3, flash, flash3, flicker, lunge3, mid, model, mul, pulse, recoil3, slump3, steam, steam3, sub, sway, wheel3, type V3, type View } from '@slopwar/api/kit';
import { C, FUR, FX, S, type Fur } from '../art.ts';
import { armClips, bear, bearClips, bearHead, biped, upper, type UpperFrame } from '../model.ts';

const red = '#ff5a3a';

// --- Firecart ----------------------------------------------------------------------

function kart(v: View): void {
  for (const x of [0.42, -0.42]) for (const y of [0.4, -0.4]) wheel3(v, [x, y, 0.19], 0.19, 0.07, { part: 'body' });
  v.box([0, 0, 0.32], [0.62, 0.34, 0.1], FUR.team, { part: 'body' });
  v.box([0.66, 0, 0.27], [0.05, 0.4, 0.06], FUR.iron, { part: 'body' });
  v.cyl([-0.56, -0.26, 0.56], [-0.56, 0.26, 0.56], 0.17, FUR.copper, { part: 'body', cap: C.copper });
  bear(v, { fur: FUR.brown, s: 0.6, hat: 'goggles', bust: true, at: [-0.3, 0, 0.1] });
  v.limb([0.3, 0, 0.42], [0.3, 0, 0.5], 0.04, FUR.iron, { part: 'body' });
  v.cyl([0.2, 0, 0.5], [0.84, 0, 0.52], 0.065, FUR.brass, { part: 'body', cap: C.iron });
  flame3(v, [0.88, 0, 0.52], 0.62);
}

/** Stood up on two piston legs, like a chicken, with the driver in an open pod. */
function walker(v: View): void {
  for (const y of [1, -1]) {
    const part = y > 0 ? 'legs-a' : 'legs-b';
    const [hip, knee, ankle, toe]: V3[] = [[-0.05, 0.3 * y, 0.9], [0.26, 0.36 * y, 0.6], [-0.16, 0.35 * y, 0.32], [0.06, 0.34 * y, 0.06]];
    const near = v.near(knee!);
    v.box(add(toe!, [0.04, 0, -0.02]), [0.2, 0.1, 0.035], FUR.iron, { part, near: near - 1e-4 });
    v.limb(ankle!, toe!, 0.04, FUR.steel, { part, near });
    v.limb(hip!, knee!, 0.075, FUR.iron, { part, near: near + 1e-4 });
    v.limb(knee!, ankle!, 0.05, FUR.steel, { part, near: near + 2e-4 });
    for (const j of [knee!, ankle!]) v.mass([{ at: j, r: 0.075 }], FUR.brass, { part, near: near + 3e-4 });
  }
  const pod = v.mass([{ at: [0, 0, 1], r: [0.52, 0.42, 0.3] }], FUR.team, { part: 'body' });
  for (const y of [1, -1]) {
    v.curve([[-0.5, 0.4 * y, 0.98], [0, 0.48 * y, 1.02], [0.5, 0.4 * y, 0.98]], C.brass, 0.035, { part: 'body', near: v.onto(pod, [0, y, 0]) });
    v.cyl([0.3, 0.22 * y, 0.84], [0.72, 0.24 * y, 0.8], 0.06, FUR.iron, { part: 'body', cap: C.ink });
    flame3(v, [0.76, 0.24 * y, 0.8], 0.6, -8);
  }
  v.cyl([-0.42, 0, 1.15], [-0.42, 0, 1.5], 0.06, FUR.iron, { part: 'body', cap: C.ink });
  steam3(v, [-0.42, 0, 1.54]);
  bear(v, { fur: FUR.brown, s: 0.58, hat: 'goggles', bust: true, at: [-0.03, 0, 0.62] });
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
      art: model((v) => {
        walker(v);
        return bearClips(v, { period: 0.6, hidden: ['flame'], idle: steam(2, 1.6), move: steam(2, 1), attack: [flicker('flame', 0.15), sway('flame', 1.43, 12), ...steam(2, 0.8)] });
      }, 1.2),
    },
  },
  abilities: {
    'stand-up': { name: 'Stand Up', desc: 'Becomes a slow, armored walker that sweeps flames in a wide arc.', target: 'self', effect: mode('walker') },
    'roll-out': { name: 'Roll Out', desc: 'Back to a fast kart with a long flame jet.', target: 'self', effect: mode('base') },
  },
  art: model((v) => {
    kart(v);
    return bearClips(v, { period: 0.3, hidden: ['flame'], attack: [flicker('flame', 0.15), recoil3(v, 'body', 1.79, 0.03)] });
  }, 1.2),
  sound: { attack: S.flame, death: S.crash, ready: S.steam, ability: { 'stand-up': S.clank, 'roll-out': S.steam } },
});

// --- Snaptrap ----------------------------------------------------------------------

/** A toothed steel plate from its hinge to its lip, \`half\` wide each way, teeth bent by \`tooth\`. */
function jaw(v: View, hinge: V3, lip: V3, half: V3, tooth: V3, part = 'jaws'): number {
  const pts: V3[] = [sub(hinge, half), add(hinge, half)];
  for (let i = 0; i <= 8; i++) pts.push(add(add(lip, mul(half, 1 - i / 4)), i % 2 ? tooth : [0, 0, 0]));
  return v.face(pts, FUR.steel, { part, both: true });
}

function trap(v: View): void {
  for (const [x, y, part] of [[0.28, 1, 'legs-a'], [0.28, -1, 'legs-b'], [-0.28, -1, 'legs-a'], [-0.28, 1, 'legs-b']] as const) {
    const knee: V3 = [x * 1.3, 0.58 * y, 0.3];
    const near = v.near(knee);
    v.limb([x, 0.3 * y, 0.28], knee, 0.04, FUR.iron, { part, near });
    v.limb(knee, [x * 1.45, 0.68 * y, 0.02], 0.035, FUR.steel, { part, near: near + 1e-4 });
  }
  const body = v.mass([{ at: [0, 0, 0.3], r: [0.5, 0.42, 0.26] }], FUR.iron, { part: 'body' });
  for (const y of [1, -1]) v.cyl([-0.06, 0.38 * y, 0.3], [-0.06, 0.45 * y, 0.3], 0.13, FUR.brass, { part: 'body', cap: C.darkBrass });
  v.curve([[-0.12, 0.43, 0.28], [-0.12, 0, 0.84], [-0.12, -0.43, 0.28]], 'team', 0.08, { part: 'body', near: v.onto(body, [0, 0, 1]) });
  v.limb([-0.34, 0, 0.5], [-0.46, 0, 0.7], 0.03, FUR.brass, { part: 'key' });
  for (const y of [1, -1]) v.disc([-0.48, 0.1 * y, 0.76], [1, 0, 0], 0.09, C.brass, { part: 'key', both: true, stroke: C.ink, width: 0.012 });
  jaw(v, [0.47, 0, 0.36], [0.52, 0, 0.29], [0, 0.3, 0], [0, 0, -0.08]);
  jaw(v, [0.47, 0, 0.14], [0.52, 0, 0.2], [0, 0.3, 0], [0, 0, 0.08]);
  const n: V3 = [0.6, 0, 0.8];
  v.glow([0.3, 0, 0.53], 0.14, red, { part: 'eye', near: v.onto(body, n, 2) });
  v.disc([0.3, 0, 0.53], n, 0.05, red, { part: 'eye', near: v.onto(body, n, 3), stroke: C.ink, width: 0.012 });
}

/** Dug in: a mound of dirt with the jaws spread open on top. */
function armedTrap(v: View): void {
  const mound = v.mass([{ at: [0, 0, 0.02], r: [0.8, 0.72, 0.16] }], [C.dirt, '#4e321b'], { part: 'body', near: -1 });
  for (const [x, y] of [[-0.5, 0.42], [0.46, -0.4], [-0.2, -0.6], [0.6, 0.36]] as const) v.mass([{ at: [x, y, 0.1], r: 0.06 }], [C.dirt, '#4e321b'], { part: 'body', near: mound + 1e-4 });
  v.disc([0, 0, 0.16], [0, 0, 1], 0.5, 'team', { part: 'body', near: mound + 2e-4, stroke: C.ink, width: 0.015 });
  for (const y of [1, -1]) jaw(v, [0, 0.36 * y, 0.17], [0, 0.42 * y, 0.21], [0.36, 0, 0], [0, 0, 0.12]);
  v.glow([0, 0, 0.2], 0.22, red, { part: 'eye', near: 9 });
  v.disc([0, 0, 0.19], [0, 0, 1], 0.07, red, { part: 'eye', near: 9, stroke: C.ink, width: 0.012 });
  flash3(v, [0, 0, 0.5], 1.3);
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
      art: model((v) => {
        armedTrap(v);
        const snap = v.track('jaws', 1, [{ t: 0, scale: 1 }, { t: 0.1, scale: 0.55 }, { t: 0.5, scale: 0.55 }, { t: 1, scale: 1 }]);
        return bearClips(v, { hidden: ['flash'], idle: [pulse('eye', 2, 0.3)], attack: [snap, flash('flash', 1)] });
      }),
    },
  },
  abilities: {
    'dig-in': { name: 'Dig In', desc: 'Burrows and arms: hidden and still, it snaps at enemies within 5 tiles.', target: 'self', effect: mode('armed') },
    'dig-out': { name: 'Dig Out', desc: 'Climbs back out to move.', target: 'self', effect: mode('surface') },
  },
  art: model((v) => {
    trap(v);
    return bearClips(v, { period: 0.3, idle: [sway('key', 1.2, 15), pulse('eye', 1.4, 0.5)], move: [sway('key', 0.4, 25)] });
  }),
  sound: { attack: S.snap, death: S.crash, ready: S.tick, ability: { 'dig-in': S.tick, 'dig-out': S.clank } },
});

// --- Siege Crawler -----------------------------------------------------------------

const EXO = 1.1;

/** A black bear in a steam exosuit: iron limbs, a team chest plate and a boiler on its back. Kneeling, the right knee goes down and struts plant wide. */
function exosuit(v: View, kneel: boolean): UpperFrame {
  const k = EXO;
  const suit = { fur: FUR.black, s: k, bulk: 1.3, skin: FUR.iron, legs: FUR.steel, pants: FUR.team, hat: 'goggles', paws: FUR.steel } as const;
  let f: UpperFrame;
  if (!kneel) f = biped(v, suit);
  else {
    const P = (x: number, y: number, z: number): V3 => [x * k, y * k, z * k];
    for (const [y, part, knee, foot] of [[1, 'legs-a', P(0.34, 0.26, 0.12), P(-0.24, 0.26, 0.08)], [-1, 'legs-b', P(0.4, -0.27, 0.5), P(0.36, -0.27, 0.08)]] as const) {
      const hip = P(-0.06, 0.24 * y, 0.62);
      const near = v.near(mid(hip, foot));
      v.limb(hip, knee, 0.21 * k, FUR.steel, { part, near });
      v.limb(knee, foot, 0.17 * k, FUR.steel, { part, near: near + 1e-4 });
      v.mass([{ at: add(foot, P(0.09, 0, -0.03)), r: P(0.19, 0.13, 0.08) }], FUR.iron, { part, near: near + 2e-4 });
    }
    for (const y of [1, -1]) {
      const pad = P(-0.2, 0.95 * y, 0.03);
      v.limb(P(-0.2, 0.36 * y, 0.5), pad, 0.05 * k, FUR.steel, { part: 'body' });
      v.box(pad, P(0.14, 0.1, 0.03), FUR.iron, { part: 'body' });
    }
    v.mass([{ at: P(-0.04, 0, 0.66), r: P(0.29, 0.45, 0.24) }], FUR.team, { part: 'body' });
    f = upper(v, P(-0.02, 0, 0.7), { ...suit, hunch: 0.3 });
  }
  v.box(add(f.chest, [0.24 * k, 0, -0.04 * k]), [0.05 * k, 0.3 * k, 0.2 * k], FUR.team, { part: 'body', near: v.onto(f.body, [1, 0, 0], 2) });
  v.curve([add(f.head, [-0.18 * k, 0.3 * k, -0.2 * k]), add(f.head, [-0.06 * k, 0, 0.34 * k]), add(f.head, [-0.18 * k, -0.3 * k, -0.2 * k])], C.brass, 0.05 * k, { part: 'head' });
  const boiler = add(f.chest, [-0.42 * k, 0, -0.1 * k]);
  v.cyl(add(boiler, [0, 0, -0.32 * k]), add(boiler, [0, 0, 0.26 * k]), 0.22 * k, FUR.copper, { part: 'body', cap: C.darkCopper });
  v.cyl(add(boiler, [-0.06 * k, 0.12 * k, 0.26 * k]), add(boiler, [-0.06 * k, 0.12 * k, 0.6 * k]), 0.06 * k, FUR.iron, { part: 'body', cap: C.ink });
  steam3(v, add(boiler, [-0.06 * k, 0.12 * k, 0.64 * k]));
  return f;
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
      art: model((v) => {
        const f = exosuit(v, true);
        const base = add(f.chest, [-0.3 * EXO, -0.12 * EXO, 0.3 * EXO]);
        const mouth = add(base, [0.34 * EXO, 0, 0.72 * EXO]);
        v.cyl(base, mouth, 0.17 * EXO, FUR.iron, { part: 'gun', cap: C.ink });
        v.cyl(add(mouth, [-0.03, 0, -0.06]), add(mouth, [0.02, 0, 0.04]), 0.2 * EXO, FUR.brass, { part: 'gun', cap: C.ink });
        flash3(v, add(mouth, [0.06, 0, 0.14]), 1.3);
        return armClips(v, { hidden: ['flash'], idle: steam(2, 1.6), attack: [recoil3(v, 'gun', 2.14, 0.12), flash('flash', 2.14), ...steam(2, 0.8)], death: [slump3(v, 'gun')] });
      }, 1.15),
    },
  },
  abilities: {
    brace: { name: 'Brace', desc: 'Plants its struts: 13 range splash mortar, but it cannot move.', target: 'self', effect: mode('braced') },
    unbrace: { name: 'Unbrace', desc: 'Folds back up to move.', target: 'self', effect: mode('base') },
  },
  art: model((v) => {
    const f = exosuit(v, false);
    const sh = add(f.shoulders[0], [-0.04, 0.06, 0.16 * EXO]);
    const mouth = add(sh, [0.86 * EXO, 0.02, 0.02]);
    v.box(add(sh, [-0.02, 0, -0.04]), [0.14 * EXO, 0.1 * EXO, 0.08 * EXO], FUR.iron, { part: 'gun' });
    v.cyl(add(sh, [-0.12, 0, 0]), mouth, 0.08 * EXO, FUR.iron, { part: 'gun', cap: C.ink });
    v.cyl(add(mouth, [-0.08, 0, 0]), add(mouth, [0.02, 0, 0]), 0.11 * EXO, FUR.brass, { part: 'gun', cap: C.ink });
    flash3(v, add(mouth, [0.12, 0, 0]));
    return bearClips(v, {
      period: 0.6,
      hidden: ['flash'],
      idle: steam(2, 1.6),
      move: [bob3(v, 'gun', 0.3, 0.03), ...steam(1, 1)],
      attack: [recoil3(v, 'gun', 1.04, 0.12), flash('flash', 1.04), ...steam(2, 0.8)],
      death: [slump3(v, 'gun'), slump3(v, 'arm-r'), slump3(v, 'arm-l')],
    });
  }, 1.15),
  sound: { attack: S.cannon, death: S.crash, ready: S.horn, ability: { brace: S.clank, unbrace: S.steam } },
});

// --- Harpooner ---------------------------------------------------------------------

const MOOSE: Fur = ['#7a563a', '#2e1d12'];
const SHANK: Fur = ['#a8927c', '#4e3e30'];
const ANTLER: Fur = ['#efe3c6', '#9c8a68'];

/** A bull moose with a grizzly rider; the harpoon gun is bolted between its antlers. */
function moose(v: View): void {
  for (const [x, y, part] of [[0.46, 1, 'legs-a'], [0.46, -1, 'legs-b'], [-0.56, -1, 'legs-a'], [-0.56, 1, 'legs-b']] as const) {
    const [top, knee, foot]: V3[] = [[x, 0.2 * y, 1.02], [x + (x > 0 ? 0.04 : -0.06), 0.21 * y, 0.52], [x, 0.21 * y, 0.08]];
    const near = v.near(mid(top!, foot!));
    v.limb(top!, knee!, 0.1, MOOSE, { part, near });
    v.limb(knee!, foot!, 0.065, SHANK, { part, near: near + 1e-4 });
    v.mass([{ at: add(foot!, [0.04, 0, -0.02]), r: [0.09, 0.07, 0.06] }], [C.iron, C.ink], { part, near: near + 2e-4 });
  }
  const body = v.mass([{ at: [-0.5, 0, 1.18], r: [0.38, 0.32, 0.32] }, { at: [-0.02, 0, 1.18], r: [0.52, 0.36, 0.36] }, { at: [0.42, 0, 1.32], r: [0.36, 0.34, 0.44] }], MOOSE, { part: 'body' });
  v.mass([{ at: [-0.1, 0, 1.5], r: [0.36, 0.42, 0.1] }], FUR.team, { part: 'body', near: v.onto(body, [0, 0, 1]) });
  v.cyl([-0.6, -0.2, 1.5], [-0.6, 0.2, 1.5], 0.14, FUR.brass, { part: 'body', cap: C.darkBrass });
  v.limb([0.62, 0, 1.42], [0.86, 0, 1.5], 0.17, MOOSE, { part: 'head' });
  const skull = v.mass([{ at: [0.94, 0, 1.52], r: [0.2, 0.15, 0.17] }, { at: [1.16, 0, 1.4], r: [0.22, 0.12, 0.13], pitch: -20 }, { at: [1.3, 0, 1.36], r: [0.08, 0.11, 0.1], fill: SHANK }], MOOSE, { part: 'head' });
  v.mass([{ at: [0.98, 0, 1.2], r: [0.05, 0.04, 0.12] }], MOOSE, { part: 'head', near: skull - 1e-4 });
  for (const y of [1, -1]) {
    const n: V3 = [0.6, y, 0.3];
    v.disc([1.02, 0.12 * y, 1.56], n, 0.035, C.nose, { part: 'head', near: v.onto(skull, n, 2) });
    v.mass([{ at: [0.86, 0.17 * y, 1.66], r: [0.09, 0.05, 0.05] }], MOOSE, { part: 'head' });
    const base: V3 = [0.86, 0.12 * y, 1.68];
    v.face([base, [0.98, 0.42 * y, 1.82], [0.9, 0.66 * y, 1.96], [0.74, 0.7 * y, 1.9], [0.62, 0.5 * y, 1.9], [0.7, 0.3 * y, 1.76]], ANTLER, { part: 'head', both: true });
  }
  v.box([0.88, 0, 1.76], [0.12, 0.1, 0.05], FUR.iron, { part: 'gun' });
  v.cyl([0.7, 0, 1.84], [1.42, 0, 1.86], 0.07, FUR.steel, { part: 'gun', cap: C.ink });
  v.curve([[0.7, 0, 1.84], [0.1, 0, 1.62], [-0.6, 0, 1.64]], C.darkSteel, 0.025, { part: 'gun' });
  v.limb([1.36, 0, 1.86], [1.7, 0, 1.86], 0.025, FUR.wood, { part: 'harpoon' });
  v.face([[1.68, 0.09, 1.86], [1.9, 0, 1.86], [1.68, -0.09, 1.86], [1.72, 0, 1.86]], FUR.steel, { part: 'harpoon', both: true });
  bear(v, { fur: FUR.grizzly, s: 0.55, hat: 'bandana', bust: true, at: [-0.22, 0, 1.3] });
  flash3(v, [1.5, 0, 1.86]);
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
  art: model((v) => {
    moose(v);
    return bearClips(v, {
      period: 0.46,
      hidden: ['flash'],
      move: [bob3(v, 'gun', 0.23, 0.03), bob3(v, 'harpoon', 0.23, 0.03)],
      attack: [recoil3(v, 'gun', 0.8, 0.08), lunge3(v, 'harpoon', 0.8, 0.4), flash('flash', 0.8)],
      death: [slump3(v, 'gun'), slump3(v, 'harpoon')],
    });
  }, 1.1),
  sound: { attack: S.harpoon, death: S.crash, ready: S.steam, ability: { 'lock-on': S.harpoon } },
});

// --- Iron Kodiak -------------------------------------------------------------------

/** A massive steel bear on all fours. Front legs are \`paw-r\` and \`paw-l\` so they can strike; \`impact\` is the claw trail and dust of a hit. */
function steelBear(v: View): void {
  for (const [y, part] of [[-1, 'legs-a'], [1, 'legs-b']] as const) {
    const [top, knee, foot]: V3[] = [[-0.5, 0.27 * y, 0.62], [-0.6, 0.29 * y, 0.32], [-0.48, 0.29 * y, 0.09]];
    const near = v.near(mid(top!, foot!));
    v.limb(top!, knee!, 0.18, FUR.steel, { part, near });
    v.limb(knee!, foot!, 0.15, FUR.steel, { part, near: near + 1e-4 });
    v.mass([{ at: add(foot!, [0.08, 0, -0.02]), r: [0.19, 0.16, 0.08] }], FUR.iron, { part, near: near + 2e-4 });
  }
  for (const [y, part] of [[1, 'paw-r'], [-1, 'paw-l']] as const) {
    const [top, foot]: V3[] = [[0.32, 0.3 * y, 0.72], [0.44, 0.31 * y, 0.09]];
    const near = v.near(mid(top!, foot!));
    v.mass([{ at: top!, r: [0.26, 0.2, 0.28] }], FUR.steel, { part, near: near - 2e-4 });
    v.limb(top!, foot!, 0.19, FUR.steel, { part, near });
    v.mass([{ at: add(foot!, [0.09, 0, -0.02]), r: [0.21, 0.17, 0.09] }], FUR.iron, { part, near: near + 1e-4 });
    for (const d of [-0.08, 0, 0.08]) v.line(add(foot!, [0.22, d, -0.02]), add(foot!, [0.4, d * 1.4, -0.06]), C.steel, 0.04, { part, near: near + 2e-4 });
  }
  const body = v.mass([{ at: [-0.42, 0, 0.66], r: [0.5, 0.45, 0.42] }, { at: [0.12, 0, 0.72], r: [0.55, 0.5, 0.47] }, { at: [0.22, 0, 1], r: [0.38, 0.44, 0.28] }], FUR.steel, { part: 'body' });
  v.mass([{ at: [-0.92, 0, 0.8], r: 0.09 }], FUR.iron, { part: 'body', near: body - 0.5 });
  v.curve([[-0.86, 0, 1], [-0.4, 0, 1.11], [0.24, 0, 1.28]], 'team', 0.08, { part: 'body', near: v.onto(body, [0, 0, 1]) });
  for (const x of [-0.24, 0.3]) for (const y of [1, -1]) v.curve([[x, 0.44 * y, 0.42], [x - 0.04, 0.5 * y, 0.72], [x, 0.38 * y, 1.02]], C.darkSteel, 0.02, { part: 'body', near: v.onto(body, [0, y, 0]) });
  v.curve([[0.5, 0.42, 0.66], [0.64, 0, 0.98], [0.5, -0.42, 0.66]], 'team', 0.1, { part: 'body' });
  const hs = 1.42;
  const H: V3 = [0.8, 0, 0.8];
  const f = bearHead(v, H, hs, FUR.steel, { muzzle: FUR.iron, ears: C.darkSteel });
  v.mass([{ at: add(H, [0.26 * hs, 0, -0.19 * hs]), r: [0.15 * hs, 0.11 * hs, 0.05 * hs] }], FUR.iron, { part: 'jaw', near: f.skull - 1e-3 });
  for (const y of [1, -1]) v.glow(add(H, [0.17 * hs, 0.14 * y * hs, 0.08 * hs]), 0.08, '#ffb43a', { part: 'eyes', near: v.onto(f.skull, [0.75, 0.5 * y, 0.32], 6) });
  v.disc([1.24, 0, 0.02], [0, 0, 1], 0.3, '#e6d6b499', { part: 'impact', near: v.near([1.24, 0, 0]) + 0.3 });
  for (const dx of [-0.11, 0, 0.11]) v.curve([[1.12 + dx, 0.32, 0.64], [1.5 + dx, 0.32, 0.38], [1.24 + dx, 0.32, 0.02]], '#fffbe8', 0.05, { part: 'impact', near: v.near([1.3, 0.3, 0.3]) + 0.3 });
}

const IRON_CLAWS = 1.1;
const kodiakClips = (v: View) => {
  const p = 0.8;
  const step = (part: string, from: number) => v.track(part, p, [{ t: 0, move: [from, 0, 0] }, { t: 0.25, move: [0, 0, from > 0 ? 0.07 : 0] }, { t: 0.5, move: [-from, 0, 0] }, { t: 0.75, move: [0, 0, from < 0 ? 0.07 : 0] }, { t: 1, move: [from, 0, 0] }]);
  const T = IRON_CLAWS;
  // the head, its jaw and its eyes are separate parts: they share one path so the face stays together
  const face: [number, V3][] = [[0, [0, 0, 0]], [0.3, [0.02, 0, 0.36]], [0.47, [0.36, 0, -0.1]], [0.64, [0.26, 0, -0.06]], [1, [0, 0, 0]]];
  const along = (part: string, extra: (t: number) => V3) => v.track(part, T, face.map(([t, m]) => ({ t, move: add(m, extra(t)) })));
  return bearClips(v, {
    period: p,
    hidden: ['impact'],
    idle: [pulse('eyes', 2.4, 0.6)],
    move: [step('paw-r', 0.14), step('paw-l', -0.14)],
    attack: [
      v.track('body', T, [{ t: 0, move: [0, 0, 0], pitch: 0 }, { t: 0.3, move: [-0.08, 0, 0.16], pitch: 14 }, { t: 0.46, move: [0.2, 0, -0.05], pitch: -6 }, { t: 0.64, move: [0.14, 0, -0.03], pitch: -3 }, { t: 1, move: [0, 0, 0], pitch: 0 }]),
      along('head', () => [0, 0, 0]),
      along('jaw', (t) => [0, 0, t === 0.3 ? -0.13 : 0]),
      along('eyes', () => [0, 0, 0]),
      v.track('paw-r', T, [{ t: 0, move: [0, 0, 0], pitch: 0 }, { t: 0.3, move: [-0.2, 0, 0.5], pitch: -40 }, { t: 0.45, move: [0.46, 0, 0.02], pitch: 25 }, { t: 0.64, move: [0.34, 0, 0], pitch: 10 }, { t: 1, move: [0, 0, 0], pitch: 0 }]),
      v.track('paw-l', T, [{ t: 0, move: [0, 0, 0] }, { t: 0.34, move: [-0.04, 0, 0.16] }, { t: 0.56, move: [0.26, 0, 0] }, { t: 1, move: [0, 0, 0] }]),
      { part: 'impact', period: T, keys: [{ t: 0, alpha: 0, scale: 0.7 }, { t: 0.43, alpha: 0, scale: 0.7 }, { t: 0.47, alpha: 1, scale: 1 }, { t: 0.78, alpha: 0, scale: 1.3 }, { t: 1, alpha: 0, scale: 0.7 }] },
    ],
    death: [slump3(v, 'paw-r'), slump3(v, 'paw-l'), slump3(v, 'jaw', 0.7, 0.32), slump3(v, 'eyes', 0.7, 0.32)],
  });
};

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
  art: model((v) => {
    steelBear(v);
    return kodiakClips(v);
  }, 2),
  sound: { attack: S.punch, death: S.crash, ready: S.horn, ability: { quake: S.punch } },
});
`;export{e as default};
