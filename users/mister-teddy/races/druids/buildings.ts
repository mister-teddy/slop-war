// The wood: half of these are trees that chose the spot, and some of them may choose another.
import type { Clips, Track } from '@slopwar/api';
import { FRONT, TAU, UP, add, fade, poly, pulse, spin, sway, throb, type V3, type View } from '@slopwar/api/kit';
import { b } from './ids.ts';
import { C, FX, S, T } from './art.ts';
import { AUTUMN, birch, bloom, bowBirch, clearing, crescent, crown, eyeBirch, hollowOak, lantern, leaf, picture, rune, shed, standing, stands } from './model.ts';

const breeze: Track[] = [sway('crown', 4.4, 1.6), sway('arm-r', 3.7, 2.2), sway('arm-l', 4.1, -2.2)];

// --- the hollow, in its three ages ---------------------------------------------------

function hollowArt(v: View, age: 1 | 2 | 3): Clips {
  clearing(v, 1, { roots: age === 3 ? 3 : 6, litter: age === 3 ? 0 : 7 });
  if (age === 3) {
    // a second trunk came to listen, and the sky leaned in
    birch(v, [[-0.62, -0.5, 0.1], [-0.7, -0.5, 0.7], [-0.6, -0.5, 1.2]], [0.13, 0.11, 0.09], { near: -2, dashes: 0 });
    birch(v, [[0.62, -0.5, 0.1], [0.72, -0.5, 0.7], [0.62, -0.5, 1.2]], [0.13, 0.11, 0.09], { near: -2, dashes: 0 });
    crown(v, [-0.6, -0.5, 1.24], 0.3, { near: -1.9, leaves: 0, fills: [T.rust, T.gold, T.linen], part: 'crown' });
    crown(v, [0.6, -0.5, 1.24], 0.3, { near: -1.9, leaves: 0, fills: [T.rust, T.gold, T.linen], part: 'crown' });
  }
  hollowOak(v, stands, 0.12);
  lantern(v, [0.62, 0.2, 0.92], 0.34, 0.075, 1.4);
  if (age < 3) lantern(v, [-0.62, 0.2, 0.92], 0.24, 0.075, 1.4);
  // a path of flat stones to the door
  for (const [i, [x, y]] of ([[0.02, 0.6], [-0.1, 0.76], [0.08, 0.9]] as const).entries()) v.disc([x, y, 0.1], UP, 0.12 + i * 0.012, i % 2 ? T.stone[0] : '#a2a5b0', { near: 0.9 + i * 0.01, stroke: v.ink, width: 0.028 });
  if (age > 1) {
    crescent(v, stands, [0, 0.36, 1.5], 0.24, 2.2);
    for (const [k, x] of [-0.78, 0.78].entries()) { standing(v, [x, 0.46, 0.08], [0, 0, 0.42], 0.13, { near: 1.5 }); rune(v, [x, 0.6, 0.3], [0, 1, 0], 0.09, k ? 1 : 0, 1.6); }
  }
  if (age === 3) for (const [i, [x, z]] of ([[-0.46, 1.42], [0.46, 1.42], [-0.26, 1.12], [0.26, 1.12]] as const).entries()) for (const [a, c] of [[0.07, 0], [0, 0.09]] as const) v.line([x - a, 0.42, z - c], [x + a, 0.42, z + c], '#ffffff', 0.026, { near: 2.31, part: `star-${i % 2}` });
  const fall = shed(v, [[0.5, 0.5, 1.0], [-0.5, 0.5, 1.1]], 3);
  return { idle: [...breeze, pulse('glow', 2.6, 0.55), sway('lamp', 3, 3), ...fall, ...(age > 1 ? [pulse('moon', 3.6, 0.75)] : [])] };
}

export const oldHollow = b.building({
  name: 'Old Hollow',
  desc: 'The oldest door in the wood. Grows Acorn Sprites, and walks when it must.',
  role: 'townhall', footprint: 'large', hp: 1500, armor: 1, trains: ['acorn-sprite'], uproot: 'striding-hollow',
  art: picture((v) => hollowArt(v, 1)),
  sound: { ready: S.creak, death: S.fall },
});

export const moonHollow = b.building({
  name: 'Moon Hollow',
  desc: 'The moon got caught in the branches and decided to stay. Opens the second circle.',
  role: 'tech', techLevel: 2, upgradeOf: 'old-hollow', footprint: 'large', hp: 1900, armor: 1, uproot: 'striding-hollow',
  art: picture((v) => hollowArt(v, 2)),
  sound: { ready: S.bell, death: S.fall },
});

export const starHollow = b.building({
  name: 'Star Hollow',
  desc: 'So tall that the stars use it as a coat rack. Opens the last circle.',
  role: 'tech', techLevel: 3, upgradeOf: 'moon-hollow', footprint: 'large', hp: 2300, armor: 2, uproot: 'striding-hollow',
  art: picture((v) => hollowArt(v, 3)),
  sound: { ready: S.bell, death: S.fall },
});

// --- Moon Well ---------------------------------------------------------------------

