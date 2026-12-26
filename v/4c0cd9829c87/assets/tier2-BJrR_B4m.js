const a=`// Druids tier 2: one who becomes a stag, one who whistles up the wind, one with thistles, and a tree with an arm.
import { area, dispel, mode, status, type Clips, type Track } from '@slopwar/api';
import { UP, add, antlers, beast, bob3, driftClips, folk, groove, mid, mul, recoil3, spin, sub, visage, walkClips, wings3, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { birch, bloom, crown, leaf, leafCloak, model, rootLegs, rune, sash, staff } from '../model.ts';

const stagHead = (v: View, H: V3, s: number, h: number, prongs: number) => {
  const f = visage(v, H, { fur: T.stag, s, r: [0.22, 0.19, 0.2], cheeks: T.cream, snout: { len: 0.24, r: 0.1, drop: 0.09, fill: T.cream, nose: C.nose }, ears: { shape: 'point', len: 0.24, w: 0.085, out: 1.2, back: 0.35, inner: '#f0bd97' }, eyes: { r: 0.05, iris: C.nose, at: [0.13, 0.14, 0.06], lid: T.stag[1] } });
  antlers(v, f.at(-0.05, 0, 0.16), h, T.bone, { w: 0.05, spread: 0.8, prongs });
  return f;
};

// --- Stag Druid --------------------------------------------------------------------

function stagDruidArt(v: View): Clips {
  const f = folk(v, { skin: T.stag, torso: T.linen, legs: T.stag, feet: T.moose, hands: T.stag, s: 1, hip: 0.64, hunch: 0.05, bulk: 0.86, belly: 0.94, grip: [[0.42, 0.44, 0.1], [0.34, -0.36, -0.12]] });
  // a robe to the knees with a leaf hem
  const robe = v.lathe([0, 0, 0.26], add(sub(f.chest, [0, 0, 0.26]), [-0.02, 0, 0]), [[0, 0.44], [0.5, 0.33], [1, 0.34]], T.linen, { part: 'body', near: f.body + 5e-4 });
  for (let i = 0; i < 7; i++) {
    const g = Math.atan2(v.c, v.s) + (i / 6 - 0.5) * Math.PI * 0.94;
    const d: V3 = [Math.cos(g), Math.sin(g), 0];
    leaf(v, add(mul(d, 0.4), [0, 0, 0.36]), add(mul(d, 0.49), [0, 0, 0.1]), 0.1, add(d, [0, 0, 0.3]), i % 2 ? T.team : T.crimson, { part: 'body', near: robe + 1e-3 + (i % 2) * 1e-4 });
  }
  leafCloak(v, f, { len: 0.7, w: 0.42, rows: [T.gold] });
  sash(v, f, 0.36);
  stagHead(v, add(f.head, [0.05, 0, 0]), 1.04, 0.62, 3);
  const [r] = f.hands;
  const near = f.near[0] + 3e-3;
  const top = add(r, [0.04, 0.04, 0.72]);
  staff(v, add(r, [-0.04, 0, -0.7]), top, 0.045, 'arm-r', near);
  v.glow(add(top, [0, 0, 0.08]), 0.32, C.rune, { part: 'arm-r', near: near + 1e-3 });
  for (const [x, z] of [[-0.18, 0.2], [0.2, 0.16], [0, 0.3]] as const) leaf(v, top, add(top, [x, 0.05, z]), 0.075, [0.3, 1, 0.2], T.gold, { part: 'arm-r', near: near + 2e-3 });
  v.mass([{ at: add(top, [0, 0, 0.05]), r: 0.08 }], ['#ffffff', C.rune], { part: 'arm-r', near: near + 3e-3 });
  bloom(v, 'gentian', add(top, [0, 0, -0.08]), 0.13, [[-0.11, 0.02], [0.11, -0.03]], { part: 'arm-r', near: near + 4e-3 });
  bloom(v, 'gentian', add(f.head, [0, 0, 0.27]), 0.14, [[-0.14, 0], [0.14, 0]], { part: 'head' });
  return groove(v, [{ part: 'head', at: add(f.chest, [0, 0, 0.14]), loose: 1.3 }, { part: 'arm-r', at: f.shoulders[0], loose: 1.4 }, { part: 'arm-l', at: f.shoulders[1], loose: 2 }, { part: 'cloak', at: f.shoulders[0], loose: 2.6 }], { beat: 3, step: 0.52, hop: 0.04, sway: 2.2, eyes: 'head', hit: 1.6, force: 0.6 });
}

function greatStagArt(v: View): Clips {
  const f = beast(v, { fur: T.stag, hip: 0.72, len: 0.5, girth: 0.36, leg: 0.085, legs: T.stag, paws: T.moose, belly: T.cream, chest: 1.2, neck: [0.3, 0, 0.44], neckR: 0.21 });
  v.mass([{ at: add(f.chest, [0.22, 0, 0.12]), r: [0.24, 0.3, 0.36] }], T.cream, { part: 'body', near: v.near(add(f.chest, [0.28, 0, 0.12])) + 0.04 });
  // the woods come along: moss, leaves, and signs that light up when he is cross
  for (const [i, [x, y]] of ([[-0.42, 0.18], [-0.42, -0.18], [-0.1, 0.2], [-0.1, -0.2], [-0.26, 0]] as const).entries()) leaf(v, [x + 0.2, y * 0.7, 1.14], [x - 0.14, y * 1.7, 1.04], 0.16, [0, y, 1], i % 2 ? T.team : T.crimson, { part: 'body', near: f.body + 0.14 + i * 1e-3 });
  for (const y of [1, -1]) { rune(v, [0.32, 0.41 * y, 0.86], [0.25, y, 0.15], 0.13, 2, f.body + 0.1); rune(v, [-0.44, 0.36 * y, 0.82], [-0.1, y, 0.15], 0.11, 0, f.body + 0.1); }
  v.mass([{ at: add(f.rump, [-0.02, 0, 0.06]), r: 0.1 }], T.cream, { part: 'body' });
  const h = stagHead(v, f.head, 1.12, 0.74, 4);
  // leaves on the antlers, because it is that time of year
  for (const y of [1, -1]) {
    leaf(v, h.at(-0.22, 0.42 * y, 0.5), h.at(-0.36, 0.64 * y, 0.48), 0.09, [0.3, 0, 1], T.crimson, { part: 'head', near: v.near(h.at(-0.2, 0.5 * y, 0.6)) + 0.02 });
    bloom(v, 'gentian', h.at(-0.1, 0.4 * y, 0.52), 0.15, [[0, 0], [0.04, 0.26, 0.85]], { part: 'head', near: v.near(h.at(-0.2, 0.5 * y, 0.6)) + 0.03 });
  }
  return groove(v, [{ part: 'head', at: f.chest, loose: 1.6 }, { part: 'rune', at: f.chest, loose: 0 }], { beat: 2.8, step: 0.46, hop: 0.1, sway: 1.6, eyes: 'head', hit: 1.2, force: 0.9 });
}

export const stagDruid = b.unit({
  name: 'Stag Druid',
  desc: 'Friends close to him mend. Annoy him and the robe comes off.',
  tier: 2, from: 'rune-ring', gas: 'high',
  supply: 2, hp: 210, armor: 1, speed: 2.7, sight: 8, size: 'medium', attributes: ['bio', 'psionic'],
  weapons: [{ name: 'Moonlight', fx: FX.moon, damage: 13, cooldown: 1.7, range: 5, targets: 'both', projectile: { speed: 14, look: 'spirit' } }],
  aura: { radius: 5, affects: 'allies', status: { hot: 1 }, fx: FX.rain },
  modes: {
    stag: {
      name: 'Great Stag', switchTime: 0.9, speed: 3.7, armor: 4, air: false,
      weapons: [{ name: 'Antlers', fx: FX.leaves, damage: 20, cooldown: 1.3, range: 0.9, targets: 'ground', cone: { arc: 80 } }],
      art: model(greatStagArt),
    },
  },
  abilities: {
    antlers: { name: 'Great Stag', fx: FX.leaves, desc: 'Drops to four hooves: faster, +3 armor, and sweeps with his antlers.', target: 'self', cooldown: 4, effect: mode('stag') },
    robe: { name: 'Back on Two', fx: FX.gold, desc: 'Stands up again and shoots moonlight.', target: 'self', cooldown: 4, effect: mode('base') },
  },
  art: model(stagDruidArt),
  sound: { attack: S.bell, death: S.bellow, ready: S.horn, ability: { antlers: S.bellow, robe: S.rustle } },
});

// --- Jay Druid ---------------------------------------------------------------------

function jayDruidArt(v: View): Clips {
  const z = 1.0;
  const body = v.mass([{ at: [-0.26, 0, z - 0.06], r: [0.34, 0.22, 0.2] }, { at: [0.06, 0, z], r: [0.32, 0.27, 0.27] }, { at: [0.16, 0, z - 0.08], r: [0.22, 0.22, 0.2], fill: T.cream }], T.jay, { part: 'body' });
  // a long barred tail
  for (const y of [0.1, -0.1, 0]) v.blade([-0.42, y * 0.6, z - 0.06], [-1.16, y * 2.4, z - 0.1], 0.13, UP, y ? T.jay : T.team, { part: 'tail', at: 0.7 });
  for (const x of [-0.76, -0.94]) v.line([x, -0.16, z - 0.07], [x, 0.16, z - 0.07], C.ink, 0.035, { part: 'tail', near: v.near([-0.7, 0, z]) + 0.05 });
  const [root, tip]: [V3, V3] = [[0.12, 0.22, z + 0.1], [-0.16, 1.42, z + 0.3]];
  for (const y of [1, -1]) {
    const part = y > 0 ? 'wing-r' : 'wing-l';
    const S1 = (p: V3): V3 => [p[0], p[1] * y, p[2]];
    const n: V3 = [0, -0.1 * y, 1];
    const near = v.near(S1(mid(root, tip)));
    for (let i = 0; i < 6; i++) {
      const p = add(root, mul(sub(tip, root), 0.3 + i * 0.13));
      v.blade(S1(p), S1(add(p, [-0.5 + i * 0.03, 0.1 + i * 0.07, -0.02])), 0.12, n, i % 2 ? T.jay : [T.jay[1], '#16285c'], { part, at: 0.6, near: near + i * 1e-3 });
    }
    v.tube([S1(root), S1(add(mid(root, tip), [0.14, 0, 0.06])), S1(tip)], [0.12, 0.1, 0.05], T.jay, { part, near: near + 0.02 });
    for (const k of [0.35, 0.5, 0.65]) v.line(S1(add(add(root, mul(sub(tip, root), k)), [0.12, 0, 0.1])), S1(add(add(root, mul(sub(tip, root), k)), [-0.12, 0, 0.08])), '#e9f6ff', 0.045, { part, near: near + 0.021 });
    v.tube([[-0.02, 0.1 * y, z - 0.22], [0.04, 0.12 * y, z - 0.42], [0.12, 0.12 * y, z - 0.5]], [0.05, 0.035, 0.03], T.moose, { part: 'body', near: body - 0.05 });
  }
  // the hood of the order, a crest that will not stay under it
  const h = visage(v, [0.42, 0, z + 0.26], { fur: T.jay, r: [0.24, 0.21, 0.21], cheeks: T.cream, eyes: { r: 0.055, iris: C.nose, white: C.eye, at: [0.14, 0.15, 0.05], brow: 0.5, lid: T.jay[1] } });
  v.lathe(h.at(0.18, 0, -0.03), [0.36, 0, -0.08], [[0, 0.09], [0.5, 0.06], [1, 0.006]], T.slate, { part: 'head', near: h.on([1, 0, 0], 6) });
  for (const [i, x] of [0.08, -0.02, -0.12].entries()) v.blade(h.at(x, 0, 0.17), h.at(x - 0.26, 0, 0.44 - i * 0.07), 0.075, [0, 1, 0.1], T.jay, { part: 'head', near: h.near - 1e-3 - i * 1e-4 });
  const collar = add([0.24, 0, z + 0.1], [0, 0, 0]);
  v.hoop(collar, [1, 0, 0.7], 0.25, v.ink, 0.15, { part: 'body', near: body + 0.1 });
  v.hoop(collar, [1, 0, 0.7], 0.25, 'team', 0.11, { part: 'body', near: body + 0.101 });
  bloom(v, 'marigold', [-0.04, 0, z + 0.24], 0.12, [[-0.17, -0.02], [0, 0.05, 1.1], [0.17, -0.02]], { part: 'body', near: body + 0.7 });
  // his own small whirlwind, carried underneath
  for (const [i, r] of [0.26, 0.18, 0.1].entries()) v.disc([0.06, 0, 0.44 - i * 0.14], UP, r, '#cfeaff30', { part: 'gust', stroke: '#e6f5ff', width: 0.035, near: v.near([0, 0, 0.3]) - 0.5 + i * 1e-3 });
  leaf(v, [0.2, 0.1, 0.4], [0.34, 0.16, 0.36], 0.05, UP, T.crimson, { part: 'gust', near: v.near([0, 0, 0.3]) - 0.4 });
  const parts = ['body', 'head', 'tail'];
  return driftClips(v, parts, { period: 2.2, up: 0.05, parts: ['wing-r', 'wing-l', 'gust'], idle: [...wings3(v, root, tip, 1.1, 22, -16), spin('gust', 1.1)], move: [...wings3(v, root, tip, 0.6, 30, -24), spin('gust', 0.7)], attack: [...wings3(v, root, tip, 0.9, 40, -36), spin('gust', 0.4)] });
}

export const jayDruid = b.unit({
  name: 'Jay Druid',
  desc: 'Sees everything, comments on most of it. Lifts one enemy into a whirlwind.',
  tier: 2, from: 'rune-ring', detector: true,
  supply: 2, hp: 95, armor: 0, speed: 3.9, sight: 11, size: 'medium', attributes: ['light', 'bio', 'psionic'], air: true,
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Gust', fx: FX.gust, damage: 10, cooldown: 1.4, range: 5, targets: 'both', projectile: { speed: 15, look: 'feather' } }],
  abilities: {
    whirl: {
      name: 'Whirlwind', fx: FX.gust, desc: 'One enemy spins in the air for 4 seconds, unable to do anything.',
      target: 'enemy', range: 7, energy: 100, cooldown: 10, autocast: true, only: { units: true },
      effect: status({ stun: true }, 4),
    },
  },
  art: model(jayDruidArt),
  sound: { attack: S.gust, death: S.sigh, ready: S.chirr, ability: { whirl: S.gust } },
});

// --- Fawn Warden -------------------------------------------------------------------

function fawnWardenArt(v: View): Clips {
  const f = beast(v, { fur: T.fawn, s: 0.98, hip: 0.66, len: 0.4, girth: 0.25, leg: 0.06, legs: T.fawn, paws: T.moose, belly: T.cream, chest: 1.1, neck: [0.22, 0, 0.44], neckR: 0.14 });
  // spots, a blanket with a leaf fringe
  for (const [i, [x, y, z]] of ([[-0.44, 0.2, 0.92], [-0.32, 0.25, 0.82], [-0.52, 0.2, 0.78], [-0.44, -0.2, 0.92], [-0.32, -0.25, 0.82], [-0.52, -0.2, 0.78]] as const).entries()) v.disc([x, y, z], [-0.2, y * 4, 0.6], 0.045, T.cream[0], { part: 'body', near: v.onto(f.body, [-0.2, y * 4, 0.6], 6 + i) });
  const cloth = v.lathe([-0.22, 0, 0.76], [0.4, 0, 0.02], [[0, 0.265], [0.5, 0.26], [1, 0.285]], T.team, { part: 'body', near: f.body + 2e-3, sharp: true });
  for (const x of [-0.21, 0.17]) v.hoop([x, 0, 0.77], [1, 0, 0], 0.28, C.gold, 0.045, { part: 'body', near: cloth + 1e-3 });
  // panniers full of thistles
  for (const y of [1, -1]) {
    const at: V3 = [-0.02, 0.32 * y, 0.74];
    const near = v.near(at) + 0.04;
    v.lathe(add(at, [0, 0, -0.14]), [0, 0.02 * y, 0.28], [[0, 0.1], [0.5, 0.15], [1, 0.15]], T.oak, { part: 'body', near });
    for (const x of [-0.08, 0.06]) { v.line(add(at, [x, 0, 0.1]), add(at, [x * 1.6, 0.06 * y, 0.3]), T.moss[0], 0.03, { part: 'body', near: near - 1e-3 }); bloom(v, 'thistle', add(at, [x * 1.6, 0.06 * y, 0.33]), 0.1, [[0, 0]], { part: 'body', near: near + 1e-3 }); }
  }
  v.mass([{ at: add(f.rump, [-0.03, 0, 0.04]), r: [0.08, 0.07, 0.11] }], T.cream, { part: 'body' });
  const h = visage(v, f.head, { fur: T.fawn, s: 1.02, r: [0.22, 0.2, 0.21], cheeks: T.cream, snout: { len: 0.16, r: 0.085, drop: 0.08, fill: T.cream, nose: C.nose }, ears: { shape: 'point', len: 0.27, w: 0.1, out: 1.25, back: 0.3, inner: '#f6c9a8' }, eyes: { r: 0.075, iris: C.nose, at: [0.12, 0.15, 0.05], lid: T.fawn[1] } });
  for (const y of [1, -1]) v.tube([h.at(-0.03, 0.08 * y, 0.17), h.at(-0.06, 0.13 * y, 0.28), h.at(-0.02, 0.16 * y, 0.36)], [0.035, 0.028, 0.014], T.bone, { part: 'head' });
  // a wreath, because the job has a uniform
  for (let i = 0; i < 6; i++) {
    const g = (i / 6) * Math.PI * 2 + 0.3;
    const at = h.at(-0.05 + Math.cos(g) * 0.17, Math.sin(g) * 0.2, 0.17 + Math.cos(g) * 0.03);
    leaf(v, at, add(at, [Math.cos(g + 0.8) * 0.13, Math.sin(g + 0.8) * 0.13, 0.06]), 0.055, [0, 0, 1], i % 2 ? T.crimson : T.gold, { part: 'head', near: h.near + (v.sees([Math.cos(g), Math.sin(g), 0.4]) > 0 ? 6e-3 : -2e-3) + i * 1e-4 });
  }
  bloom(v, 'thistle', h.at(-0.05, 0, 0.27), 0.1, [[-0.13, 0], [0.13, 0]], { part: 'head', near: h.near + 8e-3 });
  return groove(v, [{ part: 'head', at: f.chest, loose: 2 }], { beat: 2.4, step: 0.36, hop: 0.13, sway: 2, eyes: 'head', hit: 1.1, force: 0.6 });
}

export const fawnWarden = b.unit({
  name: 'Fawn Warden',
  desc: 'Thistles that sting for a while. Has no patience for magic, yours or theirs.',
  tier: 2, from: 'rune-ring', gas: 'low',
  supply: 2, hp: 115, armor: 0, speed: 3.6, sight: 9, size: 'medium', attributes: ['light', 'bio'],
  weapons: [{ name: 'Thistle', fx: FX.thorn, damage: 9, cooldown: 1.4, range: 4.5, targets: 'both', slow: { amount: 0.2, duration: 1.5 }, onHit: { status: { dot: 2 }, duration: 2 }, projectile: { speed: 16, look: 'spike' } }],
  abilities: {
    hush: {
      name: 'Clear Air', fx: FX.rain, desc: 'Wipes every spell off everyone in a small area.',
      target: 'point', range: 6, cooldown: 14, autocast: true,
      effect: area(2.5, 'all', dispel()),
    },
  },
  art: model(fawnWardenArt),
  sound: { attack: S.bow, death: S.sigh, ready: S.chirr, ability: { hush: S.bell } },
});

// --- Trebuchet Oak -----------------------------------------------------------------

function trebuchetOakArt(v: View): Clips {
  rootLegs(v, 1);
  const trunk = v.lathe([-0.04, 0, 0.34], [-0.06, 0, 0.92], [[0, 0.36], [0.2, 0.42], [0.6, 0.36], [1, 0.42]], T.oak, { part: 'body' });
  for (const [g, z] of [[0.5, 0.66], [-0.5, 0.9], [2.4, 0.7], [-2.3, 0.86]] as const) { const d: V3 = [Math.cos(g), Math.sin(g), 0]; if (v.sees(d) > 0.05) v.line(add(mul(d, 0.38), [-0.06, 0, z - 0.13]), add(mul(d, 0.38), [-0.06, 0, z + 0.13]), T.oak[1], 0.035, { part: 'body', near: trunk + 1e-3 }); }
  v.hoop([-0.06, 0, 0.5], UP, 0.41, v.ink, 0.17, { part: 'body', near: trunk + 2e-3 });
  v.hoop([-0.06, 0, 0.5], UP, 0.41, 'team', 0.12, { part: 'body', near: trunk + 3e-3 });
  // an old face: two knots and a crack
  for (const y of [1, -1]) { v.glow([0.36, 0.17 * y, 0.86], 0.15, C.amber, { part: 'body', near: v.onto(trunk + 4e-3, [1, 0.3 * y, 0]) }); v.disc([0.36, 0.17 * y, 0.86], [1, 0.3 * y, 0.05], 0.08, C.eye, { part: 'body', near: trunk + 5e-3, stroke: v.ink, width: 0.04 }); }
  if (v.sees([1, 0, 0]) > 0.1) v.curve([[0.38, -0.12, 0.7], [0.41, 0, 0.67], [0.38, 0.12, 0.71]], v.ink, 0.04, { part: 'body', near: trunk + 5e-3 });
  v.disc([-0.1, 0, 1.26], UP, 0.4, '#d9a873', { part: 'body', near: trunk + 6e-3, stroke: v.ink, width: 0.03 });
  v.disc([-0.1, 0, 1.262], UP, 0.24, '#c08a58', { part: 'body', near: trunk + 7e-3, stroke: T.oak[1], width: 0.02 });
  // the arm: a birch, bent back, with a rock in its hand
  const hinge: V3 = [-0.06, 0, 1.24];
  const cup: V3 = [-0.92, 0, 1.6];
  const back = v.near(hinge) + 0.12;
  for (const y of [1, -1]) v.limb([-0.04, 0.24 * y, 1.18], [0.0, 0.14 * y, 1.56], 0.06, T.root, { part: 'body', near: back + v.c * 0.02 * y });
  birch(v, [[0.34, 0, 1.36], hinge, [-0.5, 0, 1.36], cup], [0.1, 0.1, 0.08, 0.06], { part: 'arm', near: back + 0.03, dashes: 4 });
  v.mass([{ at: [0.4, 0, 1.36], r: [0.15, 0.15, 0.16] }], T.slate, { part: 'arm', near: back + 0.031 });
  for (const [x, y] of [[-0.2, 0.2], [-0.2, -0.2], [0.18, 0.12], [0.18, -0.12]] as const) v.tube([cup, add(cup, [x * 0.7, y, 0.04]), add(cup, [x, y * 1.1, 0.24])], [0.05, 0.04, 0.02], T.birch, { part: 'arm', near: back + 0.034 });
  v.mass([{ at: add(cup, [0, 0, 0.2]), r: [0.2, 0.19, 0.18] }, { at: add(cup, [0.02, 0, 0.32]), r: [0.13, 0.13, 0.06], fill: T.moss }], T.stone, { part: 'load', near: back + 0.036 });
  // what is left of the foliage
  for (const [i, [x, y, z]] of ([[-0.1, 0.4, 1.3], [-0.1, -0.4, 1.3], [0.24, 0.3, 1.24], [0.24, -0.3, 1.24], [-0.42, 0.24, 1.22], [-0.42, -0.24, 1.22]] as const).entries()) leaf(v, [x, y * 0.7, z - 0.04], [x * 1.4, y * 1.6, z + 0.04], 0.12, [0, 0, 1], i % 2 ? T.gold : T.crimson, { part: 'body', near: v.near([x, y, z]) + 0.02 });
  bloom(v, 'dogwood', [-0.08, 0, 1.18], 0.12, [[-0.42, 0.02], [-0.16, -0.12, 1.1], [0.16, -0.12], [0.42, 0.02, 1.1]], { part: 'body', near: v.near([-0.08, 0, 1.18]) + 0.5 });
  const w = walkClips(v, { period: 0.95, stride: 0.13, parts: ['arm', 'load'], idle: [bob3(v, 'arm', 3, 0.015), bob3(v, 'load', 3, 0.015)], move: [bob3(v, 'arm', 0.95, 0.04), bob3(v, 'load', 0.95, 0.04)] });
  const fling: Track = v.swivel('arm', hinge, cup, [0, 1, 0], 3, [[0, 0], [0.08, 12], [0.16, -105], [0.24, -92], [0.4, -96], [0.8, 0], [1, 0]].map(([t, d]) => [t!, -d!] as const));
  return { ...w, attack: [recoil3(v, 'body', 3, 0.05), fling, v.track('load', 3, [{ t: 0, alpha: 1 }, { t: 0.08, move: [-0.03, 0, -0.03], alpha: 1 }, { t: 0.12, move: [0.3, 0, 0.36], alpha: 1 }, { t: 0.15, move: [0.5, 0, 0.4], alpha: 0 }, { t: 0.82, alpha: 0 }, { t: 0.92, alpha: 1 }, { t: 1, alpha: 1 }])] };
}

export const trebuchetOak = b.unit({
  name: 'Trebuchet Oak',
  desc: 'Four hundred years old. Took up throwing late, and regrets nothing.',
  tier: 2, from: 'root-cradle', gas: 'normal',
  supply: 2, hp: 165, armor: 1, speed: 2, sight: 9, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Old Stone', fx: FX.stone, damage: 30, cooldown: 3, range: 11, minRange: 3, targets: 'ground', splash: { radius: 1.3, falloff: 'linear' }, bonus: { structure: 25 }, projectile: { speed: 9, look: 'stone' } }],
  art: model(trebuchetOakArt),
  sound: { attack: S.fling, death: S.fall, ready: S.creak },
});

// --- Treeling ----------------------------------------------------------------------

function treelingArt(v: View): Clips {
  for (const [y, part] of [[1, 'legs-a'], [-1, 'legs-b']] as const) v.tube([[0, 0.12 * y, 0.5], [0.05, 0.2 * y, 0.26], [0.16, 0.24 * y, 0.05]], [0.12, 0.09, 0.05], T.root, { part });
  const body = birch(v, [[0, 0, 0.36], [0.03, 0, 0.68], [0, 0, 1.0]], [0.2, 0.21, 0.18], { part: 'body', dashes: 3 });
  for (const y of [1, -1]) v.disc([0.2, 0.09 * y, 0.82], [1, 0.4 * y, 0.05], 0.055, C.rune, { part: 'body', near: body + 2e-3, stroke: v.ink, width: 0.035 });
  v.hoop([0.02, 0, 0.58], UP, 0.21, v.ink, 0.13, { part: 'body', near: body + 2e-3 });
  v.hoop([0.02, 0, 0.58], UP, 0.21, 'team', 0.09, { part: 'body', near: body + 3e-3 });
  crown(v, [-0.03, 0, 1.24], 0.36, { part: 'crown', near: body + 0.05 });
  bloom(v, 'cherry', [-0.03, 0, 1.24], 0.12, [[-0.26, -0.04], [-0.04, 0.18, 1.1], [0.14, -0.1], [0.3, 0.1]], { part: 'crown', near: body + 0.051 });
  for (const y of [1, -1]) {
    const part = y > 0 ? 'arm-r' : 'arm-l';
    v.tube([[0.02, 0.18 * y, 0.84], [0.12, 0.44 * y, 0.72], [0.4, 0.42 * y, 0.6]], [0.075, 0.06, 0.05], T.birch, { part });
    for (const k of [-0.1, 0.02, 0.12]) v.line([0.4, 0.42 * y, 0.6], [0.56, (0.42 + k) * y, 0.52 + Math.abs(k) * 0.5], T.root[0], 0.035, { part, near: v.near([0.44, 0.44 * y, 0.6]) + 0.02 });
  }
  return groove(v, [{ part: 'crown', at: [0, 0, 1], loose: 2.6 }, { part: 'arm-r', at: [0, 0.18, 0.84], loose: 3 }, { part: 'arm-l', at: [0, -0.18, 0.84], loose: 3 }], { step: 0.44, hop: 0.05, sway: 4, hit: 1.1 });
}

export const treeling = b.unit({
  name: 'Treeling',
  desc: 'A very young tree with somewhere to be.',
  tier: 2,
  supply: 1, hp: 105, armor: 0, speed: 3, sight: 7, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Twigs', fx: FX.splinters, damage: 9, cooldown: 1.2, range: 0.6, targets: 'ground' }],
  art: model(treelingArt),
  sound: { attack: S.creak, death: S.fall, ready: S.rustle },
});
`;export{a as default};
