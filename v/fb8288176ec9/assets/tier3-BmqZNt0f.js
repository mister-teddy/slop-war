const o=`// Druids tier 3: the dolmen that got up, and the piece of ground that left.
import { status, type Clips, area } from '@slopwar/api';
import { UP, add, bob3, driftClips, groove, mid, mul, pulse, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { birch, bloom, crown, leaf, model, rune, shed, standing } from '../model.ts';

// --- Menhir ------------------------------------------------------------------------

function menhirArt(v: View): Clips {
  for (const [y, part] of [[1, 'legs-a'], [-1, 'legs-b']] as const) {
    standing(v, [0, 0.27 * y, 0.02], [0, 0.02 * y, 0.62], 0.2, { part, fill: T.slate, moss: false });
    v.mass([{ at: [0.08, 0.28 * y, 0.09], r: [0.27, 0.2, 0.12] }], T.slate, { part });
  }
  // two uprights and a lintel: still a doorway, now with opinions
  const chest: V3 = [0.02, 0, 0.98];
  const body = v.near(chest);
  for (const y of [1, -1]) v.box([0, 0.3 * y, 0.94], [0.25, 0.2, 0.44], T.stone, { part: 'body', near: body + y * v.c * 0.02, pitch: -4 });
  v.box([0.03, 0, 0.8], [0.2, 0.16, 0.3], ['#2f4a52', '#16262e'], { part: 'body', near: body - 0.03 });
  v.glow([0.2, 0, 0.92], 0.42, C.rune, { part: 'rune', near: body - 0.02 });
  const slab = v.box([0.02, 0, 1.46], [0.33, 0.72, 0.16], T.stone, { part: 'body', near: body + 0.3, pitch: -4 });
  for (const y of [1, -1]) rune(v, [0.25, 0.3 * y, 1.02], [1, 0, 0.05], 0.15, y > 0 ? 0 : 1, body + 0.05);
  rune(v, [0.35, 0, 1.45], [1, 0, 0.05], 0.09, 2, slab + 1e-3);
  // eyes under the lintel
  for (const y of [1, -1]) if (v.sees([1, 0, 0]) > 0.05) v.disc([0.24, 0.1 * y, 1.2], [1, 0.1 * y, 0], 0.055, C.rune, { part: 'rune', near: body + 0.06 });
  // moss, a banner, and a small tree that moved in
  v.mass([{ at: [0, 0.42, 1.62], r: [0.28, 0.27, 0.08] }, { at: [-0.05, 0.1, 1.63], r: [0.24, 0.24, 0.07] }], T.moss, { part: 'body', near: slab + 2e-3 });
  birch(v, [[-0.08, 0.34, 1.62], [-0.04, 0.38, 1.8], [-0.08, 0.36, 1.98]], [0.055, 0.045, 0.04], { part: 'body', near: slab + 4e-3, dashes: 2 });
  crown(v, [-0.08, 0.36, 2.08], 0.25, { part: 'crown', near: slab + 5e-3 });
  for (const [i, y] of [-0.5, -0.28, -0.06, 0.16].entries()) bloom(v, 'heather', [0.12, y, 1.72], 0.13, [[0, 0, i % 2 ? 0.85 : 1.05]], { part: 'body', near: slab + 6e-3 + i * 1e-4 });
  for (const k of [1, -1]) v.face([[0.36 * k, -0.2, 1.4], [0.36 * k, 0.2, 1.4], [0.38 * k, 0.2, 0.74], [0.38 * k, 0, 0.62], [0.38 * k, -0.2, 0.74]], T.team, { part: 'body', near: k * v.s > 0 ? slab - 1e-3 : body - 0.4, both: true });
  // arms: boulders that keep each other company
  for (const y of [1, -1]) {
    const part = y > 0 ? 'arm-r' : 'arm-l';
    const [e, h]: [V3, V3] = [[0.06, 0.86 * y, 1.18], [0.3, 0.9 * y, 0.6]];
    const near = v.near(mid(e, h)) + 0.04;
    v.glow(mid(e, h), 0.24, C.rune, { part, near: near - 0.01 });
    v.box(e, [0.17, 0.15, 0.19], T.slate, { part, near, pitch: -12 });
    v.box(h, [0.26, 0.22, 0.27], T.stone, { part, near: near + 1e-3, pitch: -18 });
    rune(v, add(h, [0.25, 0, 0.08]), [1, 0, 0.2], 0.12, 2, near + 2e-3, part);
    v.mass([{ at: add(e, [-0.02, 0, 0.19]), r: [0.17, 0.15, 0.06] }], T.moss, { part, near: near + 2e-3 });
    bloom(v, 'heather', add(e, [0, 0, 0.3]), 0.11, [[0, 0]], { part, near: near + 3e-3 });
  }
  return groove(v, [{ part: 'crown', at: [-0.08, 0.36, 1.7], loose: 3 }, { part: 'arm-r', at: [0, 0.6, 1.3], loose: 2.2 }, { part: 'arm-l', at: [0, -0.6, 1.3], loose: 2.2 }, { part: 'rune', at: [0, 0, 0], loose: 0 }], { beat: 4, step: 0.86, hop: 0.03, sway: 1.2, hit: 1.9, force: 1.1, topples: true });
}

export const menhir = b.unit({
  name: 'Menhir',
  desc: 'Stood in one field for five thousand years. Hard to ignore, by design.',
  tier: 3, from: 'root-cradle', requires: ['star-hollow'], gas: 'low',
  supply: 4, hp: 640, armor: 4, speed: 2.3, sight: 8, size: 'large', attributes: ['armored', 'massive'],
  weapons: [{ name: 'Capstone', fx: FX.stone, damage: 32, cooldown: 1.9, range: 1, targets: 'ground', splash: { radius: 1.2, falloff: 'linear' } }],
  abilities: {
    summons: {
      name: 'Look at Me', fx: FX.moon, desc: 'Its runes flare: every enemy close by must attack it for 4 seconds.',
      target: 'self', cooldown: 20, autocast: true,
      effect: area(4, 'enemies', status({ taunt: true }, 4)),
    },
  },
  art: model(menhirArt),
  sound: { attack: S.thud, death: S.grind, ready: S.grind, ability: { summons: S.horn } },
});

// --- Skyroot -----------------------------------------------------------------------

function skyrootArt(v: View): Clips {
  const z = 1.36;
  // underneath: rock, then roots looking for a floor
  const rock = v.lathe([0, 0, z], [0.04, 0, -1.12], [[0, 0.72], [0.1, 0.74], [0.26, 0.58], [0.4, 0.5], [0.6, 0.27], [0.8, 0.17], [1, 0.02]], T.earth, { part: 'body', near: v.near([0, 0, z - 0.3]), sharp: true });
  for (const [i, g] of [0.3, 1.5, 2.7, 3.9, 5.1].entries()) {
    const d: V3 = [Math.cos(g), Math.sin(g), 0];
    v.tube([[d[0] * 0.5, d[1] * 0.5, z - 0.3], [d[0] * 0.56, d[1] * 0.56, z - 0.7], [d[0] * (i % 2 ? 0.36 : 0.6), d[1] * (i % 2 ? 0.36 : 0.6), z - 1.06]], [0.07, 0.05, 0.015], T.root, { part: 'roots', near: rock + (v.sees(d) > 0 ? 0.02 : -0.2) + i * 1e-3 });
  }
  for (const y of [1, -1]) rune(v, [0.44 * Math.abs(v.c) + 0.42 * v.s, 0.42 * v.c + 0.2 * y * v.s, z - 0.44], [v.s, v.c, 0], 0.13, y > 0 ? 1 : 2, rock + 0.02);
  v.hoop([0.01, 0, z - 0.24], UP, 0.62, v.ink, 0.17, { part: 'body', near: rock + 0.01 });
  v.hoop([0.01, 0, z - 0.24], UP, 0.62, 'team', 0.12, { part: 'body', near: rock + 0.011 });
  // on top: a meadow in October, longer than its island
  const top = v.disc([0, 0, z], UP, 0.75, T.moss[0], { part: 'body', near: rock + 0.05, stroke: v.ink, width: 0.036 });
  for (let i = 0; i < 9; i++) {
    const g = Math.atan2(v.c, v.s) + (i / 8 - 0.5) * Math.PI * 0.96;
    const d: V3 = [Math.cos(g), Math.sin(g), 0];
    v.blade(add(mul(d, 0.7), [0, 0, z + 0.02]), add(mul(d, 0.78), [0, 0, z - 0.2 - 0.07 * (i % 2)]), 0.1, add(d, [0, 0, 0.4]), T.moss, { part: 'body', near: rock + 0.06 + i * 1e-4, at: 0.3 });
  }
  for (let i = 0; i < 5; i++) { const g = i * 2.1 + 0.6; const p: V3 = [Math.cos(g) * 0.5, Math.sin(g) * 0.5, z + 0.01]; leaf(v, p, add(p, [0.14, 0.05 * (i % 3), 0]), 0.05, UP, i % 2 ? T.gold : T.crimson, { part: 'body', near: top + 0.02 + i * 1e-4 }); }
  bloom(v, 'poppy', [0, 0, z + 0.08], 0.12, [[-0.5, 0.06], [-0.28, -0.12, 1.1], [0.02, -0.2], [0.3, -0.14, 1.1], [0.54, 0.02]], { part: 'body', near: top + 0.7 });
  // the oak that held on, and the stones it saved for later
  const deck = top + 0.1;
  v.tube([[-0.1, 0, z], [-0.14, 0.02, z + 0.3], [-0.06, 0, z + 0.62]], [0.17, 0.11, 0.09], T.oak, { part: 'body', near: deck });
  for (const y of [1, -1]) v.tube([[-0.12, 0.03 * y, z + 0.36], [-0.1, 0.24 * y, z + 0.52], [-0.04, 0.36 * y, z + 0.7]], [0.06, 0.05, 0.03], T.oak, { part: 'body', near: deck - 1e-3 });
  crown(v, [-0.06, 0, z + 0.8], 0.46, { part: 'crown', near: deck + 0.05 });
  v.face([[0.02, 0.02, z + 0.5], [0.34, 0.3, z + 0.5], [0.34, 0.3, z + 0.2], [0.18, 0.16, z + 0.28], [0.02, 0.02, z + 0.2]], T.team, { part: 'body', near: deck + 0.02, both: true });
  for (const [i, [x, y, s]] of ([[0.4, 0.26, 0.14], [0.46, -0.1, 0.16], [0.24, -0.4, 0.13]] as const).entries()) v.mass([{ at: [x, y, z + s * 0.7], r: s }], T.stone, { part: 'load', near: v.near([x, y, z]) + 0.42 + i * 1e-3 });
  const fall = shed(v, [[0.3, 0.3, z + 0.5]], deck + 0.3, 0.48);
  const w = driftClips(v, ['body', 'crown', 'roots', 'load', 'rune'], { period: 3.6, up: 0.06, idle: fall, move: fall });
  return { ...w, attack: [bob3(v, 'body', 2.2, -0.05), pulse('rune', 1.1, 0.3), v.track('load', 2.2, [{ t: 0, alpha: 1 }, { t: 0.1, move: [0.12, 0, 0.12], alpha: 1 }, { t: 0.24, move: [0.36, 0, -0.4], alpha: 0 }, { t: 0.7, move: [0, 0, 0.2], alpha: 0 }, { t: 0.9, move: [0, 0, 0], alpha: 1 }, { t: 1, alpha: 1 }])] };
}

export const skyroot = b.unit({
  name: 'Skyroot',
  desc: 'A meadow that pulled loose and kept its stones. It gives them back, from above.',
  tier: 3, from: 'root-cradle', requires: ['star-hollow'], gas: 'high',
  air: true, supply: 4, hp: 400, armor: 2, speed: 2.2, sight: 10, size: 'large', attributes: ['armored', 'massive'],
  weapons: [{ name: 'Falling Rock', fx: FX.stone, damage: 42, cooldown: 2.2, range: 3, targets: 'ground', splash: { radius: 1.5, falloff: 'linear' }, projectile: { speed: 10, look: 'stone' } }],
  art: model(skyrootArt),
  sound: { attack: S.thud, death: S.fall, ready: S.gust },
});
`;export{o as default};