function moonWellArt(v: View): Clips {
  clearing(v, 0.96, { roots: 0, litter: 11 });
  // two birches bent into a ring for the moon to hang in
  for (const k of [1, -1]) birch(v, [[0.62 * k, -0.3, 0.08], [0.78 * k, -0.34, 0.62], [0.5 * k, -0.34, 1.14], [0.02 * k, -0.34, 1.3]], [0.11, 0.09, 0.07, 0.045], { near: -3, dashes: 5 });
  crown(v, [0.56, -0.36, 1.18], 0.26, { near: -2.8, part: 'crown', leaves: 2 });
  crown(v, [-0.56, -0.36, 1.18], 0.26, { near: -2.8, part: 'crown', leaves: 2, fills: [T.rust, T.gold, T.linen] });
  crescent(v, stands, [0, -0.3, 0.94], 0.23, -2.6);
  // the basin
  v.lathe([0, 0.12, 0.08], [0, 0, 0.32], [[0, 0.62], [0.5, 0.56], [0.8, 0.64], [1, 0.66]], T.stone, { near: 0, sharp: true });
  for (const [i, x] of [-0.4, -0.14, 0.14, 0.4].entries()) v.line([x, 0.12 + Math.sqrt(0.36 - x * x) * 0.98, 0.12], [x * 1.04, 0.12 + Math.sqrt(0.38 - x * x), 0.33], T.stone[1], 0.024, { near: 0.01 + i * 1e-3 });
  v.disc([0, 0.12, 0.4], UP, 0.65, T.stone[0], { near: 0.1, stroke: v.ink, width: 0.03 });
  v.disc([0, 0.12, 0.4], UP, 0.53, '#2a6d9c', { near: 0.11, stroke: T.stone[1], width: 0.03 });
  v.glow([0, 0.14, 0.42], 0.62, '#9fe6ff', { near: 0.12, part: 'moon' });
  for (const [i, r] of [0.4, 0.24].entries()) v.disc([0.02, 0.12, 0.41], UP, r, '#00000000', { near: 0.13, stroke: '#e2fbff', width: 0.024, part: `ring-${i}` });
  leaf(v, [-0.24, 0.24, 0.42], [-0.06, 0.32, 0.42], 0.07, UP, T.crimson, { near: 0.14, part: 'boat' });
  bloom(v, 'lotus', [0, 0.1, 0.46], 0.15, [[0.24, 0.03, 1.15], [-0.32, 0.06, 0.8], [0.06, -0.13, 0.9]], { near: 0.15, part: 'boat' });
  // a cloth in the team's colour over the rim, and runes under it
  poly(v, [[-0.17, 0.74, 0.43], [0.17, 0.74, 0.43], [0.19, 0.78, 0.18], [0, 0.79, 0.1], [-0.19, 0.78, 0.18]], fade(v, [0, 0.76, 0.43], [0, 0.78, 0.1], T.team), { near: 0.3 });
  leaf(v, [0, 0.8, 0.36], [0, 0.8, 0.2], 0.06, FRONT, T.gold, { near: 0.31 });
  for (const [i, x] of [-0.42, 0.42].entries()) rune(v, [x, 0.6, 0.24], [x, 1, 0], 0.08, i ? 2 : 0, 0.32);
  return { idle: [sway('crown', 4.2, 2), pulse('moon', 3.2, 0.6), throb('ring-0', 2.8, 1.12), throb('ring-1', 2.8, 1.25), sway('boat', 3.4, 5), pulse('rune', 3.2, 0.5)] };
}

export const moonWell = b.building({
  name: 'Moon Well',
  desc: 'Water that remembers every full moon. Enough for 8 supply.',
  role: 'supply', footprint: 'small', hp: 400, armor: 0,
  art: picture(moonWellArt),
  sound: { ready: S.drip, death: S.grind },
});

// --- Amber Tap ---------------------------------------------------------------------

