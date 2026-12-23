// The reef, modelled in 3D and drawn once from the south: floating rocks, crystal, coral, small suns and one black hole.
import { radialGradient, type Clips } from '@slopwar/api';
import { b } from './ids.ts';
import { ORDER, UP, add, bob3, fade, poly, pulse, spin, steam, sway, throb, type Fill, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from './art.ts';
import { coral, crystal, globe, islet, picture, ring, sparkle, starfield, strew, trail } from './model.ts';

// --- Star Reef ---------------------------------------------------------------------

function throneArt(v: View): Clips {
  islet(v, 0.94, 0.34);
  for (const [x, y, h, fill, light] of [[-0.62, -0.42, 0.95, T.rose, C.gold], [0.64, -0.4, 0.86, T.teal, C.pink]] as const) coral(v, [x, y, 0.34], h, 1, fill, light);
  for (const [a, b, r, fill] of [[[-0.34, -0.5, 0.3], [-0.52, -0.62, 1.3], 0.15, T.team], [[0.3, -0.5, 0.3], [0.5, -0.62, 1.4], 0.16, T.team], [[-0.04, -0.6, 0.3], [-0.04, -0.72, 1.62], 0.18, T.nebula]] as [V3, V3, number, Fill][]) crystal(v, a, b, r, fill, 2);
  // a young planet and its ring
  const at: V3 = [0, 0, 0.98];
  v.glow(at, 1.0, C.cyan, { near: 3, part: 'aura' });
  const host = globe(v, at, 0.5, T.team, [[[-0.4, 0.8, 0.5], 0.36, C.mint], [[0.5, 0.8, 0.1], 0.32, C.mint], [[0.1, 0.7, 0.8], 0.2, '#ffffffd8'], [[-0.1, 0.9, -0.3], 0.24, C.mint], [[0.7, 0.4, 0.7], 0.2, '#ffffffd8']], 'planet', 4);
  ring(v, host, at, [0.24, 0.2, 1], 0.78, 0.1, [C.gold, '#ff9f6b'], 'planet');
  ring(v, host, at, [0.24, 0.2, 1], 0.92, 0.035, [C.star, C.pink], 'planet');
  // the mouth of the reef
  v.lathe([0, 0.66, 0.3], [0, 0.1, 0.34], [[0, 0.34], [0.6, 0.28], [1, 0.12]], T.nebula, { near: 5 });
  v.disc([0, 0.86, 0.44], [0, 1, 0.3], 0.17, C.cyan, { near: 5, stroke: C.ink, width: 0.03, part: 'door' });
  v.disc([0, 0.88, 0.42], [0, 1, 0.3], 0.1, C.white, { near: 5, part: 'door' });
  for (const [x, y, z, r, fill] of [[-0.62, 0.42, 0.72, 0.09, T.sun], [0.66, 0.4, 0.66, 0.08, T.ice], [-0.86, 0.1, 0.62, 0.06, T.ice]] as const) crystal(v, [x, y, 0.3], [x * 1.1, y + 0.04, z], r, fill, 6);
  v.mass([{ at: [0.78, 0.1, 1.5], r: 0.085 }], T.moon, { part: 'moon', near: 7 });
  return { idle: [bob3(v, 'planet', 4, 0.05), throb('aura', 4, 1.08), pulse('door', 2, 0.6), v.track('moon', 6, [{ t: 0, move: [0, 0, 0] }, { t: 0.5, move: [-1.4 * 0.35, 0, 0.12] }, { t: 1, move: [0, 0, 0] }]), throb('hover', 4, 0.94)] };
}

export const throne = b.building({
  name: 'Star Reef',
  desc: 'A reef around a young planet. Trains Star Krill and takes in what they carry.',
  role: 'townhall',
  footprint: 'large', hp: 1000, shields: 1000, armor: 1,
  trains: ['shrimp'],
  art: picture(throneArt),
  sound: { ready: S.whale, death: S.fade },
});

// --- Little Star -------------------------------------------------------------------

function beaconArt(v: View): Clips {
  islet(v, 0.66, 0.26);
  for (const [x, y, z, r, fill] of [[-0.4, -0.1, 0.86, 0.13, T.team], [0.42, -0.08, 0.8, 0.13, T.team], [-0.3, 0.34, 0.56, 0.09, T.nebula], [0.34, 0.32, 0.6, 0.09, T.nebula]] as const) crystal(v, [x * 0.8, y, 0.24], [x * 1.4, y, z], r, fill, 1);
  const at: V3 = [0, 0, 1.2];
  v.glow(at, 0.95, C.gold, { near: 2, part: 'aura' });
  const host = globe(v, at, 0.36, T.sun, [], 'star', 3);
  for (const y of [-0.13, 0.13]) v.disc([y, 0.33, 1.26], [y, 1, 0.2], 0.045, C.ink, { near: host + 1e-3, part: 'star' });
  v.curve([[-0.07, 0.35, 1.14], [0, 0.36, 1.1], [0.07, 0.35, 1.14]], C.ink, 0.024, { near: host + 1e-3, part: 'star' });
  ring(v, host + 0.01, at, [0.3, 0.3, 1], 0.6, 0.075, ['#ffffff', C.cyan], 'ring');
  return { idle: [throb('aura', 2.4, 1.14), bob3(v, 'star', 2.8, 0.06), bob3(v, 'ring', 2.8, 0.05)] };
}

export const beacon = b.building({
  name: 'Little Star',
  desc: 'Provides supply. Every other building needs its light.',
  role: 'supply',
  footprint: 'small', field: 6.5, hp: 200, shields: 200, armor: 1,
  art: picture(beaconArt),
  sound: { ready: S.choir, death: S.fade },
});

// --- Gas Anemone -------------------------------------------------------------------

function ventArt(v: View): Clips {
  islet(v, 0.86, 0.3);
  const arms = Array.from({ length: 11 }, (_, i) => (i / 11) * Math.PI * 2 + 0.2).sort((a, b) => Math.sin(a) - Math.sin(b));
  const frond = (g: number, i: number): void => {
    const [c, s] = [Math.cos(g), Math.sin(g)];
    v.tube([[c * 0.4, s * 0.36, 0.3], [c * 0.78, s * 0.66, 0.66], [c * 0.72, s * 0.6, 1.08]], [0.12, 0.1, 0.05], i % 2 ? T.team : T.rose, { ...ORDER, part: i % 2 ? 'arms-a' : 'arms-b' });
    v.mass([{ at: [c * 0.72, s * 0.6, 1.1], r: 0.085 }], i % 2 ? C.cyan : C.gold, { ...ORDER, part: i % 2 ? 'arms-a' : 'arms-b' });
  };
  arms.filter((g) => Math.sin(g) < 0.1).forEach(frond);
  v.lathe([0, 0, 0.3], [0, 0, 0.62], [[0, 0.46], [0.5, 0.4], [1, 0.5]], T.team, ORDER);
  const [x, y] = v.at([0, 0, 0.92]);
  v.disc([0, 0, 0.92], UP, 0.48, radialGradient(x, y, 0.48, [C.mint, '#1c5fa6']), { ...ORDER, stroke: C.ink, width: 0.03, part: 'gas' });
  for (const i of [0, 1, 2]) v.paint(0, [{ part: `gas${i}`, shape: 'circle', x: (i - 1) * 0.16, y: y, r: 0.15 - i * 0.02, fill: `${C.mint}b0` }]);
  arms.filter((g) => Math.sin(g) >= 0.1).forEach(frond);
  return { idle: [sway('arms-a', 3, 3), sway('arms-b', 3.6, -3), pulse('gas', 1.8, 0.7), ...steam(3, 2.2, [0.05, -0.5], 'gas')] };
}

export const vent = b.building({
  name: 'Gas Anemone',
  desc: 'Sits on a vent and breathes in.',
  role: 'gas',
  footprint: 'medium', hp: 500, shields: 450, armor: 1,
  art: picture(ventArt),
  sound: { ready: S.swoop, death: S.fade },
});

// --- Moon Gate ---------------------------------------------------------------------

function grottoArt(v: View): Clips {
  islet(v, 0.94, 0.28);
  // a crescent moon with a door of light
  const c: V3 = [0, -0.1, 1.06];
  v.glow(c, 1.05, C.cyan, { near: 1, part: 'aura' });
  const arc = (r: number, from: number, to: number, y: number): V3[] => Array.from({ length: 7 }, (_, i): V3 => {
    const g = from + ((to - from) * i) / 6;
    return [Math.cos(g) * r, y, 1.06 + Math.sin(g) * r];
  });
  const [x, y] = v.at(c);
  v.disc(c, [0, 1, 0], 0.62, radialGradient(x, y, 0.62, ['#e6fcff', '#5b3bd0']), { near: 2, part: 'door' });
  for (const [k, q, color] of [[0, 0.46, C.pink], [2.1, 0.46, C.cyan], [4.2, 0.46, C.white]] as const) v.curve([0.2, 0.5, 0.8, 1.1].map((t): V3 => [Math.cos(k + t * 2.4) * q * t, -0.08, 1.06 + Math.sin(k + t * 2.4) * q * t]), color, 0.05, { near: 2, part: 'swirl' });
  v.tube(arc(0.74, -0.85, -5.45, 0), [0.03, 0.2, 0.28, 0.3, 0.28, 0.2, 0.03], T.moon, { near: 3 });
  for (const [g, r] of [[3.1, 0.08], [3.7, 0.06], [2.5, 0.07], [4.6, 0.08], [2.0, 0.05]] as const) v.disc([Math.cos(g) * 0.75, 0.16, 1.06 + Math.sin(g) * 0.75], [0, 1, 0.2], r, '#c4b5e6', { near: 3 });
  // steps, and crystals in the team colour
  for (const [y0, z, w] of [[0.5, 0.36, 0.42], [0.68, 0.31, 0.5]] as const) v.box([0, y0, z], [w, 0.12, 0.05], T.ice, { near: 4 });
  for (const [px, py, z, r] of [[-0.72, 0.16, 0.98, 0.15], [0.74, 0.14, 0.9, 0.15], [-0.58, 0.46, 0.68, 0.11], [0.6, 0.46, 0.64, 0.11], [-0.86, -0.1, 0.72, 0.1]] as const) crystal(v, [px * 0.9, py, 0.26], [px * 1.12, py, z], r, T.team, 5);
  return { idle: [spin('swirl', 7), pulse('door', 2.6, 0.75), throb('aura', 2.6, 1.08), throb('hover', 4, 0.94)] };
}

export const grotto = b.building({
  name: 'Moon Gate',
  desc: 'A door in a crescent moon. Trains ground troops.',
  role: 'production', requires: ['throne'],
  footprint: 'medium', hp: 500, shields: 500, armor: 1,
  trains: ['crab', 'archer', 'puffer', 'eel', 'octopus', 'torpedo-ray'],
  art: picture(grottoArt),
  sound: { ready: S.chime, death: S.fade },
});

// --- Comet Roost -------------------------------------------------------------------

function skyreefArt(v: View): Clips {
  islet(v, 0.9, 0.28);
  coral(v, [-0.56, -0.3, 0.28], 0.9, 1, T.teal, C.pink);
  // the roost
  v.tube([[0.04, -0.08, 0.26], [-0.08, -0.08, 0.8], [0.1, -0.08, 1.36]], [0.24, 0.16, 0.11], T.rose, { near: 2 });
  for (const [x, z, k] of [[0.62, 1.32, 1], [-0.6, 1.5, -1]] as const) v.tube([[0, -0.08, 0.86], [x * 0.6, -0.08, z - 0.4], [x, -0.08, z]], [0.12, 0.09, 0.07], T.rose, { near: 2 + k * 1e-3 });
  for (const [i, [x, z, r]] of ([[0.66, 1.42, 0.3], [-0.64, 1.6, 0.28], [0.12, 1.52, 0.38]] as const).entries()) {
    v.lathe([x, -0.08, z - 0.12], [0, 0, 0.16], [[0, r * 0.3], [0.7, r * 0.9], [1, r]], T.team, { near: 3 + i });
    const at: V3 = [x, -0.08, z + 0.16];
    trail(v, at, [x + 0.52, -0.3, z + 0.58], r * 0.5, i === 1 ? C.pink : C.cyan, `comet${i}`, 3.1 + i);
    v.glow(at, r * 0.9, C.star, { near: 3.15 + i, part: `comet${i}` });
    v.mass([{ at, r: r * 0.48 }], i === 1 ? T.ember : T.ice, { near: 3.2 + i, part: `comet${i}` });
  }
  coral(v, [0.52, 0.34, 0.28], 0.62, 7, T.teal, C.gold);
  for (const [x, y, z, r] of [[-0.42, 0.44, 0.7, 0.11], [-0.66, 0.26, 0.62, 0.09], [0.1, 0.6, 0.58, 0.09]] as const) crystal(v, [x, y, 0.26], [x * 1.1, y, z], r, T.team, 8);
  return { idle: [bob3(v, 'comet0', 2.3, 0.05), bob3(v, 'comet1', 2.9, 0.05), bob3(v, 'comet2', 2.6, 0.06), throb('hover', 4, 0.94)] };
}

export const skyreef = b.building({
  name: 'Comet Roost',
  desc: 'Tall coral where comets come to rest. Trains flyers.',
  role: 'production', requires: ['tide-archive'],
  footprint: 'medium', hp: 600, shields: 600, armor: 1,
  trains: ['jelly', 'flyingfish', 'manta', 'whale', 'oarfish'],
  art: picture(skyreefArt),
  sound: { ready: S.swoop, death: S.fade },
});

// --- Star Forge --------------------------------------------------------------------

function abyssForgeArt(v: View): Clips {
  islet(v, 0.98, 0.3, 0, T.dark);
  const claw = (g: number, near: number, h = 1): void => {
    const [c, s] = [Math.cos(g), Math.sin(g)];
    v.tube([[c * 0.62, s * 0.6, 0.2], [c * 0.98, s * 0.8, 0.2 + 0.46 * h], [c * 0.86, s * 0.68, 0.2 + 1.04 * h], [c * 0.34, s * 0.28, 0.2 + 1.42 * h]], [0.22 * h, 0.2 * h, 0.15 * h, 0.02], T.team, { near });
    v.curve([[c * 0.84, s * 0.72 + 0.12, 0.46], [c * 0.98, s * 0.8 + 0.12, 0.2 + 0.56 * h], [c * 0.86, s * 0.68 + 0.1, 0.2 + h]], C.gold, 0.035, { near: near + 1e-3, part: 'veins' });
  };
  claw(-1.57, 1);
  claw(-2.6, 1.1);
  claw(-0.54, 1.2);
  const at: V3 = [0, 0, 0.98];
  v.glow(at, 1.05, '#ff9a3c', { near: 2, part: 'aura' });
  for (let i = 0; i < 9; i++) {
    const g = (i / 9) * Math.PI * 2;
    v.lathe(add(at, [Math.cos(g) * 0.4, 0, Math.sin(g) * 0.4]), [Math.cos(g) * 0.26, 0, Math.sin(g) * 0.26], [[0, 0.12], [0.4, 0.07], [1, 0.004]], T.ember, { near: 3, part: 'flares', stroke: false });
  }
  v.mass([{ at, r: 0.46 }], T.sun, { near: 4, part: 'sun' });
  for (const [x, z, r] of [[-0.16, 0.14, 0.09], [0.2, -0.04, 0.07], [0.02, -0.24, 0.06]] as const) v.disc(add(at, [x, 0.42, z]), [x, 1, z], r, '#ff9a3c', { near: 4, part: 'sun' });
  claw(2.5, 5, 0.52);
  claw(0.64, 5.1, 0.52);
  // a pool of light between them, where the great ones come out
  v.disc([0, 0.62, 0.31], UP, 0.3, C.gold, { near: 5.2, part: 'veins', stroke: C.ink, width: 0.03 });
  v.disc([0, 0.62, 0.32], UP, 0.17, C.white, { near: 5.2, part: 'veins' });
  return { idle: [spin('flares', 9), throb('sun', 1.7, 1.04), throb('aura', 1.7, 1.1), pulse('veins', 1.7, 0.55), throb('hover', 4, 0.94)] };
}

export const abyssForge = b.building({
  name: 'Star Forge',
  desc: 'Three claws around a captured sun. Makes the great ones: sharks, whales, turtles and worse.',
  role: 'production', requires: ['leviathan-sanctum'],
  footprint: 'large', hp: 1000, shields: 1000, armor: 1,
  trains: ['hammerhead', 'turtle', 'oyster'],
  art: picture(abyssForgeArt),
  sound: { ready: S.nova, death: S.nova },
});

// --- Spiral Archive ----------------------------------------------------------------

function tideArchiveArt(v: View): Clips {
  islet(v, 0.88, 0.26);
  coral(v, [0.62, -0.3, 0.26], 0.74, 1, T.rose, C.gold);
  // a great spiral shell, with a galaxy wound up inside
  const c: V3 = [-0.06, 0, 0.98];
  const p = (t: number, y = 0): V3 => {
    const g = -0.5 + t * Math.PI * 4;
    const r = 0.16 + 0.46 * (1 - t);
    return add(c, [Math.cos(g) * r * 1.02, y, Math.sin(g) * r]);
  };
  v.lathe([0.44, 0.02, 0.5], [0.5, 0.06, -0.12], [[0, 0.24], [0.5, 0.33], [1, 0.4]], T.team, { near: 2 });
  v.disc([0.95, 0.08, 0.38], [1, 0.5, -0.1], 0.36, C.void, { near: 2.1, stroke: C.gold, width: 0.05 });
  v.mass([{ at: c, r: [0.68, 0.36, 0.66] }], T.team, { near: 3 });
  v.disc(add(c, [0, 0.3, 0]), [0, 1, 0], 0.58, '#1a0f45', { near: 3.1 });
  const turns = Array.from({ length: 9 }, (_, i) => p(i / 8, 0.32));
  for (const k of [0, 1, 2, 3, 4, 5]) {
    const pts = [0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => p((k + f) / 6, 0.32));
    v.curve(pts, C.pink, 0.15 - k * 0.018, { near: 3.2, part: 'spiral' });
    v.curve(pts, C.cyan, 0.06 - k * 0.006, { near: 3.3, part: 'spiral' });
  }
  starfield(v, turns.flatMap((at, i): [V3, number][] => [[add(at, [0.07, 0, 0.05]), 0.03], [add(at, [-0.06, 0, -0.08]), 0.018 + (i % 3) * 0.006]]), 3.4, 'stars');
  v.glow(add(c, [0, 0.34, 0]), 0.24, C.star, { near: 3.5, part: 'heart' });
  sparkle(v, add(c, [0, 0.34, 0]), 0.16, 3.6, 'heart');
  for (const [x, y, z, r] of [[-0.66, 0.3, 0.72, 0.12], [-0.42, 0.52, 0.56, 0.1], [0.3, 0.56, 0.54, 0.09]] as const) crystal(v, [x, y, 0.24], [x * 1.1, y, z], r, T.team, 5);
  return { idle: [pulse('spiral', 3, 0.7), pulse('stars', 1.6, 0.4), throb('heart', 1.6, 1.25), throb('hover', 4, 0.94)] };
}

export const tideArchive = b.building({
  name: 'Spiral Archive',
  desc: 'A shell with a galaxy wound up inside. Unlocks tier 2.',
  role: 'tech', requires: ['grotto'],
  techLevel: 2, footprint: 'medium', hp: 550, shields: 550, armor: 1,
  art: picture(tideArchiveArt),
  sound: { ready: S.chime, death: S.fade },
});

// --- Black Hole --------------------------------------------------------------------

function leviathanSanctumArt(v: View): Clips {
  islet(v, 0.88, 0.24, 0, T.dark);
  for (const [x, y, z, r] of [[-0.66, -0.26, 1.0, 0.15], [0.68, -0.26, 0.94, 0.15], [-0.3, -0.56, 1.16, 0.14], [0.34, -0.56, 1.1, 0.13]] as const) crystal(v, [x * 0.9, y, 0.22], [x * 1.2, y, z], r, T.team, 1);
  const at: V3 = [0, 0, 1.06];
  const n: V3 = [0.16, 0.42, 1];
  v.glow(at, 1.0, '#ff9a4c', { near: 2, part: 'aura' });
  for (const [r, w, a, b] of [[0.86, 0.1, C.pink, '#8a2aa8'], [0.72, 0.13, C.gold, '#ff7a3c'], [0.56, 0.11, C.white, C.gold]] as const) ring(v, 4, at, n, r, w, [a, b], 'disk');
  v.mass([{ at, r: 0.42 }], C.void, { near: 4, outline: false });
  v.disc(at, [0, 1, 0.9], 0.44, '#00000000', { near: 4.0001, stroke: C.star, width: 0.045 });
  // it looks back
  v.disc(add(at, [0, 0.3, 0.18]), [0, 1, 0.7], 0.16, C.gold, { near: 4.0002, part: 'eye' });
  v.lathe(add(at, [0, 0.36, 0.06]), [0, -0.04, 0.27], [[0, 0.004], [0.5, 0.045], [1, 0.004]], C.void, { near: 4.0003, part: 'eye', stroke: false });
  starfield(v, Array.from({ length: 16 }, (_, i): [V3, number] => [[Math.cos(i * 2.4) * (0.5 + strew(i, 0) * 0.5), 0, 1.1 + Math.sin(i * 2.4) * (0.45 + strew(i, 1) * 0.35)], 0.018 + 0.02 * strew(i, 2)]), 3, 'stars');
  for (const [x, z, r] of [[-0.5, 0.56, 0.1], [0.52, 0.52, 0.1], [0, 0.46, 0.08]] as const) crystal(v, [x, 0.46, 0.22], [x * 1.12, 0.48, z], r, T.team, 6);
  return { idle: [throb('disk', 2.4, 1.05), throb('aura', 2.4, 1.12), pulse('stars', 1.7, 0.3), v.track('eye', 5, [{ t: 0, move: [0, 0, 0] }, { t: 0.2, move: [0.09, 0, 0] }, { t: 0.45, move: [0.09, 0, 0] }, { t: 0.6, move: [-0.09, 0, 0] }, { t: 0.85, move: [-0.09, 0, 0] }, { t: 1, move: [0, 0, 0] }]), throb('hover', 4, 0.94)] };
}

export const leviathanSanctum = b.building({
  name: 'Black Hole',
  desc: 'It looks back. Unlocks tier 3.',
  role: 'tech', requires: ['tide-archive'],
  techLevel: 3, footprint: 'medium', hp: 600, shields: 600, armor: 1,
  art: picture(leviathanSanctumArt),
  sound: { ready: S.deep, death: S.vortex },
});

// --- Stardust Clam -----------------------------------------------------------------

function nacreForgeArt(v: View): Clips {
  islet(v, 0.92, 0.26);
  coral(v, [-0.72, -0.3, 0.26], 0.66, 1, T.teal, C.gold);
  // an open clam, back shell up
  const fan = (z0: number, k: number): V3[] => Array.from({ length: 13 }, (_, i): V3 => {
    const g = Math.PI * (i / 12);
    return [Math.cos(g) * 0.84 * k, -0.34 + 0.02 * k, z0 + Math.sin(g) * 0.98 * k * (i % 2 ? 0.94 : 1.02)];
  });
  poly(v, fan(0.44, 1), fade(v, [-0.4, 0, 1.4], [0.4, 0, 0.4], ['team-light', 'team-dark']), { near: 2, part: 'lid' });
  poly(v, fan(0.5, 0.82), fade(v, [0, 0, 1.3], [0, 0, 0.4], ['#ffe6fb', '#8f6bff']), { near: 2.1, part: 'lid' });
  for (const g of [0.5, 0.95, 1.57, 2.2, 2.64]) v.line([Math.cos(g) * 0.12, -0.3, 0.56], [Math.cos(g) * 0.62, -0.3, 0.5 + Math.sin(g) * 0.74], '#ffffff90', 0.03, { near: 2.2, part: 'lid' });
  v.lathe([0, 0.06, 0.24], [0, 0.02, 0.3], [[0, 0.44], [0.5, 0.78], [1, 0.84]], T.team, { near: 3 });
  const [x, y] = v.at([0, 0.06, 0.55]);
  v.disc([0, 0.06, 0.54], UP, 0.82, radialGradient(x, y, 0.82, ['#ffd8f6', '#5b3bd0']), { near: 3.1, stroke: C.gold, width: 0.045 });
  const at: V3 = [0, 0.06, 0.94];
  v.glow(at, 0.66, C.pink, { near: 4, part: 'pearl' });
  const host = globe(v, at, 0.28, T.moon, [], 'pearl', 4.1);
  ring(v, host, at, [0.3, 0.3, 1], 0.5, 0.055, [C.gold, C.pink], 'pearl');
  starfield(v, Array.from({ length: 28 }, (_, i): [V3, number] => {
    const [g, k] = [i * 0.9, i / 28];
    return [[Math.cos(g) * (0.62 - k * 0.3), 0.06 + Math.sin(g) * (0.5 - k * 0.24), 0.6 + k * 0.9], 0.036 - k * 0.018];
  }), 4.6, 'dust', [C.gold, C.white, C.cyan]);
  return { idle: [bob3(v, 'pearl', 2.6, 0.06), pulse('dust', 1.4, 0.35), v.dance('lid', [0, -0.34, 0.44], 3.4, [{ t: 0, stretch: 1 }, { t: 0.5, stretch: 0.95 }]), throb('hover', 4, 0.94)] };
}

export const nacreForge = b.building({
  name: 'Stardust Clam',
  desc: 'Polishes shells and fins with stardust. Researches upgrades.',
  role: 'research', requires: ['throne'],
  footprint: 'medium', hp: 550, shields: 550, armor: 1,
  art: picture(nacreForgeArt),
  sound: { ready: S.twinkle, death: S.fade },
});

// --- Pulsar Spire ------------------------------------------------------------------

function coralSpireArt(v: View): Clips {
  islet(v, 0.62, 0.24);
  crystal(v, [-0.2, -0.16, 0.22], [-0.42, -0.2, 0.9], 0.15, T.nebula, 1);
  crystal(v, [0.22, -0.16, 0.22], [0.44, -0.2, 0.8], 0.14, T.nebula, 1);
  crystal(v, [0, 0, 0.18], [0, 0, 1.32], 0.25, T.team, 2);
  crystal(v, [-0.24, 0.24, 0.2], [-0.4, 0.28, 0.62], 0.11, T.team, 3);
  crystal(v, [0.24, 0.24, 0.2], [0.38, 0.28, 0.58], 0.11, T.team, 3);
  const at: V3 = [0, 0, 1.52];
  for (const k of [1, -1]) v.tube([at, add(at, [0.36 * k, 0, 0.16 * k]), add(at, [0.78 * k, 0, 0.34 * k])], [0.09, 0.06, 0.01], fade(v, at, add(at, [0.78 * k, 0, 0.34 * k]), [`${C.cyan}f0`, `${C.cyan}00`]), { near: 4, stroke: false, part: 'beam' });
  v.glow(at, 0.5, C.cyan, { near: 4.1, part: 'orb' });
  const host = globe(v, at, 0.17, T.ice, [], 'orb', 4.2);
  ring(v, host, at, [-0.4, 0.4, 1], 0.32, 0.045, [C.white, C.pink], 'orb');
  return { idle: [spin('beam', 2.4), bob3(v, 'orb', 2.2, 0.03)], attack: [spin('beam', 0.6), throb('orb', 0.5, 1.35)] };
}

export const coralSpire = b.building({
  name: 'Pulsar Spire',
  desc: 'A captive pulsar on a crystal. Zaps ground and air.',
  role: 'defense', requires: ['nacre-forge'],
  footprint: 'small', hp: 300, shields: 300, armor: 1,
  weapons: [{ name: 'Pulsar Arc', fx: FX.ion, damage: 20, cooldown: 1.25, range: 7, targets: 'both', projectile: { speed: 16, look: 'orb' } }],
  art: picture(coralSpireArt),
  sound: { attack: S.zap, ready: S.pulsar, death: S.fade },
});

// --- Watching Polyp ----------------------------------------------------------------

function sonarPolypArt(v: View): Clips {
  islet(v, 0.62, 0.22);
  v.tube([[0, 0, 0.18], [-0.08, 0, 0.56], [0, 0.04, 0.9]], [0.22, 0.15, 0.17], T.rose, { near: 1 });
  for (let i = 0; i < 10; i++) {
    const g = (i / 10) * Math.PI * 2;
    const p = (k: number, y: number): V3 => [Math.cos(g) * k, y, 1.12 + Math.sin(g) * k];
    v.tube([p(0.3, 0), p(0.56, 0.1), p(0.74, 0.26)], [0.09, 0.075, 0.03], i % 2 ? T.team : T.rose, { near: 2, part: i % 2 ? 'arms-a' : 'arms-b' });
    v.mass([{ at: p(0.75, 0.26), r: 0.05 }], C.gold, { near: 2.1, part: i % 2 ? 'arms-a' : 'arms-b' });
  }
  v.mass([{ at: [0, 0.06, 1.12], r: [0.44, 0.3, 0.42] }], T.team, { near: 3 });
  const n: V3 = [0, 1, 0.3];
  v.disc([0, 0.3, 1.16], n, 0.33, C.star, { near: 3.1, stroke: C.ink, width: 0.03 });
  v.disc([0, 0.32, 1.16], n, 0.23, C.pink, { near: 3.2, part: 'iris' });
  v.disc([0, 0.33, 1.16], n, 0.13, C.void, { near: 3.3, part: 'iris' });
  v.disc([-0.08, 0.36, 1.26], n, 0.055, C.white, { near: 3.4, part: 'iris' });
  const [x, y] = v.at([0, 0.34, 1.16]);
  v.paint(3.5, [{ part: 'wave', shape: 'circle', x, y, r: 0.4, stroke: C.cyan, width: 0.03 }]);
  return { idle: [sway('arms-a', 2.6, 4), sway('arms-b', 3.1, -4), { part: 'wave', period: 2, keys: [{ t: 0, scale: 0.6, alpha: 0.9 }, { t: 0.8, scale: 1.9, alpha: 0 }, { t: 1, scale: 1.9, alpha: 0 }] }, { part: 'iris', period: 4, keys: [{ t: 0, dx: -0.04 }, { t: 0.5, dx: 0.04 }, { t: 1, dx: -0.04 }] }] };
}

export const sonarPolyp = b.building({
  name: 'Watching Polyp',
  desc: 'It hears light. Reveals hidden units nearby.',
  role: 'defense', requires: ['nacre-forge'],
  footprint: 'small', detector: true, hp: 250, shields: 200, armor: 1,
  art: picture(sonarPolypArt),
  sound: { ready: S.pulsar, death: S.fade },
});
