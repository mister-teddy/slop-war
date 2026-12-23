// The garden, modelled in 3D and drawn once from the south: fat petals, big leaves, clay and wood.
import { radialGradient, type Clips, type Track } from '@slopwar/api';
import { b } from './ids.ts';
import { TAU, UP, add, mul, puffs, pulse, steam, sway, throb, unit, type Fill, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from './art.ts';
import { bed, face, picture, pot } from './model.ts';

// --- Great Tulip -------------------------------------------------------------------

/** The great tulip in its three ages: a bud, half open, wide open. */
function tulip(v: View, age: 1 | 2 | 3): Clips {
  bed(v, 1, 0.22);
  const open = [0, 0.5, 1][age - 1]!;
  if (age > 1) for (const k of age === 3 ? [-1, 1] : [1]) {
    v.tube([[0.5 * k, 0.1, 0.2], [0.74 * k, 0.12, 0.6], [0.8 * k, 0.12, 0.92]], [0.06, 0.055, 0.05], T.stem, { near: 6, part: k > 0 ? 'small-r' : 'small-l' });
    v.lathe([0.8 * k, 0.12, 0.86], [0.02 * k, 0, 0.42], [[0, 0.07], [0.35, 0.19], [0.8, 0.16], [1, 0.05]], T.team, { near: 6.1, part: k > 0 ? 'small-r' : 'small-l' });
  }
  for (const k of [1, -1]) {
    v.blade([0.16 * k, -0.1, 0.2], [0.98 * k, -0.2, 1.04], 0.26, [0.3 * -k, 1, 0.5], T.leaf, { near: 0, vein: C.lime, bend: [0.16 * k, 0, 0.1], part: 'leaves' });
    v.blade([0.1 * k, 0.24, 0.2], [0.8 * k, 0.4, 0.62], 0.22, [0.3 * -k, 1, 0.8], T.leaf, { near: 7, vein: C.lime, bend: [0.1 * k, 0, 0.12], part: 'leaves' });
  }
  v.tube([[0, 0, 0.16], [0, 0, 0.5], [0, 0, 0.82]], [0.2, 0.16, 0.2], T.stem, { near: 1 });
  const [z, h] = [0.74, 1.2 - open * 0.2];
  const petal = (g: number, near: number, lean: number, w: number, fill: Fill = T.team): void => {
    const [c, s] = [Math.cos(g), Math.sin(g)];
    v.blade([c * 0.12, s * 0.12, z], [c * lean, s * lean, z + h], w, [c * 0.5, 1, 0.2], fill, { near, part: 'body', at: 0.5, bend: [c * 0.3, s * 0.2, 0], vein: '#ffffff70' });
  };
  for (const g of [-2.36, -0.78, -1.57]) petal(g, 2 + Math.abs(g + 1.57) * -0.1, 0.12 + open * 0.86, 0.4);
  if (age === 1) v.lathe([0, 0, z - 0.02], [0, 0, h + 0.04], [[0, 0.14], [0.35, 0.5], [0.75, 0.36], [1, 0.04]], T.team, { near: 2.5, part: 'body' });
  else {
    // what it was keeping warm
    const heart: V3 = [0, 0, z + 0.44 + open * 0.2];
    v.glow(heart, 0.62 + open * 0.26, C.sun, { near: 1.5, part: 'light' });
    const n = age === 3 ? 9 : 6;
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1) - 0.5) * (0.5 + open * 0.44);
      const top: V3 = [x, 0.05, heart[2] + 0.34 - x * x * 0.9 + (i % 2) * 0.09];
      v.line([x * 0.3, 0, z + 0.1], top, C.sun, 0.045, { near: 2.6, part: 'body' });
      v.mass([{ at: top, r: 0.075 + open * 0.02 }], T.honey, { near: 2.7 + (i % 2) * 0.01, part: 'body' });
    }
    v.mass([{ at: [0, 0.1, z + 0.32], r: [0.3 + open * 0.1, 0.3, 0.32] }], T.honey, { near: 2.8, part: 'body' });
  }
  for (const g of [2.5, 0.64]) petal(g, 3, 0.16 + open * 0.8, 0.4 - open * 0.04);
  if (age === 1) petal(1.57, 3.1, 0.05, 0.36);
  else v.blade([0, 0.2, z - 0.04], [0, 0.5, z + 0.62 - open * 0.12], 0.4, [0, 1, 0.3], T.team, { near: 3.1, part: 'body', at: 0.45, vein: '#ffffff70' });
  return { idle: [grow(v, 'body', 3.4, 1.6), grow(v, 'small-r', 2.6, 5, 0, [0.5, 0.1, 0.2]), grow(v, 'small-l', 2.9, 5, 0.3, [-0.5, 0.1, 0.2]), throb('light', 1.7, 1.12), sway('leaves', 3.4, 1), sway('grass', 2.2, 2)].filter(({ part }) => part === 'body' || part === 'leaves' || part === 'grass' || (part === 'light' ? age > 1 : part === 'small-r' ? age > 1 : age === 3)) };
}
/** Something rooted at `at`, breathing and swaying in the wind. */
const grow = (v: View, part: string, period: number, a: number, late = 0, at: V3 = [0, 0, 0.16]): Track => v.dance(part, at, period, [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875].map((t) => ({ t, turn: a * Math.sin(TAU * (t - late)), stretch: 1 + 0.02 * Math.cos(2 * TAU * (t - late)) })));
const sunbloomHeartArt = (v: View): Clips => tulip(v, 1);

