const n=`// The grown brood: tar, jaws in the ground, a living scream, stings, a hollow husk, one great eye and a back full of eggs.
import { area, damage, mode, reveal, sequence, status, zone, type Clips, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import { UP, add, bob3, lunge3, mul, pulse, spin, sway, throb, unit, walkClips, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from '../art.ts';
import { eyes, flyClips, legs, maw, model, ribs, sac, spike, wings } from '../model.ts';

// --- Tar Roller --------------------------------------------------------------------

function scarabArt(v: View): Clips {
  legs(v, { from: 0.06, to: -0.72, n: 3, hip: 0.4, w: 0.26, reach: 0.44, knee: 0.6, r: 0.09 });
  ribs(v, [[-0.98, 0, 0.42], [-0.6, 0, 0.64], [-0.12, 0, 0.66]], [0.22, 0.48, 0.44], 5, T.team, { part: 'body', flat: 0.76, spine: 0.14, near: v.near([-0.5, 0, 0.55]) });
  const skull = v.lathe([-0.12, 0, 0.6], [0.4, 0, -0.06], [[0, 0.3], [0.5, 0.29], [1, 0.14]], T.chitin, { part: 'head' });
  eyes(v, skull, [1, -1].flatMap((y): [V3, V3, number][] => [[[0.12, 0.25 * y, 0.72], [0.4, 0.75 * y, 0.45], 0.085], [[0.0, 0.29 * y, 0.76], [0.1, 0.8 * y, 0.5], 0.055]]), { color: C.amber });
  // a ball of burning tar
  const ball: V3 = [0.72, 0, 0.5];
  v.glow(ball, 0.78, '#ff7a1e', { part: 'ball', near: v.near(ball) - 0.2 });
  const tar = v.mass([{ at: ball, r: 0.44 }], ['#5a3a34', '#1a0a0c'], { part: 'ball' });
  for (const [x, y, z, r] of [[0.5, 0.7, 0.5, 0.13], [-0.4, 0.8, 0.3, 0.1], [0.8, 0, 0.5, 0.12], [0.6, -0.6, 0.5, 0.11], [-0.2, -0.8, 0.5, 0.12], [0.1, 0.2, 1, 0.13], [0.9, 0.4, -0.1, 0.09], [-0.7, 0.1, 0.7, 0.1]] as const) v.disc(add(ball, mul(unit([x, y, z]), 0.42)), [x, y, z], r, C.amber, { part: 'ball', near: v.onto(tar, [x, y, z], 3), stroke: '#ff5a1e', width: 0.035 });
  for (const y of [1, -1]) v.tube([[0.02, 0.24 * y, 0.58], [0.3, 0.5 * y, 0.66], [0.6, 0.36 * y, 0.72]], [0.08, 0.075, 0.03], T.chitin, { part: 'head', near: v.near(ball) + 0.05 });
  return walkClips(v, { period: 0.5, stride: 0.12, parts: ['ball'], idle: [throb('ball', 1.5, 1.05)], move: [spin('ball', 1.6)], attack: [v.track('ball', 1.5, [{ t: 0, move: [0, 0, 0], alpha: 1, scale: 1 }, { t: 0.1, move: [-0.1, 0, 0] }, { t: 0.28, move: [0.5, 0, 0.2], alpha: 0, scale: 0.9 }, { t: 0.5, move: [0, 0, 0], alpha: 0, scale: 0.3 }, { t: 0.9, move: [0, 0, 0], alpha: 1, scale: 1 }]), lunge3(v, 'head', 1.5, 0.16)] });
}

export const scarab = b.unit({
  name: 'Tar Roller',
  desc: 'Rolls a ball of burning tar into armor and walls, where it bursts.',
  tier: 2, requires: ['termite-mound', 'brood-lair'],
  supply: 2, hp: 205, armor: 2, speed: 3, sight: 9, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Tar Ball', fx: FX.tar, damage: 11, cooldown: 1.5, range: 4.5, targets: 'ground', bonus: { armored: 6, structure: 8 }, projectile: { speed: 13, look: 'spit' }, splash: { radius: 0.5, falloff: 'linear' } }],
  abilities: {
    bile: {
      name: 'Tar Pit', fx: FX.tar, desc: 'Spills burning tar that hurts enemies standing in it for 5 seconds.',
      target: 'point', range: 6.5, cooldown: 22,
      effect: zone(2, 5, 'enemies', damage(5), 0.5),
    },
  },
  art: model(scarabArt),
  sound: { attack: S.tar, death: S.crunch, ready: S.tar, ability: { bile: S.tar } },
});

// --- Pit Maw -----------------------------------------------------------------------

function jaws(v: View, z: number, x: number, k: number, near: number): void {
  for (const y of [1, -1]) {
    const part = y > 0 ? 'jaw-r' : 'jaw-l';
    v.tube([[x, 0.24 * y, z], [x + 0.36 * k, 0.6 * y * k, z + 0.08], [x + 0.86 * k, 0.5 * y * k, z + 0.06], [x + 1.02 * k, 0.08 * y, z]], [0.13 * k, 0.15 * k, 0.1 * k, 0.012], T.bone, { part, near });
    for (const [a, b] of [[0.46, 0.5], [0.72, 0.44]] as const) spike(v, [x + a * k, b * y * k, z + 0.06], [x + (a + 0.04) * k, (b - 0.24) * y * k, z + 0.04], 0.06 * k, { part, near: near + 1e-3 });
  }
}
function antlionHiddenArt(v: View): Clips {
  // a pit, and what waits in it
  v.lathe([0, 0, 0], [0, 0, 0.16], [[0, 0.98], [0.6, 0.92], [1, 0.74]], T.mud, { part: 'pit', near: -5 });
  v.disc([0, 0, 0.16], UP, 0.76, '#2e1c14', { part: 'pit', near: -4.9, stroke: C.ink, width: 0.03 });
  v.disc([0, 0, 0.12], UP, 0.52, C.maw, { part: 'pit', near: -4.8 });
  for (let i = 0; i < 8; i++) {
    const g = ((i + 0.5) / 8) * Math.PI * 2;
    spike(v, [Math.cos(g) * 0.84, Math.sin(g) * 0.84, 0.06], [Math.cos(g) * 0.98, Math.sin(g) * 0.98, 0.46], 0.1, { part: 'pit', fill: T.team, near: v.near([Math.cos(g) * 0.86, Math.sin(g) * 0.86, 0]) - (Math.sin(g) > 0 ? 0 : 2) });
  }
  const skull = v.mass([{ at: [-0.08, 0, 0.2], r: [0.3, 0.32, 0.18] }], T.chitin, { part: 'head', near: -4 });
  eyes(v, skull, [1, -1].flatMap((y): [V3, V3, number][] => [[[0.06, 0.18 * y, 0.32], [0.4, 0.4 * y, 0.8], 0.075], [[-0.1, 0.22 * y, 0.34], [0, 0.5 * y, 0.8], 0.05]]));
  jaws(v, 0.24, 0.04, 0.62, -3.9);
  return { idle: [pulse('head', 2.6, 0.8), sway('jaw-r', 2.2, 4), sway('jaw-l', 2.2, -4)], attack: [sway('jaw-r', 0.4, 9), sway('jaw-l', 0.4, -9), throb('pit', 0.8, 1.04)] };
}
function antlionArt(v: View): Clips {
  legs(v, { from: 0.24, to: -0.6, n: 3, hip: 0.4, w: 0.36, reach: 0.5, knee: 0.52, r: 0.1 });
  const host = ribs(v, [[-1.0, 0, 0.36], [-0.58, 0, 0.5], [-0.02, 0, 0.5], [0.24, 0, 0.44]], [0.2, 0.56, 0.6, 0.4], 6, T.team, { part: 'body', flat: 0.56, spine: 0.16, near: v.near([-0.36, 0, 0.46]) });
  for (const y of [1, -1]) for (const x of [-0.6, -0.16]) spike(v, [x, 0.48 * y, 0.52], [x - 0.24, 0.78 * y, 0.66], 0.09, { near: v.onto(host, [0, y, 0.4], 30) });
  const skull = v.lathe([0.2, 0, 0.46], [0.46, 0, 0], [[0, 0.33], [0.5, 0.36], [1, 0.22]], T.chitin, { part: 'head', flat: 0.66 });
  eyes(v, skull, [1, -1].flatMap((y): [V3, V3, number][] => [[[0.5, 0.29 * y, 0.6], [0.4, 0.6 * y, 0.6], 0.08], [[0.36, 0.34 * y, 0.6], [0.1, 0.7 * y, 0.6], 0.055]]));
  jaws(v, 0.42, 0.5, 0.92, skull + 0.05);
  const bite = (part: string, y: number): Track => v.dance(part, [0.5, 0.24 * y, 0.42], 1.3, [{ t: 0, turn: 0 }, { t: 0.18, turn: 16 * y }, { t: 0.32, turn: -14 * y }, { t: 0.6, turn: 0 }]);
  return walkClips(v, { period: 0.42, stride: 0.12, parts: ['jaw-r', 'jaw-l'], idle: [sway('jaw-r', 1.9, 4), sway('jaw-l', 1.9, -4)], move: [bob3(v, 'jaw-r', 0.21, 0.04), bob3(v, 'jaw-l', 0.21, 0.04)], attack: [bite('jaw-r', 1), bite('jaw-l', -1), lunge3(v, 'head', 1.3, 0.14)] });
}

export const antlion = b.unit({
  name: 'Pit Maw',
  desc: 'The ground has teeth. Dug in, it is hidden and spikes whole columns.',
  tier: 2, requires: ['sand-pit'],
  supply: 2, hp: 175, armor: 1, speed: 3.2, sight: 10, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Bone Jaws', fx: FX.blood, damage: 12, cooldown: 1.3, range: 1, targets: 'ground' }],
  modes: {
    burrowed: { name: 'Dug In', switchTime: 1.4, speed: 0, hidden: true, weapons: [{ name: 'Chitin Spikes', damage: 22, cooldown: 1.6, range: 5.5, targets: 'ground', line: { width: 0.7 }, bonus: { light: 6 } }], art: model(antlionHiddenArt) },
    surfaced: { name: 'Prowling', switchTime: 1 },
  },
  abilities: {
    burrow: {
      name: 'Dig In', desc: 'Hidden, still, and spiking everything in a line.',
      target: 'self',
      effect: mode('burrowed'),
    },
    unburrow: {
      name: 'Climb Out', desc: 'Climbs out and walks again.',
      target: 'self',
      effect: mode('surfaced'),
    },
  },
  art: model(antlionArt),
  sound: { attack: S.crunch, death: S.crunch, ready: S.dig, ability: { burrow: S.dig, unburrow: S.dig } },
});

// --- Shrieker ----------------------------------------------------------------------

function cicadaArt(v: View): Clips {
  legs(v, { from: 0.3, to: -0.3, n: 2, hip: 0.46, w: 0.24, reach: 0.44, knee: 0.66, r: 0.09 });
  ribs(v, [[-0.62, 0, 0.44], [-0.24, 0, 0.62], [0.16, 0, 0.74]], [0.2, 0.42, 0.34], 4, T.chitin, { part: 'body', near: v.near([-0.2, 0, 0.6]) });
  // two living drums
  for (const y of [1, -1]) {
    const part = y > 0 ? 'drum-r' : 'drum-l';
    const [at, n]: [V3, V3] = [[-0.12, 0.54 * y, 1.02], unit([0.5, 0.8 * y, 0.35])];
    const near = v.near(at) + 0.02;
    v.lathe(add(at, mul(n, -0.24)), mul(n, 0.26), [[0, 0.16], [0.5, 0.36], [1, 0.46]], T.team, { part, near });
    v.disc(at, n, 0.44, C.flesh, { part, near: v.onto(near, n, 3), stroke: C.bone, width: 0.06 });
    for (const [r, w] of [[0.3, 0.035], [0.16, 0.04]] as const) if (v.sees(n) > 0.05) v.disc(add(at, mul(n, 0.01)), n, r, '#ffffff00', { part, near: v.onto(near, n, 4), stroke: '#a83a58', width: w });
  }
  const skull = v.lathe([0.12, 0, 0.88], [0.44, 0, 0.16], [[0, 0.22], [0.4, 0.27], [0.8, 0.24], [1, 0.27]], T.chitin, { part: 'head' });
  maw(v, skull, [0.58, 0, 1.04], [0.94, 0, 0.32], 0.25, { teeth: 8, throat: C.flesh });
  eyes(v, skull, [1, -1].flatMap((y): [V3, V3, number][] => [[[0.32, 0.23 * y, 1.1], [0.2, 0.75 * y, 0.55], 0.075], [[0.2, 0.22 * y, 1.1], [-0.1, 0.8 * y, 0.5], 0.05]]));
  for (const [y, l] of [[0, 0.56], [0.13, 0.42], [-0.13, 0.42]] as const) spike(v, [0.14, y, 1.06], [-0.14 - l * 0.3, y * 2, 1.12 + l], 0.075, { part: 'head' });
  // what you hear, if you could see it
  for (const [i, r] of [0.34, 0.54].entries()) v.disc([0.86 + i * 0.3, 0, 1.14 + i * 0.1], [0.94, 0, 0.32], r, '#ffffff00', { part: 'scream', both: true, near: 6, stroke: \`\${C.slime}d0\`, width: 0.045 });
  const beatUp = (t: number, big: number): Track[] => [throb('drum-r', t, big), throb('drum-l', t, big)];
  return walkClips(v, { period: 0.5, stride: 0.1, parts: ['drum-r', 'drum-l'], hidden: ['scream'], idle: beatUp(0.9, 1.05), move: [bob3(v, 'drum-r', 0.25, 0.04), bob3(v, 'drum-l', 0.25, 0.04)], attack: [...beatUp(0.15, 1.12), v.track('scream', 0.75, [{ t: 0, alpha: 0.9, scale: 0.5, move: [0, 0, 0] }, { t: 0.7, alpha: 0, scale: 1.5, move: [0.4, 0, 0.1] }, { t: 1, alpha: 0 }]), throb('head', 0.3, 1.06)] });
}

export const cicada = b.unit({
  name: 'Shrieker',
  desc: 'Two living drums and one very wide mouth. Its scream slows armies, its spit glues them down.',
  tier: 2, requires: ['resin-chamber'],
  supply: 2, hp: 145, armor: 0, speed: 3, sight: 11, size: 'medium', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Shriek', fx: FX.shriek, damage: 6, cooldown: 1.5, range: 4, targets: 'ground' }],
  abilities: {
    miasma: {
      name: 'Numbing Drone', fx: FX.shriek, desc: 'Enemies in the area move at half speed and attack slower.',
      target: 'point', range: 8, energy: 75,
      effect: area(2.5, 'enemies', status({ speed: -0.5, attackSpeed: -0.2 }, 3.5)),
    },
    web: {
      name: 'Sticky Web', fx: FX.web, desc: 'Roots enemies in the area and hurts them.',
      research: 'parasitic-web', target: 'point', range: 7.5, energy: 90,
      effect: area(1.8, 'enemies', sequence(damage(16), status({ root: true }, 3))),
    },
  },
  art: model(cicadaArt),
  sound: { attack: S.shriek, death: S.squish, ready: S.drone, ability: { miasma: S.drone, web: S.spit } },
});

// --- Stinger -----------------------------------------------------------------------

function waspArt(v: View): Clips {
  const z = 0.98;
  const w = wings(v, [[[0.08, 0.14, z + 0.2], [-0.5, 1.24, z + 0.66], 0.24], [[-0.14, 0.12, z + 0.16], [-0.86, 0.78, z + 0.34], 0.17]]);
  // the abdomen curls under and points its sting ahead
  ribs(v, [[-0.1, 0, z], [-0.62, 0, z - 0.06], [-0.72, 0, z - 0.52], [-0.26, 0, z - 0.68]], [0.2, 0.28, 0.24, 0.13], 7, T.team, { part: 'body', belly: T.chitin, near: v.near([-0.5, 0, z - 0.3]) });
  v.lathe([-0.3, 0, z - 0.68], [1.14, 0, 0.12], [[0, 0.12], [0.3, 0.09], [1, 0.004]], T.bone, { part: 'sting', near: v.near([0.2, 0, z - 0.6]) + 0.04 });
  ribs(v, [[-0.16, 0, z + 0.04], [0.16, 0, z + 0.1]], [0.23, 0.24], 2, T.chitin, { part: 'body', spine: 0.14, near: v.near([0, 0, z + 0.06]) + 0.02 });
  const skull = v.mass([{ at: [0.42, 0, z + 0.1], r: [0.23, 0.26, 0.22] }], T.chitin, { part: 'head' });
  eyes(v, skull, [1, -1].flatMap((y): [V3, V3, number][] => [[[0.52, 0.18 * y, z + 0.18], [0.5, 0.75 * y, 0.35], 0.105], [[0.38, 0.22 * y, z + 0.24], [0, 0.8 * y, 0.5], 0.055]]), { color: C.amber });
  for (const y of [1, -1]) {
    spike(v, [0.6, 0.07 * y, z], [0.78, 0.03 * y, z - 0.16], 0.05, { part: 'head' });
    v.tube([[0.5, 0.1 * y, z + 0.28], [0.74, 0.22 * y, z + 0.52], [0.98, 0.24 * y, z + 0.44]], [0.035, 0.028, 0.02], T.chitin, { part: 'head', width: 0.018 });
    for (const x of [0.14, -0.06]) v.tube([[x, 0.16 * y, z - 0.08], [x + 0.06, 0.34 * y, z - 0.26], [x - 0.1, 0.28 * y, z - 0.52]], [0.045, 0.04, 0.01], T.chitin, { part: 'legs-a', width: 0.02 });
  }
  return flyClips(v, w, { beat: 0.16, parts: ['sting'], idle: [bob3(v, 'sting', 1.6, 0.05)], attack: [v.track('sting', 0.7, [{ t: 0, move: [0, 0, 0] }, { t: 0.2, move: [-0.2, 0, 0] }, { t: 0.34, move: [0.42, 0, 0.06] }, { t: 1, move: [0, 0, 0] }]), v.track('body', 0.7, [{ t: 0, move: [0, 0, 0], pitch: 0 }, { t: 0.2, move: [-0.08, 0, 0.06], pitch: 8 }, { t: 0.34, move: [0.16, 0, 0], pitch: -8 }, { t: 1, move: [0, 0, 0], pitch: 0 }])] });
}

export const wasp = b.unit({
  name: 'Stinger',
  desc: 'A sting with wings. It goes through one target and into the next.',
  tier: 2, requires: ['wasp-spire'],
  supply: 2, hp: 150, armor: 0, speed: 4.5, sight: 11, size: 'medium', air: true, attributes: ['light', 'bio'],
  weapons: [{ name: 'Bone Sting', damage: 9, cooldown: 1.4, range: 3.5, targets: 'both', bounce: { count: 2, range: 3.2, decay: 0.65 }, fireWhileMoving: true, projectile: { speed: 17, look: 'spike' } }],
  abilities: {
    dart: {
      name: 'Blood Rush', fx: FX.blood, desc: 'Flies 40 % faster for 4 seconds.',
      target: 'self', cooldown: 18,
      effect: status({ speed: 0.4 }, 4),
    },
  },
  art: model(waspArt),
  sound: { attack: S.sting, death: S.squish, ready: S.wings, ability: { dart: S.wings } },
});

// --- Hollow Husk -------------------------------------------------------------------

function juneBugArt(v: View): Clips {
  const z = 1.0;
  const w = wings(v, [[[0.2, 0.4, z + 0.36], [-0.3, 1.66, z + 0.62], 0.34], [[-0.3, 0.4, z + 0.32], [-0.94, 1.3, z + 0.42], 0.26]]);
  // the hollow: a dark hold, bone ribs, and somebody inside
  const hold = v.mass([{ at: [-0.1, 0, z - 0.22], r: [0.84, 0.5, 0.44] }], [C.gut, C.maw], { part: 'body', near: v.near([-0.1, 0, z - 0.3]) });
  for (const y of [1, -1]) {
    for (const [x, d] of [[0.34, 0.08], [-0.06, 0], [-0.46, 0.05]] as const) {
      const n: V3 = [0, y, -0.1];
      if (v.sees(n) > 0.05) for (const k of [0.07, -0.07]) v.disc([x + k, 0.49 * y, z - 0.2 + d], n, 0.04, C.slime, { part: 'body', near: v.onto(hold, n, 5) });
    }
    for (const x of [0.52, 0.14, -0.26, -0.64]) v.tube([[x, 0.46 * y, z + 0.1], [x, 0.62 * y, z - 0.26], [x + 0.04, 0.3 * y, z - 0.62], [x + 0.06, 0.02 * y, z - 0.68]], [0.07, 0.075, 0.055, 0.03], T.bone, { part: 'legs-a', near: v.onto(hold, [0, y, 0], 40) });
  }
  const host = ribs(v, [[-1.12, 0, z + 0.04], [-0.56, 0, z + 0.2], [0.14, 0, z + 0.22], [0.6, 0, z + 0.06]], [0.24, 0.62, 0.66, 0.4], 6, T.team, { part: 'body', flat: 0.62, near: hold + 0.12 });
  for (const y of [1, -1]) spike(v, [0.2, 0.5 * y, z + 0.4], [-0.1, 0.84 * y, z + 0.78], 0.11, { near: v.onto(host, [0, y, 0.5], 40) });
  const skull = v.lathe([0.52, 0, z], [0.46, 0, -0.08], [[0, 0.32], [0.5, 0.31], [1, 0.13]], T.chitin, { part: 'head', flat: 0.8 });
  eyes(v, skull, [1, -1].flatMap((y): [V3, V3, number][] => [[[0.76, 0.27 * y, z + 0.1], [0.45, 0.8 * y, 0.3], 0.085], [[0.62, 0.31 * y, z + 0.14], [0.1, 0.8 * y, 0.4], 0.06], [[0.88, 0.17 * y, z + 0.08], [0.7, 0.5 * y, 0.45], 0.05]]));
  for (const y of [1, -1]) spike(v, [0.92, 0.1 * y, z - 0.12], [1.18, 0.05 * y, z - 0.28], 0.065, { part: 'head' });
  return flyClips(v, w, { beat: 0.3 });
}

export const juneBug = b.unit({
  name: 'Hollow Husk',
  desc: 'Its insides moved out long ago. 8 supply of ground troops moved in.',
  tier: 2, requires: ['wasp-spire'], gas: 'low',
  supply: 1, hp: 200, armor: 1, speed: 2.8, sight: 9, size: 'large', air: true, attributes: ['armored', 'bio'], cargo: 8,
  art: model(juneBugArt),
  sound: { death: S.crunch, ready: S.wings },
});

// --- Glow Eye ----------------------------------------------------------------------

function fireflyArt(v: View): Clips {
  const z = 0.9;
  const w = wings(v, [[[-0.16, 0.2, z + 0.2], [-0.62, 1.12, z + 0.56], 0.22]]);
  // a tail of light
  ribs(v, [[-0.2, 0, z - 0.06], [-0.56, 0, z - 0.16], [-0.8, 0, z - 0.42]], [0.2, 0.16, 0.12], 4, T.team, { part: 'body', near: v.near([-0.5, 0, z - 0.1]) });
  v.glow([-0.88, 0, z - 0.54], 0.44, C.slime, { part: 'lamp' });
  v.mass([{ at: [-0.88, 0, z - 0.54], r: [0.16, 0.16, 0.18] }], T.slime, { part: 'lamp' });
  // one eye, and it is most of the animal
  const host = v.mass([{ at: [0.06, 0, z + 0.04], r: 0.42 }], T.flesh, { part: 'head' });
  const n: V3 = [1, 0, 0.12];
  v.disc([0.32, 0, z + 0.07], n, 0.35, C.bone, { part: 'head', near: v.onto(host, n, 2), stroke: C.ink, width: 0.03 });
  v.disc([0.4, 0, z + 0.08], n, 0.24, C.amber, { part: 'iris', near: v.onto(host, n, 3), stroke: '#d0641a', width: 0.03 });
  v.disc([0.43, 0, z + 0.08], n, 0.13, C.maw, { part: 'iris', near: v.onto(host, n, 4) });
  v.disc([0.46, 0.06, z + 0.18], n, 0.06, C.white, { part: 'iris', near: v.onto(host, n, 5) });
  for (const y of [1, -1]) {
    v.tube([[0.2, 0.34 * y, z + 0.2], [0.3, 0.3 * y, z + 0.42], [0.36, 0, z + 0.48]], [0.05, 0.09, 0.09], T.team, { part: 'head', near: v.onto(host, [0.3, y, 0.6], 6) });
    for (const x of [0.1, -0.12]) v.tube([[x, 0.24 * y, z - 0.28], [x + 0.06, 0.36 * y, z - 0.46], [x - 0.06, 0.28 * y, z - 0.7]], [0.04, 0.035, 0.01], T.chitin, { part: 'legs-a', width: 0.018 });
  }
  const look: Track = v.track('iris', 3.6, [{ t: 0, move: [0, 0, 0] }, { t: 0.2, move: [0, 0.07, 0.02] }, { t: 0.45, move: [0, 0.07, 0.02] }, { t: 0.6, move: [0, -0.07, 0] }, { t: 0.85, move: [0, -0.07, 0] }]);
  return flyClips(v, w, { beat: 0.14, parts: ['lamp', 'iris'], idle: [throb('lamp', 1.1, 1.18), look], move: [throb('lamp', 0.6, 1.15), bob3(v, 'iris', 0.8, 0.05)] });
}

export const firefly = b.unit({
  name: 'Glow Eye',
  desc: 'One eye, wide open. Nothing hides from it.',
  tier: 2, requires: ['termite-mound', 'brood-lair'], gas: 'low',
  supply: 1, hp: 120, armor: 1, speed: 3.8, sight: 12, size: 'small', air: true, attributes: ['bio'], detector: true,
  abilities: {
    flare: {
      name: 'Wide Stare', fx: FX.spore, desc: 'Lights up a wide area for 12 seconds.',
      target: 'point', range: 12, cooldown: 30,
      effect: reveal(10, 12),
    },
  },
  art: model(fireflyArt),
  sound: { death: S.squish, ready: S.blink, ability: { flare: S.blink } },
});

// --- Egg Carrier -------------------------------------------------------------------

function cricketArt(v: View): Clips {
  legs(v, { from: 0.34, to: -0.34, n: 3, hip: 0.4, w: 0.28, reach: 0.5, knee: 0.74, r: 0.08 });
  const host = ribs(v, [[-0.74, 0, 0.4], [-0.3, 0, 0.52], [0.24, 0, 0.5]], [0.26, 0.5, 0.36], 5, T.team, { part: 'body', flat: 0.62, near: v.near([-0.22, 0, 0.44]) });
  // a back full of eggs, some of them looking around
  const eggs: [V3, number, boolean][] = [[[-0.5, 0.26, 0.86], 0.2, false], [[-0.5, -0.26, 0.86], 0.2, true], [[-0.1, 0.3, 0.88], 0.21, true], [[-0.1, -0.3, 0.88], 0.21, false], [[-0.3, 0, 1.08], 0.25, true], [[-0.72, 0, 0.88], 0.17, false], [[0.14, 0, 0.94], 0.2, false]];
  for (const [at, r, awake] of eggs) {
    const near = host + 0.02 + (v.near(at) - v.near([-0.3, 0, 0.9])) * 0.1;
    sac(v, at, [r, r, r * 1.16], { part: 'eggs', near, fill: T.amber });
    if (awake) for (const k of [0.4, -0.4]) v.disc(add(at, [v.s * r * 0.8 + v.c * k * r, v.c * r * 0.8 - v.s * k * r, r * 0.3]), [v.s, v.c, 0.4], r * 0.2, C.maw, { part: 'eggs', near: near + 2e-3 });
  }
  const skull = v.lathe([0.2, 0, 0.5], [0.48, 0, 0.0], [[0, 0.26], [0.5, 0.28], [1, 0.12]], T.chitin, { part: 'head' });
  eyes(v, skull, [1, -1].flatMap((y): [V3, V3, number][] => [[[0.5, 0.21 * y, 0.62], [0.5, 0.75 * y, 0.4], 0.085], [[0.36, 0.25 * y, 0.66], [0, 0.8 * y, 0.5], 0.05]]));
  for (const y of [1, -1]) v.tube([[0.5, 0.1 * y, 0.7], [0.74, 0.26 * y, 1.06], [1.06, 0.34 * y, 1.02]], [0.04, 0.03, 0.02], T.chitin, { part: 'head', width: 0.018 });
  return walkClips(v, { period: 0.44, stride: 0.12, parts: ['eggs'], idle: [throb('eggs', 1.4, 1.04)], move: [v.track('eggs', 0.22, [{ t: 0, move: [0, 0, 0], stretch: 0.94 }, { t: 0.5, move: [0, 0, 0.05], stretch: 1.06 }])], attack: [throb('eggs', 0.3, 1.1)] });
}

export const cricket = b.unit({
  name: 'Egg Carrier',
  desc: 'Too gentle to fight. The eggs on its back are not.',
  tier: 2, requires: ['resin-chamber'],
  supply: 3, hp: 160, armor: 1, speed: 3.15, sight: 10, size: 'medium', attributes: ['armored', 'bio'],
  abilities: {
    locusts: {
      name: 'Hatch', fx: FX.flesh, desc: 'Two Hatchlings break out and fight for 18 seconds.',
      target: 'self', cooldown: 43, autocast: true,
      effect: b.summon('locust', 2, 18),
    },
  },
  art: model(cricketArt),
  sound: { death: S.squish, ready: S.hatch, ability: { locusts: S.hatch } },
});
`;export{n as default};
