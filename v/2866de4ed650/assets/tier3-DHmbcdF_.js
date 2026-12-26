const a=`// Polar tier 3: the charge, the storm and the ship that sails on land.
import { status, type Clips } from '@slopwar/api';
import { TAU, UP, add, antlers, beast, bob3, driftClips, falls, groove, lunge3, pulse, recoil3, steam, steam3, throb, visage, wings3, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { lantern, model, penguin, scarf, shard, walrusHead } from '../model.ts';

// --- Reindeer Lancer ---------------------------------------------------------------

function reindeerLancerArt(v: View): Clips {
  const f = beast(v, { fur: T.deer, hip: 0.74, len: 0.5, girth: 0.32, leg: 0.075, legs: T.deer, paws: T.navy, belly: T.cream, chest: 1.15, neck: [0.3, 0, 0.42], neckR: 0.17 });
  // a ruff of winter wool and a blanket with a snowy hem
  v.mass([{ at: add(f.chest, [0.22, 0, 0.06]), r: [0.2, 0.25, 0.28] }], T.cream, { part: 'body', near: v.near(add(f.chest, [0.26, 0, 0.1])) + 0.03 });
  const cloth = v.lathe([-0.46, 0, 0.86], [0.74, 0, 0.02], [[0, 0.345], [0.5, 0.33], [1, 0.38]], T.team, { part: 'body', near: f.body + 1e-3, sharp: true });
  for (const [x, r] of [[-0.44, 0.355], [0.26, 0.385]] as const) v.hoop([x, 0, 0.86], [1, 0, 0], r, C.snow, 0.06, { part: 'body', near: cloth + 1e-3 });
  v.mass([{ at: add(f.rump, [-0.02, 0, 0.02]), r: 0.1 }], T.snow, { part: 'body' });
  const h = visage(v, f.head, { fur: T.deer, r: [0.2, 0.17, 0.18], snout: { len: 0.24, r: 0.1, drop: 0.1, fill: T.cream }, ears: { shape: 'point', len: 0.2, w: 0.07, out: 1.1, back: 0.5, inner: C.rose }, eyes: { r: 0.045, iris: C.nose, lid: '#6f4d38' } });
  antlers(v, h.at(-0.04, 0, 0.16), 0.72, T.bone, { w: 0.045, spread: 0.85 });
  v.hoop(h.at(0.24, 0, -0.08), [1, 0, -0.3], 0.13, 'team', 0.05, { part: 'head', near: h.on([1, 0, 0], 14) });
  // the rider, visor down
  const at: V3 = [-0.1, 0, 1.04];
  const r = penguin(v, { at, s: 0.72, seated: true, gold: true, reach: [[0.34, 0.14, -0.3], [0.3, -0.1, -0.34]] });
  scarf(v, r.neck, 0.22, r.near - 0.02, { len: 0.5, w: 0.11 });
  const helm = v.lathe(r.at(-0.03, 0, 0.05), [-0.02, 0, 0.24], [[0, 0.24], [0.5, 0.2], [1, 0.04]], T.iron, { part: 'head', near: r.near + 3e-3 });
  v.tube([r.at(-0.06, 0, 0.36), r.at(-0.3, 0, 0.56), r.at(-0.6, 0, 0.36)], [0.05, 0.09, 0.03], T.team, { part: 'head', near: helm + 1e-3 });
  // a lance of ice
  const pole = v.near([0.6, 0.44, 1.12]) + 0.16;
  v.limb([-0.7, 0.42, 1.12], [0.9, 0.38, 1.06], 0.045, T.wood, { part: 'lance', near: pole });
  v.lathe([0.18, 0.4, 1.09], [0.2, -0.01, -0.01], [[0, 0.05], [1, 0.17]], T.brass, { part: 'lance', near: pole + 1e-3, sharp: true });
  shard(v, [0.8, 0.38, 1.065], [1.1, -0.04, -0.045], 0.17, { part: 'lance', near: pole + 2e-3 });
  v.blade([0.7, 0.38, 1.02], [0.2, 0.4, 0.78], 0.12, [0, 1, 0], T.team, { part: 'lance', near: pole - 1e-3, at: 0.4 });
  // the rider's paws ride with the lance and body
  return groove(v, [{ part: 'head', at: f.chest, loose: 1.1 }, { part: 'lance', at: [-0.1, 0.4, 1.1], loose: 0.4 }, { part: 'arm-r', at: r.shoulders[0], loose: 1 }, { part: 'scarf', at: r.neck, loose: 4 }], { step: 0.42, hop: 0.1, sway: 1.4, force: 0.8, hit: 1.2, attack: [lunge3(v, 'lance', 1.2, 0.34)] });
}

export const reindeerLancer = b.unit({
  name: 'Reindeer Lancer',
  desc: 'An emperor on a reindeer behind a lance of ice. Hits harder with a run-up.',
  tier: 3, from: 'sled-works', requires: ['aurora-court'],
  supply: 3, hp: 380, armor: 3, speed: 3.9, sight: 9, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Ice Lance', fx: FX.ice, damage: 36, cooldown: 1.4, range: 1, targets: 'ground', bonus: { armored: 10 }, line: { width: 0.5 } }],
  abilities: {
    charge: {
      name: 'Charge', fx: FX.snow, desc: 'Runs 60 % faster and hits 30 % harder for 4 seconds.',
      target: 'self', cooldown: 18, autocast: true,
      effect: status({ speed: 0.6, damage: 0.3 }, 4),
    },
  },
  art: model(reindeerLancerArt),
  sound: { attack: S.gallop, death: S.sigh, ready: S.horn, ability: { charge: S.gallop } },
});

// --- Storm Albatross ---------------------------------------------------------------

function stormAlbatrossArt(v: View): Clips {
  const body = v.lathe([-0.86, 0, 0.94], [1.66, 0, 0.08], [[0, 0.05], [0.2, 0.2], [0.55, 0.34], [0.85, 0.27], [1, 0.12]], T.snow, { part: 'body' });
  v.blade([-0.72, 0, 0.96], [-1.28, 0, 0.98], 0.26, UP, T.iron, { part: 'body', at: 0.62 });
  for (const y of [1, -1]) {
    const part = y > 0 ? 'wing-r' : 'wing-l';
    const n: V3 = [0, -0.1 * y, 1];
    const near = v.near([-0.1, 1.1 * y, 1.16]);
    // long narrow wings: slate behind, white in front, team tips
    v.blade([0.2, 0.2 * y, 1.08], [-0.42, 2.34 * y, 1.3], 0.3, n, T.navy, { part, at: 0.34, near });
    v.blade([0.24, 0.24 * y, 1.1], [-0.18, 1.72 * y, 1.27], 0.15, n, T.snow, { part, at: 0.36, near: near + 1e-3 });
    v.blade([-0.18, 1.56 * y, 1.22], [-0.44, 2.4 * y, 1.31], 0.17, n, T.team, { part, at: 0.35, near: near + 2e-3 });
  }
  // a knitted saddle and a brass rod that calls the lightning
  const cloth = v.lathe([-0.2, 0, 0.98], [0.44, 0, 0.02], [[0, 0.335], [0.5, 0.35], [1, 0.335]], T.team, { part: 'body', near: body + 1e-3, sharp: true });
  for (const x of [-0.18, 0.22]) v.hoop([x, 0, 0.985], [1, 0, 0], 0.345, C.snow, 0.05, { part: 'body', near: cloth + 1e-3 });
  const f = visage(v, [0.9, 0, 1.16], { fur: T.snow, r: [0.25, 0.22, 0.21], eyes: { r: 0.05, iris: C.nose, at: [0.14, 0.16, 0.05], brow: 0.8 } });
  v.tube([f.at(0.16, 0, -0.02), f.at(0.44, 0, -0.02), f.at(0.62, 0, -0.08), f.at(0.64, 0, -0.17)], [0.1, 0.075, 0.07, 0.015], T.beak, { part: 'head', near: f.on([1, 0, 0], 6) });
  // the storm jar in its claws
  const jar: V3 = [0.02, 0, 0.16];
  for (const y of [1, -1]) v.limb([0, 0.12 * y, 0.7], [0.02, 0.08 * y, 0.32], 0.035, T.beak, { part: 'jar' });
  const j = v.near(jar) - 0.05;
  v.glow(jar, 0.62, '#7fb8ff', { part: 'spark', near: j - 1e-3 });
  v.cyl([0.02, 0, -0.04], [0.02, 0, 0.28], 0.2, ['#e8f8ff', '#7fb8ff'], { part: 'jar', near: j });
  v.paint(j + 1e-3, [{ part: 'spark', shape: 'poly', points: ([[0.04, 0.26], [-0.09, 0.08], [-0.01, 0.09], [-0.05, -0.08], [0.09, 0.13], [0.01, 0.12]] as const).map(([d, z]) => v.at([0.02 + d * v.c, -d * v.s, z])), fill: C.lamp, stroke: v.ink, width: 0.014 }]);
  for (const z of [-0.06, 0.29]) v.cyl([0.02, 0, z - 0.03], [0.02, 0, z + 0.03], 0.23, T.brass, { part: 'jar', near: j + (z > 0.2 ? 2e-3 : -1e-4) });
  const flap = (p: number, a: number) => wings3(v, [0.2, 0.2, 1.08], [-0.42, 2.34, 1.3], p, a);
  return driftClips(v, ['body', 'head', 'jar', 'spark'], { period: 2.8, up: 0.07, parts: ['wing-r', 'wing-l'], idle: [...flap(2.8, 7), pulse('spark', 0.7, 0.55)], move: [...flap(1.5, 13), pulse('spark', 0.5, 0.55)], attack: [...flap(1.2, 10), throb('spark', 0.35, 1.8)] });
}

export const stormAlbatross = b.unit({
  name: 'Storm Albatross',
  desc: 'Carries a storm in a jar and shares it. Lightning leaps between enemies.',
  tier: 3, from: 'sled-works', requires: ['aurora-court'],
  air: true, supply: 3, hp: 290, armor: 1, speed: 3.6, sight: 10, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Bottled Storm', fx: FX.storm, damage: 25, cooldown: 1.7, range: 5, targets: 'both', bounce: { count: 3, range: 2.5, decay: 0.7 } }],
  art: model(stormAlbatrossArt),
  sound: { attack: S.thunder, death: S.crash, ready: S.squawk },
});

// --- Ice Breaker -------------------------------------------------------------------

function iceBreakerArt(v: View): Clips {
  // runners under the hull, a paddle wheel under each team-coloured cover
  for (const y of [1, -1]) {
    v.tube([[-1.4, 0.58 * y, 0.07], [0, 0.58 * y, 0.07], [0.8, 0.56 * y, 0.1], [1.12, 0.5 * y, 0.5]], [0.08, 0.08, 0.08, 0.05], T.iron, { part: 'hull', near: v.near([-0.2, 0.62 * y, 0.2]) });
    const box = v.near([-0.34, 0.9 * y, 0.7]) + 0.06 * v.sees([0, y, 0]);
    const at = (g: number, q: number): V3 => [-0.34 + Math.cos(g) * q, 0.78 * y, 0.52 + Math.sin(g) * q];
    v.paint(box, [{ part: 'wheel', shape: 'poly', points: Array.from({ length: 24 }, (_, i) => v.at(at((i / 24) * TAU, i % 3 ? 0.4 : 0.55))), fill: T.iron[1], stroke: v.ink, width: 0.024 }]);
    const cover = (d: number): V3[] => Array.from({ length: 9 }, (_, i): V3 => { const [x, , z] = at((i / 8) * Math.PI, 0.6); return [x, d * y, z]; });
    const [near, far] = [cover(0.86), cover(0.6)];
    for (let i = 0; i < 8; i += 2) v.face([near[i]!, near[i + 2]!, far[i + 2]!, far[i]!], T.team, { part: 'hull', out: add(at(((i + 1) / 8) * Math.PI, 1), [0.34, -0.78 * y, -0.52]), near: box + 1e-3 });
    v.face(near, T.team, { part: 'hull', out: [0, y, 0], near: box + 2e-3 });
    if (v.sees([0, y, 0]) > 0) for (const g of [0.5, 0.25, 0.75]) v.line([-0.34, 0.87 * y, 0.56], [-0.34 + Math.cos(g * Math.PI) * 0.5, 0.87 * y, 0.54 + Math.sin(g * Math.PI) * 0.5], C.snow, 0.045, { part: 'hull', near: box + 3e-3 });
  }
  const mid0 = v.near([-0.2, 0, 0.75]);
  const [B, F] = [-1.4, 0.5];
  const [lo, hi, w0, w1] = [0.22, 1.06, 0.36, 0.6];
  const bow: [V3, V3] = [[1.3, 0, 0.3], [1.56, 0, 1.3]];
  // a ship's hull: two sides, a stern, a bow and a deck
  for (const y of [1, -1]) {
    v.face([[B, w0 * y, lo], [F, w0 * y, lo], [F, w1 * y, hi], [B, w1 * y, hi]], T.wood, { part: 'hull', out: [0, y, -0.1], near: mid0 });
    v.face([[F, w0 * y, lo], bow[0], bow[1], [F, w1 * y, hi]], T.wood, { part: 'hull', out: [0.4, y, 0], near: mid0 + 1e-3 });
    v.face([[B, (w1 + 0.02) * y, hi - 0.24], [F, (w1 + 0.02) * y, hi - 0.24], [F, (w1 + 0.03) * y, hi], [B, (w1 + 0.03) * y, hi]], T.team, { part: 'hull', out: [0, y, 0], near: mid0 + 2e-3 });
    v.face([[F, (w1 + 0.02) * y, hi - 0.24], [1.5, 0.02 * y, 1.02], [1.56, 0.02 * y, 1.3], [F, (w1 + 0.03) * y, hi]], T.team, { part: 'hull', out: [0.4, y, 0], near: mid0 + 2e-3 });
  }
  v.face([[B, -w0, lo], [B, w0, lo], [B, w1, hi], [B, -w1, hi]], T.wood, { part: 'hull', out: [-1, 0, 0], near: mid0 });
  v.face([[B, w1, hi], [F, w1, hi], bow[1], [F, -w1, hi], [B, -w1, hi]], ['#e9f4fc', '#a9c3dc'], { part: 'hull', out: UP, near: mid0 + 3e-3 });
  // the plough: three blades of old ice
  const prow = v.near([1.3, 0, 0.7]) + (v.s > -0.4 ? 0.35 : -0.35);
  for (const y of [1, -1]) v.face([[1.86, 0, 0.12], [1.0, 0.66 * y, 0.12], [1.1, 0.6 * y, 0.86], [1.9, 0, 1.16]], T.ice, { part: 'ram', out: [0.7, y, 0.1], both: true, near: prow + y * v.c * 1e-3, width: 0.03 });
  shard(v, [1.5, 0, 1.0], [0.62, 0, 0.5], 0.17, { part: 'ram', near: prow + 4e-3 });
  // boiler, funnel and lamp amidships
  v.cyl([-0.28, 0, 1.06], [-0.28, 0, 1.44], 0.34, T.iron, { part: 'top' });
  v.hoop([-0.28, 0, 1.26], UP, 0.35, T.brass[0], 0.07, { part: 'top', near: v.near([-0.28, 0, 1.26]) + 1e-3 });
  v.cyl([-0.28, 0, 1.44], [-0.32, 0, 2.02], 0.17, T.team, { part: 'top', cap: '#1b2233' });
  v.hoop([-0.315, 0, 1.94], UP, 0.18, C.snow, 0.07, { part: 'top', near: v.near([-0.3, 0, 1.76]) + 1e-3 });
  steam3(v, [-0.32, 0, 2.06], 2);
  lantern(v, [0.6, 0, 1.36], 1, { part: 'top' });
  // the captain
  v.mass([{ at: [-0.94, 0, 1.26], r: [0.28, 0.34, 0.34] }], T.team, { part: 'captain' });
  const h = walrusHead(v, [-0.8, 0, 1.68], 0.8, 'captain');
  v.lathe(h.at(-0.02, 0, 0.14), [0, 0, 0.2], [[0, 0.24], [0.4, 0.3], [1, 0.27]], T.navy, { part: 'captain', near: h.near + 3e-3, sharp: true });
  v.disc(h.at(0.26, 0, 0.24), [1, 0, 0.1], 0.06, C.lamp, { part: 'captain', near: h.on([1, 0, 0.1], 50) });
  const churn = v.track('wheel', 0.9, [0, 0.25, 0.5, 0.75, 1].map((t) => ({ t, move: [0.03 * Math.cos(t * TAU), 0, 0.03 * Math.sin(t * TAU)] as V3 })));
  const puff = steam(2, 1.5, v.dir([-0.6, 0, 0.5]));
  return {
    idle: [bob3(v, 'top', 1.4, 0.015), bob3(v, 'captain', 2.2, 0.03), ...puff],
    move: [bob3(v, 'hull', 0.5, 0.02), bob3(v, 'ram', 0.5, 0.025), bob3(v, 'top', 0.4, 0.03), bob3(v, 'captain', 0.4, 0.045), churn, ...puff],
    attack: [recoil3(v, 'ram', 2.4, -0.42), recoil3(v, 'hull', 2.4, -0.2), recoil3(v, 'top', 2.4, -0.2), recoil3(v, 'captain', 2.4, -0.12), ...puff],
    death: falls(v, ['hull', 'ram', 'top', 'captain', 'wheel'], { hidden: ['steam0', 'steam1'] }),
  };
}

export const iceBreaker = b.unit({
  name: 'Ice Breaker',
  desc: 'A ship with no sea, so it sails through walls instead. Ignores small arrows, hates big hammers.',
  tier: 3, from: 'sled-works', requires: ['aurora-court'],
  supply: 4, hp: 720, armor: 4, speed: 2.1, sight: 9, size: 'massive', attributes: ['armored', 'mech', 'massive'],
  weapons: [{ name: 'Ram', fx: FX.ice, damage: 55, cooldown: 2.4, range: 1, targets: 'ground', bonus: { structure: 60 }, cone: { arc: 70 } }],
  art: model(iceBreakerArt),
  sound: { attack: S.crash, death: S.crash, ready: S.bellow },
});

`;export{a as default};