export const sunbloomHeart = b.building({
  name: 'Great Tulip',
  desc: 'Still a bud. Trains Daisies, and moss spreads around it for everything else to grow on.',
  role: 'townhall',
  footprint: 'large', hp: 1500, armor: 1, spread: 11,
  trains: ['sproutling'],
  art: picture(sunbloomHeartArt),
  sound: { ready: S.boing, death: S.yawn },
});

// --- Open Tulip --------------------------------------------------------------------

const elderSunbloomArt = (v: View): Clips => tulip(v, 2);

export const elderSunbloom = b.building({
  name: 'Open Tulip',
  desc: 'Morning. Spreads moss further and unlocks tier 2.',
  role: 'tech', upgradeOf: 'sunbloom-heart',
  techLevel: 2, footprint: 'large', hp: 2000, armor: 1, spread: 13,
  art: picture(elderSunbloomArt),
  sound: { ready: S.bell, death: S.yawn },
});

// --- Royal Tulip -------------------------------------------------------------------

const solsticeCrownArt = (v: View): Clips => tulip(v, 3);

export const solsticeCrown = b.building({
  name: 'Royal Tulip',
  desc: 'In full bloom, and it knows. Unlocks tier 3 and the Snowbell Sling.',
  role: 'tech', upgradeOf: 'elder-sunbloom',
  techLevel: 3, footprint: 'large', hp: 2500, armor: 2, spread: 14,
  art: picture(solsticeCrownArt),
  sound: { ready: S.bell, death: S.yawn },
});

// --- Glow Bulb ---------------------------------------------------------------------

function sunbulbArt(v: View): Clips {
  bed(v, 0.62, 0.18);
  for (const k of [1, -1]) v.blade([0.06 * k, 0.1, 0.16], [0.6 * k, 0.2, 0.62], 0.19, [0.3 * -k, 1, 0.6], T.leaf, { near: 3, vein: C.lime, bend: [0.08 * k, 0, 0.1], part: 'leaves' });
  v.tube([[-0.06, 0, 0.14], [-0.24, 0, 0.8], [-0.12, 0, 1.36], [0.16, 0, 1.5]], [0.085, 0.075, 0.06, 0.05], T.stem, { near: 1 });
  // a bell of light, nodding
  const at: V3 = [0.22, 0, 1.0];
  v.glow(at, 0.7, C.sun, { near: 0.5, part: 'light' });
  v.lathe([0.2, 0, 1.6], [0.02, 0, -0.46], [[0, 0.1], [0.35, 0.36], [0.8, 0.44], [1, 0.58]], T.team, { near: 2, part: 'body' });
  for (const [x, w] of [[-0.34, 0.17], [0.03, 0.18], [0.41, 0.18], [0.78, 0.17]] as const) v.blade([x * 0.8 + 0.04, 0.3, 1.28], [x, 0.42, 0.94], w, [0, 1, 0.2], T.team, { near: 2.1, part: 'body', vein: '#ffffff70' });
  v.mass([{ at: [0.22, 0.3, 0.92], r: [0.3, 0.28, 0.34] }], T.honey, { near: 2.2, part: 'body' });
  v.disc([0.12, 0.56, 1.06], [0, 1, 0.2], 0.09, C.white, { near: 2.3, part: 'body' });
  return { idle: [grow(v, 'body', 2.4, 7, 0, [0.18, 0, 1.5]), { ...throb('light', 2.4, 1.14) }, sway('leaves', 2.8, 2), sway('grass', 2.2, 2)] };
}

