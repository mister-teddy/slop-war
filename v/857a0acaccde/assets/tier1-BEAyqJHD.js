const e=`// Druids tier 1: the acorn with plans, the archer you hear about later, and the marten with one very good leaf.
import { type Clips } from '@slopwar/api';
import { UP, add, beast, folk, groove, mid, spin, swing3, visage, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { birch, bloom, leaf, leafCloak, model, sash } from '../model.ts';

// --- Acorn Sprite ------------------------------------------------------------------

function acornSpriteArt(v: View): Clips {
  // twig legs, twig arms, everything else is acorn
  for (const [y, part] of [[1, 'legs-a'], [-1, 'legs-b']] as const) {
    v.tube([[0, 0.13 * y, 0.46], [0.05, 0.17 * y, 0.24], [0, 0.17 * y, 0.05]], [0.055, 0.045, 0.04], T.root, { part });
    v.tube([[-0.05, 0.17 * y, 0.05], [0.08, 0.18 * y, 0.05], [0.2, 0.2 * y, 0.04]], [0.04, 0.045, 0.02], T.root, { part });
  }
  const body = v.lathe([0, 0, 0.26], [0, 0, 0.84], [[0, 0.02], [0.12, 0.17], [0.45, 0.36], [0.8, 0.41], [1, 0.34]], T.rust, { part: 'body' });
  v.hoop([0, 0, 0.5], UP, 0.3, v.ink, 0.16, { part: 'body', near: body + 1e-3 });
  v.hoop([0, 0, 0.5], UP, 0.3, 'team', 0.11, { part: 'body', near: body + 2e-3 });
  for (const y of [1, -1]) v.eye(body + 0.02, [0.37, 0.15 * y, 0.8], [1, 0.4 * y, 0.1], 0.095, { part: 'body' });
  if (v.sees([1, 0, 0]) > 0.1) v.curve([[0.38, -0.06, 0.66], [0.4, 0, 0.63], [0.38, 0.06, 0.66]], v.ink, 0.024, { part: 'body', near: body + 0.03 });
  // the cap, with the stalk it still hangs from in dreams
  const cap = v.lathe([-0.05, 0, 1.08], [-0.05, 0, 0.3], [[0, 0.42], [0.16, 0.44], [0.5, 0.37], [0.85, 0.19], [1, 0.06]], T.oak, { part: 'cap', near: body + 0.05 });
  for (const [z, r] of [[1.16, 0.43], [1.25, 0.35]] as const) v.hoop([-0.06, 0, z], UP, r, T.oak[1], 0.026, { part: 'cap', near: cap + 1e-3 });
  v.tube([[-0.1, 0, 1.36], [-0.13, 0, 1.48], [-0.06, 0.02, 1.58]], [0.05, 0.04, 0.045], T.root, { part: 'cap', near: cap + 2e-3 });
  leaf(v, [-0.11, 0, 1.46], [-0.42, 0.12, 1.58], 0.11, [0, 0.2, 1], T.gold, { part: 'cap', near: cap + 3e-3 });
  bloom(v, 'clover', [-0.05, 0.02, 1.62], 0.2, [[0, 0]], { part: 'cap', near: cap + 4e-3 });
  // a seed in one hand, a little rake in the other
  const [r, l]: [V3, V3] = [[0.38, 0.44, 0.5], [0.3, -0.46, 0.52]];
  v.tube([[0.04, 0.34, 0.74], [0.18, 0.5, 0.58], r], [0.05, 0.045, 0.045], T.root, { part: 'arm-r' });
  v.tube([[0.04, -0.34, 0.74], [0.14, -0.5, 0.6], l], [0.05, 0.045, 0.045], T.root, { part: 'arm-l' });
  const near = v.near(r) + 0.05;
  v.limb(add(r, [-0.1, 0, 0.42]), add(r, [0.08, 0.02, -0.32]), 0.03, T.birch, { part: 'arm-r', near });
  for (const y of [-0.1, 0, 0.1]) v.line(add(r, [0.08, y * 0.5, -0.3]), add(r, [0.2, y, -0.42]), T.root[0], 0.04, { part: 'arm-r', near: near + 1e-3 });
  v.mass([{ at: add(l, [0.05, -0.02, 0.1]), r: [0.09, 0.09, 0.12] }], T.gold, { part: 'arm-l', near: v.near(l) + 0.05 });
  return groove(v, [{ part: 'cap', at: [0, 0, 0.98], loose: 2 }, { part: 'arm-r', at: [0, 0.34, 0.74], loose: 3 }, { part: 'arm-l', at: [0, -0.34, 0.74], loose: 3 }], { step: 0.36, hop: 0.09, sway: 4.4, hit: 1 });
}

export const acornSprite = b.unit({
  name: 'Acorn Sprite',
  desc: 'Small, busy, and quite sure it will be a building one day.',
  tier: 1, from: 'old-hollow', worker: true,
  supply: 1, hp: 40, armor: 0, speed: 4.6, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Rake', fx: FX.gold, damage: 5, cooldown: 1.5, range: 0.5, targets: 'ground' }],
  art: model(acornSpriteArt, 0.95),
  sound: { attack: S.rustle, death: S.sigh, ready: S.rustle },
});

// --- Hare Archer -------------------------------------------------------------------

function hareArcherArt(v: View): Clips {
  const f = folk(v, { skin: T.hare, torso: T.moss, legs: T.hare, feet: T.cream, hands: T.cream, s: 0.96, hip: 0.68, hunch: 0.08, bulk: 0.76, belly: 0.84, arm: 0.9, grip: [[0.14, 0.42, 0.06], [0.54, -0.16, 0.12]] });
  leafCloak(v, f, { len: 0.78, w: 0.4, rows: [T.rust, T.crimson] });
  sash(v, f, 0.32);
  const H = add(f.head, [0.02, 0, -0.02]);
  const h = visage(v, H, { fur: T.hare, s: 0.92, r: [0.24, 0.22, 0.24], cheeks: T.cream, snout: { len: 0.09, r: 0.09, drop: 0.07, fill: T.cream, nose: '#e79a94' }, eyes: { r: 0.06, iris: C.nose, at: [0.13, 0.17, 0.05], lid: T.hare[1] } });
  // ears that go on for a while, one of them listening behind
  for (const y of [1, -1]) {
    const root = h.at(-0.05, 0.11 * y, 0.18);
    const tip = h.at(y > 0 ? -0.18 : -0.44, (y > 0 ? 0.24 : 0.3) * y, y > 0 ? 0.92 : 0.74);
    const n: V3 = [0.8, 0.8 * y, 0.2];
    const near = v.near(mid(root, tip)) + 0.02;
    v.blade(root, tip, 0.13, n, T.hare, { part: 'ears', near, at: 0.55 });
    if (v.sees(n) > 0.04) v.blade(add(root, [0.01, 0, 0.08]), mid(mid(root, tip), tip), 0.065, n, '#eeb39a', { part: 'ears', near: near + 1e-3, at: 0.5, stroke: false });
    v.blade(mid(mid(root, tip), tip), tip, 0.06, n, T.moose, { part: 'ears', near: near + 2e-3, at: 0.4, stroke: false });
  }
  // a hood of one big leaf
  leaf(v, h.at(-0.34, 0, -0.16), h.at(0.22, 0, 0.3), 0.27, [-0.5, 0, 1], T.team, { part: 'head', near: h.near + (v.sees([-1, 0, 0.6]) > 0 ? 2e-2 : 3e-4) });
  bloom(v, 'bluebell', h.at(0, 0, 0.16), 0.105, [[-0.2, 0], [0, 0.05, 1.1], [0.2, 0]], { part: 'head', near: h.near + 3e-2 });
  // a bow taller than its owner's worries, arrow on the string
  const [r, l] = f.hands;
  const near = f.near[1] + 4e-3;
  const bow: V3[] = [add(l, [-0.24, -0.02, 0.72]), add(l, [0.02, -0.04, 0.46]), add(l, [0.08, 0, 0]), add(l, [0.02, 0.04, -0.4]), add(l, [-0.24, 0.02, -0.62])];
  v.tube(bow, [0.02, 0.045, 0.055, 0.045, 0.02], T.birch, { part: 'arm-l', near });
  v.line(bow[0]!, r, C.moon, 0.018, { part: 'arm-l', near: near - 1e-3 });
  v.line(r, bow[4]!, C.moon, 0.018, { part: 'arm-l', near: near - 1e-3 });
  v.line(add(r, [-0.04, 0, 0]), add(l, [0.32, 0.02, 0.02]), T.bone[0], 0.036, { part: 'arm-l', near: near + 1e-3 });
  leaf(v, add(l, [0.24, 0.02, 0.02]), add(l, [0.46, 0.03, 0.02]), 0.055, [0, 0.4, 1], C.rune, { part: 'arm-l', near: near + 2e-3 });
  // the quiver
  const q = add(f.chest, [-0.24, 0.16, -0.24]);
  const back = v.near(f.chest) + (v.sees([-1, 0, 0]) > 0 ? 0.3 : -0.3);
  v.limb(q, add(q, [-0.1, 0.08, 0.42]), 0.085, T.oak, { part: 'body', near: back });
  for (const k of [-0.05, 0.05]) leaf(v, add(q, [-0.1, 0.08 + k, 0.42]), add(q, [-0.15, 0.1 + k * 2, 0.62]), 0.055, [1, 0, 0.2], T.gold, { part: 'body', near: back - 1e-3 });
  return groove(v, [{ part: 'head', at: add(f.chest, [0, 0, 0.16]), loose: 1.4 }, { part: 'ears', at: h.at(0, 0, 0.2), loose: 3.4 }, { part: 'arm-l', at: f.shoulders[1], loose: 1 }, { part: 'cloak', at: f.shoulders[0], loose: 2.4 }], { beat: 2.8, step: 0.42, hop: 0.12, sway: 2.4, eyes: 'head', hit: 1.5, force: 0.5 });
}

export const hareArcher = b.unit({
  name: 'Hare Archer',
  desc: 'Tall ears, long bow, light feet. After dark there is only the arrow.',
  tier: 1, from: 'whisper-bough', gas: 'none',
  supply: 1, hp: 60, armor: 0, speed: 3, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Long Bow', fx: FX.splinters, damage: 10, cooldown: 1.2, range: 5, targets: 'both', projectile: { speed: 20, look: 'spike' } }],
  night: { cloak: true },
  art: model(hareArcherArt),
  sound: { attack: S.bow, death: S.sigh, ready: S.rustle },
});

// --- Leaf Marten -------------------------------------------------------------------

function leafMartenArt(v: View): Clips {
  const f = beast(v, { fur: T.marten, legs: T.marten, paws: T.cream, belly: T.gold, s: 1.02, hip: 0.36, len: 0.5, girth: 0.22, chest: 1.12, rump: 1.05, leg: 0.08, neck: [0.3, 0, 0.3], neckR: 0.17 });
  const tail: V3[] = [f.rump, add(f.rump, [-0.26, 0, 0.1]), add(f.rump, [-0.46, 0.04, 0.34]), add(f.rump, [-0.42, 0.06, 0.62])];
  v.tube(tail, [0.09, 0.15, 0.17, 0.04], T.marten, { part: 'tail' });
  // a collar of leaves and a team harness
  v.hoop([0.18, 0, 0.44], [1, 0, 0.2], 0.24, v.ink, 0.17, { part: 'body', near: f.body + 0.03 });
  v.hoop([0.18, 0, 0.44], [1, 0, 0.2], 0.24, 'team', 0.125, { part: 'body', near: f.body + 0.031 });
  v.mass([{ at: add(f.chest, [0.2, 0, 0.1]), r: [0.14, 0.17, 0.18] }], T.gold, { part: 'body', near: v.near(add(f.chest, [0.24, 0, 0.08])) + 0.02 });
  visage(v, add(f.head, [0.05, 0, 0.02]), { fur: T.marten, s: 0.98, r: [0.24, 0.21, 0.19], cheeks: T.cream, snout: { len: 0.13, r: 0.085, drop: 0.05, fill: T.cream }, ears: { shape: 'round', len: 0.13, w: 0.09, out: 0.6, inner: '#e8b48c' }, eyes: { r: 0.052, iris: C.nose, at: [0.16, 0.12, 0.06], brow: 0.6, lid: T.marten[1] } });
  // the leaf: as wide as the marten is long, and it comes back
  const at: V3 = [-0.12, 0, 1.0];
  const near = v.near(at) + 0.1;
  v.limb([-0.12, 0, 0.62], at, 0.045, T.birch, { part: 'body', near: near - 0.02 });
  for (let i = 0; i < 3; i++) {
    const g = (i / 3) * Math.PI * 2 + 0.3;
    const d: V3 = [Math.cos(g), Math.sin(g), 0];
    leaf(v, at, add(at, [d[0] * 0.62, d[1] * 0.62, 0.02]), 0.2, UP, i === 0 ? T.team : i === 1 ? T.crimson : T.gold, { part: 'blade', near: near + i * 1e-3 });
  }
  bloom(v, 'cosmos', add(at, [0, 0, 0.05]), 0.17, [[0, 0]], { part: 'body', near: near + 0.01 });
  bloom(v, 'cosmos', [0.18, 0, 0.62], 0.11, [[-0.16, -0.04], [0.16, -0.04]], { part: 'body', near: f.body + 0.032 });
  return groove(v, [{ part: 'head', at: f.chest, loose: 1.5 }, { part: 'tail', at: f.rump, loose: 5 }], { step: 0.34, hop: 0.08, sway: 2.2, eyes: 'head', hit: 1.2, attack: [spin('blade', 0.3)], idle: [swing3(v, 'blade', 5, 4, -4)], move: [spin('blade', 1.2)] });
}

export const leafMarten = b.unit({
  name: 'Leaf Marten',
  desc: 'Throws one big leaf that visits everybody and comes home.',
  tier: 1, from: 'whisper-bough', gas: 'low',
  supply: 2, hp: 180, armor: 1, speed: 2.9, sight: 8, size: 'medium', attributes: ['light', 'bio'],
  weapons: [{ name: 'Leaf Blade', fx: FX.leaves, damage: 14, cooldown: 1.5, range: 4.5, targets: 'ground', bounce: { count: 2, range: 3, decay: 0.6 }, projectile: { speed: 13, look: 'leaf' } }],
  art: model(leafMartenArt),
  sound: { attack: S.rustle, death: S.sigh, ready: S.chirr },
});
`;export{e as default};
