const t=`// The first hatch: grubs, scythes, walking bile bags, spitters and fresh hatchlings.
import { type Clips, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import { add, bob3, lunge3, sway, throb, walkClips, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from '../art.ts';
import { eyes, legs, maw, model, ribs, sac, spike } from '../model.ts';

// --- Grub --------------------------------------------------------------------------

function grubArt(v: View): Clips {
  for (const [i, x] of [0.3, 0.02, -0.26].entries()) for (const y of [1, -1]) spike(v, [x, 0.24 * y, 0.22], [x + 0.06, 0.46 * y, 0.02], 0.07, { part: (i + (y > 0 ? 1 : 0)) % 2 ? 'legs-a' : 'legs-b', fill: T.chitin });
  ribs(v, [[-0.82, 0, 0.24], [-0.5, 0, 0.44], [0.0, 0, 0.46], [0.44, 0, 0.4]], [0.13, 0.34, 0.38, 0.3], 6, T.team, { part: 'body', belly: T.flesh, near: v.near([-0.15, 0, 0.42]) });
  const skull = v.mass([{ at: [0.52, 0, 0.42], r: [0.24, 0.27, 0.25] }], T.flesh, { part: 'head' });
  maw(v, skull, [0.75, 0, 0.4], [1, 0, 0.12], 0.17, { teeth: 7, throat: C.amber });
  eyes(v, skull, [1, -1].flatMap((y): [V3, V3, number][] => [[[0.56, 0.2 * y, 0.6], [0.4, 0.6 * y, 0.6], 0.06], [[0.44, 0.23 * y, 0.62], [0.1, 0.7 * y, 0.6], 0.042]]));
  for (const y of [1, -1]) v.tube([[0.44, 0.1 * y, 0.64], [0.56, 0.2 * y, 0.92], [0.78, 0.26 * y, 0.98]], [0.05, 0.035, 0.045], T.flesh, { part: 'head', width: 0.02 });
  const crawl = (t: number, a: number): Track[] => [v.dance('body', [-0.1, 0, 0.1], t, [{ t: 0, stretch: 1 - a }, { t: 0.5, stretch: 1 + a }]), v.track('head', t, [{ t: 0, move: [a * 0.6, 0, 0] }, { t: 0.5, move: [-a * 0.6, 0, a * 0.5] }])];
  const steps = walkClips(v, { period: 0.5, stride: 0.09 });
  return { ...steps, idle: crawl(1.8, 0.04), move: [...crawl(0.5, 0.12), ...(steps.move ?? []).filter((t) => t.part.startsWith('legs'))], attack: [lunge3(v, 'head', 0.6, 0.2)] };
}

export const grub = b.unit({
  name: 'Grub',
  desc: 'Mostly stomach. Hauls what it eats, then grows into any building.',
  tier: 1, from: 'hive-heart', worker: true,
  supply: 1, hp: 40, armor: 0, speed: 2.5, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Soft Bite', fx: FX.blood, damage: 5, cooldown: 1.5, range: 0.5, targets: 'ground' }],
  art: model(grubArt),
  sound: { attack: S.nip, death: S.squish, ready: S.nip },
});

// --- Scythe ------------------------------------------------------------------------

function mantidArt(v: View): Clips {
  legs(v, { from: 0.16, to: -0.32, n: 2, hip: 0.5, w: 0.16, reach: 0.44, knee: 0.66, r: 0.075 });
  // a jointed tail curled over its back
  ribs(v, [[-0.18, 0, 0.5], [-0.62, 0, 0.5], [-0.86, 0, 0.84], [-0.66, 0, 1.2]], [0.22, 0.19, 0.14, 0.07], 6, T.chitin, { part: 'tail', near: v.near([-0.6, 0, 0.6]) });
  spike(v, [-0.68, 0, 1.14], [-0.34, 0, 1.46], 0.08, { part: 'tail' });
  const host = ribs(v, [[-0.3, 0, 0.5], [0.0, 0, 0.62], [0.2, 0, 0.94]], [0.24, 0.31, 0.24], 4, T.team, { part: 'body', spine: 0.13, near: v.near([0, 0, 0.7]) });
  const skull = v.lathe([0.12, 0, 1.12], [0.52, 0, -0.06], [[0, 0.17], [0.35, 0.24], [0.8, 0.15], [1, 0.05]], T.chitin, { part: 'head', flat: 0.8 });
  eyes(v, skull, [1, -1].flatMap((y): [V3, V3, number][] => [[[0.4, 0.2 * y, 1.18], [0.5, 0.8 * y, 0.35], 0.085], [[0.28, 0.21 * y, 1.23], [0.1, 0.85 * y, 0.5], 0.06], [[0.52, 0.12 * y, 1.17], [0.7, 0.6 * y, 0.4], 0.05]]));
  for (const y of [1, -1]) {
    spike(v, [0.6, 0.07 * y, 1.02], [0.82, 0.05 * y, 0.92], 0.045, { part: 'head' });
    spike(v, [0.14, 0.12 * y, 1.24], [-0.24, 0.26 * y, 1.46], 0.07, { part: 'head' });
    // scythes
    const part = y > 0 ? 'arm-r' : 'arm-l';
    const near = v.near([0.5, 0.42 * y, 0.9]) + 0.05;
    v.tube([[0.16, 0.24 * y, 0.94], [0.36, 0.48 * y, 1.02], [0.56, 0.46 * y, 1.3]], [0.085, 0.1, 0.085], T.chitin, { part, near });
    v.tube([[0.52, 0.46 * y, 1.36], [0.96, 0.42 * y, 1.28], [1.12, 0.34 * y, 0.94], [1.02, 0.28 * y, 0.6]], [0.1, 0.13, 0.09, 0.008], T.bone, { part, near: near + 1e-3 });
    for (const [x, z] of [[0.86, 1.14], [0.94, 0.98]] as const) spike(v, [x + 0.04, 0.38 * y, z], [x - 0.14, 0.36 * y, z - 0.06], 0.035, { part, near: near + 5e-4 });
  }
  void host;
  const chop = (part: string, at: number): Track => v.track(part, 0.7, [{ t: 0, pitch: 0, move: [0, 0, 0] }, { t: at, pitch: 34, move: [-0.05, 0, 0.1] }, { t: at + 0.16, pitch: -38, move: [0.2, 0, -0.06] }, { t: 1, pitch: 0, move: [0, 0, 0] }]);
  return walkClips(v, { period: 0.28, stride: 0.12, parts: ['arm-r', 'arm-l', 'tail'], idle: [bob3(v, 'arm-r', 1.4, 0.04), bob3(v, 'arm-l', 1.7, 0.04), sway('tail', 1.8, 5)], move: [bob3(v, 'arm-r', 0.14, 0.04), bob3(v, 'arm-l', 0.14, 0.04), sway('tail', 0.28, 6)], attack: [chop('arm-r', 0.2), chop('arm-l', 0.45), lunge3(v, 'head', 0.7, 0.08)] });
}

export const mantid = b.unit({
  name: 'Scythe',
  desc: 'Two bone blades and an empty stomach. Fast, cheap and rarely alone.',
  tier: 1, requires: ['mantid-den'],
  supply: 0.5, hp: 40, armor: 0, speed: 4.3, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Bone Scythes', fx: FX.blood, damage: 5, cooldown: 0.6, range: 0.3, targets: 'ground' }],
  art: model(mantidArt),
  sound: { attack: S.slash, death: S.squish, ready: S.hiss },
});

// --- Bile Bag ----------------------------------------------------------------------

function bombardierArt(v: View): Clips {
  legs(v, { from: 0.32, to: -0.2, n: 2, hip: 0.34, w: 0.16, reach: 0.44, knee: 0.52, r: 0.07 });
  // all belly, and all of it bile
  const belly: V3 = [-0.3, 0, 0.72];
  v.glow(belly, 0.8, C.acid, { part: 'sac', near: v.near(belly) - 0.3 });
  const host = sac(v, belly, [0.5, 0.48, 0.48], { part: 'sac' });
  for (const g of [0, 1, 2, 3, 4]) {
    const a = (g / 5) * Math.PI * 2 + 0.3;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    v.tube([[0.14, c * 0.16, 0.56 + s * 0.12], [-0.16, c * 0.5, 0.72 + s * 0.48], [-0.6, c * 0.42, 0.72 + s * 0.4]], [0.085, 0.07, 0.012], T.team, { part: 'claws', near: v.onto(host, [0, c, s], 30) });
  }
  const skull = v.lathe([0.1, 0, 0.5], [0.5, 0, -0.04], [[0, 0.2], [0.4, 0.23], [1, 0.1]], T.chitin, { part: 'head' });
  eyes(v, skull, [1, -1].flatMap((y): [V3, V3, number][] => [[[0.4, 0.17 * y, 0.6], [0.5, 0.75 * y, 0.4], 0.075], [[0.28, 0.2 * y, 0.64], [0.1, 0.8 * y, 0.5], 0.05]]), { color: C.amber });
  for (const y of [1, -1]) spike(v, [0.54, 0.08 * y, 0.44], [0.76, 0.04 * y, 0.32], 0.05, { part: 'head' });
  const wobble = (t: number, a: number): Track => v.dance('sac', [-0.3, 0, 0.3], t, [{ t: 0, stretch: 1 + a }, { t: 0.5, stretch: 1 - a }]);
  return walkClips(v, { period: 0.26, stride: 0.12, parts: ['sac', 'claws'], idle: [wobble(1.1, 0.06), throb('claws', 1.1, 1.03)], move: [wobble(0.26, 0.09), bob3(v, 'claws', 0.13, 0.03)], attack: [throb('sac', 0.3, 1.25)] });
}

export const bombardier = b.unit({
  name: 'Bile Bag',
  desc: 'A walking bag of bile. It bursts on whatever it reaches, and that is all it does.',
  tier: 1, morphFrom: 'mantid', requires: ['acid-nest'],
  supply: 0.5, hp: 40, armor: 0, speed: 3.6, sight: 8, size: 'small', attributes: ['bio'],
  weapons: [{ name: 'Bile Burst', fx: FX.bile, damage: 30, cooldown: 2, range: 0.3, targets: 'ground', suicide: true, bonus: { light: 20, structure: 20 }, splash: { radius: 1.5, falloff: 'linear' } }],
  art: model(bombardierArt),
  sound: { attack: S.burst, death: S.burst, ready: S.gurgle },
});

// --- Spitter -----------------------------------------------------------------------

function spitterArt(v: View): Clips {
  legs(v, { from: 0.24, to: -0.36, n: 3, hip: 0.36, w: 0.2, reach: 0.42, knee: 0.52, r: 0.065 });
  const host = ribs(v, [[-0.62, 0, 0.36], [-0.2, 0, 0.44], [0.18, 0, 0.5]], [0.16, 0.36, 0.28], 5, T.team, { part: 'body', flat: 0.82, near: v.near([-0.2, 0, 0.4]) });
  // the throat: a bile sac under a long ribbed neck
  sac(v, [0.3, 0, 0.74], [0.27, 0.29, 0.29], { near: v.near([0.3, 0, 0.72]) + 0.04 });
  ribs(v, [[0.02, 0, 0.66], [-0.04, 0, 1.04], [0.14, 0, 1.38], [0.42, 0, 1.46]], [0.19, 0.15, 0.14, 0.15], 6, T.chitin, { part: 'neck', near: v.near([0.06, 0, 1.1]) + 0.02 });
  const skull = v.lathe([0.28, 0, 1.44], [0.52, 0, 0.1], [[0, 0.15], [0.4, 0.21], [0.8, 0.19], [1, 0.22]], T.chitin, { part: 'head', near: v.near([0.5, 0, 1.5]) + 0.06 });
  maw(v, skull, [0.8, 0, 1.54], [0.98, 0, 0.2], 0.21, { teeth: 6 });
  eyes(v, skull, [1, -1].flatMap((y): [V3, V3, number][] => [[[0.42, 0.17 * y, 1.58], [0.1, 0.85 * y, 0.5], 0.07], [[0.56, 0.16 * y, 1.61], [0.3, 0.8 * y, 0.5], 0.05]]), { color: C.amber });
  for (const y of [1, -1]) for (const [x, z, l] of [[0.24, 1.5, 0.36], [0.14, 1.36, 0.26]] as const) spike(v, [x, 0.12 * y, z], [x - l, 0.3 * y, z + l * 0.55], 0.06, { part: 'head' });
  void host;
  return walkClips(v, { period: 0.4, stride: 0.09, parts: ['neck', 'sac'], idle: [throb('sac', 1.6, 1.08), bob3(v, 'neck', 1.8, 0.02)], move: [bob3(v, 'neck', 0.2, 0.035), bob3(v, 'sac', 0.2, 0.03)], attack: [throb('sac', 0.9, 0.72), v.track('head', 0.9, [{ t: 0, move: [0, 0, 0] }, { t: 0.2, move: [-0.12, 0, 0.04] }, { t: 0.32, move: [0.14, 0, 0] }, { t: 1, move: [0, 0, 0] }])] });
}

export const spitter = b.unit({
  name: 'Spitter',
  desc: 'Its throat is longer than its legs. Spits at the ground and at the sky.',
  tier: 1, requires: ['termite-mound'],
  supply: 1, hp: 74, armor: 0, speed: 3.4, sight: 9, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Acid Spit', fx: FX.bile, damage: 10, cooldown: 1.05, range: 5, targets: 'both', projectile: { speed: 15, look: 'spit' } }],
  art: model(spitterArt),
  sound: { attack: S.spit, death: S.squish, ready: S.gurgle },
});

// --- Hatchling ---------------------------------------------------------------------

function locustArt(v: View): Clips {
  legs(v, { from: 0.2, to: -0.24, n: 2, hip: 0.32, w: 0.12, reach: 0.44, knee: 0.7, r: 0.055 });
  ribs(v, [[-0.56, 0, 0.4], [-0.2, 0, 0.44], [0.12, 0, 0.46]], [0.1, 0.24, 0.22], 4, T.flesh, { part: 'body', near: v.near([-0.2, 0, 0.42]) });
  const skull = v.mass([{ at: [0.28, 0, 0.56], r: [0.3, 0.28, 0.27] }], T.flesh, { part: 'head' });
  maw(v, skull, [0.56, 0, 0.5], [1, 0, 0], 0.13, { teeth: 5 });
  eyes(v, skull, [1, -1].map((y): [V3, V3, number] => [[0.44, 0.21 * y, 0.66], [0.6, 0.65 * y, 0.35], 0.11]));
  // still wearing half of its egg
  const n = 9;
  const rim = Array.from({ length: n }, (_, i): V3 => {
    const g = (i / n) * Math.PI * 2;
    return [0.16 + Math.cos(g) * 0.32, Math.sin(g) * 0.32, 0.72 + (i % 2 ? 0.1 : -0.02)];
  });
  v.lathe([0.16, 0, 0.72], [-0.1, 0, 0.42], [[0, 0.33], [0.5, 0.28], [0.85, 0.14], [1, 0.03]], T.team, { part: 'head', near: skull + 0.02 });
  rim.forEach((p, i) => { if (v.sees([p[0] - 0.16, p[1], 0]) > 0) v.face([p, rim[(i + 1) % n]!, add(p, [0, 0, -0.14])], T.team, { part: 'head', both: true, near: skull + 0.021 }); });
  const hop = (t: number): Track[] => ['body', 'head'].map((part, i) => v.track(part, t, [{ t: 0, move: [0, 0, 0], stretch: 0.88 }, { t: 0.15 + i * 0.04, move: [0, 0, 0.02], stretch: 0.94 }, { t: 0.5 + i * 0.04, move: [0.04, 0, 0.24], stretch: 1.12 }, { t: 0.92, move: [0, 0, 0], stretch: 0.88 }]));
  return walkClips(v, { period: 0.36, stride: 0.12, move: hop(0.36), idle: [throb('body', 0.9, 1.05)], attack: [lunge3(v, 'head', 0.6, -0.12), throb('body', 0.6, 1.12)] });
}

export const locust = b.unit({
  name: 'Hatchling',
  desc: 'Still wearing its egg. Bites everything it sees, then starves.',
  tier: 1,
  supply: 0.5, hp: 50, armor: 0, speed: 3.6, sight: 6, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'First Bite', fx: FX.bile, damage: 10, cooldown: 0.6, range: 3, targets: 'ground', projectile: { speed: 14, look: 'spit' } }],
  art: model(locustArt),
  sound: { attack: S.nip, death: S.squish, ready: S.hiss },
});
`;export{t as default};