export const sunbulb = b.building({
  name: 'Glow Bulb',
  desc: 'Provides supply. Moss creeps outward in its light.',
  role: 'supply',
  footprint: 'small', hp: 400, armor: 0, spread: 7,
  art: picture(sunbulbArt),
  sound: { ready: S.bell, death: S.plop },
});

// --- Nectar Well -------------------------------------------------------------------

function nectarWellArt(v: View): Clips {
  bed(v, 0.96, 0.18);
  for (const [k, x] of [[1, 0.9], [-1, 0.94]] as const) v.blade([0.3 * k, -0.2, 0.2], [x * k, -0.3, 1.02], 0.2, [0.2 * -k, 1, 0.4], T.leaf, { near: 0, vein: C.lime, part: 'leaves' });
  // a pitcher with a lid, and it breathes
  v.blade([0, -0.5, 1.0], [0.06, -0.62, 1.96], 0.46, [0, 1, 0.2], T.team, { near: 1, part: 'lid', at: 0.6, vein: '#ffffff70' });
  v.lathe([0, 0, 0.14], [0, 0, 1.0], [[0, 0.44], [0.3, 0.66], [0.75, 0.56], [1, 0.68]], T.team, { near: 2, part: 'body' });
  for (const x of [-0.36, 0, 0.36]) v.curve([[x * 0.8, 0.5, 0.26], [x * 1.25, 0.62, 0.5], [x, 0.56, 0.98]], '#ffffff50', 0.04, { near: 2.1, part: 'body' });
  const [x, y] = v.at([0, 0, 1.16]);
  v.disc([0, 0, 1.16], UP, 0.72, T.leaf[0], { near: 2.2, part: 'body', stroke: C.ink, width: 0.035 });
  v.disc([0, 0, 1.17], UP, 0.54, radialGradient(x, y, 0.54, ['#e6ffb0', '#3f9a2c']), { near: 2.3, part: 'body', stroke: C.ink, width: 0.025 });
  v.paint(2.5, puffs(x, y - 0.08, 3, 'gas', 0.15).map((s) => ({ ...s, fill: '#d6f77ac0' })));
  for (const [k, px] of [[0, -0.7], [1, 0.72]] as const) {
    v.tube([[px * 0.6, 0.5, 0.2], [px, 0.56, 0.34], [px * 1.1, 0.5, 0.62]], [0.05, 0.045, 0.03], T.stem, { near: 4 });
    v.mass([{ at: [px * 1.1, 0.5, 0.66], r: 0.1 }], k ? T.honey : T.radish, { near: 4.1 });
  }
  return { idle: [grow(v, 'body', 2.6, 1), grow(v, 'lid', 2.6, 6, 0.1, [0, -0.5, 1]), ...steam(3, 2.4, [0.08, -0.5], 'gas'), sway('leaves', 3, 1.4), sway('grass', 2.2, 2)] };
}

export const nectarWell = b.building({
  name: 'Nectar Well',
  desc: 'A pitcher plant with its roots in a vent. Mind the fumes.',
  role: 'gas',
  footprint: 'medium', hp: 600, armor: 1,
  art: picture(nectarWellArt),
  sound: { ready: S.splash, death: S.plop },
});

// --- Potting Shed ------------------------------------------------------------------

