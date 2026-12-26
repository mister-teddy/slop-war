const n=`// Aerie flyers: a healing balloon transport, a landing ornithopter, a cloaking bomber glider, a detector
// blimp with its stinger box, and the flagship.
import { blink as jump, damage, delay, heal, mode, status, type PaintColor, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import { add, bob, drift, flash, flash3, lunge3, model, mul, pulse, recoil3, sway, throb, unit, type Fill, type V3, type View } from '@slopwar/api/kit';
import { C, FUR, FX, S, type Fur } from '../art.ts';
import { bear, bearClips, bearHead } from '../model.ts';

/** A point on the surface of an egg \`r\` wide around \`c\`, \`turn\` degrees round from the front and \`rise\` up from the middle, with its normal. */
function onEgg(c: V3, r: V3, turn: number, rise: number): [V3, V3] {
  const [t, p] = [(turn * Math.PI) / 180, (rise * Math.PI) / 180];
  const n: V3 = [Math.cos(t) * Math.cos(p), Math.sin(t) * Math.cos(p), Math.sin(p)];
  return [add(c, [r[0] * n[0], r[1] * n[1], r[2] * n[2]]), unit([n[0] / r[0], n[1] / r[1], n[2] / r[2]])];
}

/** Stripes from top to bottom of an egg, drawn on the side the camera sees. */
function gores(v: View, host: number, c: V3, r: V3, n: number, stroke: PaintColor, width: number): void {
  for (let i = 0; i < n; i++) {
    const turn = (i * 360) / n;
    if (v.sees(onEgg(c, r, turn, 0)[1]) < 0.05) continue;
    v.curve([-70, -35, 0, 35, 70].map((rise) => onEgg(c, r, turn, rise)[0]), stroke, width, { part: 'body', near: v.onto(host, onEgg(c, r, turn, 0)[1]) });
  }
}

/** Two wing poses that \`beat\` swaps. */
const beat = (period: number): Track[] => [
  { part: 'wings-up', period, keys: [{ t: 0, alpha: 1 }, { t: 0.49, alpha: 1 }, { t: 0.5, alpha: 0 }, { t: 1, alpha: 0 }] },
  { part: 'wings-down', period, keys: [{ t: 0, alpha: 0 }, { t: 0.49, alpha: 0 }, { t: 0.5, alpha: 1 }, { t: 1, alpha: 1 }] },
];

function bees(v: View, spots: readonly V3[]): void {
  spots.forEach((at, i) => {
    const part = \`bee\${i}\`;
    v.mass([{ at, r: [0.085, 0.065, 0.065] }], [C.honey, C.darkBrass], { part, near: v.near(at) + 0.05 });
    v.disc(add(at, [-0.01, 0, 0.07]), [0, 0, 1], 0.065, '#ffffffc0', { part, both: true, near: v.near(at) + 0.051 });
  });
}

// --- Ambulloon ---------------------------------------------------------------------

function balloon(v: View): void {
  const [c, r]: [V3, V3] = [[0, 0, 1.16], [0.6, 0.58, 0.52]];
  const env = v.mass([{ at: c, r }], FUR.canvas, { part: 'body' });
  gores(v, env, c, r, 8, 'team', 0.08);
  for (const y of [1, -1]) {
    const [at, n] = onEgg(c, r, 90 * y, 8);
    v.disc(at, n, 0.17, C.white, { part: 'body', near: v.onto(env, n, 2), stroke: C.ink, width: 0.014 });
    v.mass([{ at: add(at, mul(n, 0.02)), r: [0.07, 0.07, 0.09] }], [C.honey, C.darkBrass], { part: 'body', near: v.onto(env, n, 3), outline: false });
  }
  for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) v.line([0.24 * x, 0.24 * y, 0.38], [0.3 * x, 0.3 * y, 0.72], C.darkWood, 0.018, { part: 'body' });
  v.cyl([0, 0, 0.56], [0, 0, 0.66], 0.07, FUR.iron, { part: 'body', cap: C.ink });
  v.glow([0, 0, 0.7], 0.16, C.fire, { part: 'burner' });
  bear(v, { fur: FUR.brown, s: 0.5, hat: 'nurse', bust: true, at: [-0.02, 0, 0.02] });
  v.box([0, 0, 0.24], [0.28, 0.28, 0.14], FUR.wood, { part: 'body' });
  v.mass([{ at: [0.12, 0.1, 0.06], r: [0.04, 0.04, 0.06] }], [C.honey, C.darkBrass], { part: 'drip' });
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
  art: model((v) => {
    balloon(v);
    const drip = v.track('drip', 1.6, [{ t: 0, move: [0, 0, 0], alpha: 1 }, { t: 1, move: [0, 0, -0.35], alpha: 0 }]);
    return bearClips(v, { idle: [drip, pulse('burner', 1.2, 0.5)], move: [drip, pulse('burner', 0.6, 0.6)] });
  }, 2.2),
  sound: { death: S.crash, ready: S.whistle, ability: { mend: S.heal, afterburner: S.steam } },
});

// --- Flapjack ----------------------------------------------------------------------

function wing(v: View, y: number, tip: number, part: string, fill: Fill = FUR.canvas): void {
  const root: V3 = [0.14, 0.14 * y, 0.7];
  const edge: V3 = [-0.02, 0.95 * y, tip];
  v.face([root, edge, [-0.26, 0.85 * y, tip - 0.05], [-0.24, 0.14 * y, 0.7]], fill, { part, both: true });
  v.line(root, edge, C.darkWood, 0.035, { part, near: v.near(edge) * 0.5 + v.near(root) * 0.5 + 1e-3 });
}

function flapjackBody(v: View): void {
  v.mass([{ at: [0, 0, 0.62], r: [0.5, 0.2, 0.18] }, { at: [0.44, 0, 0.62], r: 0.11, fill: FUR.brass }], FUR.wood, { part: 'body' });
  v.face([[-0.38, 0, 0.7], [-0.74, 0, 1], [-0.7, 0, 0.66]], FUR.team, { part: 'body', both: true });
  v.face([[-0.42, -0.24, 0.64], [-0.72, 0, 0.66], [-0.42, 0.24, 0.64], [-0.5, 0, 0.64]], FUR.team, { part: 'body', both: true });
  bear(v, { fur: FUR.grizzly, s: 0.45, hat: 'goggles', bust: true, at: [-0.06, 0, 0.48] });
  flash3(v, [0.62, 0, 0.6]);
}

function ornithopter(v: View): void {
  flapjackBody(v);
  for (const y of [1, -1]) {
    wing(v, y, 1.02, 'wings-up');
    wing(v, y, 0.44, 'wings-down');
  }
}

/** Landed on stilts with its wings folded back. */
function landedFlapjack(v: View): void {
  for (const [x, y, part] of [[0.12, 1, 'legs-a'], [0.12, -1, 'legs-b'], [-0.26, -1, 'legs-a'], [-0.26, 1, 'legs-b']] as const) {
    const foot: V3 = [x * 1.6, 0.34 * y, 0.03];
    v.limb([x, 0.14 * y, 0.5], foot, 0.03, FUR.steel, { part });
    v.disc(foot, [0, 0, 1], 0.07, C.iron, { part, both: true, stroke: C.ink, width: 0.012 });
  }
  flapjackBody(v);
  for (const y of [1, -1]) v.face([[0.12, 0.16 * y, 0.76], [-0.66, 0.36 * y, 0.8], [-0.62, 0.22 * y, 0.7], [-0.2, 0.18 * y, 0.72]], FUR.canvas, { part: 'body', both: true });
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
      art: model((v) => {
        landedFlapjack(v);
        return bearClips(v, { period: 0.4, hidden: ['flash'], attack: [flash('flash', 0.86)] });
      }, 1.7),
    },
  },
  abilities: {
    land: { name: 'Land', desc: 'Touches down on stilt legs: a ground skirmisher with more armor. Cannot hit air.', target: 'self', effect: mode('landed') },
    'take-off': { name: 'Take Off', desc: 'Back into the sky.', target: 'self', effect: mode('flying') },
  },
  art: model((v) => {
    ornithopter(v);
    return bearClips(v, { hidden: ['flash'], idle: beat(0.3), move: beat(0.22), attack: [...beat(0.2), flash('flash', 2)] });
  }, 1.7),
  sound: { attack: S.rockets, death: S.crash, ready: S.prop, ability: { land: S.clank, 'take-off': S.prop } },
});

// --- Nightglider -------------------------------------------------------------------

const BAT: Fur = ['#5d5270', '#1d1826'];

/** A black bear flying on its own bat wings, two hive bombs in its hind paws. */
function batBear(v: View): void {
  const f = bear(v, { fur: FUR.black, s: 0.6, hat: 'goggles', at: [0, 0, 0.5] });
  const k = f.s;
  for (const [pose, lift] of [['wings-up', 0.55], ['wings-down', -0.15]] as const) {
    for (const y of [1, -1]) {
      const root = add(f.hump, [0, 0.16 * y * k, -0.06 * k]);
      const elbow = add(root, [0.1, 0.42 * y, 0.12 + lift * 0.4]);
      const tip = add(root, [-0.02, 1.08 * y, lift]);
      const hem: V3[] = [add(root, [-0.32, 0.92 * y, lift * 0.8 - 0.05]), add(root, [-0.26, 0.66 * y, lift * 0.5 - 0.02]), add(root, [-0.5, 0.42 * y, lift * 0.3 - 0.04]), add(f.back, [-0.24 * k, 0.18 * y * k, -0.04 * k])];
      v.face([root, elbow, tip, ...hem], BAT, { part: pose, both: true });
      for (const h of hem.slice(0, 3)) v.line(elbow, h, '#14111c', 0.022, { part: pose, near: v.near(elbow) + 0.01 });
      v.curve([root, elbow, tip], 'team', 0.045, { part: pose, near: v.near(elbow) + 0.011 });
    }
  }
  for (const y of [1, -1]) v.mass([{ at: add(f.back, [-0.42 * k, 0.2 * y * k, -0.62 * k]), r: [0.1, 0.09, 0.11] }], [C.honey, C.darkBrass], { part: 'bombs' });
}

export const nightglider = b.unit({
  name: 'Nightglider',
  desc: 'A black bear on its own bat wings that drops beehive bombs on ground targets. Vanish (researched): cloaked for 12 seconds.',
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
  art: model((v) => {
    batBear(v);
    const drop = v.track('bombs', 1.25, [{ t: 0, move: [0, 0, 0], alpha: 1 }, { t: 0.6, move: [0, 0, -0.45], alpha: 0 }, { t: 0.61, move: [0, 0, 0], alpha: 0 }, { t: 1, move: [0, 0, 0], alpha: 1 }]);
    return bearClips(v, { idle: beat(0.7), move: beat(0.45), attack: [drop, ...beat(0.45)] });
  }, 1.2),
  sound: { attack: S.bombs, death: S.crash, ready: S.hush, ability: { vanish: S.hush } },
});

// --- Lookout -----------------------------------------------------------------------

/** A cub on a swing seat under a big team kite, watching through a brass spyglass. */
function kite(v: View): void {
  // nearly flat, so it reads from every facing, not edge-on from the front
  const mid3: V3 = [0, 0, 1.62];
  const d: V3 = [0.94, 0, -0.34];
  const [top, left, low, right]: [V3, V3, V3, V3] = [add(mid3, mul(d, 0.62)), add(mid3, [0, -0.64, 0]), add(mid3, mul(d, -0.55)), add(mid3, [0, 0.64, 0])];
  ([[top, right], [right, low], [low, left], [left, top]] as const).forEach(([a, c], i) => v.face([mid3, a, c], i % 2 ? FUR.canvas : FUR.team, { part: 'kite', both: true }));
  v.line(top, low, C.darkWood, 0.03, { part: 'kite', near: v.near(mid3) + 0.01 });
  v.line(left, right, C.darkWood, 0.03, { part: 'kite', near: v.near(mid3) + 0.011 });
  const bows: V3[] = [[-0.82, 0.08, 1.62], [-1.04, -0.07, 1.48]];
  v.curve([low, ...bows, [-1.24, 0.04, 1.34]], 'team-light', 0.035, { part: 'tail' });
  for (const [x, y, z] of bows) v.face([[x, y - 0.08, z], [x - 0.04, y, z + 0.08], [x, y + 0.08, z], [x + 0.04, y, z - 0.08]], FUR.team, { part: 'tail', both: true });
  for (const y of [-0.22, 0.22]) v.line([0.05, y * 1.6, 1.6], [0, y, 0.38], '#4a3a2c', 0.014, { part: 'body' });
  v.box([0, 0, 0.3], [0.2, 0.26, 0.04], FUR.wood, { part: 'body' });
  const f = bear(v, { fur: FUR.brown, s: 0.44, hat: 'cap', bust: true, at: [-0.04, 0, 0.12] });
  const eye = add(f.head, [0.12, 0.08, 0.06]);
  v.cyl(eye, add(eye, [0.3, 0, 0.04]), 0.04, FUR.brass, { part: 'head', cap: C.glass, near: v.onto(f.skull, [1, 0, 0], 9) });
  v.glow(add(eye, [0.33, 0, 0.04]), 0.12, C.glass, { part: 'lens' });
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
  art: model((v) => {
    kite(v);
    return bearClips(v, { idle: [sway('tail', 1.4, 8), bob('kite', 2, 0.03), pulse('lens', 1.6, 0.4)], move: [sway('tail', 0.6, 12), pulse('lens', 1.6, 0.4)] });
  }, 1.3),
  sound: { death: S.crash, ready: S.prop, ability: { 'stinger-box': S.buzz, 'static-net': S.zap } },
});

function hiveBox(v: View): void {
  for (const [x, y, part] of [[1, 1, 'legs-a'], [1, -1, 'legs-b'], [-1, -1, 'legs-a'], [-1, 1, 'legs-b']] as const) v.limb([0.22 * x, 0.22 * y, 0.22], [0.36 * x, 0.36 * y, 0.02], 0.035, FUR.wood, { part });
  const box = v.box([0, 0, 0.46], [0.26, 0.26, 0.26], FUR.wood, { part: 'body' });
  for (const z of [0.36, 0.56]) v.box([0, 0, z], [0.27, 0.27, 0.03], [C.honey, C.darkBrass], { part: 'body', near: box + 1e-4 });
  for (const n of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]] as const) v.disc(add([0, 0, 0.3], mul(n, 0.275)), n, 0.06, '#2b1a0e', { part: 'body', near: v.onto(box, n, 2) });
  for (const x of [1, -1]) v.face([[0.3 * x, -0.32, 0.7], [0.3 * x, 0, 0.94], [0.3 * x, 0.32, 0.7]], FUR.wood, { part: 'body' });
  for (const y of [1, -1]) v.face([[-0.34, 0.34 * y, 0.68], [-0.34, 0, 0.95], [0.34, 0, 0.95], [0.34, 0.34 * y, 0.68]], FUR.team, { part: 'body', both: true });
  bees(v, [[0.46, 0.22, 0.74], [-0.24, 0.5, 0.92], [0.14, -0.48, 1.02]]);
}

export const stingerBox = b.unit({
  name: 'Stinger Box',
  desc: 'A hive box on legs, dropped by a Lookout. Angry bees sting ground and air within 6 tiles. Lasts 10 seconds.',
  tier: 2,
  supply: 1, hp: 150, armor: 1, speed: 0, sight: 7, size: 'small', attributes: ['armored', 'mech'],
  weapons: [{ name: 'Bee Swarm', damage: 18, cooldown: 0.57, range: 6, targets: 'both', projectile: { speed: 18, look: 'spike' } }],
  art: model((v) => {
    hiveBox(v);
    return bearClips(v, {
      idle: [drift('bee0', 0.7, 0.06), drift('bee1', 0.9, -0.05), drift('bee2', 0.8, 0.05)],
      attack: [lunge3(v, 'bee0', 0.57, 0.3), lunge3(v, 'bee1', 0.57, 0.25), lunge3(v, 'bee2', 0.57, 0.3)],
    });
  }),
  sound: { attack: S.sting, death: S.whack, ready: S.buzz },
});

// --- Ursa Major --------------------------------------------------------------------

const DIPPER: readonly [number, number][] = [[-0.62, 0.12], [-0.4, 0.16], [-0.18, 0.1], [0.02, 0.04], [0.06, -0.14], [0.34, -0.18], [0.38, 0.02]];

const NAVY: Fur = ['#56617e', '#161b2b'];
const GOLD: Fur = ['#ffe9a0', '#a87a1c'];
/** A walking bear in profile, (along, up) from its middle: the inlay on each side of the hull. */
const BEAR_INLAY: readonly [number, number][] = [
  [-0.27, 0.06], [-0.22, 0.13], [0.02, 0.17], [0.12, 0.13], [0.17, 0.16], [0.19, 0.2], [0.22, 0.16], [0.31, 0.1], [0.23, 0.07],
  [0.15, 0.02], [0.15, -0.1], [0.09, -0.1], [0.07, -0.02], [-0.12, -0.02], [-0.14, -0.1], [-0.2, -0.1], [-0.23, -0.01],
];

/** A flagship sky-cruiser: armored hull with a golden bear on its prow and bears inlaid along its sides. */
function cruiser(v: View): void {
  const w = 0.27;
  for (const y of [1, -1]) {
    const W = w * y;
    v.face([[-0.94, 0.1 * y, 0.16], [0.6, 0.1 * y, 0.14], [0.74, W, 0.3], [-0.98, W, 0.3]], NAVY, { part: 'body', out: [0, y, -1] });
    v.face([[0.74, W, 0.3], [0.6, 0.1 * y, 0.14], [1.08, 0, 0.36]], NAVY, { part: 'body', out: [1, y, -1] });
    const side = v.face([[-0.98, W, 0.3], [0.74, W, 0.3], [0.74, W, 0.6], [-0.98, W, 0.6]], NAVY, { part: 'body', out: [0, y, 0] });
    v.face([[0.74, W, 0.3], [1.08, 0, 0.36], [1.24, 0, 0.62], [0.74, W, 0.6]], NAVY, { part: 'body', out: [1, 2 * y, 0] });
    v.line([-0.98, W * 1.01, 0.32], [0.74, W * 1.01, 0.32], 'team', 0.05, { part: 'body', near: side + 0.01 });
    v.face(BEAR_INLAY.map(([u, z]): V3 => [-0.14 + u * 1.25, W * 1.01, 0.45 + z * 0.8]), GOLD, { part: 'body', near: side + 0.02, width: 0.012, both: true });
    flash3(v, [-0.12, 0.42 * y, 0.4], 1.1);
    const fin: V3[] = [[0.2, W, 0.3], [-0.34, 0.82 * y, 0.2], [-0.62, 0.82 * y, 0.24], [-0.5, W, 0.32]];
    v.face(fin, FUR.team, { part: 'body', both: true });
    const pad: V3 = [-0.32, 0.56 * y, 0.27];
    v.disc(pad, [0, 0, 1], 0.075, C.brass, { part: 'body', near: v.near(pad) + 0.02, stroke: C.darkBrass, width: 0.012 });
    for (const d of [-0.07, 0, 0.07]) v.disc(add(pad, [0.1, d, 0]), [0, 0, 1], 0.03, C.brass, { part: 'body', near: v.near(pad) + 0.021, stroke: C.darkBrass, width: 0.01 });
    v.cyl([-1.06, 0.17 * y, 0.44], [-0.74, 0.17 * y, 0.44], 0.1, FUR.iron, { part: 'body', cap: C.ink });
    v.glow([-1.12, 0.17 * y, 0.44], 0.17, '#7fd4ff', { part: 'engines' });
  }
  v.face([[-0.98, w, 0.6], [0.74, w, 0.6], [1.24, 0, 0.62], [0.74, -w, 0.6], [-0.98, -w, 0.6]], [NAVY[0], '#3a4360'], { part: 'body', out: [0, 0, 1] });
  v.face([[-0.98, w, 0.6], [-0.98, w, 0.3], [-0.94, 0.1, 0.16], [-0.94, -0.1, 0.16], [-0.98, -w, 0.3], [-0.98, -w, 0.6]], NAVY, { part: 'body', out: [-1, 0, 0] });
  const deck = v.box([-0.28, 0, 0.7], [0.5, 0.19, 0.1], FUR.steel, { part: 'body' });
  for (const [x, dz] of DIPPER) v.disc([-0.26 + x * 0.75, dz * 0.9, 0.805], [0, 0, 1], 0.03, C.flame, { part: 'stars', near: v.onto(deck, [0, 0, 1], 2), stroke: C.white, width: 0.01 });
  const tower = v.box([-0.5, 0, 0.94], [0.17, 0.14, 0.14], NAVY, { part: 'body' });
  v.box([-0.32, 0, 0.98], [0.012, 0.12, 0.035], [C.glass, '#3d7f94'], { part: 'body', near: v.onto(tower, [1, 0, 0], 2) });
  v.box([-0.54, 0, 1.12], [0.1, 0.09, 0.04], FUR.team, { part: 'body' });
  v.line([-0.57, 0, 1.16], [-0.62, 0, 1.46], C.darkSteel, 0.022, { part: 'body' });
  for (const [x, z] of [[0.42, 0.64], [0.16, 0.84]] as const) {
    v.mass([{ at: [x, 0, z], r: [0.14, 0.13, 0.07] }], FUR.steel, { part: 'gun' });
    for (const y of [0.045, -0.045]) v.cyl([x + 0.06, y, z + 0.02], [x + 0.42, y, z + 0.04], 0.024, FUR.iron, { part: 'gun', cap: C.ink });
  }
  bearHead(v, [1.16, 0, 0.7], 0.5, GOLD, { muzzle: GOLD, ears: C.darkBrass });
}

export const ursaMajor = b.unit({
  name: 'Ursa Major',
  desc: 'The flagship: an armored sky-cruiser inlaid with golden bears. Broadside batteries hit ground and air. Star Jump crosses 14 tiles in a flash; Big Dipper (researched) fires a giant shell that lands 1.5 seconds later.',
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
  art: model((v) => {
    cruiser(v);
    return bearClips(v, {
      hidden: ['flash'],
      idle: [pulse('stars', 2.4, 0.5), pulse('engines', 0.8, 0.6)],
      move: [pulse('stars', 2.4, 0.5), throb('engines', 0.3, 1.3)],
      attack: [flash('flash', 0.25), recoil3(v, 'gun', 0.5, 0.05), pulse('stars', 2.4, 0.5), pulse('engines', 0.8, 0.6)],
    });
  }, 2.3),
  sound: { attack: S.broadside, death: S.crash, ready: S.horn, ability: { 'star-jump': S.aurora, 'big-dipper': S.mortar } },
});
`;export{n as default};