function amberTapArt(v: View): Clips {
  clearing(v, 1, { roots: 0, litter: 8 });
  // one enormous root, cut once, long ago
  v.tube(Array.from({ length: 9 }, (_, i): V3 => { const g = Math.PI * (1 - i / 8); return [Math.cos(g) * 0.78, -0.3, 0.06 + Math.sin(g) * 0.86]; }), [0.15, 0.2, 0.24, 0.27, 0.28, 0.26, 0.23, 0.18, 0.12], T.root, { near: -2 });
  for (const [x, z] of [[-0.66, 0.62], [-0.36, 0.94], [0.34, 0.96], [0.66, 0.6]] as const) v.curve([[x - 0.12, 0.02, z - 0.16], [x, 0.04, z - 0.12], [x + 0.12, 0.02, z - 0.18]], T.root[1], 0.035, { near: -1.9 });
  for (const [x, z, k] of [[-0.42, 1.06, 0], [0.18, 1.16, 1], [0.56, 0.94, 0]] as const) crown(v, [x, -0.3, z], 0.15, { near: -1.8, leaves: 1, part: 'crown', ...(k ? { fills: [T.rust, T.gold, T.linen] as const } : {}) });
  // the amber it has been saving
  v.glow([0, 0.1, 0.66], 0.62, C.amber, { near: -1.7, part: 'glow' });
  v.mass([{ at: [0, 0.02, 0.7], r: [0.36, 0.2, 0.3] }, { at: [-0.16, 0.06, 0.5], r: [0.2, 0.16, 0.22] }, { at: [0.2, 0.06, 0.52], r: [0.18, 0.15, 0.2] }], ['#ffe08a', '#d9731a'], { near: -1.6 });
  v.mass([{ at: [0.08, 0.2, 0.68], r: [0.07, 0.03, 0.05] }], ['#8a4a1a', '#5b2a10'], { near: -1.5, outline: false });
  for (const k of [-0.05, 0, 0.05]) v.line([0.08 + k, 0.22, 0.68], [0.08 + k * 2.2, 0.22, 0.61], '#5b2a10', 0.016, { near: -1.49 });
  v.line([-0.18, 0.2, 0.84], [-0.06, 0.2, 0.9], '#ffffff', 0.05, { near: -1.48 });
  // the tap, and a drop that takes its time
  v.limb([-0.02, 0.2, 0.44], [0, 0.44, 0.4], 0.055, T.birch, { near: 0 });
  v.limb([-0.08, 0.34, 0.5], [0.08, 0.34, 0.5], 0.03, T.oak, { near: 0.01 });
  v.mass([{ at: [0, 0.47, 0.34], r: [0.045, 0.045, 0.07] }], ['#ffe9a6', '#f0901e'], { near: 0.02, part: 'drop' });
  v.lathe([0, 0.5, 0.08], [0, 0, 0.2], [[0, 0.2], [1, 0.27]], T.oak, { near: 0.5 });
  v.hoop([0, 0.5, 0.19], UP, 0.245, 'team', 0.07, { near: 0.51 });
  v.disc([0, 0.5, 0.28], UP, 0.24, '#ffb43a', { near: 0.52, stroke: v.ink, width: 0.03 });
  // jars for the winter
  for (const [i, [x, y]] of ([[-0.62, 0.34], [-0.42, 0.56], [0.6, 0.42]] as const).entries()) {
    v.lathe([x, y, 0.08], [0, 0, 0.27], [[0, 0.11], [0.5, 0.14], [0.85, 0.11], [1, 0.08]], ['#ffd880', '#d9831e'], { near: 1 + i * 0.1 });
    v.lathe([x, y, 0.34], [0, 0, 0.07], [[0, 0.12], [1, 0.08]], T.team, { near: 1.01 + i * 0.1 });
  }
  bloom(v, 'crocus', [0, 0.7, 0.14], 0.11, [[-0.84, 0.02], [-0.68, -0.1, 1.15], [0.34, -0.12], [0.72, -0.02, 1.2], [0.88, 0.12, 0.9]], { near: 3 });
  return { idle: [sway('crown', 4, 2), pulse('glow', 3, 0.55), v.track('drop', 2.2, [{ t: 0, move: [0, 0, 0.04], alpha: 0 }, { t: 0.4, move: [0, 0, 0], alpha: 1 }, { t: 0.66, move: [0, 0, -0.02], alpha: 1 }, { t: 0.8, move: [0, 0, -0.08], alpha: 0 }, { t: 1, move: [0, 0, 0.04], alpha: 0 }])] };
}

export const amberTap = b.building({
  name: 'Amber Tap',
  desc: 'Drip by drip. The fly inside has been asked and does not mind.',
  role: 'gas', footprint: 'medium', hp: 600, armor: 1,
  art: picture(amberTapArt),
  sound: { ready: S.drip, death: S.fall },
});

// --- Whisper Bough -----------------------------------------------------------------

