const e=`// Nocturnals tier 2: the bone collector, the lace maker, the ornament, the carriage and the one who only looks dead.
import { barrier, damage, mode, sequence, status, zone, type Clips, type PaintColor } from '@slopwar/api';
import { UP, add, driftClips, flash, flash3, folk, groove, mul, pulse, recoil3, spin, sway, wings3, type Fill, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { candle, cape, gown, lace, leatherWing, model, nightHead } from '../model.ts';

// --- Bone Jackal -------------------------------------------------------------------

/** A bare skull looking along +x, with something lit inside. */
export function skull(v: View, at: V3, s: number, o: { part: string; near: number; glow?: PaintColor }): void {
  const k = v.mass([
    { at, r: [0.17 * s, 0.16 * s, 0.15 * s] },
    { at: add(at, [0.17 * s, 0, -0.06 * s]), r: [0.13 * s, 0.085 * s, 0.08 * s] },
  ], T.bone, { part: o.part, near: o.near });
  for (const y of [1, -1]) v.disc(add(at, [0.12 * s, 0.08 * y * s, 0.02 * s]), [0.8, 0.6 * y, 0.2], 0.055 * s, o.glow ?? C.ghost, { part: o.part, near: v.onto(k, [0.8, 0.6 * y, 0.2], 3), stroke: v.ink, width: 0.026 });
  v.disc(add(at, [0.3 * s, 0, -0.03 * s]), [1, 0, 0.3], 0.028 * s, v.ink, { part: o.part, near: k + 4e-4 });
}

function boneJackalArt(v: View): Clips {
  const f = folk(v, { skin: T.jackal, feet: T.jackal, hands: T.jackal, s: 0.96, hip: 0.6, hunch: 0.3, bulk: 0.9, belly: 0.9, reach: 1.1, grip: [[0.34, 0.5, 0.1], [0.42, -0.4, 0.16]] });
  const g = gown(v, f, 0.44, T.night);
  // a stole of team cloth hanging to the knees
  for (const y of [1, -1]) if (v.sees([1, 0.3 * y, 0]) > 0) v.face([add(f.chest, [0.24, 0.05 * y, 0.14]), add(f.chest, [0.2, 0.2 * y, 0.16]), [0.38, 0.22 * y, 0.26], [0.42, 0.06 * y, 0.24]], T.team, { part: 'body', both: true, near: g + 3e-4 });
  // knuckle bones on a string
  if (v.sees([1, 0, 0]) > 0) for (const y of [-0.2, -0.07, 0.07, 0.2]) v.disc(add(f.chest, [0.3, y, 0.02 + Math.abs(y) * 0.7]), [1, y, 0.1], 0.05, C.lace, { part: 'body', near: g + 5e-4, stroke: v.ink, width: 0.016 });
  cape(v, f, { fill: T.team, lining: T.velvet, w: 0.5, len: 0.9, collar: 0.16 });
  const h = nightHead(v, add(f.head, [0.05, 0, 0]), { fur: T.jackal, s: 1.02, r: [0.24, 0.23, 0.23], snout: { len: 0.27, r: 0.09, drop: 0.07 }, ears: { shape: 'point', len: 0.46, w: 0.12, out: 0.3, fill: T.jackal, inner: '#5a3f3c' }, gaze: { r: 0.075, at: [0.19, 0.12, 0.07], brow: 0.5 } });
  // half a skull worn as a cap
  v.mass([{ at: h.at(-0.02, 0, 0.17), r: [0.19, 0.2, 0.11] }], T.bone, { part: 'head', near: h.near + 7e-4 });
  for (const y of [1, -1]) v.disc(h.at(0.14, 0.08 * y, 0.2), [0.8, 0.4 * y, 0.5], 0.045, v.ink, { part: 'head', near: h.on([0.8, 0.4 * y, 0.5], 9) });
  // the staff: a spine with a lantern skull
  const [r, l] = f.hands;
  const near = f.near[0] - 4e-3;
  const top = add(r, [0.06, 0.02, 0.78]);
  v.limb(add(r, [-0.03, 0, -0.66]), top, 0.034, T.wood, { part: 'arm-r', near });
  for (const z of [0.2, 0.36, 0.52, 0.66]) v.mass([{ at: add(r, [0.03, 0.01, z]), r: [0.075, 0.075, 0.05] }], T.bone, { part: 'arm-r', near: near + 1e-4 });
  v.glow(add(top, [0, 0, 0.08]), 0.36, C.ghost, { part: 'light', near: near + 2e-4 });
  skull(v, add(top, [0, 0, 0.08]), 1, { part: 'arm-r', near: near + 3e-4 });
  v.glow(add(l, [0.04, 0, 0.12]), 0.24, C.ghost, { part: 'light', near: f.near[1] + 4e-3 });
  const light = pulse('light', 1.3, 0.4);
  return groove(v, [{ part: 'head', at: add(f.chest, [0, 0, 0.16]), loose: 1.4 }, { part: 'arm-r', at: f.shoulders[0], loose: 1.4 }, { part: 'arm-l', at: f.shoulders[1], loose: 2.4 }], { beat: 3, step: 0.7, hop: 0.02, sway: 2.4, eyes: 'head', hit: 1.6, force: 0.7, idle: [light], move: [light], attack: [light] });
}

export const boneJackal = b.unit({
  name: 'Bone Jackal',
  desc: 'Nothing is wasted. Asks the fallen, on either side, to stand up again.',
  tier: 2, from: 'moth-parlour', requires: ['moon-mausoleum'], gas: 'high',
  supply: 1, hp: 80, armor: 0, speed: 2.7, sight: 9, size: 'medium', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Marrow', fx: FX.bone, damage: 9, cooldown: 1.6, range: 5.5, targets: 'both', projectile: { speed: 14, look: 'spirit' } }],
  abilities: {
    rise: {
      name: 'On Your Feet', fx: FX.bone, desc: 'Turns up to 2 bodies nearby into Rattlebones for 45 seconds.',
      target: 'self', energy: 50, cooldown: 6, autocast: true,
      effect: b.raise('rattlebones', 2, 45),
    },
  },
  art: model(boneJackalArt),
  sound: { attack: S.rattle, death: S.sigh, ready: S.whisper, ability: { rise: S.rattle } },
});

function rattlebonesArt(v: View): Clips {
  // a small dog, minus the dog
  const z = 0.62;
  for (const [x, y, part] of [[0.34, 1, 'legs-a'], [0.34, -1, 'legs-b'], [-0.36, -1, 'legs-a'], [-0.36, 1, 'legs-b']] as const) {
    const knee: V3 = [x + (x > 0 ? -0.05 : -0.1), 0.2 * y, 0.32];
    v.limb([x, 0.16 * y, z - 0.04], knee, 0.04, T.bone, { part });
    v.limb(knee, [x + 0.04, 0.2 * y, 0.06], 0.034, T.bone, { part });
    v.mass([{ at: knee, r: 0.06 }], T.bone, { part, near: v.near(knee) + 0.02 });
    v.mass([{ at: [x + 0.08, 0.2 * y, 0.05], r: [0.1, 0.07, 0.05] }], T.bone, { part });
  }
  const spine = v.tube([[-0.42, 0, z + 0.06], [-0.1, 0, z + 0.14], [0.3, 0, z + 0.12], [0.52, 0, z + 0.32]], [0.075, 0.07, 0.075, 0.06], T.bone, { part: 'body' });
  for (const [i, x] of [-0.02, 0.14, 0.3].entries()) {
    v.hoop([x, 0, z - 0.02], [1, 0, 0.1], 0.2 + i * 0.02, v.ink, 0.085, { part: 'body', near: spine + 1e-3 + i * 1e-4 });
    v.hoop([x, 0, z - 0.02], [1, 0, 0.1], 0.2 + i * 0.02, T.bone[0], 0.05, { part: 'body', near: spine + 1.05e-3 + i * 1e-4 });
  }
  v.mass([{ at: [-0.42, 0, z + 0.03], r: [0.12, 0.17, 0.12] }], T.bone, { part: 'body' });
  v.tube([[-0.5, 0, z + 0.08], [-0.72, 0, z + 0.2], [-0.8, 0, z + 0.42]], [0.045, 0.035, 0.012], T.bone, { part: 'body' });
  // somebody left its collar on
  v.hoop([0.46, 0, z + 0.24], [0.6, 0, 0.6], 0.12, v.ink, 0.13, { part: 'body', near: spine + 0.1 });
  v.hoop([0.46, 0, z + 0.24], [0.6, 0, 0.6], 0.12, 'team', 0.09, { part: 'body', near: spine + 0.101 });
  v.disc([-0.42, 0, z + 0.16], UP, 0.1, 'team', { part: 'body', near: spine + 0.05, stroke: v.ink, width: 0.018 });
  const H: V3 = [0.62, 0, z + 0.44];
  v.glow(H, 0.34, C.ghost, { part: 'head', near: v.near(H) - 1e-3 });
  for (const y of [1, -1]) v.blade(add(H, [-0.04, 0.1 * y, 0.08]), add(H, [-0.12, 0.17 * y, 0.32]), 0.06, [1, 0, 0], T.bone, { part: 'head' });
  skull(v, H, 1.35, { part: 'head', near: v.near(H) + 0.02 });
  v.tube([add(H, [0.06, 0, -0.17]), add(H, [0.26, 0, -0.21]), add(H, [0.44, 0, -0.17])], [0.05, 0.05, 0.03], T.bone, { part: 'head', near: v.near(H) - 5e-4 });
  return groove(v, [{ part: 'head', at: [0.4, 0, z + 0.2], loose: 3 }], { beat: 1.1, step: 0.3, hop: 0.07, sway: 2.6, hit: 0.9, force: 0.9 });
}

export const rattlebones = b.unit({
  name: 'Rattlebones',
  desc: 'Good dog. Falls apart after a while.',
  tier: 2, supply: 1, hp: 90, armor: 0, speed: 3.2, sight: 7, size: 'small', attributes: ['light'],
  weapons: [{ name: 'Old Teeth', fx: FX.bone, damage: 9, cooldown: 1.1, range: 0.6, targets: 'ground' }],
  art: model(rattlebonesArt),
  sound: { attack: S.rattle, death: S.rattle, ready: S.rattle },
});

// --- Lace Loris --------------------------------------------------------------------

function laceLorisArt(v: View): Clips {
  const f = folk(v, { skin: T.loris, feet: T.loris, hands: T.loris, s: 0.92, hip: 0.48, hunch: 0.16, bulk: 0.88, belly: 1, grip: [[0.4, 0.42, 0.16], [0.4, -0.42, 0.24]] });
  const g = gown(v, f, 0.48, T.team);
  lace(v, [0, 0, 0.42], 0.375, 0.09, { part: 'body', near: g + 3e-4 });
  lace(v, add(f.chest, [0, 0, 0.1]), 0.33, 0.13, { part: 'body', near: g + 0.1 });
  // a head that is mostly eyes
  const H = add(f.head, [0.04, 0, 0.04]);
  const h = nightHead(v, H, { fur: T.loris, s: 1.18, r: [0.25, 0.29, 0.25], snout: { len: 0.05, r: 0.07, drop: 0.07, fill: T.possum, nose: '#e88a98' }, ears: { shape: 'round', len: 0.1, w: 0.07, out: 1.3, fill: T.loris, inner: '#8a6449' }, gaze: { r: 0.115, at: [0.19, 0.135, 0.03], white: '#ffd76a' } });
  for (const y of [1, -1]) if (v.sees([0.8, 0.55 * y, 0.1]) > -0.1) v.mass([{ at: h.at(0.14, 0.14 * y, 0.03), r: [0.12, 0.155, 0.15] }], ['#7a5238', '#4a2f22'], { part: 'head', near: h.near + 0.3e-4, outline: false });
  // a bonnet with a moth that lives there
  const cap = v.lathe(h.at(-0.08, 0, 0.12), [-0.08, 0, 0.2], [[0, 0.27], [0.6, 0.23], [1, 0.05]], T.velvet, { part: 'head', near: h.near + 6e-4 });
  lace(v, h.at(-0.06, 0, 0.17), 0.3, 0.08, { part: 'head', near: cap + 1e-4 });
  for (const y of [1, -1]) v.blade(h.at(-0.06, 0.04 * y, 0.3), h.at(-0.16, 0.34 * y, 0.46), 0.11, [0.4, 0, 1], T.wax, { part: 'moth', at: 0.7, near: cap + 2e-4 });
  // a net of silver thread between the hands
  const [r, l] = f.hands;
  const near = Math.max(...f.near) + 5e-3;
  for (const k of [-0.14, 0, 0.14]) v.curve([r, add(mul(add(r, l), 0.5), [0.16, 0, k]), l], C.lace, 0.026, { part: 'thread', near });
  v.glow(mul(add(r, l), 0.5), 0.34, C.violet, { part: 'thread', near: near - 1e-3 });
  const extra = [pulse('thread', 1.5, 0.35), v.track('moth', 0.7, [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.72 }, { t: 1, scale: 1 }])];
  return groove(v, [{ part: 'head', at: add(f.chest, [0, 0, 0.16]), loose: 1.6 }, { part: 'arm-r', at: f.shoulders[0], loose: 1.8 }, { part: 'arm-l', at: f.shoulders[1], loose: 1.8 }], { beat: 3.4, step: 0.9, hop: 0.015, sway: 3, eyes: 'head', hit: 1.6, force: 0.5, idle: extra, move: [extra[0]!], attack: extra });
}

export const laceLoris = b.unit({
  name: 'Lace Loris',
  desc: 'Very slow, very polite. Wraps friends in lace and ties the enemy\\'s laces together.',
  tier: 2, from: 'moth-parlour', requires: ['moon-mausoleum'], gas: 'high',
  supply: 1, hp: 75, armor: 0, speed: 2.6, sight: 9, size: 'small', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 50 },
  weapons: [{ name: 'Stare', fx: FX.curse, damage: 8, cooldown: 1.6, range: 5.5, targets: 'both', projectile: { speed: 13, look: 'spirit' } }],
  abilities: {
    shroud: {
      name: 'Lace Shroud', fx: FX.curse, desc: 'An ally takes the next 60 damage in lace. Lasts 15 seconds.',
      target: 'ally', range: 6, energy: 45, cooldown: 2, autocast: true, only: { units: true },
      effect: barrier(60, 15),
    },
    hex: {
      name: 'Heavy Hands', fx: FX.curse, desc: 'An enemy deals 30 % less damage and loses 2 armor for 10 seconds.',
      target: 'enemy', range: 6, energy: 40, cooldown: 2, autocast: true, only: { units: true },
      effect: status({ damage: -0.3, armor: -2 }, 10),
    },
  },
  art: model(laceLorisArt, 1.05),
  sound: { attack: S.whisper, death: S.sigh, ready: S.whisper, ability: { shroud: S.whisper, hex: S.chill } },
});

// --- Gargoyle Bat ------------------------------------------------------------------

/** The head both forms share: horns, ears like sails and a very short temper. */
function gargoyleHead(v: View, H: V3, fur: Fill, awake: boolean): void {
  const h = nightHead(v, H, { fur, s: 1.05, snout: { len: 0.08, r: 0.12, drop: 0.07, fill: fur }, ears: { shape: 'point', len: 0.42, w: 0.15, out: 0.75, fill: fur, inner: awake ? '#b98fc0' : '#6a7090' }, gaze: awake ? { r: 0.09, at: [0.2, 0.12, 0.07], brow: 0.45 } : { r: 0.06, white: '#8f96b2', brow: 0.8 } });
  for (const y of [1, -1]) {
    v.tube([h.at(0.02, 0.1 * y, 0.2), h.at(0.06, 0.18 * y, 0.38), h.at(-0.08, 0.2 * y, 0.52)], [0.055, 0.045, 0.008], awake ? T.bone : T.stone, { part: 'head', near: h.near + 6e-4 });
    if (v.sees([1, 0, 0]) > 0) v.blade(h.at(0.29, 0.05 * y, -0.12), h.at(0.3, 0.055 * y, -0.25), 0.03, [1, 0, 0], C.lace, { part: 'head', near: h.near + 9e-4, at: 0.3 });
  }
}

function gargoyleBatArt(v: View): Clips {
  const body = v.mass([
    { at: [0, 0, 0.82], r: [0.3, 0.33, 0.36], pitch: -20 },
    { at: [-0.14, 0, 0.56], r: [0.23, 0.25, 0.24] },
  ], T.slate, { part: 'body' });
  v.mass([{ at: [0.16, 0, 0.74], r: [0.18, 0.22, 0.26] }], T.stone, { part: 'body', near: v.onto(body, [1, 0, 0.1], 2), outline: false });
  v.hoop([0.05, 0, 1.0], [0.3, 0, 1], 0.27, v.ink, 0.16, { part: 'body', near: body + 1e-3 });
  v.hoop([0.05, 0, 1.0], [0.3, 0, 1], 0.27, 'team', 0.11, { part: 'body', near: body + 2e-3 });
  for (const y of [1, -1]) {
    v.tube([[-0.1, 0.14 * y, 0.46], [0.02, 0.18 * y, 0.28], [0.1, 0.16 * y, 0.14]], [0.1, 0.07, 0.05], T.slate, { part: 'body' });
    for (const k of [-0.05, 0.05]) v.blade([0.1, (0.16 + k) * y, 0.16], [0.24, (0.16 + k * 1.6) * y, 0.04], 0.03, UP, T.bone, { part: 'body' });
  }
  v.tube([[-0.26, 0, 0.5], [-0.56, 0, 0.4], [-0.8, 0, 0.6]], [0.08, 0.05, 0.02], T.slate, { part: 'body' });
  v.blade([-0.76, 0, 0.56], [-0.94, 0, 0.78], 0.09, [0, 1, 0], T.team, { part: 'body', at: 0.6 });
  const [root, wrist, tip]: [V3, V3, V3] = [[0.06, 0.26, 0.98], [0.26, 0.92, 1.32], [-0.06, 1.72, 1.14]];
  for (const y of [1, -1] as const) leatherWing(v, y, root, wrist, tip, 0.74, T.team, { bone: T.slate, r: 0.06 });
  gargoyleHead(v, [0.26, 0, 1.24], T.slate, true);
  const flap = (p: number, a: number) => wings3(v, root, tip, p, a);
  return driftClips(v, ['body', 'head'], { period: 1, up: 0.07, parts: ['wing-r', 'wing-l'], idle: flap(0.9, 22), move: flap(0.55, 28), attack: [...flap(0.6, 30), recoil3(v, 'head', 1.2, -0.14)] });
}

function gargoyleStoneArt(v: View): Clips {
  // it picked its own plinth
  v.box([0, 0, 0.14], [0.44, 0.44, 0.14], T.stone, { part: 'body' });
  v.box([0, 0, 0.32], [0.35, 0.35, 0.05], T.slate, { part: 'body', near: v.near([0, 0, 0.2]) + 0.02 });
  const body = v.mass([{ at: [0, 0, 0.72], r: [0.3, 0.34, 0.34] }, { at: [-0.02, 0, 0.5], r: [0.32, 0.36, 0.2] }], T.stone, { part: 'body', near: v.near([0, 0, 0.62]) + 0.1 });
  // wings folded round like a coat
  for (const y of [1, -1]) {
    const n: V3 = [-0.35, y, 0.1];
    v.blade([-0.02, 0.26 * y, 1.2], [0.06, 0.34 * y, 0.38], 0.3, n, T.slate, { part: 'body', at: 0.42, near: v.onto(body, n, 20) + (v.sees(n) > 0 ? 0.05 : -0.05), vein: T.stone[0] });
  }
  v.hoop([0.02, 0, 0.92], [0.2, 0, 1], 0.3, v.ink, 0.14, { part: 'body', near: body + 0.08 });
  v.hoop([0.02, 0, 0.92], [0.2, 0, 1], 0.3, 'team', 0.09, { part: 'body', near: body + 0.081 });
  gargoyleHead(v, [0.14, 0, 1.14], T.stone, false);
  // moss
  for (const [x, y, z] of [[0.3, 0.24, 0.29], [-0.24, 0.32, 0.29], [0.3, -0.28, 0.29]] as const) v.mass([{ at: [x, y, z], r: [0.12, 0.1, 0.05] }], ['#8fb06a', '#4d6a3c'], { part: 'body', near: v.near([x, y, z]) + 0.06 });
  return { idle: [], death: ['body', 'head'].map((part, i) => v.track(part, 0.8, [{ t: 0, move: [0, 0, 0], alpha: 1 }, { t: 0.4, move: [0, 0, -0.1 - i * 0.2], roll: i * 40, alpha: 1 }, { t: 1, move: [0, 0, -0.3 - i * 0.2], roll: i * 70, alpha: 0 }])) };
}

export const gargoyleBat = b.unit({
  name: 'Gargoyle Bat',
  desc: 'Fast on the wing. When it has had enough it lands, turns to stone and heals.',
  tier: 2, from: 'belfry', requires: ['moon-mausoleum'],
  air: true, supply: 2, hp: 120, armor: 0, speed: 3.9, sight: 10, size: 'medium', attributes: ['light', 'bio'],
  weapons: [{ name: 'Slate Claws', fx: FX.scrap, damage: 11, cooldown: 0.95, range: 1.5, targets: 'both' }],
  modes: {
    stone: { name: 'Stone Form', switchTime: 1, speed: 0, armor: 5, air: false, weapons: [], art: model(gargoyleStoneArt) },
  },
  abilities: {
    perch: {
      name: 'Turn to Stone', fx: FX.grave, desc: 'Lands as a statue: +5 armor, and heals 7 a second for 12 seconds.',
      target: 'self', cooldown: 14,
      effect: sequence(mode('stone'), status({ hot: 7 }, 12)),
    },
    wake: { name: 'Wake Up', desc: 'Back in the air.', target: 'self', effect: mode('base') },
  },
  art: model(gargoyleBatArt),
  sound: { attack: S.scratch, death: S.crumble, ready: S.squeak, ability: { perch: S.creak, wake: S.flap } },
});

// --- Hearse ------------------------------------------------------------------------

function hearseArt(v: View): Clips {
  for (const [x, part] of [[0.62, 'wheel-a'], [-0.62, 'wheel-b']] as const) for (const y of [0.5, -0.5]) {
    const at: V3 = [x, y, 0.34];
    const near = v.cyl(add(at, [0, -0.05, 0]), add(at, [0, 0.05, 0]), 0.34, T.iron, { part: 'body', cap: T.wood[1], near: v.near(at) + (y > 0 === v.c > 0 ? 0.1 : -0.1) });
    for (const g of [20, 110]) {
      const d: V3 = [Math.cos((g * Math.PI) / 180) * 0.28, 0, Math.sin((g * Math.PI) / 180) * 0.28];
      const face: V3 = [0, y > 0 ? 1 : -1, 0];
      if (v.sees(face) > 0.05) v.line(add(add(at, d), mul(face, 0.055)), add(add(at, mul(d, -1)), mul(face, 0.055)), T.bone[0], 0.045, { part, near: near + 1e-3 });
    }
  }
  // black lacquer, glass sides and team velvet inside
  v.box([-0.06, 0, 0.5], [0.94, 0.4, 0.08], T.night, { part: 'body' });
  const box = v.box([-0.2, 0, 0.88], [0.66, 0.37, 0.3], T.night, { part: 'body', near: v.near([-0.2, 0, 0.88]) + 0.06 });
  for (const y of [1, -1]) {
    const n: V3 = [0, y, 0];
    if (v.sees(n) < 0.05) continue;
    const P = (x: number, z: number): V3 => [-0.2 + x, 0.375 * y, 0.88 + z];
    v.face([P(-0.54, -0.2), P(0.54, -0.2), P(0.54, 0.14), P(0, 0.24), P(-0.54, 0.14)], C.flame, { part: 'glow', both: true, near: v.onto(box, n, 3) });
    for (const x of [-0.4, 0.4]) v.face([P(x - 0.16, 0.2), P(x + 0.16, 0.2), P(x + (x > 0 ? 0.15 : 0.02), -0.2), P(x + (x > 0 ? -0.02 : -0.15), -0.2)], T.team, { part: 'body', both: true, near: v.onto(box, n, 4) });
    // the passenger
    v.face([P(-0.2, -0.18), P(0.2, -0.18), P(0.26, -0.02), P(0.14, 0.06), P(-0.24, 0.04), P(-0.26, -0.08)], T.wood, { part: 'body', both: true, near: v.onto(box, n, 5) });
  }
  if (v.sees([-1, 0, 0]) > 0.05) v.face([[-0.865, 0.28, 0.66], [-0.865, -0.28, 0.66], [-0.865, -0.28, 1.08], [-0.865, 0.28, 1.08]], T.team, { part: 'body', both: true, near: v.onto(box, [-1, 0, 0], 3) });
  const roof = v.box([-0.2, 0, 1.22], [0.76, 0.46, 0.05], T.velvet, { part: 'body', near: box + 0.03 });
  for (const [x, y] of [[-0.9, 0.4], [0.5, -0.4]] as const) candle(v, [x, y, 1.26], 0.15, 0.045, roof + 0.05 + v.near([x, y, 0]) * 0.05, { part: 'candles', halo: 0.2 });
  // a kettle on the roof that throws the medicine
  const pot: V3 = [-0.24, 0, 1.36];
  const [m, top]: [V3, V3] = [add(pot, [0, 0, 0.06]), add(pot, [0.34, 0, 0.42])];
  v.mass([{ at: m, r: [0.25, 0.25, 0.22] }], T.iron, { part: 'gun', near: roof + 0.12 });
  v.cyl(m, top, 0.16, T.iron, { part: 'gun', near: roof + 0.14, cap: C.sick });
  v.hoop(add(m, [0.24, 0, 0.26]), [0.34, 0, 0.36], 0.175, 'team', 0.07, { part: 'gun', near: roof + 0.141 });
  v.glow(top, 0.32, C.sick, { part: 'brew', near: roof + 0.142 });
  flash3(v, add(top, [0.06, 0, 0.06]), 1.2);
  // the driver
  const seat: V3 = [0.66, 0, 0.64];
  const d = v.mass([{ at: add(seat, [0, 0, 0.18]), r: [0.2, 0.24, 0.24] }], T.night, { part: 'driver', near: v.near(seat) + 0.16 });
  v.hoop(add(seat, [0, 0, 0.3]), UP, 0.19, 'team', 0.1, { part: 'driver', near: d + 1e-3 });
  const h = nightHead(v, add(seat, [0.04, 0, 0.56]), { fur: T.mask, s: 0.86, part: 'driver', snout: { len: 0.14, r: 0.09, fill: T.possum }, ears: { shape: 'round', len: 0.09, w: 0.07, out: 0.9 }, gaze: { r: 0.06, at: [0.18, 0.13, 0.05] } });
  if (v.sees([1, 0, 0.5]) > 0) v.limb(h.at(0.22, 0, 0.0), h.at(0.05, 0, 0.23), 0.07, T.possum, { part: 'driver', near: h.near + 0.5e-4, outline: false });
  v.lathe(h.at(-0.04, 0, 0.18), [-0.03, 0, 0.34], [[0, 0.19], [1, 0.2]], T.night, { part: 'driver', near: h.near + 8e-4, sharp: true });
  v.disc(h.at(-0.03, 0, 0.18), UP, 0.3, T.night[0], { part: 'driver', near: h.near + 7e-4, stroke: v.ink, width: 0.026 });
  const roll = (p: number) => [spin('wheel-a', p), spin('wheel-b', p)].map((t) => (v.c < -0.1 ? { ...t, keys: [{ t: 0, rotate: 360 }, { t: 1, rotate: 0 }] } : t));
  const jolt = ['body', 'candles', 'gun', 'driver', 'glow'].map((part, i) => v.track(part, 0.5, [{ t: 0, move: [0, 0, 0] }, { t: 0.5, move: [0, 0, 0.03 + (i % 3) * 0.008] }, { t: 1, move: [0, 0, 0] }]));
  const off = { part: 'flash', period: 1, keys: [{ t: 0, alpha: 0 }, { t: 1, alpha: 0 }] };
  return {
    idle: [off, pulse('candles', 0.9, 0.8), pulse('glow', 1.8, 0.7), pulse('brew', 1.4, 0.4), sway('driver', 3, 2)],
    move: [off, ...roll(0.9), ...jolt],
    attack: [recoil3(v, 'gun', 3.2, 0.2), flash('flash', 3.2), pulse('brew', 0.6, 0.4), pulse('glow', 1.8, 0.7), v.track('body', 3.2, [{ t: 0, pitch: 0 }, { t: 0.04, pitch: 3 }, { t: 0.12, pitch: -1 }, { t: 0.2, pitch: 0 }, { t: 1, pitch: 0 }])],
    death: [off, ...['body', 'wheel-a', 'wheel-b', 'candles', 'gun', 'driver', 'glow'].map((part, i) => v.track(part, 0.9, [{ t: 0, move: [0, 0, 0], roll: 0, alpha: 1 }, { t: 0.5, move: [0, 0, -0.08], roll: i % 2 ? 16 : -12, alpha: 1 }, { t: 1, move: [0, 0, -0.24], roll: i % 2 ? 30 : -24, alpha: 0 }]))],
  };
}

export const hearse = b.unit({
  name: 'Hearse',
  desc: 'Delivers to both ends of the battlefield. The kettle on the roof is not soup.',
  tier: 2, from: 'belfry', requires: ['moon-mausoleum'],
  supply: 2, hp: 125, armor: 0, speed: 2.3, sight: 9, size: 'large', attributes: ['mech'],
  weapons: [{ name: 'Kettle', fx: FX.plague, damage: 27, cooldown: 3.2, range: 10, minRange: 3, targets: 'ground', splash: { radius: 1.5, falloff: 'linear' }, bonus: { structure: 20 }, projectile: { speed: 9, look: 'spit' } }],
  abilities: {
    miasma: {
      name: 'Miasma', fx: FX.plague, desc: 'A cloud that lingers for 8 seconds. Enemies inside lose 8 health a second.',
      target: 'point', range: 9, cooldown: 24, autocast: true, only: { ground: true }, research: 'miasma',
      effect: zone(2, 8, 'enemies', damage(4)),
    },
  },
  art: model(hearseArt),
  sound: { attack: S.glass, death: S.crumble, ready: S.bell, ability: { miasma: S.whisper } },
});

// --- Playing Possum ----------------------------------------------------------------

function possumArt(v: View, again: boolean): Clips {
  const f = folk(v, { skin: T.possum, torso: again ? T.possum : T.velvet, legs: again ? T.bone : T.night, feet: T.pink, hands: T.pink, s: 0.96, hip: 0.46, hunch: again ? 0.6 : 0.36, bulk: 1.06, belly: 1.06, grip: again ? [[0.5, 0.36, 0.06], [0.5, -0.36, 0.14]] : [[0.34, 0.54, 0.12], [0.4, -0.38, -0.14]] });
  if (again) {
    // bandages, coming loose, and cold light between them
    v.glow(f.chest, 0.72, C.ghost, { part: 'light', near: f.body - 1e-3 });
    for (const [z, tilt] of [[-0.3, 0.3], [-0.12, -0.25], [0.06, 0.2]] as const) v.hoop(add(f.chest, [0, 0, z]), [tilt, 0, 1], 0.36, z === -0.12 ? 'team' : C.lace, 0.1, { part: 'body', near: f.body + 1e-3 + z * 1e-3 });
    v.tube([add(f.chest, [-0.3, 0.12, -0.1]), add(f.chest, [-0.6, 0.18, -0.2]), add(f.chest, [-0.84, 0.1, -0.05])], [0.05, 0.05, 0.03], C.lace, { part: 'tail', width: 0.02 });
  } else {
    // evening wear: tails, a team sash and one good button
    for (const y of [1, -1]) v.blade(add(f.hips, [-0.2, 0.12 * y, 0.14]), add(f.hips, [-0.56, 0.22 * y, -0.4]), 0.15, [-1, 0, 0.4], T.velvet, { part: 'body', at: 0.6 });
    v.hoop(add(f.hips, [0.02, 0, 0.1]), UP, 0.35, v.ink, 0.19, { part: 'body', near: f.body + 8e-4 });
    v.hoop(add(f.hips, [0.02, 0, 0.1]), UP, 0.35, 'team', 0.14, { part: 'body', near: f.body + 9e-4 });
    if (v.sees([1, 0, 0]) > 0) { v.blade(add(f.chest, [0.3, 0, 0.18]), add(f.chest, [0.36, 0, -0.2]), 0.12, [1, 0, 0], C.lace, { part: 'body', near: f.body + 1e-3, at: 0.3 }); }
  }
  v.tube([add(f.hips, [-0.24, 0, -0.04]), add(f.hips, [-0.56, 0.05, -0.16]), add(f.hips, [-0.86, -0.02, 0.08]), add(f.hips, [-0.78, -0.05, 0.36])], [0.07, 0.055, 0.045, 0.015], T.pink, { part: 'tail' });
  const h = nightHead(v, add(f.head, [0.06, 0, -0.02]), { fur: T.possum, s: 1.08, r: [0.25, 0.23, 0.22], snout: { len: 0.26, r: 0.085, drop: 0.07, nose: '#f28fa4' }, ears: { shape: 'round', len: 0.2, w: 0.13, out: 0.75, fill: T.mask, inner: '#c98aa0' }, gaze: again ? { r: 0.085, at: [0.18, 0.12, 0.07], white: C.ghost, brow: 0.9 } : { r: 0.07, at: [0.18, 0.12, 0.07], brow: -0.4 } });
  for (const y of [1, -1]) if (v.sees([0.8, 0.5 * y, 0.2]) > -0.05) v.mass([{ at: h.at(0.13, 0.13 * y, 0.075), r: [0.1, 0.11, 0.09] }], ['#8d83a0', '#4b425e'], { part: 'head', near: h.near + 0.3e-4, outline: false });
  if (!again) {
    // a cane, for dramatic effect
    const [r] = f.hands;
    v.limb(add(r, [-0.04, 0.02, 0.24]), add(r, [0.12, 0.04, -0.72]), 0.03, T.wood, { part: 'arm-r', near: f.near[0] - 3e-3 });
    v.mass([{ at: add(r, [-0.05, 0.02, 0.27]), r: 0.075 }], T.bone, { part: 'arm-r', near: f.near[0] + 3e-3 });
  }
  const light = again ? [pulse('light', 1, 0.4)] : [];
  return groove(v, [{ part: 'head', at: add(f.chest, [0, 0, 0.14]), loose: again ? 2.6 : 1.5 }, { part: 'arm-r', at: f.shoulders[0], loose: 2.8 }, { part: 'arm-l', at: f.shoulders[1], loose: 2.2 }, ...(again ? [] : [{ part: 'tail', at: f.hips, loose: 3 }])], { step: again ? 0.36 : 0.5, hop: 0.04, sway: again ? 4 : 2.8, eyes: 'head', hit: 1, topples: !again, idle: light, move: light, attack: light });
}

export const playingPossum = b.unit({
  name: 'Playing Possum',
  desc: 'Dies beautifully, waits for applause, then gets up angry.',
  tier: 2, from: 'open-graves', requires: ['moon-mausoleum'],
  supply: 2, hp: 175, armor: 1, speed: 2.9, sight: 9, size: 'medium', attributes: ['bio'],
  weapons: [{ name: 'Cane', fx: FX.wine, damage: 17, cooldown: 1.2, range: 0.9, targets: 'ground' }],
  onDeath: b.summon('possum-again', 1, 25),
  art: model((v) => possumArt(v, false)),
  sound: { attack: S.scratch, death: S.sigh, ready: S.organ },
});

export const possumAgain = b.unit({
  name: 'Possum, Again',
  desc: 'The second act: faster, crosser and slightly see-through.',
  tier: 2, supply: 1, hp: 85, armor: 0, speed: 3.6, sight: 8, size: 'medium', attributes: ['light'],
  weapons: [{ name: 'Claws', fx: FX.wine, damage: 11, cooldown: 0.9, range: 0.9, targets: 'ground' }],
  art: model((v) => possumArt(v, true)),
  sound: { attack: S.scratch, death: S.sigh, ready: S.cackle },
});
`;export{e as default};