function pottingGroveArt(v: View): Clips {
  bed(v, 1, 0.18);
  // a giant pot, upside down, with a door cut in it
  v.lathe([0, -0.1, 0.16], [0, 0, 0.22], [[0, 0.86], [1, 0.84]], T.team, { near: 1, sharp: true });
  v.lathe([0, -0.1, 0.36], [0, 0, 1.0], [[0, 0.76], [1, 0.52]], T.clay, { near: 1.1, sharp: true });
  v.disc([0, -0.1, 1.36], UP, 0.52, T.clay[0], { near: 1.2, stroke: C.ink, width: 0.03 });
  v.lathe([0, -0.1, 0.8], [0, 0, 0.2], [[0, 0.67], [1, 0.62]], T.team, { near: 1.25, sharp: true });
  // somebody left a sprout in the hole on top
  v.disc([0, -0.1, 1.38], UP, 0.2, C.soil, { near: 1.3, stroke: C.ink, width: 0.025 });
  v.tube([[0, -0.1, 1.36], [0.03, -0.1, 1.6], [0, -0.1, 1.78]], [0.06, 0.05, 0.045], T.stem, { near: 1.4, part: 'sprout' });
  for (const k of [1, -1]) v.blade([0, -0.1, 1.76], [0.5 * k, -0.1, 2.06], 0.17, [0.4 * -k, 0.6, 1], T.leaf, { near: 1.5, vein: C.lime, part: 'sprout' });
  v.lathe([-0.14, 0.66, 0.16], [0, 0, 0.62], [[0, 0.22], [0.6, 0.22], [0.85, 0.16], [1, 0.05]], T.wood, { near: 2 });
  v.disc([-0.02, 0.86, 0.44], [0, 1, 0], 0.04, C.sun, { near: 2.1, stroke: C.ink, width: 0.018 });
  v.disc([0.36, 0.56, 0.64], [0.4, 1, 0], 0.13, C.sun, { near: 2.1, stroke: C.ink, width: 0.04, part: 'window' });
  // the next ones, still very young
  const young = (x: number, y: number, r: number, near: number, part: string): void => {
    pot(v, [x, y, 0.12], r, r * 1.3, near, T.clay);
    const z = 0.12 + r * 1.35;
    const head = v.mass([{ at: [x, y, z + r * 0.7], r: r * 0.8 }], T.stem, { near: near + 0.1, part });
    for (const k of [1, -1]) {
      v.disc([x + k * r * 0.34, y + r * 0.7, z + r * 0.85], [0, 1, 0.2], r * 0.26, C.white, { near: head + 0.01, part, stroke: C.ink, width: 0.018 });
      v.disc([x + k * r * 0.3, y + r * 0.8, z + r * 0.85], [0, 1, 0.2], r * 0.12, C.black, { near: head + 0.02, part });
      v.blade([x, y, z + r * 1.4], [x + k * r * 0.9, y, z + r * 2.0], r * 0.32, [0.4 * -k, 0.6, 1], T.leaf, { near: head + 0.03, part });
    }
  };
  young(-0.72, 0.5, 0.2, 5, 'baby-a');
  young(0.68, 0.56, 0.23, 5, 'baby-b');
  return { idle: [grow(v, 'sprout', 2.6, 6, 0, [0, -0.1, 1.38]), grow(v, 'baby-a', 1.3, 8, 0, [-0.72, 0.5, 0.36]), grow(v, 'baby-b', 1.6, 8, 0.3, [0.68, 0.56, 0.4]), pulse('window', 3, 0.7), sway('grass', 2.2, 2)] };
}

export const pottingGrove = b.building({
  name: 'Potting Shed',
  desc: 'One very big pot, upside down. Raises every plant that walks, and researches upgrades.',
  role: 'production',
  footprint: 'medium', hp: 1100, armor: 1,
  trains: ['tumblepea', 'blastberry', 'shellnut', 'reedpaw', 'dreamcap', 'glowgourd', 'snapmaw', 'duskcap', 'maize-mortar'],
  art: picture(pottingGroveArt),
  sound: { ready: S.creak, death: S.crack },
});

// --- Trumpet Vine ------------------------------------------------------------------

