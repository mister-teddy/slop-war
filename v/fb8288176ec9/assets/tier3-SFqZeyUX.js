const n=`// Monster tier 3: the one who moved downtown, and the one who knocked it down.
import { area, damage, sequence, status, type Clips } from '@slopwar/api';
import { UP, add, beast, folk, groove, pulse, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { car, coral, flats, jaws, lighthouse, model, seam } from '../model.ts';

// --- Downtown ----------------------------------------------------------------------

function downtownArt(v: View): Clips {
  const s = 1.9;
  const f = folk(v, { skin: T.hide, feet: T.hide, hands: T.belly, s, hip: 0.4, hunch: 0.72, bulk: 1.34, belly: 0.98, arm: 1.12, grip: [[0.02, 0.74, -0.46], [0.46, -0.68, -0.6]] });
  v.mass([{ at: add(f.chest, [0.26, 0, -0.3]), r: [0.46, 0.5, 0.42] }], T.belly, { part: 'body', near: v.onto(f.body, [1, 0, -0.2], 4), outline: false });
  v.tube([add(f.hips, [-0.4, 0, -0.1]), add(f.hips, [-0.96, 0, -0.5]), add(f.hips, [-1.5, 0, -0.62])], [0.42, 0.24, 0.05], T.hide, { part: 'body' });
  // it moved in under the business district and stood up
  const deck = add(f.chest, [-0.42, 0, 0.44]);
  const base = v.near(deck) + 0.14;
  v.lathe(add(deck, [0, 0, -0.12]), [-0.02, 0, 0.14], [[0, 0.62], [0.5, 0.7], [1, 0.62]], T.asphalt, { part: 'city', near: base - 0.02 });
  const blocks = [
    { at: [-0.24, -0.3, 0.34], half: [0.2, 0.2, 0.32], rows: 2, fill: T.concrete, roof: T.team },
    { at: [-0.26, 0.24, 0.52], half: [0.21, 0.2, 0.5], rows: 2, fill: T.glass, roof: T.team },
    { at: [0.2, -0.12, 0.42], half: [0.17, 0.2, 0.4], rows: 1, fill: T.rusty, roof: T.team },
  ] as const;
  for (const o of blocks) {
    const at = add(deck, o.at as unknown as V3);
    flats(v, at, o.half as unknown as V3, { part: 'city', near: base + v.near([o.at[0], o.at[1], 0]) * 0.2, fill: o.fill, rows: o.rows, cols: 2, roof: o.roof });
  }
  const mast = add(deck, [-0.26, 0.24, 1.08]);
  v.line(mast, add(mast, [0, 0, 0.36]), T.steel[1], 0.045, { part: 'city', near: base + 0.3 });
  v.glow(add(mast, [0, 0, 0.36]), 0.2, C.signal, { part: 'beacon', near: base + 0.31 });
  v.mass([{ at: add(mast, [0, 0, 0.36]), r: 0.055 }], ['#ff9a8a', C.signal], { part: 'beacon', near: base + 0.32 });
  const h = jaws(v, add(f.head, [0.14, 0, -0.24]), { hide: T.hide, s: 1.7, len: 0.22, w: 0.2, h: 0.13, gape: 0.08, teeth: 4, brow: 0.08 });
  for (const y of [1, -1]) coral(v, h.at(-0.02, 0.14 * y, 0.17), h.at(-0.14, 0.34 * y, 0.46), 0.1, { part: 'head', near: h.near + 7e-4 });
  for (const y of [1, -1]) if (v.sees([0.5, y, 0]) > 0) seam(v, [add(f.chest, [0.3, 0.52 * y, 0.02]), add(f.chest, [0.16, 0.62 * y, -0.16]), add(f.chest, [0.22, 0.56 * y, -0.34]), add(f.chest, [0.08, 0.56 * y, -0.5])], 0.075, v.onto(f.body, [0.5, y, 0], 6));
  // the harbour light, still on
  const [r] = f.hands;
  const [a, z]: [V3, V3] = [add(r, [0.3, -0.1, -0.04]), add(r, [-1.4, 0.44, 0.34])];
  lighthouse(v, a, z, 0.25, 'arm-r', f.near[0] - 0.02);
  return groove(v, [{ part: 'head', at: add(f.chest, [0.3, 0, 0.1]), loose: 1.3 }, { part: 'arm-r', at: f.shoulders[0], loose: 2.2 }, { part: 'arm-l', at: f.shoulders[1], loose: 1.6 }], { beat: 3.2, step: 1.05, hop: 0.05, sway: 1.8, hit: 1.9, force: 1.5, idle: [pulse('beacon', 1.2, 0.1)] });
}

export const downtown = b.unit({
  name: 'Downtown',
  desc: 'Woke up under the business district and kept it. Swings the harbour light at everything in front.',
  tier: 3, from: 'demolition-site', requires: ['drowned-skyline'],
  supply: 5, hp: 880, armor: 2, speed: 2.5, sight: 9, size: 'massive', attributes: ['armored', 'bio', 'massive'],
  weapons: [{ name: 'Lighthouse', fx: FX.brick, damage: 46, cooldown: 1.9, range: 1, targets: 'ground', cone: { arc: 160 }, bonus: { structure: 25 } }],
  abilities: {
    rezone: {
      name: 'Rezoning', fx: FX.rubble, desc: 'Stamps: 40 damage and a 1.5 second stun close by.',
      target: 'self', cooldown: 20, autocast: true, only: { ground: true },
      effect: area(2.6, 'enemies', sequence(damage(40), status({ stun: true }, 1.5))),
    },
  },
  art: model(downtownArt),
  sound: { attack: S.collapse, death: S.roar, ready: S.roar, ability: { rezone: S.collapse } },
});

// --- Wrecking Ball -----------------------------------------------------------------

function wreckingBallArt(v: View): Clips {
  const f = beast(v, { fur: T.sand, paws: T.belly, s: 1.5, hip: 0.34, len: 0.42, girth: 0.34, chest: 1.0, rump: 1.1, leg: 0.13, neck: [0.34, 0, 0.04], neckR: 0.2 });
  // a shell of motorway
  const S0: V3 = [-0.78, 0, 0.64];
  const shell = v.mass([{ at: [-0.06, 0, 0.74], r: [0.86, 0.62, 0.52] }], T.asphalt, { part: 'body', near: f.body + 0.12 });
  const rim: V3 = [-0.06, 0, 0.52];
  v.hoop(rim, UP, 0.78, v.ink, 0.17, { part: 'body', near: shell + 1e-3 });
  v.hoop(rim, UP, 0.78, 'team', 0.12, { part: 'body', near: shell + 2e-3 });
  for (const [x0, x1] of [[0.52, 0.3], [0.14, -0.1], [-0.28, -0.5]] as const) {
    const top = (x: number): V3 => [x, 0, 0.74 + 0.52 * Math.sqrt(Math.max(0, 1 - ((x + 0.06) / 0.86) ** 2))];
    v.limb(top(x0), top(x1), 0.045, C.road, { part: 'body', near: shell + 4e-3, outline: false });
  }
  for (const y of [1, -1]) if (v.sees([0, y, 0.6]) > 0.1) for (const x of [-0.4, 0.0, 0.36]) v.disc([x, 0.44 * y, 1.06], [x * 0.5, y, 0.9], 0.1, T.concrete[0], { part: 'body', near: v.onto(shell, [0, y, 0.6], 6), stroke: T.asphalt[1], width: 0.035 });
  coral(v, [0.22, -0.2, 1.18], [0.3, -0.34, 1.5], 0.08, { near: shell + 0.03 });
  car(v, [0.24, 0.16, 1.26], 0.95, ['#ff7a50', '#a3231c'], { near: shell + 0.05 });
  const h = jaws(v, add(f.head, [0.16, 0, -0.04]), { hide: T.sand, s: 1.2, len: 0.16, w: 0.19, h: 0.12, gape: 0.02, teeth: 2, brow: 0.05 });
  v.lathe(h.at(0.02, 0, 0.16), [-0.05, 0, 0.16], [[0, 0.3], [0.2, 0.24], [0.6, 0.2], [1, 0.05]], [C.road, '#c98a17'], { part: 'head', near: h.near + 8e-4 });
  // the tail is the crane, and the crane is loaded
  const tail: V3[] = [S0, [-1.3, 0, 0.76], [-1.5, 0, 1.34], [-1.06, 0, 1.84]];
  const near = v.near([-1.2, 0, 1.2]) + 0.04;
  v.tube(tail, [0.27, 0.22, 0.16, 0.12], T.sand, { part: 'gun', near });
  for (const [p, d, r] of [[tail[1]!, [-0.8, 0, 0.6], 0.22], [tail[2]!, [0.1, 0, 1], 0.165]] as const) v.hoop(p, d as unknown as V3, r, T.steel[1], 0.09, { part: 'gun', near: near + 1e-3 });
  const ball: V3 = [-0.78, 0, 1.62];
  v.line(tail[3]!, ball, T.steel[1], 0.06, { part: 'gun', near: near + 2e-3 });
  const k = v.mass([{ at: ball, r: 0.33 }], T.steel, { part: 'gun', near: near + 0.12 });
  v.disc(add(ball, [0, 0, 0.32]), [0, 0, 1], 0.08, T.rubber[1], { part: 'gun', near: k + 1e-3 });
  v.hoop(ball, UP, 0.33, T.steel[1], 0.035, { part: 'gun', near: k + 1e-3 });
  const g = groove(v, [{ part: 'head', at: f.chest, loose: 1.6 }, { part: 'gun', at: S0, loose: 1.8 }], { beat: 3, step: 0.7, hop: 0.03, sway: 1.6, hit: 3.4, force: 0.5 });
  const sling = v.dance('gun', S0, 3.4, [{ t: 0, turn: 0 }, { t: 0.1, turn: -16 * v.c }, { t: 0.16, turn: 64 * v.c, stretch: 1.08 }, { t: 0.24, turn: 48 * v.c }, { t: 0.5, turn: -6 * v.c }, { t: 0.6, turn: 0 }, { t: 1, turn: 0 }]);
  return { ...g, attack: [...g.attack!.filter((t) => t.part !== 'gun'), sling] };
}

export const wreckingBall = b.unit({
  name: 'Wrecking Ball',
  desc: 'Wears the motorway and throws the crane. Needs friends in front of it.',
  tier: 3, from: 'demolition-site', requires: ['drowned-skyline'],
  supply: 3, hp: 230, armor: 1, speed: 2.1, sight: 10, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Wrecking Ball', fx: FX.brick, damage: 58, cooldown: 3.4, range: 12, minRange: 4, targets: 'ground', splash: { radius: 1.8, falloff: 'linear' }, bonus: { structure: 45 }, projectile: { speed: 10, look: 'stone' } }],
  art: model(wreckingBallArt),
  sound: { attack: S.clang, death: S.collapse, ready: S.engine },
});
`;export{n as default};
