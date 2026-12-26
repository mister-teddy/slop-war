const a=`// Polar tier 1: the penguin who shovels, the penguin who holds the line and the seal who shoots over them.
import { status, type Clips } from '@slopwar/api';
import { add, flash, flash3, groove, recoil3, visage, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { cap, model, penguin, scarf } from '../model.ts';

const REST: V3 = [-0.1, -0.24, -0.46];

// --- Shoveller ---------------------------------------------------------------------

function shovellerArt(v: View): Clips {
  const f = penguin(v, { s: 0.94, reach: [[0.32, 0.12, -0.22], REST] });
  cap(v, f);
  scarf(v, f.neck, 0.27, f.near - 0.02, { len: 0.34 });
  const hand = f.hands[0];
  const near = f.arms[0] - 2e-3;
  v.limb(add(hand, [-0.12, 0, 0.5]), add(hand, [0.12, 0, -0.18]), 0.035, T.wood, { part: 'arm-r', near });
  v.limb(add(hand, [-0.14, -0.1, 0.51]), add(hand, [-0.14, 0.1, 0.51]), 0.035, T.wood, { part: 'arm-r', near });
  v.blade(add(hand, [0.1, 0, -0.14]), add(hand, [0.24, 0, -0.52]), 0.17, [1, 0, 0.4], T.iron, { part: 'arm-r', near: near + 1e-4, at: 0.42 });
  return groove(v, [{ part: 'head', at: f.neck, loose: 1.4 }, { part: 'arm-r', at: f.shoulders[0] }, { part: 'arm-l', at: f.shoulders[1] }, { part: 'scarf', at: f.neck, loose: 4 }], { step: 0.42, hop: 0.04, sway: 4.5, eyes: 'head' });
}

export const shoveller = b.unit({
  name: 'Shoveller',
  desc: 'Digs, hauls and builds, three to a site when it is cold. Musters to the front when it has to.',
  tier: 1, from: 'hearth-hall', worker: true,
  supply: 1, hp: 40, armor: 0, speed: 3.5, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Shovel', fx: FX.snow, damage: 5, cooldown: 1.4, range: 0.5, targets: 'ground' }],
  abilities: {
    muster: {
      name: 'Muster', fx: FX.lamp, desc: 'Fights for the hearth: swings 80 % faster and +1 armor for 15 seconds.',
      target: 'self', cooldown: 60,
      effect: status({ attackSpeed: 0.8, armor: 1 }, 15),
    },
  },
  art: model(shovellerArt),
  sound: { attack: S.thunk, death: S.sigh, ready: S.honk, ability: { muster: S.horn } },
});

// --- Shieldwall --------------------------------------------------------------------

function shieldwallArt(v: View): Clips {
  const f = penguin(v, { s: 1.06, gold: true, reach: [[0.26, 0.2, -0.18], [0.42, -0.02, -0.26]] });
  // whalebone helm with a team crest
  const helm = v.lathe(f.at(-0.03, 0, 0.06), [-0.02, 0, 0.3], [[0, 0.32], [0.5, 0.27], [1, 0.05]], T.bone, { part: 'head', near: f.near + 3e-3 });
  v.blade(f.at(0.22, 0, 0.24), f.at(-0.42, 0, 0.34), 0.17, [0, 1, 0], T.team, { part: 'head', near: helm + 1e-4, at: 0.55, bend: [0, 0, 0.16] });
  scarf(v, f.neck, 0.3, f.near - 0.02, { len: 0 });
  // spear
  const [r, l] = f.hands;
  v.limb(add(r, [-0.5, 0.02, -0.2]), add(r, [0.72, 0, 0.16]), 0.032, T.wood, { part: 'arm-r', near: f.arms[0] - 2e-3 });
  v.blade(add(r, [0.66, 0, 0.14]), add(r, [1.0, 0, 0.24]), 0.085, [0, 0.6, 1], T.bone, { part: 'arm-r', near: f.arms[0] - 1e-3, at: 0.35 });
  // a slab of ice as tall as the penguin
  const c: V3 = add(l, [0.12, -0.02, -0.02]);
  const n: V3 = [1, -0.28, 0.12];
  const slab = v.near(c) + (v.sees(n) > 0 ? 0.3 : -0.3);
  const P = (y: number, z: number, d = 0): V3 => add(c, [0.28 * y + d, y, z - 0.12 * d]);
  const rim: V3[] = [P(-0.36, 0.34), P(-0.18, 0.56), P(0.18, 0.56), P(0.36, 0.34), P(0.3, -0.34), P(0, -0.58), P(-0.3, -0.34)];
  v.face(rim.map((p) => add(p, [-0.07, 0.02, 0])), T.deep, { part: 'arm-l', both: true, near: slab - 1e-3 });
  v.face(rim, T.ice, { part: 'arm-l', both: true, near: slab, width: 0.03 });
  if (v.sees(n) > 0) {
    v.face([P(-0.24, 0.3, 0.01), P(0, 0.43, 0.01), P(0.24, 0.3, 0.01), P(0.2, -0.22, 0.01), P(0, -0.4, 0.01), P(-0.2, -0.22, 0.01)], T.team, { part: 'arm-l', both: true, near: slab + 1e-3 });
    v.line(P(-0.29, 0.42, 0.02), P(-0.27, -0.2, 0.02), '#ffffffc0', 0.045, { part: 'arm-l', near: slab + 2e-3 });
    v.disc(P(0, 0.06, 0.03), n, 0.11, C.snow, { part: 'arm-l', near: slab + 3e-3, stroke: v.ink, width: 0.02 });
  }
  return groove(v, [{ part: 'head', at: f.neck, loose: 1.2 }, { part: 'arm-r', at: f.shoulders[0], loose: 1.6 }, { part: 'arm-l', at: f.shoulders[1], loose: 1 }], { step: 0.5, hop: 0.03, sway: 3.4, eyes: 'head', hit: 0.9 });
}

export const shieldwall = b.unit({
  name: 'Shieldwall',
  desc: 'An emperor with a door-sized slab of ice. Stands in front so nobody else has to.',
  tier: 1, from: 'drill-yard', gas: 'none',
  supply: 2, hp: 190, armor: 2, speed: 2.6, sight: 9, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Whalebone Spear', fx: FX.bone, damage: 13, cooldown: 1.2, range: 0.9, targets: 'ground' }],
  abilities: {
    lock: {
      name: 'Lock Shields', fx: FX.ice, desc: 'Digs in: +3 armor and 60 % slower for 6 seconds.',
      target: 'self', cooldown: 18, autocast: true,
      effect: status({ armor: 3, speed: -0.6 }, 6),
    },
  },
  art: model(shieldwallArt),
  sound: { attack: S.clang, death: S.sigh, ready: S.honk, ability: { lock: S.clang } },
});

// --- Long Shot ---------------------------------------------------------------------

function longShotArt(v: View): Clips {
  // half a seal sits up, the other half stays comfortable
  for (const y of [1, -1]) v.blade([-0.74, 0.06 * y, 0.14], [-1.2, 0.3 * y, 0.12], 0.15, [0, 0, 1], T.seal, { part: 'tail', at: 0.6 });
  const body = v.mass([
    { at: [-0.62, 0, 0.2], r: [0.34, 0.22, 0.19] },
    { at: [-0.24, 0, 0.3], r: [0.44, 0.36, 0.3] },
    { at: [0.12, 0, 0.5], r: [0.34, 0.37, 0.42] },
  ], T.seal, { part: 'body' });
  if (v.sees([1, 0, 0.1]) > -0.3) v.mass([{ at: [0.24, 0, 0.44], r: [0.26, 0.28, 0.34] }], T.cream, { part: 'body', near: v.onto(body, [1, 0, 0.1], 2), outline: false });
  for (const [x, y, z] of [[-0.5, 0.18, 0.36], [-0.3, -0.24, 0.5], [-0.1, 0.24, 0.62], [-0.55, -0.12, 0.38]] as const) v.disc([x, y, z], [-0.3, y * 3, 0.8], 0.06, '#5f7088', { part: 'body', near: v.onto(body, [-0.3, y * 3, 0.8], 3) });
  scarf(v, [0.14, 0, 0.8], 0.29, v.near([0.24, 0, 1.0]) - 0.03, { len: 0.4 });
  const f = visage(v, [0.24, 0, 1.02], { fur: T.seal, r: [0.28, 0.28, 0.25], snout: { len: 0.1, r: 0.13, fill: T.cream }, eyes: { r: 0.075, iris: C.nose, at: [0.2, 0.14, 0.06], lid: '#8797ab' } });
  for (const y of [1, -1]) for (const k of [0, 1]) v.line(f.at(0.28, 0.09 * y, -0.07), f.at(0.22, 0.3 * y, -0.05 - k * 0.09), v.ink, 0.014, { part: 'head', near: f.on([1, 0.3 * y, 0], 8) });
  // a fur hat with its flaps down
  const hat = v.lathe(f.at(-0.04, 0, 0.12), [-0.02, 0, 0.2], [[0, 0.29], [0.7, 0.25], [1, 0.14]], T.team, { part: 'head', near: f.near + 4e-3 });
  v.hoop(f.at(-0.03, 0, 0.13), [0.12, 0, 1], 0.3, v.ink, 0.15, { part: 'head', near: hat + 1e-4 });
  v.hoop(f.at(-0.03, 0, 0.13), [0.12, 0, 1], 0.3, C.snow, 0.11, { part: 'head', near: hat + 2e-4 });
  for (const y of [1, -1]) if (v.sees([0, y, 0.1]) > -0.2) v.mass([{ at: f.at(-0.06, 0.27 * y, -0.03), r: [0.09, 0.05, 0.17] }], T.snow, { part: 'head', near: f.on([0, y, 0.1], 12) });
  // the rifle, longer than the seal
  const [butt, tip]: [V3, V3] = [[-0.06, 0.3, 0.66], [1.42, 0.2, 0.78]];
  const gun = v.near([0.5, 0.3, 0.72]) + 0.12;
  v.limb(butt, [0.4, 0.27, 0.7], 0.062, T.wood, { part: 'gun', near: gun });
  v.limb([0.34, 0.27, 0.72], tip, 0.036, T.iron, { part: 'gun', near: gun + 1e-3 });
  v.cyl([0.3, 0.27, 0.86], [0.62, 0.25, 0.88], 0.05, T.brass, { part: 'gun', near: gun + 2e-3 });
  v.limb([0.16, 0.34, 0.56], [0.36, 0.3, 0.66], 0.085, T.seal, { part: 'gun', near: gun + 3e-3 });
  v.limb([0.26, -0.3, 0.6], [0.62, 0.16, 0.66], 0.08, T.seal, { part: 'gun', near: gun - 1e-3 });
  flash3(v, tip, 0.9);
  return groove(v, [{ part: 'head', at: [0.14, 0, 0.8], loose: 1.4 }, { part: 'gun', at: [0.1, 0.2, 0.6], loose: 1.2 }, { part: 'tail', at: [-0.6, 0, 0.2], loose: 3 }], { step: 0.52, hop: 0.1, sway: 1.6, eyes: 'head', force: 0.35, hit: 1.5, hidden: ['flash'], attack: [recoil3(v, 'gun', 1.5, 0.16), flash('flash', 1.5)] });
}

export const longShot = b.unit({
  name: 'Long Shot',
  desc: 'A patient seal with a rifle twice its length. Hits ground and air from behind the wall.',
  tier: 1, from: 'drill-yard',
  supply: 1, hp: 60, armor: 0, speed: 3, sight: 10, size: 'medium', attributes: ['light', 'bio'],
  weapons: [{ name: 'Whaling Rifle', fx: FX.shot, damage: 17, cooldown: 1.5, range: 6.5, targets: 'both', projectile: { speed: 26, look: 'bullet' }, bonus: { light: 4 } }],
  art: model(longShotArt, 1.16),
  sound: { attack: S.shot, death: S.sigh, ready: S.bark },
});
`;export{a as default};