function podspitterArt(v: View): Clips {
  bed(v, 0.64, 0.18);
  // it climbed the fence, and then it kept going
  for (const x of [-0.34, 0, 0.34]) v.box([x, -0.16, 0.56], [0.055, 0.03, 0.46], T.wood, { near: 0 });
  for (const z of [0.42, 0.78]) v.box([0, -0.12, z], [0.5, 0.03, 0.05], T.wood, { near: 0.1 });
  v.tube([[-0.3, 0.06, 0.14], [0.26, 0.06, 0.42], [-0.22, 0.06, 0.76], [0.06, 0.04, 1.12]], [0.1, 0.09, 0.08, 0.08], T.stem, { near: 1 });
  for (const [x, z, k] of [[0.28, 0.44, 1], [-0.26, 0.74, -1]] as const) v.blade([x, 0.1, z], [x + 0.4 * k, 0.16, z + 0.12], 0.15, [0, 0.8, 0.8], T.leaf, { near: 1.2, vein: C.lime, part: 'leaves' });
  const horn = (at: V3, n: V3, r: number, near: number, part: string, peek: boolean): void => {
    const a = unit(n);
    v.lathe(add(at, mul(a, -r * 1.7)), mul(a, r * 1.7), [[0, r * 0.26], [0.5, r * 0.42], [0.8, r * 0.7], [1, r]], T.team, { near, part });
    for (let i = 0; i < 6; i++) {
      const g = (i / 6) * TAU + 0.3;
      const u: V3 = [Math.cos(g), -Math.sin(g) * a[2], Math.sin(g) * a[1]];
      v.blade(add(at, mul(u, r * 0.5)), add(at, mul(u, r * 1.28)), r * 0.78, a, T.team, { near: near + 0.01, part });
    }
    v.disc(at, a, r * 0.86, '#fff3a8', { near: near + 0.02, part, stroke: C.ink, width: 0.025 });
    v.disc(at, a, r * 0.6, C.mouth, { near: near + 0.03, part });
    // somebody is looking out
    if (peek) for (const k of [1, -1]) {
      v.disc(add(at, [k * r * 0.23, 0.02, r * 0.1]), a, r * 0.19, C.white, { near: near + 0.04, part });
      v.disc(add(at, [k * r * 0.2, 0.04, r * 0.1]), a, r * 0.09, C.black, { near: near + 0.05, part });
    }
  };
  horn([-0.42, 0.3, 1.2], [-0.5, 1, 0.3], 0.17, 2, 'bud', false);
  horn([0.24, 0.5, 1.4], [0.55, 1, 0.12], 0.34, 3, 'horn', true);
  return { idle: [grow(v, 'horn', 2.2, 5, 0, [0.06, 0.04, 1.12]), grow(v, 'bud', 1.8, 8, 0.2, [-0.2, 0.06, 1.0]), sway('leaves', 2.4, 3), sway('grass', 2.2, 2)], attack: [v.dance('horn', [0.06, 0.04, 1.12], 0.6, [{ t: 0 }, { t: 0.2, stretch: 0.8 }, { t: 0.32, stretch: 1.25, move: [0, 0.08, 0] }, { t: 0.52, stretch: 0.94 }, { t: 0.76 }]), throb('bud', 0.6, 1.15)] };
}

export const podspitter = b.building({
  name: 'Trumpet Vine',
  desc: 'Somebody lives in there, and has excellent aim. Shoots ground and air.',
  role: 'defense',
  footprint: 'small', hp: 500, armor: 1,
  weapons: [{ name: 'Seed Toot', fx: FX.sun, damage: 17, cooldown: 1.15, range: 7.5, targets: 'both', projectile: { speed: 17, look: 'orb' } }],
  art: picture(podspitterArt),
  sound: { attack: S.toot, ready: S.toot, death: S.plop },
});

// --- Frosty Mint -------------------------------------------------------------------

function frostpodArt(v: View): Clips {
  bed(v, 0.64, 0.18);
  const c: V3 = [0, 0, 0.7];
  v.glow(c, 0.95, C.sky, { near: 0, part: 'light' });
  // mint leaves in crossed pairs, rimmed with frost
  for (const [z, len, near, list] of [[0.2, 0.82, 1, [-2.6, -0.54, 0.5, 2.64]], [0.42, 0.62, 2, [-3.14, 0, 1.57, -1.57]], [0.66, 0.42, 3, [-2.5, -0.64, 0.64, 2.5]]] as const) for (const g of list) {
    const [x, y] = [Math.cos(g), Math.sin(g)];
    v.blade([x * 0.06, y * 0.06, z], [x * len, y * len, z + 0.24], len * 0.38, [x * -0.4, 0.4 + y * 0.2, 1], near === 2 ? T.leaf : T.team, { near: near + y * 0.3, part: near === 3 ? 'body' : 'leaves', stroke: near === 2 ? C.ink : C.ink, vein: C.frost });
    v.disc([x * len * 0.94, y * len * 0.94, z + 0.25], [0, 0.6, 1], 0.05, C.white, { near: near + y * 0.3 + 0.01, part: near === 3 ? 'body' : 'leaves' });
  }
  const host = v.mass([{ at: [0, 0.06, 1.0], r: [0.34, 0.32, 0.34] }], T.sky, { near: 4, part: 'body' });
  v.mass([{ at: [0, 0.02, 1.27], r: [0.3, 0.28, 0.13] }, { at: [0.1, 0.02, 1.4], r: [0.14, 0.14, 0.12] }], ['#ffffff', '#cfe9ff'], { near: host + 0.02, part: 'body' });
  face(v, host + 0.03, [0, 0.36, 1.02], 0.1, 0.13, { part: 'body', n: [0, 1, 0.15], iris: '#3f7fe0', lid: 0.6, cheeks: true });
  const [x, y] = v.at([0, 0.4, 0.86]);
  v.paint(5, puffs(x, y + 0.02, 3, 'breath', 0.09).map((s) => ({ ...s, fill: '#ffffffb0' })));
  return { idle: [grow(v, 'body', 2.8, 3), sway('leaves', 3.2, 1.5), throb('light', 2.8, 1.1), ...steam(3, 2.6, [0.3, 0.12], 'breath')], attack: [v.dance('body', [0, 0, 0.3], 0.8, [{ t: 0 }, { t: 0.2, stretch: 1.14 }, { t: 0.34, stretch: 0.84 }, { t: 0.6, stretch: 1.04 }, { t: 0.8 }]), ...steam(3, 0.7, [0.6, 0.2], 'breath')] };
}