function whisperBoughArt(v: View): Clips {
  clearing(v, 1, { roots: 5 });
  bowBirch(v, stands, 0.1);
  // the butts, well visited
  v.limb([-0.72, 0.18, 0.06], [-0.62, 0.0, 0.62], 0.035, T.oak, { near: 0.7 });
  v.limb([-0.44, 0.18, 0.06], [-0.54, 0.0, 0.62], 0.035, T.oak, { near: 0.7 });
  for (const [i, [r, c]] of ([[0.25, '#fff3d6'], [0.18, 'team'], [0.11, '#fff3d6'], [0.05, C.crimson]] as const).entries()) v.disc([-0.58, 0.2, 0.44], [0.1, 1, 0.25], r, c, { near: 0.8 + i * 0.01, stroke: v.ink, width: i ? 0.016 : 0.032 });
  for (const [x, z] of [[-0.56, 0.47], [-0.68, 0.38]] as const) { v.line([x, 0.22, z], [x + 0.14, 0.5, z + 0.12], T.bone[0], 0.028, { near: 0.9 }); leaf(v, [x + 0.12, 0.46, z + 0.1], [x + 0.2, 0.58, z + 0.16], 0.04, [1, 0, 1], T.gold, { near: 0.91 }); }
  // a rack of spare bows and a leaf blade on its peg
  v.limb([0.5, 0.3, 0.06], [0.5, 0.3, 0.56], 0.035, T.oak, { near: 1 });
  v.limb([0.86, 0.3, 0.06], [0.86, 0.3, 0.56], 0.035, T.oak, { near: 1 });
  v.limb([0.44, 0.3, 0.5], [0.92, 0.3, 0.5], 0.03, T.oak, { near: 1.01 });
  for (const x of [0.58, 0.7]) v.curve([[x, 0.34, 0.62], [x + 0.12, 0.36, 0.36], [x, 0.38, 0.1]], T.birch[0], 0.045, { near: 1.02 });
  for (let i = 0; i < 3; i++) { const g = (i / 3) * TAU + 0.5; leaf(v, [0.86, 0.36, 0.44], [0.86 + Math.cos(g) * 0.17, 0.36, 0.44 + Math.sin(g) * 0.17], 0.06, FRONT, AUTUMN[i]!, { near: 1.03 }); }
  const fall = shed(v, [[0.24, 0.5, 0.9], [-0.2, 0.5, 1.0]], 3);
  return { idle: [...breeze, ...fall] };
}

export const whisperBough = b.building({
  name: 'Whisper Bough',
  desc: 'Two birches in the shape of a bow. Trains Hare Archers and Leaf Martens, and follows them if needed.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1, uproot: 'striding-bough',
  trains: ['hare-archer', 'leaf-marten'],
  art: picture(whisperBoughArt),
  sound: { ready: S.rustle, death: S.fall },
});

// --- Rune Ring ---------------------------------------------------------------------

function runeRingArt(v: View): Clips {
  clearing(v, 1, { roots: 0, litter: 8 });
  // seven stones in a ring, and the light they keep between them
  v.disc([0, 0.02, 0.1], UP, 0.6, '#234a4c', { near: -4, stroke: T.stone[1], width: 0.04 });
  v.glow([0, 0.02, 0.12], 0.72, C.rune, { near: -3.9, part: 'glow' });
  v.disc([0, 0.02, 0.11], UP, 0.44, '#00000000', { near: -3.8, stroke: C.rune, width: 0.035, part: 'ring-0' });
  for (let i = 0; i < 3; i++) { const g = (i / 3) * TAU + 0.5; const q = ((i + 1) / 3) * TAU + 0.5; v.line([Math.cos(g) * 0.44, 0.02 + Math.sin(g) * 0.44, 0.115], [Math.cos(q) * 0.44, 0.02 + Math.sin(q) * 0.44, 0.115], '#c9fff4', 0.03, { near: -3.7, part: 'ring-0' }); }
  const stones = [[-0.74, 0.12, 0.62, 0.14], [-0.52, -0.46, 0.9, 0.15], [0.52, -0.46, 0.92, 0.15], [0.76, 0.1, 0.6, 0.14], [0.5, 0.66, 0.36, 0.13], [-0.5, 0.68, 0.38, 0.13]] as const;
  for (const [i, [x, y, h, w]] of stones.entries()) {
    const near = y > 0.3 ? 2 + i * 0.1 : y > 0 ? 0.5 + i * 0.1 : -3 + i * 0.1;
    standing(v, [x, y, 0.06], [-x * 0.06, 0, h], w, { near, fill: i % 2 ? T.stone : T.slate });
    rune(v, [x * 0.97, y + w * 0.98, h * 0.56], [0, 1, 0], w * 0.62, (i % 3) as 0 | 1 | 2, near + 0.05);
  }
  // the lintel at the back, with a banner that was woven for it
  v.box([0, -0.46, 1.02], [0.74, 0.16, 0.1], T.stone, { near: -2.4 });
  v.mass([{ at: [-0.36, -0.44, 1.13], r: [0.24, 0.13, 0.05] }, { at: [0.3, -0.44, 1.13], r: [0.3, 0.13, 0.05] }], T.moss, { near: -2.39 });
  poly(v, [[-0.2, -0.28, 0.96], [0.2, -0.28, 0.96], [0.2, -0.27, 0.5], [0, -0.27, 0.38], [-0.2, -0.27, 0.5]], fade(v, [0, -0.28, 0.96], [0, -0.27, 0.38], T.team), { near: -2.3, part: 'flag' });
  leaf(v, [0, -0.26, 0.84], [0, -0.26, 0.54], 0.1, FRONT, T.gold, { near: -2.29, part: 'flag' });
  bloom(v, 'columbine', [0, 0.7, 0.12], 0.11, [[-0.76, 0.12], [-0.3, -0.04, 1.1], [0.3, -0.02], [0.74, 0.14, 1.1]], { near: 3 });
  // three leaves that never quite land
  for (let i = 0; i < 3; i++) { const g = (i / 3) * TAU; const p: V3 = [Math.cos(g) * 0.26, 0.05 + Math.sin(g) * 0.2, 0.44 + i * 0.05]; leaf(v, p, add(p, [0.15, 0.04, 0.05]), 0.06, [0, 0.6, 1], AUTUMN[i]!, { near: 0.4, part: 'orbit' }); }
  return { idle: [pulse('glow', 3, 0.5), pulse('rune', 3, 0.45), throb('ring-0', 3, 1.05), spin('orbit', 7), sway('flag', 3.4, 2)] };
}

