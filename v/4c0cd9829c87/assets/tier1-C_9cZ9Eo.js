const a=`// Monster tier 1: the lodger, the doorstop and the plumbing.
import { status, type Clips } from '@slopwar/api';
import { add, beast, groove, throb, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { barnacles, container, coral, jaws, model } from '../model.ts';

// --- Stowaway ----------------------------------------------------------------------

function stowawayArt(v: View): Clips {
  // legs first, folded like deck chairs
  for (const y of [1, -1]) for (const [i, x] of [0.3, 0.06, -0.18].entries()) {
    const part = (i % 2 === 0) === (y > 0) ? 'legs-a' : 'legs-b';
    v.tube([[x, 0.2 * y, 0.32], [x + 0.03, 0.46 * y, 0.42], [x + 0.06, 0.56 * y, 0.05]], [0.075, 0.06, 0.02], T.rust, { part });
  }
  const body = v.mass([{ at: [0.24, 0, 0.36], r: [0.28, 0.27, 0.19] }], T.rust, { part: 'body' });
  const box: V3 = [-0.24, 0, 0.66];
  container(v, box, [0.42, 0.29, 0.29], T.team, { near: v.near(box) + 0.02 });
  barnacles(v, body, [0, 0, 1], [[[-0.46, 0.14, 0.96], 0.05], [[-0.34, 0.2, 0.96], 0.035]]);
  // eyes on stalks, always looking for the owner
  for (const y of [1, -1]) {
    const e: V3 = [0.42, 0.13 * y, 0.74];
    v.tube([[0.34, 0.09 * y, 0.46], [0.4, 0.12 * y, 0.6], e], [0.05, 0.04, 0.045], T.rust, { part: 'head' });
    const k = v.mass([{ at: e, r: 0.095 }], [C.lamp, '#d9b35a'], { part: 'head', near: v.near(e) + 0.02 });
    v.disc(add(e, [0.085, 0.01 * y, 0.01]), [1, 0.15 * y, 0.1], 0.045, C.ink, { part: 'head', near: v.onto(k, [1, 0.15 * y, 0.1], 2) });
  }
  // one claw for work, one for conversation
  for (const [y, s, part] of [[1, 1.25, 'arm-r'], [-1, 0.85, 'arm-l']] as const) {
    const h: V3 = [0.68, 0.34 * y, 0.36];
    const near = v.near(h);
    v.tube([[0.34, 0.2 * y, 0.38], [0.5, 0.4 * y, 0.46], h], [0.08, 0.07, 0.07], T.rust, { part, near: near - 0.01 });
    v.blade(add(h, [-0.06, 0.02 * y, -0.05 * s]), add(h, [0.32 * s, 0, -0.08 * s]), 0.09 * s, [0, y, 0.6], T.rust, { part, near, at: 0.4 });
    v.mass([{ at: h, r: [0.14 * s, 0.11 * s, 0.13 * s] }], T.rust, { part, near: near + 1e-3 });
    v.blade(add(h, [0.02, 0, 0.05 * s]), add(h, [0.36 * s, -0.02 * y, 0.12 * s]), 0.12 * s, [0, y, 0.6], T.rust, { part, near: near + 2e-3, at: 0.35 });
  }
  return groove(v, [{ part: 'head', at: [0.36, 0, 0.46], loose: 3 }, { part: 'arm-r', at: [0.34, 0.2, 0.38], loose: 2.4 }, { part: 'arm-l', at: [0.34, -0.2, 0.38], loose: 2.4 }], { step: 0.28, hop: 0.03, sway: 2.6, hit: 0.9 });
}

export const stowaway = b.unit({
  name: 'Stowaway',
  desc: 'Came in with the freight and kept the box. Digs, builds, mends, and throws things from a Parking Garage.',
  tier: 1, from: 'beached-hull', worker: true,
  supply: 1, hp: 42, armor: 0, speed: 3.9, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Brick', fx: FX.brick, damage: 5, cooldown: 1.6, range: 2.5, targets: 'both', projectile: { speed: 12, look: 'stone' } }],
  art: model(stowawayArt),
  sound: { attack: S.bark, death: S.squelch, ready: S.chirp },
});

// --- Speed Bump --------------------------------------------------------------------

function speedBumpArt(v: View): Clips {
  const f = beast(v, { fur: T.hide, paws: T.belly, s: 1.12, hip: 0.4, len: 0.4, girth: 0.34, chest: 1.12, rump: 1.02, leg: 0.12, neck: [0.34, 0, 0.12], neckR: 0.25, belly: T.belly });
  // it slept in the road, and the road stayed
  for (const [i, x] of [0.3, 0.04, -0.22, -0.48].entries()) {
    const n: V3 = [-0.2, 0, 1];
    const near = v.lathe([x + 0.13, 0, 0.62 + (i === 0 || i === 3 ? 0 : 0.05)], [-0.28, 0, 0.02], [[0, 0.36], [0.5, 0.42], [1, 0.36]], i % 2 ? [C.road, '#b8851a'] : T.asphalt, { part: 'body', near: f.body + 0.05 + v.near([x, 0, 0.6]) * 0.1, sharp: true });
    if (i === 1) barnacles(v, near, n, [[[x, 0.16, 1.08], 0.045], [[x - 0.05, 0.08, 1.1], 0.03]]);
  }
  // tail with someone's traffic cone on it
  v.tube([[-0.68, 0, 0.5], [-0.94, 0, 0.42], [-1.14, 0, 0.6]], [0.17, 0.11, 0.09], T.hide, { part: 'tail' });
  v.lathe([-1.1, 0, 0.56], [-0.16, 0, 0.36], [[0, 0.17], [1, 0.03]], ['#ff9550', '#c9441f'], { part: 'tail' });
  v.hoop([-1.16, 0, 0.7], [-0.4, 0, 0.9], 0.12, C.foam, 0.07, { part: 'tail', near: v.near([-1.16, 0, 0.7]) + 0.02 });
  // the skull is the weapon
  const H = add(f.head, [0.1, 0, -0.04]);
  const h = jaws(v, H, { hide: T.hide, s: 1.12, len: 0.14, w: 0.2, h: 0.14, teeth: 2, brow: 0.07 });
  const dome = v.mass([{ at: h.at(0.02, 0, 0.17), r: [0.25, 0.27, 0.17], pitch: -14 }], T.concrete, { part: 'head', near: h.near + 8e-4 });
  for (const y of [1, -1]) v.lathe(h.at(-0.06, 0.24 * y, 0.14), [-0.08, 0.2 * y, 0.08], [[0, 0.08], [1, 0.006]], T.bone, { part: 'head', near: v.onto(dome, [0, y, 0], 3) });
  if (v.sees([1, 0, 0.6]) > 0) v.curve([h.at(0.16, 0.12, 0.27), h.at(0.22, 0.02, 0.24), h.at(0.17, -0.05, 0.3)], T.concrete[1], 0.03, { part: 'head', near: dome + 4e-4 });
  v.hoop(add(f.chest, [0.16, 0, 0.06]), [1, 0, 0.25], 0.37, v.ink, 0.17, { part: 'body', near: f.body + 0.12 });
  v.hoop(add(f.chest, [0.16, 0, 0.06]), [1, 0, 0.25], 0.37, 'team', 0.12, { part: 'body', near: f.body + 0.121 });
  return groove(v, [{ part: 'head', at: f.chest, loose: 1.6 }, { part: 'tail', at: f.rump, loose: 3.4 }], { step: 0.42, hop: 0.05, sway: 2.8, hit: 1.3, force: 1.5 });
}

export const speedBump = b.unit({
  name: 'Speed Bump',
  desc: 'Nobody has run it over twice. Lowers its head and walks through whatever is in front.',
  tier: 1, from: 'dry-dock', gas: 'none',
  supply: 2, hp: 210, armor: 1, speed: 3, sight: 9, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Forehead', fx: FX.rubble, damage: 18, cooldown: 1.3, range: 0.9, targets: 'ground', bonus: { structure: 6 } }],
  abilities: {
    barge: {
      name: 'Right of Way', fx: FX.rubble, desc: 'Head down: 45 % faster and +2 armor for 4 seconds.',
      target: 'self', cooldown: 16, autocast: true,
      effect: status({ speed: 0.45, armor: 2 }, 4),
    },
  },
  art: model(speedBumpArt),
  sound: { attack: S.thud, death: S.groan, ready: S.bark, ability: { barge: S.engine } },
});

// --- Hydrant -----------------------------------------------------------------------

function hydrantArt(v: View): Clips {
  // back legs folded, front legs planted
  for (const y of [1, -1]) {
    v.mass([{ at: [-0.22, 0.36 * y, 0.3], r: [0.27, 0.15, 0.22], pitch: 20 }], T.moss, { part: 'body' });
    v.mass([{ at: [-0.02, 0.44 * y, 0.07], r: [0.22, 0.12, 0.07] }], T.moss, { part: y > 0 ? 'legs-a' : 'legs-b' });
    v.tube([[0.26, 0.26 * y, 0.42], [0.36, 0.34 * y, 0.24], [0.36, 0.32 * y, 0.06]], [0.11, 0.08, 0.075], T.moss, { part: y > 0 ? 'legs-b' : 'legs-a' });
    v.mass([{ at: [0.44, 0.33 * y, 0.06], r: [0.13, 0.11, 0.055] }], T.moss, { part: y > 0 ? 'legs-b' : 'legs-a' });
  }
  const body = v.mass([{ at: [-0.16, 0, 0.46], r: [0.44, 0.38, 0.34], pitch: 16 }, { at: [0.12, 0, 0.6], r: [0.34, 0.37, 0.28] }], T.moss, { part: 'body' });
  // a lifebuoy it outgrew
  v.hoop([-0.08, 0, 0.5], [0.7, 0, 1], 0.45, v.ink, 0.23, { part: 'body', near: body + 6e-3 });
  v.hoop([-0.08, 0, 0.5], [0.7, 0, 1], 0.45, 'team', 0.17, { part: 'body', near: body + 7e-3 });
  // the tank
  const sac = v.mass([{ at: [0.32, 0, 0.42], r: [0.29, 0.34, 0.25] }], [C.hot, '#d9547c'], { part: 'sac', near: v.onto(body, [1, 0, -0.1], 40) });
  if (v.sees([1, 0, 0]) > 0) v.disc([0.55, 0.12, 0.52], [1, 0.4, 0.4], 0.06, '#ffffff', { part: 'sac', near: sac + 2e-3 });
  const h = v.mass([{ at: [0.26, 0, 0.78], r: [0.36, 0.39, 0.2] }], T.moss, { part: 'head', near: v.near([0.26, 0, 0.78]) + 0.06 });
  if (v.sees([1, 0, 0]) > 0) {
    v.curve([[0.42, 0.33, 0.74], [0.63, 0, 0.72], [0.42, -0.33, 0.74]], v.ink, 0.045, { part: 'head', near: h + 1e-3 });
    v.mass([{ at: [0.64, 0, 0.75], r: [0.06, 0.09, 0.06] }], C.dark, { part: 'head', near: h + 2e-3 });
  }
  for (const y of [1, -1]) {
    const e: V3 = [0.26, 0.24 * y, 0.96];
    const k = v.mass([{ at: e, r: [0.14, 0.13, 0.13] }], T.moss, { part: 'head', near: v.near(e) + 0.08 });
    const n: V3 = [0.86, 0.4 * y, 0.25];
    v.disc(add(e, [0.1, 0.045 * y, 0.02]), n, 0.095, C.lamp, { part: 'head', near: v.onto(k, n, 2), stroke: v.ink, width: 0.024 });
    v.limb(add(e, [0.155, 0.02 * y, 0.02]), add(e, [0.1, 0.11 * y, 0.02]), 0.026, C.ink, { part: 'head', near: v.onto(k, n, 3), outline: false });
  }
  // a fire hydrant, worn at an angle
  const p: V3 = [0.02, 0, 0.94];
  const cap = v.lathe(p, [-0.08, 0, 0.34], [[0, 0.17], [0.12, 0.13], [0.62, 0.13], [0.66, 0.17], [0.8, 0.15], [1, 0.03]], ['#ff6a50', '#a3231c'], { part: 'head', near: h + 0.03 });
  for (const y of [1, -1]) v.cyl(add(p, [-0.03, 0.1 * y, 0.17]), add(p, [-0.03, 0.2 * y, 0.17]), 0.055, T.gold, { part: 'head', near: v.onto(cap, [0, y, 0], 2) });
  for (const x of [-0.42, -0.24]) coral(v, [x, 0, 0.76], [x - 0.14, 0, 1.02], 0.06, { near: body + 0.02 });
  const puff = throb('sac', 1.1, 1.08);
  return groove(v, [{ part: 'head', at: [0.1, 0, 0.6], loose: 1.4 }, { part: 'sac', at: [0.2, 0, 0.5], loose: 0.6 }], { step: 0.5, hop: 0.2, sway: 2, hit: 1.35, force: 0.8, idle: [puff] });
}

export const hydrant = b.unit({
  name: 'Hydrant',
  desc: 'Swallowed the water main. Spits at ground and sky, and spits faster when it hurts.',
  tier: 1, from: 'dry-dock',
  supply: 1, hp: 78, armor: 0, speed: 3, sight: 9, size: 'medium', attributes: ['light', 'bio'],
  weapons: [{ name: 'Water Main', fx: FX.brine, damage: 14, cooldown: 1.35, range: 5, targets: 'both', projectile: { speed: 18, look: 'spit' } }],
  abilities: {
    pressure: {
      name: 'Overpressure', fx: FX.brine, desc: 'Pays 12 health: spits 45 % faster for 7 seconds.',
      target: 'self', cooldown: 9, hp: 12, autocast: true,
      effect: status({ attackSpeed: 0.45 }, 7),
    },
  },
  art: model(hydrantArt),
  sound: { attack: S.spit, death: S.squelch, ready: S.bark, ability: { pressure: S.hiss } },
});
`;export{a as default};