export const frostpod = b.building({
  name: 'Frosty Mint',
  desc: 'Costs only gas. Its breath slows ground and air.',
  role: 'defense', gas: 'only',
  footprint: 'small', hp: 420, armor: 1,
  weapons: [{ name: 'Fresh Breath', fx: FX.mint, damage: 11, cooldown: 1.2, range: 7.5, targets: 'both', slow: { amount: 0.35, duration: 2.5 }, projectile: { speed: 16, look: 'bubble' } }],
  art: picture(frostpodArt),
  sound: { attack: S.frost, ready: S.frost, death: S.plop },
});

// --- Hollow Stump ------------------------------------------------------------------

function ironnutArt(v: View): Clips {
  bed(v, 0.66, 0.14);
  for (const [x, y] of [[-0.62, 0.34], [0.64, 0.3], [-0.24, 0.6], [0.3, 0.6]] as const) v.tube([[x * 0.6, y * 0.6, 0.4], [x * 0.9, y * 0.95, 0.2], [x * 1.12, y * 1.15, 0.03]], [0.15, 0.12, 0.05], T.bark, { near: 0.5 });
  v.lathe([0, 0, 0.08], [0, 0, 1.0], [[0, 0.62], [0.3, 0.54], [0.8, 0.52], [1, 0.57]], T.bark, { near: 1 });
  for (const [x, a, b] of [[-0.4, 0.3, 0.9], [0.42, 0.24, 0.7], [-0.3, 0.2, 0.36]] as const) v.line([x, 0.4, a], [x * 0.97, 0.4, b], T.bark[1], 0.035, { near: 1.1 });
  v.disc([0, 0, 1.08], UP, 0.58, T.wood[0], { near: 2, stroke: C.ink, width: 0.035 });
  for (const r of [0.42, 0.27, 0.12]) v.disc([0, 0, 1.08], UP, r, '#ffffff00', { near: 2.1, stroke: T.wood[1], width: 0.03 });
  // shelves of fungus over the way in
  for (const [x, z, r] of [[-0.42, 0.86, 0.26], [0.46, 0.7, 0.24], [0.02, 0.98, 0.3]] as const) v.lathe([x, 0.44, z], [0, 0, 0.14], [[0, r], [0.5, r * 0.8], [1, r * 0.2]], T.team, { near: 3 });
  v.lathe([0.02, 0.5, 0.1], [0, 0, 0.62], [[0, 0.24], [0.6, 0.24], [0.88, 0.16], [1, 0.03]], [C.black, C.black], { near: 2.6 });
  for (const [i, [x, z, r]] of ([[-0.07, 0.42, 0.062], [0.11, 0.42, 0.062], [-0.4, 0.58, 0.045], [0.44, 0.44, 0.045]] as const).entries()) {
    if (i > 1) v.disc([x, 0.5, z], [0, 1, 0], 0.12, C.black, { near: 2.7, stroke: T.bark[1], width: 0.03 });
    v.disc([x, 0.56, z], [0, 1, 0], r, C.white, { near: 2.8, part: i % 2 ? 'eyes-a' : 'eyes-b' });
    v.disc([x, 0.58, z], [0, 1, 0], r * 0.5, C.black, { near: 2.9, part: i % 2 ? 'eyes-a' : 'eyes-b' });
  }
  v.tube([[0.3, -0.1, 1.06], [0.36, -0.1, 1.3], [0.32, -0.1, 1.44]], [0.045, 0.04, 0.035], T.stem, { near: 3.5, part: 'sprout' });
  for (const k of [1, -1]) v.blade([0.32, -0.1, 1.42], [0.32 + 0.3 * k, -0.1, 1.6], 0.11, [0.4 * -k, 0.6, 1], T.team, { near: 3.6, part: 'sprout' });
  const peek = (part: string, period: number, x: number): Track => ({ part, period, keys: [{ t: 0, dx: -x }, { t: 0.4, dx: x }, { t: 0.7, dx: x }, { t: 1, dx: -x }] });
  return { idle: [grow(v, 'sprout', 2.2, 8, 0, [0.3, -0.1, 1.06]), peek('eyes-a', 3.4, 0.015), peek('eyes-b', 3.4, 0.015), sway('grass', 2.2, 2)], attack: [throb('eyes-a', 0.5, 1.2), throb('eyes-b', 0.5, 1.2)] };
}