export const runeRing = b.building({
  name: 'Rune Ring',
  desc: 'Nobody remembers who stood them up. Trains Stag Druids, Jay Druids and Fawn Wardens.',
  role: 'production', requires: ['moon-hollow'], footprint: 'medium', hp: 950, armor: 1,
  trains: ['stag-druid', 'jay-druid', 'fawn-warden'],
  art: picture(runeRingArt),
  sound: { ready: S.bell, death: S.grind },
});

// --- Root Cradle -------------------------------------------------------------------

function rootCradleArt(v: View): Clips {
  clearing(v, 1, { roots: 0, litter: 8 });
  v.disc([0, 0.02, 0.1], UP, 0.62, '#2b1712', { near: -4, stroke: T.root[1], width: 0.05 });
  v.glow([0, 0.04, 0.2], 0.62, C.amber, { near: -3.9, part: 'glow' });
  // fingers of root, and what they are holding
  const finger = (x: number, y: number, h: number, near: number): void => {
    v.tube([[x * 1.12, y * 1.1, 0.04], [x * 1.16, y * 1.12, h * 0.5], [x * 0.86, y * 0.86, h * 0.92], [x * 0.46, y * 0.5, h]], [0.17, 0.14, 0.1, 0.035], T.root, { near });
    v.tube([[x * 1.0, y, h * 0.76], [x * 1.16, y * 1.1, h * 0.96], [x * 1.12, y * 1.1, h * 1.12]], [0.06, 0.05, 0.02], T.root, { near: near - 0.01 });
  };
  for (const [x, y, h] of [[-0.44, -0.52, 1.16], [0.44, -0.52, 1.16], [0, -0.64, 1.24]] as const) finger(x, y, h, -3 + y);
  const at: V3 = [0, 0, 0.88];
  v.lathe(add(at, [0, 0, 0.06]), [0.02, 0, -0.5], [[0, 0.46], [0.14, 0.45], [0.5, 0.26], [1, 0.03]], T.earth, { near: 0, part: 'isle' });
  v.disc(add(at, [0, 0, 0.06]), UP, 0.46, T.moss[0], { near: 0.01, part: 'isle', stroke: v.ink, width: 0.035 });
  rune(v, add(at, [0, 0.36, -0.12]), [0, 1, -0.2], 0.12, 1, 0.02, 'isle');
  v.tube([add(at, [0.02, 0, 0.06]), add(at, [0.06, 0, 0.24]), add(at, [0, 0, 0.36])], [0.07, 0.05, 0.04], T.oak, { near: 0.03, part: 'isle' });
  crown(v, add(at, [0, 0, 0.46]), 0.22, { near: 0.04, part: 'isle', leaves: 5 });
  v.mass([{ at: add(at, [-0.24, 0.12, 0.13]), r: 0.1 }], T.stone, { near: 0.05, part: 'isle' });
  finger(-0.74, 0.26, 0.7, 1);
  finger(0.74, 0.26, 0.7, 1);
  // rope and cloth, so everybody knows whose garden it is
  for (const k of [1, -1]) { v.hoop([0.8 * k, 0.28, 0.36], UP, 0.17, v.ink, 0.15, { near: 1.1 }); v.hoop([0.8 * k, 0.28, 0.36], UP, 0.17, 'team', 0.1, { near: 1.11 }); }
  bloom(v, 'snowdrop', [0, 0.3, 0.6], 0.1, [[-0.86, -0.1], [-0.5, 0.06, 1.1], [0.5, 0.06, 1.1], [0.86, -0.1]], { near: 1.2 });
  // tomorrow's ammunition
  for (const [i, [x, y, r]] of ([[-0.34, 0.66, 0.15], [-0.06, 0.74, 0.14], [-0.21, 0.72, 0.13]] as const).entries()) v.mass([{ at: [x, y, i === 2 ? 0.34 : 0.17], r }], i % 2 ? T.slate : T.stone, { near: 2 + i * 0.1 });
  standing(v, [0.36, 0.66, 0.06], [0.02, 0, 0.34], 0.12, { near: 2 });
  rune(v, [0.36, 0.78, 0.24], [0, 1, 0], 0.08, 2, 2.1);
  return { idle: [v.track('isle', 5, [{ t: 0, move: [0, 0, 0] }, { t: 0.5, move: [0, 0, 0.05] }, { t: 1, move: [0, 0, 0] }]), pulse('glow', 3.4, 0.5), pulse('rune', 2.6, 0.5)] };
}

