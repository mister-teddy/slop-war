const e=`// Early sprouts: a daisy with a watering can, a pea with a temper, a tomato about to go off and an onion in tears.
import { area, status, type Clips } from '@slopwar/api';
import { b } from '../ids.ts';
import { add, gaze, groove, shine, throb, type Profile, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from '../art.ts';
import { arm, face, feet, flower, leaves, model, podHead, ribs, stalk } from '../model.ts';

// --- Daisy -------------------------------------------------------------------------

function sproutlingArt(v: View): Clips {
  stalk(v, [0, 0, 0.72], 0.085, 0.56);
  const [at, n]: [V3, V3] = [[0.04, 0, 1.08], gaze(v, [1, 0, 0.42])];
  const host = flower(v, at, n, 0.4, 10, ['#ffffff', '#d5deee'], ['#eef2fa', '#b4c1d8'], T.honey, 0.86, 0.17);
  face(v, host, add(at, gaze(v, [0.16, 0, 0.1])), 0.13, 0.17, { n, skin: '#ffd65c', cheeks: true, mouth: 0.7 });
  arm(v, [0, 0.07, 0.5], [0.06, 0.34, 0.4], [0.2, 0.5, 0.5], 0.05, 'arm-r');
  arm(v, [0, -0.07, 0.5], [0.16, -0.36, 0.38], [0.4, -0.5, 0.5], 0.05, 'arm-l');
  // watering can
  const can = v.near([0.6, -0.52, 0.5]) + 0.12;
  v.tube([[0.42, -0.52, 0.6], [0.6, -0.52, 0.88], [0.8, -0.52, 0.62]], [0.035, 0.035, 0.035], T.team, { part: 'arm-l', near: can - 1e-3 });
  v.cyl([0.62, -0.52, 0.24], [0.62, -0.52, 0.62], 0.23, T.team, { part: 'arm-l', near: can, cap: C.sky });
  v.tube([[0.8, -0.52, 0.34], [1.0, -0.52, 0.46], [1.12, -0.52, 0.68]], [0.06, 0.05, 0.075], T.team, { part: 'arm-l', near: can + 1e-3 });
  return groove(v, [{ part: 'head', at: [0, 0, 0.72] }, { part: 'arm-r', at: [0, 0.07, 0.5] }, { part: 'arm-l', at: [0, -0.07, 0.5] }], { step: 0.36, eyes: 'head' });
}

export const sproutling = b.unit({
  name: 'Daisy',
  desc: 'They are all called Daisy. Waters everything, gathers light and plants the whole garden.',
  tier: 1, from: 'sunbloom-heart', worker: true,
  supply: 1, hp: 40, armor: 0, speed: 2.8, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Splash', fx: FX.water, damage: 5, cooldown: 1.5, range: 0.5, targets: 'ground' }],
  art: model(sproutlingArt),
  sound: { attack: S.splash, death: S.plop, ready: S.boing },
});

// --- Pipsqueak ---------------------------------------------------------------------

function tumblepeaArt(v: View): Clips {
  stalk(v, [0, 0, 0.66], 0.1, 0.62);
  const host = podHead(v, [0, 0, 1.02], 0.98, T.leaf, T.pea, { skin: '#8fd64a', brow: 0.5 });
  shine(v, host + 4e-3, [0.1, 0, 1.14], 0.44, 'head');
  return groove(v, [{ part: 'head', at: [0, 0, 0.66] }, { part: 'muzzle', at: [0, 0, 0.66], loose: 3 }], { step: 0.34, hop: 0.09, hit: 0.5, eyes: 'head' });
}

export const tumblepea = b.unit({
  name: 'Pipsqueak',
  desc: 'Small, green and always cross. Spits its pips at the ground or the sky. Merges with a Fire Lantern into a Firepip.',
  tier: 1, from: 'potting-grove', gas: 'none',
  supply: 1, hp: 30, armor: 0, speed: 2.8, sight: 13, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Pips', fx: FX.leaf, damage: 5, cooldown: 0.3, range: 7, targets: 'both', projectile: { speed: 16, look: 'pea' }, bonus: { light: 1 } }],
  abilities: {
    volley: {
      name: 'Bad Temper', fx: FX.leaf, desc: 'Spits 40 % faster for 5 seconds.',
      target: 'self', cooldown: 20, research: 'rapid-volley',
      effect: status({ attackSpeed: 0.4 }, 5),
    },
  },
  art: model(tumblepeaArt),
  sound: { attack: S.flick, death: S.plop, ready: S.grumble, ability: { volley: S.grumble } },
});

// --- Overripe ----------------------------------------------------------------------

function blastberryArt(v: View): Clips {
  feet(v, 0.24, 0.24, 0.13, T.stem);
  const c: V3 = [0, 0, 0.72];
  const host = v.mass([{ at: c, r: [0.7, 0.7, 0.6] }, { at: [0, 0.3, 0.78], r: [0.44, 0.42, 0.5] }, { at: [0, -0.3, 0.78], r: [0.44, 0.42, 0.5] }], ['#ff8a62', '#d0241c'], { part: 'body' });
  shine(v, host + 1e-3, [0, 0, 0.86], 0.64);
  const look = gaze(v, [1, 0, 0]);
  // holding its breath
  for (const y of [1, -1]) if (v.sees(gaze(v, [1, 0.6 * y, 0])) > 0) v.mass([{ at: add(gaze(v, [0.56, 0.34 * y, 0]), [0, 0, 0.6]), r: 0.2 }], ['#ffc0a4', '#f0604a'], { part: 'body', near: v.onto(host, gaze(v, [1, 0.6 * y, 0]), 40), outline: false });
  face(v, host + 5e-3, [0.66, 0, 0.9], 0.15, 0.21, { part: 'body', skin: '#f05a40', brow: -1 });
  v.disc(add(look, [-0.3 * look[0], -0.3 * look[1], 0.58]), look, 0.07, C.mouth, { part: 'body', near: v.onto(host, look, 70), stroke: C.ink, width: 0.02 });
  leaves(v, [0, 0, 1.26], 0.56, 0.19, 5, T.team, { part: 'head', lift: -0.12, near: host + 0.2 });
  v.tube([[0, 0, 1.24], [-0.03, 0, 1.42], [0.09, 0, 1.56]], [0.09, 0.07, 0.085], T.stem, { part: 'head', near: host + 0.21 });
  return groove(v, [{ part: 'head', at: [0, 0, 1.2] }], { step: 0.28, hop: 0.1, attack: [throb('body', 0.4, 1.35), throb('head', 0.4, 1.35)] });
}

export const blastberry = b.unit({
  name: 'Overripe',
  desc: 'Picked a week too late. It has been holding its breath since. Pops once.',
  tier: 1, from: 'potting-grove',
  supply: 1, hp: 45, armor: 0, speed: 3.7, sight: 8, size: 'small', attributes: ['bio'],
  weapons: [{ name: 'Pop', fx: FX.juice, damage: 50, cooldown: 2, range: 0.4, targets: 'ground', suicide: true, bonus: { light: 25, armored: 20, structure: 25 }, splash: { radius: 2, falloff: 'linear' } }],
  art: model(blastberryArt),
  sound: { attack: S.pop, death: S.pop, ready: S.boing },
});

// --- Tearjerker --------------------------------------------------------------------

function shellnutArt(v: View): Clips {
  feet(v, 0.24, 0.34, 0.18, T.cream);
  const [base, axis]: [V3, V3] = [[0, 0, 0.12], [0, 0, 1.6]];
  const bulb: Profile = [[0, 0.36], [0.08, 0.62], [0.2, 0.8], [0.34, 0.88], [0.48, 0.83], [0.6, 0.66], [0.71, 0.42], [0.82, 0.23], [1, 0.14]];
  const host = v.lathe(base, axis, bulb, ['#ffe3a0', '#d08a3c'], { part: 'body' });
  ribs(v, host, 0.12, 1.6, [[0.05, 0.52], [0.2, 0.8], [0.34, 0.88], [0.52, 0.78], [0.72, 0.4], [0.9, 0.18]], 10, '#cf9550', 0.03, 0.16);
  shine(v, host + 3e-3, [0, 0, 0.92], 0.76);
  face(v, host + 4e-3, [0.86, 0, 1.0], 0.17, 0.26, { part: 'body', skin: '#ecc078', lid: 0.35, mouth: 0.7, smile: -0.5 });
  v.tube([[0, 0, 1.58], [0, 0, 1.76]], [0.2, 0.2], T.team, { part: 'head', near: host + 0.1 });
  for (const [x, y, z] of [[-0.34, 0.26, 0.7], [0.34, -0.26, 0.64], [0.02, 0.04, 0.92], [0.1, 0.4, 0.5]] as const) v.blade([x * 0.2, y * 0.2, 1.74], [x, y, 1.76 + z], 0.15, [0.4, 0.3, 0.5], T.leaf, { part: 'head', at: 0.35, near: host + 0.09 + v.near([x, y, 0]) * 1e-3, vein: C.lime });
  return groove(v, [{ part: 'head', at: [0, 0, 1.6], loose: 2 }], { step: 0.6, hop: 0.05, sway: 2 });
}

export const shellnut = b.unit({
  name: 'Tearjerker',
  desc: 'Layers all the way down, and every one of them is sad. Enemies nearby cannot resist hitting it, and plants beside it get +1 armor.',
  tier: 1, from: 'potting-grove', gas: 'none',
  supply: 2, hp: 260, armor: 2, speed: 2.8, sight: 9, size: 'medium', attributes: ['armored', 'bio'],
  aura: { radius: 3.5, affects: 'allies', status: { armor: 1 }, only: { attributes: ['bio'] } },
  abilities: {
    taunt: {
      name: 'Sob Story', fx: FX.water, desc: 'Nearby enemies must attack this Tearjerker for 3 seconds.',
      target: 'self', cooldown: 15, autocast: true,
      effect: area(3, 'enemies', status({ taunt: true }, 3)),
    },
  },
  art: model(shellnutArt),
  sound: { death: S.crack, ready: S.grumble, ability: { taunt: S.grumble } },
});
`;export{e as default};