export const ironnut = b.building({
  name: 'Hollow Stump',
  desc: 'Thick bark and room for 4. Plants inside can shoot out.',
  role: 'defense',
  footprint: 'small', hp: 780, armor: 3, cargo: 4,
  art: picture(ironnutArt),
  sound: { ready: S.creak, death: S.crack },
});

// --- Snowbell Sling ----------------------------------------------------------------

function frostmelonArt(v: View): Clips {
  bed(v, 0.96, 0.18);
  for (const k of [1, -1]) v.tube([[0.56 * k, 0.2, 0.12], [0.44 * k, 0.1, 0.66], [0.16 * k, 0, 1.04]], [0.13, 0.12, 0.1], T.wood, { near: 1 });
  v.cyl([-0.4, 0.04, 0.94], [0.4, 0.04, 0.94], 0.1, T.wood, { near: 2 });
  for (const k of [-0.2, 0, 0.2]) v.hoop([k, 0.04, 0.94], [1, 0, 0], 0.11, C.lime, 0.05, { near: 2.1 });
  // a young tree bent back, with a snowbell on the end
  const cup: V3 = [-0.72, 0, 1.6];
  v.tube([[0.5, 0, 0.42], [0.1, 0, 1.0], [-0.3, 0, 1.42], cup], [0.12, 0.11, 0.09, 0.07], T.stem, { near: 3, part: 'arm' });
  v.mass([{ at: [0.6, 0, 0.36], r: [0.28, 0.26, 0.28] }], T.stone, { near: 3.1, part: 'arm' });
  v.glow(add(cup, [0, 0, 0.3]), 0.5, C.sky, { near: 3.2, part: 'arm' });
  v.mass([{ at: add(cup, [0, 0, 0.26]), r: 0.31 }], T.sky, { near: 3.3, part: 'arm' });
  for (const [x, z, r] of [[-0.1, 0.4, 0.06], [0.12, 0.3, 0.04]] as const) v.disc(add(cup, [x, 0.28, z]), [0, 1, 0.3], r, C.white, { near: 3.35, part: 'arm' });
  for (const [x, w] of [[-0.3, 0.17], [0, 0.2], [0.3, 0.17]] as const) v.blade(add(cup, [x * 0.2, 0.1, -0.08]), add(cup, [x * 1.35, 0.3, 0.36 - Math.abs(x) * 0.2]), w, [x, 1, 0.1], T.team, { near: 3.4, part: 'arm', vein: '#ffffff70' });
  // more where that came from
  for (const [x, y, r] of [[0.56, 0.62, 0.17], [0.28, 0.72, 0.15], [0.44, 0.7, 0.13]] as const) v.mass([{ at: [x, y, r === 0.13 ? 0.44 : 0.24], r }], T.sky, { near: 5 + (r === 0.13 ? 0.1 : 0) });
  for (const [k, z] of [[-1, 0.6], [1, 0.62]] as const) v.blade([0.4 * k, 0.2, 0.3], [0.92 * k, 0.28, z + 0.1], 0.2, [0.2 * -k, 1, 0.6], T.team, { near: 2.5, vein: '#ffffff70', part: 'leaves' });
  const hinge: V3 = [0, 0.04, 0.94];
  return { idle: [grow(v, 'arm', 2.8, 2.5, 0, hinge), sway('leaves', 3, 2), sway('grass', 2.2, 2)], attack: [v.dance('arm', hinge, 1.4, [{ t: 0 }, { t: 0.1, turn: -10 }, { t: 0.2, turn: 74 }, { t: 0.3, turn: 58 }, { t: 0.7, turn: -4 }, { t: 0.85 }])] };
}

