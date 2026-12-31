const e=`// The headliners: the Ringmaster, the Calliope and the one and only Big Top.
import { area, damage, pull, push, sequence, status, type Clips, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import { add, bob3, lunge3, mid, mul, slump3, spin, steam, steam3, sub, sway, throb, trot3, wheel3, type Profile, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from '../art.ts';
import { bird, flap, flyClips, model, ruff, star, topHat } from '../model.ts';

// --- Ringmaster --------------------------------------------------------------------

function eagleArt(v: View): Clips {
  const f = bird(v, { s: 1.3, at: [0, 0, 0.85], coat: T.hawk, suit: T.team, face: T.dove, wings: { span: 1.3, n: 5, sweep: 0.4, tips: T.hawk }, tail: { n: 2, len: 0.1, fill: T.team }, beak: { len: 0.26, r: 0.11, hook: 0.16 } });
  for (const y of [1, -1]) {
    v.blade(f.P(-0.32, 0.12 * y, 0.04), f.P(-1.12, 0.34 * y, -0.1), 0.18, [0.1, 0.3 * y, 1], T.team, { part: 'tail', at: 0.55, near: v.near(f.P(-0.6, 0, 0)) });
    v.lathe(f.P(0.1, 0.3 * y, 0.16), [0, 0.12 * y, 0.05], [[0, 0.14], [0.6, 0.15], [1, 0.03]], T.gold, { part: 'body', near: v.onto(f.body, [0, y, 0.6], 4) });
  }
  v.lathe(f.P(0.32, 0, 0.07), [0.19, 0, 0.05], [[0, 0.3], [0.5, 0.24], [1, 0.1]], T.cream, { part: 'body', near: v.onto(f.body, [1, 0, 0.2], 4), width: 0.02 });
  for (const z of [0.2, 0.08, -0.04]) v.disc(f.P(0.5 - Math.abs(z - 0.06) * 0.3, 0, z), [1, 0, 0.2], 0.04, C.gold, { part: 'body', near: v.onto(f.body, [1, 0, 0.2], 6) });
  const front = v.onto(f.skull, [1, 0, 0], 9);
  for (const y of [1, -1]) v.tube([add(f.beak, [-0.16, 0.04 * y, 0.06]), add(f.beak, [-0.14, 0.26 * y, 0]), add(f.beak, [-0.2, 0.42 * y, 0.14])], [0.05, 0.05, 0.012], T.night, { part: 'head', near: front });
  topHat(v, add(f.head, [-0.04, 0, 0.27]), 0.24, 0.5, 'head', v.onto(f.skull, [0, 0, 1], 9));
  const grip = f.P(0.42, 0.34, -0.36);
  v.limb(f.P(0.16, 0.22, -0.18), grip, 0.06, T.beak, { part: 'whip', near: v.near(grip) });
  v.limb(grip, add(grip, [0.2, 0.05, 0.14]), 0.04, T.gold, { part: 'whip', near: v.near(grip) + 0.01 });
  v.tube([add(grip, [0.2, 0.05, 0.14]), add(grip, [0.55, 0.2, 0.42]), add(grip, [0.95, 0, 0.06]), add(grip, [1.2, -0.12, 0.3])], [0.035, 0.03, 0.022, 0.01], T.wood, { part: 'whip', near: v.near(grip) + 0.02 });
  star(v, add(grip, [1.2, -0.12, 0.3]), [v.s, v.c, 0.7], 0.17, C.spark, { part: 'crack' });
  return flyClips(v, f, {
    beat: 0.62, parts: ['whip'], hidden: ['crack'],
    attack: [v.swivel('whip', f.P(0.16, 0.22, -0.18), add(grip, [0.9, 0, 0.1]), [0, 1, 0], 0.7, [[0, 0], [0.3, -46], [0.5, 22], [1, 0]]), { part: 'crack', period: 0.7, keys: [{ t: 0, alpha: 0 }, { t: 0.48, alpha: 0 }, { t: 0.5, alpha: 1, scale: 1.3 }, { t: 0.68, alpha: 0, scale: 0.7 }, { t: 1, alpha: 0 }] }, lunge3(v, 'head', 0.7, 0.08)],
  });
}

export const eagle = b.unit({
  name: 'Ringmaster',
  desc: 'A promoted Trapeze Hawk in a tailcoat, whip in claw. Rules the air and cracks one enemy to attention.',
  tier: 3, morphFrom: 'hawk', requires: ['aerie', 'elder-nest'],
  supply: 3, hp: 370, armor: 2, speed: 3.8, sight: 12, size: 'large', air: true, attributes: ['armored', 'bio'],
  weapons: [
    { name: 'Long Whip', fx: FX.steel, damage: 21, cooldown: 1.4, range: 3, targets: 'air', bonus: { armored: 10 }, splash: { radius: 0.75, falloff: 'linear' } },
    { name: 'Cane Strike', fx: FX.wood, damage: 12, cooldown: 1.2, range: 1, targets: 'ground' },
  ],
  abilities: {
    seize: {
      name: 'Whipcrack', fx: FX.limelight, desc: 'Pulls one enemy in and stuns it.',
      target: 'enemy', range: 4, cooldown: 30,
      effect: sequence(pull(3), status({ stun: true }, 1.5), damage(30)),
    },
  },
  art: model(eagleArt),
  sound: { attack: S.whip, death: S.squawk, ready: S.fanfare, ability: { seize: S.whip } },
});

// --- Calliope ----------------------------------------------------------------------

function ostrichArt(v: View): Clips {
  const f = bird(v, { s: 1.35, at: [0.62, 0, 1.3], coat: T.night, neck: [0.62, 0, 0.92], skull: 0.8, face: T.skin, wings: { span: 0.42, n: 2, cover: T.cream, tips: T.cream }, tail: { n: 3, len: 0.3, fill: T.cream }, beak: { len: 0.26, r: 0.1 }, feet: false, eye: 0.34 });
  for (const [y, part] of [[1, 'legs-a'], [-1, 'legs-b']] as const) {
    const [hip, knee, foot]: [V3, V3, V3] = [[0.56, 0.22 * y, 1.08], [0.42, 0.26 * y, 0.62], [0.66, 0.26 * y, 0.1]];
    v.tube([hip, mid(hip, knee), knee], [0.2, 0.15, 0.08], T.skin, { part, near: v.near([0.5, 0.26 * y, 0.6]) });
    v.limb(knee, foot, 0.06, T.skin, { part, near: v.near([0.5, 0.26 * y, 0.5]) });
    v.lathe(add(foot, [-0.1, 0, -0.02]), [0.4, 0, -0.03], [[0, 0.07], [0.4, 0.11], [1, 0.02]], T.iron, { part, near: v.near([0.5, 0.26 * y, 0.5]) + 1e-3 });
  }
  for (const y of [-0.12, 0, 0.12]) v.blade(add(f.head, [-0.04, y * 0.6, 0.16]), add(f.head, [-0.22, y * 3, 0.66]), 0.09, [1, 0, 0.2], y ? T.team : T.cream, { part: 'head', near: v.onto(f.skull, [0, 0, 1], 5), at: 0.7 });
  v.lathe(f.P(0.4, 0, 0.12), [0.16, 0, 0.14], [[0, 0.24], [1, 0.17]], T.team, { part: 'body', near: v.onto(f.body, [1, 0, 0.8], 4), sharp: true });
  v.gores(f.P(-0.36, 0, 0.0), [0.6, 0, 0.07], [[0, 0.27], [0.5, 0.44], [1, 0.45]], 12, ['team', T.gold], { part: 'body', near: v.onto(f.body, [0, 0, 1], 3), from: 0.05, to: 0.95 });
  // the steam organ it hauls
  const O: V3 = [-1.05, 0, 0];
  const mid0 = v.near(add(O, [0, 0, 0.8]));
  for (const y of [1, -1]) v.limb([0.36, 0.42 * y, 1.1], add(O, [0.6, 0.42 * y, 0.6]), 0.04, T.gold, { part: 'cart', near: v.near([-0.2, 0.42 * y, 0.8]) });
  v.box(add(O, [0, 0, 0.72]), [0.62, 0.46, 0.34], T.team, { part: 'cart', near: mid0 });
  v.box(add(O, [0, 0, 1.08]), [0.68, 0.52, 0.05], T.gold, { part: 'cart', near: mid0 + 1e-3 });
  for (const y of [1, -1]) {
    v.box(add(O, [0, 0.47 * y, 0.74]), [0.44, 0.012, 0.2], T.cream, { part: 'cart', near: v.onto(mid0, [0, y, 0], 4) });
    star(v, add(O, [0, 0.49 * y, 0.74]), [0, y, 0], 0.17, C.gold, { part: 'cart', near: v.onto(mid0, [0, y, 0], 5) });
    wheel3(v, add(O, [0.02, 0.56 * y, 0.36]), 0.36, 0.06, { part: y > 0 ? 'wheel-r' : 'wheel-l', near: mid0 + y * v.c * 0.4 + (v.c < 0.2 ? 0.01 : 0), tire: T.gold });
  }
  const pipes = v.near(add(O, [0, 0, 1.4]));
  [0.95, 0.72, 0.54, 0.4].forEach((h, i) => { for (const y of [1, -1]) v.cyl(add(O, [-0.42 + i * 0.27, 0.2 * y, 1.12]), add(O, [-0.42 + i * 0.27, 0.2 * y, 1.12 + h]), 0.1, T.gold, { part: 'pipes', near: pipes + v.near([i * 0.27, 0.2 * y, 0]) * 0.1, cap: C.ink, edges: false }); });
  steam3(v, add(O, [-0.42, 0.2, 2.12]), 2);
  const run = (p: number, len = 0.24): Track[] => trot3(v, p, len);
  const roll = (p: number): Track[] => [spin('wheel-r', p), spin('wheel-l', p)];
  return {
    idle: [...flap(v, f, 1.6, 8, -4), bob3(v, 'head', 1.6, 0.04), throb('pipes', 0.8, 1.03), ...steam(2, 1.8, [0, -0.5])],
    move: [...run(0.5), bob3(v, 'body', 0.25, 0.06), bob3(v, 'head', 0.25, 0.09), ...roll(0.9), ...steam(2, 1, [-0.3, -0.45])],
    attack: [v.track('legs-a', 0.65, [{ t: 0, move: [0, 0, 0] }, { t: 0.25, move: [-0.15, 0, 0.3] }, { t: 0.45, move: [0.5, 0, 0.3] }, { t: 1, move: [0, 0, 0] }]), lunge3(v, 'body', 0.65, 0.12), lunge3(v, 'head', 0.65, 0.12), throb('pipes', 0.33, 1.08), ...steam(2, 0.7, [0, -0.5])],
    death: [...['body', 'head', 'legs-a', 'legs-b', 'cart', 'pipes', 'wing-r', 'wing-l'].map((x) => slump3(v, x, 0.9, 0.4))],
  };
}

export const ostrich = b.unit({
  name: 'Calliope',
  desc: 'The only act on foot: an ostrich hauling a steam organ. It charges in to a merry tune and kicks whole ranks flat.',
  tier: 3, from: 'stomping-ground',
  supply: 6, hp: 920, armor: 3, speed: 3.7, sight: 10, size: 'massive', attributes: ['armored', 'bio', 'massive'],
  weapons: [{ name: 'Can-can Kick', fx: FX.confetti, damage: 50, cooldown: 1.3, range: 1, targets: 'ground', bonus: { armored: 12 }, splash: { radius: 0.85, falloff: 'linear' } }],
  abilities: {
    trample: {
      name: 'Grand Stomp', fx: FX.confetti, desc: 'Crushes nearby enemies and flings them back.',
      target: 'self', cooldown: 20,
      effect: area(2, 'enemies', sequence(damage(35), push(2))),
    },
    dustKick: {
      name: 'Steam Whistle', fx: FX.steam, desc: 'A blast of steam slows nearby enemies.',
      target: 'self', cooldown: 28,
      effect: area(3, 'enemies', status({ speed: -0.4 }, 3)),
    },
  },
  art: model(ostrichArt),
  sound: { attack: S.stomp, death: S.crash, ready: S.organ, ability: { trample: S.stomp, dustKick: S.organ } },
});

// --- The Big Top -------------------------------------------------------------------

function rocArt(v: View): Clips {
  const f = bird(v, { s: 1.75, at: [0, 0, 1.0], coat: T.roc, neck: [0.66, 0, 0.4], skull: 0.95, wings: { span: 1.42, n: 5, sweep: 0.25, tips: T.roc, chord: 1.15 }, tail: { n: 5, len: 0.6, fan: 0.5 }, beak: { len: 0.32, r: 0.13, hook: 0.2, fill: T.gold } });
  for (const y of [1, -1]) v.blade(add(f.head, [0.2, 0.14 * y, 0.26]), add(f.head, [-0.7, 0.34 * y, 0.62]), 0.11, [0, 0.6 * y, 1], T.gold, { part: 'head', near: v.onto(f.skull, [0, 0.3 * y, 1], 5) });
  ruff(v, f.P(0.36, 0, 0.14), [0.8, 0, 0.6], 0.62, 'body', v.onto(f.body, [0.8, 0, 0.6], 8));
  // the big top on its back
  const base = f.P(-0.12, 0, 0.12);
  const at = v.near(base) + 0.25;
  const wall: Profile = [[0, 0.66], [1, 0.72]];
  v.lathe(base, [0, 0, 0.4], wall, T.cream, { part: 'tent', near: at, sharp: true });
  v.gores(base, [0, 0, 0.4], wall, 16, ['team', null], { part: 'tent', near: at + 1e-4, sharp: true });
  const roof: Profile = [[0, 0.84], [0.25, 0.62], [0.6, 0.27], [1, 0.03]];
  const eave = add(base, [0, 0, 0.36]);
  v.lathe(eave, [0, 0, 0.86], roof, T.cream, { part: 'tent', near: at + 0.01 });
  v.gores(eave, [0, 0, 0.86], roof, 16, ['team', null], { part: 'tent', near: at + 0.011 });
  v.hoop(eave, [0, 0, 1], 0.85, C.gold, 0.07, { part: 'tent', near: at + 0.012 });
  const pole = add(eave, [0, 0, 0.84]);
  v.line(pole, add(pole, [0, 0, 0.36]), C.gold, 0.04, { part: 'tent', near: at + 0.013 });
  v.face([add(pole, [0, 0, 0.36]), add(pole, [-0.42, 0.06, 0.26]), add(pole, [0, 0, 0.14])], 'team', { part: 'flag', both: true, near: at + 0.014 });
  for (const y of [1, -1]) {
    const [a, c] = [add(eave, [0.2, 0.82 * y, 0]), f.P(0, 1.2 * y, 0.26)];
    v.line(a, c, C.rope, 0.025, { part: wingPart2(y), near: v.near(c) + 0.02 });
    [0.35, 0.7].forEach((t, i) => { const p = add(a, mul(sub(c, a), t)); v.face([add(p, [-0.09, 0, 0]), add(p, [0.09, 0, 0]), add(p, [0, 0, -0.2])], i ? C.gold : C.cream, { part: wingPart2(y), both: true, near: v.near(c) + 0.021 }); });
  }
  return flyClips(v, f, { beat: 1.1, parts: ['tent', 'flag'], idle: [sway('flag', 1.2, 9)], attack: [lunge3(v, 'head', 0.9, 0.22), sway('flag', 0.5, 12)] });
}
const wingPart2 = (y: number): string => (y > 0 ? 'wing-r' : 'wing-l');

export const roc = b.unit({
  name: 'The Big Top',
  desc: 'A roc that wears the whole circus. Only one can exist. It calls down a troupe of Tumblers, blows armies aside and stuns them with a fanfare.',
  tier: 3, from: 'sky-throne', limit: 1,
  supply: 8, hp: 900, armor: 3, speed: 2.8, sight: 13, size: 'massive', air: true, attributes: ['armored', 'bio', 'massive'],
  energy: { max: 200, start: 100 },
  weapons: [
    { name: 'Tent Stakes', fx: FX.wood, damage: 40, cooldown: 1.8, range: 2, targets: 'ground', splash: { radius: 1.2, falloff: 'linear' } },
    { name: 'Confetti Feathers', fx: FX.confetti, damage: 18, hits: 2, cooldown: 1.5, range: 6, targets: 'air', projectile: { speed: 16, look: 'feather' } },
  ],
  abilities: {
    murmuration: {
      name: 'Send in the Troupe', desc: 'Eight Tumblers join the show for 20 seconds.',
      target: 'self', energy: 100,
      effect: b.summon('flitterling', 8, 20),
    },
    tempest: {
      name: 'Raise the Canvas', fx: FX.feather, desc: 'One great wingbeat batters enemies in the area and flings them back.',
      target: 'point', range: 6, cooldown: 45,
      effect: area(3, 'enemies', sequence(damage(50), push(3))),
    },
    shriek: {
      name: 'Grand Fanfare', desc: 'Nearby enemies are stunned.',
      target: 'self', energy: 75,
      effect: area(3, 'enemies', status({ stun: true }, 2)),
    },
  },
  art: model(rocArt),
  sound: { attack: S.roar, death: S.crash, ready: S.fanfare, ability: { murmuration: S.fanfare, tempest: S.swoosh, shriek: S.roar } },
});
`;export{e as default};
