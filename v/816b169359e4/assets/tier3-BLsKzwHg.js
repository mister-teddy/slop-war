const n=`// The elders: Razorwing, the Horned Colossus with four Scythes in its pouches, and the Brood Mother.
import { area, channel, damage, push, sequence, status, zone, type Clips } from '@slopwar/api';
import { b } from '../ids.ts';
import { add, bob3, lunge3, mid, sway, throb, walkClips, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from '../art.ts';
import { eyes, flyClips, legs, maw, model, ribs, sac, spike, wings } from '../model.ts';

// --- Razorwing ---------------------------------------------------------------------

function dragonflyArt(v: View): Clips {
  const z = 1.0;
  const w = wings(v, [[[0.26, 0.16, z + 0.16], [0.1, 1.86, z + 0.56], 0.26], [[-0.06, 0.16, z + 0.12], [-0.72, 1.6, z + 0.34], 0.24]]);
  // bone edges: these wings cut
  for (const y of [1, -1]) for (const [a, b] of [[[0.42, 0.5, z + 0.26], [0.16, 1.88, z + 0.58]], [[0.02, 0.5, z + 0.2], [-0.66, 1.62, z + 0.36]]] as [V3, V3][]) {
    const m = (p: V3): V3 => [p[0], p[1] * y, p[2]];
    v.tube([m(a), m(add(mid(a, b), [0.12, 0, 0.02])), m(b)], [0.03, 0.055, 0.01], T.bone, { part: y > 0 ? 'wing-r' : 'wing-l', near: v.near(m(mid(a, b))) + 0.03, width: 0.02 });
  }
  ribs(v, [[-0.12, 0, z + 0.02], [-0.8, 0, z + 0.06], [-1.4, 0, z + 0.2], [-1.84, 0, z + 0.62]], [0.22, 0.17, 0.13, 0.08], 9, T.team, { part: 'tail', belly: T.chitin, near: v.near([-0.9, 0, z]) });
  for (const y of [1, -1]) spike(v, [-1.78, 0, z + 0.56], [-1.66, 0.2 * y, z + 1.02], 0.07, { part: 'tail' });
  ribs(v, [[-0.2, 0, z], [0.36, 0, z + 0.04]], [0.28, 0.32], 3, T.team, { part: 'body', spine: 0.18, near: v.near([0.1, 0, z]) + 0.02 });
  const skull = v.lathe([0.34, 0, z + 0.02], [0.56, 0, -0.1], [[0, 0.24], [0.4, 0.3], [0.8, 0.2], [1, 0.1]], T.chitin, { part: 'head' });
  eyes(v, skull, [1, -1].flatMap((y): [V3, V3, number][] => [[[0.6, 0.25 * y, z + 0.12], [0.4, 0.8 * y, 0.35], 0.12], [[0.76, 0.16 * y, z + 0.1], [0.7, 0.55 * y, 0.45], 0.065], [[0.44, 0.27 * y, z + 0.16], [0, 0.85 * y, 0.45], 0.06]]));
  for (const y of [1, -1]) {
    v.tube([[0.8, 0.12 * y, z - 0.1], [1.04, 0.22 * y, z - 0.18], [1.18, 0.04 * y, z - 0.24]], [0.07, 0.06, 0.01], T.bone, { part: 'head', width: 0.02 });
    for (const x of [0.22, 0.02]) v.tube([[x, 0.18 * y, z - 0.18], [x + 0.14, 0.34 * y, z - 0.42], [x - 0.02, 0.26 * y, z - 0.68]], [0.055, 0.05, 0.01], T.chitin, { part: 'legs-a', width: 0.02 });
  }
  return flyClips(v, w, { beat: 0.18, parts: ['tail'], idle: [v.dance('tail', [-0.1, 0, z], 1.8, [{ t: 0.1, turn: 5 }, { t: 0.6, turn: -5 }])], move: [v.dance('tail', [-0.1, 0, z], 0.9, [{ t: 0.1, turn: 8 }, { t: 0.6, turn: -8 }])], attack: [v.dance('tail', [-0.1, 0, z], 0.75, [{ t: 0, turn: 0 }, { t: 0.2, turn: 14 }, { t: 0.4, turn: -12 }, { t: 0.8, turn: 0 }]), lunge3(v, 'head', 0.75, 0.16), lunge3(v, 'body', 0.75, 0.1)] });
}

export const dragonfly = b.unit({
  name: 'Razorwing',
  desc: 'A Stinger that outgrew its shell. Four bone-edged wings clear the sky.',
  tier: 3, morphFrom: 'wasp', requires: ['wasp-spire', 'queen-hive'],
  supply: 3, hp: 330, armor: 2, speed: 3.8, sight: 12, size: 'large', air: true, attributes: ['armored', 'bio'],
  weapons: [
    { name: 'Wing Blades', fx: FX.bone, damage: 15, cooldown: 1.5, range: 4, targets: 'air', cone: { arc: 30 }, bonus: { armored: 5 } },
    { name: 'Acid Rain', fx: FX.bile, damage: 14, cooldown: 1.4, range: 3.5, targets: 'ground', projectile: { speed: 14, look: 'spit' } },
  ],
  abilities: {
    siphon: {
      name: 'Melting Gaze', fx: FX.bile, desc: 'Stares one enemy down for 3 seconds, melting heavy armor.',
      target: 'enemy', range: 5, cooldown: 26,
      effect: { ...channel(3, 0.5, damage(9, { armored: 4 })), leash: 6.5 },
    },
  },
  art: model(dragonflyArt),
  sound: { attack: S.slash, death: S.crunch, ready: S.wings, ability: { siphon: S.blink } },
});

// --- Horned Colossus ---------------------------------------------------------------

function rhinoArt(v: View): Clips {
  legs(v, { from: 0.62, to: -0.86, n: 4, hip: 0.6, w: 0.5, reach: 0.56, knee: 0.92, r: 0.15 });
  // brood pouches along its flanks: four Scythes wait inside
  for (const y of [1, -1]) for (const x of [0.06, -0.62]) sac(v, [x, 0.66 * y, 0.74], [0.27, 0.22, 0.25], { part: 'pouch', near: v.near([x, 0.62 * y, 0.74]) });
  const host = ribs(v, [[-1.3, 0, 0.7], [-0.7, 0, 1.02], [0.0, 0, 1.12], [0.62, 0, 0.92]], [0.42, 0.86, 0.96, 0.7], 6, T.team, { part: 'body', flat: 0.72, spine: 0.34, near: v.near([-0.3, 0, 0.98]) });
  for (const y of [1, -1]) for (const [x, w] of [[-0.86, 0.72], [-0.36, 0.9], [0.14, 0.88]] as const) spike(v, [x, w * y, 1.04], [x - 0.24, (w + 0.36) * y, 1.2], 0.12, { near: v.onto(host, [0, y, 0.4], 30) });
  // the head is one great plate of bone
  const skull = v.lathe([0.5, 0, 0.92], [0.72, 0, -0.12], [[0, 0.62], [0.4, 0.6], [0.8, 0.42], [1, 0.24]], T.chitin, { part: 'head', flat: 0.8, near: v.near([0.86, 0, 0.9]) + 0.14 });
  maw(v, skull, [1.2, 0, 0.74], [0.95, 0, -0.1], 0.21, { teeth: 6 });
  eyes(v, skull, [1, -1].flatMap((y): [V3, V3, number][] => [[[1.0, 0.42 * y, 0.94], [0.5, 0.8 * y, 0.2], 0.085], [[0.86, 0.5 * y, 1.02], [0.3, 0.85 * y, 0.35], 0.065], [[1.08, 0.31 * y, 1.02], [0.6, 0.6 * y, 0.5], 0.055]]));
  v.tube([[0.9, 0, 1.24], [1.3, 0, 1.36], [1.62, 0, 1.72], [1.6, 0, 2.18]], [0.25, 0.21, 0.13, 0.01], T.bone, { part: 'head', near: skull + 0.06 });
  for (const y of [1, -1]) {
    v.tube([[0.84, 0.36 * y, 1.16], [1.22, 0.66 * y, 1.2], [1.6, 0.66 * y, 1.42]], [0.17, 0.13, 0.01], T.bone, { part: 'head', near: skull + 0.05 });
    v.tube([[1.0, 0.34 * y, 0.66], [1.38, 0.4 * y, 0.52], [1.54, 0.1 * y, 0.5]], [0.13, 0.12, 0.02], T.bone, { part: 'jaws', near: skull + 0.055 });
  }
  return walkClips(v, { period: 0.8, stride: 0.13, parts: ['jaws', 'pouch'], idle: [throb('pouch', 1.9, 1.06), sway('jaws', 2.1, 3)], move: [bob3(v, 'jaws', 0.4, 0.04), bob3(v, 'pouch', 0.4, 0.03)], attack: [v.track('head', 1.1, [{ t: 0, move: [0, 0, 0], pitch: 0 }, { t: 0.25, move: [-0.1, 0, -0.1], pitch: -10 }, { t: 0.4, move: [0.26, 0, 0.12], pitch: 16 }, { t: 1, move: [0, 0, 0], pitch: 0 }]), lunge3(v, 'jaws', 1.1, 0.2), lunge3(v, 'body', 1.1, 0.12)] });
}

export const rhino = b.unit({
  name: 'Horned Colossus',
  desc: 'Nothing on the ground wins a brawl with it. When it falls, four Scythes tear out of its pouches.',
  tier: 3, requires: ['beetle-cavern'],
  supply: 6, hp: 1320, armor: 3, speed: 3.3, sight: 9, size: 'massive', attributes: ['armored', 'bio', 'massive'],
  onDeath: b.summon('mantid', 4, 18),
  weapons: [{ name: 'Horn Slam', fx: FX.bone, damage: 54, cooldown: 1.35, range: 1.3, targets: 'ground', cone: { arc: 110 }, bonus: { armored: 10 } }],
  abilities: {
    stampede: {
      name: 'Stampede', fx: FX.bone, desc: 'Batters nearby enemies and hurls them back.',
      target: 'self', cooldown: 22,
      effect: area(2.2, 'enemies', sequence(damage(36), push(2.5))),
    },
  },
  art: model(rhinoArt),
  sound: { attack: S.slam, death: S.crunch, ready: S.roar, ability: { stampede: S.roar } },
});

// --- Brood Mother ------------------------------------------------------------------

function mothQueenArt(v: View): Clips {
  const z = 1.5;
  const w = wings(v, [[[0.2, 0.26, z + 0.2], [0.36, 2.3, z + 0.86], 0.62], [[-0.2, 0.26, z + 0.1], [-1.1, 1.9, z + 0.1], 0.54]], T.team, '#ffb06a60');
  for (const y of [1, -1]) for (const [x, k, h, r] of [[0.3, 1.5, 0.62, 0.23], [-0.72, 1.24, 0.14, 0.19]] as const) {
    const [part, n]: [string, V3] = [y > 0 ? 'wing-r' : 'wing-l', [0, -0.2 * y, 1]];
    const near = v.near([x, k * y, z + h]) + 0.3;
    v.disc([x, k * y, z + h + 0.03], n, r, C.gut, { part, near, both: true, stroke: C.bone, width: 0.035 });
    v.disc([x, k * y, z + h + 0.03], n, r * 0.52, C.slime, { part, near: near + 1e-3, both: true });
    v.disc([x, k * y, z + h + 0.03], n, r * 0.2, C.maw, { part, near: near + 2e-3, both: true });
  }
  // the brood hangs under her, and shines through
  const sack: V3 = [-0.62, 0, 0.72];
  v.glow(sack, 0.9, C.amber, { part: 'brood', near: v.near(sack) - 0.4 });
  ribs(v, [[-0.16, 0, z - 0.1], [-0.56, 0, z - 0.34], [-0.76, 0, 0.7], [-0.48, 0, 0.26]], [0.3, 0.5, 0.54, 0.2], 6, T.amber, { part: 'brood', belly: T.flesh, near: v.near([-0.6, 0, 0.8]) });
  for (const [x, zz, r] of [[-0.5, 1.02, 0.13], [-0.72, 0.8, 0.15], [-0.5, 0.6, 0.12]] as const) sac(v, [x + v.s * 0.46, v.c * 0.46, zz], r, { part: 'brood', near: v.near([-0.6, 0, 0.8]) + 0.02 });
  ribs(v, [[-0.2, 0, z], [0.16, 0, z + 0.1], [0.42, 0, z + 0.34]], [0.38, 0.42, 0.3], 4, T.team, { part: 'body', spine: 0.22, near: v.near([0.1, 0, z]) + 0.05 });
  for (const y of [1, -1]) {
    v.tube([[0.34, 0.3 * y, z + 0.1], [0.78, 0.62 * y, z + 0.02], [1.1, 0.5 * y, z - 0.36], [1.02, 0.36 * y, z - 0.72]], [0.11, 0.1, 0.08, 0.01], T.bone, { part: 'legs-a' });
    v.tube([[0.1, 0.32 * y, z - 0.12], [0.36, 0.62 * y, z - 0.36], [0.4, 0.5 * y, z - 0.84]], [0.09, 0.075, 0.01], T.chitin, { part: 'legs-a' });
  }
  const skull = v.lathe([0.34, 0, z + 0.44], [0.66, 0, 0.02], [[0, 0.24], [0.4, 0.34], [0.8, 0.2], [1, 0.08]], T.chitin, { part: 'head', near: v.near([0.66, 0, z + 0.5]) + 0.1 });
  eyes(v, skull, [1, -1].flatMap((y): [V3, V3, number][] => [[[0.72, 0.25 * y, z + 0.6], [0.5, 0.7 * y, 0.45], 0.1], [[0.86, 0.14 * y, z + 0.58], [0.75, 0.45 * y, 0.5], 0.065], [[0.56, 0.3 * y, z + 0.64], [0.1, 0.8 * y, 0.5], 0.07]]));
  // a crown of horns
  for (const [y, l, x] of [[0, 0.86, -0.1], [0.2, 0.74, -0.14], [-0.2, 0.74, -0.14], [0.4, 0.5, -0.12], [-0.4, 0.5, -0.12]] as const) spike(v, [0.48, y * 0.8, z + 0.7], [0.48 + x - l * 0.2, y * 2.1, z + 0.7 + l], 0.1, { part: 'head', near: skull - 0.005 });
  for (const y of [1, -1]) spike(v, [0.94, 0.08 * y, z + 0.4], [1.16, 0.03 * y, z + 0.18], 0.06, { part: 'head' });
  return flyClips(v, w, { beat: 0.62, parts: ['brood'], idle: [v.dance('brood', [-0.2, 0, z], 1.6, [{ t: 0.15, turn: 3, stretch: 1.04 }, { t: 0.65, turn: -3, stretch: 0.97 }])], move: [v.dance('brood', [-0.2, 0, z], 1.2, [{ t: 0.15, turn: 7, stretch: 1.05 }, { t: 0.65, turn: -5, stretch: 0.96 }])], attack: [throb('brood', 0.5, 1.07), lunge3(v, 'head', 1, 0.14)] });
}

export const mothQueen = b.unit({
  name: 'Brood Mother',
  desc: 'Only one can live. Her wings shed burning spores, her eggs hatch in the air, and one look turns an enemy into her child.',
  tier: 3, requires: ['royal-cocoon'], limit: 1,
  supply: 8, hp: 820, armor: 3, speed: 2.7, sight: 13, size: 'massive', air: true, attributes: ['armored', 'bio', 'massive', 'psionic'],
  energy: { max: 200, start: 100 },
  aura: { radius: 5, affects: 'allies', status: { armor: 1, speed: 0.15 }, only: { attributes: ['bio'] } },
  weapons: [
    { name: 'Spore Dust', fx: FX.spore, damage: 34, cooldown: 1.8, range: 4.5, targets: 'ground', splash: { radius: 1.1, falloff: 'linear' }, projectile: { speed: 13, look: 'spit' } },
    { name: 'Barbs', damage: 11, hits: 2, cooldown: 1.5, range: 6, targets: 'air', projectile: { speed: 16, look: 'spike' } },
  ],
  abilities: {
    spawnSwarm: {
      name: 'Hatch the Brood', fx: FX.flesh, desc: 'Six Scythes drop out and fight for 20 seconds.',
      target: 'self', energy: 80,
      effect: b.summon('mantid', 6, 20),
    },
    venomStorm: {
      name: 'Spore Storm', fx: FX.spore, desc: 'Burning spores fill an area for 5 seconds, hurting and slowing enemies inside.',
      target: 'point', range: 7, cooldown: 35,
      effect: zone(3, 5, 'enemies', sequence(damage(12), status({ speed: -0.45 }, 1.2)), 0.75),
    },
    parasite: {
      name: 'Brain Worm', fx: FX.shriek, desc: 'Takes control of one enemy for 4 seconds.',
      target: 'enemy', range: 7, energy: 100,
      effect: { ...channel(4, 0.5, status({ control: true }, 0.8)), leash: 9 },
    },
  },
  art: model(mothQueenArt),
  sound: { attack: S.spores, death: S.crunch, ready: S.roar, ability: { spawnSwarm: S.hatch, venomStorm: S.spores, parasite: S.gurgle } },
});
`;export{n as default};
