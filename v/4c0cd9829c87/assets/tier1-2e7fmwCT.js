const t=`// Early sprouts: a daisy with a watering can, a pea with a temper, a pod about to go off and a nut that will not come out.
import { area, status, type Clips } from '@slopwar/api';
import { b } from '../ids.ts';
import { add, groove, mul, poly, shade, TAU, throb, type Profile, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from '../art.ts';
import { arm, bloom, face, feet, gaze, leaves, model, podHead, shine, stalk } from '../model.ts';

// --- Daisy -------------------------------------------------------------------------

function sproutlingArt(v: View): Clips {
  stalk(v, [0, 0, 0.72], 0.085, 0.56);
  const at: V3 = [0.04, 0, 1.06];
  const host = bloom(v, at, gaze(v, [1, 0, 0.42]), 0.37, 0.78, 9);
  face(v, host, add(at, gaze(v, [0.16, 0, 0.1])), 0.115, 0.155, { n: gaze(v, [1, 0, 0.42]), bead: true, skin: '#ffd65c', mouth: 0.8, smile: 0.8, cheeks: true });
  arm(v, [0, 0.07, 0.5], [0.06, 0.36, 0.4], [0.2, 0.54, 0.5], 0.05, 'arm-r');
  arm(v, [0, -0.07, 0.5], [0.16, -0.36, 0.38], [0.4, -0.5, 0.5], 0.05, 'arm-l');
  // watering can
  const can = v.near([0.6, -0.52, 0.5]) + 0.12;
  v.tube([[0.44, -0.52, 0.6], [0.6, -0.52, 0.82], [0.78, -0.52, 0.62]], [0.03, 0.03, 0.03], T.team, { part: 'arm-l', near: can - 1e-3 });
  v.cyl([0.62, -0.52, 0.28], [0.62, -0.52, 0.6], 0.19, T.team, { part: 'arm-l', near: can, cap: C.sky });
  v.tube([[0.76, -0.52, 0.34], [0.94, -0.52, 0.44], [1.06, -0.52, 0.64]], [0.055, 0.045, 0.06], T.team, { part: 'arm-l', near: can + 1e-3 });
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
  const host = podHead(v, [0, 0, 1.02], 0.94, T.leaf, T.pea, { skin: '#8fd64a', iris: '#d0561a', brow: 0.9 });
  leaves(v, [0, 0, 0.66], 0.46, 0.17, 5, T.team, { part: 'head', lift: -0.12, turn: 0.5, near: host - 0.05 });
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

// --- Touch-Me-Not ------------------------------------------------------------------

function blastberryArt(v: View): Clips {
  feet(v, 0.28, 0.2, 0.12, T.stem);
  const [base, axis, skin]: [V3, V3, Profile] = [[0, 0, 0.14], [0, 0, 1.2], [[0, 0.14], [0.14, 0.42], [0.36, 0.6], [0.58, 0.52], [0.8, 0.24], [1, 0.07]]];
  const host = v.lathe(base, axis, skin, T.team, { part: 'body' });
  // the seams are giving way, and there is light behind them
  const look = gaze(v, [1, 0, 0]);
  for (let i = 0; i < 6; i++) {
    const g = Math.atan2(look[1], look[0]) + ((i + 0.5) / 6) * TAU;
    const out: V3 = [Math.cos(g), Math.sin(g), 0.25];
    if (v.sees(out) < 0.08) continue;
    const seam = ([[0.12, 0.38], [0.36, 0.6], [0.6, 0.5], [0.84, 0.2]] as const).map(([t, r]): V3 => [out[0] * r, out[1] * r, 0.14 + 1.2 * t]);
    v.curve(seam, C.ink, 0.075, { part: 'body', near: host + 1e-3 });
    v.curve(seam, C.sun, 0.04, { part: 'body', near: host + 2e-3 });
  }
  shine(v, host + 3e-3, [0, 0, 0.72], 0.6);
  // holding its breath
  const cheek = (y: number): V3 => add(gaze(v, [0.44, 0.3 * y, 0]), [0, 0, 0.5]);
  for (const y of [1, -1]) if (v.sees(gaze(v, [1, 0.6 * y, 0])) > 0) v.mass([{ at: cheek(y), r: 0.17 }], ['#ffd0c0', '#ff8a86'], { part: 'body', near: v.onto(host, gaze(v, [1, 0.6 * y, 0]), 40) });
  face(v, host + 5e-3, [0.54, 0, 0.74], 0.165, 0.185, { part: 'body', skin: '#dfe8f4', iris: '#2f7fb0', brow: -0.9 });
  v.disc(add(look, [-0.4 * look[0], -0.4 * look[1], 0.46]), look, 0.065, C.mouth, { part: 'body', near: v.onto(host, look, 70), stroke: C.ink, width: 0.02 });
  // a curl of a tip, and it is glowing
  leaves(v, [0, 0, 1.18], 0.38, 0.14, 5, T.leaf, { part: 'head', lift: 0.1, near: host + 0.2 });
  v.tube([[0, 0, 1.26], [-0.08, 0, 1.48], [0.08, 0, 1.58]], [0.07, 0.05, 0.045], T.stem, { part: 'head', near: host + 0.21 });
  v.glow([0.1, 0, 1.6], 0.32, C.honey, { part: 'spark', near: host + 0.22 });
  v.mass([{ at: [0.1, 0, 1.6], r: 0.095 }], T.ember, { part: 'spark', near: host + 0.23 });
  return groove(v, [{ part: 'head', at: [0, 0, 1.2] }, { part: 'spark', at: [0, 0, 1.2] }], { step: 0.28, hop: 0.09, attack: [throb('body', 0.4, 1.35), throb('spark', 0.2, 1.6)] });
}

export const blastberry = b.unit({
  name: 'Touch-Me-Not',
  desc: 'The name is advice. It has been holding its breath all summer. Pops once.',
  tier: 1, from: 'potting-grove',
  supply: 1, hp: 45, armor: 0, speed: 3.7, sight: 8, size: 'small', attributes: ['bio'],
  weapons: [{ name: 'Pop', fx: FX.sun, damage: 50, cooldown: 2, range: 0.4, targets: 'ground', suicide: true, bonus: { light: 25, armored: 20, structure: 25 }, splash: { radius: 2, falloff: 'linear' } }],
  art: model(blastberryArt),
  sound: { attack: S.pop, death: S.pop, ready: S.boing },
});

// --- Chestnut ----------------------------------------------------------------------

function shellnutArt(v: View): Clips {
  feet(v, 0.3, 0.32, 0.17, T.stem);
  // a glossy nut, looking over the edge of its burr
  const host = v.lathe([0, 0, 0.18], [0, 0, 1.34], [[0, 0.46], [0.25, 0.7], [0.55, 0.68], [0.8, 0.44], [0.94, 0.13], [1, 0.03]], T.nut, { part: 'body' });
  shine(v, host + 1e-3, [0, 0, 1.04], 0.68);
  for (const x of [0, -0.1, 0.1]) v.line([0, 0, 1.46], [x, x * 0.4, 1.68 - Math.abs(x) * 0.6], T.wood[0], 0.04, { part: 'body', near: host - 1e-3 });
  face(v, host + 3e-3, [0.6, 0, 1.08], 0.195, 0.22, { part: 'body', skin: '#c47a3c', iris: '#4f8f2a', brow: 1, n: gaze(v, [1, 0, 0.35]) });
  // only the near wall of the burr: the nut sits in it
  const shell = host + 0.05;
  const ring = (r: number, z: number): V3[] => [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((k) => {
    const g = Math.atan2(v.c, v.s) + (k * Math.PI) / 2;
    return [Math.cos(g) * r, Math.sin(g) * r, z];
  });
  const [low, high] = [ring(0.52, 0.05), ring(0.84, 0.66)];
  poly(v, [...high, ring(0.8, 0.3).at(-1)!, ...low.toReversed(), ring(0.8, 0.3)[0]!], shade(...v.at([0, 0, 0.35]), 0.85, T.team), { part: 'shell', near: shell });
  // it split, and the corners fold out
  for (let i = 0; i < 7; i++) {
    const g = ((i + 0.5) / 7) * TAU;
    const [c, s] = [Math.cos(g), Math.sin(g)];
    v.blade([c * 0.78, s * 0.78, 0.52], [c * 1.08, s * 1.08, 0.9], 0.32, [c, s, 0.4], T.petal, { part: 'shell', at: 0.3, near: v.sees([c, s, 0]) > 0 ? shell + 1e-3 : host - 0.05 });
  }
  for (let i = 0; i < 33; i++) {
    const row = i % 3;
    const g = ((Math.floor(i / 3) + row / 2) / 11) * TAU;
    const n: V3 = [Math.cos(g), Math.sin(g), 0.12 * row];
    if (v.sees(n) < -0.08) continue;
    const r = [0.62, 0.76, 0.8][row]!;
    v.lathe([n[0] * r, n[1] * r, 0.16 + row * 0.18], mul(n, 0.22), [[0, 0.07], [1, 0.006]], T.cream, { part: 'shell', near: shell + 2e-3 + v.sees(n) * 1e-3, width: 0.02 });
  }
  return groove(v, [{ part: 'shell', at: [0, 0, 0.1], loose: 0.6 }], { step: 0.6, hop: 0.05, sway: 2 });
}

export const shellnut = b.unit({
  name: 'Chestnut',
  desc: 'Not coming out. Enemies nearby cannot resist hitting it, and plants beside it get +1 armor.',
  tier: 1, from: 'potting-grove', gas: 'none',
  supply: 2, hp: 260, armor: 2, speed: 2.8, sight: 9, size: 'medium', attributes: ['armored', 'bio'],
  aura: { radius: 3.5, affects: 'allies', status: { armor: 1 }, only: { attributes: ['bio'] } },
  abilities: {
    taunt: {
      name: 'Pull a Face', fx: FX.nut, desc: 'Nearby enemies must attack this Chestnut for 3 seconds.',
      target: 'self', cooldown: 15, autocast: true,
      effect: area(3, 'enemies', status({ taunt: true }, 3)),
    },
  },
  art: model(shellnutArt),
  sound: { death: S.crack, ready: S.grumble, ability: { taunt: S.grumble } },
});
`;export{t as default};
