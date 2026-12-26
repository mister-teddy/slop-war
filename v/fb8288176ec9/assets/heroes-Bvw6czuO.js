const e=`// Two crowned heads and one harbour. They only share it because you are in it.
import { area, damage, line, projectile, sequence, status, zone, type Clips } from '@slopwar/api';
import { UP, add, along, beast, folk, groove, mul, pulse, throb, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { barnacles, coral, jaws, model, seam } from '../model.ts';

// --- Kingstone ---------------------------------------------------------------------

function kingstoneArt(v: View): Clips {
  const s = 1.28;
  const f = folk(v, { skin: T.fur, feet: T.belly, hands: T.belly, s, hip: 0.4, hunch: 0.44, bulk: 1.3, belly: 0.98, arm: 1.16, grip: [[0.1, 0.74, 0.02], [0.4, -0.62, -0.42]] });
  // the second pair is for paperwork
  for (const y of [1, -1]) {
    const part = y > 0 ? 'arm-r' : 'arm-l';
    const [a, e, h]: [V3, V3, V3] = [add(f.chest, [0.08, 0.4 * y, -0.2]), add(f.chest, [0.26, 0.6 * y, -0.4]), add(f.chest, [0.52, 0.26 * y, -0.28])];
    v.tube([a, e, h], [0.15, 0.12, 0.11], T.fur, { part: 'body', near: v.near(e) + 0.02 });
    v.mass([{ at: h, r: 0.135 }], T.belly, { part: 'body', near: v.near(h) + 0.06 });
    // coral has moved in on the shoulders
    const sh = f.shoulders[y > 0 ? 0 : 1];
    const pad = v.mass([{ at: add(sh, [-0.02, 0.08 * y, 0.12]), r: [0.24, 0.2, 0.15], pitch: 10 }], T.concrete, { part, near: v.near(sh) + 0.1 });
    coral(v, add(sh, [-0.08, 0.12 * y, 0.2]), add(sh, [-0.18, 0.26 * y, 0.52]), 0.075, { part, near: pad + 1e-3 });
  }
  v.mass([{ at: add(f.chest, [-0.16, 0, 0.02]), r: [0.32, 0.4, 0.38] }], T.silver, { part: 'body', near: v.onto(f.body, [-1, 0, 0.3], 4) });
  v.mass([{ at: add(f.chest, [0.2, 0, -0.06]), r: [0.24, 0.34, 0.24] }], T.belly, { part: 'body', near: v.onto(f.body, [1, 0, 0.1], 4), outline: false });
  if (v.sees([1, 0, 0.1]) > 0) seam(v, [add(f.chest, [0.42, 0.2, 0.1]), add(f.chest, [0.46, 0.06, -0.02]), add(f.chest, [0.44, 0.1, -0.14]), add(f.chest, [0.42, -0.08, -0.24])], 0.06, v.onto(f.body, [1, 0, 0.1], 7));
  // a mooring rope for a belt, a sail for the rest
  for (const x of [1, -1]) {
    const n: V3 = [x, 0, 0.1];
    if (v.sees(n) > 0.03) v.face([add(f.hips, [0.42 * x, 0.3, 0]), add(f.hips, [0.42 * x, -0.3, 0]), add(f.hips, [0.46 * x, -0.22, -0.42]), add(f.hips, [0.47 * x, 0.02, -0.34]), add(f.hips, [0.46 * x, 0.24, -0.46])], T.team, { part: 'body', both: true, near: v.onto(f.body, n, 6) });
  }
  v.hoop(f.hips, UP, 0.42, v.ink, 0.15, { part: 'body', near: f.body + 2e-3 });
  v.hoop(f.hips, UP, 0.42, T.gold[1], 0.1, { part: 'body', near: f.body + 3e-3 });
  const cape = v.sees([-1, 0, 0]) > 0 ? f.body + 0.12 : f.body - 0.12;
  v.face([add(f.chest, [-0.3, 0.5, 0.24]), add(f.chest, [-0.3, -0.5, 0.24]), add(f.hips, [-0.78, -0.56, -0.26]), add(f.hips, [-0.74, -0.22, -0.12]), add(f.hips, [-0.84, 0.06, -0.34]), add(f.hips, [-0.76, 0.3, -0.14]), add(f.hips, [-0.76, 0.58, -0.3])], T.team, { part: 'body', both: true, near: cape });
  v.hoop(add(f.chest, [0.02, 0, 0.02]), [0.5, 0.75, 0.9], 0.5, v.ink, 0.2, { part: 'body', near: f.body + 0.05 });
  v.hoop(add(f.chest, [0.02, 0, 0.02]), [0.5, 0.75, 0.9], 0.5, 'team', 0.14, { part: 'body', near: f.body + 0.051 });
  // heavy brow, small patience
  const H = add(f.head, [0.1, 0, 0]);
  const h = jaws(v, H, { hide: T.fur, s: s * 1.02, len: 0.1, w: 0.17, h: 0.12, gape: 0.05, teeth: 0, brow: 0.07, belly: T.belly });
  if (v.sees([1, 0, 0]) > 0) {
    v.mass([{ at: h.at(0.2, 0, -0.03), r: [0.12 * s, 0.18 * s, 0.1 * s] }], T.belly, { part: 'head', near: h.near + 1.5e-4, outline: false });
    for (const y of [1, -1]) {
      v.disc(h.at(0.31, 0.05 * y, 0.0), [1, 0.2 * y, 0.2], 0.022 * s, v.ink, { part: 'head', near: h.near + 6e-4 });
      v.tube([h.at(0.26, 0.13 * y, -0.12), h.at(0.36, 0.16 * y, -0.08), h.at(0.38, 0.16 * y, 0.05)], [0.045 * s, 0.035 * s, 0.006], T.bone, { part: 'head', near: h.on([1, y * 0.4, 0], 8) });
    }
  }
  // the crown: whatever was holding the bridge up
  const c = h.at(-0.08, 0, 0.3);
  for (let i = 0; i < 7; i++) {
    const g = (i / 7) * Math.PI * 2 + 0.3;
    const d: V3 = [Math.cos(g) * 0.18 * s, Math.sin(g) * 0.18 * s, 0];
    v.limb(add(c, d), add(add(c, mul(d, 1.25)), [0, 0, (i % 2 ? 0.16 : 0.24) * s]), 0.032 * s, T.gold, { part: 'head', near: h.near + 7e-4 + v.near(d) * 1e-3 });
  }
  v.hoop(c, UP, 0.19 * s, v.ink, 0.13 * s, { part: 'head', near: h.near + 1.2e-3 });
  v.hoop(c, UP, 0.19 * s, T.gold[0], 0.085 * s, { part: 'head', near: h.near + 1.3e-3 });
  // an anchor, and somebody's ship at the other end of the chain once
  const [r] = f.hands;
  const near = f.near[0] + (v.sees([0, 1, 0]) > 0 ? 6e-3 : -0.03);
  const top = add(r, [-0.62, 0.2, 0.86]);
  v.limb(add(r, [0.18, -0.06, -0.26]), top, 0.06, T.steel, { part: 'arm-r', near });
  v.limb(add(r, [0.2, -0.28, -0.12]), add(r, [0.08, 0.2, -0.2]), 0.045, T.steel, { part: 'arm-r', near: near + 1e-3 });
  const side: V3 = [0.7, 0, 0.5];
  v.tube([add(top, [mul(side, 0.62)[0], 0, -0.02 + mul(side, 0.62)[2]]), add(top, [0.26, 0, 0.2]), top, add(top, [-0.26, 0, -0.14]), add(top, [-0.34, 0, -0.5])], [0.012, 0.075, 0.09, 0.075, 0.012], T.steel, { part: 'arm-r', near: near + 2e-3 });
  v.hoop(add(r, [-0.3, 0.1, 0.44]), [-0.6, 0.2, 0.86], 0.09, 'team', 0.11, { part: 'arm-r', near: near + 3e-3 });
  return groove(v, [{ part: 'head', at: add(f.chest, [0.08, 0, 0.18]), loose: 1.4 }, { part: 'arm-r', at: f.shoulders[0], loose: 2.2 }, { part: 'arm-l', at: f.shoulders[1], loose: 2 }], { beat: 2.4, step: 0.6, hop: 0.06, sway: 2.6, hit: 1.3, force: 1.4 });
}

export const kingstone = b.unit({
  name: 'Kingstone',
  desc: 'King of the docks. Four arms, one crown made of bridge, and an anchor he does not intend to drop.',
  tier: 1, from: 'sinkhole', hero: true, gas: 'low',
  supply: 5, hp: 385, armor: 2, speed: 3.1, sight: 10, size: 'large', attributes: ['armored', 'bio'],
  energy: { max: 200, start: 90 },
  weapons: [{ name: 'Anchor', fx: FX.brick, damage: 29, cooldown: 1.3, range: 1, targets: 'ground', cone: { arc: 60 } }],
  aura: { radius: 6, affects: 'allies', status: { attackSpeed: 0.12 }, fx: FX.warm, level: 3 },
  abilities: {
    toss: {
      name: 'Return to Sender', fx: FX.brick, desc: 'Throws a piece of pier: 50 damage around the spot, and 40 % slower for 3 seconds.',
      target: 'point', range: 7, energy: 70, cooldown: 7, autocast: true, only: { ground: true },
      effect: projectile(13, 'stone', area(1.5, 'enemies', sequence(damage(50), status({ speed: -0.4 }, 3)))),
    },
    thunder: {
      name: 'Chest Thunder', fx: FX.rubble, desc: 'Beats all four fists: everyone close by is stunned for 1.5 seconds.',
      target: 'self', energy: 90, cooldown: 18, level: 3, autocast: true,
      effect: area(3, 'enemies', sequence(damage(20), status({ stun: true }, 1.5))),
    },
    rampage: {
      name: 'Off the Chain', fx: FX.coral, desc: 'For 12 seconds: attacks 70 % faster, +4 armor and heals 25 a second.',
      target: 'self', energy: 150, cooldown: 90, level: 5, autocast: true,
      effect: status({ attackSpeed: 0.7, armor: 4, hot: 25, speed: 0.25 }, 12),
    },
  },
  art: model(kingstoneArt),
  sound: { attack: S.clang, death: S.roar, ready: S.roar, ability: { toss: S.thud, thunder: S.thud, rampage: S.roar } },
});

// --- Faultline ---------------------------------------------------------------------

function faultlineArt(v: View): Clips {
  const f = beast(v, { fur: T.moss, paws: T.moss, s: 1.62, hip: 0.42, len: 0.36, girth: 0.28, chest: 1.12, rump: 1.02, leg: 0.12, neck: [0.28, 0, 0.5], neckR: 0.17, belly: T.belly });
  // a tail that ends in two opinions
  v.tube([[-0.78, 0, 0.78], [-1.12, 0.04, 0.6], [-1.36, 0, 0.78]], [0.3, 0.18, 0.1], T.moss, { part: 'tail' });
  for (const y of [1, -1]) v.tube([[-1.3, 0, 0.74], [-1.46, 0.16 * y, 1.0], [-1.44, 0.28 * y, 1.3]], [0.1, 0.075, 0.012], T.moss, { part: 'tail' });
  // the sail: fans of coral with the clan's colour grown between them
  const roots: V3[] = [[0.6, 0, 1.24], [0.28, 0, 1.18], [-0.04, 0, 1.14], [-0.4, 0, 1.12], [-0.74, 0, 1.0]];
  const tips: V3[] = [[0.5, 0, 1.78], [0.16, 0, 2.18], [-0.3, 0, 2.26], [-0.78, 0, 1.98], [-1.12, 0, 1.44]];
  const sail = f.body + (Math.abs(v.c) > 0.2 ? -0.02 : 0.05);
  for (let i = 0; i < 4; i++) {
    const dip = add(mul(add(tips[i]!, tips[i + 1]!), 0.5), [0, 0, -0.22]);
    v.face([roots[i]!, tips[i]!, dip, tips[i + 1]!, roots[i + 1]!], T.team, { part: 'sail', both: true, near: sail, width: 0.025 });
  }
  for (const [i, t] of tips.entries()) {
    v.tube([roots[i]!, along([roots[i]!, t], 0.5), t], [0.085, 0.06, 0.02], T.coral, { part: 'sail', near: sail + 1e-3, width: 0.022 });
    if (i % 2) v.tube([along([roots[i]!, t], 0.45), add(along([roots[i]!, t], 0.7), [0.14, 0, 0]), add(t, [0.2, 0, -0.1])], [0.05, 0.04, 0.014], T.coral, { part: 'sail', near: sail + 2e-3, width: 0.02 });
  }
  // the fault lines
  for (const y of [1, -1]) if (v.sees([0, y, 0]) > 0) {
    const n: V3 = [0, y, 0];
    seam(v, [[0.6, 0.47 * y, 1.02], [0.4, 0.47 * y, 0.84], [0.22, 0.46 * y, 0.96], [0.0, 0.44 * y, 0.78]], 0.075, v.onto(f.body, n, 5), 'glow');
    seam(v, [[-0.26, 0.44 * y, 0.94], [-0.42, 0.46 * y, 0.78], [-0.58, 0.44 * y, 0.92], [-0.74, 0.38 * y, 0.74]], 0.065, v.onto(f.body, n, 6), 'glow');
  }
  barnacles(v, f.body, [0.4, 1, 0.4], [[[0.52, 0.42, 1.18], 0.07], [[0.38, 0.44, 1.14], 0.05]]);
  // a long neck and a wide mouth with the kettle on
  const h = jaws(v, add(f.head, [0.06, 0, 0.0]), { hide: T.moss, s: 1.6, len: 0.22, w: 0.17, h: 0.11, gape: 0.07, teeth: 3, brow: 0.06 });
  for (const y of [1, -1]) {
    v.tube([h.at(-0.06, 0.1 * y, 0.16), h.at(-0.24, 0.2 * y, 0.32), h.at(-0.48, 0.18 * y, 0.38)], [0.07, 0.055, 0.01], T.bone, { part: 'head', near: h.near + 6e-4 });
    for (const [k, z] of [[0.36, 0.12], [0.4, -0.12]] as const) v.blade(h.at(-0.1, 0.16 * y, z * 0.6), h.at(-0.34, k * y, z * 1.6), 0.13, [0.5, y, 0.3], T.team, { part: 'head', at: 0.5, near: v.near(h.at(-0.2, 0.2 * y, 0)) - 0.02 });
  }
  const mouth = h.at(0.5, 0, -0.1);
  v.glow(mouth, 0.42, C.glow, { part: 'breath', near: h.near + 2e-3 });
  const heat = pulse('glow', 1.8, 0.55);
  return groove(v, [{ part: 'head', at: add(f.chest, [0.1, 0, 0.1]), loose: 1.6 }, { part: 'tail', at: f.rump, loose: 3 }, { part: 'sail', at: f.back, loose: 1.3 }], { beat: 2.8, step: 0.62, hop: 0.04, sway: 2, hit: 1.7, force: 0.9, idle: [heat, pulse('breath', 1.8, 0.2)], attack: [throb('breath', 0.6, 1.5)] });
}

export const faultline = b.unit({
  name: 'Faultline',
  desc: 'Queen of the deep trench. The ground has been apologising to her since breakfast.',
  tier: 1, from: 'sinkhole', hero: true, gas: 'normal',
  supply: 5, hp: 290, armor: 1, speed: 2.8, sight: 10, size: 'large', attributes: ['armored', 'bio', 'psionic'],
  energy: { max: 250, start: 110 },
  weapons: [{ name: 'Scald', fx: FX.steam, damage: 20, cooldown: 1.7, range: 5.5, targets: 'both', splash: { radius: 0.8, falloff: 'linear' }, projectile: { speed: 14, look: 'spit' } }],
  abilities: {
    boil: {
      name: 'Boiling Point', fx: FX.steam, desc: 'Breathes a jet of boiling sea: 60 damage to everything in its way.',
      target: 'point', range: 7, energy: 75, cooldown: 6, autocast: true,
      effect: line(7.5, 1.1, 'enemies', damage(60)),
    },
    brood: {
      name: 'Big Family', fx: FX.warm, desc: 'Two spawnlings climb out of the ground and stay for 40 seconds.',
      target: 'self', energy: 90, cooldown: 25, level: 3, autocast: true,
      effect: b.summon('spawnling', 2, 40),
    },
    aftershock: {
      name: 'Aftershock', fx: FX.rubble, desc: 'The ground shakes for 8 seconds: 50 % slower, and buildings fall apart.',
      target: 'point', range: 8, energy: 160, cooldown: 90, level: 5, only: { ground: true },
      effect: zone(4, 8, 'enemies', sequence(damage(14, { structure: 46 }), status({ speed: -0.5 }, 1.2)), 1),
    },
  },
  art: model(faultlineArt),
  sound: { attack: S.hiss, death: S.roar, ready: S.roar, ability: { boil: S.hiss, brood: S.squelch, aftershock: S.collapse } },
});

function spawnlingArt(v: View): Clips {
  for (const [x, y, part] of [[0.18, 1, 'legs-a'], [0.18, -1, 'legs-b'], [-0.2, -1, 'legs-a'], [-0.2, 1, 'legs-b']] as const) {
    v.tube([[x, 0.2 * y, 0.32], [x + 0.03, 0.3 * y, 0.2], [x + 0.03, 0.3 * y, 0.06]], [0.1, 0.075, 0.07], T.moss, { part });
    v.mass([{ at: [x + 0.08, 0.31 * y, 0.05], r: [0.11, 0.08, 0.05] }], T.moss, { part });
  }
  v.tube([[-0.34, 0, 0.42], [-0.66, 0, 0.36], [-0.92, 0, 0.52]], [0.17, 0.1, 0.02], T.moss, { part: 'tail' });
  // mostly mouth, still wearing the shell
  v.mass([{ at: [-0.08, 0, 0.44], r: [0.36, 0.29, 0.25] }], T.moss, { part: 'body' });
  const h = jaws(v, [0.28, 0, 0.58], { hide: T.moss, s: 1.3, len: 0.12, w: 0.2, h: 0.12, gape: 0.09, teeth: 3, brow: 0.03, eye: 0.085 });
  v.lathe(h.at(-0.06, 0, 0.14), [-0.06, 0, 0.24], [[0, 0.29], [0.4, 0.25], [1, 0.05]], [C.hot, '#e0557f'], { part: 'head', near: h.near + 8e-4 });
  coral(v, [-0.2, 0, 0.62], [-0.34, 0, 0.92], 0.07);
  v.hoop([-0.02, 0, 0.44], [1, 0, 0.1], 0.31, v.ink, 0.15, { part: 'body', near: v.near([-0.02, 0, 0.44]) + 0.03 });
  v.hoop([-0.02, 0, 0.44], [1, 0, 0.1], 0.31, 'team', 0.1, { part: 'body', near: v.near([-0.02, 0, 0.44]) + 0.031 });
  return groove(v, [{ part: 'head', at: [0.12, 0, 0.44], loose: 2 }, { part: 'tail', at: [-0.3, 0, 0.42], loose: 4 }], { beat: 1.1, step: 0.24, hop: 0.09, sway: 4, hit: 0.9 });
}

export const spawnling = b.unit({
  name: 'Spawnling',
  desc: 'Two hours old and already banned from the aquarium.',
  tier: 2, supply: 1, hp: 140, armor: 0, speed: 3.6, sight: 8, size: 'small', attributes: ['bio'],
  weapons: [{ name: 'Milk Teeth', fx: FX.coral, damage: 13, cooldown: 1.1, range: 1, targets: 'ground' }],
  art: model(spawnlingArt),
  sound: { attack: S.bark, death: S.squelch, ready: S.chirp },
});
`;export{e as default};