export const rootCradle = b.building({
  name: 'Root Cradle',
  desc: 'Holds heavy things gently. Raises Trebuchet Oaks, Menhirs and Skyroots.',
  role: 'production', requires: ['moon-hollow'], footprint: 'medium', hp: 1100, armor: 1,
  trains: ['trebuchet-oak', 'menhir', 'skyroot'],
  art: picture(rootCradleArt),
  sound: { ready: S.grind, death: S.fall },
});

// --- Moon Altar --------------------------------------------------------------------

function moonAltarArt(v: View): Clips {
  clearing(v, 1, { roots: 0, litter: 10 });
  // antlers from someone who no longer needed them
  for (const k of [1, -1]) {
    v.tube([[0.4 * k, -0.4, 0.4], [0.74 * k, -0.42, 0.78], [0.6 * k, -0.4, 1.3]], [0.09, 0.075, 0.02], T.bone, { near: -3 });
    for (const [t, dx, dz] of [[0.62, 0.2, 0.2], [0.86, 0.22, 0.24], [1.04, 0.16, 0.26]] as const) v.tube([[(t < 0.8 ? 0.66 : 0.7) * k, -0.42, t], [(0.74 + dx * 0.6) * k, -0.42, t + dz * 0.4], [(0.68 + dx) * k, -0.4, t + dz]], [0.05, 0.04, 0.012], T.bone, { near: -3.01 });
  }
  crescent(v, stands, [0, -0.34, 1.02], 0.34, -2.8);
  // steps, a slab, and a bowl that is always full
  for (const [i, [r, z]] of ([[0.82, 0.07], [0.62, 0.19], [0.44, 0.31]] as const).entries()) {
    v.lathe([0, 0.04, z], [0, 0, 0.13], [[0, r], [1, r * 0.97]], i % 2 ? T.stone : T.slate, { near: -2 + i * 0.1, sharp: true });
    v.disc([0, 0.04, z + 0.13], UP, r * 0.97, i % 2 ? '#c6c9d2' : '#9a9fb0', { near: -1.99 + i * 0.1, stroke: v.ink, width: 0.026 });
  }
  poly(v, [[-0.2, 0.36, 0.45], [0.2, 0.36, 0.45], [0.21, 0.5, 0.33], [0.22, 0.86, 0.1], [-0.22, 0.86, 0.1], [-0.21, 0.5, 0.33]], fade(v, [0, 0.36, 0.45], [0, 0.86, 0.1], T.team), { near: -1.6 });
  leaf(v, [0, 0.6, 0.27], [0, 0.82, 0.13], 0.09, [0, 0.6, 1], T.gold, { near: -1.59 });
  v.lathe([0, 0.02, 0.44], [0, 0, 0.24], [[0, 0.14], [0.4, 0.09], [0.6, 0.16], [1, 0.25]], T.stone, { near: 0 });
  v.disc([0, 0.02, 0.68], UP, 0.23, '#2a6d9c', { near: 0.01, stroke: T.stone[0], width: 0.035 });
  v.glow([0, 0.04, 0.74], 0.42, '#9fe6ff', { near: 0.02, part: 'moon' });
  for (const [i, x] of [-0.62, 0.62].entries()) {
    standing(v, [x, 0.4, 0.1], [0, 0, 0.4], 0.12, { near: 1 });
    rune(v, [x, 0.52, 0.3], [0, 1, 0], 0.09, i ? 0 : 2, 1.1);
    v.glow([x, 0.4, 0.72], 0.17, C.rune, { near: 1.2, part: `wisp-${i}` });
    v.mass([{ at: [x, 0.4, 0.72], r: 0.045 }], ['#ffffff', C.rune], { near: 1.21, part: `wisp-${i}` });
  }
  bloom(v, 'moonflower', [0, -0.4, 0.8], 0.13, [[-0.68, 0.02], [-0.56, 0.4, 0.85], [0.68, 0.02], [0.56, 0.4, 0.85]], { near: -2.7 });
  bloom(v, 'moonflower', [0, 0.8, 0.1], 0.12, [[-0.4, 0], [0.42, 0.02, 0.9]], { near: 2 });
  const hover = (part: string, period: number): Track => v.track(part, period, [{ t: 0, move: [0, 0, 0] }, { t: 0.3, move: [0.06, 0, 0.08] }, { t: 0.6, move: [-0.05, 0, 0.13] }, { t: 1, move: [0, 0, 0] }]);
  return { idle: [pulse('moon', 3.4, 0.65), pulse('rune', 2.8, 0.5), hover('wisp-0', 4.1), hover('wisp-1', 5)] };
}

export const moonAltar = b.building({
  name: 'Moon Altar',
  desc: 'Leave a leaf, say a name. Calls heroes, and calls them again.',
  role: 'production', footprint: 'medium', hp: 900, armor: 1, trains: ['the-antlered', 'silver-lynx'],
  art: picture(moonAltarArt),
  sound: { ready: S.bell, death: S.grind },
});

// --- Watching Birch ----------------------------------------------------------------

