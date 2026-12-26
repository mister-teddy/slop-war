const a=`// The opening acts: the rigger who builds the show, tumblers, cannon doves and knife throwers.
import { type Clips, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import { add, flicker, spin, swing3, throb, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from '../art.ts';
import { bird, flyClips, model, ruff, star } from '../model.ts';

// --- Rigger ------------------------------------------------------------------------

function gleanerArt(v: View): Clips {
  const f = bird(v, { coat: T.finch, face: T.finch, skull: 1.1, wings: { span: 0.85 }, tail: { len: 0.42 } });
  const belt = v.onto(f.body, [0, 0, 1], 4);
  v.lathe(f.P(-0.02, 0, 0), [0.16, 0, 0.02], [[0, 0.33], [1, 0.36]], T.wood, { part: 'body', near: belt, sharp: true, width: 0.02 });
  for (const y of [1, -1]) v.box(f.P(0.06, 0.36 * y, -0.05), [0.08, 0.05, 0.1], T.wood, { part: 'body', near: v.onto(f.body, [0, y, -0.1], 6) });
  for (const [r, c] of [[0.23, C.rope], [0.15, C.wood], [0.1, C.rope]] as const) v.disc(f.P(-0.16, 0, 0.33), [-0.25, 0, 1], r, c, { part: 'body', near: belt + r * -1e-3 + 1e-3, stroke: C.ink, width: 0.016 });
  const top = v.onto(f.skull, [0, 0, 1], 8);
  v.lathe(add(f.head, [-0.03, 0, 0.1]), [-0.03, 0, 0.24], [[0, 0.27], [0.5, 0.26], [1, 0.05]], T.team, { part: 'head', near: top });
  v.blade(add(f.head, [0.12, 0, 0.13]), add(f.head, [0.46, 0, 0.09]), 0.16, [0, 0, 1], 'team-dark', { part: 'head', near: top + 1e-4 });
  v.limb(f.P(0.02, 0.02, -0.52), f.P(0.44, 0.02, -0.5), 0.03, T.wood, { part: 'mallet' });
  v.box(f.P(0.48, 0.02, -0.5), [0.09, 0.15, 0.09], T.gold, { part: 'mallet' });
  return flyClips(v, f, { beat: 0.34, parts: ['mallet'], attack: [swing3(v, 'mallet', 0.6, 40, -50)] });
}

export const gleaner = b.unit({
  name: 'Rigger',
  desc: 'A finch with a tool belt, a rope coil and a mallet. Hauls the takings and raises every tent.',
  tier: 1, from: 'nest', worker: true,
  supply: 1, hp: 40, armor: 0, speed: 2.5, sight: 8, size: 'small', air: true, attributes: ['light', 'bio'],
  weapons: [{ name: 'Tent Mallet', fx: FX.wood, damage: 5, cooldown: 1.5, range: 0.5, targets: 'ground' }],
  art: model(gleanerArt),
  sound: { attack: S.peck, death: S.fall, ready: S.chirp },
});

// --- Tumbler -----------------------------------------------------------------------

function flitterlingArt(v: View): Clips {
  const f = bird(v, { coat: T.sparrow, suit: T.team, skull: 1.05, wings: { span: 0.8, n: 3, cover: T.sparrow, tips: T.sparrow }, tail: { n: 2, len: 0.45, fan: 0.3 }, beak: { len: 0.2 } });
  star(v, f.P(0.02, 0, 0.345), [0, 0, 1], 0.17, C.cream, { part: 'body', near: v.onto(f.body, [0, 0, 1], 3) });
  ruff(v, f.P(0.32, 0, 0.17), [0.75, 0, 0.66], 0.36, 'body', v.onto(f.body, [0.75, 0, 0.66], 5), 10);
  v.lathe(add(f.head, [-0.04, 0, 0.17]), [-0.1, 0, 0.4], [[0, 0.16], [1, 0.01]], T.cream, { part: 'head', near: v.onto(f.skull, [0, 0, 1], 8), sharp: true });
  v.mass([{ at: add(f.head, [-0.14, 0, 0.57]), r: 0.07 }], T.gold, { part: 'head', near: v.onto(f.skull, [0, 0, 1], 9) });
  const roll = (part: string): Track => ({ part, period: 0.7, keys: [{ t: 0, rotate: 0 }, { t: 0.5, rotate: 360 }, { t: 1, rotate: 360 }] });
  return flyClips(v, f, { beat: 0.26, dive: 0.2, attack: [roll('body')] });
}

export const flitterling = b.unit({
  name: 'Tumbler',
  desc: 'An acrobat sparrow in a ruff. Troupes of them somersault into ground targets.',
  tier: 1, from: 'roost',
  supply: 0.5, hp: 22, armor: 0, speed: 4, sight: 8, size: 'small', air: true, attributes: ['light', 'bio'],
  weapons: [{ name: 'Somersault', damage: 2, cooldown: 0.6, range: 0.5, targets: 'ground' }],
  art: model(flitterlingArt),
  sound: { attack: S.peck, death: S.fall, ready: S.chirp },
});

// --- Cannon Dove -------------------------------------------------------------------

function blastdoveArt(v: View): Clips {
  const f = bird(v, { coat: T.dove, suit: T.iron, neck: [0.4, 0, 0.44], wings: { span: 0.8, n: 3, cover: T.dove }, tail: { len: 0.4 }, feet: false });
  const shell = v.lathe(f.P(-0.1, 0, -0.52), [0, 0, 1], [[0, 0.02], [0.12, 0.34], [0.5, 0.53], [0.88, 0.34], [1, 0.02]], T.iron, { part: 'body', near: f.body + 1e-3 });
  v.hoop(f.P(-0.1, 0, -0.02), [0, 0, 1], 0.535, C.gold, 0.075, { part: 'body', near: shell + 1e-4 });
  for (const y of [1, -1]) star(v, f.P(-0.06, 0.5 * y, 0.18), [0, y, 0.45], 0.17, T.team, { part: 'body', near: v.onto(shell, [0, y, 0.45], 3) });
  star(v, f.P(0.36, 0, 0.12), [1, 0, 0.35], 0.17, T.team, { part: 'body', near: v.onto(shell, [1, 0, 0.35], 3) });
  v.curve([f.P(-0.34, 0, 0.4), f.P(-0.5, 0, 0.58), f.P(-0.62, 0, 0.52)], C.rope, 0.05, { part: 'body' });
  v.glow(f.P(-0.64, 0, 0.52), 0.26, C.spark, { part: 'spark' });
  star(v, f.P(-0.64, 0, 0.52), [v.s, v.c, 0.7], 0.13, C.spark, { part: 'spark' });
  const top = v.onto(f.skull, [0, 0, 1], 8);
  v.lathe(add(f.head, [-0.04, 0, 0.02]), [-0.02, 0, 0.3], [[0, 0.3], [0.5, 0.27], [1, 0.06]], T.team, { part: 'head', near: top });
  v.curve([add(f.head, [0.24, 0, 0.1]), add(f.head, [-0.02, 0, 0.34]), add(f.head, [-0.3, 0, 0.14])], C.cream, 0.08, { part: 'head', near: top + 1e-4 });
  return flyClips(v, f, { beat: 0.24, parts: ['spark'], idle: [flicker('spark', 0.18), spin('spark', 1.2)], attack: [flicker('spark', 0.1), throb('body', 0.2, 1.12)] });
}

export const blastdove = b.unit({
  name: 'Cannon Dove',
  desc: 'A dove riding a lit cannonball. It dives on ground targets and goes off with a bang, itself included.',
  tier: 1, morphFrom: 'flitterling', requires: ['dovecote'],
  supply: 0.5, hp: 30, armor: 0, speed: 3.5, sight: 8, size: 'small', air: true, attributes: ['bio'],
  weapons: [{ name: 'Grand Finale', fx: FX.firework, damage: 16, cooldown: 2, range: 0.5, targets: 'ground', suicide: true, bonus: { light: 8, structure: 10 }, splash: { radius: 1.2, falloff: 'linear' } }],
  art: model(blastdoveArt),
  sound: { attack: S.boom, death: S.boom, ready: S.drumroll },
});

// --- Knife Thrower -----------------------------------------------------------------

function magpieArt(v: View): Clips {
  const f = bird(v, { coat: T.crow, suit: T.dove, wings: { span: 0.95, tips: T.crow, cover: 'team' }, tail: { n: 3, len: 0.86, fan: 0.12, fill: T.crow }, beak: { len: 0.26, fill: T.iron } });
  v.lathe(f.P(-0.12, 0, 0), [0.34, 0, 0.04], [[0, 0.33], [0.6, 0.37], [1, 0.36]], T.team, { part: 'body', near: v.onto(f.body, [0, 0, 1], 3), width: 0.022 });
  v.hoop(f.P(-0.08, 0, 0), [1, 0, 0.1], 0.35, C.gold, 0.06, { part: 'body', near: v.onto(f.body, [0, 0, 1], 5) });
  const mask = v.onto(f.skull, [1, 0, 0.3], 0.5);
  v.hoop(add(f.head, [0, 0, 0.09]), [0, 0, 1], 0.275, C.gold, 0.075, { part: 'head', near: mask });
  for (const y of [1, -1]) v.disc(add(f.head, [0.6 * f.hr, 0.58 * f.hr * y, 0.32 * f.hr]), [0.7, 0.62 * y, 0.3], 0.125, C.gold, { part: 'head', near: v.onto(f.skull, [0.7, 0.62 * y, 0.3], 0.6), stroke: v.ink, width: 0.018 });
  v.tube([add(f.head, [-0.22, 0, 0.08]), add(f.head, [-0.42, 0.05, 0.12]), add(f.head, [-0.6, 0.02, 0.02])], [0.05, 0.05, 0.02], T.gold, { part: 'head' });
  const grip = f.P(0.34, 0.5, -0.14);
  [-0.5, -0.17, 0.17, 0.5].forEach((a) => v.blade(grip, add(grip, [0.44 * Math.cos(a), 0.1, 0.44 * Math.sin(a) + 0.1]), 0.055, [0, 1, 0.3], T.steel, { part: 'fan', at: 0.35, near: v.near(grip) + 0.2 }));
  v.mass([{ at: grip, r: 0.07 }], T.wood, { part: 'fan', near: v.near(grip) + 0.21 });
  v.blade(f.P(0.75, 0.2, 0.05), f.P(1.2, 0.2, 0.05), 0.07, [0, 0.6, 1], T.steel, { part: 'knife', at: 0.35 });
  return flyClips(v, f, {
    beat: 0.4, parts: ['fan'], hidden: ['knife'],
    attack: [swing3(v, 'fan', 1.15, 25, -30), v.track('knife', 1.15, [{ t: 0, move: [-0.3, 0, 0], alpha: 0 }, { t: 0.45, move: [-0.3, 0, 0], alpha: 1 }, { t: 0.62, move: [0.5, 0, 0], alpha: 1 }, { t: 0.66, alpha: 0 }, { t: 1, alpha: 0 }])],
  });
}

export const magpie = b.unit({
  name: 'Knife Thrower',
  desc: 'A masked magpie with a fan of blades. Each throw glances off the first target into a second, on the ground or in the air.',
  tier: 1, from: 'roost',
  supply: 1, hp: 50, armor: 0, speed: 2.8, sight: 9, size: 'small', air: true, attributes: ['light', 'bio'],
  weapons: [{ name: 'Glancing Knife', fx: FX.steel, damage: 4, cooldown: 0.7, range: 3, targets: 'both', projectile: { speed: 14, look: 'spike' }, bounce: { count: 1, range: 1.5, decay: 0.4 } }],
  art: model(magpieArt),
  sound: { attack: S.knife, death: S.fall, ready: S.squawk },
});
`;export{a as default};