export const frostmelon = b.building({
  name: 'Snowbell Sling',
  desc: 'Hurls frozen bells 10 tiles. They shatter, and whoever stands near is slowed.',
  role: 'defense', requires: ['solstice-crown'],
  footprint: 'medium', hp: 820, armor: 2,
  weapons: [{ name: 'Frozen Bell', fx: FX.mint, damage: 46, cooldown: 2.2, range: 10, minRange: 2, targets: 'ground', bonus: { armored: 14 }, splash: { radius: 1.8, falloff: 'linear' }, slow: { amount: 0.45, duration: 3 }, projectile: { speed: 11, look: 'shell' } }],
  art: picture(frostmelonArt),
  sound: { attack: S.sling, ready: S.frost, death: S.creak },
});

// --- Sun Rose ----------------------------------------------------------------------

function emberstumpArt(v: View): Clips {
  bed(v, 0.62, 0.18);
  v.tube([[0, 0, 0.14], [0.08, 0, 0.44], [0, 0, 0.8]], [0.1, 0.085, 0.09], T.stem, { near: 1 });
  for (const k of [1, -1]) {
    v.blade([0.04 * k, 0.04, 0.3], [0.62 * k, 0.1, 0.62], 0.19, [0.3 * -k, 1, 0.7], T.leaf, { near: 1.2, vein: C.lime, part: 'leaves' });
    v.lathe([0.06 * k, 0.06, 0.5], [0.15 * k, 0, 0.07], [[0, 0.05], [1, 0.004]], T.radish, { near: 1.3, width: 0.018 });
  }
  const at: V3 = [0, 0.04, 1.14];
  v.glow(at, 0.82, '#ff9a3c', { near: 0.5, part: 'light' });
  const n: V3 = [0, 1, 0.5];
  for (const [r, k, turn, near] of [[0.66, 5, 0.25, 2], [0.5, 5, 0.75, 2.2], [0.3, 3, 0.25, 2.4]] as const) for (let i = 0; i < k; i++) {
    const g = ((i + turn) / k) * TAU;
    const u: V3 = [Math.cos(g), -Math.sin(g) * 0.45, Math.sin(g) * 0.9];
    v.blade(add(at, mul(u, r * 0.1)), add(at, mul(u, r)), r * 0.86, n, near === 2.4 ? T.ember : T.team, { near: near + i * 0.01, part: 'body', at: 0.62 });
  }
  v.mass([{ at: add(at, [0, 0.12, 0.04]), r: 0.13 }], T.honey, { near: 2.6, part: 'body' });
  const [x, y] = v.at(at);
  for (const [i, dx] of [-0.34, 0.06, 0.4].entries()) v.paint(3, [{ part: `spark${i}`, shape: 'circle', x: x + dx, y: y - 0.2, r: 0.04, fill: C.sun }]);
  return { idle: [grow(v, 'body', 2.4, 4), throb('light', 1.4, 1.15), sway('leaves', 2.8, 2), ...[0, 1, 2].map((i): Track => ({ part: `spark${i}`, period: 1.6 + i * 0.4, keys: [{ t: 0, dy: 0.1, alpha: 0 }, { t: 0.25, alpha: 1, dy: 0 }, { t: 0.9, dy: -0.45, dx: 0.06, alpha: 0 }, { t: 1, dy: 0.1, alpha: 0 }] }))] };
}

export const emberstump = b.building({
  name: 'Sun Rose',
  desc: 'Keeps a little sun in its heart. Plants beside it deal 20 % more damage.',
  role: 'utility',
  footprint: 'small', hp: 550, armor: 1,
  aura: { radius: 4, affects: 'allies', status: { damage: 0.2 }, only: { attributes: ['bio'] } },
  art: picture(emberstumpArt),
  sound: { ready: S.flare, death: S.plop },
});
