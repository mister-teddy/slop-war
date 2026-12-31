const e=`// The two guests of honour at every midnight, and nobody invited either of them.
import { area, cone, damage, sequence, status, zone, type Clips } from '@slopwar/api';
import { UP, add, folk, groove, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { candle, cape, gown, lace, model, nightHead } from '../model.ts';

// --- Count Flitter -----------------------------------------------------------------

function countFlitterArt(v: View): Clips {
  const f = folk(v, { skin: T.bat, torso: T.night, legs: T.night, feet: T.mask, hands: [C.lace, '#b9a9c4'], s: 0.98, hip: 0.6, hunch: 0.04, bulk: 0.94, belly: 0.86, grip: [[0.42, 0.42, 0.2], [0.16, -0.5, -0.24]] });
  cape(v, f, { fill: T.night, lining: T.team, w: 0.78, len: 1.08, collar: 0.42, hem: 0.16 });
  if (v.sees([1, 0, 0]) > 0) {
    // shirt front, sash and a ruby
    v.blade(add(f.chest, [0.29, 0, 0.2]), add(f.chest, [0.31, 0, -0.34]), 0.15, [1, 0, 0], C.lace, { part: 'body', near: f.body + 1e-3, at: 0.4 });
    v.limb(add(f.chest, [0.26, 0.26, 0.14]), add(f.hips, [0.3, -0.22, 0.02]), 0.05, T.team, { part: 'body', near: f.body + 2e-3 });
    v.disc(add(f.chest, [0.33, 0, 0.16]), [1, 0, 0.1], 0.065, C.wine, { part: 'body', near: f.body + 3e-3, stroke: C.flame, width: 0.028 });
  }
  const h = nightHead(v, add(f.head, [0.02, 0, 0.02]), { fur: T.bat, s: 1.1, snout: { len: 0.07, r: 0.1, drop: 0.07, fill: T.bat, nose: '#e58aa6' }, ears: { shape: 'point', len: 0.52, w: 0.17, out: 0.55, back: 0.1, fill: T.bat, inner: '#d79ac2' }, gaze: { r: 0.085, at: [0.2, 0.12, 0.05], white: '#ff9a8a', brow: 0.7 } });
  // hair with a very sharp parting
  v.mass([{ at: h.at(-0.06, 0, 0.13), r: [0.24, 0.27, 0.17] }], T.mask, { part: 'head', near: h.near - 1e-4 });
  v.blade(h.at(0.02, 0, 0.29), h.at(0.27, 0, 0.13), 0.14, [0.6, 0, 1], T.mask, { part: 'head', near: h.near + 5e-4, at: 0.3 });
  if (v.sees([1, 0, 0]) > 0) for (const y of [1, -1]) v.blade(h.at(0.24, 0.05 * y, -0.13), h.at(0.25, 0.055 * y, -0.27), 0.03, [1, 0, 0], C.lace, { part: 'head', near: h.near + 9e-4, at: 0.3 });
  // a glass of something, and three of his cousins
  const [r] = f.hands;
  const near = f.near[0] + 3e-3;
  v.limb(add(r, [0.04, 0, 0.04]), add(r, [0.05, 0, 0.22]), 0.018, [C.lace, '#9fb0d0'], { part: 'arm-r', near });
  v.lathe(add(r, [0.05, 0, 0.2]), [0, 0, 0.2], [[0, 0.03], [0.4, 0.1], [1, 0.085]], ['#e85a7a', C.wine], { part: 'arm-r', near: near + 1e-4 });
  for (const [i, [x, y, z]] of ([[-0.5, 0.74, 1.62], [0.46, -0.72, 1.42], [-0.42, -0.66, 1.98]] as const).entries()) {
    const part = \`cousin-\${i % 2 ? 'a' : 'b'}\`;
    const at: V3 = [x, y, z];
    v.mass([{ at, r: 0.075 }], T.mask, { part });
    for (const k of [1, -1]) v.blade(at, add(at, [-0.04, 0.27 * k, 0.09]), 0.09, [0.3, 0, 1], T.team, { part, at: 0.6, near: v.near(at) - 1e-3 });
  }
  const fly = (part: string, p: number, q: number) => v.track(part, p, [{ t: 0, move: [0, 0, 0] }, { t: 0.25, move: [0.16 * q, 0.1, 0.1] }, { t: 0.5, move: [0.04, 0.2 * q, -0.04] }, { t: 0.75, move: [-0.14 * q, 0.06, 0.08] }, { t: 1, move: [0, 0, 0] }]);
  const cousins = [fly('cousin-a', 1.5, 1), fly('cousin-b', 1.9, -1)];
  return groove(v, [{ part: 'head', at: add(f.chest, [0, 0, 0.18]), loose: 1.3 }, { part: 'arm-r', at: f.shoulders[0], loose: 1.8 }, { part: 'cape', at: add(f.chest, [-0.14, 0, 0.1]), loose: 3 }], { beat: 3, step: 0.66, hop: 0.02, sway: 2.2, eyes: 'head', hit: 1.2, force: 1.1, idle: cousins, move: [cousins[0]!], attack: cousins });
}

export const countFlitter = b.unit({
  name: 'Count Flitter',
  desc: 'Three hundred years old and still arrives early. Everyone around him leaves a little better fed.',
  tier: 1, from: 'velvet-casket', hero: true, gas: 'low',
  supply: 5, hp: 390, armor: 2, speed: 2.9, sight: 10, size: 'medium', attributes: ['bio', 'psionic'],
  energy: { max: 200, start: 90 },
  weapons: [{ name: 'Manners', fx: FX.wine, damage: 27, cooldown: 1.4, range: 1, targets: 'ground' }],
  aura: { radius: 6, affects: 'allies', status: { leech: 0.12 }, fx: FX.wine },
  abilities: {
    cousins: {
      name: 'The Cousins', fx: FX.curse, desc: 'A cloud of bats pours forward: 45 damage in a cone.',
      target: 'point', range: 6, energy: 75, cooldown: 7, autocast: true,
      effect: cone(6.5, 40, 'enemies', damage(45)),
    },
    lullaby: {
      name: 'Lullaby', fx: FX.curse, desc: 'One enemy sleeps on its feet for 5 seconds.',
      target: 'enemy', range: 7, energy: 60, cooldown: 12, level: 3, autocast: true, only: { units: true },
      effect: status({ stun: true }, 5),
    },
    feast: {
      name: 'Midnight Feast', fx: FX.wine, desc: 'The cousins circle him for 10 seconds, biting for 40 damage a second.',
      target: 'self', energy: 150, cooldown: 90, level: 5, autocast: true,
      effect: sequence(zone(3, 10, 'enemies', damage(20)), status({ hot: 25 }, 10)),
    },
  },
  art: model(countFlitterArt, 0.96),
  sound: { attack: S.scratch, death: S.sigh, ready: S.organ, ability: { cousins: S.squeak, lullaby: S.whisper, feast: S.organ } },
});

// --- Lady Wither -------------------------------------------------------------------

function ladyWitherArt(v: View): Clips {
  const f = folk(v, { skin: T.possum, feet: T.possum, hands: T.pink, s: 0.96, hip: 0.62, hunch: 0.02, bulk: 0.8, belly: 0.86, grip: [[0.4, 0.46, 0.3], [0.36, -0.42, 0.02]] });
  // a gown that has not been let out since the funeral
  const g = gown(v, f, 0.62, ['#a8a2d8', '#443c7c']);
  for (const [z, r] of [[0.38, 0.51], [0.64, 0.4]] as const) lace(v, [0, 0, z], r, 0.1, { part: 'body', near: g + 3e-4 });
  v.hoop(add(f.hips, [0, 0, 0.12]), UP, 0.31, v.ink, 0.15, { part: 'body', near: g + 4e-4 });
  v.hoop(add(f.hips, [0, 0, 0.12]), UP, 0.31, 'team', 0.1, { part: 'body', near: g + 5e-4 });
  if (v.sees([1, 0, 0]) > 0) v.blade(add(f.hips, [0.31, 0, 0.1]), [0.56, 0, 0.18], 0.12, [1, 0, 0.3], T.team, { part: 'body', near: g + 6e-4, at: 0.7 });
  lace(v, add(f.chest, [0, 0, 0.12]), 0.3, 0.12, { part: 'body', near: g + 0.1 });
  const h = nightHead(v, add(f.head, [0.02, 0, 0.02]), { fur: T.possum, s: 1.06, r: [0.24, 0.22, 0.22], snout: { len: 0.24, r: 0.08, drop: 0.07, nose: '#f28fa4' }, ears: { shape: 'round', len: 0.17, w: 0.12, out: 0.9, fill: T.mask, inner: '#c98aa0' }, gaze: { r: 0.08, at: [0.18, 0.12, 0.06], white: C.ghost, brow: -0.2 } });
  // the veil, and a crown of candles that burn blue
  const back = v.sees([-1, 0, 0]) > 0;
  const veil: V3[] = [h.at(-0.62, -0.46, -0.72), h.at(-0.7, -0.2, -0.8), h.at(-0.66, 0, -0.72), h.at(-0.7, 0.2, -0.8), h.at(-0.62, 0.46, -0.72)];
  const drape = v.near(h.at(-0.4, 0, -0.2)) + (back ? 0.2 : 0);
  v.face([h.at(-0.1, 0.24, 0.24), h.at(-0.1, -0.24, 0.24), ...veil], [C.lace, '#a99fc4'], { part: 'veil', both: true, near: drape });
  v.curve(veil, '#ffffff', 0.05, { part: 'veil', near: drape + 1e-3 });
  v.hoop(h.at(-0.05, 0, 0.21), [0, 0, 1], 0.2, v.ink, 0.1, { part: 'head', near: h.near + 8e-4 });
  v.hoop(h.at(-0.05, 0, 0.21), [0, 0, 1], 0.2, C.flame, 0.06, { part: 'head', near: h.near + 9e-4 });
  for (const [i, y] of [-0.16, 0, 0.16].entries()) candle(v, h.at(-0.04, y, 0.24), i === 1 ? 0.24 : 0.16, 0.042, h.near + 1e-3 + (i === 1 ? 1e-4 : 0), { part: 'head', ghost: true, halo: 0.22 });
  // one hand is colder than the other
  const [r] = f.hands;
  v.glow(add(r, [0.06, 0, 0.12]), 0.4, '#8fd8ff', { part: 'orb', near: f.near[0] + 3e-3 });
  v.mass([{ at: add(r, [0.06, 0, 0.14]), r: 0.11 }], T.ghost, { part: 'orb', near: f.near[0] + 4e-3 });
  const orb = v.track('orb', 1.6, [{ t: 0, move: [0, 0, 0], scale: 1 }, { t: 0.5, move: [0, 0, 0.08], scale: 1.15 }, { t: 1, move: [0, 0, 0], scale: 1 }]);
  return groove(v, [{ part: 'head', at: add(f.chest, [0, 0, 0.18]), loose: 1.4 }, { part: 'arm-r', at: f.shoulders[0], loose: 1.6 }, { part: 'veil', at: h.at(-0.1, 0, 0.2), loose: 3 }], { beat: 3.6, step: 1.1, hop: 0.02, sway: 2.4, eyes: 'head', hit: 1.6, force: 0.6, idle: [orb], move: [orb], attack: [orb] });
}

export const ladyWither = b.unit({
  name: 'Lady Wither',
  desc: 'Left at the altar, twice, by the same skeleton. Everything she touches goes quiet.',
  tier: 1, from: 'velvet-casket', hero: true, gas: 'normal',
  supply: 5, hp: 250, armor: 1, speed: 2.8, sight: 10, size: 'medium', attributes: ['bio', 'psionic'],
  energy: { max: 250, start: 110 },
  weapons: [{ name: 'Cold Shoulder', fx: FX.frost, damage: 19, cooldown: 1.6, range: 6, targets: 'both', projectile: { speed: 13, look: 'spirit' } }],
  abilities: {
    frost: {
      name: 'First Frost', fx: FX.frost, desc: 'Frost bursts from one spot: 45 damage and 35 % slower for 4 seconds.',
      target: 'point', range: 7, energy: 75, cooldown: 7, autocast: true,
      effect: area(2, 'enemies', sequence(damage(45), status({ speed: -0.35 }, 4))),
    },
    hush: {
      name: 'Hush', fx: FX.curse, desc: 'Touches one enemy from afar: 140 damage.',
      target: 'enemy', range: 6, energy: 90, cooldown: 14, level: 3, autocast: true, only: { units: true },
      effect: damage(140),
    },
    encore: {
      name: 'Everybody Up', fx: FX.bone, desc: 'Up to 8 bodies nearby get up and fight for her for 50 seconds.',
      target: 'self', energy: 150, cooldown: 90, level: 5, autocast: true,
      effect: b.raise('rattlebones', 8, 50),
    },
  },
  art: model(ladyWitherArt),
  sound: { attack: S.chill, death: S.sigh, ready: S.bell, ability: { frost: S.chill, hush: S.whisper, encore: S.rattle } },
});
`;export{e as default};
