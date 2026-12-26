const e=`// Bears on foot, each its own species and build: a builder on all fours, a tower of cubs, a panda-taur, a wild
// bear, a giant, a walking forest and a special agent.
import { area, blink as leap, damage, delay, dispel, sequence, status, zone, type Clips } from '@slopwar/api';
import { b } from '../ids.ts';
import { UP, add, beast, bob, bolt, drift, flash, flash3, folk, groove, mid, model, mul, pulse, sub, throb, type Tones, type V3, type View } from '@slopwar/api/kit';
import { bearHead, bee, claws, facing, patch } from '../model.ts';
import { C, FX, KIND, S, T } from '../art.ts';

// --- Hardhat -----------------------------------------------------------------------

function hardhatArt(v: View): Clips {
  const f = beast(v, { fur: KIND.spectacled.fur, s: 0.94, hip: 0.36, len: 0.36, girth: 0.36, chest: 1.06, rump: 1.14, leg: 0.13, neck: [0.36, 0, 0.2], neckR: 0.22 });
  // a site vest with bright bands
  const vest: V3 = [-0.02, 0, 0.47];
  v.lathe(add(vest, [-0.24, 0, 0]), [0.52, 0, 0.02], [[0, 0.36], [0.5, 0.37], [1, 0.385]], T.team, { part: 'body', near: f.body + 1e-3 });
  for (const x of [-0.17, 0.2]) v.hoop(add(vest, [x, 0, 0]), [1, 0, 0.04], 0.375, '#ffe98a', 0.065, { part: 'body', near: f.body + 2e-3 });
  // plans in a bucket on its back
  const top = v.near(f.back) + 0.12;
  v.cyl(add(f.back, [-0.12, 0.1, 0.02]), add(f.back, [-0.3, 0.16, 0.42]), 0.055, T.canvas, { part: 'pack', near: top - 2e-3, cap: C.white });
  v.cyl(add(f.back, [-0.1, -0.02, 0.02]), add(f.back, [-0.18, -0.06, 0.48]), 0.05, ['#a9d4ff', '#4f7fb8'], { part: 'pack', near: top - 1e-3, cap: C.white });
  v.lathe(add(f.back, [-0.1, 0, -0.08]), [0, 0, 0.3], [[0, 0.17], [1, 0.22]], T.leather, { part: 'pack', near: top, sharp: true });
  v.hoop(add(f.back, [-0.1, 0, 0.16]), UP, 0.215, v.ink, 0.05, { part: 'pack', near: top + 1e-3 });
  const h = bearHead(v, add(f.head, [0.06, 0, 0.04]), { kind: KIND.spectacled, s: 1.18, lift: 18 });
  // the hat it is named for, with a lamp
  const [hat, up] = [h.near + 6e-3, h.way([-0.08, 0, 1])];
  v.disc(h.at(0.03, 0, 0.18), up, 0.4 * h.s, '#f0a81c', { part: 'head', both: true, near: hat, stroke: v.ink, width: 0.026 });
  v.lathe(h.at(0, 0, 0.18), mul(up, 0.27 * h.s), [[0, 0.32 * h.s], [0.5, 0.29 * h.s], [0.85, 0.17 * h.s], [1, 0.04 * h.s]], ['#ffe25e', '#e39a12'], { part: 'head', near: hat + 1e-4 });
  v.curve([h.at(0.32, 0, 0.22), h.at(0.12, 0, 0.45), h.at(-0.2, 0, 0.37)], '#fff3b0', 0.05 * h.s, { part: 'head', near: hat + 2e-4 });
  if (v.sees(h.way([1, 0, 0.2])) > 0) v.disc(h.at(0.32, 0, 0.28), h.way([1, 0, 0.3]), 0.075 * h.s, C.white, { part: 'head', near: hat + 3e-4, stroke: v.ink, width: 0.028 });
  // a wrench wider than its grin
  const grip = h.on([1, 0, 0], 12);
  const W = (y: number, z = 0): V3 => h.at(0.44 - Math.abs(y) * 0.1, y, -0.22 + z);
  v.limb(W(-0.34), W(0.34), 0.045, T.steel, { part: 'head', near: grip });
  for (const y of [1, -1]) v.face([W(0.3 * y, 0.05), W(0.42 * y, 0.13), W(0.56 * y, 0.1), W(0.46 * y, 0.01), W(0.56 * y, -0.08), W(0.42 * y, -0.12), W(0.3 * y, -0.05)], T.steel, { part: 'head', both: true, near: grip + 1e-4, width: 0.024 });
  return groove(v, [{ part: 'head', at: f.head, loose: 1.4 }, { part: 'pack', at: f.back, loose: 2.6 }], { beat: 2, step: 0.4, hop: 0.06, eyes: 'head', hit: 1.07 });
}

export const hardhat = b.unit({
  name: 'Hardhat',
  desc: 'Builder bear. Gathers, stays on site until a building is done and repairs machines and buildings.',
  tier: 1, from: 'lodge', worker: true,
  supply: 1, hp: 45, armor: 0, speed: 4.3, sight: 8, size: 'small', attributes: ['light', 'bio', 'mech'],
  weapons: [{ name: 'Big Wrench', fx: FX.steel, damage: 5, cooldown: 1.07, range: 0.5, targets: 'ground' }],
  art: model(hardhatArt),
  sound: { attack: S.clank, death: S.growl, ready: S.whistle },
});

// --- Slinger ----------------------------------------------------------------------

/** A cub sitting at \`at\`, \`k\` big: only its body and feet. */
function cub(v: View, at: V3, k: number, fur: Tones, shirt: Tones, part: string): { head: V3; hand: (y: number) => V3 } {
  const P = (x: number, y: number, z: number): V3 => add(at, [x * k, y * k, z * k]);
  const near = v.lathe(P(-0.02, 0, 0), [0.02 * k, 0, 0.62 * k], [[0, 0.3 * k], [0.35, 0.36 * k], [0.75, 0.26 * k], [1, 0.14 * k]], shirt, { part });
  for (const y of [1, -1]) v.lathe(P(0.05, 0.22 * y, 0.12), [0.36 * k, 0.08 * y * k, -0.05 * k], [[0, 0.12 * k], [0.7, 0.12 * k], [1, 0.14 * k]], fur, { part, near: v.onto(near, [0.8, y, 0], 20) });
  return { head: P(0.04, 0, 0.84), hand: (y) => P(0.06, 0.28 * y, 0.46) };
}

function slingerArt(v: View): Clips {
  // the one who drew the short straw
  for (const [x, y, part] of [[1, 1, 'legs-a'], [1, -1, 'legs-b'], [-1, -1, 'legs-a'], [-1, 1, 'legs-b']] as const) v.lathe([0.26 * x, 0.2 * y, 0.36], [0.06, 0.03 * y, -0.34], [[0, 0.1], [0.6, 0.12], [0.85, 0.15], [1, 0.09]], KIND.black.fur, { part });
  v.lathe([-0.5, 0, 0.42], [0.86, 0, 0.06], [[0, 0.16], [0.28, 0.34], [0.7, 0.34], [1, 0.2]], KIND.black.fur, { part: 'body' });
  bearHead(v, [0.56, 0, 0.5], { kind: KIND.black, s: 0.96, part: 'body', brow: -0.8, mouth: 'grit', plain: true });
  // the one with the stones
  const m = cub(v, [-0.14, 0, 0.62], 0.78, KIND.panda.limbs, T.team, 'mid');
  const [near, paw] = [v.near(m.head) + (v.sees([0, -1, 0.3]) > 0 ? 0.1 : -0.1), add(m.head, [0.12, -0.5, 0.14])];
  v.lathe(m.hand(-1), sub(paw, m.hand(-1)), [[0, 0.09], [0.6, 0.08], [1, 0.1]], KIND.panda.limbs, { part: 'mid', near });
  v.mass([{ at: add(paw, [0, -0.02, 0.11]), r: 0.115 }], [C.stone, C.darkStone], { part: 'mid', near: near + 1e-3 });
  bearHead(v, m.head, { kind: KIND.panda, s: 0.96, part: 'mid', plain: true });
  // the one having fun
  const t = cub(v, add(m.head, [-0.08, 0, 0.13]), 0.68, KIND.golden.fur, T.leather, 'head');
  const h = bearHead(v, t.head, { kind: KIND.golden, s: 1.02, brow: 0.6 });
  const cap = h.near + 6e-3;
  v.lathe(h.at(-0.02, 0, 0.14), mul(h.way([-0.12, 0, 1]), 0.24 * h.s), [[0, 0.315 * h.s], [0.5, 0.28 * h.s], [1, 0.08 * h.s]], T.team, { part: 'head', near: cap });
  v.blade(h.at(-0.2, 0, 0.15), h.at(-0.56, 0, 0.07), 0.2 * h.s, h.way([0, 0, 1]), 'team-dark', { part: 'head', at: 0.45, near: cap + (v.sees(h.way([-1, 0, 0])) > 0 ? 1e-4 : -8e-3) });
  // slingshot at full stretch
  const grip = add(t.head, [0.5, 0.3, -0.3]);
  const front = v.near(t.head) + (v.sees([0.6, 1, 0]) > 0 ? 0.3 : -0.3);
  const pouch = add(t.head, [0.04, 0.36, -0.12]);
  v.lathe(t.hand(1), sub(grip, t.hand(1)), [[0, 0.08], [0.6, 0.075], [1, 0.095]], KIND.golden.fur, { part: 'sling', near: front - 1e-3 });
  v.limb(add(grip, [0, 0, -0.12]), add(grip, [0, 0, 0.1]), 0.04, T.wood, { part: 'sling', near: front });
  for (const k of [-0.16, 0.16]) {
    const e = add(grip, [0.03 + k * v.c * 0.6, k, 0.34]);
    v.tube([add(grip, [0, 0, 0.08]), add(mid(grip, e), [0, k * 0.4, -0.02]), e], [0.042, 0.04, 0.036], T.wood, { part: 'sling', near: front, width: 0.026 });
    v.line(e, pouch, '#ff8f8f', 0.036, { part: 'sling', near: front + 1e-4 });
  }
  v.mass([{ at: pouch, r: 0.085 }], [C.stone, C.darkStone], { part: 'stone', near: front + 2e-4 });
  const top: V3 = [-0.1, 0, 0.66];
  return groove(v, [{ part: 'mid', at: top, loose: 1.8 }, { part: 'head', at: top, loose: 3 }, { part: 'sling', at: top, loose: 3 }, { part: 'stone', at: top, loose: 3 }], { beat: 1.8, step: 0.4, hop: 0.05, sway: 3.4, eyes: 'head', hit: 0.61, force: 0.7 });
}

export const slinger = b.unit({
  name: 'Slinger',
  desc: 'Three cubs stacked on each other\\'s backs; the one on top has a slingshot and the one below hands up river stones. Hits ground and air. Honey Rush (researched): a sugar burst of speed and fire rate.',
  tier: 1, from: 'den',
  supply: 1, hp: 45, armor: 0, speed: 3.15, sight: 9, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'River Stone', fx: FX.stone, damage: 6, cooldown: 0.61, range: 5, targets: 'both', projectile: { speed: 20, look: 'stone' } }],
  abilities: {
    'honey-rush': {
      name: 'Honey Rush', fx: FX.honey, desc: 'Gulps a honey flask: +40 % attack speed and +40 % movement speed for 6 seconds. Costs 10 hp.',
      target: 'self', cooldown: 30, hp: 10, research: 'honey-rush',
      effect: status({ attackSpeed: 0.4, speed: 0.4 }, 6),
    },
  },
  art: model(slingerArt),
  sound: { attack: S.sling, death: S.growl, ready: S.whistle, ability: { 'honey-rush': S.heal } },
});

// --- Timberjack -------------------------------------------------------------------

function timberjackArt(v: View): Clips {
  const { fur, limbs } = KIND.panda;
  const q = beast(v, { fur, legs: limbs, s: 0.98, hip: 0.44, len: 0.42, girth: 0.36, chest: 1.04, rump: 1.14, leg: 0.135, neckR: 0 });
  // lunch
  const pile = v.near(q.back) + 0.1;
  for (const [i, [x, z]] of ([[-0.56, 0.02], [-0.38, 0.06], [-0.2, 0.02], [-0.48, 0.2], [-0.29, 0.2]] as const).entries()) {
    const [near, end]: [number, V3] = [pile + i * 1e-3, add(q.back, [x, v.c > 0 ? 0.5 : -0.5, z])];
    v.limb(add(q.back, [x, -0.5, z]), add(q.back, [x, 0.5, z]), 0.09, ['#b4da62', '#4f8a2e'], { part: 'pack', near });
    v.disc(add(end, [0, v.c > 0 ? 0.09 : -0.09, 0]), [0, v.c > 0 ? 1 : -1, 0], 0.075, '#f1f3c4', { part: 'pack', near: near + 5e-4, stroke: v.ink, width: 0.02 });
  }
  for (const y of [0.13, -0.13]) v.curve([add(q.back, [-0.72, y, -0.1]), add(q.back, [-0.38, y, 0.44]), add(q.back, [-0.06, y, -0.06])], 'team', 0.06, { part: 'pack', near: pile + 7e-3 });
  // a lumberjack from the belt up
  const f = folk(v, { skin: T.team, torso: T.team, hands: limbs, legs: null, at: [0.36, 0, 0.42], hip: 0.08, s: 0.98, bulk: 1.2, belly: 0.96, arm: 1.05, grip: [[-0.04, 0.72, 0.06], [0.36, -0.56, -0.38]] });
  for (const z of [0.06, -0.2]) v.hoop(add(f.chest, [-0.01, 0, z]), UP, 0.4 - z * z * 0.6, 'team-dark', 0.05, { part: 'body', near: f.body + 1e-3, flat: 1.12 });
  if (v.sees([1, 0, 0]) > 0) for (const y of [0.3, -0.3]) v.curve([add(f.chest, [0.16, y, 0.2]), add(f.chest, [0.36, y * 0.72, -0.12]), add(f.hips, [0.3, y * 0.7, 0])], C.darkWood, 0.075, { part: 'body', near: f.body + 2e-3 });
  v.hoop(add(f.hips, [0, 0, 0.0]), UP, 0.37, v.ink, 0.16, { part: 'body', near: f.body + 3e-3 });
  v.hoop(add(f.hips, [0, 0, 0.0]), UP, 0.37, T.leather[0], 0.11, { part: 'body', near: f.body + 4e-3 });
  if (v.sees([1, 0, 0]) > 0) v.disc(add(f.hips, [0.38, 0, 0]), [1, 0, 0], 0.09, C.brass, { part: 'body', near: f.body + 5e-3, stroke: v.ink, width: 0.024 });
  const h = bearHead(v, add(f.head, [0.04, 0, 0.02]), { kind: KIND.panda, s: 1.2, brow: 0.5 });
  // a knitted hat with a bobble, pulled down between the ears
  const hat = h.near + 6e-3;
  const up = h.way([-0.1, 0, 1]);
  v.lathe(h.at(-0.02, 0, 0.16), mul(up, 0.32 * h.s), [[0, 0.27 * h.s], [0.4, 0.26 * h.s], [0.8, 0.16 * h.s], [1, 0.05 * h.s]], T.team, { part: 'head', near: hat });
  v.hoop(h.at(-0.01, 0, 0.2), up, 0.275 * h.s, v.ink, 0.15 * h.s, { part: 'head', near: hat + 1e-4 });
  v.hoop(h.at(-0.01, 0, 0.2), up, 0.275 * h.s, T.canvas[0], 0.1 * h.s, { part: 'head', near: hat + 2e-4 });
  v.mass([{ at: h.at(-0.06, 0, 0.51), r: 0.09 * h.s }], T.canvas, { part: 'head', near: hat + 3e-4 });
  // the axe, both edges sharp
  const [r] = f.hands;
  const near = f.near[0] + 4e-3;
  const X = (x: number, z: number): V3 => add(add(r, facing(v, x)), [-z * 0.3, z * 0.06, z]);
  v.limb(X(0, -0.3), X(0, 0.78), 0.04, T.wood, { part: 'arm-r', near });
  for (const k of [1, -1]) {
    v.face([X(0.03 * k, 0.46), X(0.2 * k, 0.34), X(0.36 * k, 0.4), X(0.4 * k, 0.6), X(0.34 * k, 0.8), X(0.2 * k, 0.8), X(0.03 * k, 0.72)], T.steel, { part: 'arm-r', both: true, near: near + 1e-4, width: 0.03 });
    v.curve([X(0.35 * k, 0.42), X(0.4 * k, 0.6), X(0.33 * k, 0.79)], '#f4f8fc', 0.045, { part: 'arm-r', near: near + 2e-4 });
  }
  return groove(v, [{ part: 'head', at: add(f.chest, [0, 0, 0.2]), loose: 1.4 }, { part: 'arm-r', at: f.shoulders[0], loose: 2.4 }, { part: 'arm-l', at: f.shoulders[1], loose: 1.8 }, { part: 'pack', at: q.back, loose: 1.8 }], { beat: 2.6, step: 0.56, hop: 0.05, sway: 2.2, eyes: 'head', hit: 1.07, force: 1.2 });
}

export const timberjack = b.unit({
  name: 'Timberjack',
  desc: 'A panda-taur: four paws below, a lumberjack in plaid above, hurling hatchets. Bonus against armored; each hit slows.',
  tier: 1, from: 'den', requires: ['workshop'], gas: 'low',
  supply: 2, hp: 125, armor: 1, speed: 3.15, sight: 10, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{
    name: 'Hatchet Throw', fx: FX.wood, damage: 10, cooldown: 1.07, range: 6, targets: 'ground', bonus: { armored: 10 },
    slow: { amount: 0.5, duration: 1.07 }, projectile: { speed: 18, look: 'axe' },
  }],
  art: model(timberjackArt, 1.12),
  sound: { attack: S.chop, death: S.growl, ready: S.growl },
});

// --- Prowler ----------------------------------------------------------------------

function prowlerArt(v: View): Clips {
  const kind = { ...KIND.grizzly, shaggy: true };
  const f = beast(v, { fur: kind.fur, s: 1.08, hip: 0.6, len: 0.36, girth: 0.28, chest: 1.26, rump: 1.14, leg: 0.14, neck: [0.48, 0, 0.06], neckR: 0.27 });
  // the hump of a grizzly, and a stripe down its back in the colour of its clan
  const hump = v.mass([{ at: [0.24, 0, 1.0], r: [0.36, 0.3, 0.3], pitch: -10 }], kind.fur, { part: 'body', near: f.body - 1e-3 });
  v.tube([[0.46, 0, 1.08], [0.22, 0, 1.2], [-0.1, 0, 1.0], [-0.44, 0, 0.98], [-0.72, 0, 0.78]], [0.08, 0.13, 0.11, 0.1, 0.04], T.team, { part: 'body', near: Math.max(f.body, hump) + 2e-3, stroke: false });
  f.paws.forEach((paw, i) => claws(v, add(paw, [0.14, 0, 0.04]), [0.95, 0, -0.12], 0.26, v.near([0.4, i ? -0.2 : 0.2, 0.3]) + 2e-3, i ? 'legs-b' : 'legs-a', ['#fff3dc', '#8f7c66']));
  bearHead(v, add(f.head, [0.02, 0, 0.04]), { kind, s: 1.14, brow: 1.1, mouth: 'roar', iris: '#e8a02e' });
  return groove(v, [{ part: 'head', at: f.head, loose: 1.6 }], { beat: 1.7, step: 0.32, hop: 0.12, sway: 2.2, eyes: 'head', hit: 0.38, force: 1.5 });
}

export const prowler = b.unit({
  name: 'Prowler',
  desc: 'A wild bear on the hunt. Fast; Pounce leaps 6 tiles, over cliffs too. Hunts workers.',
  tier: 1, from: 'den', gas: 'low',
  supply: 1, hp: 70, armor: 0, speed: 4.2, sight: 9, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Claws', fx: FX.fur, damage: 4, hits: 2, cooldown: 0.75, range: 0.5, targets: 'ground', bonus: { light: 2 } }],
  abilities: {
    pounce: { name: 'Pounce', fx: FX.fur, desc: 'Leaps up to 6 tiles to a point, over cliffs and walls.', target: 'point', range: 6, cooldown: 10, effect: leap(6) },
  },
  art: model(prowlerArt),
  sound: { attack: S.slash, death: S.growl, ready: S.growl, ability: { pounce: S.whistle } },
});

// --- Bruin -------------------------------------------------------------------------

function bruinArt(v: View): Clips {
  const f = folk(v, { skin: KIND.kodiak.fur, s: 1.1, hip: 0.52, hunch: 0.2, bulk: 1.4, belly: 1.24, arm: 1.12, grip: [[0.12, 0.84, 0.0], [0.46, -0.64, -0.46]] });
  patch(v, f.body, add(f.chest, [0.22, 0, -0.24]), [0.36, 0.44, 0.36], ['#f3bb8c', '#b8744a']);
  // a kilt in its colours, held up by the last buckle that still fits
  v.lathe(add(f.hips, [0, 0, -0.3]), [0, 0, 0.32], [[0, 0.6], [0.5, 0.58], [1, 0.5]], T.team, { part: 'body', near: f.body + 1e-3, flat: 1.1 });
  v.hoop(add(f.hips, [0, 0, -0.24]), UP, 0.6, 'team-light', 0.05, { part: 'body', near: f.body + 2e-3, flat: 1.1 });
  v.hoop(add(f.hips, [0, 0, 0.0]), UP, 0.53, v.ink, 0.16, { part: 'body', near: f.body + 3e-3, flat: 1.1 });
  v.hoop(add(f.hips, [0, 0, 0.0]), UP, 0.53, T.leather[0], 0.11, { part: 'body', near: f.body + 4e-3, flat: 1.1 });
  if (v.sees([1, 0, 0]) > 0) v.disc(add(f.hips, [0.55, 0, 0]), [1, 0, 0.1], 0.13, C.brass, { part: 'body', near: f.body + 5e-3, stroke: v.ink, width: 0.03 });
  // supper
  const pot = add(f.hips, [0.1, -0.68, -0.12]);
  const jar = v.lathe(add(pot, [0, 0, -0.16]), [0, 0, 0.34], [[0, 0.13], [0.45, 0.2], [0.85, 0.16], [1, 0.18]], T.honey, { part: 'body' });
  v.disc(add(pot, [0, 0, 0.18]), UP, 0.17, C.honey, { part: 'body', near: jar + 1e-3, stroke: v.ink, width: 0.03 });
  // half a barrel makes a shoulder guard
  const guard = f.near[1] + 2e-3;
  v.lathe(add(f.shoulders[1], [0, -0.02, -0.04]), [0, -0.14, 0.26], [[0, 0.3], [0.5, 0.27], [1, 0.12]], T.wood, { part: 'arm-l', near: guard });
  v.hoop(add(f.shoulders[1], [0, -0.05, 0.04]), [0, -0.47, 0.88], 0.295, v.ink, 0.07, { part: 'arm-l', near: guard + 1e-3 });
  bearHead(v, add(f.head, [0.1, 0, 0.02]), { kind: KIND.kodiak, s: 1.42, brow: 0.9, mouth: 'grit' });
  // a tree, minus the tree
  const [r] = f.hands;
  const near = f.near[0] + (v.sees([0, 1, 0.2]) > 0 ? 6e-3 : -6e-3);
  const M = (x: number, z: number): V3 => add(add(r, facing(v, x)), [x * 0.16 * v.s - z * 0.1, z * 0.1 + x * 0.16 * v.c, z]);
  v.limb(M(0, -0.42), M(0, 0.6), 0.06, T.wood, { part: 'arm-r', near });
  v.cyl(M(-0.42, 0.74), M(0.42, 0.74), 0.23, T.bark, { part: 'arm-r', near: near + 1e-3, cap: C.plank });
  for (const x of [-0.26, 0.24]) v.cyl(M(x - 0.045, 0.74), M(x + 0.045, 0.74), 0.255, T.iron, { part: 'arm-r', near: near + 2e-3 + x * 1e-4, cap: T.bark[0] });
  for (const [i, p] of ([[0.3, 0.56, 0.62], [-0.3, -0.62, 0.5]] as const).entries()) bee(v, add(f.head, p), \`bee\${i}\`);
  return groove(v, [{ part: 'head', at: add(f.chest, [0.06, 0, 0.2]), loose: 1.3 }, { part: 'arm-r', at: f.shoulders[0], loose: 2.4 }, { part: 'arm-l', at: f.shoulders[1], loose: 1.6 }], { beat: 2.8, step: 0.6, hop: 0.05, sway: 2.6, eyes: 'head', hit: 1.1, force: 1.4, idle: [drift('bee0', 1.1, -0.16), bob('bee1', 0.8, 0.12)], move: [drift('bee0', 0.8, -0.16)], attack: [drift('bee0', 0.6, -0.2), bob('bee1', 0.5, 0.16)] });
}

export const bruin = b.unit({
  name: 'Bruin',
  desc: 'A Kodiak giant with a log maul. Tough and hungry; its Roar frightens nearby enemies into slowing down. Usually chased by the bees of its last raid.',
  tier: 1, from: 'den', requires: ['workshop'], gas: 'none',
  supply: 2, hp: 220, armor: 1, speed: 3.5, sight: 8, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Maul', fx: FX.fur, damage: 14, cooldown: 1.1, range: 0.5, targets: 'ground' }],
  abilities: {
    roar: {
      name: 'Roar', fx: FX.steam, desc: 'Enemies within 3 tiles are slowed by 40 % for 3 seconds.',
      target: 'self', cooldown: 25, effect: area(3, 'enemies', status({ speed: -0.4 }, 3)),
    },
  },
  art: model(bruinArt),
  sound: { attack: S.whack, death: S.growl, ready: S.roar, ability: { roar: S.roar } },
});

// --- Shaman -----------------------------------------------------------------------

/** A young fir \`h\` tall growing at \`at\`. */
function fir(v: View, at: V3, h: number, near: number, part: string): void {
  v.limb(at, add(at, [0, 0, h * 0.3]), h * 0.06, T.bark, { part, near });
  for (const [i, [z, r]] of ([[0.2, 0.3], [0.44, 0.24], [0.66, 0.16]] as const).entries()) v.lathe(add(at, [0, 0, h * z]), [0, 0, h * 0.36], [[0, h * r], [0.3, h * r * 0.7], [1, 0.005]], i % 2 ? ['#7fc05a', '#2c6a2e'] : ['#69ad4c', '#245a2a'], { part, near: near + (i + 1) * 1e-3 });
}

function shamanArt(v: View): Clips {
  const f = beast(v, { fur: KIND.spirit.fur, s: 0.92, hip: 0.32, len: 0.4, girth: 0.38, chest: 1.08, rump: 1.12, leg: 0.135, neck: [0.4, 0, 0.12], neckR: 0.24 });
  // a blanket under the forest
  v.lathe([-0.42, 0, 0.44], [0.72, 0, 0.02], [[0, 0.38], [0.5, 0.4], [1, 0.395]], T.team, { part: 'body', near: f.body + 1e-3 });
  for (const x of [-0.36, 0.24]) v.hoop([x, 0, 0.45], [1, 0, 0], 0.39, C.honey, 0.05, { part: 'body', near: f.body + 2e-3 });
  const moss = v.mass([{ at: [-0.08, 0, 0.72], r: [0.5, 0.36, 0.16] }, { at: [-0.4, 0.06, 0.66], r: [0.24, 0.28, 0.13] }], ['#9acb58', '#4b7a2c'], { part: 'body', near: f.body + 0.02 });
  const ground = (x: number, y: number): V3 => [x, y, 0.82];
  const order = (x: number, y: number): number => moss + 0.03 + v.near([x, y, 0]) * 0.05;
  for (const [x, y, k] of [[0.26, -0.2, 0.09], [-0.5, 0.18, 0.08]] as const) {
    v.limb(ground(x, y), add(ground(x, y), [0, 0, k]), k * 0.45, T.canvas, { part: 'body', near: order(x, y) });
    v.lathe(add(ground(x, y), [0, 0, k * 0.8]), [0, 0, k * 1.2], [[0, k * 1.2], [0.5, k], [1, k * 0.2]], ['#ff7a5e', '#b3271f'], { part: 'body', near: order(x, y) + 1e-3 });
  }
  fir(v, ground(-0.42, -0.12), 0.62, order(-0.42, -0.12), 'trees');
  fir(v, ground(-0.16, 0.16), 0.86, order(-0.16, 0.16), 'trees');
  fir(v, ground(0.12, -0.06), 0.56, order(0.12, -0.06), 'trees');
  const h = bearHead(v, add(f.head, [0.06, 0, 0.02]), { kind: KIND.spirit, s: 1.18, brow: -0.7, iris: '#3f8f86' });
  if (v.sees(h.way([1, 0, 0.1])) > 0) {
    const beard = v.lathe(h.at(0.16, 0, -0.12), mul(h.way([0.3, 0, -1]), 0.62), [[0, 0.2], [0.3, 0.25], [0.6, 0.17], [1, 0.01]], ['#ffffff', '#c4b8a8'], { part: 'head', near: v.near(f.head) + 0.03 });
    for (const y of [0.1, 0, -0.1]) v.curve([h.at(0.36, y, -0.28), h.at(0.38, y * 0.8, -0.4), h.at(0.36, y * 0.3, -0.52)], '#a89a8a', 0.028, { part: 'head', near: beard + 1e-3 });
  }
  // branches for horns, storm between them
  for (const y of [1, -1]) {
    const pts = [h.at(-0.02, 0.14 * y, 0.24), h.at(-0.06, 0.3 * y, 0.46), h.at(0.04, 0.34 * y, 0.74)];
    const near = v.near(pts[1]!) - 0.02;
    v.tube(pts, [0.055, 0.045, 0.018], T.bark, { part: 'head', near, width: 0.024 });
    v.tube([pts[1]!, h.at(-0.1, 0.48 * y, 0.6)], [0.034, 0.014], T.bark, { part: 'head', near: near - 1e-3, width: 0.022 });
    v.blade(pts[2]!, h.at(0.06, 0.5 * y, 0.84), 0.07, [1, 0, 0.4], ['#a9da62', '#4b7a2c'], { part: 'head', near: near + 1e-3 });
  }
  const orb = h.at(0.04, 0, 0.62);
  v.glow(orb, 0.36, C.bolt, { part: 'storm', near: h.near + 0.03 });
  v.mass([{ at: orb, r: 0.12 }], [C.white, '#5fb2ff'], { part: 'orb', near: h.near + 0.031 });
  const [ox, oy] = v.at(orb);
  const [tx, ty] = v.at(h.at(0.7, 0, 0.3));
  v.paint(h.near + 0.032, bolt(ox, oy, tx, ty, 'zap'));
  return groove(v, [{ part: 'head', at: f.head, loose: 1.5 }, { part: 'trees', at: [-0.15, 0, 0.8], loose: 2.8 }], { beat: 3.4, step: 0.56, hop: 0.04, sway: 1.8, eyes: 'head', hit: 1.4, force: 0.8, hidden: ['zap'], idle: [pulse('storm', 1.6, 0.4), throb('orb', 1.6, 1.15)], move: [throb('orb', 0.8, 1.15)], attack: [flash('zap', 1.4), flash('storm', 1.4), throb('orb', 1.4, 1.3)] });
}

export const shaman = b.unit({
  name: 'Shaman',
  desc: 'An ancient bear with a forest growing on its back. Lightning from its branches jumps between enemies. Lightning Shield wraps an ally in sparks; Purge strips spells off an enemy.',
  tier: 2, from: 'den', requires: ['armory'], gas: 'high',
  supply: 2, hp: 95, armor: 0, speed: 2.9, sight: 8, size: 'small', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 50 },
  weapons: [{
    name: 'Chain Lightning', fx: FX.storm, damage: 8, cooldown: 1.4, range: 5, targets: 'both',
    bounce: { count: 2, range: 3 }, projectile: { speed: 22, look: 'orb' },
  }],
  abilities: {
    purge: {
      name: 'Purge', fx: FX.storm, desc: 'Strips an enemy of its spells and slows it by 70 % for 3 seconds. Summoned units take 200 damage.',
      target: 'enemy', range: 7, energy: 75, only: { units: true },
      effect: sequence(dispel(), status({ speed: -0.7 }, 3), damage(0, { summoned: 200 })),
    },
    lightningShield: {
      name: 'Lightning Shield', fx: FX.storm, desc: 'Sparks circle an ally for 20 seconds, dealing 20 damage per second to enemies around it.',
      target: 'ally', range: 7, energy: 100, only: { units: true },
      effect: zone(1.5, 20, 'enemies', damage(10), 0.5, 'sparks'),
    },
  },
  art: model(shamanArt),
  sound: { attack: S.zap, death: S.growl, ready: S.drum, ability: { purge: S.hush, lightningShield: S.zap } },
});

// --- Shade ------------------------------------------------------------------------

const SUIT: Tones = ['#8592b4', '#232839'];
const NIGHT = '#a5ffdb';

function shadeArt(v: View): Clips {
  const f = folk(v, { skin: SUIT, feet: T.iron, hands: T.iron, s: 1.02, hip: 0.78, hunch: 0.1, bulk: 1.26, belly: 0.58, arm: 0.92, grip: [[0.3, 0.34, -0.24], [0.74, 0.08, -0.12]] });
  const front = v.sees([1, 0, 0.1]) > 0;
  const chest = (x: number, y: number, z: number): V3 => add(f.chest, [x, y, z]);
  // a stealth suit: plates outside, light in the seams
  const plate = (x: number, y: number, z: number): V3 => front ? chest(x, y, z) : chest(-x * 0.9, y, z);
  v.face([plate(0.29, 0.34, 0.16), plate(0.32, 0, 0.2), plate(0.29, -0.34, 0.16), plate(0.35, -0.27, -0.1), plate(0.33, 0, -0.27), plate(0.35, 0.27, -0.1)], T.team, { part: 'body', both: true, near: f.body + 1e-3, width: 0.03 });
  v.hoop(add(f.hips, [0, 0, 0.08]), UP, 0.25, v.ink, 0.17, { part: 'body', near: f.body + 2e-3 });
  v.hoop(add(f.hips, [0, 0, 0.08]), UP, 0.25, T.iron[0], 0.1, { part: 'body', near: f.body + 3e-3 });
  for (const [y, part] of [[1, 'legs-a'], [-1, 'legs-b']] as const) {
    const near = v.near([0, 0.2 * y, 0.42]) + 0.02;
    if (v.sees([0.5, y, 0]) > 0) v.curve([[0, 0.38 * y, 0.74], [0.14, 0.4 * y, 0.42], [0.03, 0.36 * y, 0.16]], 'team-light', 0.05, { part, near });
    if (front) v.disc([0.23, 0.25 * y, 0.42], [1, 0.2 * y, 0.3], 0.1, 'team', { part, near: near + 1e-3, stroke: v.ink, width: 0.03 });
  }
  f.shoulders.forEach((sh, i) => v.lathe(add(sh, [0, (i ? 1 : -1) * 0.04, -0.03]), [0, (i ? -1 : 1) * 0.12, 0.18], [[0, 0.21], [0.6, 0.18], [1, 0.07]], T.team, { part: i ? 'arm-l' : 'arm-r', near: f.near[i]! + 1e-3 }));
  // the box that makes it vanish
  if (!front) {
    const box = v.box(chest(-0.34, 0, 0), [0.1, 0.2, 0.24], T.iron, { part: 'body', near: f.body + 2e-3 });
    v.disc(chest(-0.45, 0, 0.04), [-1, 0, 0], 0.12, NIGHT, { part: 'body', near: box + 1e-3, stroke: v.ink, width: 0.03 });
  }
  const h = bearHead(v, add(f.head, [0.02, 0, 0.0]), { kind: KIND.sun, s: 1.08, lift: 10, eyes: false });
  // night goggles with four eyes
  const strap = h.near + 5e-3;
  v.hoop(h.at(0, 0, 0.09), h.way([0.02, 0, 1]), 0.315 * h.s, v.ink, 0.13 * h.s, { part: 'head', near: strap });
  v.hoop(h.at(0, 0, 0.09), h.way([0.02, 0, 1]), 0.315 * h.s, 'team', 0.08 * h.s, { part: 'head', near: strap + 5e-5 });
  if (v.sees(h.way([1, 0, 0.1])) > 0) {
    for (const y of [0.16, -0.16]) v.glow(h.at(0.36, y, 0.12), 0.24 * h.s, '#6dffc4', { part: 'head', near: strap + 1e-4 });
    for (const [y, r] of [[0.25, 0.075], [-0.25, 0.075], [0.095, 0.095], [-0.095, 0.095]] as const) {
      const [n, x] = [h.way([1, y * 1.6, 0.05]), 0.31 - Math.abs(y) * 0.35];
      v.cyl(h.at(x - 0.06, y, 0.1), add(h.at(x, y, 0.1), mul(n, 0.1 * h.s)), r * h.s, T.iron, { part: 'head', near: strap + 2e-4 + (y * v.c > 0 ? 1e-5 : 0) + (r > 0.08 ? 2e-5 : 0), cap: NIGHT });
    }
  }
  // a rifle that whispers
  const G = (x: number, z = 0): V3 => chest(x, 0.24 - x * 0.14, z - 0.1);
  const near = f.near[0] + (v.sees([0.2, 1, 0]) > 0 ? -2e-3 : -0.02);
  v.limb(G(-0.12, -0.06), G(0.16), 0.07, T.iron, { part: 'arm-r', near: near - 1e-4 });
  v.box(G(0.4), [0.28, 0.06, 0.09], T.iron, { part: 'arm-r', near });
  v.cyl(G(0.68), G(0.92), 0.045, T.steel, { part: 'arm-r', near: near - 1e-4 });
  v.cyl(G(0.9), G(1.24), 0.08, T.iron, { part: 'arm-r', near: near + 1e-4, cap: C.nose });
  v.cyl(G(0.2, 0.18), G(0.54, 0.18), 0.066, T.iron, { part: 'arm-r', near: near + 1e-4, cap: NIGHT });
  // the mission, on its wrist
  const wrist = add(f.hands[1], [-0.16, -0.06, 0.12]);
  const beam = f.near[1] + 5e-3;
  v.glow(add(wrist, [0, 0, 0.18]), 0.28, '#6fe6ff', { part: 'holo', near: beam });
  v.face([add(wrist, facing(v, -0.13)), add(wrist, facing(v, 0.13)), add(add(wrist, facing(v, 0.16)), [0, 0, 0.26]), add(add(wrist, facing(v, -0.16)), [0, 0, 0.26])], '#9ff0ffd0', { part: 'holo', both: true, near: beam + 1e-3, stroke: '#e9fdff', width: 0.022 });
  flash3(v, G(1.32), 0.8);
  return groove(v, [{ part: 'head', at: chest(0, 0, 0.2), loose: 1.1 }, { part: 'arm-r', at: f.shoulders[0], loose: 1.4 }, { part: 'arm-l', at: f.shoulders[0], loose: 1.4 }], { beat: 2.4, step: 0.42, hop: 0.05, sway: 1.6, hit: 1.07, force: 0.5, hidden: ['flash'], idle: [pulse('holo', 1.8, 0.5)], move: [], attack: [flash('flash', 1.07)] });
}

export const shadeAgent = b.unit({
  name: 'Shade',
  desc: 'Special agent in a stealth suit. Vanish cloaks it; Snipe lands a slow, deadly shot on a living target; Moonfall drops a satellite on a spot after 10 seconds.',
  tier: 3, from: 'den', requires: ['observatory'], gas: 'high',
  supply: 3, hp: 100, armor: 0, speed: 3.94, sight: 11, size: 'medium', attributes: ['bio', 'psionic'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Whisper Rifle', fx: FX.steel, damage: 10, cooldown: 1.07, range: 6, targets: 'both', bonus: { light: 10 }, projectile: { speed: 30, look: 'bullet' } }],
  abilities: {
    vanish: {
      name: 'Vanish', fx: FX.star, desc: 'Cloaks for 15 seconds: unseen without a detector.',
      target: 'self', energy: 50, effect: status({ cloak: true }, 15),
    },
    snipe: {
      name: 'Snipe', fx: FX.star, desc: 'Aims for 1.2 seconds, then deals 150 damage to a living (bio) target.',
      target: 'enemy', range: 10, energy: 50, only: { attributes: ['bio'] },
      effect: delay(1.2, damage(150)),
    },
    moonfall: {
      name: 'Moonfall', fx: FX.star, desc: 'Marks a spot; 10 seconds later a satellite lands on it for 120 damage (+150 to buildings) within 2.5 tiles.',
      target: 'point', range: 12, energy: 125,
      effect: delay(10, area(2.5, 'enemies', damage(120, { structure: 150 }))),
    },
  },
  art: model(shadeArt, 1.2),
  sound: { attack: S.bolt, death: S.growl, ready: S.hush, ability: { vanish: S.hush, snipe: S.bolt, moonfall: S.aurora } },
});
`;export{e as default};
