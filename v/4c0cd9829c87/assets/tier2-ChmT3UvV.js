const e=`// Polar tier 2: the lamp, the lights, the sled and the eye in the sky.
import { area, dispel, heal, projectile, status, type Clips } from '@slopwar/api';
import { UP, add, beast, bob3, driftClips, falls, flash, flash3, groove, hide, mid, mul, recoil3, sway, throb, trot3, visage, wings3, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { lantern, model, scarf, shard } from '../model.ts';

// --- Lamp Ermine -------------------------------------------------------------------

function lampErmineArt(v: View): Clips {
  for (const [y, part] of [[1, 'legs-a'], [-1, 'legs-b']] as const) v.mass([{ at: [0.06, 0.15 * y, 0.07], r: [0.2, 0.11, 0.08] }], T.ermine, { part });
  // a long body in a long knitted robe
  v.tube([[-0.2, 0, 0.26], [-0.62, 0.05, 0.3], [-0.92, 0, 0.72]], [0.1, 0.11, 0.06], T.ermine, { part: 'tail' });
  v.mass([{ at: [-0.93, 0, 0.78], r: [0.09, 0.09, 0.12] }], C.nose, { part: 'tail', near: v.near([-0.8, 0, 0.6]) + 0.02 });
  const robe = v.lathe([0, 0, 0.08], [0.06, 0, 1.0], [[0, 0.36], [0.3, 0.32], [0.7, 0.24], [1, 0.19]], T.team, { part: 'body' });
  for (const z of [0.16, 0.36]) {
    const r = z < 0.3 ? 0.355 : 0.33;
    v.hoop([0.01, 0, z], UP, r, C.snow, z < 0.3 ? 0.09 : 0.03, { part: 'body', near: robe + 1e-3 });
  }
  if (v.sees([1, 0, 0.1]) > 0) v.blade([0.26, 0, 1.0], [0.34, 0, 0.34], 0.13, [1, 0, 0.1], T.ermine, { part: 'body', near: robe + 2e-3, at: 0.2 });
  v.lathe([0.05, 0, 0.98], [0.02, 0, 0.16], [[0, 0.26], [0.6, 0.24], [1, 0.14]], T.snow, { part: 'body', near: robe + 0.03 });
  visage(v, [0.14, 0, 1.3], { fur: T.ermine, r: [0.23, 0.21, 0.2], snout: { len: 0.13, r: 0.09, nose: C.rose }, ears: { shape: 'round', len: 0.17, w: 0.1, out: 0.4, inner: C.rose }, eyes: { r: 0.055, iris: C.nose, lid: '#d9c8ae' } });
  // the left paw blesses, the right one holds a staff with a lamp
  v.tube([[0.06, -0.2, 0.92], [0.24, -0.34, 0.8], [0.4, -0.3, 0.92]], [0.1, 0.09, 0.07], T.team, { part: 'arm-l' });
  v.mass([{ at: [0.43, -0.29, 0.95], r: 0.07 }], T.ermine, { part: 'arm-l', near: v.near([0.3, -0.3, 0.88]) + 0.03 });
  const staff = v.near([0.4, 0.34, 0.8]) + 0.05;
  v.tube([[0.06, 0.2, 0.94], [0.18, 0.36, 0.74], [0.38, 0.34, 0.8]], [0.1, 0.1, 0.08], T.team, { part: 'staff', near: staff - 2e-3 });
  v.tube([[0.4, 0.36, 0.04], [0.4, 0.36, 0.9], [0.42, 0.36, 1.5], [0.62, 0.36, 1.66], [0.8, 0.36, 1.52]], [0.035, 0.035, 0.035, 0.03, 0.025], T.bone, { part: 'staff', near: staff, width: 0.024 });
  v.mass([{ at: [0.4, 0.35, 0.82], r: 0.08 }], T.ermine, { part: 'staff', near: staff + 1e-3 });
  lantern(v, [0.8, 0.36, 1.22], 1.05, { near: staff + 2e-3, halo: 0.5 });
  return groove(v, [{ part: 'head', at: [0.08, 0, 1.12] }, { part: 'staff', at: [0.4, 0.36, 0.04], loose: 1 }, { part: 'lamp', at: [0.8, 0.36, 1.5], loose: 3 }, { part: 'tail', at: [-0.2, 0, 0.3], loose: 3 }], { step: 0.42, hop: 0.05, sway: 2.4, eyes: 'head', force: 0.6, attack: [throb('light', 0.6, 1.4)] });
}

export const lampErmine = b.unit({
  name: 'Lamp Ermine',
  desc: 'Carries the hearth in a lantern. Warms wounds shut and lifts curses.',
  tier: 2, from: 'drill-yard', requires: ['great-hearth'], gas: 'high',
  supply: 2, hp: 70, armor: 0, speed: 2.8, sight: 9, size: 'small', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 50 },
  weapons: [{ name: 'Lamplight', fx: FX.lamp, damage: 6, cooldown: 1.6, range: 5.5, targets: 'both', projectile: { speed: 12, look: 'orb' } }],
  abilities: {
    mend: {
      name: 'Warm Hands', fx: FX.lamp, desc: 'Heals an ally for 25.',
      target: 'ally', range: 6, energy: 12, cooldown: 1.5, autocast: true, only: { attributes: ['bio'] },
      effect: heal(25),
    },
    clear: {
      name: 'Clear Light', fx: FX.lamp, desc: 'Lifts every curse and blessing around a point.',
      target: 'point', range: 6, energy: 60, cooldown: 4,
      effect: area(2.5, 'all', dispel()),
    },
  },
  art: model(lampErmineArt),
  sound: { attack: S.chime, death: S.sigh, ready: S.chime, ability: { mend: S.chime, clear: S.frost } },
});

// --- Aurora Fox --------------------------------------------------------------------

/** A fox's tail the colour of the northern lights, from \`at\`; Borealis has several. */
export function auroraTail(v: View, at: V3, side: number, s: number, part = 'tail'): void {
  const pts: V3[] = [at, add(at, [-0.42 * s, side * 0.25 * s, 0.1 * s]), add(at, [-0.72 * s, side * 0.5 * s, 0.52 * s]), add(at, [-0.56 * s, side * 0.62 * s, 1.0 * s])];
  const near = v.near(mid(pts[1]!, pts[2]!));
  v.glow(pts[2]!, 0.55 * s, '#58f0c8', { part, near: near - 2e-3 });
  v.tube(pts, [0.09 * s, 0.2 * s, 0.22 * s, 0.03 * s], T.aurora, { part, near });
  v.tube(pts.map((p) => add(p, [0.03 * s, 0, 0.04 * s])), [0.02 * s, 0.07 * s, 0.08 * s, 0.01], '#ffffffa0', { part, near: near + 1e-3, stroke: false });
}

function auroraFoxArt(v: View): Clips {
  const f = beast(v, { fur: T.cream, s: 1.16, hip: 0.5, len: 0.36, girth: 0.24, leg: 0.065, legs: T.cream, paws: T.navy, neck: [0.24, 0, 0.36], neckR: 0.13 });
  auroraTail(v, f.rump, 0.1, 0.9);
  // a team saddle cloth with a snowflake pin
  const cloth = v.lathe([-0.28, 0, 0.7], [0.5, 0, 0], [[0, 0.295], [0.5, 0.305], [1, 0.315]], T.team, { part: 'body', near: f.body + 1e-3, sharp: true });
  for (const x of [-0.26, 0.2]) v.hoop([x, 0, 0.7], [1, 0, 0], 0.31, C.snow, 0.045, { part: 'body', near: cloth + 1e-3 });
  scarf(v, add(f.chest, [0.16, 0, 0.18]), 0.2, v.near(f.head) - 0.02, { len: 0 });
  const h = visage(v, f.head, { fur: T.cream, s: 1.2, r: [0.23, 0.23, 0.2], cheeks: T.snow, snout: { len: 0.17, r: 0.08, fill: T.snow }, ears: { shape: 'point', len: 0.34, w: 0.13, out: 0.3, inner: C.teal }, eyes: { r: 0.055, white: C.teal, iris: C.nose, lid: '#cfdcea', brow: 0.5 } });
  for (const y of [1, -1]) v.blade(h.at(0.16, 0.14 * y, 0.1), h.at(0.02, 0.24 * y, 0.15), 0.035, [0.4, y, 0.4], T.aurora, { part: 'head', near: h.on([0.4, y, 0.4], 6), stroke: false });
  v.glow(h.at(0.46, 0, 0.12), 0.26, C.teal, { part: 'cast' });
  shard(v, h.at(0.36, 0, 0.12), [0.34, 0, 0.03], 0.09, { part: 'cast' });
  return groove(v, [{ part: 'head', at: f.chest, loose: 1.2 }, { part: 'tail', at: f.rump, loose: 4 }], { step: 0.4, hop: 0.07, sway: 1.8, eyes: 'head', force: 0.5, hidden: ['cast'], attack: [flash('cast', 0.75)] });
}

export const auroraFox = b.unit({
  name: 'Aurora Fox',
  desc: 'Paints the sky, then the enemy. Slows a crowd and learns to roll one of them into a snowball.',
  tier: 2, from: 'drill-yard', requires: ['great-hearth'], gas: 'high',
  supply: 1, hp: 75, armor: 0, speed: 3, sight: 9, size: 'medium', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 50 },
  weapons: [{ name: 'Frost Dart', fx: FX.ice, damage: 9, cooldown: 1.6, range: 5.5, targets: 'both', projectile: { speed: 15, look: 'icicle' } }],
  abilities: {
    chill: {
      name: 'Northern Lights', fx: FX.aurora, desc: 'Enemies in the light move and attack 35 % slower for 5 seconds.',
      target: 'point', range: 7, energy: 60, cooldown: 3, autocast: true,
      effect: area(2, 'enemies', status({ speed: -0.35, attackSpeed: -0.35 }, 5)),
    },
    snowball: {
      name: 'Snowball', fx: FX.snow, desc: 'Rolls one ground enemy up in snow. It can do nothing for 5 seconds.',
      target: 'enemy', range: 6, energy: 75, cooldown: 4, only: { ground: true }, research: 'snowball',
      effect: projectile(11, 'stone', status({ stun: true }, 5)),
    },
  },
  art: model(auroraFoxArt),
  sound: { attack: S.frost, death: S.sigh, ready: S.bark, ability: { chill: S.chime, snowball: S.frost } },
});

// --- Sled Mortar -------------------------------------------------------------------

function husky(v: View, at: V3, s: number, i: number): void {
  const f = beast(v, { fur: T.husky, at, s, hip: 0.44, len: 0.3, girth: 0.22, leg: 0.06, legs: T.cream, neck: [0.22, 0, 0.24], neckR: 0.14 });
  v.tube([f.rump, add(f.rump, [-0.2 * s, 0, 0.18 * s]), add(f.rump, [-0.04 * s, 0, 0.36 * s])], [0.08 * s, 0.11 * s, 0.05 * s], T.husky, { part: 'body' });
  v.hoop(add(f.chest, [0.02, 0, 0]), [1, 0, 0.3], 0.25 * s, 'team', 0.08 * s, { part: 'body', near: f.body + 1e-3 });
  const h = visage(v, f.head, { fur: T.husky, s, part: i ? 'dog-b' : 'dog-a', r: [0.2, 0.2, 0.18], snout: { len: 0.13, r: 0.1, fill: T.cream }, ears: { shape: 'point', len: 0.2, w: 0.1, out: 0.2 }, eyes: { r: 0.05, iris: C.sky } });
  v.blade(add(h.nose, [-0.02, 0.02, -0.07 * s]), add(h.nose, [0.04, 0.05, -0.24 * s]), 0.05 * s, [1, 0, 0.2], C.rose, { part: i ? 'dog-b' : 'dog-a', near: h.near + 1e-3, at: 0.7 });
}

function sledMortarArt(v: View): Clips {
  husky(v, [0.98, 0.3, 0], 0.78, 0);
  husky(v, [0.98, -0.3, 0], 0.78, 1);
  for (const y of [1, -1]) {
    v.curve([[0.86, 0.3 * y, 0.42], [0.4, 0.3 * y, 0.3], [0.06, 0.24 * y, 0.32]], T.wood[1], 0.03, { part: 'sled' });
    // runners curl up at the front
    v.tube([[-1.0, 0.36 * y, 0.05], [-0.3, 0.36 * y, 0.05], [0.16, 0.36 * y, 0.08], [0.3, 0.36 * y, 0.36]], [0.05, 0.05, 0.05, 0.035], T.wood, { part: 'sled' });
    v.line([-0.6, 0.36 * y, 0.08], [-0.6, 0.3 * y, 0.28], T.wood[1], 0.07, { part: 'sled' });
  }
  const bed = v.box([-0.44, 0, 0.32], [0.52, 0.36, 0.055], T.wood, { part: 'sled' });
  v.box([-0.44, 0, 0.41], [0.42, 0.3, 0.04], T.team, { part: 'sled', near: bed + 0.01 });
  // a fat brass mortar
  const [base, tip]: [V3, V3] = [[-0.72, 0, 0.46], [-0.08, 0, 1.12]];
  const barrel = v.near([-0.4, 0, 0.8]) + 0.12;
  v.mass([{ at: [-0.72, 0, 0.54], r: 0.26 }], T.brass, { part: 'gun', near: barrel - 1e-3 });
  v.cyl(base, tip, 0.21, T.brass, { part: 'gun', near: barrel, cap: '#1b2233' });
  for (const k of [0.42, 0.95]) v.hoop(add(base, mul([0.64, 0, 0.66], k)), [0.64, 0, 0.66], 0.225, 'team', 0.075, { part: 'gun', near: barrel + 1e-3 });
  v.mass([1, -1].map((y) => ({ at: [-0.86, y * 0.17, 0.5] as V3, r: 0.1 })), T.iron, { part: 'sled', near: v.near([-0.86, 0, 0.5]) });
  flash3(v, add(tip, [0.08, 0, 0.08]), 1.6);
  const p = 0.36;
  return {
    idle: [bob3(v, 'dog-a', 1.1, 0.025), bob3(v, 'dog-b', 1.3, 0.025), { part: 'body', period: 0.9, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.02 }, { t: 1, scale: 1 }] }, hide('flash')],
    move: [...trot3(v, p, 0.12), bob3(v, 'body', p / 2, 0.04), bob3(v, 'dog-a', p / 2, 0.05), bob3(v, 'dog-b', p / 2, 0.045), bob3(v, 'sled', 0.3, 0.015), bob3(v, 'gun', 0.3, 0.02), hide('flash')],
    attack: [recoil3(v, 'gun', 3, 0.24), recoil3(v, 'sled', 3, 0.1), flash('flash', 3), bob3(v, 'dog-a', 0.6, 0.03)],
    death: falls(v, ['body', 'dog-a', 'dog-b', 'sled', 'gun', 'legs-a', 'legs-b'], { hidden: ['flash'] }),
  };
}

export const sledMortar = b.unit({
  name: 'Sled Mortar',
  desc: 'Two good dogs and one bad cannon. Lobs shells over the front line at ground targets.',
  tier: 2, from: 'sled-works', requires: ['great-hearth'],
  supply: 2, hp: 120, armor: 0, speed: 2.4, sight: 9, size: 'large', attributes: ['mech'],
  weapons: [{ name: 'Snow Mortar', fx: FX.ice, damage: 30, cooldown: 3, range: 10.5, minRange: 3, targets: 'ground', bonus: { structure: 25 }, splash: { radius: 1.6, falloff: 'linear' }, projectile: { speed: 9, look: 'shell' } }],
  art: model(sledMortarArt),
  sound: { attack: S.mortar, death: S.crash, ready: S.bark },
});

// --- Puffin Scout ------------------------------------------------------------------

function puffinScoutArt(v: View): Clips {
  const body = v.mass([
    { at: [-0.18, 0, 0.78], r: [0.44, 0.34, 0.32], pitch: 10 },
    { at: [0.14, 0, 0.8], r: [0.34, 0.36, 0.34] },
  ], T.navy, { part: 'body' });
  if (v.sees([0.5, 0, -0.2]) > -0.7) v.mass([{ at: [0.16, 0, 0.7], r: [0.32, 0.3, 0.27] }], T.cream, { part: 'body', near: v.onto(body, [0.8, 0, -0.1], 2), outline: false });
  for (const y of [1, -1]) {
    v.blade([-0.52, 0.06 * y, 0.84], [-0.96, 0.18 * y, 0.86], 0.12, UP, T.navy, { part: 'body', at: 0.7 });
    v.blade([-0.1, 0.16 * y, 0.52], [-0.42, 0.2 * y, 0.36], 0.09, UP, T.beak, { part: 'body', at: 0.7 });
    const part = y > 0 ? 'wing-r' : 'wing-l';
    v.blade([0.06, 0.28 * y, 0.96], [-0.24, 1.36 * y, 1.1], 0.27, [0, -0.15 * y, 1], T.navy, { part, at: 0.42 });
    v.blade([0.04, 0.42 * y, 0.98], [-0.2, 1.16 * y, 1.09], 0.12, [0, -0.15 * y, 1], T.team, { part, at: 0.42, near: v.near([-0.09, 0.8 * y, 1.03]) + 1e-3 });
  }
  scarf(v, [0.28, 0, 0.98], 0.23, v.near([0.4, 0, 1.16]) - 0.03, { len: 0.62 });
  const f = visage(v, [0.42, 0, 1.18], { fur: T.navy, r: [0.26, 0.26, 0.25], cheeks: T.cream, eyes: { r: 0.05, white: C.snow, iris: C.nose, at: [0.19, 0.17, 0.02] } });
  // the famous beak, in stripes
  v.lathe(f.at(0.18, 0, -0.03), [0.32, 0, -0.06], [[0, 0.16], [0.4, 0.15], [1, 0.02]], T.beak, { part: 'head', near: f.on([1, 0, 0], 6) });
  v.hoop(f.at(0.26, 0, -0.04), [1, 0, -0.15], 0.15, C.lamp, 0.05, { part: 'head', near: f.on([1, 0, 0], 7) });
  v.hoop(f.at(0.2, 0, -0.03), [1, 0, -0.15], 0.155, '#54709c', 0.05, { part: 'head', near: f.on([1, 0, 0], 8) });
  // leather cap and goggles
  v.lathe(f.at(-0.05, 0, 0.04), [-0.03, 0, 0.24], [[0, 0.28], [0.6, 0.24], [1, 0.06]], T.wood, { part: 'head', near: f.near + 3e-3 });
  for (const y of [1, -1]) v.disc(f.at(0.17, 0.1 * y, 0.17), [0.8, 0.35 * y, 0.5], 0.085, C.sky, { part: 'head', near: f.on([0.8, 0.35 * y, 0.5], 40), stroke: T.brass[1], width: 0.035 });
  const flap = (period: number, a: number) => wings3(v, [0.06, 0.28, 0.96], [-0.24, 1.36, 1.1], period, a);
  return driftClips(v, ['body', 'head', 'scarf'], { period: 0.8, up: 0.05, parts: ['wing-r', 'wing-l'], idle: [...flap(0.34, 26), sway('scarf', 0.6, 8)], move: [...flap(0.2, 32), sway('scarf', 0.3, 12)], attack: [...flap(0.24, 30), recoil3(v, 'head', 1, -0.12)] });
}

export const puffinScout = b.unit({
  name: 'Puffin Scout',
  desc: 'Goggles down, scarf out. Spots what is hidden and pecks at anything that flies.',
  tier: 2, from: 'sled-works', requires: ['great-hearth'], gas: 'low',
  air: true, supply: 1, hp: 90, armor: 0, speed: 4.2, sight: 12, size: 'small', attributes: ['light', 'bio'], detector: true,
  weapons: [{ name: 'Snap', fx: FX.snow, damage: 9, cooldown: 1, range: 4, targets: 'air', projectile: { speed: 18, look: 'icicle' } }],
  art: model(puffinScoutArt),
  sound: { attack: S.squawk, death: S.sigh, ready: S.squawk },
});

`;export{e as default};
