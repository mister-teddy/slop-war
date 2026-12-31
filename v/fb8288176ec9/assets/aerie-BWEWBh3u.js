const e=`// Aerie flyers: a balloon with a nurse, a flapping plane, a moon bear on a cape of night sky, a cub under a kite
// with its jar of bees, and the flagship.
import { blink as jump, damage, delay, heal, mode, status, type Clips, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import { UP, add, along, drift, flash, flash3, groove, lunge3, model, mul, pulse, sub, throb, wings3, type Tones, type V3, type View } from '@slopwar/api/kit';
import { C, FX, KIND, S, T } from '../art.ts';
import { aviator, bearHead, bee } from '../model.ts';

// --- Ambulloon ---------------------------------------------------------------------

function ambulloonArt(v: View): Clips {
  // the balloon: a bear's head full of hot air
  const h = bearHead(v, [-0.06, 0, 1.62], { kind: { fur: T.team, muzzle: T.canvas }, s: 1.66, part: 'body', lift: 0 });
  for (const y of [0.42, -0.42]) if (v.sees(h.way([-0.2, y * 1.6, 1])) > 0) v.curve([h.at(0.2, y * 0.28, 0.24), h.at(0, y * 0.4, 0.29), h.at(-0.24, y * 0.44, 0.16)], T.canvas[0], 0.08, { part: 'body', near: h.on([0, y, 1], 1) });
  const neck = v.lathe([-0.02, 0, 0.98], [0, 0, 0.24], [[0, 0.17], [0.5, 0.2], [1, 0.3]], T.canvas, { part: 'body', near: h.near - 0.1 });
  v.hoop([-0.02, 0, 1.0], UP, 0.18, v.ink, 0.09, { part: 'body', near: neck + 1e-3 });
  v.hoop([-0.02, 0, 1.0], UP, 0.18, C.brass, 0.05, { part: 'body', near: neck + 2e-3 });
  for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) v.line([0.26 * x, 0.28 * y, 0.36], [0.24 * x, 0.36 * y, 1.3], C.darkWood, 0.03, { part: 'basket', near: -1 });
  v.glow([-0.04, 0, 0.92], 0.26, C.flame, { part: 'burner', near: neck - 0.2 });
  // the nurse, and a pot that drips
  const n = bearHead(v, [0.0, 0, 0.6], { kind: KIND.panda, s: 0.94, part: 'basket', plain: true });
  const cap = n.near + 6e-3;
  v.lathe(n.at(-0.02, 0, 0.19), mul(n.way([-0.1, 0, 1]), 0.17), [[0, 0.21], [0.55, 0.25], [1, 0.2]], [C.white, '#c9d3e0'], { part: 'basket', near: cap });
  if (v.sees(n.way([1, 0, 0.2])) > 0) v.mass([{ at: n.at(0.25, 0, 0.29), r: [0.03, 0.055, 0.07] }], T.honey, { part: 'basket', near: cap + 1e-3, outline: false });
  const rim = v.lathe([0, 0, 0.0], [0, 0, 0.38], [[0, 0.25], [0.4, 0.33], [1, 0.37]], T.wood, { part: 'basket', near: v.near([0, 0, 0.2]) + 0.3 });
  for (const [z, r] of [[0.13, 0.315], [0.25, 0.35]] as const) v.hoop([0, 0, z], UP, r, C.darkWood, 0.03, { part: 'basket', near: rim + 1e-3 });
  v.hoop([0, 0, 0.38], UP, 0.37, v.ink, 0.13, { part: 'basket', near: rim + 2e-3 });
  v.hoop([0, 0, 0.38], UP, 0.37, 'team', 0.08, { part: 'basket', near: rim + 3e-3 });
  if (v.sees([1, 0, 0]) > 0) for (const y of [0.17, -0.17]) v.mass([{ at: [0.33, y, 0.36], r: [0.075, 0.075, 0.07] }], KIND.panda.limbs, { part: 'basket', near: rim + 4e-3 });
  v.mass([{ at: [v.s * 0.36, v.c * 0.36, 0.2], r: [0.05, 0.05, 0.075] }], T.honey, { part: 'drip', near: rim + 5e-3 });
  const drip = v.track('drip', 1.6, [{ t: 0, move: [0, 0, 0.1], alpha: 1 }, { t: 0.3, move: [0, 0, 0], alpha: 1 }, { t: 1, move: [0, 0, -0.45], alpha: 0 }]);
  return groove(v, [{ part: 'basket', at: [0, 0, 1.2], loose: -2.2 }], { air: 1.6, beat: 3.2, step: 1.3, sway: 3.5, force: 0.3, eyes: 'body', idle: [drip, pulse('burner', 1.2, 0.4)], move: [drip, pulse('burner', 0.5, 0.5)] });
}

export const ambulloon = b.unit({
  name: 'Ambulloon',
  desc: 'Hot-air ambulance. Carries 8 slots (infantry 1, Firecarts 2, Crawlers 4) and drips honey on hurt living allies to heal them. Afterburner: a short burst of speed.',
  tier: 2, from: 'aerie', requires: ['armory'], gas: 'low',
  supply: 2, hp: 150, armor: 1, speed: 3.5, sight: 9, size: 'large', air: true, attributes: ['armored', 'mech'],
  energy: { max: 200, start: 50 },
  cargo: 8,
  abilities: {
    mend: {
      name: 'Honey Mend', fx: FX.honey, desc: 'Heals a living ally for 20.', target: 'ally', range: 4, energy: 10, autocast: true,
      only: { attributes: ['bio'] }, effect: heal(20),
    },
    afterburner: {
      name: 'Afterburner', fx: FX.fire, desc: '+70 % movement speed for 4 seconds.', target: 'self', cooldown: 14,
      effect: status({ speed: 0.7 }, 4),
    },
  },
  art: model(ambulloonArt, 1.72),
  sound: { death: S.crash, ready: S.whistle, ability: { mend: S.heal, afterburner: S.steam } },
});

// --- Flapjack ----------------------------------------------------------------------

/** A pilot in a wooden plane, wings apart. */
function plane(v: View): void {
  v.lathe([-0.72, 0, 0.66], [1.24, 0, 0], [[0, 0.04], [0.3, 0.15], [0.62, 0.24], [0.86, 0.22], [1, 0.12]], T.wood, { part: 'body' });
  for (const x of [-0.24, 0.02]) v.hoop([x, 0, 0.66], [1, 0, 0], x < 0 ? 0.18 : 0.23, 'team', 0.07, { part: 'body', near: v.near([0, 0, 0.66]) + 1e-3 });
  // a tail fanned like a turkey's
  for (const y of [-1, 0, 1]) v.blade([-0.6, 0.02 * y, 0.68], [-0.98, 0.26 * y, 0.78], 0.11, [0, 0.4, 1], y ? T.canvas : T.team, { part: 'body', at: 0.65, near: v.near([-0.8, 0.1 * y, 0.7]) + (y ? 0 : 0.02) });
  for (const y of [1, -1]) {
    const gun: V3 = [0.28, 0.24 * y, 0.56];
    v.cyl(gun, add(gun, [0.42, 0, 0]), 0.055, T.brass, { part: 'body', cap: C.nose, near: v.near([0.2, 0.24 * y, 0.62]) + 0.02 });
    flash3(v, add(gun, [0.5, 0, 0]), 0.7);
  }
  const seat = v.lathe([0.08, 0, 0.74], [0.02, 0, 0.3], [[0, 0.21], [0.6, 0.2], [1, 0.12]], T.leather, { part: 'body', near: v.near([0.08, 0, 0.8]) + 0.12 });
  v.tube([[0, 0, 0.98], [-0.24, 0.05, 1.04], [-0.5, -0.04, 0.94]], [0.05, 0.06, 0.085], T.team, { part: 'scarf', near: seat - 1e-3 });
  v.hoop([0.09, 0, 0.98], UP, 0.15, v.ink, 0.12, { part: 'body', near: seat + 1e-3 });
  v.hoop([0.09, 0, 0.98], UP, 0.15, 'team', 0.075, { part: 'body', near: seat + 2e-3 });
  aviator(v, bearHead(v, [0.14, 0, 1.2], { kind: KIND.polar, s: 0.94 }));
}
/** One canvas wing from its shoulder to its tip, ribs and all. */
function canvasWing(v: View, y: number, at: (x: number, w: number, z: number) => V3, part: string): void {
  const [root, elbow, tip]: V3[] = [at(0.2, 0.18, 0.76), at(0.24, 0.62, 0.9), at(0.02, 1.14, 0.92)];
  const hem = [at(-0.2, 1.0, 0.86), at(-0.2, 0.78, 0.83), at(-0.34, 0.6, 0.8), at(-0.26, 0.42, 0.78), at(-0.3, 0.18, 0.72)];
  const near = v.near(elbow!) - (y * v.c > 0 ? 0 : 0.1);
  v.face([root!, elbow!, tip!, ...hem], T.canvas, { part, both: true, near, width: 0.028 });
  v.face([at(0.13, 0.7, 0.88), at(0.02, 0.9, 0.9), at(-0.18, 0.88, 0.845), at(-0.2, 0.68, 0.825)], T.team, { part, both: true, near: near + 1e-3, width: 0.018 });
  for (const h of [hem[1]!, hem[3]!]) v.line(elbow!, h, C.darkWood, 0.026, { part, near: near + 2e-3 });
  v.curve([root!, elbow!, tip!], v.ink, 0.1, { part, near: near + 3e-3 });
  v.curve([root!, elbow!, tip!], C.wood, 0.055, { part, near: near + 4e-3 });
}

function flapjackArt(v: View): Clips {
  plane(v);
  for (const y of [1, -1]) canvasWing(v, y, (x, w, z) => [x, w * y, z], y > 0 ? 'wing-r' : 'wing-l');
  const flap = (p: number, a: number): Track[] => wings3(v, [0.1, 0.18, 0.76], [-0.02, 1.14, 0.92], p, a, -a * 0.9);
  return groove(v, [{ part: 'head', at: [0.1, 0, 0.98], loose: 1.4 }, { part: 'scarf', at: [0, 0, 0.98], loose: 6 }], { air: 0.7, beat: 1.8, step: 0.9, sway: 2.4, eyes: 'head', hit: 2, force: 0.6, hidden: ['flash'], idle: flap(0.5, 26), move: flap(0.34, 30), attack: [...flap(0.4, 26), flash('flash', 2)] });
}

/** Down on stilts, wings folded along its back. */
function landedArt(v: View): Clips {
  for (const [x, y, part] of [[0.24, 1, 'legs-a'], [0.24, -1, 'legs-b'], [-0.3, -1, 'legs-a'], [-0.3, 1, 'legs-b']] as const) {
    const foot: V3 = [x * 1.4, 0.36 * y, 0.06];
    const near = v.near(foot) + 0.1;
    v.mass([{ at: foot, r: [0.12, 0.1, 0.06] }], T.leather, { part, near });
    v.tube([[x, 0.14 * y, 0.56], [x * 1.3, 0.32 * y, 0.36], foot], [0.05, 0.045, 0.04], T.steel, { part, near: near + 1e-3, width: 0.026 });
  }
  plane(v);
  for (const y of [1, -1]) {
    const at = (x: number, w: number, z: number): V3 => [x, w * y, z];
    const near = v.near(at(-0.2, 0.26, 0.8)) + 0.04;
    v.face([at(0.2, 0.2, 0.84), at(-0.1, 0.34, 0.92), at(-0.78, 0.3, 1.0), at(-0.62, 0.3, 0.8), at(-0.3, 0.3, 0.66), at(0.1, 0.24, 0.66)], T.canvas, { part: 'body', both: true, near, width: 0.028 });
    v.face([at(-0.2, 0.35, 0.9), at(-0.4, 0.34, 0.93), at(-0.42, 0.33, 0.72), at(-0.2, 0.33, 0.66)], T.team, { part: 'body', both: true, near: near + 1e-3, width: 0.018 });
    v.curve([at(0.2, 0.2, 0.84), at(-0.1, 0.35, 0.94), at(-0.78, 0.3, 1.01)], v.ink, 0.1, { part: 'body', near: near + 2e-3 });
    v.curve([at(0.2, 0.2, 0.84), at(-0.1, 0.35, 0.94), at(-0.78, 0.3, 1.01)], C.wood, 0.055, { part: 'body', near: near + 3e-3 });
  }
  return groove(v, [{ part: 'head', at: [0.1, 0, 0.98], loose: 1.4 }, { part: 'scarf', at: [0, 0, 0.98], loose: 5 }], { beat: 1.8, step: 0.4, hop: 0.08, sway: 2.4, eyes: 'head', hit: 0.86, force: 0.7, hidden: ['flash'], attack: [flash('flash', 0.86)] });
}

export const flapjack = b.unit({
  name: 'Flapjack',
  desc: 'Flapping ornithopter. Long-range darts against air, strong against armored; drops acorns on ground targets. Lands on stilt legs to become a ground skirmisher.',
  tier: 2, from: 'aerie', requires: ['armory'],
  supply: 2, hp: 135, armor: 0, speed: 3.85, sight: 10, size: 'medium', air: true, attributes: ['armored', 'mech'],
  weapons: [
    { name: 'Talon Darts', damage: 10, hits: 2, cooldown: 2, range: 9, targets: 'air', bonus: { armored: 4 }, projectile: { speed: 16, look: 'spike' } },
    { name: 'Acorn Drop', fx: FX.wood, damage: 12, cooldown: 1.4, range: 5, targets: 'ground', projectile: { speed: 14, look: 'shell' } },
  ],
  modes: {
    flying: { name: 'Flying', switchTime: 1.5 },
    landed: {
      name: 'Landed', switchTime: 1.5, air: false, speed: 2.5, armor: 1,
      weapons: [{ name: 'Dart Volley', damage: 12, cooldown: 0.86, range: 6, targets: 'ground', projectile: { speed: 24, look: 'spike' } }],
      art: model(landedArt, 1.56),
    },
  },
  abilities: {
    land: { name: 'Land', desc: 'Touches down on stilt legs: a ground skirmisher with more armor. Cannot hit air.', target: 'self', effect: mode('landed') },
    'take-off': { name: 'Take Off', desc: 'Back into the sky.', target: 'self', effect: mode('flying') },
  },
  art: model(flapjackArt, 1.5),
  sound: { attack: S.rockets, death: S.crash, ready: S.prop, ability: { land: S.clank, 'take-off': S.prop } },
});

// --- Nightglider -------------------------------------------------------------------

const NIGHT: Tones = ['#4a4fa0', '#141433'];
/** The Big Dipper, across and along. */
const DIPPER: readonly (readonly [number, number])[] = [[-0.62, 0.12], [-0.4, 0.17], [-0.18, 0.1], [0.04, 0.05], [0.08, -0.15], [0.36, -0.19], [0.4, 0.04]];

function nightgliderArt(v: View): Clips {
  const { fur } = KIND.moon;
  // the night sky, stretched from paw to paw
  for (const y of [1, -1]) {
    const part = y > 0 ? 'wing-r' : 'wing-l';
    const at = (x: number, w: number, z: number): V3 => [x, w * y, z];
    const [root, hand, foot]: V3[] = [at(0.42, 0.16, 0.86), at(0.6, 1.02, 0.9), at(-0.7, 0.76, 0.78)];
    const near = v.near(at(0, 0.5, 0.7)) - 0.12;
    const edge = [hand!, at(0.2, 1.12, 0.84), at(-0.08, 0.88, 0.8), at(-0.36, 0.96, 0.78), foot!, at(-0.62, 0.46, 0.76), at(-0.86, 0.28, 0.76)];
    v.face([root!, ...edge, at(-0.7, 0, 0.8)], NIGHT, { part, both: true, near, width: 0.03 });
    v.curve([hand!, at(0.2, 1.12, 0.84), at(-0.08, 0.88, 0.8), at(-0.36, 0.96, 0.78), foot!], 'team-light', 0.07, { part, near: near + 1e-3 });
    for (const [x, w, r] of [[0.34, 0.66, 0.04], [0.12, 0.8, 0.028], [0.0, 0.5, 0.045], [-0.3, 0.68, 0.036], [-0.52, 0.4, 0.03]] as const) v.disc(at(x, w, 0.84), UP, r, y > 0 ? '#fff3b8' : '#ffffff', { part, both: true, near: near + 2e-3 });
    for (const [a, b2, r] of [[at(0.36, 0.2, 0.82), hand!, 0.11], [at(-0.42, 0.18, 0.78), foot!, 0.12]] as const) {
      v.lathe(a, sub(b2, a), [[0, r * 1.25], [0.6, r * 0.95], [1, r * 1.1]], fur, { part, near: near + 3e-3 });
      v.mass([{ at: b2, r: r * 1.12 }], fur, { part, near: near + 4e-3 });
    }
  }
  const body = v.lathe([-0.62, 0, 0.78], [1.06, 0, 0.1], [[0, 0.16], [0.3, 0.3], [0.7, 0.32], [1, 0.2]], fur, { part: 'body' });
  // its own crescent, and the stars that go with it
  if (v.sees([1, 0, 0]) > 0) v.curve([[0.42, 0.24, 0.94], [0.56, 0, 0.72], [0.42, -0.24, 0.94]], '#fff0c4', 0.1, { part: 'body', near: body + 1e-3 });
  for (const [x, y] of DIPPER) v.disc([x * 0.62 - 0.14, y, 1.1 - y * y], UP, 0.034, '#fff3b8', { part: 'stars', near: body + 2e-3 });
  // a hive under each hip
  for (const y of [1, -1]) {
    const hang: V3 = [-0.16, 0.24 * y, 0.36];
    const hive = v.lathe(add(hang, [0, 0, -0.14]), [0, 0, 0.32], [[0, 0.06], [0.35, 0.16], [0.75, 0.13], [1, 0.03]], T.honey, { part: 'bombs' });
    for (const z of [-0.03, 0.06]) v.hoop(add(hang, [0, 0, z]), UP, 0.145, C.darkBrass, 0.022, { part: 'bombs', near: hive + 1e-3 });
  }
  bearHead(v, [0.66, 0, 0.94], { kind: KIND.moon, s: 1.06, brow: 0.7, iris: '#ffd75e' });
  const glide = (p: number, a: number): Track[] => wings3(v, [0, 0.18, 0.8], [0, 1.1, 0.86], p, a, -a);
  const drop = v.track('bombs', 1.25, [{ t: 0, move: [0, 0, 0], alpha: 1 }, { t: 0.4, move: [0, 0, -0.45], alpha: 0 }, { t: 0.7, move: [0, 0, 0], alpha: 0 }, { t: 1, move: [0, 0, 0], alpha: 1 }]);
  return groove(v, [{ part: 'head', at: [0.4, 0, 0.88], loose: 1.4 }], { air: 0.8, beat: 2.6, step: 1.1, sway: 2.6, eyes: 'head', hit: 1.25, force: 0.6, idle: [...glide(1.6, 9), pulse('stars', 2.2, 0.4)], move: [...glide(0.7, 13), pulse('stars', 2.2, 0.4)], attack: [drop, ...glide(0.7, 10)] });
}

export const nightglider = b.unit({
  name: 'Nightglider',
  desc: 'A moon bear gliding on a cape of night sky. Drops beehive bombs on ground targets. Vanish (researched): cloaked for 12 seconds.',
  tier: 2, from: 'aerie', requires: ['armory'], gas: 'high',
  supply: 3, hp: 140, armor: 0, speed: 3.85, sight: 10, size: 'medium', air: true, attributes: ['light', 'bio'],
  energy: { max: 200, start: 50 },
  weapons: [{ name: 'Hive Bombs', damage: 12, hits: 2, cooldown: 1.25, range: 6, targets: 'ground', projectile: { speed: 14, look: 'shell' } }],
  abilities: {
    vanish: {
      name: 'Vanish', fx: FX.star, desc: 'Cloaked for 12 seconds: unseen without a detector.', target: 'self', energy: 50, research: 'shadow-silk',
      effect: status({ cloak: true }, 12),
    },
  },
  art: model(nightgliderArt, 1.3),
  sound: { attack: S.bombs, death: S.crash, ready: S.hush, ability: { vanish: S.hush } },
});

// --- Lookout -----------------------------------------------------------------------

function lookoutArt(v: View): Clips {
  // a kite with a face, nearly flat so it reads from every side
  const [k, down, n]: [V3, V3, V3] = [[-0.16, 0, 1.6], [0.95, 0, -0.31], [0.31, 0, 0.95]];
  const K = (up: number, y: number, lift = 0): V3 => add(add(k, mul(down, -up)), add([0, y, 0], mul(n, lift)));
  const near = v.near(k) + 0.2;
  for (const y of [1, -1]) {
    v.disc(K(0.34, 0.4 * y), n, 0.19, 'team-dark', { part: 'kite', both: true, near: near - 1e-3, stroke: v.ink, width: 0.034 });
    v.disc(K(0.34, 0.4 * y), n, 0.09, '#e59a86', { part: 'kite', both: true, near: near - 9e-4 });
  }
  v.face([K(0.56, 0), K(0.2, 0.6), K(-0.62, 0), K(0.2, -0.6)], T.team, { part: 'kite', both: true, near, width: 0.036 });
  for (const y of [1, -1]) v.disc(K(0.2, 0.21 * y, 0.01), n, 0.085, C.white, { part: 'kite', both: true, near: near + 2e-4, stroke: v.ink, width: 0.024 });
  for (const y of [1, -1]) v.disc(K(0.17, 0.2 * y, 0.02), n, 0.045, C.nose, { part: 'kite', both: true, near: near + 3e-4 });
  v.disc(K(-0.1, 0, 0.01), n, 0.2, T.canvas[0], { part: 'kite', both: true, near: near + 3e-4, stroke: v.ink, width: 0.026 });
  v.disc(K(-0.03, 0, 0.02), n, 0.075, C.nose, { part: 'kite', both: true, near: near + 4e-4 });
  v.curve([K(-0.14, 0.09, 0.02), K(-0.2, 0, 0.02), K(-0.14, -0.09, 0.02)], v.ink, 0.03, { part: 'kite', near: near + 4e-4 });
  // bows on its tail
  const tail = [K(0.54, 0), add(K(0.54, 0), [-0.16, 0.12, -0.12]), add(K(0.54, 0), [-0.24, -0.1, -0.36]), add(K(0.54, 0), [-0.34, 0.08, -0.62])];
  v.curve(tail, C.canvas, 0.035, { part: 'tail', near: near - 2e-3 });
  for (const t of [0.5, 0.95]) {
    const p = along(tail, t);
    for (const y of [1, -1]) v.blade(p, add(p, [0.02, 0.18 * y, 0.05]), 0.075, UP, T.team, { part: 'tail', at: 0.7, near: near - 1e-3 });
  }
  // the lookout on its swing
  for (const y of [-0.27, 0.27]) v.line(K(-0.05, y * 1.2), [0, y, 0.34], '#5a4632', 0.028, { part: 'swing', near: v.near([0, y, 0.8]) - 0.1 });
  const plank = v.cyl([0, -0.36, 0.3], [0, 0.36, 0.3], 0.06, T.wood, { part: 'swing', cap: C.plank });
  const { fur } = KIND.golden;
  const cub = v.lathe([-0.02, 0, 0.34], [0.02, 0, 0.4], [[0, 0.22], [0.4, 0.25], [0.8, 0.19], [1, 0.12]], T.team, { part: 'swing', near: plank + 0.05 });
  for (const y of [1, -1]) {
    const leg = v.tube([[0.08, 0.13 * y, 0.38], [0.28, 0.15 * y, 0.32], [0.3, 0.15 * y, 0.16]], [0.09, 0.09, 0.09], fur, { part: 'swing', near: v.onto(cub, [1, 0.4 * y, 0], 30), width: 0.028 });
    v.mass([{ at: [0.34, 0.15 * y, 0.12], r: [0.12, 0.1, 0.09] }], fur, { part: 'swing', near: leg + 1e-3 });
  }
  const h = bearHead(v, [0.04, 0, 0.92], { kind: KIND.golden, s: 1.02, part: 'swing' });
  const eye = h.at(0.24, 0.13, 0.09);
  const glass = h.on([1, 0, 0], 30);
  v.cyl(eye, add(eye, mul(h.way([1, 0.1, 0.05]), 0.36)), 0.08, T.brass, { part: 'swing', near: glass, cap: C.glass });
  v.tube([[0.06, 0.2, 0.66], [0.22, 0.32, 0.72], add(eye, mul(h.way([1, 0.1, -0.2]), 0.16))], [0.08, 0.075, 0.085], fur, { part: 'swing', near: glass - 1e-4, width: 0.028 });
  v.glow(add(eye, mul(h.way([1, 0.1, 0.05]), 0.4)), 0.16, C.glass, { part: 'lens', near: glass + 1e-3 });
  return groove(v, [{ part: 'kite', at: k, loose: -0.8 }, { part: 'swing', at: k, loose: 2.6 }, { part: 'tail', at: K(0.54, 0), loose: 5 }], { air: 1.6, beat: 2.4, step: 1, sway: 3, force: 0.3, eyes: 'swing', idle: [pulse('lens', 1.6, 0.3)] });
}

export const lookout = b.unit({
  name: 'Lookout',
  desc: 'A cub on a team kite with a brass spyglass: a detector. Drops a Stinger Box that shoots at anything near it; Static Net jams a machine for 6 seconds.',
  tier: 2, from: 'aerie', requires: ['armory'], gas: 'high',
  supply: 2, hp: 140, armor: 1, speed: 3.85, sight: 11, size: 'medium', air: true, attributes: ['light', 'mech'],
  energy: { max: 200, start: 50 },
  detector: true,
  abilities: {
    'stinger-box': {
      name: 'Stinger Box', desc: 'Drops a hive box that stings ground and air within 6 tiles for 10 seconds.',
      target: 'point', range: 3, energy: 50, effect: b.summon('stinger-box', 1, 10),
    },
    'static-net': {
      name: 'Static Net', desc: 'Jams a machine: it cannot move, attack or cast for 6 seconds.',
      target: 'enemy', range: 9, energy: 75, only: { attributes: ['mech'] }, effect: status({ stun: true }, 6),
    },
  },
  art: model(lookoutArt, 1.2),
  sound: { death: S.crash, ready: S.prop, ability: { 'stinger-box': S.buzz, 'static-net': S.zap } },
});

/** A honey jar shaped like a bear, more bees than honey. */
function stingerBoxArt(v: View): Clips {
  const near = v.lathe([0, 0, 0.02], [0, 0, 0.72], [[0, 0.36], [0.3, 0.42], [0.75, 0.32], [1, 0.22]], T.honey, { part: 'body' });
  for (const y of [1, -1]) {
    v.mass([{ at: [0.3, 0.2 * y, 0.12], r: [0.15, 0.13, 0.12] }], T.honey, { part: 'body', near: v.onto(near, [1, y * 0.4, 0], 10) });
    if (v.sees([1, y, 0]) > -0.3) v.tube([[0.1, 0.3 * y, 0.54], [0.28, 0.32 * y, 0.46], [0.38, 0.2 * y, 0.32]], [0.1, 0.1, 0.11], T.honey, { part: 'body', near: v.onto(near, [0.5, y, 0], 12) });
  }
  // the way in and out
  v.disc([0.4, 0, 0.36], [1, 0, 0.1], 0.13, '#4a2a10', { part: 'body', near: near + 1e-3, stroke: 'team', width: 0.06 });
  v.hoop([0, 0, 0.7], UP, 0.25, v.ink, 0.13, { part: 'body', near: near + 0.02 });
  v.hoop([0, 0, 0.7], UP, 0.25, 'team', 0.085, { part: 'body', near: near + 0.021 });
  const h = bearHead(v, [0.02, 0, 0.98], { kind: { fur: T.honey, muzzle: ['#fff0b8', '#e9b13c'] }, s: 1.08, brow: 0.9 });
  const cap = h.near + 6e-3;
  v.lathe(h.at(0, 0, 0.24), mul(h.way([-0.1, 0, 1]), 0.32), [[0, 0.19], [0.3, 0.19], [0.36, 0.1], [0.8, 0.07], [1, 0.03]], T.team, { part: 'head', near: cap, sharp: true });
  for (const [i, p] of ([[0.5, 0.42, 0.9], [-0.3, 0.6, 1.1], [0.2, -0.64, 1.0]] as const).entries()) bee(v, p, \`bee\${i}\`);
  const buzz = [drift('bee0', 0.7, 0.14), drift('bee1', 0.9, -0.16), drift('bee2', 0.8, 0.15)];
  return groove(v, [{ part: 'head', at: [0, 0, 0.7], loose: 2.4 }], { beat: 1, sway: 2.4, eyes: 'head', hit: 0.57, force: 0.6, idle: buzz, attack: [lunge3(v, 'bee0', 0.57, 0.4), lunge3(v, 'bee1', 0.57, 0.36), lunge3(v, 'bee2', 0.57, 0.4)] });
}

export const stingerBox = b.unit({
  name: 'Stinger Box',
  desc: 'A jar of angry bees, dropped by a Lookout. They sting ground and air within 6 tiles. Lasts 10 seconds.',
  tier: 2,
  supply: 1, hp: 150, armor: 1, speed: 0, sight: 7, size: 'small', attributes: ['armored', 'mech'],
  weapons: [{ name: 'Bee Swarm', damage: 18, cooldown: 0.57, range: 6, targets: 'both', projectile: { speed: 18, look: 'spike' } }],
  art: model(stingerBoxArt),
  sound: { attack: S.sting, death: S.whack, ready: S.buzz },
});

// --- Ursa Major --------------------------------------------------------------------

const NAVY: Tones = ['#5f6c94', '#181d33'];
const GOLD: Tones = ['#ffe9a0', '#a8741c'];

function ursaMajorArt(v: View): Clips {
  // a hull with a bear's shoulders
  const hull = v.lathe([-1.06, 0, 0.66], [1.9, 0, 0.04], [[0, 0.16], [0.2, 0.4], [0.5, 0.44], [0.78, 0.48], [1, 0.28]], NAVY, { part: 'body', flat: 0.9 });
  for (const [x, r] of [[-0.66, 0.4], [-0.04, 0.45], [0.56, 0.45]] as const) {
    v.hoop([x, 0, 0.68], [1, 0, 0], r, v.ink, 0.13, { part: 'body', near: hull + 1e-3, flat: 0.92 });
    v.hoop([x, 0, 0.68], [1, 0, 0], r, 'team', 0.085, { part: 'body', near: hull + 2e-3, flat: 0.92 });
  }
  for (const y of [1, -1]) {
    const side = (x: number, w: number, z: number): V3 => [x, w * y, z];
    // sails that catch the solar wind
    const [part, back] = [y > 0 ? 'wing-r' : 'wing-l', v.near(side(-0.4, 0.6, 0.7)) - 0.06];
    v.face([side(-0.06, 0.4, 0.76), side(-0.24, 1.02, 1.06), side(-0.74, 1.16, 1.04), side(-0.7, 0.86, 0.92), side(-0.92, 0.68, 0.86), side(-0.66, 0.36, 0.72)], T.team, { part, both: true, near: back, width: 0.03 });
    v.curve([side(-0.06, 0.4, 0.77), side(-0.24, 1.02, 1.07), side(-0.74, 1.16, 1.05)], T.brass[0], 0.055, { part, near: back + 1e-3 });
    v.line(side(-0.2, 0.42, 0.75), side(-0.7, 0.86, 0.93), 'team-dark', 0.03, { part, near: back + 1e-3 });
    // a golden paw on each side, a gun in every claw
    const paw = side(0.3, 0.6, 0.4);
    const near = v.near(paw) + 0.12;
    v.tube([side(0.0, 0.34, 0.66), side(0.08, 0.6, 0.6), paw], [0.2, 0.2, 0.17], NAVY, { part: 'paws', near: near - 2e-3 });
    for (const d of [-0.12, 0, 0.12]) {
      const [root, tip]: [V3, V3] = [add(paw, [0.1, d, -0.02]), add(paw, [0.46, d * 1.25, -0.02])];
      v.tube([root, tip], [0.05, 0.045], T.iron, { part: 'paws', near: near - 1e-3 + d * 1e-4 * v.c, width: 0.026 });
      v.disc(tip, [1, 0, 0], 0.034, '#bff2ff', { part: 'paws', near: near - 9e-4 + d * 1e-4 * v.c });
    }
    v.mass([{ at: paw, r: [0.23, 0.22, 0.17] }], GOLD, { part: 'paws', near });
    flash3(v, add(paw, [0.6, 0, -0.02]), 1.3);
    v.cyl(side(-1.2, 0.2, 0.66), side(-0.92, 0.2, 0.66), 0.14, T.iron, { part: 'body', cap: '#bff2ff', edges: false });
    v.glow(side(-1.26, 0.2, 0.66), 0.28, '#7fd4ff', { part: 'engines' });
  }
  // the bridge, and the stars it is named after
  const deck = v.near([-0.34, 0, 1.06]) + 0.1;
  v.lathe([-0.36, 0, 1.04], [-0.02, 0, 0.32], [[0, 0.24], [0.5, 0.21], [0.9, 0.12], [1, 0.03]], T.steel, { part: 'body', near: deck });
  v.hoop([-0.36, 0, 1.14], UP, 0.225, v.ink, 0.11, { part: 'body', near: deck + 1e-3 });
  v.hoop([-0.36, 0, 1.14], UP, 0.225, C.glass, 0.06, { part: 'body', near: deck + 2e-3 });
  for (const [x, y] of DIPPER) v.disc([x * 0.5 + 0.28, y * 1.3, 1.12 - y * y], UP, 0.038, '#fff3b8', { part: 'stars', near: hull + 3e-3 });
  const h = bearHead(v, [1.0, 0, 0.8], { kind: { fur: GOLD, muzzle: ['#fff3c4', '#c9962e'] }, s: 1.36, brow: 1, mouth: 'roar', iris: '#4fb6ff', lift: 6 });
  if (v.sees(h.way([1, 0, 0])) > 0) v.glow(h.at(0.36, 0, -0.25), 0.3, '#9fe0ff', { part: 'fire', near: h.on([1, 0, 0], 20) });
  const sail = (p: number, a: number): Track[] => wings3(v, [-0.3, 0.36, 0.74], [-0.5, 1.16, 1.04], p, a, -a);
  return groove(v, [{ part: 'head', at: [0.8, 0, 0.74], loose: 1.3 }, { part: 'paws', at: [0, 0, 0.74], loose: 1.6 }], {
    air: 0.7, beat: 4, step: 1.8, sway: 1.4, eyes: 'head', hit: 0.5, force: 0.25, hidden: ['flash'],
    idle: [...sail(4, 5), pulse('stars', 2.4, 0.4)], move: [...sail(1.8, 7), throb('engines', 0.3, 1.3)], attack: [flash('flash', 0.25), pulse('stars', 2.4, 0.4)],
  });
}

export const ursaMajor = b.unit({
  name: 'Ursa Major',
  desc: 'The flagship: an armored sky-cruiser with a golden bear at its prow and a gun in every claw. Hits ground and air. Star Jump crosses 14 tiles in a flash; Big Dipper (researched) fires a giant shell that lands 1.5 seconds later.',
  tier: 3, from: 'aerie', requires: ['observatory'], limit: 1, gas: 'high',
  supply: 8, hp: 820, armor: 3, speed: 2.6, sight: 12, size: 'massive', air: true, attributes: ['armored', 'mech', 'massive'],
  weapons: [{ name: 'Broadside', damage: 8, cooldown: 0.25, range: 6, targets: 'both' }],
  abilities: {
    'star-jump': {
      name: 'Star Jump', desc: 'Jumps to a point up to 14 tiles away.', target: 'point', range: 14, cooldown: 70,
      effect: jump(14),
    },
    'big-dipper': {
      name: 'Big Dipper', desc: 'Charges the great cannon: 240 damage to one target, landing 1.5 seconds later.',
      target: 'enemy', range: 10, cooldown: 60, research: 'big-dipper', effect: delay(1.5, damage(240)),
    },
  },
  art: model(ursaMajorArt, 2),
  sound: { attack: S.broadside, death: S.crash, ready: S.horn, ability: { 'star-jump': S.aurora, 'big-dipper': S.mortar } },
});
`;export{e as default};
