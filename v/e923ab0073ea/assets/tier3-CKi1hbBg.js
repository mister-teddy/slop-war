const n=`// The big ones: a turnip nobody could pull up and the pumpkin that won the fair.
import { area, barrier, channel, damage, delay, heal, sequence, status, zone, type Clips, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import { TAU, add, gaze, groove, mul, shine, unit, type Profile, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from '../art.ts';
import { face, leaves, model, ribs } from '../model.ts';

/** The angle the face looks along, to keep limbs out of its way. */
const facing = (v: View): number => {
  const [x, y] = gaze(v, [1, 0, 0]);
  return Math.atan2(y, x);
};

// --- Great Turnip ------------------------------------------------------------------

function duskcapArt(v: View): Clips {
  const ahead = facing(v);
  for (const d of [1.0, -1.0, 2.1, -2.1]) {
    const [c, s] = [Math.cos(ahead + d), Math.sin(ahead + d)];
    v.tube([[c * 0.36, s * 0.36, 0.4], [c * 0.82, s * 0.82, 0.3], [c * 1.14, s * 1.14, 0.06]], [0.24, 0.17, 0.09], T.root, { part: d > 0 ? 'legs-a' : 'legs-b', near: v.near([c * 0.6, s * 0.6, 0.1]) });
  }
  const [base, axis]: [V3, V3] = [[0, 0, 0.14], [0, 0, 2.0]];
  const prof: Profile = [[0, 0.36], [0.1, 0.74], [0.28, 1.07], [0.5, 1.2], [0.72, 1.12], [0.88, 0.82], [1, 0.36]];
  const host = v.lathe(base, axis, prof, T.root, { part: 'body' });
  // purple shoulders, as if it had caught the sun
  v.lathe([0, 0, 1.5], [0, 0, 0.64], [[0, 1.15], [0.12, 1.13], [0.4, 0.98], [0.7, 0.72], [1, 0.36]], T.turnip, { part: 'body', near: host + 1e-3 });
  shine(v, host + 2e-3, [0, 0, 1.4], 1.06);
  const look = gaze(v, [1, 0, 0.1]);
  const side: V3 = [-look[1], look[0], 0];
  const on = (s: number, z: number): V3 => add([look[0] * 1.2, look[1] * 1.2, z], mul(side, s));
  face(v, host + 4e-3, [1.18, 0, 1.24], 0.23, 0.35, { part: 'body', skin: '#e9d8cc', lid: 0.2 });
  if (v.sees(look) > 0.1) for (const y of [1, -1]) {
    v.blade(on(0.12 * y, 1.6), on(0.64 * y, 1.7), 0.12, look, T.hair, { part: 'body', at: 0.45, near: v.onto(host, look, 90) });
    v.blade(on(0, 0.92), on(0.7 * y, 0.74), 0.18, look, T.hair, { part: 'moustache', at: 0.4, near: v.onto(host, look, 92) });
  }
  // the leaves it whips around
  const crown = v.near([0, 0, 2.04]) + 0.5;
  for (const [d, reach, up] of [[0.9, 1.5, 0.75], [-0.9, 1.5, 0.75], [1.9, 1.5, 0.9], [-1.9, 1.5, 0.9], [2.8, 1.2, 1.2]] as const) {
    const [x, y] = [Math.cos(ahead + d), Math.sin(ahead + d)];
    const part = d > 0 ? 'switch-a' : 'switch-b';
    const near = crown + v.near([x, y, 0]) * 0.1;
    const elbow: V3 = [x * reach * 0.52, y * reach * 0.52, 2.14 + up];
    const tip: V3 = [x * reach * 1.16, y * reach * 1.16, 2.0 + up * 0.45];
    v.tube([[x * 0.12, y * 0.12, 2.04], [x * 0.3, y * 0.3, 2.14 + up * 0.7], elbow], [0.12, 0.1, 0.07], T.turnip, { part, near });
    v.blade(add(elbow, [-x * 0.14, -y * 0.14, -0.05]), tip, 0.32, [x * 0.5, y * 0.5, 1], T.leaf, { part, at: 0.45, bend: [0, 0, 0.2], near: near + 1e-3, vein: C.lime });
  }
  v.tube([[0, 0, 2.04], [0, 0, 2.2]], [0.34, 0.34], T.team, { part: 'body', near: crown + 0.2 });
  const top: V3 = [0, 0, 2.04];
  const lash = (part: string, k: number): Track => v.dance(part, top, 0.9, [{ t: 0 }, { t: 0.2, turn: -14 * k, stretch: 0.86 }, { t: 0.36, turn: 20 * k, stretch: 1.24 }, { t: 0.56, turn: -7 * k, stretch: 0.95 }, { t: 0.8 }]);
  const clips = groove(v, [{ part: 'switch-a', at: top, loose: 3 }, { part: 'switch-b', at: top, loose: 2 }, { part: 'moustache', at: [0, 0, 0.8], loose: 0.8 }], { beat: 3.4, sway: 2.4, step: 1, hop: 0.03, hit: 0.9 });
  return { ...clips, attack: [...clips.attack!.filter(({ part }) => !part.startsWith('switch')), lash('switch-a', 1), lash('switch-b', -1)] };
}

export const duskcap = b.unit({
  name: 'Great Turnip',
  desc: 'It took a whole family to pull it up, and it is still cross. Lashes everything around it, ground and air.',
  tier: 3, from: 'potting-grove', requires: ['solstice-crown'],
  supply: 6, hp: 560, armor: 3, speed: 2, sight: 10, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Turnip Tops', fx: FX.leaf, damage: 17, hits: 2, cooldown: 1.2, range: 2.8, targets: 'both', splash: { radius: 1.7, falloff: 'none' } }],
  abilities: {
    sporeFog: {
      name: 'Pollen Fog', fx: FX.pollen, desc: 'Itchy fog fills the area for 5 seconds, hurting and slowing enemies inside.',
      target: 'self', cooldown: 22,
      effect: zone(2.8, 5, 'enemies', sequence(damage(5), status({ speed: -0.3 }, 1)), 0.5),
    },
  },
  art: model(duskcapArt),
  sound: { attack: S.lash, death: S.creak, ready: S.creak, ability: { sporeFog: S.rustle } },
});

// --- First Prize -------------------------------------------------------------------

function maizeMortarArt(v: View): Clips {
  const ahead = facing(v);
  for (const d of [1.15, -1.15, 2.0, -2.0, 2.8, -2.8]) {
    const [c, s] = [Math.cos(ahead + d), Math.sin(ahead + d)];
    v.tube([[c * 0.5, s * 0.5, 0.36], [c * 1.04, s * 1.04, 0.3], [c * 1.36, s * 1.36, 0.06]], [0.22, 0.18, 0.1], T.moss, { part: d > 0 ? 'legs-a' : 'legs-b', near: v.near([c * 0.8, s * 0.8, 0.1]) });
  }
  const prof: Profile = [[0, 0.6], [0.08, 0.96], [0.32, 1.26], [0.6, 1.24], [0.84, 0.96], [0.96, 0.5], [1, 0.2]];
  const host = v.lathe([0, 0, 0.18], [0, 0, 1.72], prof, T.pumpkin, { part: 'body' });
  ribs(v, host, 0.18, 1.72, [[0.03, 0.8], [0.2, 1.14], [0.45, 1.27], [0.72, 1.12], [0.9, 0.76], [0.98, 0.34]], 10, '#c2560f', 0.045, ahead + TAU / 20);
  shine(v, host + 2e-3, [0, 0, 1.2], 1.1);
  face(v, host + 4e-3, [1.24, 0, 1.3], 0.25, 0.36, { part: 'body', skin: '#f59a34', mouth: 0.8, cheeks: true });
  // the rosette it won
  const n: V3 = unit([0.3, 1, 0]);
  if (v.sees(n) > -0.1) {
    const at: V3 = [n[0] * 1.27, n[1] * 1.27, 0.98];
    const near = v.onto(host, unit([n[0], n[1], 0.2]), 90);
    const [s2, u2]: [V3, V3] = [unit([-n[1], n[0], 0]), [0, 0, 1]];
    for (const k of [1, -1]) v.blade(at, add(at, add(mul(s2, 0.24 * k), [0, 0, -0.78])), 0.2, n, T.team, { part: 'body', at: 0.9, near });
    for (let i = 0; i < 10; i++) { const h = (i / 10) * TAU; v.disc(add(at, add(mul(s2, Math.cos(h) * 0.33), mul(u2, Math.sin(h) * 0.33))), n, 0.14, i % 2 ? 'team' : 'team-light', { part: 'body', near: near + 1e-3, stroke: C.ink, width: 0.025, both: true }); }
    v.disc(at, n, 0.3, '#fff4c8', { part: 'body', near: near + 2e-3, stroke: C.ink, width: 0.03, both: true });
    v.disc(at, n, 0.18, C.honey, { part: 'body', near: near + 3e-3, both: true });
  }
  // the stem it hung from, its leaves and two slinging vines
  const crown = host + 0.4;
  leaves(v, [0, 0, 1.84], 0.86, 0.34, 5, T.leaf, { part: 'head', lift: 0.02, near: crown, vein: C.lime });
  v.tube([[0, 0, 1.8], [-0.04, 0, 2.12], [0.2, 0, 2.36]], [0.2, 0.13, 0.15], T.moss, { part: 'head', near: crown + 0.01 });
  for (const y of [1, -1]) {
    const [part, near] = [y > 0 ? 'arm-r' : 'arm-l', v.near([0.1, y * 1.3, 1.6]) + (v.near([0, y, 0]) > 0 ? 0.5 : -0.5)];
    v.tube([[-0.1, y * 0.9, 1.5], [-0.2, y * 1.5, 1.7], [-0.4, y * 1.6, 2.3]], [0.15, 0.13, 0.1], T.stem, { part, near });
    v.mass([{ at: [-0.46, y * 1.6, 2.56], r: [0.3, 0.3, 0.26] }], T.pumpkin, { part, near: near + 2e-3 });
    v.tube([[-0.46, y * 1.6, 2.78], [-0.42, y * 1.6, 2.94]], [0.07, 0.05], T.moss, { part, near: near + 3e-3 });
    leaves(v, [-0.42, y * 1.6, 2.34], 0.36, 0.15, 5, T.team, { part, lift: 0.3, near: near + 4e-3 });
  }
  const fling = (part: string, y: number): Track => v.dance(part, [0, y * 0.9, 1.5], 1, [{ t: 0 }, { t: 0.2, turn: -20 * v.c, stretch: 0.84 }, { t: 0.34, turn: 46 * v.c, stretch: 1.16, move: [0.1, 0, 0] }, { t: 0.56, turn: 12 * v.c }, { t: 0.84 }]);
  const clips = groove(v, [{ part: 'head', at: [0, 0, 1.7], loose: 1 }, { part: 'arm-r', at: [0, 0.9, 1.5], loose: 2.4 }, { part: 'arm-l', at: [0, -0.9, 1.5], loose: 2.4 }], { beat: 3.6, sway: 1.8, step: 1, hop: 0.05, hit: 1 });
  return { ...clips, attack: [...clips.attack!.filter(({ part }) => !part.startsWith('arm')), fling('arm-r', 1), fling('arm-l', -1)] };
}

export const maizeMortar = b.unit({
  name: 'First Prize',
  desc: 'Won the village fair and walked off with the ribbon. Only one can exist. Shells the ground, shoots at the sky and looks after its garden.',
  tier: 3, from: 'potting-grove', requires: ['solstice-crown'], limit: 1,
  supply: 8, hp: 760, armor: 3, speed: 1.8, sight: 13, size: 'massive', attributes: ['armored', 'bio', 'massive'],
  energy: { max: 200, start: 100 },
  weapons: [
    { name: 'Pumpkin Shell', fx: FX.pumpkin, damage: 16, cooldown: 1.8, range: 7.5, targets: 'ground', splash: { radius: 1.2, falloff: 'linear' }, projectile: { speed: 13, look: 'shell' } },
    { name: 'Seed Darts', fx: FX.husk, damage: 15, hits: 2, cooldown: 1.4, range: 7, targets: 'air', projectile: { speed: 17, look: 'orb' } },
  ],
  abilities: {
    kernelStrike: {
      name: 'Falling Pumpkin', fx: FX.pumpkin, desc: 'An enormous pumpkin lands 1.8 seconds later, hitting everything under it.',
      target: 'point', range: 13, cooldown: 48,
      effect: delay(1.8, area(2.8, 'enemies', damage(110, { structure: 75 }))),
    },
    bloomSurge: {
      name: 'Sunny Spell', fx: FX.sun, desc: 'Nearby plants heal 40 HP and get a 60-point barrier for 8 seconds.',
      target: 'self', cooldown: 55,
      effect: area(3.5, 'allies', sequence(heal(40), barrier(60, 8))),
    },
    hypnoPollen: {
      name: 'Puppet Pollen', fx: FX.pollen, desc: 'Takes control of one enemy for 4 seconds.',
      target: 'enemy', range: 7.5, energy: 100,
      effect: { ...channel(4, 0.5, status({ control: true }, 0.8)), leash: 9 },
    },
  },
  art: model(maizeMortarArt),
  sound: { attack: S.sling, death: S.creak, ready: S.creak, ability: { kernelStrike: S.sling, bloomSurge: S.bell, hypnoPollen: S.lull } },
});
`;export{n as default};