function watchingBirchArt(v: View): Clips {
  clearing(v, 0.94, { roots: 6, litter: 6 });
  eyeBirch(v, stands, 0.06);
  for (const [x, y, r] of [[-0.52, 0.46, 0.15], [0.56, 0.5, 0.13]] as const) v.mass([{ at: [x, y, r + 0.06], r }], T.stone, { near: 2 });
  return { idle: [sway('crown', 4, 1.8), pulse('eye', 3.4, 0.82)], attack: [throb('eye', 1.4, 1.35), sway('crown', 0.7, 3)] };
}

export const watchingBirch = b.building({
  name: 'Watching Birch',
  desc: 'One eye, no blinking. Sees what hides, throws stones at it, and moves house on request.',
  role: 'defense', footprint: 'small', hp: 460, armor: 1, detector: true, uproot: 'striding-birch',
  weapons: [{ name: 'Good Aim', fx: FX.stone, damage: 20, cooldown: 1.4, range: 7.5, targets: 'both', projectile: { speed: 16, look: 'stone' } }],
  art: picture(watchingBirchArt),
  sound: { attack: S.fling, ready: S.creak, death: S.fall },
});

// --- Lantern Stone -----------------------------------------------------------------

function lanternStoneArt(v: View): Clips {
  clearing(v, 0.92, { roots: 0, litter: 9 });
  standing(v, [0.16, -0.1, 0.05], [0.04, 0, 0.94], 0.36, { near: 0 });
  rune(v, [0.18, 0.26, 0.42], [0, 1, 0.05], 0.18, 2, 0.1);
  v.mass([{ at: [0.46, 0.12, 0.2], r: [0.22, 0.2, 0.17] }], T.slate, { near: 0.2 });
  // a crook of birch, a lamp, and moths with good intentions
  birch(v, [[-0.56, 0.1, 0.05], [-0.62, 0.1, 0.66], [-0.46, 0.1, 1.12], [-0.12, 0.14, 1.14]], [0.075, 0.065, 0.05, 0.03], { near: 0.6, dashes: 4 });
  lantern(v, [-0.14, 0.2, 1.13], 0.3, 0.14, 0.7);
  v.hoop([-0.14, 0.2, 0.83], UP, 0.145, 'team', 0.05, { near: 0.8, part: 'lamp' });
  crown(v, [-0.5, 0.08, 1.16], 0.19, { near: 0.65, leaves: 2, part: 'crown', fills: [T.rust, T.gold, T.linen] });
  poly(v, [[-0.58, 0.18, 0.84], [-0.58, 0.18, 0.5], [-0.42, 0.18, 0.58], [-0.3, 0.18, 0.44], [-0.34, 0.18, 0.8]], fade(v, [-0.58, 0.18, 0.84], [-0.3, 0.18, 0.44], T.team), { near: 0.64 });
  for (const [i, [x, y]] of ([[-0.3, 0.62], [0.1, 0.68], [-0.62, 0.56]] as const).entries()) { v.limb([x, y, 0.06], [x, y, 0.16], 0.035, T.cream, { near: 2 + i * 0.1 }); v.lathe([x, y, 0.14], [0, 0, 0.12], [[0, 0.11], [0.5, 0.09], [1, 0.02]], i % 2 ? T.gold : T.crimson, { near: 2.01 + i * 0.1 }); }
  bloom(v, 'lavender', [0, 0.6, 0.2], 0.12, [[0.42, 0.06, 1.1], [0.58, 0], [0.74, 0.08, 1.1], [-0.76, 0.06, 0.95], [-0.46, -0.02, 0.9]], { near: 1.9 });
  return { idle: [sway('lamp', 3.2, 5), pulse('rune', 3, 0.5), sway('crown', 4, 2)] };
}

export const lanternStone = b.building({
  name: 'Lantern Stone',
  desc: 'A light left on. Friends who rest near it heal.',
  role: 'utility', footprint: 'small', hp: 420, armor: 1,
  aura: { radius: 5, affects: 'allies', status: { hot: 3 }, fx: FX.rain },
  art: picture(lanternStoneArt),
  sound: { ready: S.bell, death: S.grind },
});

// --- Story Stump -------------------------------------------------------------------

