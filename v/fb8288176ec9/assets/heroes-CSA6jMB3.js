const a=`// The two names the Polar kingdom knows by heart, and what one of them wakes.
import { area, cone, damage, projectile, push, sequence, status, zone, type Clips } from '@slopwar/api';
import { UP, add, driftClips, flash, folk, groove, mul, pulse, throb, visage, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { model, shard, walrusHead } from '../model.ts';
import { auroraTail } from './tier2.ts';

// --- Old Tusk ----------------------------------------------------------------------

function oldTuskArt(v: View): Clips {
  const f = folk(v, { skin: T.team, torso: T.team, legs: T.navy, feet: T.iron, hands: T.walrus, s: 0.98, bulk: 1.32, belly: 1.2, hip: 0.5, hunch: 0.12, arm: 1.12, grip: [[0.44, 0.5, -0.22], [0.42, -0.5, -0.1]] });
  // a cape in the king's colours with a fur collar and hem
  const [r, l] = f.shoulders;
  const hem: V3[] = [[-0.62, -0.62, 0.18], [-0.74, 0, 0.12], [-0.62, 0.62, 0.18]];
  const cape = v.face([add(r, [-0.16, 0.02, 0.1]), add(l, [-0.16, -0.02, 0.1]), ...hem], T.team, { part: 'cape', both: true, near: v.near([-0.6, 0, 0.6]) });
  v.curve(hem, v.ink, 0.17, { part: 'cape', near: cape + 1e-3 });
  v.curve(hem, C.snow, 0.12, { part: 'cape', near: cape + 2e-3 });
  v.mass([{ at: add(f.chest, [-0.06, 0, 0.26]), r: [0.36, 0.5, 0.17] }], T.snow, { part: 'body', near: f.body + 0.2 });
  // belt, buttons, epaulettes
  v.hoop(add(f.hips, [0, 0, 0.1]), UP, 0.455, v.ink, 0.15, { part: 'body', near: f.body + 1e-3 });
  v.hoop(add(f.hips, [0, 0, 0.1]), UP, 0.455, T.wood[0], 0.1, { part: 'body', near: f.body + 2e-3 });
  if (v.sees([1, 0, 0]) > 0) {
    v.disc(add(f.hips, [0.46, 0, 0.1]), [1, 0, 0], 0.1, C.lamp, { part: 'body', near: f.body + 4e-3, stroke: v.ink, width: 0.02 });
    for (const y of [1, -1]) for (const z of [0.02, 0.16]) v.disc(add(f.chest, [0.38, 0.13 * y, z - 0.1]), [1, 0.2 * y, 0], 0.045, C.lamp, { part: 'body', near: f.body + 4e-3, stroke: v.ink, width: 0.014 });
  }
  f.shoulders.forEach((sh, i) => v.lathe(add(sh, [0, (i ? -1 : 1) * 0.03, 0.06]), [0, 0, 0.14], [[0, 0.24], [0.6, 0.2], [1, 0.04]], T.brass, { part: i ? 'arm-l' : 'arm-r', near: f.near[i]! + 2e-3 }));
  const h = walrusHead(v, add(f.head, [0.06, 0, 0.0]), 1.12);
  // the marshal's hat, worn broadside
  const hat = v.mass([{ at: h.at(-0.04, 0, 0.3), r: [0.17, 0.44, 0.2] }], T.navy, { part: 'head', near: h.near + 4e-3 });
  v.curve([h.at(0.12, -0.38, 0.32), h.at(0.14, 0, 0.46), h.at(0.12, 0.38, 0.32)], C.lamp, 0.045, { part: 'head', near: v.onto(hat, [1, 0, 0.3], 5) });
  v.disc(h.at(0.15, 0, 0.32), [1, 0, 0.1], 0.085, 'team', { part: 'head', near: v.onto(hat, [1, 0, 0.1], 7), stroke: C.snow, width: 0.03 });
  // a ship's anchor makes a fine hammer
  const [hand] = f.hands;
  const near = f.near[0] - 2e-3;
  const top: V3 = add(hand, [0.26, 0.06, 0.92]);
  v.limb(add(hand, [-0.12, 0, -0.42]), top, 0.055, T.iron, { part: 'arm-r', near });
  v.tube([add(top, [0.3, -0.34, -0.3]), add(top, [0.1, -0.24, 0.02]), add(top, [0, 0, 0.1]), add(top, [0.1, 0.24, 0.02]), add(top, [0.3, 0.34, -0.3])], [0.02, 0.1, 0.12, 0.1, 0.02], T.iron, { part: 'arm-r', near: near + 1e-4 });
  v.limb(add(hand, [-0.02, -0.17, -0.1]), add(hand, [-0.02, 0.17, -0.1]), 0.045, T.brass, { part: 'arm-r', near: near + 2e-4 });
  return groove(v, [{ part: 'head', at: add(f.chest, [0, 0, 0.2]), loose: 1.3 }, { part: 'arm-r', at: r, loose: 1.8 }, { part: 'arm-l', at: l, loose: 1.6 }, { part: 'cape', at: add(f.chest, [-0.2, 0, 0.2]), loose: 3 }], { step: 0.62, hop: 0.05, sway: 2.6, eyes: 'head', hit: 1.1, force: 1.1 });
}

export const oldTusk = b.unit({
  name: 'Old Tusk',
  desc: 'Marshal of the ice. Has buried three wars and an anchor in the last one.',
  tier: 1, from: 'hall-of-names', hero: true, gas: 'low',
  supply: 5, hp: 420, armor: 3, speed: 2.7, sight: 10, size: 'large', attributes: ['armored', 'bio'],
  energy: { max: 200, start: 90 },
  weapons: [{ name: 'Anchor', fx: FX.iron, damage: 26, cooldown: 1.7, range: 1, targets: 'ground', cone: { arc: 80 } }],
  aura: { radius: 6, affects: 'allies', status: { armor: 1 }, fx: FX.ice, level: 3 },
  abilities: {
    slam: {
      name: 'Anchor Drop', fx: FX.ice, desc: 'Cracks the ground: 45 damage and 40 % slower for 3 seconds to everything close.',
      target: 'self', energy: 75, cooldown: 8, autocast: true,
      effect: area(2.6, 'enemies', sequence(damage(45), status({ speed: -0.4 }, 3))),
    },
    avalanche: {
      name: 'Avalanche', fx: FX.snow, desc: 'The hill comes down: 130 damage in a wide cone, thrown back and stunned for 2 seconds.',
      target: 'point', range: 6, energy: 150, cooldown: 90, level: 5,
      effect: cone(7, 60, 'enemies', sequence(damage(130), push(2.5), status({ stun: true }, 2))),
    },
  },
  art: model(oldTuskArt),
  sound: { attack: S.clang, death: S.bellow, ready: S.bellow, ability: { slam: S.crash, avalanche: S.crash } },
});

// --- Borealis ----------------------------------------------------------------------

function borealisArt(v: View): Clips {
  for (const y of [-1, 0, 1]) auroraTail(v, [-0.2, 0.1 * y, 0.42], y * 1.1 + 0.05, 1.15 - Math.abs(y) * 0.15);
  for (const [y, part] of [[1, 'legs-a'], [-1, 'legs-b']] as const) v.mass([{ at: [0.1, 0.16 * y, 0.07], r: [0.2, 0.12, 0.08] }], T.navy, { part });
  // robes of night with the lights at their hem
  const skirt = [[0, 0.46], [0.3, 0.36], [0.7, 0.24], [1, 0.22]] as const;
  const robe = v.lathe([0, 0, 0.08], [0.04, 0, 1.1], skirt, T.navy, { part: 'body' });
  v.gores([0, 0, 0.08], [0.04, 0, 1.1], skirt, 8, [T.team, null], { part: 'body', near: robe + 1e-3, from: 0.04, to: 0.62, turn: Math.PI / 8 });
  v.hoop([0, 0, 0.13], UP, 0.46, C.teal, 0.07, { part: 'body', near: robe + 2e-3 });
  v.hoop([0.02, 0, 0.72], UP, 0.29, C.lamp, 0.07, { part: 'body', near: robe + 2e-3 });
  v.lathe([0.03, 0, 1.0], [0.02, 0, 0.26], [[0, 0.34], [0.5, 0.33], [1, 0.16]], T.snow, { part: 'body', near: robe + 0.04 });
  const f = visage(v, [0.13, 0, 1.44], { fur: T.cream, s: 1.05, r: [0.25, 0.24, 0.21], cheeks: T.snow, snout: { len: 0.17, r: 0.08, fill: T.snow }, ears: { shape: 'point', len: 0.4, w: 0.14, out: 0.35, inner: C.teal }, eyes: { r: 0.055, white: C.teal, iris: C.nose, lid: '#cfdcea', brow: 0.3 } });
  v.disc(f.at(0.2, 0, 0.14), [0.8, 0, 0.6], 0.05, C.violet, { part: 'head', near: f.on([0.8, 0, 0.6], 6) });
  // open paw, and a splinter of the oldest ice turning above it
  v.tube([[0.06, -0.24, 1.02], [0.22, -0.46, 0.84], [0.46, -0.42, 0.94]], [0.12, 0.13, 0.13], T.navy, { part: 'arm-l' });
  v.mass([{ at: [0.5, -0.41, 0.97], r: 0.075 }], T.cream, { part: 'arm-l', near: v.near([0.3, -0.42, 0.92]) + 0.03 });
  const orb: V3 = [0.56, -0.42, 1.24];
  v.glow([0.56, -0.42, 1.38], 0.42, C.teal, { part: 'orb' });
  shard(v, orb, [0, 0, 0.42], 0.11, { part: 'orb', near: v.near(orb) + 0.1 });
  const staff = v.near([0.4, 0.44, 0.8]) + 0.05;
  v.tube([[0.06, 0.24, 1.02], [0.16, 0.48, 0.84], [0.4, 0.44, 0.88]], [0.12, 0.13, 0.12], T.navy, { part: 'staff', near: staff - 2e-3 });
  v.limb([0.42, 0.46, 0.04], [0.44, 0.46, 1.6], 0.035, T.bone, { part: 'staff', near: staff });
  v.mass([{ at: [0.43, 0.45, 0.9], r: 0.075 }], T.cream, { part: 'staff', near: staff + 1e-3 });
  v.hoop([0.44, 0.46, 1.78], [1, 0.2, 0], 0.2, C.lamp, 0.05, { part: 'staff', near: staff + 1e-3 });
  v.hoop([0.44, 0.46, 1.78], [1, 0.2, 0], 0.2, C.lamp, 0.05, { part: 'staff', near: staff + 1e-3, far: true });
  shard(v, [0.44, 0.46, 1.56], [0, 0, 0.5], 0.09, { part: 'staff', near: staff + 2e-3 });
  return groove(v, [{ part: 'head', at: [0.06, 0, 1.24] }, { part: 'staff', at: [0.42, 0.46, 0.04], loose: 1 }, { part: 'arm-l', at: [0.06, -0.24, 1.02], loose: 1.4 }, { part: 'tail', at: [-0.2, 0, 0.42], loose: 3.4 }], { step: 0.5, hop: 0.03, sway: 2, eyes: 'head', force: 0.5, idle: [v.track('orb', 2.2, [{ t: 0, move: [0, 0, 0] }, { t: 0.5, move: [0, 0, 0.12] }, { t: 1, move: [0, 0, 0] }])], move: [], attack: [throb('orb', 0.6, 1.5)] });
}

export const borealis = b.unit({
  name: 'Borealis',
  desc: 'A sage with more tails than answers. Wakes the ice and teaches it manners.',
  tier: 1, from: 'hall-of-names', hero: true, gas: 'normal',
  supply: 5, hp: 250, armor: 1, speed: 2.9, sight: 10, size: 'medium', attributes: ['bio', 'psionic'],
  energy: { max: 250, start: 120 },
  weapons: [{ name: 'Old Ice', fx: FX.ice, damage: 20, cooldown: 1.6, range: 6, targets: 'both', projectile: { speed: 15, look: 'icicle' } }],
  aura: { radius: 6, affects: 'allies', status: { energy: 0.5 }, fx: FX.aurora },
  abilities: {
    snap: {
      name: 'Cold Snap', fx: FX.ice, desc: 'A burst of frost: 40 damage and 30 % slower for 4 seconds.',
      target: 'point', range: 7, energy: 75, cooldown: 6, autocast: true,
      effect: projectile(14, 'icicle', area(2, 'enemies', sequence(damage(40), status({ speed: -0.3 }, 4)))),
    },
    wake: {
      name: 'Wake the Ice', fx: FX.frost, desc: 'A Frostling climbs out of the ground and fights for 45 seconds.',
      target: 'self', energy: 100, cooldown: 25, level: 3, autocast: true,
      effect: b.summon('frostling', 1, 45),
    },
    blizzard: {
      name: 'Blizzard', fx: FX.snow, desc: 'Winter lands on one place for 8 seconds: 26 damage a second and half speed.',
      target: 'point', range: 8, energy: 160, cooldown: 90, level: 5,
      effect: zone(3.5, 8, 'enemies', sequence(damage(26), status({ speed: -0.5 }, 1.2)), 1),
    },
  },
  art: model(borealisArt),
  sound: { attack: S.frost, death: S.sigh, ready: S.chime, ability: { snap: S.frost, wake: S.crash, blizzard: S.frost } },
});

// --- Frostling ---------------------------------------------------------------------

function frostlingArt(v: View): Clips {
  const c: V3 = [0, 0, 0.86];
  const core = v.near(c);
  v.glow(c, 0.95, '#5fb8f0', { part: 'core', near: core - 0.4 });
  for (let i = 0; i < 7; i++) {
    const g = (i / 7) * Math.PI * 2 + 0.3;
    const d: V3 = [Math.cos(g), Math.sin(g), 0];
    shard(v, add([0, 0, 0.62], mul(d, 0.16)), add(mul(d, 0.42), [0, 0, 0.62 + 0.14 * (i % 2)]), 0.2, { part: 'body', fill: i % 2 ? T.ice : T.deep });
  }
  shard(v, [0, 0, 0.72], [0, 0, -0.68], 0.26, { part: 'body', fill: T.deep });
  const host = v.mass([{ at: [0.1, 0, 0.96], r: [0.3, 0.32, 0.32] }], T.ice, { part: 'body', near: core + 0.12 });
  v.disc([-0.14, 0, 1.16], [-0.7, 0, 0.5], 0.12, 'team', { part: 'body', near: v.onto(host, [-0.7, 0, 0.5], 5), stroke: v.ink, width: 0.02 });
  for (const y of [1, -1]) v.disc([0.38, 0.13 * y, 1.02], [1, 0.4 * y, 0.1], 0.065, 'team', { part: 'body', near: v.onto(host, [1, 0.4 * y, 0.1], 5), stroke: C.snow, width: 0.03 });
  for (const y of [1, -1]) {
    const part = y > 0 ? 'arm-r' : 'arm-l';
    shard(v, [0.02, 0.62 * y, 1.04], [0.34, 0.12 * y, -0.56], 0.17, { part });
    shard(v, [0.34, 0.74 * y, 0.52], [0.36, -0.08 * y, -0.2], 0.12, { part, fill: T.deep });
    v.disc([0.04, 0.68 * y, 1.02], [0.4, y, 0.4], 0.12, 'team', { part, near: v.near([0.2, 0.7 * y, 0.8]) + 0.02, stroke: v.ink, width: 0.02 });
  }
  return driftClips(v, ['body', 'core', 'arm-r', 'arm-l'], { period: 2, up: 0.07, idle: [pulse('core', 1.6, 0.6)], attack: [...['arm-r', 'arm-l'].map((part) => v.track(part, 1.3, [{ t: 0, move: [0, 0, 0] }, { t: 0.25, move: [-0.14, 0, 0.3] }, { t: 0.4, move: [0.36, 0, -0.12] }, { t: 1, move: [0, 0, 0] }])), flash('core', 1.3)] });
}

export const frostling = b.unit({
  name: 'Frostling',
  desc: 'Ice that was asleep. Its fists slow whatever they do not break.',
  tier: 2, supply: 1, hp: 210, armor: 1, speed: 2.8, sight: 8, size: 'medium', attributes: ['armored'],
  weapons: [{ name: 'Ice Fists', fx: FX.ice, damage: 18, cooldown: 1.3, range: 1, targets: 'ground', slow: { amount: 0.25, duration: 2 } }],
  art: model(frostlingArt),
  sound: { attack: S.clang, death: S.crash, ready: S.frost },
});
`;export{a as default};
