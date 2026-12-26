const n=`// Nocturnals tier 1: the gravedigger, the thief with the bin lid and a cushion full of needles.
import { status, type Clips } from '@slopwar/api';
import { add, beast, folk, groove, mul, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { FX, S, T } from '../art.ts';
import { candle, model, nightHead } from '../model.ts';

// --- Sexton ------------------------------------------------------------------------

function sextonArt(v: View): Clips {
  const f = folk(v, { skin: T.mole, torso: T.night, legs: T.night, feet: T.wood, hands: T.pink, s: 0.92, hip: 0.36, hunch: 0.32, bulk: 1.04, belly: 1.2, arm: 1.05, grip: [[0.42, 0.46, -0.1], [0.4, -0.42, -0.2]] });
  // a coat with a torn tail and a team muffler
  for (const y of [1, -1]) v.blade(add(f.hips, [-0.22, 0.12 * y, 0.1]), add(f.hips, [-0.5, 0.2 * y, -0.32]), 0.14, [-1, 0, 0.4], T.night, { part: 'body', at: 0.6 });
  v.hoop(add(f.chest, [0.03, 0, 0.18]), [0.3, 0, 1], 0.27, v.ink, 0.19, { part: 'body', near: f.body + 0.12 });
  v.hoop(add(f.chest, [0.03, 0, 0.18]), [0.3, 0, 1], 0.27, 'team', 0.14, { part: 'body', near: f.body + 0.121 });
  const h = nightHead(v, add(f.head, [0.05, 0, -0.02]), { fur: T.mole, s: 1.06, snout: { len: 0.19, r: 0.1, drop: 0.05, fill: T.mole, nose: '#ff9fb0' }, gaze: { r: 0.075, at: [0.2, 0.11, 0.07], white: '#fff6c9' } });
  // the tall hat of the trade, with a candle for a feather
  const hat = v.lathe(h.at(-0.05, 0, 0.17), [-0.07, 0, 0.36], [[0, 0.2], [0.8, 0.22], [1, 0.21]], T.night, { part: 'head', near: h.near + 8e-4, sharp: true });
  v.disc(h.at(-0.04, 0, 0.18), [-0.18, 0, 1], 0.33, T.night[0], { part: 'head', near: h.near + 7e-4, stroke: v.ink, width: 0.03 });
  v.hoop(h.at(-0.06, 0, 0.26), [-0.2, 0, 1], 0.215, 'team', 0.09, { part: 'head', near: hat + 1e-4 });
  candle(v, h.at(-0.12, 0, 0.53), 0.13, 0.055, hat + 2e-4, { part: 'head', halo: 0.26 });
  // the shovel
  const [r] = f.hands;
  const near = f.near[0] + 3e-3;
  v.limb(add(r, [-0.12, -0.02, 0.62]), add(r, [0.1, 0.04, -0.26]), 0.034, T.wood, { part: 'arm-r', near: near - 6e-3 });
  v.limb(add(r, [-0.13, -0.12, 0.63]), add(r, [-0.13, 0.08, 0.63]), 0.034, T.wood, { part: 'arm-r', near: near - 5e-3 });
  v.blade(add(r, [0.08, 0.03, -0.2]), add(r, [0.24, 0.07, -0.62]), 0.16, [1, 0.2, 0.4], T.iron, { part: 'arm-r', near: near - 4e-3, at: 0.4 });
  return groove(v, [{ part: 'head', at: add(f.chest, [0, 0, 0.16]), loose: 1.5 }, { part: 'arm-r', at: f.shoulders[0], loose: 2.2 }, { part: 'arm-l', at: f.shoulders[1], loose: 2 }], { step: 0.46, hop: 0.03, sway: 3.4, eyes: 'head', hit: 1 });
}

export const sexton = b.unit({
  name: 'Sexton',
  desc: 'Digs graves, foundations and gold. Starts a building and lets the mist finish it.',
  tier: 1, from: 'old-crypt', worker: true,
  supply: 1, hp: 42, armor: 0, speed: 4.3, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Spade', fx: FX.bone, damage: 5, cooldown: 1.4, range: 0.5, targets: 'ground' }],
  art: model(sextonArt),
  sound: { attack: S.clank, death: S.sigh, ready: S.creak },
});

// --- Scrap Raccoon -----------------------------------------------------------------

function scrapRaccoonArt(v: View): Clips {
  const f = folk(v, { skin: T.raccoon, feet: T.mask, hands: T.mask, s: 0.92, hip: 0.44, hunch: 0.45, bulk: 0.94, belly: 1.05, grip: [[0.06, 0.6, 0.12], [0.5, -0.3, 0.02]] });
  // a waistcoat out of someone's curtains
  v.hoop(add(f.hips, [0.02, 0, 0.14]), [0.2, 0, 1], 0.31, v.ink, 0.3, { part: 'body', near: f.body + 8e-4 });
  v.hoop(add(f.hips, [0.02, 0, 0.14]), [0.2, 0, 1], 0.31, 'team', 0.25, { part: 'body', near: f.body + 9e-4 });
  // the tail, in rings
  const tail: V3[] = [add(f.hips, [-0.22, 0, 0.0]), add(f.hips, [-0.5, 0.05, 0.02]), add(f.hips, [-0.78, 0.02, 0.24]), add(f.hips, [-0.86, 0, 0.5])];
  const t = v.tube(tail, [0.09, 0.15, 0.17, 0.05], T.raccoon, { part: 'tail' });
  for (const [i, k] of [0.32, 0.55, 0.78].entries()) {
    const p = add(tail[0]!, [-0.2 - i * 0.2, 0.03, i === 0 ? 0 : i === 1 ? 0.1 : 0.32]);
    v.mass([{ at: p, r: [0.06, 0.13 + k * 0.03, 0.14] , pitch: i * 28 }], T.mask, { part: 'tail', near: t + 1e-3, outline: false });
  }
  const h = nightHead(v, add(f.head, [0.06, 0, -0.03]), { fur: T.raccoon, s: 1.08, cheeks: T.possum, snout: { len: 0.13, r: 0.095, fill: T.possum }, ears: { shape: 'round', len: 0.16, w: 0.1, out: 0.55, fill: T.mask, inner: '#b3b2c2' }, gaze: { r: 0.072, at: [0.2, 0.115, 0.07], brow: 0.6 } });
  // the mask it was born in
  for (const y of [1, -1]) if (v.sees([0.8, 0.55 * y, 0.1]) > -0.1) v.mass([{ at: h.at(0.15, 0.13 * y, 0.055), r: [0.1, 0.13, 0.085] }], T.mask, { part: 'head', near: h.near + 0.3e-4, outline: false });
  // a railing and a bin lid
  const [r, l] = f.hands;
  const near = f.near[0] + 3e-3;
  v.limb(add(r, [0.18, -0.06, -0.2]), add(r, [-0.34, 0.12, 0.52]), 0.036, T.iron, { part: 'arm-r', near: near - 5e-3 });
  v.blade(add(r, [-0.28, 0.1, 0.44]), add(r, [-0.5, 0.18, 0.76]), 0.09, [0, 1, 0.2], T.iron, { part: 'arm-r', near: near - 4e-3, at: 0.4 });
  const n: V3 = [1, -0.35, 0.15];
  const lid = v.near(l) + (v.sees(n) > 0 ? 0.24 : -0.24);
  v.disc(add(l, [0.04, 0, 0]), n, 0.35, T.iron[0], { part: 'arm-l', near: lid, both: true, stroke: v.ink, width: 0.035 });
  if (v.sees(n) > 0) {
    v.disc(add(l, [0.06, 0, 0]), n, 0.24, '#aab0c8', { part: 'arm-l', near: lid + 1e-3, stroke: T.iron[1], width: 0.022 });
    v.disc(add(l, [0.08, -0.01, 0]), n, 0.1, 'team', { part: 'arm-l', near: lid + 2e-3, stroke: v.ink, width: 0.022 });
  }
  return groove(v, [{ part: 'head', at: add(f.chest, [0, 0, 0.14]), loose: 1.6 }, { part: 'arm-r', at: f.shoulders[0], loose: 3 }, { part: 'arm-l', at: f.shoulders[1], loose: 1.4 }, { part: 'tail', at: f.hips, loose: 4 }], { step: 0.3, hop: 0.05, sway: 3.6, eyes: 'head', hit: 0.8 });
}

export const scrapRaccoon = b.unit({
  name: 'Scrap Raccoon',
  desc: 'Quick hands, stolen armour. Works faster after dark.',
  tier: 1, from: 'open-graves', gas: 'none',
  supply: 1, hp: 100, armor: 0, speed: 3.7, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Railing', fx: FX.scrap, damage: 10, cooldown: 0.95, range: 0.9, targets: 'ground' }],
  night: { attackSpeed: 0.15 },
  art: model(scrapRaccoonArt),
  sound: { attack: S.clank, death: S.sigh, ready: S.scratch },
});

// --- Quill Porcupine ---------------------------------------------------------------

function quillPorcupineArt(v: View): Clips {
  const f = beast(v, { fur: T.porcupine, paws: T.pink, s: 1.05, hip: 0.34, len: 0.38, girth: 0.32, chest: 1.0, rump: 1.12, leg: 0.09, neck: [0.36, 0, 0.1], neckR: 0.18, belly: T.jackal });
  // needles in four rows, the longest at the back
  for (const [row, x] of [0.2, -0.04, -0.28, -0.5].entries()) for (let i = 0; i < 5; i++) {
    const g = ((i - 2) / 2) * 1.05;
    const d: V3 = [-0.55 - row * 0.16, Math.sin(g) * 0.8, Math.cos(g)];
    const len = 0.42 + row * 0.11;
    const root: V3 = add([x, 0, 0.5], [0, Math.sin(g) * 0.26, Math.cos(g) * 0.24]);
    const tip = add(root, mul(d, len));
    v.lathe(root, mul(d, len), [[0, 0.055], [0.6, 0.04], [1, 0.003]], i % 2 === row % 2 ? T.quill : T.mask, { part: 'quills', near: v.near(root) + 0.12 + tip[2] * 0.02, width: 0.018 });
  }
  // a saddle strap in the clan's colour with a bell nobody rings
  v.hoop([0.32, 0, 0.44], [1, 0, 0.1], 0.35, v.ink, 0.13, { part: 'body', near: f.body + 0.2 });
  v.hoop([0.32, 0, 0.44], [1, 0, 0.1], 0.35, 'team', 0.09, { part: 'body', near: f.body + 0.201 });
  nightHead(v, add(f.head, [0.06, 0, 0.06]), { fur: T.porcupine, s: 1.0, r: [0.25, 0.23, 0.21], cheeks: T.jackal, snout: { len: 0.13, r: 0.1, fill: T.jackal, nose: '#e88a98' }, ears: { shape: 'round', len: 0.1, w: 0.07, out: 0.9, fill: T.porcupine, inner: '#e8a0a8' }, gaze: { r: 0.075, at: [0.17, 0.13, 0.07] } });
  const bristle = v.dance('quills', f.back, 1.3, [{ t: 0, turn: 0 }, { t: 0.18, turn: -9 * v.c, stretch: 1.16 }, { t: 0.32, turn: 12 * v.c, stretch: 0.9 }, { t: 0.55, turn: 0 }, { t: 1, turn: 0 }]);
  const g = groove(v, [{ part: 'head', at: f.chest, loose: 1.4 }, { part: 'quills', at: f.back, loose: 1.6 }], { step: 0.36, hop: 0.03, sway: 2.4, eyes: 'head', hit: 1.3, force: 0.5 });
  return { ...g, attack: [...g.attack!.filter((t) => t.part !== 'quills'), bristle] };
}

export const quillPorcupine = b.unit({
  name: 'Quill Porcupine',
  desc: 'Throws needles at ground and sky. Goes to ground when it hurts.',
  tier: 1, from: 'open-graves',
  supply: 2, hp: 100, armor: 0, speed: 2.7, sight: 8, size: 'medium', attributes: ['light', 'bio'],
  weapons: [{ name: 'Quills', fx: FX.bone, damage: 8, hits: 2, cooldown: 1.25, range: 5, targets: 'both', projectile: { speed: 17, look: 'spike' } }],
  abilities: {
    dig: {
      name: 'Go to Ground', fx: FX.grave, desc: 'Hidden under the soil for 6 seconds, healing 6 a second. It cannot move.',
      target: 'self', cooldown: 45,
      effect: status({ cloak: true, root: true, hot: 6 }, 6),
    },
  },
  art: model(quillPorcupineArt),
  sound: { attack: S.quill, death: S.sigh, ready: S.scratch, ability: { dig: S.scratch } },
});
`;export{n as default};