function storyStumpArt(v: View): Clips {
  clearing(v, 1, { roots: 7 });
  // a stump as wide as a room: every ring is a chapter
  const top: V3 = [0, -0.06, 0.52];
  v.lathe([0, -0.06, 0.06], [0, 0, 0.46], [[0, 0.8], [0.3, 0.68], [1, 0.66]], T.oak, { near: 0 });
  for (const x of [-0.46, -0.2, 0.12, 0.4]) v.line([x, -0.06 + Math.sqrt(0.46 - x * x), 0.16], [x * 0.98, -0.06 + Math.sqrt(0.44 - x * x), 0.42], T.oak[1], 0.035, { near: 0.01 });
  v.disc(top, UP, 0.66, '#e8bd86', { near: 0.02, stroke: v.ink, width: 0.036 });
  for (const r of [0.52, 0.38, 0.24, 0.11]) v.disc(add(top, [0.03, 0, 0.002]), UP, r, '#00000000', { near: 0.03, stroke: '#b98350', width: 0.022 });
  // the book: birch pages, a leaf to keep the place
  const page = (k: 1 | -1): void => poly(v, [add(top, [0, 0.3, 0.12]), add(top, [0.36 * k, 0.32, 0.16]), add(top, [0.36 * k, -0.04, 0.3]), add(top, [0, -0.06, 0.25])], fade(v, add(top, [0, 0.1, 0.2]), add(top, [0.36 * k, 0.1, 0.2]), ['#fffaf0', '#dcc9a6']), { near: 0.5 });
  poly(v, [add(top, [-0.42, 0.36, 0.1]), add(top, [0.42, 0.36, 0.1]), add(top, [0.42, -0.06, 0.27]), add(top, [-0.42, -0.06, 0.27])], fade(v, add(top, [-0.4, 0, 0.2]), add(top, [0.4, 0.3, 0.1]), T.team), { near: 0.49 });
  page(1);
  page(-1);
  for (const k of [1, -1]) for (let i = 0; i < 3; i++) v.line(add(top, [0.07 * k, 0.24 - i * 0.09, 0.15 + i * 0.035]), add(top, [0.29 * k, 0.25 - i * 0.09, 0.175 + i * 0.035]), '#8c7355', 0.018, { near: 0.51 });
  leaf(v, add(top, [0.02, 0.24, 0.16]), add(top, [0.03, 0.46, 0.05]), 0.055, [0, 0.7, 1], T.crimson, { near: 0.52 });
  // the reader, who has read it before
  const seat: V3 = [0, -0.34, 0.52];
  v.mass([{ at: add(seat, [0, 0, 0.2]), r: [0.27, 0.2, 0.26] }, { at: add(seat, [0, 0.12, 0.17]), r: [0.17, 0.12, 0.2], fill: T.cream }], T.slate, { near: 0.2 });
  const H = add(seat, [0, 0.1, 0.56]);
  v.mass([{ at: H, r: [0.23, 0.2, 0.2] }], T.silver, { near: 0.3, part: 'reader' });
  for (const k of [1, -1]) {
    v.mass([{ at: add(H, [0.2 * k, -0.04, 0.13]), r: 0.065 }], T.slate, { near: 0.29, part: 'reader' });
    v.mass([{ at: add(H, [0.1 * k, 0.15, 0.03]), r: [0.055, 0.05, 0.17], yaw: 0 }], T.slate, { near: 0.31, part: 'reader', outline: false });
    v.disc(add(H, [0.1 * k, 0.21, 0.01]), FRONT, 0.075, '#fff6d8', { near: 0.32, part: 'reader', stroke: C.gold, width: 0.026 });
    v.disc(add(H, [0.095 * k, 0.215, -0.015]), FRONT, 0.032, C.ink, { near: 0.33, part: 'reader' });
  }
  v.mass([{ at: add(H, [0, 0.2, -0.1]), r: [0.055, 0.04, 0.045] }], T.slate, { near: 0.34, part: 'reader' });
  bloom(v, 'speedwell', [0, 0.6, 0.14], 0.085, [[-0.8, 0.04], [-0.02, 0.02, 1.1], [0.14, -0.08], [0.72, 0.04], [0.86, 0.14, 1.1], [0.64, 0.16, 0.9]], { near: 1.9 });
  // everyone who came to listen
  for (const [i, [x, y, s]] of ([[-0.56, 0.62, 1], [-0.28, 0.76, 0.86], [0.44, 0.7, 0.94]] as const).entries()) {
    const p: V3 = [x, y, 0.06];
    const part = i % 2 ? 'pupil-a' : 'pupil-b';
    v.lathe(p, [0, 0, 0.24 * s], [[0, 0.04], [0.4, 0.12 * s], [1, 0.13 * s]], T.rust, { near: 2 + i * 0.1, part });
    v.lathe(add(p, [0, 0, 0.22 * s]), [0, 0, 0.13 * s], [[0, 0.16 * s], [0.4, 0.14 * s], [1, 0.03]], T.oak, { near: 2.01 + i * 0.1, part });
    leaf(v, add(p, [0, 0, 0.34 * s]), add(p, [0.1, 0, 0.42 * s]), 0.035, FRONT, T.gold, { near: 2.02 + i * 0.1, part });
  }
  lantern(v, [0.8, 0.1, 0.96], 0.3, 0.085, 1);
  birch(v, [[0.86, -0.04, 0.06], [0.92, -0.02, 0.6], [0.8, 0.08, 0.98]], [0.055, 0.045, 0.03], { near: 0.95, dashes: 3 });
  return { idle: [sway('reader', 4.6, 3), sway('lamp', 3, 4), sway('pupil-a', 2.4, 5), sway('pupil-b', 2.9, -5)] };
}

export const storyStump = b.building({
  name: 'Story Stump',
  desc: 'Every ring is a chapter. The badger does all the voices.',
  role: 'research', footprint: 'medium', hp: 800, armor: 1,
  art: picture(storyStumpArt),
  sound: { ready: S.rustle, death: S.fall },
});
