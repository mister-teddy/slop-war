const e=`// Nocturnals tier 3: the butcher and the thing that sleeps in the bell tower.
import { damage, projectile, pull, sequence, status, type Clips } from '@slopwar/api';
import { UP, add, along, driftClips, folk, groove, pulse, sway, wings3, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { lace, leatherWing, model, nightHead } from '../model.ts';
import { skull } from './tier2.ts';

// --- Hyena Butcher -----------------------------------------------------------------

function hyenaButcherArt(v: View): Clips {
  const s = 1.24;
  const f = folk(v, { skin: T.hyena, legs: T.night, feet: T.mask, hands: T.hyena, s, hip: 0.42, hunch: 0.5, bulk: 1.34, belly: 1.16, arm: 1.12, grip: [[0.14, 0.78, 0.02], [0.44, -0.6, -0.36]] });
  // an apron that has seen things
  const front: V3 = [1, 0, 0.05];
  if (v.sees(front) > 0.02) {
    v.face([add(f.chest, [0.4, 0.2, 0.0]), add(f.chest, [0.4, -0.2, 0.0]), add(f.hips, [0.52, -0.4, -0.1]), add(f.hips, [0.46, -0.36, -0.52]), add(f.hips, [0.46, 0.36, -0.52]), add(f.hips, [0.52, 0.4, -0.1])], [C.lace, '#b9a9bd'], { part: 'body', both: true, near: f.body + 1e-3 });
    for (const [y, z, r] of [[0.14, -0.2, 0.1], [-0.16, -0.34, 0.075], [0.02, -0.02, 0.06], [-0.05, -0.42, 0.05]] as const) v.disc(add(f.hips, [0.53, y, z + 0.1]), front, r, C.wine, { part: 'body', near: f.body + 2e-3 });
  }
  v.hoop(add(f.hips, [0, 0, 0.16]), UP, 0.56, v.ink, 0.17, { part: 'body', near: f.body + 3e-3 });
  v.hoop(add(f.hips, [0, 0, 0.16]), UP, 0.56, 'team', 0.12, { part: 'body', near: f.body + 4e-3 });
  // spots and a mane that stands up when it laughs
  for (const [x, y, z] of [[-0.44, 0.2, 0.0], [-0.46, -0.16, -0.18], [-0.4, 0.08, 0.24], [-0.36, -0.34, 0.12]] as const) v.disc(add(f.chest, [x, y, z]), [-1, y, 0.4], 0.09, '#6e533d', { part: 'body', near: v.onto(f.body, [-1, y, 0.4], 5) });
  const H = add(f.head, [0.12, 0, -0.04]);
  for (let i = 0; i < 6; i++) v.blade(add(H, [0.06 - i * 0.12, 0, 0.24 - i * 0.05]), add(H, [-0.1 - i * 0.17, 0, 0.62 - i * 0.11]), 0.1, [0.2, 1, 0], T.mask, { part: 'head', at: 0.4, near: v.near(H) - 0.03 - i * 0.01 });
  const h = nightHead(v, H, { fur: T.hyena, s: s * 1.02, snout: { len: 0.2, r: 0.13, drop: 0.07, fill: T.mask }, ears: { shape: 'round', len: 0.22, w: 0.13, out: 0.7, fill: T.hyena, inner: '#5a4038' }, gaze: { r: 0.07, at: [0.2, 0.13, 0.08], brow: 0.9 } });
  if (v.sees([1, 0, 0]) > 0) {
    v.curve([h.at(0.3, -0.14, -0.13), h.at(0.42, 0, -0.19), h.at(0.3, 0.14, -0.13)], C.lace, 0.075, { part: 'head', near: h.near + 9e-4 });
    v.curve([h.at(0.3, -0.14, -0.13), h.at(0.42, 0, -0.19), h.at(0.3, 0.14, -0.13)], v.ink, 0.018, { part: 'head', near: h.near + 10e-4 });
  }
  // the cleaver
  const [r, l] = f.hands;
  const near = f.near[0] + (v.sees([0.5, 1, 0]) > 0 ? 6e-3 : -6e-3);
  const n: V3 = [0.3, 0.95, 0];
  v.limb(add(r, [0.14, 0, -0.24]), add(r, [-0.18, 0, 0.3]), 0.055, T.wood, { part: 'arm-r', near });
  const P = (x: number, z: number): V3 => add(r, [x - z * 0.62, 0.02 - x * 0.3, z]);
  v.face([P(-0.14, 0.26), P(0.46, 0.34), P(0.56, 1.0), P(0.02, 1.04), P(-0.14, 0.9)], T.iron, { part: 'arm-r', both: true, near: near + 1e-3, out: n, width: 0.035 });
  v.line(P(0.47, 0.36), P(0.56, 0.98), '#e4e8f6', 0.07, { part: 'arm-r', near: near + 2e-3 });
  v.disc(P(0.04, 0.86), n, 0.06, v.ink, { part: 'arm-r', near: near + 2e-3, both: true });
  // the hook, and enough chain
  const c: V3[] = [l, add(l, [0.12, -0.1, -0.24]), add(l, [0.02, -0.04, -0.46])];
  for (const k of [0.2, 0.42, 0.64, 0.86]) v.disc(along(c, k), [0.4, -1, 0.3], 0.07, T.iron[0], { part: 'arm-l', near: f.near[1] + 4e-3, both: true, stroke: v.ink, width: 0.03 });
  const e = c[2]!;
  v.tube([e, add(e, [0.04, 0, -0.2]), add(e, [0.26, 0.0, -0.24]), add(e, [0.32, 0, -0.02])], [0.05, 0.055, 0.05, 0.008], T.iron, { part: 'arm-l', near: f.near[1] + 5e-3 });
  return groove(v, [{ part: 'head', at: add(f.chest, [0.12, 0, 0.14]), loose: 1.5 }, { part: 'arm-r', at: f.shoulders[0], loose: 2.4 }, { part: 'arm-l', at: f.shoulders[1], loose: 2.2 }], { beat: 2.6, step: 0.62, hop: 0.05, sway: 2.8, eyes: 'head', hit: 1.5, force: 1.3 });
}

export const hyenaButcher = b.unit({
  name: 'Hyena Butcher',
  desc: 'Hooks one from the back row, laughs, and cuts through three at the front.',
  tier: 3, from: 'open-graves', requires: ['midnight-court'],
  supply: 4, hp: 520, armor: 2, speed: 2.7, sight: 9, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Cleaver', fx: FX.wine, damage: 36, cooldown: 1.5, range: 1, targets: 'ground', cone: { arc: 110 } }],
  abilities: {
    hook: {
      name: 'Meat Hook', fx: FX.wine, desc: 'Drags one enemy 5 tiles closer, for 30 damage and a 1 second stun.',
      target: 'enemy', range: 7, cooldown: 14, autocast: true, only: { units: true },
      effect: projectile(20, 'axe', sequence(damage(30), pull(5), status({ stun: true }, 1))),
    },
  },
  art: model(hyenaButcherArt),
  sound: { attack: S.chop, death: S.cackle, ready: S.cackle, ability: { hook: S.clank } },
});

// --- Vesper ------------------------------------------------------------------------

function vesperArt(v: View): Clips {
  const z = 0.98;
  // a spine like a staircase
  const spine: V3[] = [[-1.5, 0, z - 0.06], [-0.9, 0, z - 0.1], [-0.2, 0, z + 0.06], [0.5, 0, z + 0.1], [0.98, 0, z + 0.36]];
  const body = v.tube(spine, [0.03, 0.09, 0.14, 0.14, 0.1], T.bone, { part: 'body' });
  for (const k of [0.2, 0.32, 0.44, 0.56, 0.68]) v.blade(add(along(spine, k), [0.05, 0, 0.06]), add(along(spine, k), [-0.12, 0, 0.3]), 0.07, [0, 1, 0], T.bone, { part: 'body', near: body + 1e-3 });
  // cold light in a cage of ribs
  v.glow([0.18, 0, z - 0.14], 0.72, '#8fd8ff', { part: 'heart', near: body - 0.02 });
  v.mass([{ at: [0.18, 0, z - 0.14], r: [0.34, 0.22, 0.2] }], ['#eafcff', '#6fb4ea'], { part: 'heart', near: body - 0.01, outline: false });
  for (const [i, x] of [-0.18, 0.02, 0.22, 0.42].entries()) {
    const r = 0.29 + Math.sin(((i + 1) / 5) * Math.PI) * 0.09;
    v.hoop([x, 0, z - 0.12], [1, 0, 0.06], r, v.ink, 0.12, { part: 'body', near: body + 2e-3 + i * 1e-4 });
    v.hoop([x, 0, z - 0.12], [1, 0, 0.06], r, T.bone[0], 0.075, { part: 'body', near: body + 2.05e-3 + i * 1e-4 });
  }
  for (const y of [1, -1]) {
    v.tube([[-0.62, 0.1 * y, z - 0.12], [-0.5, 0.2 * y, z - 0.42], [-0.3, 0.2 * y, z - 0.5]], [0.07, 0.05, 0.035], T.bone, { part: 'body' });
    v.blade([-0.32, 0.2 * y, z - 0.48], [-0.12, 0.24 * y, z - 0.6], 0.045, UP, T.iron, { part: 'body' });
  }
  // a caparison of team velvet that was once very grand
  const cloth = v.lathe([-0.5, 0, z + 0.03], [0.5, 0, 0.06], [[0, 0.3], [0.5, 0.36], [1, 0.34]], T.team, { part: 'body', near: body + 4e-3, sharp: true });
  lace(v, [-0.5, 0, z], 0.34, 0.1, { part: 'body', near: cloth + 1e-3 });
  // tattered wings the size of a chapel roof
  const [root, wrist, tip]: [V3, V3, V3] = [[0.42, 0.2, z + 0.16], [0.86, 1.22, z + 0.58], [0.06, 2.72, z + 0.3]];
  for (const y of [1, -1] as const) leatherWing(v, y, root, wrist, tip, 1.36, ['#8c86c8', '#2f2a62'], { bone: T.bone, r: 0.09, tatter: 0.5 });
  // the skull, with ears because it is vain
  const H: V3 = [1.16, 0, z + 0.52];
  for (const y of [1, -1]) v.blade(add(H, [-0.1, 0.18 * y, 0.16]), add(H, [-0.34, 0.5 * y, 0.76]), 0.2, [1, 0.3 * y, 0.2], ['#8c86c8', '#2f2a62'], { part: 'head', at: 0.4 });
  v.glow(add(H, [0.2, 0, 0]), 0.6, '#8fd8ff', { part: 'head', near: v.near(H) - 0.02 });
  skull(v, H, 2, { part: 'head', near: v.near(H) + 0.02, glow: '#8fe6ff' });
  v.tube([add(H, [0.1, 0, -0.3]), add(H, [0.4, 0, -0.38]), add(H, [0.62, 0, -0.28])], [0.09, 0.08, 0.05], T.bone, { part: 'head', near: v.near(H) + 0.01 });
  if (v.sees([1, 0, 0]) > 0) for (const y of [1, -1]) v.blade(add(H, [0.5, 0.09 * y, -0.18]), add(H, [0.52, 0.1 * y, -0.42]), 0.05, [1, 0, 0], C.lace, { part: 'head', near: v.near(H) + 0.03, at: 0.3 });
  const flap = (p: number, a: number) => wings3(v, root, tip, p, a);
  return driftClips(v, ['body', 'head', 'heart'], { period: 2, up: 0.1, parts: ['wing-r', 'wing-l'], idle: [...flap(2, 15), pulse('heart', 1.4, 0.5)], move: [...flap(1.2, 20), sway('head', 1.2, 2)], attack: [...flap(1.5, 17), v.track('head', 1.8, [{ t: 0, move: [0, 0, 0], pitch: 0 }, { t: 0.2, move: [-0.2, 0, 0.12], pitch: 14 }, { t: 0.36, move: [0.24, 0, -0.06], pitch: -12 }, { t: 0.7, move: [0.1, 0, 0], pitch: -4 }, { t: 1, move: [0, 0, 0], pitch: 0 }])] });
}

export const vesper = b.unit({
  name: 'Vesper',
  desc: 'Nobody rings the bells any more, because it wakes her. Her breath freezes a whole line.',
  tier: 3, from: 'belfry', requires: ['midnight-court'],
  air: true, supply: 6, hp: 560, armor: 2, speed: 2.9, sight: 11, size: 'massive', attributes: ['armored', 'massive'],
  weapons: [{ name: 'Cold Breath', fx: FX.frost, damage: 44, cooldown: 1.8, range: 4.5, targets: 'both', line: { width: 0.9 }, slow: { amount: 0.35, duration: 2.5 } }],
  art: model(vesperArt),
  sound: { attack: S.chill, death: S.crumble, ready: S.bell },
});
`;export{e as default};
