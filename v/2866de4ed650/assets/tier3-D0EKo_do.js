const e=`// The old ones: a willow with a grudge and a treehouse that went for a walk.
import { area, barrier, channel, damage, delay, heal, sequence, status, zone, type Clips, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import { TAU, gaze, groove, mid, sub, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from '../art.ts';
import { face, leaves, model } from '../model.ts';

// --- Old Willow --------------------------------------------------------------------

function duskcapArt(v: View): Clips {
  for (let i = 0; i < 6; i++) {
    const g = ((i + 0.5) / 6) * TAU;
    const [c, s] = [Math.cos(g), Math.sin(g)];
    v.tube([[c * 0.3, s * 0.3, 0.42], [c * 0.66, s * 0.66, 0.26], [c * 0.98, s * 0.98, 0.05]], [0.22, 0.16, 0.08], T.bark, { part: i % 2 ? 'legs-a' : 'legs-b', near: v.near([c * 0.6, s * 0.6, 0.1]) });
  }
  const host = v.lathe([0, 0, 0.14], [0, 0, 1.62], [[0, 0.64], [0.2, 0.54], [0.55, 0.5], [0.85, 0.56], [1, 0.4]], T.bark, { part: 'body' });
  face(v, host, [0.54, 0, 1.12], 0.2, 0.23, { part: 'body', skin: '#a67a52', iris: '#4f8f2a', brow: 0.7, lid: 0.3, mouth: 1, smile: -0.5 });
  const look = gaze(v, [1, 0, 0]);
  v.lathe(gaze(v, [0.48, 0, 0.9]), gaze(v, [0.3, 0, -0.04]), [[0, 0.11], [0.6, 0.14], [1, 0.06]], T.bark, { part: 'body', near: v.onto(host, look, 14) });
  // long green hair, parted over the face
  for (const [n, r, drop, w, fill, alt] of [[13, 1.0, 1.36, 0.17, T.leaf, T.team], [9, 0.78, 0.8, 0.19, T.team, T.moss]] as const) for (let i = 0; i < n; i++) {
    const g = ((i + 0.5) / n) * TAU;
    const [c, s] = [Math.cos(g), Math.sin(g)];
    if (c * look[0] + s * look[1] > 0.36) continue;
    v.tube([[c * r * 0.45, s * r * 0.45, 2.0], [c * r * 0.96, s * r * 0.96, 1.86], [c * r * 1.08, s * r * 1.08, 1.86 - drop * 0.55], [c * r, s * r, 1.86 - drop]], [w, w, w * 0.85, w * 0.2], i % 3 === 1 ? alt : fill, { part: i % 2 ? 'switch-a' : 'switch-b', near: v.near([c * r, s * r, 1.3]) });
  }
  const mop = v.mass([{ at: [0, 0, 2.04], r: [0.74, 0.74, 0.44] }, { at: [0.34, 0.36, 1.98], r: 0.36 }, { at: [0.34, -0.36, 1.98], r: 0.36 }, { at: [-0.42, 0.36, 2.0], r: 0.38 }, { at: [-0.42, -0.36, 2.0], r: 0.38 }, { at: [0, 0, 2.36], r: [0.44, 0.44, 0.28] }], T.leaf, { part: 'head', near: v.near([0, 0, 2.05]) + 0.3 });
  leaves(v, [0, 0, 2.52], 0.44, 0.17, 5, T.team, { part: 'head', lift: 0.7, near: mop + 0.01 });
  const top: V3 = [0, 0, 1.94];
  const lash = (part: string, k: number): Track => v.dance(part, top, 0.9, [{ t: 0 }, { t: 0.2, turn: -14 * k, stretch: 0.86 }, { t: 0.36, turn: 20 * k, stretch: 1.24 }, { t: 0.56, turn: -7 * k, stretch: 0.95 }, { t: 0.8 }]);
  const clips = groove(v, [{ part: 'head', at: [0, 0, 1.8], loose: 0.8 }, { part: 'switch-a', at: top, loose: 3.4 }, { part: 'switch-b', at: top, loose: 2.2 }], { beat: 3.4, sway: 2.4, step: 1, hop: 0.03, hit: 0.9 });
  return { ...clips, attack: [...clips.attack!.filter(({ part }) => !part.startsWith('switch')), lash('switch-a', 1), lash('switch-b', -1)] };
}

export const duskcap = b.unit({
  name: 'Old Willow',
  desc: 'Get off its lawn. Lashes everything around it, ground and air.',
  tier: 3, from: 'potting-grove', requires: ['solstice-crown'],
  supply: 6, hp: 560, armor: 3, speed: 2, sight: 10, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Willow Switches', fx: FX.leaf, damage: 17, hits: 2, cooldown: 1.2, range: 2.8, targets: 'both', splash: { radius: 1.7, falloff: 'none' } }],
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

// --- The Treehouse -----------------------------------------------------------------

function maizeMortarArt(v: View): Clips {
  for (let i = 0; i < 6; i++) {
    const g = ((i + 0.5) / 6) * TAU;
    const [c, s] = [Math.cos(g), Math.sin(g)];
    v.tube([[c * 0.34, s * 0.34, 0.5], [c * 0.84, s * 0.84, 0.34], [c * 1.2, s * 1.2, 0.07]], [0.28, 0.21, 0.1], T.wood, { part: i % 2 ? 'legs-a' : 'legs-b', near: v.near([c * 0.7, s * 0.7, 0.1]) });
  }
  const host = v.lathe([0, 0, 0.16], [0, 0, 1.5], [[0, 0.8], [0.25, 0.64], [0.6, 0.58], [1, 0.72]], T.wood, { part: 'body' });
  face(v, host, [0.62, 0, 1.06], 0.22, 0.25, { part: 'body', skin: '#b98654', iris: '#3f8fb0', brow: 0.8, mouth: 1, smile: 0.6, open: true });
  v.lathe(gaze(v, [0.58, 0, 0.84]), gaze(v, [0.28, 0, 0.02]), [[0, 0.12], [0.6, 0.15], [1, 0.07]], T.wood, { part: 'body', near: v.onto(host, gaze(v, [1, 0, 0]), 14) });
  // the crown it all sits in
  const crown = v.near([0, 0, 1.9]) + 0.2;
  v.mass([{ at: [0, 0, 1.86], r: [1.02, 1.02, 0.42] }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ at: [Math.cos((i / 6) * TAU) * 0.78, Math.sin((i / 6) * TAU) * 0.78, 1.8 + (i % 2) * 0.12] as V3, r: 0.44 }))], T.leaf, { part: 'head', near: crown });
  for (const [x, y, z] of [[0.96, 0.5, 1.72], [0.96, -0.56, 1.86], [-0.6, 0.98, 1.8], [-0.7, -0.92, 1.86], [0.1, 1.12, 1.66], [0.1, -1.12, 1.7]] as const) v.mass([{ at: [x, y, z], r: 0.12 }], T.radish, { part: 'head', near: v.onto(crown, [x, y, 0.4], 40) });
  // somebody lives here
  const house = crown + 0.02;
  v.box([-0.1, 0, 2.36], [0.4, 0.42, 0.3], T.cream, { part: 'head', near: house });
  if (v.sees([1, 0, 0]) > 0.05) v.disc([0.31, 0, 2.36], [1, 0, 0], 0.17, C.sun, { part: 'head', near: house + 1e-3, stroke: C.ink, width: 0.035 });
  if (v.sees([0, 1, 0]) > 0.05) v.disc([-0.1, 0.43, 2.36], [0, 1, 0], 0.15, C.sun, { part: 'head', near: house + 1e-3, stroke: C.ink, width: 0.035 });
  const peak: V3 = [-0.1, 0, 3.1];
  const eaves: V3[] = [[0.5, 0.6, 2.58], [-0.7, 0.6, 2.58], [-0.7, -0.6, 2.58], [0.5, -0.6, 2.58]];
  eaves.map((a, i) => ({ a, b: eaves[(i + 1) % 4]! })).forEach(({ a, b: q }) => {
    const m = mid(a, q);
    v.face([a, q, peak], T.team, { part: 'head', near: house + 2e-3 + v.near(sub(m, [-0.1, 0, 2.58])) * 1e-3, out: sub(m, [-0.1, 0, 2.3]) });
  });
  v.mass([{ at: peak, r: 0.1 }], T.honey, { part: 'head', near: house + 5e-3 });
  // a bent branch with an acorn in the sling
  const sling = (y: number, part: string): void => {
    const near = v.near([0.2, y, 1.7]) + 0.35;
    v.tube([[0, y * 0.6, 1.5], [-0.2, y * 1.15, 1.84], [-0.5, y * 1.2, 2.4]], [0.13, 0.11, 0.08], T.wood, { part, near });
    v.lathe([-0.56, y * 1.2, 2.34], [0.02, 0, 0.3], [[0, 0.1], [0.5, 0.26], [1, 0.3]], T.team, { part, near: near + 0.01 });
    v.mass([{ at: [-0.55, y * 1.2, 2.74], r: [0.22, 0.22, 0.26] }], T.honey, { part, near: near + 5e-3 });
    v.mass([{ at: [-0.55, y * 1.2, 2.88], r: [0.24, 0.24, 0.13] }], T.bark, { part, near: near + 6e-3 });
  };
  sling(1, 'arm-r');
  sling(-1, 'arm-l');
  const fling = (part: string, y: number): Track => v.dance(part, [0, y * 0.6, 1.5], 1, [{ t: 0 }, { t: 0.2, turn: -20 * v.c, stretch: 0.84 }, { t: 0.34, turn: 46 * v.c, stretch: 1.16, move: [0.1, 0, 0] }, { t: 0.56, turn: 12 * v.c }, { t: 0.84 }]);
  const clips = groove(v, [{ part: 'head', at: [0, 0, 1.6], loose: 1 }, { part: 'arm-r', at: [0, 0.6, 1.5], loose: 2.4 }, { part: 'arm-l', at: [0, -0.6, 1.5], loose: 2.4 }], { beat: 3.6, sway: 1.8, step: 1, hop: 0.05, hit: 1 });
  return { ...clips, attack: [...clips.attack!.filter(({ part }) => !part.startsWith('arm')), fling('arm-r', 1), fling('arm-l', -1)] };
}

export const maizeMortar = b.unit({
  name: 'The Treehouse',
  desc: 'It got up and left with the house still on. Only one can exist. Shells the ground, shoots at the sky and looks after its garden.',
  tier: 3, from: 'potting-grove', requires: ['solstice-crown'], limit: 1,
  supply: 8, hp: 760, armor: 3, speed: 1.8, sight: 13, size: 'massive', attributes: ['armored', 'bio', 'massive'],
  energy: { max: 200, start: 100 },
  weapons: [
    { name: 'Acorn Shell', fx: FX.nut, damage: 16, cooldown: 1.8, range: 7.5, targets: 'ground', splash: { radius: 1.2, falloff: 'linear' }, projectile: { speed: 13, look: 'shell' } },
    { name: 'Twig Darts', fx: FX.husk, damage: 15, hits: 2, cooldown: 1.4, range: 7, targets: 'air', projectile: { speed: 17, look: 'orb' } },
  ],
  abilities: {
    kernelStrike: {
      name: 'Falling Acorn', fx: FX.nut, desc: 'An enormous acorn lands 1.8 seconds later, hitting everything under it.',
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
`;export{e as default};
