const n=`// Bears on foot: the builder, the Den's fighters and its two casters. Each has its own build: a bear on all
// fours, a pile of cubs, a bear-taur, a werebear, a bear-headed giant, a walking forest and a bear of stars.
import { area, blink as leap, damage, delay, dispel, sequence, status, zone } from '@slopwar/api';
import { b } from '../ids.ts';
import { add, bob, bolt, drift, flash, flash3, lunge3, model, mul, pulse, recoil3, sway, swing3, throb, type V3 } from '@slopwar/api/kit';
import { armClips, bear, bearClips, biped, quad, upper } from '../model.ts';
import { C, FUR, FX, S, type Fur } from '../art.ts';

// --- Hardhat -----------------------------------------------------------------------

export const hardhat = b.unit({
  name: 'Hardhat',
  desc: 'Builder bear. Gathers, stays on site until a building is done and repairs machines and buildings.',
  tier: 1, from: 'lodge', worker: true,
  supply: 1, hp: 45, armor: 0, speed: 4.3, sight: 8, size: 'small', attributes: ['light', 'bio', 'mech'],
  weapons: [{ name: 'Big Wrench', fx: FX.steel, damage: 5, cooldown: 1.07, range: 0.5, targets: 'ground' }],
  art: model((v) => {
    const f = bear(v, { fur: FUR.brown, s: 0.84, hat: 'hardhat' });
    const k = f.s;
    for (const y of [1, -1]) v.box(add(f.back, [-0.08 * k, 0.4 * y * k, -0.26 * k]), [0.17 * k, 0.07 * k, 0.14 * k], [C.wood, C.darkWood], { part: 'body' });
    v.curve([add(f.back, [-0.08 * k, 0.4 * k, -0.14 * k]), add(f.back, [-0.08 * k, 0, 0.06 * k]), add(f.back, [-0.08 * k, -0.4 * k, -0.14 * k])], C.darkWood, 0.06 * k, { part: 'body', near: v.onto(f.body, [0, 0, 1], 2) });
    v.disc(add(f.back, [-0.08 * k, 0, 0.05 * k]), [0, 0, 1], 0.07 * k, 'team', { part: 'body', near: v.onto(f.body, [0, 0, 1], 3), stroke: C.ink, width: 0.012 });
    const grip = v.onto(f.skull, [1, 0, 0], 8);
    v.limb(add(f.mouth, [0, -0.3 * k, 0.03 * k]), add(f.mouth, [0, 0.26 * k, 0.03 * k]), 0.028 * k, FUR.steel, { part: 'head', near: grip });
    v.box(add(f.mouth, [0, 0.33 * k, 0.03 * k]), [0.05 * k, 0.06 * k, 0.07 * k], FUR.steel, { part: 'head', near: grip + 1e-4 });
    return bearClips(v, { period: 0.42, attack: [swing3(v, 'head', 0.55, 18, -22)] });
  }),
  sound: { attack: S.clank, death: S.growl, ready: S.whistle },
});

// --- Slinger ----------------------------------------------------------------------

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
  art: model((v) => {
    const low = bear(v, { fur: FUR.black, s: 0.62 });
    v.mass([{ at: add(low.back, [-0.3, 0.16, -0.05]), r: [0.13, 0.1, 0.1] }], [C.canvas, C.darkCanvas], { part: 'body' });
    const second = bear(v, { fur: FUR.brown, s: 0.5, bust: true, at: add(low.back, [-0.03, 0, -0.165]) });
    const top = bear(v, { fur: FUR.grizzly, s: 0.42, bust: true, hat: 'cap', at: add(second.back, [0.04, 0, -0.06]) });
    const grip = add(top.snout, [0.1, 0, -0.08]);
    const fork = add(grip, [0.06, 0, 0.12]);
    const [l, r] = [add(fork, [0.06, -0.13, 0.13]), add(fork, [0.06, 0.13, 0.13])];
    const pouch = add(top.head, [0.02, 0, 0.16]);
    v.limb(grip, fork, 0.024, FUR.wood, { part: 'sling' });
    v.limb(fork, l, 0.02, FUR.wood, { part: 'sling' });
    v.limb(fork, r, 0.02, FUR.wood, { part: 'sling' });
    v.line(l, pouch, C.pink, 0.016, { part: 'sling' });
    v.line(r, pouch, C.pink, 0.016, { part: 'sling' });
    v.mass([{ at: pouch, r: 0.035 }], [C.darkWood, C.ink], { part: 'sling' });
    v.mass([{ at: add(fork, [0.3, 0, 0.1]), r: 0.05 }], [C.stone, C.darkStone], { part: 'stone' });
    return bearClips(v, {
      period: 0.4,
      hidden: ['stone'],
      attack: [recoil3(v, 'sling', 0.61, 0.12), flash('stone', 0.61), recoil3(v, 'head', 0.61, 0.03)],
    });
  }),
  sound: { attack: S.sling, death: S.growl, ready: S.whistle, ability: { 'honey-rush': S.heal } },
});

// --- Timberjack -------------------------------------------------------------------

export const timberjack = b.unit({
  name: 'Timberjack',
  desc: 'A bear-taur: a grizzly\\'s body below, a lumberjack in plaid above, hurling hatchets. Bonus against armored; each hit slows.',
  tier: 1, from: 'den', requires: ['workshop'], gas: 'low',
  supply: 2, hp: 125, armor: 1, speed: 3.15, sight: 10, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{
    name: 'Hatchet Throw', fx: FX.wood, damage: 10, cooldown: 1.07, range: 6, targets: 'ground', bonus: { armored: 10 },
    slow: { amount: 0.5, duration: 1.07 }, projectile: { speed: 18, look: 'axe' },
  }],
  art: model((v) => {
    const q = quad(v, { fur: FUR.grizzly, s: 0.95 });
    const k = q.s;
    const at = (x: number, y: number, z: number) => add(q.back, [x * k, y * k, z * k]);
    v.cyl(at(-0.32, -0.36, -0.02), at(-0.32, 0.36, -0.02), 0.1 * k, [C.wood, C.darkWood], { part: 'body', cap: C.plank });
    v.cyl(at(-0.14, -0.33, 0.08), at(-0.14, 0.33, 0.08), 0.09 * k, [C.wood, C.darkWood], { part: 'body', cap: C.plank });
    const f = upper(v, add(q.neck, [-0.38 * k, 0, 0.08 * k]), { fur: FUR.grizzly, s: 0.88, skin: FUR.team, hat: 'beanie', bulk: 1.1 });
    for (const dz of [-0.1, 0.06, 0.22]) v.curve([add(f.chest, [0.05, 0.3, dz]), add(f.chest, [0.27, 0, dz + 0.02]), add(f.chest, [0.05, -0.3, dz])], '#00000040', 0.035, { part: 'body', near: v.onto(f.body, [1, 0, 0], 2) });
    v.curve([add(f.chest, [0.1, 0.32, -0.38]), add(f.chest, [0.3, 0, -0.42]), add(f.chest, [0.1, -0.32, -0.38])], C.darkWood, 0.05, { part: 'body', near: v.onto(f.body, [1, 0, 0], 3) });
    const [hand] = f.hands;
    const tip = add(hand, [-0.06, 0.02, 0.4]);
    v.limb(add(hand, [0.02, 0, -0.06]), tip, 0.025, FUR.wood, { part: 'arm-r' });
    v.face([add(tip, [-0.02, 0, 0.02]), add(tip, [0.16, 0, 0.08]), add(tip, [0.2, 0, -0.1]), add(tip, [0.02, 0, -0.08])], FUR.steel, { part: 'arm-r', both: true });
    return armClips(v, { period: 0.56, attack: [swing3(v, 'arm-r', 1.07, 40, -80), lunge3(v, 'body', 1.07, 0.04)] });
  }, 1.2),
  sound: { attack: S.chop, death: S.growl, ready: S.growl },
});

// --- Prowler ----------------------------------------------------------------------

export const prowler = b.unit({
  name: 'Prowler',
  desc: 'A werebear: a lean sun bear hunched on two legs with steel claws to its knees. Fast; Pounce leaps 6 tiles, over cliffs too. Hunts workers.',
  tier: 1, from: 'den', gas: 'low',
  supply: 1, hp: 70, armor: 0, speed: 4.2, sight: 9, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Steel Claws', fx: FX.steel, damage: 4, hits: 2, cooldown: 0.75, range: 0.5, targets: 'ground', bonus: { light: 2 } }],
  abilities: {
    pounce: { name: 'Pounce', fx: FX.fur, desc: 'Leaps up to 6 tiles to a point, over cliffs and walls.', target: 'point', range: 6, cooldown: 10, effect: leap(6) },
  },
  art: model((v) => {
    const f = biped(v, { fur: FUR.sun, s: 0.72, hunch: 1, arms: 1.35, bulk: 0.9, paws: FUR.steel, claws: true, hat: 'bandana', pants: FUR.team });
    v.disc(add(f.chest, [0.24, 0, 0.06]), [1, 0, 0.5], 0.11, '#f2d48a', { part: 'body', near: v.onto(f.body, [1, 0, 0.5], 2) });
    for (const y of [1, -1]) v.line(add(f.chest, [-0.05, 0.26 * y, -0.46]), add(f.chest, [0.02, 0.3 * y, -0.56]), 'team-dark', 0.04, { part: 'body' });
    return armClips(v, {
      period: 0.34,
      idle: [sway('head-tails', 1.4, 10)],
      move: [sway('head-tails', 0.3, 16)],
      attack: [lunge3(v, 'body', 0.38, 0.08), lunge3(v, 'head', 0.38, 0.14), swing3(v, 'arm-r', 0.38, 30, -60), swing3(v, 'arm-l', 0.38, -20, 50)],
    });
  }),
  sound: { attack: S.slash, death: S.growl, ready: S.growl, ability: { pounce: S.whistle } },
});

// --- Bruin -------------------------------------------------------------------------

export const bruin = b.unit({
  name: 'Bruin',
  desc: 'A bear-headed giant with a log maul. Tough and hungry; its Roar frightens nearby enemies into slowing down. Usually chased by the bees of its last raid.',
  tier: 1, from: 'den', requires: ['workshop'], gas: 'none',
  supply: 2, hp: 220, armor: 1, speed: 3.5, sight: 8, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Maul', fx: FX.fur, damage: 14, cooldown: 1.1, range: 0.5, targets: 'ground' }],
  abilities: {
    roar: {
      name: 'Roar', fx: FX.steam, desc: 'Enemies within 3 tiles are slowed by 40 % for 3 seconds.',
      target: 'self', cooldown: 25, effect: area(3, 'enemies', status({ speed: -0.4 }, 3)),
    },
  },
  art: model((v) => {
    const f = biped(v, { fur: FUR.kodiak, s: 1.02, bulk: 1.35, hunch: 0.15, arms: 1.05, skin: ['#e0ae80', '#8f5d3c'], pants: [C.wood, C.darkWood] });
    const k = f.s;
    f.shoulders.forEach((sh, i) => {
      const y = i ? -1 : 1;
      v.box(add(sh, [0, 0.04 * y * k, 0.1 * k]), [0.17 * k, 0.15 * k, 0.05 * k], [C.plank, C.darkWood], { part: i ? 'arm-l' : 'arm-r', pitch: 0, yaw: 0 });
      v.disc(add(sh, [0, 0.04 * y * k, 0.16 * k]), [0, 0, 1], 0.035 * k, C.brass, { part: i ? 'arm-l' : 'arm-r', stroke: C.darkBrass, width: 0.01 });
    });
    v.curve([add(f.shoulders[0], [0.12, -0.04, 0]), add(f.chest, [0.33, 0, -0.1]), add(f.chest, [0.16, -0.36, -0.5])], 'team', 0.09, { part: 'body', near: v.onto(f.body, [1, 0, 0], 2) });
    const pot = add(f.chest, [0.02, -0.44, -0.6]);
    v.cyl(pot, add(pot, [0, 0, 0.2 * k]), 0.12 * k, [C.honey, C.darkBrass], { part: 'body', cap: '#ffd76a' });
    const [hand] = f.hands;
    const end = add(f.shoulders[0], [-0.38 * k, 0.12 * k, 0.5 * k]);
    v.limb(hand, end, 0.045 * k, FUR.wood, { part: 'arm-r' });
    v.cyl(add(end, [0, -0.2 * k, 0]), add(end, [0, 0.2 * k, 0]), 0.14 * k, [C.wood, C.darkWood], { part: 'arm-r', cap: C.plank });
    for (const y of [-0.13, 0.13]) v.cyl(add(end, [0, (y - 0.025) * k, 0]), add(end, [0, (y + 0.025) * k, 0]), 0.15 * k, FUR.iron, { part: 'arm-r', cap: C.iron });
    for (const [i, p] of ([[0.3, 0.42, 0.34], [0.12, -0.46, 0.5]] as const).entries()) {
      const at = add(f.head, mul(p, k));
      v.disc(add(at, [-0.02, 0, 0.06]), [0, 0, 1], 0.06, '#ffffffb0', { part: \`bee\${i}\`, both: true, near: v.near(at) + 1e-4 });
      v.mass([{ at, r: [0.07, 0.05, 0.05] }], [C.honey, C.darkBrass], { part: \`bee\${i}\` });
    }
    return armClips(v, {
      period: 0.6,
      idle: [drift('bee0', 0.8, 0.12), bob('bee1', 0.6, 0.1)],
      move: [drift('bee0', 0.5, -0.2)],
      attack: [swing3(v, 'arm-r', 1.1, 30, -95), lunge3(v, 'body', 1.1, 0.06), lunge3(v, 'head', 1.1, 0.1), drift('bee0', 0.5, 0.15), bob('bee1', 0.4, 0.12)],
    });
  }),
  sound: { attack: S.whack, death: S.growl, ready: S.roar, ability: { roar: S.roar } },
});

// --- Shaman -----------------------------------------------------------------------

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
  art: model((v) => {
    const f = bear(v, { fur: FUR.elder, s: 0.92 });
    const k = f.s;
    const at = (x: number, y: number, z: number) => add(f.back, [x * k, y * k, z * k]);
    const moss: Fur = [C.moss, '#34531c'];
    const leaf: Fur = [C.leaf, '#25551d'];
    const mound = v.mass([{ at: at(0.02, 0, -0.06), r: [0.5 * k, 0.44 * k, 0.17 * k] }, { at: at(-0.36, 0.1, -0.1), r: [0.22 * k, 0.24 * k, 0.12 * k] }], moss, { part: 'body' });
    for (const [x, y, h] of [[0.3, 0.28, 0.1], [-0.42, -0.24, 0.08]] as const) {
      const foot = at(x, y, 0.02);
      v.limb(foot, add(foot, [0, 0, h * k]), 0.025 * k, [C.canvas, C.darkCanvas], { part: 'body', near: v.onto(mound, [0, 0, 1], 2) });
      v.mass([{ at: add(foot, [0, 0, (h + 0.02) * k]), r: [0.07 * k, 0.07 * k, 0.035 * k] }], ['#e0553a', '#8a2a1a'], { part: 'body', near: v.onto(mound, [0, 0, 1], 3) });
    }
    const root = at(-0.12, 0, 0.02);
    const fork = at(-0.06, 0, 0.5);
    const trunk = v.limb(root, fork, 0.06 * k, FUR.wood, { part: 'body' });
    const knot = add(root, [0.01 * k, 0, 0.3 * k]);
    v.cyl(add(knot, [0, 0, -0.04 * k]), add(knot, [0, 0, 0.04 * k]), 0.075 * k, FUR.team, { part: 'body', near: trunk + 1e-4, cap: 'team-light' });
    const tips = ([[0.3, 0.32, 0.38], [-0.34, -0.3, 0.32], [-0.04, 0.04, 0.56]] as const).map(([x, y, z]) => add(fork, [x * k, y * k, z * k]));
    for (const t of tips) {
      v.limb(fork, t, 0.035 * k, FUR.wood, { part: 'body' });
      v.mass([{ at: t, r: 0.21 * k }, { at: add(t, [0.1 * k, 0.08 * k, -0.07 * k]), r: 0.14 * k }], leaf, { part: 'body' });
    }
    for (const y of [1, -1]) {
      const base = add(f.head, [-0.08 * k, 0.16 * y * k, 0.22 * k]);
      const tip = add(base, [-0.12 * k, 0.12 * y * k, 0.26 * k]);
      v.limb(base, tip, 0.025 * k, FUR.wood, { part: 'head' });
      v.mass([{ at: tip, r: 0.06 * k }], leaf, { part: 'head' });
    }
    const orb = add(fork, [0.02, 0, 0.14 * k]);
    v.glow(orb, 0.3, C.spirit, { part: 'orb-glow', near: v.near(orb) + 0.01 });
    v.mass([{ at: orb, r: 0.08 * k }], [C.white, C.spirit], { part: 'orb', near: v.near(orb) + 0.011 });
    const [ox, oy] = v.at(orb);
    const [tx, ty] = v.at(add(f.snout, [0.12, 0, 0.28]));
    v.paint(v.near(orb) + 0.012, bolt(ox, oy, tx, ty, 'zap'));
    return bearClips(v, {
      period: 0.56,
      hidden: ['zap'],
      idle: [pulse('orb-glow', 1.6, 0.3), throb('orb', 1.6, 1.15)],
      move: [pulse('orb-glow', 0.8, 0.3)],
      attack: [flash('zap', 1.4), flash('orb-glow', 1.4), throb('orb', 1.4, 1.3)],
    });
  }),
  sound: { attack: S.zap, death: S.growl, ready: S.drum, ability: { purge: S.hush, lightningShield: S.zap } },
});

// --- Shade ------------------------------------------------------------------------

const SKY: Fur = ['#5862c8', '#151a40'];
/** The Big Dipper across a bear's back: x along the back, y across it. */
const DIPPER: readonly (readonly [number, number])[] = [[-0.66, 0.12], [-0.44, 0.18], [-0.22, 0.12], [0, 0.06], [0.08, -0.18], [0.34, -0.2], [0.36, 0.06]];

export const shadeAgent = b.unit({
  name: 'Shade',
  desc: 'A bear made of night sky, the Big Dipper on its back, shooting star shards. Vanish cloaks it; Snipe lands a slow, deadly shot on a living target; Moonfall calls a falling star down on a spot after 10 seconds.',
  tier: 3, from: 'den', requires: ['observatory'], gas: 'high',
  supply: 3, hp: 100, armor: 0, speed: 3.94, sight: 11, size: 'medium', attributes: ['bio', 'psionic'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Star Shard', fx: FX.star, damage: 10, cooldown: 1.07, range: 6, targets: 'both', bonus: { light: 10 }, projectile: { speed: 30, look: 'feather' } }],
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
      name: 'Moonfall', fx: FX.star, desc: 'Marks a spot; 10 seconds later a falling star deals 120 damage (+150 to buildings) within 2.5 tiles.',
      target: 'point', range: 12, energy: 125,
      effect: delay(10, area(2.5, 'enemies', damage(120, { structure: 150 }))),
    },
  },
  art: model((v) => {
    const f = bear(v, { fur: SKY, s: 1.04, muzzle: ['#9aa6ff', '#3c4690'] });
    const k = f.s;
    v.glow(add(f.back, [0, 0, -0.3 * k]), 0.95, '#5f6cff', { part: 'aura', near: -9 });
    const top = v.onto(f.body, [0, 0, 1], 2);
    const stars = DIPPER.map(([x, y]): V3 => add(f.back, [x * k, y * k, (0.05 - x * x * 0.22) * k]));
    stars.slice(1).forEach((p, i) => v.line(stars[i]!, p, 'team-light', 0.02, { part: 'stars', near: top }));
    v.line(stars[3]!, stars[6]!, 'team-light', 0.02, { part: 'stars', near: top });
    for (const p of stars) {
      v.glow(p, 0.09, '#dfe6ff', { part: 'stars', near: top + 1e-5 });
      v.disc(p, [0, 0, 1], 0.035, C.white, { part: 'stars', both: true, near: top + 2e-5 });
    }
    for (const p of [[-0.3, -0.3, -0.2], [0.24, 0.34, -0.26], [0.5, -0.1, -0.1]] as const) v.disc(add(f.back, mul(p, k)), [0, 0.3, 1], 0.018, '#ffffffc0', { part: 'body', both: true, near: v.onto(f.body, [0, 0, 1], 1) });
    const hs = k * 1.12;
    for (const y of [1, -1]) {
      const n: V3 = [0.75, 0.5 * y, 0.32];
      v.disc(add(f.head, mul([0.15, 0.13 * y, 0.08], hs)), n, 0.06 * hs, 'team-light', { part: 'visor', near: v.onto(f.skull, n, 9), stroke: 'team', width: 0.014 });
    }
    const brow = add(f.head, mul([0.12, 0, 0.24], hs));
    v.disc(brow, [0.6, 0, 1], 0.08 * hs, '#fff3b0', { part: 'moon', near: v.onto(f.skull, [0.6, 0, 1], 6) });
    v.disc(add(brow, mul([0.03, 0.035, 0.01], hs)), [0.6, 0, 1], 0.07 * hs, SKY[0], { part: 'moon', near: v.onto(f.skull, [0.6, 0, 1], 7) });
    flash3(v, add(brow, [0.12 * k, 0, 0.06 * k]), 0.7);
    for (const p of f.paws) v.glow(p, 0.16, '#7f8cff', { part: 'wisps', near: v.near(p) - 0.01 });
    return bearClips(v, {
      hidden: ['flash'],
      idle: [pulse('visor', 2, 0.55), pulse('stars', 2.6, 0.5), pulse('aura', 3, 0.5)],
      move: [pulse('visor', 1, 0.55), pulse('wisps', 0.5, 0.6)],
      attack: [pulse('visor', 0.3, 0.6), flash('flash', 1.07), flash('moon', 1.07)],
    });
  }, 1.35),
  sound: { attack: S.bolt, death: S.growl, ready: S.hush, ability: { vanish: S.hush, snipe: S.bolt, moonfall: S.aurora } },
});
`;export{n as default};
