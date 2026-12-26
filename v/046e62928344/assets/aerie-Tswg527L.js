const a=`// Aerie flyers: a jet bear with a tank of honey, a flapping plane, a moon bear on a cape of night sky, a bear on steel
// wings, a honey jar full of bees, and the Great Bear around its star.
import { blink as jump, damage, delay, heal, mode, status, type Clips, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import { UP, add, drift, flash, flash3, groove, lunge3, model, mul, pulse, sub, unit, wings3, type Tones, type V3, type View } from '@slopwar/api/kit';
import { C, FX, KIND, S, T } from '../art.ts';
import { PLATE, aviator, bearHead, bee, claws, plates, steelHead } from '../model.ts';

// --- Ambulloon ---------------------------------------------------------------------

/** A flying ambulance in bear-shaped armour, two jets on its back and a tank of honey in its arms. */
function ambulloonArt(v: View): Clips {
  const host = v.near([-0.1, 0, 0.9]);
  const behind = v.sees([-1, 0, 0]) > 0.05;
  plates(v, [[-1.24, 1.06, 0.12], [-0.98, 0.98, 0.25], [-0.62, 0.95, 0.42], [-0.2, 0.98, 0.54], [0.2, 1.0, 0.5], [0.44, 0.96, 0.38]], host, -0.6);
  for (const y of [1, -1]) {
    v.blade([-0.86, 0.08 * y, 1.0], [-1.42, 0.5 * y, 1.12], 0.19, UP, PLATE, { part: 'tail', near: host + (behind || v.sees([0, y, 0.3]) > 0.3 ? 0.02 : -0.4), at: 0.62, width: 0.028 });
    const near = host + (v.sees([0, y, 0.55]) > 0.1 ? 0.03 : -0.45);
    const [w, z] = [0.76 * y, 1.2];
    v.glow([-0.84, w, z], 0.38, '#54c8ff', { part: 'body', near: near - 3e-3 });
    v.lathe([-0.62, w, z], [-0.42, 0, 0], [[0, 0.15], [0.35, 0.13], [1, 0.02]], ['#f4fdff', '#3fb4ff'], { part: 'body', near: near - 2e-3, stroke: false });
    v.lathe([-0.66, w, z], [0.8, 0, 0], [[0, 0.16], [0.12, 0.2], [0.5, 0.25], [0.85, 0.21], [1, 0.1]], PLATE, { part: 'body', near });
    for (const x of [-0.5, 0]) v.hoop([x, w, z], [1, 0, 0], 0.215, C.brass, 0.06, { part: 'body', near: near + 1e-3, rim: 0.11 });
    if (behind) v.disc([-0.67, w, z], [-1, 0, 0], 0.13, '#e6fbff', { part: 'body', near: near + 2e-3, stroke: '#3fb4ff', width: 0.06 });
    const n: V3 = [0, 0.55 * y, 0.83];
    if (v.sees(n) > 0.1) v.face(([[-0.14, 0], [0, 0.15], [0.09, 0.14], [0.12, 0.07], [0.07, 0], [0.12, -0.07], [0.09, -0.14], [0, -0.15]] as const).map(([x, k]) => add([-0.25 + x, w, z], add(mul(n, 0.24), [0, 0.83 * k * y, -0.55 * k]))), '#ff4d62', { part: 'body', both: true, near: near + 3e-3, width: 0.026 });
    // windows of the cabin
    if (v.sees([0, y, 0]) > 0.1) for (const [x, r] of [[-0.44, 0.47], [-0.12, 0.535]] as const) v.disc([x, r * y, 0.86], [0, y, 0.1], 0.085, '#fff0b8', { part: 'body', near: host + 0.012, stroke: C.iron, width: 0.05 });
  }
  // the honey, and the paws around it
  const tank = host + (v.sees([1, 0, 0]) > 0.1 ? 0.12 : -0.3);
  const [root, axis]: V3[] = [[-0.2, 0, 0.48], [1.34, 0, -0.08]];
  v.lathe(root!, axis!, [[0, 0.12], [0.08, 0.26], [0.4, 0.31], [0.74, 0.29], [0.84, 0.23], [1, 0.25]], T.honey, { part: 'tank', near: tank });
  for (const [t, r] of [[0.2, 0.3], [0.97, 0.26]] as const) v.hoop(add(root!, mul(axis!, t)), axis!, r, C.brass, 0.055, { part: 'tank', near: tank + 1e-3, rim: 0.1 });
  const mouth = add(root!, axis!);
  if (v.sees(axis!) > 0.05) v.disc(mouth, axis!, 0.2, '#fff3b0', { part: 'tank', near: tank + 2e-3, stroke: C.honey, width: 0.07 });
  v.mass([{ at: add(mouth, [0.02, 0, -0.2]), r: [0.075, 0.075, 0.11] }], T.honey, { part: 'drip', near: tank + 3e-3 });
  for (const y of [1, -1]) {
    const near = tank + (v.sees([0.1, y, 0]) > 0 ? 0.05 : -0.05);
    claws(v, [0.6, 0.24 * y, 0.44], [0.5, -0.75 * y, -0.4], 0.26, near + 4e-3, 'tank');
    v.lathe([0.22, 0.52 * y, 0.76], [0.36, -0.22 * y, -0.3], [[0, 0.15], [0.3, 0.17], [0.75, 0.22], [1, 0.16]], PLATE, { part: 'tank', near: near + 5e-3 });
    v.lathe([0.14, 0.44 * y, 0.7], [0, -0.07 * y, 0.42], [[0, 0.26], [0.14, 0.28], [0.6, 0.22], [1, 0.08]], PLATE, { part: 'body', near: near + 6e-3 });
  }
  steelHead(v, [0.42, 0, 1.12], v.near([0.66, 0, 1.02]) + 0.2, 0.74, ['#e6fbff', '#3fb4ff']);
  const drip = v.track('drip', 1.6, [{ t: 0, move: [0, 0, 0.08], alpha: 1 }, { t: 0.3, move: [0, 0, 0], alpha: 1 }, { t: 1, move: [0, 0, -0.45], alpha: 0 }]);
  return groove(v, [{ part: 'head', at: [0.3, 0, 1.0], loose: 1.4 }, { part: 'tank', at: [0, 0, 0.7], loose: 0.6 }, { part: 'tail', at: [-0.6, 0, 0.95], loose: -3 }], { air: 0.9, beat: 3.2, step: 1.3, sway: 1.8, force: 0.3, idle: [drip], move: [drip] });
}

export const ambulloon = b.unit({
  name: 'Ambulloon',
  desc: 'Flying ambulance. Carries 8 slots (infantry 1, Firecarts 2, Crawlers 4) and drips honey on hurt living allies to heal them. Afterburner: a short burst of speed.',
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
  art: model(ambulloonArt, 1.56),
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
  v.hoop([0.09, 0, 0.98], UP, 0.15, 'team', 0.075, { part: 'body', near: seat + 1e-3, rim: 0.12 });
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
  bearHead(v, [0.66, 0, 0.94], { kind: KIND.moon, s: 1.06 });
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

/** A great bear on wings of steel feathers, a spyglass strapped to one eye. */
function lookoutArt(v: View): Clips {
  const { fur } = KIND.kodiak;
  const host = v.near([0, 0, 0.7]);
  for (const y of [1, -1]) {
    const near = host + (v.sees([0, y, 0]) > 0 ? 0.08 : -0.4);
    v.tube([[-0.36, 0.2 * y, 0.62], [-0.62, 0.25 * y, 0.5], [-0.84, 0.24 * y, 0.58]], [0.23, 0.17, 0.11], fur, { part: 'body', near: near - 0.02 });
    const arm = y > 0 ? 'arm-r' : 'arm-l';
    claws(v, [0.76, 0.33 * y, 0.4], [0.9, 0, -0.3], 0.22, near + 1e-3, arm, T.canvas);
    v.tube([[0.24, 0.26 * y, 0.7], [0.44, 0.33 * y, 0.51], [0.73, 0.33 * y, 0.44]], [0.21, 0.16, 0.155], fur, { part: arm, near: near + 2e-3 });
    v.hoop([0.54, 0.33 * y, 0.48], [1, 0, -0.2], 0.155, C.brass, 0.075, { part: arm, near: near + 3e-3, rim: 0.125 });
  }
  v.lathe([-0.56, 0, 0.62], [0.96, 0, 0.16], [[0, 0.18], [0.2, 0.31], [0.5, 0.34], [0.78, 0.39], [1, 0.28]], fur, { part: 'body', near: host });
  plates(v, [[-0.2, 0.71, 0.35], [0.1, 0.75, 0.4], [0.38, 0.78, 0.34]], host + 4e-3);
  for (const y of [1, -1]) {
    const part = y > 0 ? 'wing-r' : 'wing-l';
    const near = host + (v.sees([0.1, y, 0.5]) > 0.1 ? 0.2 : -0.6);
    const [root, elbow, tip]: V3[] = [[0.12, 0.26 * y, 1.0], [0.36, 0.7 * y, 1.2], [0.24, 1.16 * y, 1.18]];
    const n: V3 = unit([-0.25, 0.12 * y, 1]);
    const bone = (t: number): V3 => (t < 0.5 ? add(root!, mul(sub(elbow!, root!), t * 2)) : add(elbow!, mul(sub(tip!, elbow!), t * 2 - 1)));
    for (const [k, t] of [1, 0.84, 0.67, 0.5, 0.33, 0.17].entries()) v.blade(bone(t), add(bone(t), [-0.72 - 0.26 * Math.sin(t * 2.6), (0.04 + 0.3 * t * t) * y, -0.2 + 0.12 * t]), 0.135, n, PLATE, { part, near: near + k * 1e-3, at: 0.66 });
    for (const [k, t] of [0.93, 0.74, 0.55, 0.36, 0.18].entries()) v.blade(bone(t), add(bone(t), [-0.46, (0.03 + 0.12 * t) * y, -0.1 + 0.06 * t]), 0.125, n, T.team, { part, near: near + 0.02 + k * 1e-3, at: 0.6 });
    v.tube([root!, elbow!, tip!], [0.1, 0.085, 0.045], T.brass, { part, near: near + 0.04 });
  }
  const h = bearHead(v, [0.6, 0, 0.94], { kind: KIND.kodiak, s: 1.0, beads: ['#1d130f'] });
  const [eye, out]: V3[] = [h.at(0.2, 0.135, 0.08), h.way([1, 0.12, 0.02])];
  const glass = v.sees(out!) > 0 ? h.on([1, 0, 0], 30) : h.near - 0.1;
  if (v.sees(out!) > 0) v.curve([h.at(0.24, -0.05, 0.13), h.at(0.27, 0.06, 0.1), h.at(0.17, 0.26, 0.09), h.at(0, 0.32, 0.08)], C.darkWood, 0.05, { part: 'head', near: glass });
  v.lathe(eye!, mul(out!, 0.44), [[0, 0.1], [0.46, 0.1], [0.5, 0.13], [1, 0.14]], T.brass, { part: 'head', near: glass + 1e-3, sharp: true });
  const lens = add(eye!, mul(out!, 0.45));
  v.glow(lens, 0.24, '#54c8ff', { part: 'lens', near: glass + 2e-3 });
  v.disc(lens, out!, 0.115, C.glass, { part: 'head', near: glass + 3e-3, stroke: C.darkBrass, width: 0.035 });
  const flap = (p: number, a: number): Track[] => wings3(v, [0.12, 0.26, 1.0], [0.24, 1.16, 1.18], p, a, -a);
  return groove(v, [{ part: 'head', at: [0.36, 0, 0.8], loose: 1.8 }, { part: 'arm-r', at: [0.24, 0, 0.7], loose: 2.4 }, { part: 'arm-l', at: [0.24, 0, 0.7], loose: -1.4 }], { air: 0.7, beat: 2.4, step: 1, sway: 2, force: 0.3, idle: [...flap(1.3, 14), pulse('lens', 1.6, 0.3)], move: [...flap(0.7, 22), pulse('lens', 1.6, 0.3)] });
}

export const lookout = b.unit({
  name: 'Lookout',
  desc: 'A bear on steel wings with a brass spyglass: a detector. Drops a Stinger Box that shoots at anything near it; Static Net jams a machine for 6 seconds.',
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
  v.hoop([0, 0, 0.7], UP, 0.25, 'team', 0.085, { part: 'body', near: near + 0.02, rim: 0.13 });
  const h = bearHead(v, [0.02, 0, 0.98], { kind: { fur: T.honey, muzzle: ['#fff0b8', '#e9b13c'] }, s: 1.08 });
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

const STARLIT: Tones = ['#4d62b8', '#141a45'];

/** The Great Bear: night-blue steel turning around the star in its chest. */
function ursaMajorArt(v: View): Clips {
  const O: V3 = [-0.3, 0, 1.3];
  const host = v.near(O);
  const front = v.sees([1, 0, 0]) > 0.05;
  const rings = ([[[1, 0, 0.12], 0.98, C.brass, 0.12], [[0.15, 1, 0.25], 0.92, C.brass, 0.1], [[-0.35, -0.25, 1], 1.14, 'team', 0.17]] as const).map(([n, r, color, width]) => {
    const [x, y, z] = unit([...n]);
    const a = unit(z > 0.9 ? [z, 0, -x] : [y, -x, 0]);
    const b: V3 = [y * a[2] - z * a[1], z * a[0] - x * a[2], x * a[1] - y * a[0]];
    return { on: (g: number): V3 => add(O, add(mul(a, r * Math.cos(g)), mul(b, r * Math.sin(g)))), closest: Math.atan2(v.near(b), v.near(a)), color, width };
  });
  /** The halves of the rings on one side of the star. The ink of the near ones stops short, so the halves join without a seam. */
  const half = (far: boolean, near: number): void => rings.forEach(({ on, closest, color, width }, k) => {
    const arc = (span: number): V3[] => Array.from({ length: 12 }, (_, i) => on(closest + (far ? Math.PI : 0) + (i / 11 - 0.5) * span * Math.PI));
    v.curve(arc(far ? 1.04 : 0.93), v.ink, width + 0.075, { part: 'rings', near: near + k * 1e-3 });
    v.curve(arc(1.03), color, width, { part: 'rings', near: near + k * 1e-3 + 1e-4 });
  });
  half(true, host - 0.7);
  v.glow(O, 1.05, '#ffb43a', { part: 'star', near: host - 0.3 });
  v.mass([{ at: O, r: 0.5 }], ['#fffdf0', '#ffb01e'], { part: 'body', near: host - 0.2 });
  v.glow(O, 0.5, '#ffffff', { part: 'star', near: host - 0.19 });
  half(false, host + 0.3);
  for (const [g, r, tones] of [[0.5, 0.13, ['#ff9a8a', '#a83a3a']], [2.5, 0.17, ['#bfe8ff', '#3f7fc0']], [4.4, 0.11, ['#fff0c0', '#c08a3a']]] as const) {
    const at = rings[2]!.on(g);
    v.mass([{ at, r }], tones, { part: 'rings', near: host + (v.near(at) > host ? 0.31 : -0.68) });
  }
  // the bear around it: chest and paws ahead, rump and hind paws behind
  v.lathe([0.42, 0, 1.36], [0.42, 0, 0.1], [[0, 0.72], [0.35, 0.66], [1, 0.4]], STARLIT, { part: 'body', near: host + (front ? 0.4 : -0.8) });
  const back = host + (front ? -0.8 : 0.4);
  for (const y of [1, -1]) {
    v.tube([[-1.2, 0.36 * y, 1.02], [-1.5, 0.42 * y, 0.76], [-1.86, 0.4 * y, 0.86]], [0.32, 0.22, 0.18], STARLIT, { part: 'rump', near: back - 1e-3 });
    v.hoop([-1.62, 0.41 * y, 0.79], [1, 0, -0.2], 0.2, 'team', 0.11, { part: 'rump', near: back - 5e-4, rim: 0.16 });
  }
  v.mass([{ at: [-1.34, 0, 1.3], r: [0.42, 0.66, 0.56] }], STARLIT, { part: 'rump', near: back });
  v.mass([{ at: [-1.74, 0, 1.62], r: 0.13 }], STARLIT, { part: 'rump', near: back + (front ? -1e-3 : 1e-3) });
  if (v.sees([-1, 0, 0]) > 0.2) {
    const dipper = DIPPER.map(([x, z]): V3 => [-1.34 - 0.43 * Math.sqrt(1 - (0.95 * x) ** 2 - (1.6 * z) ** 2), 0.62 * x, 1.26 + 0.9 * z]);
    v.curve([...dipper, dipper[3]!], '#cfdcff', 0.02, { part: 'rump', near: back + 2e-3 });
    for (const at of dipper) v.disc(at, [-1, 0, 0.3], 0.05, C.white, { part: 'rump', near: back + 3e-3 });
  }
  for (const y of [1, -1]) {
    const part = y > 0 ? 'arm-r' : 'arm-l';
    const near = host + (front ? 0.45 : -0.9) + (v.sees([0, y, 0]) > 0 ? 0.05 : -0.1);
    claws(v, [1.34, 0.66 * y, 0.66], [0.95, 0, -0.2], 0.36, near, part, T.brass);
    v.tube([[0.52, 0.58 * y, 1.22], [0.84, 0.72 * y, 0.86], [1.28, 0.66 * y, 0.72]], [0.36, 0.25, 0.27], STARLIT, { part, near: near + 1e-3 });
    v.hoop([0.98, 0.7 * y, 0.8], [1, 0, -0.25], 0.26, 'team', 0.13, { part, near: near + 2e-3, rim: 0.18 });
  }
  bearHead(v, [1.12, 0, 1.52], { kind: { fur: STARLIT, muzzle: ['#8fa3ea', '#3a4a96'] }, s: 1.35, beads: ['#fff6cf', '#ffb43a'] });
  v.glow(O, 1.2, '#fff3b0', { part: 'flash', near: host + 0.35 });
  const chest: V3 = [0.4, 0, 1.2];
  return groove(v, [{ part: 'head', at: chest, loose: 1.8 }, { part: 'rings', at: O, loose: 5 }, { part: 'rump', at: O, loose: -1.5 }, { part: 'arm-r', at: chest, loose: 2.4 }, { part: 'arm-l', at: chest, loose: -1.4 }], {
    air: 1.1, beat: 4, step: 1.8, sway: 1.6, hit: 0.5, force: 0.2, hidden: ['flash'], idle: [pulse('star', 1.4, 0.55)], attack: [flash('flash', 0.25)],
  });
}

export const ursaMajor = b.unit({
  name: 'Ursa Major',
  desc: 'The flagship: the Great Bear, with a star burning in its chest. Hits ground and air. Star Jump crosses 14 tiles in a flash; Big Dipper (researched) hurls starfire that lands 1.5 seconds later.',
  tier: 3, from: 'aerie', requires: ['observatory'], limit: 1, gas: 'high',
  supply: 8, hp: 820, armor: 3, speed: 2.6, sight: 12, size: 'massive', air: true, attributes: ['armored', 'mech', 'massive'],
  weapons: [{ name: 'Broadside', damage: 8, cooldown: 0.25, range: 6, targets: 'both' }],
  abilities: {
    'star-jump': {
      name: 'Star Jump', desc: 'Jumps to a point up to 14 tiles away.', target: 'point', range: 14, cooldown: 70,
      effect: jump(14),
    },
    'big-dipper': {
      name: 'Big Dipper', desc: 'Charges the star in its chest: 240 damage to one target, landing 1.5 seconds later.',
      target: 'enemy', range: 10, cooldown: 60, research: 'big-dipper', effect: delay(1.5, damage(240)),
    },
  },
  art: model(ursaMajorArt, 1.46),
  sound: { attack: S.broadside, death: S.crash, ready: S.horn, ability: { 'star-jump': S.aurora, 'big-dipper': S.mortar } },
});
`;export{a as default};
