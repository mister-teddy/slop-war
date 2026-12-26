const e=`// Midsummer: wishes and fire in the air, a pea that swallowed a lantern, sleep, and a very good flytrap.
import { area, status, wall, type Clips, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import { TAU, add, gaze, groove, mul, shine, sub, unit, wings3, type Profile, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from '../art.ts';
import { face, feet, flower, leaves, model, podHead, ribs, stalk } from '../model.ts';

// --- Wishflower --------------------------------------------------------------------

/** One seed's parachute: a stalk and a round puff. */
function tuft(v: View, from: V3, to: V3, r: number, part: string, near: number): void {
  v.line(from, to, C.white, 0.03, { part, near });
  v.mass([{ at: to, r }], ['#ffffff', '#dbe7f2'], { part, near: near + 1e-4, outline: false });
}

function reedpawArt(v: View): Clips {
  const c: V3 = [0, 0, 1.26];
  const host = v.near(c);
  // it hangs from its own seeds
  v.tube([[0, 0, 0.84], [-0.06, 0, 0.44], [0.05, 0, 0.14], [-0.08, 0, -0.1]], [0.09, 0.075, 0.06, 0.03], T.stem, { part: 'body', near: host - 0.3 });
  leaves(v, [0, 0, 0.24], 0.5, 0.17, 3, T.leaf, { part: 'body', lift: 0.3, turn: 0.4, near: host - 0.28, vein: C.lime });
  v.glow(c, 1.1, '#ffffff', { part: 'head', near: host - 0.2 });
  for (let i = 0; i < 34; i++) {
    const [z, g] = [1 - (2 * i + 1) / 34, i * 2.4];
    const q = Math.sqrt(1 - z * z);
    const n: V3 = [Math.cos(g) * q, Math.sin(g) * q, z];
    if (v.sees(n) < 0.62) tuft(v, add(c, mul(n, 0.5)), add(c, mul(n, 0.84)), 0.1, 'head', host - 0.06 + v.sees(n) * 0.02);
  }
  const puff = v.mass([{ at: c, r: 0.58 }], ['#ffffff', '#c4d6e8'], { part: 'head', near: host });
  shine(v, puff + 1e-3, c, 0.52, 'head');
  const look = gaze(v, [1, 0, 0.2]);
  face(v, puff + 2e-3, add(c, mul(look, 0.56)), 0.14, 0.2, { n: look, skin: '#eef3f8', cheeks: true, mouth: 0.7 });
  leaves(v, [0, 0, 0.74], 0.5, 0.17, 7, T.team, { part: 'body', lift: -0.34, turn: 0.5, near: host - 0.1 });
  return groove(v, [{ part: 'head', at: [0, 0, 0.8], loose: -1.2 }], { air: 1.24, beat: 2.8, sway: 6, step: 1.2, eyes: 'head' });
}

export const reedpaw = b.unit({
  name: 'Wishflower',
  desc: 'Drifts wherever the wind likes. Sends out up to 3 Wishes and grows new ones.',
  tier: 2, from: 'potting-grove', requires: ['elder-sunbloom'],
  supply: 2, hp: 140, armor: 0, speed: 3.9, sight: 11, size: 'medium', air: true, attributes: ['light', 'bio'],
  hangar: { unit: 'puffseed', max: 3, build: 12, range: 6 },
  art: model(reedpawArt),
  sound: { death: S.bell, ready: S.bell },
});

// --- Wish --------------------------------------------------------------------------

function puffseedArt(v: View): Clips {
  const z = 0.56;
  // a seed, point first, under its own parachute
  const [base, axis, seed]: [V3, V3, Profile] = [[-0.5, 0, z], [1.3, 0, -0.06], [[0, 0.06], [0.2, 0.27], [0.48, 0.38], [0.72, 0.24], [0.88, 0.09], [1, 0.005]]];
  const host = v.lathe(base, axis, seed, ['#dba868', '#8c5a30'], { part: 'body' });
  v.lathe(base, mul(axis, 0.36), [[0, 0.06], [0.3, 0.18], [0.6, 0.29], [1, 0.35]], T.team, { part: 'body', near: host + 5e-4 });
  shine(v, host + 1e-3, [0, 0, z + 0.04], 0.36);
  face(v, host + 2e-3, [0.24, 0, z + 0.18], 0.13, 0.16, { part: 'body', n: gaze(v, [1, 0, 0.6]), skin: '#c99a5e', brow: 0.7 });
  const top: V3 = [-0.42, 0, 1.36];
  v.tube([[-0.24, 0, z + 0.2], [-0.32, 0, 0.98], top], [0.045, 0.03, 0.03], T.cream, { part: 'head', near: host - 0.02, width: 0.02 });
  for (let i = 0; i < 13; i++) {
    const g = (i / 13) * TAU;
    tuft(v, top, add(top, [Math.cos(g) * 0.54, Math.sin(g) * 0.54, 0.2]), 0.1, 'head', host + 0.1 + v.near([Math.cos(g), Math.sin(g), 0]) * 0.02);
  }
  return groove(v, [{ part: 'head', at: [-0.24, 0, z + 0.2], loose: -2.2 }], { air: z, beat: 1.1, step: 0.7, hit: 0.5, sway: 5 });
}

export const puffseed = b.unit({
  name: 'Wish',
  desc: 'Be careful what you make. Darts through a target, point first, and floats home.',
  tier: 2,
  supply: 0, hp: 35, armor: 1, speed: 6, sight: 6, size: 'small', air: true, attributes: ['light', 'bio'],
  weapons: [{ name: 'Thorn', fx: FX.husk, damage: 5, cooldown: 0.8, range: 0.3, targets: 'both', fireWhileMoving: true }],
  art: model(puffseedArt),
  sound: { attack: S.buzz, death: S.plop, ready: S.buzz },
});

// --- Fire Lantern ------------------------------------------------------------------

function glowgourdArt(v: View): Clips {
  const c: V3 = [0, 0, 0.8];
  const host = v.near(c);
  v.glow(c, 1.2, C.sun, { part: 'light', near: host - 0.5 });
  // a paper husk with somebody at the window
  const [base, axis, husk]: [V3, V3, Profile] = [[0, 0, 1.42], [0, 0, -1.26], [[0, 0.16], [0.14, 0.5], [0.4, 0.68], [0.68, 0.46], [0.88, 0.16], [1, 0.02]]];
  v.lathe(base, axis, husk, ['#ffc05a', '#e8641e'], { part: 'body', near: host });
  ribs(v, host, 1.42, -1.26, [[0.03, 0.26], [0.16, 0.52], [0.4, 0.68], [0.68, 0.46], [0.94, 0.08]], 8, '#c24a14', 0.03, 0.4);
  const look = gaze(v, [1, 0, 0.05]);
  if (v.sees(look) > 0.04) {
    v.disc([look[0] * 0.62, look[1] * 0.62, 0.86], look, 0.43, C.sun, { part: 'body', near: host + 3e-3, stroke: v.ink, width: 0.045 });
    v.disc([look[0] * 0.64, look[1] * 0.64, 0.92], look, 0.28, '#fff6b8', { part: 'body', near: host + 4e-3 });
  }
  face(v, host + 5e-3, [0.68, 0, 0.92], 0.13, 0.17, { part: 'body', skin: '#ffe66e', cheeks: true, mouth: 0.7 });
  v.tube([[0, 0, 1.38], [-0.02, 0, 1.6], [-0.2, 0, 1.76]], [0.09, 0.06, 0.05], T.stem, { part: 'stem', near: host + 0.01 });
  const flaps = [[0, 0.12, 1.4], [-0.1, 1, 1.62]] as const;
  for (const y of [1, -1]) v.blade([0, 0.12 * y, 1.4], [-0.1, y, 1.62], 0.27, [0, -0.4 * y, 1], T.team, { part: y > 0 ? 'wing-r' : 'wing-l', at: 0.55, vein: '#ffffff90', near: host + 0.02 });
  const flap = (t: number): Track[] => wings3(v, flaps[0], flaps[1], t, 18, -26);
  return groove(v, [{ part: 'stem', at: [0, 0, 1.4], loose: -2 }], { air: 0.8, beat: 2.6, sway: 5, step: 1.1, idle: flap(1.3), move: flap(0.5) });
}

export const glowgourd = b.unit({
  name: 'Fire Lantern',
  desc: 'Nothing can hit it, and nothing hides from it: sees far and shows hidden enemies. Merges with a Pipsqueak into a Firepip.',
  tier: 2, from: 'potting-grove', requires: ['elder-sunbloom'], gas: 'low',
  supply: 1, hp: 1, armor: 0, speed: 3.4, sight: 14, size: 'small', air: true, attributes: ['light'], detector: true, invulnerable: true,
  art: model(glowgourdArt),
  sound: { ready: S.bell },
});

// --- Firepip -----------------------------------------------------------------------

function cinderpodArt(v: View): Clips {
  stalk(v, [0, 0, 0.72], 0.13, 0.78, T.moss);
  const host = podHead(v, [0, 0, 1.12], 1.1, T.ember, ['#fffbd0', '#ffb21f'], { skin: '#ff9a4c', brow: 0.9 });
  shine(v, host + 4e-3, [0.1, 0, 1.26], 0.52, 'head');
  // the lantern's fire on the back of its head
  v.glow([-0.2, 0, 1.96], 0.76, C.honey, { part: 'flame', near: host - 0.04 });
  for (const [k, fill] of [[1, T.fire], [0.56, T.honey]] as const) v.lathe([-0.42, 0, 1.62], [-0.2 * k, 0, 0.98 * k], [[0, 0.2 * k], [0.28, 0.32 * k], [0.68, 0.14 * k], [1, 0.005]], fill, { part: 'flame', near: host - 0.01 + (k < 1 ? 1e-3 : 0), stroke: k < 1 ? false : C.ink });
  return groove(v, [{ part: 'head', at: [0, 0, 0.72] }, { part: 'muzzle', at: [0, 0, 0.72], loose: 3 }, { part: 'flame', at: [0, 0, 0.72], loose: 3.6 }], { step: 0.5, hit: 0.9, eyes: 'head' });
}

export const cinderpod = b.unit({
  name: 'Firepip',
  desc: 'What a Pipsqueak becomes when it swallows a Fire Lantern. Spits one slow, burning pip at a time.',
  tier: 2, mergeFrom: ['tumblepea', 'glowgourd'],
  supply: 2, hp: 165, armor: 1, speed: 2.8, sight: 10, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Hot Pip', fx: FX.hot, damage: 55, cooldown: 3.5, range: 6.5, targets: 'both', onHit: { status: { dot: 8 }, duration: 3 }, projectile: { speed: 12, look: 'firepea' } }],
  art: model(cinderpodArt),
  sound: { attack: S.flare, death: S.plop, ready: S.flare },
});

// --- Poppy -------------------------------------------------------------------------

function dreamcapArt(v: View): Clips {
  stalk(v, [-0.1, 0, 0.8], 0.085, 0.78, T.team);
  const n = gaze(v, [1, 0, 0.16]);
  const at: V3 = [0.08, 0, 1.16];
  const host = flower(v, at, n, 0.37, 4, ['#ff7a5c', '#cf2430'], ['#e2463c', '#9c1526'], ['#f4f9c4', '#a8cc62'], 0.86, 0.46);
  const m = unit(n);
  const [side, up]: [V3, V3] = [unit([-m[1], m[0], 0]), unit(sub([0, 0, 1], mul(m, m[2])))];
  if (v.sees(m) > 0) {
    // stamens around the seed head
    v.disc(at, m, 0.5, '#4a1428', { part: 'head', near: host - 5e-3 });
    for (let i = 0; i < 14; i++) { const g = (i / 14) * TAU; v.disc(add(at, add(mul(side, Math.cos(g) * 0.47), mul(up, Math.sin(g) * 0.47))), m, 0.045, C.sun, { part: 'head', near: host - 4e-3 }); }
  }
  face(v, host, add(at, gaze(v, [0.16, 0, 0.12])), 0.15, 0.17, { n, lid: 1, mouth: 0.4, cheeks: true });
  return groove(v, [{ part: 'head', at: [-0.1, 0, 0.8], loose: 2 }], { beat: 3.2, sway: 5, step: 0.56, hop: 0.04, hit: 1 });
}

export const dreamcap = b.unit({
  name: 'Poppy',
  desc: 'Half asleep, and it is catching. Raises hedges and lulls whole armies.',
  tier: 2, from: 'potting-grove', requires: ['elder-sunbloom'],
  supply: 2, hp: 125, armor: 0, speed: 2.6, sight: 11, size: 'medium', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Drowsy Tap', fx: FX.lavender, damage: 6, cooldown: 1.5, range: 2, targets: 'ground' }],
  abilities: {
    gourdWall: {
      name: 'Raise the Hedge', fx: FX.leaf, desc: 'A solid hedge rises for 8 seconds and splits armies apart.',
      target: 'point', range: 8, energy: 60,
      effect: wall(1.5, 8),
    },
    dazeMist: {
      name: 'Lullaby', fx: FX.lavender, desc: 'Enemies in the area are slowed and can only fight at melee range for 5 seconds.',
      research: 'daze-spores', target: 'point', range: 8, energy: 80,
      effect: area(2.4, 'enemies', status({ blind: true, speed: -0.4 }, 5)),
    },
  },
  art: model(dreamcapArt),
  sound: { attack: S.lull, death: S.yawn, ready: S.yawn, ability: { gourdWall: S.rustle, dazeMist: S.lull } },
});

// --- Flyhound ----------------------------------------------------------------------

function snapmawArt(v: View): Clips {
  feet(v, 0.4, 0.3, 0.14, T.stem, 0.36);
  const host = v.lathe([-0.78, 0, 0.5], [1.0, 0, 0.12], [[0, 0.08], [0.25, 0.3], [0.65, 0.36], [1, 0.24]], T.moss, { part: 'body' });
  shine(v, host + 1e-3, [-0.2, 0, 0.6], 0.36);
  // the bud it wags
  v.tube([[-0.7, 0, 0.54], [-0.98, 0, 0.74], [-0.98, 0, 1.06]], [0.07, 0.06, 0.055], T.stem, { part: 'tail' });
  v.lathe([-0.98, 0, 1.02], [0.03, 0, 0.46], [[0, 0.08], [0.35, 0.24], [0.75, 0.2], [1, 0.04]], T.team, { part: 'tail', near: v.near([-0.98, 0, 1.2]) });
  const side = v.s >= -0.1 ? 1 : -1;
  const at = host + (v.s >= -0.1 ? 0.3 : -0.3);
  leaves(v, [0.12, 0, 0.72], 0.62, 0.24, 7, T.team, { part: 'body', lift: 0.1, near: at - 0.1 * side });
  // two lobes on a hinge, open wide, with lashes that lock
  v.mass([{ at: [0.62, 0, 0.72], r: [0.64, 0.68, 0.3] }], T.leaf, { part: 'jaw', near: at });
  v.mass([{ at: [0.64, 0, 0.84], r: [0.56, 0.6, 0.2] }], ['#ff9fae', '#d23a5e'], { part: 'jaw', near: at + 1e-3 * side, outline: false });
  const rim = (part: string, z: number, dz: number, n: number, r: number, near: number): void => {
    for (let i = 0; i < n; i++) {
      const g = ((i / (n - 1)) * 2 - 1) * 1.7;
      const [c, s] = [Math.cos(g), Math.sin(g)];
      v.lathe([0.62 + c * r, s * r * 1.06, z], [c * 0.13, s * 0.13, dz], [[0, 0.075], [0.5, 0.055], [1, 0.005]], T.cream, { part, near: near + v.near([c, s, 0]) * 1e-4, width: 0.02 });
    }
  };
  rim('jaw', 0.84, 0.3, 7, 0.58, at + 2e-3);
  const skull = at + 0.05;
  v.mass([{ at: [0.62, 0, 1.34], r: [0.64, 0.68, 0.36] }], T.leaf, { part: 'head', near: skull });
  rim('head', 1.2, -0.28, 7, 0.62, skull - 1e-3);
  shine(v, skull + 1e-3, [0.6, 0, 1.4], 0.58, 'head');
  face(v, skull + 2e-3, [0.86, 0, 1.6], 0.17, 0.26, { n: gaze(v, [1, 0, 0.4]), skin: '#9ad84e' });
  const neck: V3 = [0.05, 0, 0.9];
  const bite = (part: string, k: number): Track => v.dance(part, neck, 0.8, [{ t: 0 }, { t: 0.2, turn: -20 * k * v.c, move: [0, 0, 0.08 * k] }, { t: 0.34, turn: 13 * k * v.c, move: [0.24, 0, -0.1 * k] }, { t: 0.6, turn: 2 * k * v.c, move: [0.03, 0, 0] }, { t: 0.84 }]);
  const clips = groove(v, [{ part: 'head', at: neck, loose: 1.8 }, { part: 'jaw', at: neck, loose: 0.6 }, { part: 'tail', at: [-0.7, 0, 0.54], loose: 0 }], { eyes: 'head', step: 0.4, hop: 0.08, hit: 0.8 });
  const wag = (t: number, a: number): Track => v.dance('tail', [-0.7, 0, 0.54], t, [{ t: 0, turn: -a }, { t: 0.5, turn: a }]);
  const swap = (list: readonly Track[], ...own: Track[]): Track[] => [...list.filter(({ part }) => !own.some((t) => t.part === part)), ...own];
  return { ...clips, idle: swap(clips.idle!, wag(0.5, 14)), move: swap(clips.move!, wag(0.26, 18)), attack: swap(clips.attack!, bite('head', 1), bite('jaw', -1)) };
}

export const snapmaw = b.unit({
  name: 'Flyhound',
  desc: 'A flytrap that learned to fetch. Bites through armor and wags about it.',
  tier: 2, from: 'potting-grove', requires: ['elder-sunbloom'],
  supply: 2, hp: 245, armor: 1, speed: 2.7, sight: 8, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Big Bite', fx: FX.juice, damage: 26, cooldown: 1.3, range: 0.6, targets: 'ground', bonus: { armored: 10 } }],
  art: model(snapmawArt),
  sound: { attack: S.bark, death: S.yawn, ready: S.bark },
});
`;export{e as default};
