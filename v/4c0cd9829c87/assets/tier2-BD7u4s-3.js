const e=`// Midsummer: wishes and fire in the air, a pea that swallowed a lantern, sleep, and a very good flytrap.
import { area, status, wall, type Clips, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import { add, groove, mul, TAU, wings3, type Profile, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from '../art.ts';
import { face, feet, gaze, leaves, model, podHead, shine, stalk } from '../model.ts';

// --- Wishflower --------------------------------------------------------------------

/** One seed's parachute: a stalk and a star of white hairs with team-coloured tips. */
function tuft(v: View, from: V3, to: V3, r: number, part: string, near: number): void {
  v.line(from, to, C.white, 0.03, { part, near });
  const [x, y] = v.at(to);
  for (const g of [0.3, 1.35, 2.4]) {
    const [dx, dy] = [Math.cos(g) * r, Math.sin(g) * r];
    v.paint(near + 1e-4, [{ part, shape: 'line', from: [x - dx, y - dy], to: [x + dx, y + dy], stroke: C.white, width: 0.04 }]);
  }
  v.paint(near + 2e-4, [{ part, shape: 'circle', x, y, r: r * 0.36, fill: 'team-light' }]);
}

function reedpawArt(v: View): Clips {
  const c: V3 = [0, 0, 1.24];
  const host = v.near(c);
  // it hangs from its own seeds
  v.tube([[0, 0, 1.0], [-0.06, 0, 0.62], [0.05, 0, 0.3], [-0.08, 0, 0.04]], [0.075, 0.065, 0.055, 0.03], T.stem, { part: 'body', near: host - 0.3 });
  leaves(v, [0, 0, 0.44], 0.44, 0.15, 3, T.leaf, { part: 'body', lift: 0.3, turn: 0.4, near: host - 0.28, vein: C.lime });
  leaves(v, [0, 0, 0.86], 0.62, 0.2, 7, T.petal, { part: 'body', lift: -0.4, turn: 0.5, near: host - 0.2 });
  v.mass([{ at: c, r: 0.62 }], ['#ffffffe0', '#cfe4f4c0'], { part: 'head', near: host - 0.1, outline: false });
  const look = gaze(v, [1, 0, 0.3]);
  for (let i = 0; i < 18; i++) {
    const [z, g] = [1 - (2 * i + 1) / 18, i * 2.4];
    const q = Math.sqrt(1 - z * z);
    const n: V3 = [Math.cos(g) * q, Math.sin(g) * q, z];
    if (v.sees(n) < -0.45 || n[0] * look[0] + n[1] * look[1] + n[2] * look[2] > 0.72) continue;
    tuft(v, c, add(c, mul(n, 0.66)), 0.16, 'head', host + v.sees(n) * 0.02);
  }
  const heart = v.mass([{ at: add(c, mul(look, 0.3)), r: 0.36 }], T.wood, { part: 'head', near: host + (v.sees(look) > 0 ? 0.05 : -0.12) });
  face(v, heart, add(c, mul(look, 0.64)), 0.12, 0.155, { n: look, bead: true, skin: '#c18e5c', mouth: 0.7, smile: 0.8, cheeks: true });
  return groove(v, [{ part: 'head', at: [0, 0, 0.9], loose: -1.2 }], { air: 1.24, beat: 2.8, sway: 6, step: 1.2, eyes: 'head' });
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
  const [base, axis, seed]: [V3, V3, Profile] = [[-0.5, 0, z], [1.24, 0, -0.06], [[0, 0.06], [0.2, 0.27], [0.48, 0.38], [0.72, 0.24], [0.86, 0.09], [1, 0.005]]];
  const host = v.lathe(base, axis, seed, T.team, { part: 'body' });
  v.lathe([0.44, 0, z - 0.05], [0.3, 0, -0.01], [[0, 0.17], [0.45, 0.07], [1, 0.004]], T.cream, { part: 'body', near: v.onto(host, [1, 0, 0.1], 5), width: 0.024 });
  shine(v, host + 1e-3, [0, 0, z + 0.04], 0.36);
  face(v, host + 2e-3, [0.24, 0, z + 0.18], 0.13, 0.15, { part: 'body', n: gaze(v, [1, 0, 0.6]), skin: '#a9c4ee', iris: '#7a4a24', brow: 1 });
  const top: V3 = [-0.42, 0, 1.36];
  v.tube([[-0.24, 0, z + 0.2], [-0.32, 0, 0.98], top], [0.045, 0.03, 0.03], T.cream, { part: 'head', near: host - 0.02, width: 0.02 });
  for (let i = 0; i < 9; i++) {
    const g = (i / 9) * TAU;
    tuft(v, top, add(top, [Math.cos(g) * 0.5, Math.sin(g) * 0.5, 0.18]), 0.13, 'head', host + 0.1 + v.near([Math.cos(g), Math.sin(g), 0]) * 0.02);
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
  const c: V3 = [0, 0, 0.78];
  const host = v.near(c);
  v.glow(c, 1.15, C.sun, { part: 'light', near: host - 0.5 });
  // a paper husk with a fire in the top and somebody at the window
  const [base, axis, husk]: [V3, V3, Profile] = [[0, 0, 0.22], [0, 0, 1.08], [[0, 0.12], [0.18, 0.44], [0.46, 0.62], [0.76, 0.5], [1, 0.3]]];
  v.lathe(base, axis, husk, T.team, { part: 'body', near: host });
  v.gores(base, axis, husk, 8, [T.petal, null], { part: 'body', near: host + 1e-3, from: 0.03, to: 0.97 });
  v.hoop([0, 0, 1.28], [0, 0, 1], 0.3, C.sun, 0.06, { part: 'body', near: host + 2e-3 });
  const look = gaze(v, [1, 0, 0.1]);
  if (v.sees(look) > 0.04) {
    v.disc(mul([look[0], look[1], 0.78 / 0.56], 0.56), look, 0.41, C.sun, { part: 'body', near: host + 3e-3, stroke: v.ink, width: 0.045 });
    v.disc(mul([look[0], look[1], 0.86 / 0.58], 0.58), look, 0.27, '#fff6b8', { part: 'body', near: host + 4e-3 });
  }
  face(v, host + 5e-3, [0.62, 0, 0.84], 0.115, 0.155, { part: 'body', bead: true, skin: '#ffe66e', mouth: 0.8, smile: 0.9, cheeks: true });
  // seeds for a tassel
  v.line([0, 0, 0.24], [0, 0, 0.0], T.wood[1], 0.035, { part: 'tassel', near: host - 0.02 });
  for (const [z, r] of [[0.08, 0.075], [-0.07, 0.06]] as const) v.mass([{ at: [0, 0, z], r }], T.honey, { part: 'tassel', near: host - 0.01 });
  for (const [w, l, fill] of [[0.29, 0.86, T.ember], [0.16, 0.5, T.honey]] as const) v.lathe([0, 0, 1.26], [-0.05, 0, l], [[0, w * 0.75], [0.3, w], [0.7, w * 0.42], [1, 0.005]], fill, { part: 'flame', near: host + (w > 0.2 ? -3e-3 : -2e-3), stroke: w > 0.2 ? C.ink : false });
  const flaps = [[0, 0.5, 1.02], [-0.16, 1.06, 1.3]] as const;
  for (const y of [1, -1]) v.blade([0, 0.5 * y, 1.02], [-0.16, 1.06 * y, 1.3], 0.2, [0, -0.4 * y, 1], T.leaf, { part: y > 0 ? 'wing-r' : 'wing-l', at: 0.6, vein: C.lime });
  const flap = (t: number): Track[] => wings3(v, flaps[0], flaps[1], t, 18, -26);
  return groove(v, [{ part: 'flame', at: [0, 0, 1.28], loose: 3.4 }, { part: 'tassel', at: [0, 0, 0.24], loose: -2 }], { air: 0.78, beat: 2.6, sway: 5, step: 1.1, idle: flap(1.3), move: flap(0.5) });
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
  const at: V3 = [0, 0, 1.12];
  const host = podHead(v, at, 1.06, T.ember, ['#fffbd0', '#ffb21f'], { skin: '#ff9a4c', iris: '#a3260f', brow: 1.2 });
  shine(v, host + 4e-3, [0.1, 0, 1.26], 0.52, 'head');
  // the lantern's husk for a collar, and its fire along the ridge
  leaves(v, [0, 0, 0.98], 0.78, 0.3, 7, T.petal, { part: 'head', lift: -0.42, turn: 0.5, near: host - 0.05 });
  v.glow([-0.2, 0, 1.96], 0.72, C.honey, { part: 'flame', near: host - 0.04 });
  for (const [x, z, w, l] of [[-0.6, 1.6, 0.16, 0.56], [-0.28, 1.72, 0.23, 0.82], [0.08, 1.7, 0.2, 0.62]] as const) for (const [k, fill] of [[1, T.fire], [0.56, T.honey]] as const) v.lathe([x, 0, z], [-0.16 * k, 0, l * k], [[0, w * 0.6 * k], [0.3, w * k], [0.7, w * 0.42 * k], [1, 0.005]], fill, { part: 'flame', near: host + 1.5e-3 + v.near([x, 0, 0]) * 1e-4 + (k < 1 ? 2e-4 : 0), stroke: k < 1 ? false : C.ink });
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

// --- Dozecap -----------------------------------------------------------------------

function dreamcapArt(v: View): Clips {
  feet(v, 0.26, 0.2, 0.13, T.cream);
  const host = v.lathe([0, 0, 0.12], [0, 0, 1.04], [[0, 0.3], [0.28, 0.48], [0.65, 0.42], [1, 0.34]], T.cream, { part: 'body' });
  face(v, host, [0.45, 0, 0.62], 0.13, 0.2, { part: 'body', lid: 1, mouth: 0.4, smile: 0.7, cheeks: true });
  // a cap pulled down like a nightcap, with a light on the end
  const [base, axis, cap]: [V3, V3, Profile] = [[0, 0, 0.98], [-0.06, 0, 0.86], [[0, 0.62], [0.1, 0.72], [0.4, 0.62], [0.75, 0.34], [1, 0.14]]];
  const top = v.lathe(base, axis, cap, T.team, { part: 'head', near: host + 0.1 });
  for (const [g, z, r] of [[0.5, 0.18, 0.15], [-0.55, 0.42, 0.12], [2.2, 0.24, 0.16], [3.6, 0.36, 0.14], [-1.55, 0.14, 0.13], [1.25, 0.56, 0.1], [4.9, 0.62, 0.09]] as const) {
    const n: V3 = [Math.cos(g), Math.sin(g), 0.35 + z * 0.6];
    const q = z < 0.4 ? 0.7 - z * 0.2 : 0.82 - z * 0.55;
    v.disc([n[0] * q, n[1] * q, 0.98 + z * 0.86], n, r, C.lilac, { part: 'head', near: top + 1e-3, stroke: '#ffffff80', width: 0.02 });
  }
  shine(v, top + 2e-3, [0, 0, 1.3], 0.6, 'head');
  const tail: V3[] = [[-0.06, 0, 1.68], [-0.22, 0, 2.02], [-0.6, 0, 2.0], [-0.84, 0, 1.6]];
  const end = v.near([-0.5, 0, 1.8]) > host + 0.6 ? 0.02 : -0.02;
  v.tube(tail, [0.2, 0.17, 0.1, 0.05], T.team, { part: 'head', near: top + end });
  v.glow([-0.86, 0, 1.46], 0.42, '#d9a2ff', { part: 'head', near: top + end - 1e-3 });
  v.mass([{ at: [-0.86, 0, 1.46], r: 0.16 }], ['#fbeaff', '#b06af0'], { part: 'head', near: top + end + 1e-3 });
  return groove(v, [{ part: 'head', at: [0, 0, 0.9], loose: 2.2 }], { beat: 3.2, sway: 4, step: 0.56, hop: 0.04, hit: 1 });
}

export const dreamcap = b.unit({
  name: 'Dozecap',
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
  const host = v.lathe([-0.78, 0, 0.5], [1.0, 0, 0.12], [[0, 0.08], [0.25, 0.3], [0.65, 0.36], [1, 0.24]], T.leaf, { part: 'body' });
  shine(v, host + 1e-3, [-0.2, 0, 0.6], 0.36);
  // the bud it wags
  v.tube([[-0.7, 0, 0.54], [-0.98, 0, 0.74], [-0.98, 0, 1.06]], [0.07, 0.06, 0.055], T.stem, { part: 'tail' });
  v.lathe([-0.98, 0, 1.02], [0.03, 0, 0.42], [[0, 0.08], [0.35, 0.22], [0.75, 0.18], [1, 0.04]], T.team, { part: 'tail', near: v.near([-0.98, 0, 1.2]) });
  const side = v.s >= -0.1 ? 1 : -1;
  const at = host + (v.s >= -0.1 ? 0.3 : -0.3);
  leaves(v, [0.12, 0, 0.72], 0.6, 0.22, 7, T.leaf, { part: 'body', lift: 0.1, near: at - 0.1 * side });
  // two lobes on a hinge, open wide, with lashes that lock
  const lobe = (z: number, h: number): readonly { at: V3; r: V3 }[] => [{ at: [0.62, 0, z], r: [0.62, 0.66, h] }];
  v.mass([...lobe(0.72, 0.3)], T.stem, { part: 'jaw', near: at });
  v.mass([{ at: [0.64, 0, 0.84], r: [0.54, 0.58, 0.2] }], ['#ff8f9c', '#c02a4c'], { part: 'jaw', near: at + 1e-3 * side, outline: false });
  const rim = (part: string, z: number, dz: number, n: number, r: number, near: number): void => {
    for (let i = 0; i < n; i++) {
      const g = ((i / (n - 1)) * 2 - 1) * 1.7;
      const [c, s] = [Math.cos(g), Math.sin(g)];
      v.lathe([0.62 + c * r, s * r * 1.06, z], [c * 0.13, s * 0.13, dz], [[0, 0.06], [0.5, 0.045], [1, 0.005]], T.cream, { part, near: near + v.near([c, s, 0]) * 1e-4, width: 0.02 });
    }
  };
  rim('jaw', 0.84, 0.3, 9, 0.56, at + 2e-3);
  const skull = at + 0.05;
  v.mass([...lobe(1.34, 0.34)], T.team, { part: 'head', near: skull });
  rim('head', 1.2, -0.28, 9, 0.6, skull - 1e-3);
  shine(v, skull + 1e-3, [0.6, 0, 1.38], 0.56, 'head');
  for (const [x, y, r] of [[0.2, 0.3, 0.1], [0.24, -0.34, 0.12], [0.1, 0, 0.08]] as const) v.disc([x, y, 1.6 - Math.abs(y) * 0.3], [-0.2, y, 1], r, 'team-light', { part: 'head', near: skull + 1e-3 });
  face(v, skull + 2e-3, [0.86, 0, 1.58], 0.18, 0.24, { n: gaze(v, [1, 0, 0.4]), iris: '#c2571a', skin: '#b9cdf2', brow: 1 });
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
