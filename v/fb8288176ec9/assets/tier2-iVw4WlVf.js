const a=`// The main programme: strikers, parasols, hypnosis, the trapeze, sweets for the wounded and a fortune teller.
import { area, blink, damage, heal, mode, reveal, sequence, status, type Clips, type PaintColor, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import { add, bob3, lunge3, mid, mul, pulse, slump3, sub, sway, throb, type Profile, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from '../art.ts';
import { bird, flyClips, model, star, topHat } from '../model.ts';

// --- High Striker ------------------------------------------------------------------

function woodpeckerArt(v: View): Clips {
  const f = bird(v, { s: 1.05, coat: T.night, suit: T.cream, face: T.rust, wings: { span: 1.05, tips: T.night }, tail: { len: 0.5, fill: T.night }, beak: { len: 0.4, r: 0.07, fill: T.wood } });
  v.gores(f.P(-0.56, 0, -0.03), [1.07, 0, 0.126], [[0, 0.05], [0.2, 0.21], [0.6, 0.37], [0.86, 0.285], [1, 0.08]], 12, ['team', null], { part: 'body', near: v.onto(f.body, [0, 0, 1], 2) });
  for (const [x, z, h] of [[0.02, 0.24, 0.3], [-0.12, 0.2, 0.26], [-0.24, 0.1, 0.2]] as const) v.blade(add(f.head, [x, 0, z - 0.04]), add(f.head, [x - 0.2, 0, z + h]), 0.09, [0, 1, 0.2], T.rust, { part: 'head', near: v.onto(f.skull, [0, 0, 1], 4) });
  v.cyl(add(f.beak, [0.02, -0.22, 0]), add(f.beak, [0.02, 0.22, 0]), 0.15, T.gold, { part: 'head', near: v.onto(f.skull, [1, 0, 0], 9), cap: C.cream });
  const foot = f.P(-0.24, 0, 0.3);
  const rear = v.near(foot) + 0.1;
  v.box(add(foot, [0, 0, 0.42]), [0.04, 0.11, 0.42], T.cream, { part: 'tower', near: rear });
  for (const z of [0.2, 0.42, 0.64]) v.box(add(foot, [0.045, 0, z]), [0.012, 0.1, 0.05], 'team', { part: 'tower', near: v.onto(rear, [1, 0, 0], 2) });
  v.mass([{ at: add(foot, [0.08, 0, 0.16]), r: 0.06 }], T.rust, { part: 'puck', near: v.onto(rear, [1, 0, 0], 4) });
  v.lathe(add(foot, [0, 0, 0.84]), [0, 0, 0.26], [[0, 0.19], [0.3, 0.15], [0.8, 0.1], [1, 0.01]], T.gold, { part: 'bell', near: rear + 0.01 });
  return flyClips(v, f, {
    beat: 0.42, parts: ['tower', 'bell', 'puck'],
    attack: [lunge3(v, 'head', 0.6, 0.2), v.track('puck', 0.6, [{ t: 0, move: [0, 0, 0] }, { t: 0.3, move: [0, 0, 0] }, { t: 0.55, move: [0, 0, 0.6] }, { t: 1, move: [0, 0, 0] }]), { part: 'bell', period: 0.6, keys: [{ t: 0, rotate: 0 }, { t: 0.55, rotate: 0 }, { t: 0.65, rotate: 22 }, { t: 0.8, rotate: -16 }, { t: 1, rotate: 0 }] }],
  });
}

export const woodpecker = b.unit({
  name: 'High Striker',
  desc: 'A strongman woodpecker with a mallet for a beak and a test-your-strength tower on its back. One blow cracks armor for the whole troupe.',
  tier: 2, from: 'aerie',
  supply: 2, hp: 150, armor: 0, speed: 2.6, sight: 8, size: 'medium', air: true, attributes: ['armored', 'bio'],
  weapons: [{ name: 'Mallet Beak', fx: FX.wood, damage: 10, hits: 2, cooldown: 1.2, range: 1.1, targets: 'ground', bonus: { armored: 4, structure: 4 } }],
  abilities: {
    hammer: {
      name: 'Ring the Bell', fx: FX.limelight, desc: 'One mighty blow on a single target that cracks its armor.',
      target: 'enemy', range: 1.5, cooldown: 20,
      effect: sequence(damage(30, { structure: 20, armored: 10 }), status({ armor: -2 }, 8)),
    },
  },
  art: model(woodpeckerArt),
  sound: { attack: S.bell, death: S.fall, ready: S.drumroll, ability: { hammer: S.bell } },
});

// --- Parasol Heron -----------------------------------------------------------------

const CANOPY: Profile = [[0, 0.98], [0.3, 0.86], [0.65, 0.55], [1, 0.03]];
/** A striped parasol open over \`at\`. */
function parasol(v: View, at: V3, k: number, part: string, near: number): void {
  const [base, up]: [V3, V3] = [at, [0, 0, 0.42 * k]];
  const rim = CANOPY.map(([t, r]): [number, number] => [t, r * k]);
  v.lathe(base, up, rim, T.cream, { part, near });
  v.gores(base, up, rim, 12, ['team', null], { part, near: near + 1e-4 });
  v.lathe(add(at, [0, 0, 0.41 * k]), [0, 0, 0.16], [[0, 0.03], [0.6, 0.05], [1, 0.01]], T.gold, { part, near: near + 2e-4 });
}
function heronArt(v: View): Clips {
  const f = bird(v, { at: [0, 0, 0.72], coat: T.slate, neck: [0.62, 0, 0.42], skull: 0.8, wings: { span: 1.15, sweep: 0.2, cover: T.slate }, tail: { len: 0.4 }, beak: { len: 0.62, r: 0.07 }, feet: false });
  for (const y of [0.1, -0.1]) v.tube([f.P(-0.2, y, -0.2), f.P(-0.6, y, -0.34), f.P(-1.0, y, -0.3)], [0.04, 0.03, 0.03], T.beak, { part: 'feet', near: v.near(f.P(-0.6, y, -0.4)) });
  v.blade(add(f.head, [-0.08, 0, 0.12]), add(f.head, [-0.62, 0, 0.16]), 0.06, [0, 0.4, 1], T.night, { part: 'head', near: v.onto(f.skull, [-1, 0, 0.5], 3) });
  v.hoop(f.P(0.42, 0, 0.22), [0.7, 0, 0.7], 0.13, 'team', 0.09, { part: 'head', near: v.onto(f.body, [1, 0, 0.6], 6) });
  const grip = f.P(-0.12, 0, 0.3);
  v.limb(grip, add(grip, [0, 0, 0.62]), 0.026, T.wood, { part: 'parasol', near: v.near(grip) + 0.3 });
  parasol(v, add(grip, [0, 0, 0.5]), 0.92, 'parasol', v.near(grip) + 0.5);
  return flyClips(v, f, { beat: 0.6, parts: ['parasol', 'feet'], idle: [bob3(v, 'parasol', 1.8, 0.05)], attack: [lunge3(v, 'head', 0.65, 0.28), bob3(v, 'parasol', 0.65, 0.05)] });
}
/** Hidden: folded up under a wide parasol, only the beak and one eye showing. */
function heronHidingArt(v: View): Clips {
  const at: V3 = [-0.06, 0, 0.46];
  const body = v.mass([{ at, r: [0.46, 0.38, 0.44] }], T.slate, { part: 'body' });
  const head: V3 = [0.62, 0, 0.44];
  v.tube([[-0.1, 0, 0.5], [0.3, 0, 0.6], head], [0.14, 0.09, 0.09], T.slate, { part: 'head', near: v.near(head) - 0.03 });
  const skull = v.mass([{ at: head, r: 0.2 }], T.slate, { part: 'head' });
  v.lathe(add(head, [0.14, 0, -0.03]), [0.5, 0, -0.2], [[0, 0.075], [1, 0.01]], T.beak, { part: 'head', near: v.onto(skull, [1, 0, 0], 5) });
  for (const y of [1, -1]) v.eye(skull, add(head, [0.12, 0.12 * y, 0.07]), [0.7, 0.62 * y, 0.3], 0.05, { part: 'head' });
  v.limb([-0.16, 0, 0.3], [-0.16, 0, 1.4], 0.026, T.wood, { part: 'body', near: body - 0.01 });
  parasol(v, [-0.16, 0, 0.98], 0.98, 'parasol', v.near([0, 0, 1.4]) + 0.4);
  return {
    idle: [bob3(v, 'parasol', 2.6, 0.04), bob3(v, 'head', 2.6, 0.02)],
    attack: [v.track('head', 0.8, [{ t: 0, move: [0, 0, 0] }, { t: 0.25, move: [0.24, 0, -0.12] }, { t: 1, move: [0, 0, 0] }]), throb('parasol', 0.8, 1.06)],
    death: [slump3(v, 'body'), slump3(v, 'head'), slump3(v, 'parasol')],
  };
}

export const heron = b.unit({
  name: 'Parasol Heron',
  desc: 'Drifts over the crowd under a striped parasol. Folded up beneath it, the heron is hidden and spears ground targets from afar.',
  tier: 2, from: 'aerie',
  supply: 2, hp: 110, armor: 0, speed: 3.3, sight: 10, size: 'medium', air: true, attributes: ['light', 'bio'],
  weapons: [{ name: 'Beak Jab', damage: 11, cooldown: 1.3, range: 1.5, targets: 'ground' }],
  modes: {
    stalking: { name: 'Under the Parasol', switchTime: 1.5, speed: 0, hidden: true, weapons: [{ name: 'Sky Spear', damage: 14, cooldown: 1.6, range: 4.5, targets: 'ground', bonus: { light: 5 } }], art: model(heronHidingArt) },
    gliding: { name: 'Drifting', switchTime: 1 },
  },
  abilities: {
    stalk: {
      name: 'Fold Up', desc: 'Vanish under the parasol: hidden, still, and spearing from 5 tiles.',
      target: 'self',
      effect: mode('stalking'),
    },
    glide: {
      name: 'Drift', desc: 'Step out from under the parasol and fly again.',
      target: 'self',
      effect: mode('gliding'),
    },
  },
  art: model(heronArt),
  sound: { attack: S.peck, death: S.fall, ready: S.swoosh, ability: { stalk: S.swoosh, glide: S.swoosh } },
});

// --- Hypnotist ---------------------------------------------------------------------

/** A spiral painted on a disc facing \`n\`. */
function swirl(v: View, at: V3, n: V3, r: number, part: string, near: number): void {
  if (v.sees(n) < 0.06) return;
  v.disc(at, n, r, C.cream, { part, near, stroke: C.ink, width: 0.02 });
  v.disc(at, n, r * 0.72, C.plum, { part, near: near + 1e-6 });
  v.disc(at, n, r * 0.48, C.cream, { part, near: near + 2e-6 });
  v.disc(at, n, r * 0.24, C.plum, { part, near: near + 3e-6 });
}
function owlArt(v: View): Clips {
  const f = bird(v, { s: 1.05, coat: T.owl, neck: [0.24, 0, 0.42], skull: 1.45, wings: { span: 0.95, n: 3, cover: T.plum }, tail: false, beak: { len: 0.14, r: 0.08, hook: 0.1 }, eye: 0.01 });
  for (const y of [1, -1]) {
    swirl(v, add(f.head, [0.3, 0.17 * y, 0.04]), [0.86, 0.42 * y, 0.28], 0.19, 'head', v.onto(f.skull, [0.86, 0.42 * y, 0.28], 2));
    v.blade(add(f.head, [0.06, 0.2 * y, 0.26]), add(f.head, [-0.08, 0.4 * y, 0.52]), 0.08, [1, 0, 0.2], T.owl, { part: 'head', near: v.onto(f.skull, [0, 0, 1], 2) });
  }
  const cape = v.onto(f.body, [-1, 0, 0.5], 4);
  v.tube([f.P(0.24, 0, 0.26), f.P(-0.24, 0, 0.2), f.P(-0.66, 0, -0.04), f.P(-0.86, 0, -0.42)], [0.24, 0.4, 0.46, 0.52], T.team, { part: 'cape', near: cape });
  for (const y of [-0.24, 0, 0.24]) v.curve([f.P(-0.2, y * 0.8, 0.52), f.P(-0.62, y, 0.3), f.P(-0.9, y * 1.3, -0.16)], '#00000030', 0.025, { part: 'cape', near: cape + 1e-5 });
  v.mass([{ at: f.P(0.42, 0, 0.08), r: 0.07 }], T.gold, { part: 'body' });
  topHat(v, add(f.head, [-0.04, 0, 0.36]), 0.23, 0.44, 'head', v.onto(f.skull, [0, 0, 1], 9));
  const hand = f.P(0.62, 0, 0.02);
  const watch = add(hand, [0, 0, -0.46]);
  v.line(hand, watch, C.gold, 0.03, { part: 'watch', near: v.near(watch) + 0.2 });
  swirl(v, watch, [v.s, v.c, 0.6], 0.16, 'watch', v.near(watch) + 0.21);
  const tick = (p: number, deg: number): Track => v.swivel('watch', hand, watch, [v.s, v.c, 0], p, [[0, -deg], [0.5, deg], [1, -deg]]);
  return flyClips(v, f, { beat: 0.6, parts: ['cape', 'watch'], idle: [tick(1.6, 24)], attack: [tick(0.75, 42), throb('head', 0.75, 1.05)] });
}

export const owl = b.unit({
  name: 'Hypnotist',
  desc: 'An owl in a top hat with spiral eyes. A swing of the watch slows whole armies, or roots them on the spot.',
  tier: 2, from: 'aerie', requires: ['owlery'],
  supply: 2, hp: 150, armor: 0, speed: 3, sight: 11, size: 'medium', air: true, attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Cane Tap', fx: FX.crystal, damage: 7, cooldown: 1.5, range: 1, targets: 'ground' }],
  abilities: {
    hush: {
      name: 'You Feel Sleepy', fx: FX.crystal, desc: 'Enemies in the area move at half speed and attack slower.',
      target: 'point', range: 8, energy: 75,
      effect: area(2.5, 'enemies', status({ speed: -0.5, attackSpeed: -0.2 }, 3)),
    },
    snare: {
      name: 'Stand Still', fx: FX.crystal, desc: 'Enemies in the area are rooted.',
      research: 'night-eyes', target: 'point', range: 7, energy: 100,
      effect: area(1.5, 'enemies', status({ root: true }, 3)),
    },
  },
  art: model(owlArt),
  sound: { attack: S.peck, death: S.squawk, ready: S.hypno, ability: { hush: S.hypno, snare: S.hypno } },
});

// --- Trapeze Hawk ------------------------------------------------------------------

function hawkArt(v: View): Clips {
  const f = bird(v, { s: 1.05, coat: T.hawk, suit: T.cream, face: T.hawk, skull: 0.92, wings: { span: 1.35, n: 5, sweep: 0.75, tips: T.hawk }, tail: { n: 3, len: 0.62, fan: 0.2 }, beak: { len: 0.22, hook: 0.14, r: 0.09 }, feet: false });
  star(v, f.P(-0.02, 0, 0.36), [0, 0, 1], 0.2, T.team, { part: 'body', near: v.onto(f.body, [0, 0, 1], 3) });
  v.hoop(f.P(0.26, 0, 0.06), [1, 0, 0.12], 0.33, C.gold, 0.06, { part: 'body', near: v.onto(f.body, [1, 0, 0.4], 3) });
  for (const y of [1, -1]) v.blade(add(f.head, [0.24, 0.1 * y, 0.14]), add(f.head, [-0.3, 0.24 * y, 0.24]), 0.05, [0, 0.5 * y, 1], T.gold, { part: 'head', near: v.onto(f.skull, [0, 0.4 * y, 1], 4) });
  const low = v.near(f.P(0, 0, -0.3));
  for (const y of [1, -1]) {
    v.limb(f.P(0, 0.12 * y, -0.24), f.P(0.24, 0.16 * y, -0.56), 0.045, T.beak, { part: 'bar', near: low });
    v.tube([f.P(0.26, 0.5 * y, -0.6), f.P(-0.3, 0.6 * y, -0.44), f.P(-0.9, 0.5 * y, -0.5)], [0.03, 0.026, 0.02], C.rope, { part: 'ropes', near: low - 0.01 });
  }
  v.cyl(f.P(0.26, -0.56, -0.6), f.P(0.26, 0.56, -0.6), 0.055, T.gold, { part: 'bar', near: low + 0.3, cap: 'team' });
  return flyClips(v, f, { beat: 0.46, parts: ['bar', 'ropes'], idle: [sway('ropes', 0.8, 5)], attack: [v.track('bar', 0.65, [{ t: 0, move: [0, 0, 0] }, { t: 0.35, move: [0.42, 0, 0.16] }, { t: 1, move: [0, 0, 0] }]), lunge3(v, 'body', 0.65, 0.12), lunge3(v, 'head', 0.65, 0.12)] });
}

export const hawk = b.unit({
  name: 'Trapeze Hawk',
  desc: 'The fastest act in the show. Swings in on its bar, strikes stragglers and flyers, and is gone before the applause.',
  tier: 2, from: 'aerie',
  supply: 2, hp: 130, armor: 0, speed: 4.6, sight: 11, size: 'medium', air: true, attributes: ['light', 'bio'],
  weapons: [{ name: 'Flying Kick', damage: 12, cooldown: 1.3, range: 2.5, targets: 'both', bonus: { light: 4 } }],
  abilities: {
    stoop: {
      name: 'Swing In', desc: 'Swing to a point and strike whatever stands there.',
      target: 'point', range: 5, cooldown: 25,
      effect: sequence(blink(5), area(0.5, 'enemies', damage(30))),
    },
  },
  art: model(hawkArt),
  sound: { attack: S.swoosh, death: S.squawk, ready: S.squawk, ability: { stoop: S.swoosh } },
});

// --- Candy Pelican -----------------------------------------------------------------

function pelicanArt(v: View): Clips {
  const f = bird(v, { s: 1.25, at: [0, 0, 0.8], coat: T.pelican, neck: [0.56, 0, 0.5], skull: 0.85, wings: { span: 1.15, n: 4 }, tail: { len: 0.3 }, beak: { len: 0.78, r: 0.07 } });
  const jaw = v.onto(f.skull, [1, 0, -0.5], 4);
  const [a, c] = [add(f.head, [0.2, 0, -0.12]), add(f.beak, [-0.08, 0, -0.06])];
  v.tube([a, add(mid(a, c), [0, 0, -0.26]), c], [0.1, 0.27, 0.05], T.candy, { part: 'pouch', near: jaw });
  [[0.25, 0.1, '#ffe27a'], [0.45, -0.16, C.mint], [0.62, 0.06, '#ff9d5c'], [0.42, 0.12, '#ffffff']].forEach(([t, y, c2], i) => v.disc(add(add(a, mul(sub(c, a), t as number)), [0, (y as number) * 0.5 + v.c * 0.12, -0.2 + (i % 2) * 0.12]), [v.s, v.c, 0.4], 0.06, c2 as PaintColor, { part: 'pouch', near: jaw + 1e-3 + i * 1e-5, stroke: C.ink, width: 0.014 }));
  const deck = f.P(-0.14, 0, 0.36);
  const at = v.near(deck) + 0.1;
  v.box(add(deck, [0, 0, 0.08]), [0.3, 0.3, 0.12], T.wood, { part: 'stall', near: at });
  [[-0.2, -0.16, C.candy], [0.05, 0.18, C.mint], [0.18, -0.12, '#ffe27a']].forEach(([x, y, c2]) => {
    v.line(add(deck, [x as number, y as number, 0.2]), add(deck, [x as number, y as number, 0.4]), C.white, 0.03, { part: 'stall', near: at + 0.01 });
    v.mass([{ at: add(deck, [x as number, y as number, 0.42]), r: 0.09 }], [c2 as PaintColor, c2 as PaintColor], { part: 'stall', near: at + 0.02 });
  });
  for (const [x, y] of [[-0.28, -0.28], [-0.28, 0.28], [0.28, -0.28], [0.28, 0.28]] as const) v.line(add(deck, [x, y, 0.1]), add(deck, [x, y, 0.62]), C.gold, 0.035, { part: 'stall', near: at + v.near([x, y, 0]) * 0.05 });
  const roof: Profile = [[0, 0.5], [0.12, 0.47], [1, 0.02]];
  v.lathe(add(deck, [0, 0, 0.58]), [0, 0, 0.36], roof, T.cream, { part: 'stall', near: at + 0.1, sharp: true });
  v.gores(add(deck, [0, 0, 0.58]), [0, 0, 0.36], roof, 12, ['team', null], { part: 'stall', near: at + 0.11, sharp: true });
  v.mass([{ at: add(deck, [0, 0, 0.96]), r: 0.06 }], T.gold, { part: 'stall', near: at + 0.12 });
  return flyClips(v, f, { beat: 0.7, parts: ['stall', 'pouch'], idle: [throb('pouch', 1.6, 1.05)], attack: [throb('pouch', 0.5, 1.15), bob3(v, 'stall', 0.5, 0.05)] });
}

export const pelican = b.unit({
  name: 'Candy Pelican',
  desc: 'A flying sweets stall. A treat from its pouch puts a wounded performer back on its feet.',
  tier: 2, from: 'aerie', gas: 'low',
  supply: 2, hp: 200, armor: 1, speed: 3.1, sight: 10, size: 'large', air: true, attributes: ['armored', 'bio'],
  energy: { max: 150, start: 60 },
  abilities: {
    mend: {
      name: 'Sweet Treat', fx: FX.candy, desc: 'Tosses a sweet that heals a wounded ally.',
      target: 'ally', range: 5, energy: 25, autocast: true, only: { attributes: ['bio'] },
      effect: heal(35),
    },
  },
  art: model(pelicanArt),
  sound: { death: S.squawk, ready: S.sweet, ability: { mend: S.sweet } },
});

// --- Fortune Teller ----------------------------------------------------------------

function crowArt(v: View): Clips {
  const f = bird(v, { coat: T.crow, skull: 1.05, wings: { span: 0.95, cover: T.plum }, tail: { len: 0.45 }, beak: { len: 0.3, fill: T.iron }, feet: false });
  const top = v.onto(f.skull, [0, 0, 1], 8);
  v.lathe(add(f.head, [-0.05, 0, 0.03]), [-0.03, 0, 0.27], [[0, 0.3], [0.5, 0.27], [1, 0.05]], T.team, { part: 'head', near: top });
  v.hoop(add(f.head, [-0.04, 0, 0.06]), [0.1, 0, 1], 0.3, C.gold, 0.05, { part: 'head', near: top + 1e-4 });
  v.tube([add(f.head, [-0.26, 0, 0.06]), add(f.head, [-0.5, 0, 0]), add(f.head, [-0.62, 0, -0.18])], [0.08, 0.07, 0.02], T.team, { part: 'head', near: v.near(add(f.head, [-0.4, 0, 0])) });
  for (const y of [1, -1]) v.disc(add(f.head, [0.02, 0.29 * y, -0.12]), [0.2, y, 0], 0.07, C.gold, { part: 'head', near: v.onto(f.skull, [0.2, y, 0], 9), stroke: C.ink, width: 0.014 });
  const ball = f.P(0.16, 0, -0.52);
  const low = v.near(ball);
  for (const y of [1, -1]) v.limb(f.P(0.04, 0.13 * y, -0.22), f.P(0.14, 0.16 * y, -0.36), 0.035, T.beak, { part: 'ball', near: low - 0.01 });
  v.glow(ball, 0.5, C.crystal, { part: 'aura', near: low });
  v.mass([{ at: ball, r: 0.27 }], ['#f0e2ff', '#8a4fd6'], { part: 'ball', near: low + 0.01 });
  star(v, ball, [v.s, v.c, 0.7], 0.11, C.white, { part: 'ball', near: low + 0.02 });
  v.lathe(add(ball, [0, 0, -0.32]), [0, 0, 0.13], [[0, 0.2], [0.5, 0.13], [1, 0.19]], T.gold, { part: 'ball', near: low + 0.015 });
  return flyClips(v, f, { beat: 0.46, parts: ['ball', 'aura'], idle: [pulse('aura', 1.6, 0.35)], attack: [pulse('aura', 0.4, 0.5), throb('ball', 0.4, 1.08)] });
}

export const crow = b.unit({
  name: 'Fortune Teller',
  desc: 'A crow with a crystal ball. Sees every hidden thing nearby and can look far across the map.',
  tier: 2, from: 'roost', requires: ['great-nest'], gas: 'low',
  supply: 1, hp: 120, armor: 1, speed: 3.8, sight: 12, size: 'small', air: true, attributes: ['bio'], detector: true,
  abilities: {
    alarm: {
      name: 'Crystal Vision', fx: FX.crystal, desc: 'Reveals a wide area for a while.',
      target: 'point', range: 12, cooldown: 30,
      effect: reveal(10, 10),
    },
  },
  art: model(crowArt),
  sound: { death: S.squawk, ready: S.crystal, ability: { alarm: S.crystal } },
});
`;export{a as default};
