// The places of the star map, modelled with the pens that draw units and buildings. Each draws itself around the
// origin in its own units: 1 is half its width, y points down. `t` is its own clock, which runs faster while pointed at.

import { linearGradient, radialGradient, type Drawing } from '@slopwar/api';
import { FRONT, TAU, UP, add, bob, drift, fade, mul, pens, poly, pulse, sway, throb, type Fill, type Tones, type V3, type View } from '@slopwar/api/kit';
import { TEAM_COLORS } from '@slopwar/engine/constants.ts';
import { DEFS, RACES, baseRaceIds } from '@slopwar/engine/data/index.ts';
import type { EntityDef } from '@slopwar/engine/data/types.ts';
import { drawSprite } from '@slopwar/render';
import { fighters, pop, rivals, smooth, spark, stand, type Pose } from './cast.ts';
import { emblemSprite } from './emblem.ts';

export type PlaceId = 'skirmish' | 'arena' | 'editor' | 'manual' | 'replays' | 'settings';
type Ctx = CanvasRenderingContext2D;
type Draw = (c: Ctx, t: number) => void;

const { picture } = pens('#15101f');
/** One layer of a place. Layers share a scale, so nothing is shrunk to fit like a building is. */
export const layer = (draw: (v: View) => Drawing['anim'] | void): Drawing => {
  const { parts, anim } = picture((v) => draw(v) ?? {});
  return { parts, anim };
};
export const put = (c: Ctx, art: Drawing, t: number, x = 0, y = 0, radius = 1): void => drawSprite(c, art, { x, y, radius, team: '#4ecbff', time: t });

/** Points of a circle `r` wide at height `z`, from angle `a` to `b`: 0 is right, a quarter turn is the front. */
const arc = (r: number, z: number, a = 0, b = Math.PI, n = 18): V3[] =>
  Array.from({ length: n + 1 }, (_, i): V3 => [Math.cos(a + ((b - a) * i) / n) * r, Math.sin(a + ((b - a) * i) / n) * r, z]);
/** Where a point of the model lands. */
const see = (x: number, y: number, z = 0): [number, number] => [x, 0.4 + y * 0.6 - z * 0.8];
const [RED, BLUE] = [TEAM_COLORS[0]!.main, TEAM_COLORS[1]!.main];

const ROCK: Tones = ['#a394b8', '#392d52'];
const STONE: Tones = ['#f6d9a4', '#8a5650'];
export const STEEL: Tones = ['#b9c6de', '#39415f'];
const VIOLET: Tones = ['#8d7fe0', '#2b2159'];
const GOLD: Tones = ['#ffe894', '#b8700f'];
const LEAF: Tones = ['#a9e65f', '#2f8a48'];
const PINE: Tones = ['#5cc98a', '#14584f'];
export const WOOD: Tones = ['#a8754a', '#4f2f24'];
const CLOUD: Tones = ['#ffffff', '#a9b9ec'];

interface Actor extends Pose { x: number; y: number; z?: number }
/** A unit standing at a point of the model. */
const act = (c: Ctx, { x, y, z = 0, ...pose }: Actor): void => stand(c, ...see(x, y), { ...pose, lift: z * 0.8 });

// --- Skirmish: a battlefield adrift ----------------------------------------------------

const tree = (v: View, x: number, y: number, s: number, i: number, fill: Fill = LEAF): void => {
  const near = 10 + y;
  v.limb([x, y, 0], [x, y, 0.2 * s], 0.035 * s, WOOD, { near });
  if (fill === PINE) for (const [z, r] of [[0.12, 0.17], [0.27, 0.13], [0.4, 0.09]] as const) v.lathe([x, y, z * s], [0, 0, 0.22 * s], [[0, r * s], [0.2, r * 0.92 * s], [1, 0.004]], fill, { near, part: `tree${i % 3}`, width: 0.014 });
  else v.mass([{ at: [x, y, 0.38 * s], r: 0.16 * s }, { at: [x - 0.1 * s, y, 0.27 * s], r: 0.12 * s }, { at: [x + 0.11 * s, y, 0.28 * s], r: 0.12 * s }], fill, { near, part: `tree${i % 3}` });
};
const crystal = (v: View, x: number, y: number, s: number, near = 10 + y): void => {
  for (const [dx, lean, h] of [[-0.07, -0.05, 0.2], [0.08, 0.07, 0.17], [0, 0.01, 0.3]] as const) v.lathe([x + dx * s, y, 0], [lean * s, 0, h * s], [[0, 0.045 * s], [0.68, 0.055 * s], [1, 0.002]], ['#d6fbff', '#2b8fd8'], { near, sharp: true, width: 0.014 });
};

const cloud = (v: View, at: V3, s: number, part: string, near: number): number =>
  v.mass([[-0.3, 0, 0.13], [-0.1, 0.08, 0.19], [0.13, 0.05, 0.16], [0.31, -0.01, 0.11]].map(([x, z, r]) => ({ at: add(at, [x! * s, 0, z! * s]), r: [r! * s * 1.15, r! * s, r! * s] as V3 })), CLOUD, { part, near, outline: false });

const island = layer((v) => {
  cloud(v, [-0.62, -0.5, -0.5], 0.9, 'cloud-a', 0);
  cloud(v, [0.7, -0.5, -0.62], 0.8, 'cloud-b', 0);
  v.lathe([0, 0, -0.02], [0, 0, -0.86], [[0, 1], [0.14, 0.95], [0.3, 0.7], [0.46, 0.6], [0.64, 0.34], [0.82, 0.2], [1, 0.03]], ROCK, { near: 1 });
  for (const [x, y, w, h] of [[-0.64, 0.1, 0.29, 0.5], [0.62, 0.12, 0.32, 0.6], [-0.27, 0.3, 0.3, 0.7], [0.24, 0.36, 0.27, 0.52]] as const) {
    v.lathe([x, y, -0.06], [x * 0.06, 0, -h], [[0, w], [0.3, w * 0.88], [0.52, w * 0.5], [0.78, w * 0.3], [1, 0.015]], ROCK, { near: 2 + y });
    v.line([x - w * 0.34, y + w, -0.2], [x - w * 0.16, y + w * 0.7, -h * 0.6], '#d9cdec66', 0.016, { near: 2.9 });
  }
  v.disc([0, 0, -0.05], UP, 1, '#5a3a30', { near: 3, stroke: v.ink, width: 0.024 });
  // turf hanging over the edge
  const lobes = 13;
  const edge = (i: number, z: number): [number, number] => v.at([Math.cos((Math.PI * i) / lobes) * 1.005, Math.sin((Math.PI * i) / lobes) * 1.005, z]);
  v.paint(3.1, [{ shape: 'curve', start: edge(0, 0), segments: Array.from({ length: lobes }, (_, i) => ({ cp1: edge(i + 0.5, i % 3 === 1 ? -0.3 : -0.2), to: edge(i + 1, -0.05) })), closed: true, fill: '#3f9148', stroke: v.ink, width: 0.018 }]);
  const [gx, gy] = v.at([-0.3, -0.35, 0]);
  v.disc([0, 0, 0], UP, 1, radialGradient(gx, gy, 1.35, ['#c3ee74', '#45a052']), { near: 4, stroke: '#2f7a40', width: 0.014 });
  v.tube([[-0.8, -0.06, 0], [-0.36, 0.1, 0], [0.32, 0.0, 0], [0.8, 0.0, 0]], [0.09, 0.17, 0.18, 0.09], ['#f3dfa4', '#d9b673'], { near: 5, stroke: '#b9924f66', width: 0.012 });
  // a stream that runs off the edge
  v.tube([[-0.74, 0.34, 0], [-0.55, 0.42, 0], [-0.46, 0.62, 0], [-0.4, 0.93, 0]], [0.03, 0.07, 0.085, 0.1], ['#b8f3ff', '#4fb4ea'], { near: 5, stroke: '#2f7aa8', width: 0.012 });
  poly(v, [[-0.51, 0.87, 0.01], [-0.29, 0.965, 0.01], [-0.3, 0.96, -0.98], [-0.49, 0.87, -0.98]], fade(v, [-0.4, 0.9, 0], [-0.4, 0.9, -0.95], ['#a5ecff', '#5cc4f200']), { near: 6, stroke: false });
  for (const i of [0, 1, 2]) v.line([-0.455 + i * 0.055, 0.92, -0.04], [-0.455 + i * 0.055, 0.92, -0.2], '#ffffffcc', 0.018, { near: 6.1, part: `fall${i}` });
  for (const [x, y, s] of [[-0.4, -0.76, 0.76], [-0.17, -0.86, 0.94], [-0.6, -0.62, 0.62], [-0.12, 0.84, 0.56], [0.05, 0.9, 0.46]] as const) tree(v, x, y, s, Math.round(s * 10));
  for (const [x, y, s] of [[0.2, -0.86, 1], [0.42, -0.78, 0.86], [0.6, -0.64, 0.7], [0.64, 0.66, 0.66], [0.8, 0.48, 0.54]] as const) tree(v, x, y, s, Math.round(s * 20), PINE);
  crystal(v, -0.84, 0.16, 0.8);
  crystal(v, 0.38, 0.8, 0.72);
  cloud(v, [0.5, 0.9, -0.74], 0.85, 'cloud-c', 20);
  cloud(v, [-0.66, 0.9, -0.84], 0.7, 'cloud-a', 20);
  const fall = (i: number) => ({ part: `fall${i}`, period: 0.9 + i * 0.17, keys: [{ t: 0, dy: 0, alpha: 0 }, { t: 0.25, dy: 0.12, alpha: 1 }, { t: 1, dy: 0.5, alpha: 0 }] });
  return { idle: [drift('cloud-a', 9, 0.07), drift('cloud-b', 11, -0.08), drift('cloud-c', 8, -0.06), sway('tree0', 3.1, 2), sway('tree1', 2.7, -2), sway('tree2', 3.5, 2.4), fall(0), fall(1), fall(2)] };
});

/** One round: both sides march out, clash, one side falls and the other cheers. */
const ROUND = 11;
const skirmish: Draw = (c, t) => {
  c.translate(0, -0.2);
  put(c, island, t);
  const round = Math.floor(t / ROUND);
  const now = t - round * ROUND;
  const show = pop(now / 0.5) * pop((ROUND - now) / 0.4);
  const cast: Actor[] = rivals(round).flatMap((race, side): Actor[] => {
    const [way, team, wins] = [side ? 1 : -1, side ? RED : BLUE, round % 2 === side];
    const base: Actor = { def: DEFS[RACES[race]!.townHall]!, x: 0.72 * way, y: -0.26, size: 0.22 * show, team, facing: 0, anim: 'idle', time: t };
    return [base, ...fighters(race).slice(0, 3).map((def, i): Actor => {
      const falls = wins ? Infinity : 5 + i * 1.1;
      const walk = smooth((now - 0.3 - i * 0.2) / 2);
      const cheer = wins && now > 7.6 ? Math.abs(Math.sin(t * 7 + i)) * 0.09 : 0;
      return {
        def, team, facing: side ? Math.PI : 0, x: way * (0.56 - (0.34 - (i % 2) * 0.05) * walk), y: [0.06, 0.38, -0.2][i]!, z: cheer,
        size: Math.min(0.165, 0.0115 * (def.radius ?? 12)) * show, time: now > falls ? now - falls : t + i * 0.3,
        anim: now > falls ? 'death' : walk < 0.98 ? 'move' : now < 7.6 ? 'attack' : 'idle',
      };
    })];
  });
  for (const a of cast.sort((p, q) => p.y - q.y)) {
    if (a.def.kind !== 'building') act(c, a);
    else drawSprite(c, a.def.sprite!, { x: a.x, y: see(0, a.y)[1] - 0.06, radius: a.size, team: a.team, time: t });
  }
  if (now > 2.4 && now < 7.4) for (let i = 0; i < 3; i++) {
    const beat = t * 1.7 + i * 0.37;
    const [x, y] = see(Math.sin(Math.floor(beat) * 2.4 + i) * 0.1, [0.06, 0.38, -0.2][i]!);
    spark(c, x, y - 0.12, 0.085, (beat % 1) * 2.4);
  }
};

// --- Bot Arena: a colosseum with an engine under it ----------------------------------

const crowdRow = (v: View, r: number, z: number, n: number, near: number, seed: number): void => {
  const hues = ['#ff8a70', '#ffd166', '#7de07a', '#6cc7ff', '#c79bff', '#ff9fd0', '#f4efe4'];
  for (let i = 0; i < n; i++) {
    const g = Math.PI * (1.09 + (0.82 * i) / (n - 1));
    const at: V3 = [Math.cos(g) * r, Math.sin(g) * r, z + 0.035];
    const part = `crowd${Math.floor((i / n) * 6)}`;
    v.mass([{ at, r: 0.036 }], hues[(i * 5 + seed) % hues.length]! as `#${string}`, { near, part, outline: false });
    v.mass([{ at: add(at, [0, 0, 0.045]), r: 0.022 }], ['#ffe2c4', '#c98e63', '#8a5a3c'][(i + seed) % 3]! as `#${string}`, { near, part, outline: false });
  }
};

const LAMPS = [1.2, 1.8].map((g): V3 => [Math.cos(g * Math.PI) * 0.98, Math.sin(g * Math.PI) * 0.98, 1.16]);

const bowl = layer((v) => {
  v.glow([0, 0, -0.86], 0.55, '#58d8ff', { near: 0, part: 'jet' });
  v.lathe([0, 0, -0.3], [0, 0, -0.5], [[0, 0.66], [0.35, 0.56], [0.6, 0.3], [1, 0.22]], STEEL, { near: 1 });
  v.lathe([0, 0, -0.62], [0, 0, -0.16], [[0, 0.27], [0.5, 0.3], [1, 0.2]], ['#8f9cc0', '#262b45'], { near: 1.1, sharp: true });
  for (const at of LAMPS) {
    v.limb([at[0], at[1], 0.4], at, 0.026, STEEL, { near: 1.5 });
    v.limb([at[0], at[1], 0.4], [at[0], at[1], 0.62], 0.045, STEEL, { near: 1.6 });
  }
  v.disc([0, 0, 0.45], UP, 1, STONE[0], { near: 2, stroke: v.ink, width: 0.026 });
  for (const [i, [r, z, fill]] of ([[0.9, 0.42, '#8f5a5c'], [0.82, 0.33, '#a56a62'], [0.74, 0.24, '#b87c6c'], [0.66, 0.14, '#6d4350']] as const).entries()) {
    v.disc([0, 0, z], UP, r, fill, { near: 3 + i, stroke: '#4a2c3a', width: 0.012 });
    if (i < 3) crowdRow(v, r - 0.045, z, 17 - i * 2, 3.5 + i, i * 3);
  }
  const [x, y] = v.at([-0.1, -0.1, 0.1]);
  v.disc([0, 0, 0.1], UP, 0.61, radialGradient(x, y, 0.75, ['#ffe7a8', '#cf9252']), { near: 7, stroke: '#7a4a3a', width: 0.014 });
  v.disc([0, 0, 0.1], UP, 0.34, '#ffffff00', { near: 7.1, stroke: '#fff6d8aa', width: 0.018 });
  v.line([0, -0.34, 0.1], [0, 0.34, 0.1], '#fff6d8aa', 0.018, { near: 7.1 });
  const hop = (i: number) => ({ part: `crowd${i}`, period: 1.5, keys: [0, 0.12, 0.24, 1].map((k, j) => ({ t: (k + i * 0.11) % 1, dy: j === 1 ? -0.05 : 0 })).sort((p, q) => p.t - q.t) });
  return { idle: [...[0, 1, 2, 3, 4, 5].map(hop), throb('jet', 0.7, 1.12)] };
});

const wall = layer((v) => {
  const edge = (r: number, z: number, near: number): number => v.curve(arc(r, z, -0.2, Math.PI + 0.2, 24), v.ink, 0.026, { near });
  poly(v, [...arc(1, 0.45), ...arc(0.8, -0.34).reverse()], linearGradient(v.at([-1, 0, 0]), v.at([1, 0, 0]), ['#fbe0ae', '#74434f']), { near: 1 });
  const on = (g: number, w: number, z: number): V3 => {
    const r = 0.885 + 0.253 * z;
    return [Math.cos(g) * r - Math.sin(g) * w, Math.sin(g) * r + Math.cos(g) * w, z];
  };
  for (let i = 0; i < 8; i++) {
    const g = (Math.PI * (i + 0.5)) / 8;
    const w = 0.075;
    poly(v, [on(g, -w, -0.2), on(g, w, -0.2), on(g, w, 0.08), on(g, w * 0.72, 0.15), on(g, 0, 0.18), on(g, -w * 0.72, 0.15), on(g, -w, 0.08)], fade(v, on(g, 0, -0.2), on(g, 0, 0.18), ['#ffe08a', '#b8442e']), { near: 2, part: `arch${i % 2}` });
    if (i % 2) continue;
    const h = g + Math.PI / 8;
    poly(v, [on(h, -0.055, 0.42), on(h, 0.055, 0.42), on(h, 0.055, -0.02), on(h, 0, 0.05), on(h, -0.055, -0.02)], i % 4 ? RED as `#${string}` : BLUE as `#${string}`, { near: 3, part: `flag${i / 2}` });
  }
  poly(v, [...arc(1, 0.45), ...arc(0.89, 0.45).reverse()], linearGradient(v.at([-1, 0, 0]), v.at([1, 0, 0]), ['#fff0cc', '#c98f7c']), { near: 4, stroke: false });
  edge(1, 0.45, 4.1);
  edge(0.89, 0.45, 4.1);
  for (let i = 0; i <= 12; i++) v.mass([{ at: [Math.cos((Math.PI * i) / 12) * 0.945, Math.sin((Math.PI * i) / 12) * 0.945, 0.48], r: 0.022 }], ['#ffffff', '#ffc94d'], { near: 5, outline: false, part: `bulb${i % 2}` });
  for (const [k, at] of LAMPS.entries()) {
    const to = see(at[0] * -0.2, 0.05, 0.1);
    const [x, y] = v.at(at);
    v.paint(6, [{ part: `beam${k}`, shape: 'poly', points: [[x - 0.05, y], [x + 0.05, y], [to[0] + 0.34, to[1] + 0.02], [to[0] - 0.34, to[1] + 0.02]], fill: linearGradient([x, y], to, ['#fff6c866', '#fff6c80a']) }]);
    const aim: V3 = [at[0] * -0.13, 0.12, -0.08];
    v.lathe(add(at, mul(aim, -0.5)), aim, [[0, 0.03], [0.3, 0.085], [1, 0.13]], STEEL, { near: 7, width: 0.02 });
    v.disc(add(at, mul(aim, 0.5)), aim, 0.12, '#fffbe0', { near: 7.1, stroke: v.ink, width: 0.018, both: true });
    v.glow(add(at, mul(aim, 0.6)), 0.26, '#ffe9a0', { near: 7.2, part: 'lamp' });
  }
  return { idle: [pulse('bulb0', 1.2, 0.45), { ...pulse('bulb1', 1.2, 0.45), keys: [{ t: 0, alpha: 1 }, { t: 0.5, alpha: 0.45 }, { t: 1, alpha: 1 }] }, pulse('lamp', 2.3, 0.7), pulse('beam0', 3.1, 0.6), pulse('beam1', 2.6, 0.6), pulse('arch0', 2.2, 0.82), pulse('arch1', 1.7, 0.82), sway('flag0', 2.2, 2.5), sway('flag1', 2.5, -2.5), sway('flag2', 2.1, 2.5), sway('flag3', 2.4, -2.5)] };
});

/** The champion's crown, on the ground at the origin. */
export const crown = layer((v) => {
  const spike = (g: number, near: number): void => {
    const root: V3 = [Math.cos(g) * 0.5, Math.sin(g) * 0.5, 0.2];
    v.blade(root, add(root, [Math.cos(g) * 0.12, Math.sin(g) * 0.12, 0.56]), 0.2, [Math.cos(g) * 0.3, 1, 0.2], GOLD, { near, at: 0.2, width: 0.05 });
    v.mass([{ at: add(root, [Math.cos(g) * 0.13, Math.sin(g) * 0.13, 0.6]), r: 0.085 }], ['#fff6d0', '#e0a020'], { near: near + 0.01 });
  };
  for (const g of [1.2, 1.5, 1.8]) spike(g * Math.PI, 1);
  v.disc([0, 0, 0.3], UP, 0.5, '#7a3f10', { near: 2, stroke: v.ink, width: 0.05 });
  poly(v, [...arc(0.53, 0.34), ...arc(0.5, 0).reverse()], linearGradient(v.at([-0.5, 0, 0]), v.at([0.5, 0, 0]), ['#fff0a8', '#b8700f']), { near: 3 });
  for (const g of [0.98, 0.7, 0.3, 0.02, 0.5]) spike(g * Math.PI, 4 + Math.sin(g * Math.PI));
  for (const g of [0.25, 0.5, 0.75]) v.disc([Math.cos(g * Math.PI) * 0.52, Math.sin(g * Math.PI) * 0.52, 0.16], FRONT, 0.075, g === 0.5 ? '#ff5a5a' : '#58d8ff', { near: 6, stroke: v.ink, width: 0.03 });
});

/** One duel: both trade blows, one runs out of health and the crown comes down on the other. */
const DUEL = 9;
const arena: Draw = (c, t) => {
  put(c, bowl, t);
  const round = Math.floor(t / DUEL);
  const now = t - round * DUEL;
  const show = pop(now / 0.45) * pop((DUEL - now) / 0.35);
  const won = round % 2;
  const falls = 5.6;
  const crowned = smooth((now - falls - 0.5) / 0.6) * smooth((DUEL - 0.5 - now) / 0.4);
  const cast = rivals(round + 7).map((race, side): Actor => {
    const def = fighters(race)[1] ?? fighters(race)[0]!;
    const [way, dead] = [side ? 1 : -1, side !== won && now > falls];
    const cheer = side === won && now > falls ? Math.abs(Math.sin(t * 6)) * 0.08 : 0;
    return { def, team: side ? RED : BLUE, facing: side ? Math.PI : 0, x: way * (0.44 - 0.2 * smooth(now / 1.2)), y: 0.02 + way * 0.03, z: 0.1 + cheer, size: Math.min(0.19, 0.014 * (def.radius ?? 12)) * show, anim: dead ? 'death' : now < 1.2 ? 'move' : now < falls ? 'attack' : 'idle', time: dead ? now - falls : t };
  });
  for (const [side, a] of cast.entries()) {
    act(c, { ...a, z: (a.z ?? 0) - 0.1, y: a.y - 0.13 });
    const hp = Math.max(0, 1 - Math.floor(Math.max(0, now - 1) / 0.76) / (side === won ? 9 : 6));
    if (hp <= 0) continue;
    const [x, y] = see(a.x * 1.2, a.y, 0.1);
    c.globalAlpha = show;
    c.fillStyle = '#15101f';
    c.fillRect(x - 0.135, y - 0.49, 0.27, 0.055);
    c.fillStyle = hp > 0.5 ? '#7df06a' : hp > 0.25 ? '#ffcf4a' : '#ff5f4a';
    c.fillRect(x - 0.125, y - 0.48, 0.25 * hp, 0.035);
    c.globalAlpha = 1;
  }
  if (now > 1.2 && now < falls) spark(c, Math.sin(Math.floor(t * 2.6) * 3) * 0.05, 0.17, 0.1, ((t * 2.6) % 1) * 2);
  put(c, wall, t);
  const champion = cast[won]!;
  const [hx, hy] = see(champion.x, champion.y - 0.13, 0);
  const hang = -0.92 + Math.sin(t * 1.6) * 0.03;
  put(c, crown, t, hx * crowned, hang + (hy - champion.size * 1.9 - (champion.z ?? 0) * 0.8 + 0.1 - hang) * crowned, 0.24 - 0.09 * crowned);
};

// --- Editor: a workshop that prints units --------------------------------------------

const hexagon = (r: number, z: number): V3[] => Array.from({ length: 6 }, (_, i): V3 => [Math.cos((i * TAU) / 6) * r, Math.sin((i * TAU) / 6) * r, z]);
const SLOTS = [0.62, 0.46, 0.3];

const bench = layer((v) => {
  v.glow([0, 0, -0.62], 0.5, '#a784ff', { near: 0, part: 'light' });
  v.lathe([0, 0, -0.14], [0, 0, -0.46], [[0, 0.74], [0.4, 0.52], [0.62, 0.22], [1, 0.13]], VIOLET, { near: 1 });
  const [top, low] = [hexagon(1, 0), hexagon(0.95, -0.17)];
  for (const [i, fill] of [[2, '#7f72cf'], [1, '#5a4ea6'], [0, '#372d72']] as const) poly(v, [top[i]!, top[i + 1]!, low[i + 1]!, low[i]!], fill, { near: 2 });
  for (const [i, k] of [[2, 0.2], [2, 0.8], [1, 0.12], [1, 0.88], [0, 0.2], [0, 0.8]] as const) {
    const at = add(mul(top[i]!, 1 - k), mul(top[i + 1]!, k));
    v.mass([{ at: [at[0] * 0.985, at[1] * 0.985, -0.085], r: 0.026 }], ['#ffffff', '#7ee8ff'], { near: 2.5, outline: false, part: `led${i % 2}` });
  }
  const [x, y] = v.at([-0.3, -0.3, 0]);
  poly(v, top, radialGradient(x, y, 1.3, ['#6a5cc4', '#241b57']), { near: 3 });
  poly(v, hexagon(0.88, 0.002), '#ffffff00', { near: 3.1, stroke: '#b9a4ff' });
  for (let k = -3; k <= 3; k++) {
    const w = 0.88 - Math.abs(k * 0.2) / 1.732;
    v.line([-w, k * 0.2, 0.002], [w, k * 0.2, 0.002], '#a996ff3c', 0.008, { near: 3.1 });
    v.line([k * 0.2, -Math.min(0.76, (0.88 - Math.abs(k * 0.2)) * 1.732), 0.002], [k * 0.2, Math.min(0.76, (0.88 - Math.abs(k * 0.2)) * 1.732), 0.002], '#a996ff3c', 0.008, { near: 3.1 });
  }
  v.disc([0, 0.04, 0.01], UP, 0.44, '#191240', { near: 4, stroke: '#7ee8ff', width: 0.022 });
  v.disc([0, 0.04, 0.012], UP, 0.34, '#ffffff00', { near: 4, stroke: '#7ee8ff66', width: 0.012 });
  // the arm that paints
  v.lathe([-0.74, -0.2, 0], [0, 0, 0.14], [[0, 0.15], [0.7, 0.13], [1, 0.09]], STEEL, { near: 5 });
  v.limb([-0.74, -0.2, 0.14], [-0.9, -0.2, 0.72], 0.045, ['#ffd98a', '#c26a1e'], { near: 5.1, part: 'arm' });
  v.limb([-0.9, -0.2, 0.72], [-0.5, -0.1, 1.02], 0.038, ['#ffd98a', '#c26a1e'], { near: 5.2, part: 'arm' });
  for (const at of [[-0.9, -0.2, 0.72], [-0.5, -0.1, 1.02]] as V3[]) v.mass([{ at, r: 0.066 }], STEEL, { near: 5.3, part: 'arm' });
  v.limb([-0.5, -0.1, 1.02], [-0.4, -0.06, 0.84], 0.022, STEEL, { near: 5.25, part: 'arm' });
  v.mass([{ at: [-0.385, -0.05, 0.8], r: 0.03 }], ['#ffffff', '#ff7ac8'], { near: 5.4, part: 'arm' });
  v.glow([-0.385, -0.05, 0.8], 0.13, '#ff9ad8', { near: 5.5, part: 'arm' });
  // the board with its sliders
  v.limb([0.82, 0.02, 0], [0.82, 0, 0.2], 0.035, STEEL, { near: 5 });
  const board = [[0.56, 0.1, 0.16], [1.12, 0.1, 0.16], [1.12, 0, 0.8], [0.56, 0, 0.8]] as V3[];
  poly(v, board, fade(v, board[3]!, board[1]!, ['#2d5fae', '#122a5c']), { near: 6, stroke: '#7ee8ff' });
  for (const z of SLOTS) v.limb([0.65, 0.09, z], [1.03, 0.09, z], 0.018, '#0b1a3c', { near: 6.1, outline: false });
  return { idle: [sway('arm', 1.9, 5), pulse('light', 2.2, 0.6), pulse('led0', 1.1, 0.35), pulse('led1', 1.5, 0.35)] };
});

const print = document.createElement('canvas');
/** `def` in blueprint: its shape in flat blue. */
function blueprint(def: EntityDef, px: number, time: number, facing: number): HTMLCanvasElement {
  const n = Math.max(1, Math.ceil(px * 5));
  if (print.width !== n) print.width = print.height = n;
  const c = print.getContext('2d')!;
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, n, n);
  drawSprite(c, def.sprite!, { x: n / 2, y: n / 2, radius: px, facing, team: '#bfe9ff', anim: 'idle', time });
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = '#2f8ff0c8';
  c.fillRect(0, 0, n, n);
  c.fillStyle = '#d8f6ff50';
  for (let y = 0; y < n; y += Math.max(3, px / 7)) c.fillRect(0, y, n, 1);
  return print;
}

const PRINT = 7;
const editor: Draw = (c, t) => {
  put(c, bench, t);
  const round = Math.floor(t / PRINT);
  const now = t - round * PRINT;
  const ids = baseRaceIds();
  const race = fighters(ids[(round * 5 + 2) % ids.length]!);
  const def = race[(round * 3) % race.length]!;
  const show = smooth(now / 0.4) * smooth((PRINT - now) / 0.4);
  const tune = (i: number): number => 0.5 + 0.42 * Math.sin(t * (0.9 + i * 0.23) + i * 2.1);
  const [r, facing, x, y] = [0.34 + 0.07 * tune(0), Math.PI / 4 + Math.floor(now / 1.4) * (Math.PI / 4), 0, 0.2];
  const team = TEAM_COLORS[Math.floor(tune(1) * TEAM_COLORS.length) % TEAM_COLORS.length]!.main;
  const beam = c.createLinearGradient(0, 0.42, 0, -0.72);
  beam.addColorStop(0, '#7ee8ff70');
  beam.addColorStop(1, '#7ee8ff00');
  c.fillStyle = beam;
  c.beginPath();
  c.moveTo(-0.42, 0.42);
  c.lineTo(-0.56, -0.72);
  c.lineTo(0.56, -0.72);
  c.lineTo(0.42, 0.42);
  c.ellipse(0, 0.42, 0.42, 0.25, 0, 0, Math.PI);
  c.fill();
  // painted below the ring of light, still a blueprint above it
  const line = 0.5 - 1.2 * smooth((now - 0.5) / 3.4);
  const px = r * c.getTransform().a;
  c.save();
  c.globalAlpha *= show;
  c.save();
  c.beginPath();
  c.rect(-1, -2, 2, 2 + line);
  c.clip();
  c.drawImage(blueprint(def, px, t, facing), x - r * 2.5, y - r * 2.5, r * 5, r * 5);
  c.restore();
  c.beginPath();
  c.rect(-1, line, 2, 2);
  c.clip();
  drawSprite(c, def.sprite!, { x, y, radius: r, facing, team, anim: now > 4.6 ? 'attack' : 'idle', time: t });
  c.restore();
  c.save();
  c.globalAlpha *= show * (line > -0.68 ? 1 : 0);
  c.strokeStyle = '#d8fbff';
  c.lineWidth = 0.022;
  c.beginPath();
  c.ellipse(0, line, 0.47, 0.13, 0, 0, TAU);
  c.stroke();
  c.restore();
  for (const [i, z] of SLOTS.entries()) {
    const [kx, ky] = see(0.65 + 0.38 * tune(i), 0.09, z);
    c.fillStyle = ['#7df06a', team, '#ffcf4a'][i]!;
    c.strokeStyle = '#15101f';
    c.lineWidth = 0.02;
    c.beginPath();
    c.arc(kx, ky, 0.042, 0, TAU);
    c.fill();
    c.stroke();
  }
};

// --- Wiki: a pop-up book of worlds ---------------------------------------------------

/** Height of an open page over the cover, `x` away from the spine. */
const leaf = (x: number): number => 0.06 + 0.15 * Math.sin(Math.min(1, x / 0.42) * Math.PI * 0.5) - 0.12 * Math.max(0, x - 0.3);
const STEPS = [0, 0.08, 0.18, 0.32, 0.5, 0.72, 0.94];

const book = layer((v) => {
  const cover: V3[] = [[-1.02, 0.66, 0], [1.02, 0.66, 0], [1.02, -0.64, 0], [-1.02, -0.64, 0]];
  v.glow([0, 0.2, -0.3], 1, '#3fe0b0', { near: 0, part: 'light' });
  poly(v, [cover[0]!, cover[1]!, [1.02, 0.66, -0.07], [-1.02, 0.66, -0.07]], '#0d4a4c', { near: 1 });
  poly(v, cover, fade(v, [-1, -0.6, 0], [1, 0.6, 0], ['#3fc7a2', '#0f6362']), { near: 1.1 });
  for (const [x, y] of [[-1, 1], [1, 1], [1, -1], [-1, -1]] as const) poly(v, [[x * 1.02, y * 0.65, 0.004], [x * 0.84, y * 0.65, 0.004], [x * 1.02, y * 0.5, 0.004]], GOLD[0], { near: 1.2 });
  for (const k of [-1, 1]) {
    const up = STEPS.map((x): V3 => [x * k, 0.57, leaf(x)]);
    poly(v, [...up, [0.94 * k, 0.57, 0.01], [0, 0.57, 0.01]], '#e8d6b2', { near: 2 });
    for (const f of [0.25, 0.5, 0.75]) v.curve(STEPS.map((x): V3 => [x * k, 0.575, 0.01 + (leaf(x) - 0.01) * f]), '#b39a70', 0.008, { near: 2.1 });
    poly(v, [...up, ...STEPS.map((x): V3 => [x * k, -0.55, leaf(x)]).reverse()], linearGradient(v.at([0, 0, 0.1]), v.at([0.24 * k, 0, 0.1]), ['#c9b083', '#fffaf0']), { near: 3 });
    const row = (y: number, a: number, b: number, w = 0.026): number => v.curve([a, (a + b) / 2, b].map((x): V3 => [x * k, y, leaf(x) + 0.004]), '#8d7a66', w, { near: 3.1 });
    for (const [i, y] of [-0.4, -0.28, -0.16, 0.12, 0.24, 0.36].entries()) if (k < 0 || i > 2) row(y, 0.2, i % 3 === 2 ? 0.6 : 0.82);
    if (k > 0) poly(v, [[0.22, -0.44, leaf(0.22) + 0.004], [0.8, -0.44, leaf(0.8) + 0.004], [0.8, 0, leaf(0.8) + 0.004], [0.22, 0, leaf(0.22) + 0.004]], '#a7dff0', { near: 3.1, stroke: '#8d7a66' });
  }
  v.tube([[0.03, 0.56, 0.06], [0.05, 0.68, 0.02], [0.02, 0.7, -0.3], [0.08, 0.7, -0.52]], [0.035, 0.04, 0.045, 0.05], [RED as `#${string}`, '#7a1f2c'], { near: 4, part: 'ribbon', width: 0.016 });
  return { idle: [sway('ribbon', 2.6, 7), pulse('light', 2.8, 0.55)] };
});

const globe = layer((v) => {
  const [x, y] = v.at([0, 0, 0]);
  v.glow([0, 0, 0], 1.45, '#6affc8', { near: 0, part: 'light' });
  v.mass([{ at: [0, 0, 0], r: 1 }], ['#8af0ff', '#1b5f9c'], { near: 1 });
  v.paint(2, [
    { part: 'land', shape: 'curve', start: [x - 0.72, y - 0.42], segments: [{ cp1: [x - 0.3, y - 0.86], to: [x + 0.06, y - 0.6] }, { cp1: [x + 0.2, y - 0.3], to: [x - 0.12, y - 0.16] }, { cp1: [x - 0.16, y + 0.24], to: [x - 0.5, y + 0.12] }, { cp1: [x - 0.98, y + 0.06], to: [x - 0.72, y - 0.42] }], closed: true, fill: '#8fe07a', stroke: '#2f8a58', width: 0.03 },
    { part: 'land', shape: 'curve', start: [x + 0.3, y - 0.02], segments: [{ cp1: [x + 0.62, y - 0.3], to: [x + 0.82, y - 0.04] }, { cp1: [x + 0.86, y + 0.4], to: [x + 0.46, y + 0.6] }, { cp1: [x + 0.12, y + 0.46], to: [x + 0.3, y - 0.02] }], closed: true, fill: '#6fcf74', stroke: '#2f8a58', width: 0.03 },
  ]);
  v.mass([{ at: [-0.2, 0, -0.62], r: [0.34, 0.1, 0.07] }, { at: [0.02, 0, -0.56], r: [0.22, 0.1, 0.08] }], '#ffffffd8', { near: 3, outline: false, part: 'cloud' });
  v.mass([{ at: [0.4, 0, 0.62], r: [0.26, 0.1, 0.06] }, { at: [0.26, 0, 0.68], r: [0.17, 0.1, 0.07] }], '#ffffffd8', { near: 3, outline: false, part: 'cloud' });
  v.paint(4, [
    { shape: 'circle', x, y, r: 1, fill: radialGradient(x - 0.36, y - 0.4, 1.6, ['#07123c00', '#07123cd0']) },
    { shape: 'ellipse', x: x - 0.44, y: y - 0.56, rx: 0.24, ry: 0.12, rotate: -38, fill: '#ffffffa8' },
  ]);
  return { idle: [drift('cloud', 6, 0.16), drift('land', 9, 0.05), pulse('light', 2.4, 0.7)] };
});

const manual: Draw = (c, t) => {
  put(c, book, t);
  // a page turning over, every few seconds, to another unit
  const ids = baseRaceIds();
  const turn = Math.floor((t + 0.7) / 4.2);
  const def = fighters(ids[(turn * 3) % ids.length]!)[turn % 4] ?? fighters(ids[0]!)[0]!;
  drawSprite(c, def.sprite!, { x: 0.51, y: 0.17, radius: 0.12, facing: Math.PI * 0.75, team: BLUE, time: t });
  const f = smooth(((t % 4.2) - 2.9) / 1.2);
  if (f > 0 && f < 1) {
    const g = Math.PI * f;
    const at = (x: number, y: number): [number, number] => see(Math.cos(g) * x, y, 0.1 + Math.sin(g) * x + Math.sin(g) * Math.sin((x / 0.92) * Math.PI) * 0.06);
    c.beginPath();
    for (const [x, y] of [...STEPS.map((x) => at(x, 0.56)), ...STEPS.map((x) => at(x, -0.54)).reverse()]) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = f < 0.5 ? '#fffaf0' : '#efe0c0';
    c.strokeStyle = '#15101f';
    c.lineWidth = 0.018;
    c.fill();
    c.stroke();
  }
  // every race on its orbit around the world the book opens on
  const [cy, r] = [-0.42 + Math.sin(t * 1.3) * 0.025, 0.36];
  for (const i of [-1, 0, 1]) {
    const lean = i * 0.22 + Math.sin(t * 0.7 + i) * 0.05;
    const ray = c.createLinearGradient(0, 0.2, lean, cy);
    ray.addColorStop(0, '#fffbd0a0');
    ray.addColorStop(1, '#a8ffe210');
    c.fillStyle = ray;
    c.beginPath();
    c.moveTo(-0.015, 0.24);
    c.lineTo(lean - 0.13, cy);
    c.lineTo(lean + 0.13, cy);
    c.lineTo(0.015, 0.24);
    c.fill();
  }
  const seats = ids.map((id, i) => {
    const g = t * 0.32 + (i / ids.length) * TAU;
    return { id, depth: Math.sin(g), x: Math.cos(g) * 0.84 - Math.sin(g) * 0.07, y: cy + Math.sin(g) * 0.2 + Math.cos(g) * -0.13 };
  }).sort((a, b) => a.depth - b.depth);
  const badge = (s: (typeof seats)[number]): void => drawSprite(c, emblemSprite(s.id), { x: s.x, y: s.y, radius: 0.105 + s.depth * 0.022, team: '#9aa4ad' });
  const ring = (from: number, to: number): void => {
    c.beginPath();
    c.ellipse(0, cy, 0.85, 0.2, -0.154, from, to);
    c.stroke();
  };
  c.strokeStyle = '#c8fff06e';
  c.lineWidth = 0.012;
  ring(Math.PI, TAU);
  for (const s of seats) if (s.depth < 0) badge(s);
  put(c, globe, t, 0, cy - 0.4 * r, r);
  ring(0, Math.PI);
  for (const s of seats) if (s.depth >= 0) badge(s);
};

// --- Replays: a reel of battles around a galaxy ----------------------------------------

/** The galaxy, seen from above: painted once, turned forever. */
const galaxy = ((): HTMLCanvasElement => {
  const s = document.createElement('canvas');
  s.width = s.height = 512;
  const c = s.getContext('2d')!;
  c.translate(256, 256);
  c.globalCompositeOperation = 'lighter';
  let seed = 9;
  const rand = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dot = (x: number, y: number, r: number, color: string): void => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, `${color.slice(0, 7)}00`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  dot(0, 0, 250, '#3a6cff60');
  for (let i = 0; i < 1500; i++) {
    const f = rand() ** 0.62;
    const g = (i % 2) * Math.PI + f * 5.2 + (rand() + rand() - 1) * 0.8;
    const r = 14 + f * 214;
    const [x, y] = [Math.cos(g) * r, Math.sin(g) * r];
    if (i < 340) dot(x, y, 24 + rand() * 26, ['#5a86ff26', '#b46cff26', '#46d6ff22', '#ff7ac81c'][i % 4]!);
    dot(x, y, 1.2 + rand() * (4.2 - f * 2), ['#ffffff', '#a8e4ff', '#ffd9f4', '#fff0b8'][Math.floor(rand() * 4)]!);
  }
  dot(0, 0, 120, '#fff2c8d0');
  return s;
})();

const button = layer((v) => {
  const [x, y] = v.at([0, 0, 0]);
  v.paint(1, [
    { shape: 'circle', x, y: y + 0.12, r: 1, fill: '#8a4a08', stroke: v.ink, width: 0.07 },
    { shape: 'circle', x, y, r: 1, fill: radialGradient(x - 0.3, y - 0.4, 1.5, ['#fff0a0', '#e8961a']), stroke: v.ink, width: 0.07 },
    { shape: 'circle', x, y, r: 0.8, fill: '#ffffff00', stroke: '#fff3b8b0', width: 0.05 },
    { shape: 'curve', start: [x - 0.3, y - 0.42], segments: [{ cp1: [x - 0.3, y - 0.56], to: [x - 0.17, y - 0.49] }, { cp1: [x + 0.2, y - 0.28], to: [x + 0.5, y - 0.09] }, { cp1: [x + 0.62, y], to: [x + 0.5, y + 0.09] }, { cp1: [x + 0.2, y + 0.28], to: [x - 0.17, y + 0.49] }, { cp1: [x - 0.3, y + 0.56], to: [x - 0.3, y + 0.42] }], closed: true, fill: '#ffffff', stroke: v.ink, width: 0.06 },
    { shape: 'ellipse', x: x - 0.4, y: y - 0.62, rx: 0.26, ry: 0.11, rotate: -32, fill: '#ffffffb0' },
  ]);
});

const FRAMES = 14;
const replays: Draw = (c, t) => {
  c.save();
  c.translate(0, 0.02);
  c.scale(1, 0.62);
  c.rotate(t * 0.35);
  c.drawImage(galaxy, -1.3, -1.3, 2.6, 2.6);
  c.restore();
  // a strip of film running backwards around it
  const at = (g: number, k: number): [number, number] => [Math.cos(g) * 0.98 - Math.sin(g) * 0.05, 0.02 + Math.sin(g) * 0.34 - Math.cos(g) * 0.2 + k * (0.15 + 0.045 * Math.sin(g))];
  const quad = (a: number, b: number, k0: number, k1: number): void => {
    c.beginPath();
    for (const [x, y] of [at(a, k0), at((a + b) / 2, k0), at(b, k0), at(b, k1), at((a + b) / 2, k1), at(a, k1)]) c.lineTo(x, y);
    c.closePath();
  };
  const strip = Array.from({ length: FRAMES }, (_, i) => ({ i, g: ((((i / FRAMES) * TAU - t * 0.3) % TAU) + TAU) % TAU }));
  const frame = ({ i, g }: (typeof strip)[number]): void => {
    const w = TAU / FRAMES;
    const near = g < Math.PI;
    quad(g - w / 2 - 0.01, g + w / 2 + 0.01, -1, 1);
    c.fillStyle = near ? '#1d1a33' : '#12102a';
    c.fill();
    quad(g - w * 0.42, g + w * 0.42, -0.62, 0.62);
    c.fillStyle = near ? ['#7fd0ff', '#ffb27a', '#a5e887', '#d6a8ff'][i % 4]! : '#39407a';
    c.fill();
    c.fillStyle = near ? '#e8ecff' : '#4d5590';
    for (const k of [-0.8, 0.8]) for (const h of [-0.33, 0, 0.33]) {
      quad(g + w * h - 0.028, g + w * h + 0.028, k - 0.07, k + 0.07);
      c.fill();
    }
    if (!near) return;
    const ids = baseRaceIds();
    const def = fighters(ids[i % ids.length]!)[i % 2]!;
    const [x, y] = at(g, 0);
    drawSprite(c, def.sprite!, { x, y: y + 0.01, radius: 0.062 + 0.02 * Math.sin(g), facing: i % 2 ? Math.PI * 0.75 : Math.PI / 4, team: i % 2 ? RED : BLUE, anim: 'attack', time: t + i });
  };
  for (const s of strip) if (s.g >= Math.PI) frame(s);
  const k = 0.3 * (1 + 0.025 * Math.sin(t * 2.4));
  put(c, button, t, 0, 0.0 - 0.4 * k, k);
  for (const s of strip.filter((x) => x.g < Math.PI).sort((a, b) => Math.sin(a.g) - Math.sin(b.g))) frame(s);
};

// --- Settings: a relay in orbit --------------------------------------------------------

const relay = layer((v) => {
  for (const k of [-1, 1]) {
    v.limb([0.2 * k, 0, 0.1], [0.42 * k, 0, 0.1], 0.025, STEEL, { near: 1 });
    const wing: V3[] = [[0.4 * k, 0.24, -0.06], [1 * k, 0.24, -0.06], [1 * k, -0.24, 0.26], [0.4 * k, -0.24, 0.26]];
    poly(v, wing, fade(v, wing[3]!, wing[1]!, ['#5fa8ff', '#1c2f86']), { near: 2 });
    for (const f of [0.25, 0.5, 0.75]) v.line([(0.4 + 0.6 * f) * k, 0.24, -0.06], [(0.4 + 0.6 * f) * k, -0.24, 0.26], '#bfe0ff', 0.012, { near: 2.1 });
    v.line([0.4 * k, 0, 0.1], [1 * k, 0, 0.1], '#bfe0ff', 0.012, { near: 2.1 });
  }
  v.cyl([0, -0.2, 0.1], [0, 0.26, 0.1], 0.24, ['#fff0cc', '#a0703c'], { near: 3, cap: '#e9c988' });
  v.disc([0, 0.27, 0.1], FRONT, 0.13, '#274a8c', { near: 4, stroke: v.ink, width: 0.02 });
  v.disc([-0.04, 0.28, 0.14], FRONT, 0.035, '#d8f4ff', { near: 4.1 });
  v.limb([0, 0, 0.32], [0, 0, 0.5], 0.03, STEEL, { near: 4 });
  v.lathe([0, 0, 0.48], [0.08, 0.06, 0.24], [[0, 0.05], [0.4, 0.22], [1, 0.34]], ['#ffffff', '#8a97b8'], { near: 5, part: 'dish' });
  v.limb([0.02, 0.02, 0.56], [0.1, 0.08, 0.84], 0.014, STEEL, { near: 5.1, part: 'dish' });
  v.mass([{ at: [0.1, 0.08, 0.86], r: 0.035 }], ['#ffffff', '#ff6a5a'], { near: 5.2, part: 'dish' });
  v.glow([0.1, 0.08, 0.86], 0.16, '#ff8a70', { near: 5.3, part: 'beacon' });
  return { idle: [sway('dish', 4, 4), pulse('beacon', 1.1, 0), bob('body', 3, 0.02)] };
});
const settings: Draw = (c, t) => {
  c.save();
  c.rotate(-0.24 + Math.sin(t * 0.6) * 0.05);
  put(c, relay, t, 0, 0.05);
  c.restore();
  for (let i = 0; i < 3; i++) {
    const f = (t * 0.45 + i / 3) % 1;
    c.strokeStyle = `rgba(255, 220, 160, ${(1 - f) * 0.5})`;
    c.lineWidth = 0.02;
    c.beginPath();
    c.arc(0.04, -0.27, 0.2 + f * 0.6, -Math.PI * 0.72, -Math.PI * 0.16);
    c.stroke();
  }
};

/** Each place, and half its height against half its width. */
export const PLACES: Record<PlaceId, { draw: Draw; tall: number }> = {
  skirmish: { draw: skirmish, tall: 1 },
  arena: { draw: arena, tall: 1.06 },
  editor: { draw: editor, tall: 0.86 },
  manual: { draw: manual, tall: 0.98 },
  replays: { draw: replays, tall: 0.68 },
  settings: { draw: settings, tall: 0.84 },
};

// --- what drifts between them ----------------------------------------------------------

export const SCENERY = {
  giant: layer((v) => {
    const ring = (from: number, near: number): void => {
      const edge = (r: number): V3[] => arc(r, 0.5, from, from + Math.PI, 24).map(([x, y, z]) => [x, y, z - x * 0.36]);
      for (const [a, b, fill] of [[1.34, 1.52, '#a8658c'], [1.52, 1.86, '#f0c493'], [1.9, 2.02, '#c98a92']] as const) poly(v, [...edge(b), ...edge(a).reverse()], fill, { near, stroke: false });
    };
    ring(Math.PI, 0);
    v.mass([{ at: [0, 0, 0.5], r: 1 }], ['#ffd9a0', '#a8486a'], { near: 1 });
    for (const [z, width, color] of [[0.5, 0.13, '#ffe9c470'], [0.16, 0.2, '#c25a7a70'], [-0.3, 0.12, '#ffd08a70'], [-0.6, 0.1, '#8a345c70']] as const) v.hoop([0, 0, 0.5 + z], UP, Math.sqrt(1 - z * z) * 0.93, color, width, { near: 2 });
    ring(0, 3);
  }),
  moon: layer((v) => {
    v.mass([{ at: [0, 0, 0.5], r: 1 }], ['#f2ecff', '#6d6496'], { near: 1 });
    for (const [x, z, r] of [[-0.3, 0.45, 0.26], [0.36, 0.1, 0.2], [-0.12, -0.3, 0.17], [0.3, 0.66, 0.11], [-0.62, -0.02, 0.12]] as const) v.disc([x, Math.sqrt(1 - x * x - z * z), 0.5 + z], [x, 1, z], r, '#9a90c4', { near: 2, stroke: '#5a5288', width: 0.05 });
  }),
  rock: layer((v) => {
    v.mass([{ at: [-0.24, 0, 0.5], r: [0.72, 0.6, 0.6] }, { at: [0.36, 0, 0.62], r: [0.6, 0.5, 0.52] }, { at: [0.12, 0, 0.2], r: [0.62, 0.5, 0.42] }], ROCK, { near: 1 });
    for (const [x, z, r] of [[-0.4, 0.6, 0.17], [0.4, 0.66, 0.13], [0.04, 0.2, 0.12]] as const) v.disc([x, 0.6, z], [x * 0.4, 1, 0.5], r, '#5b4c78', { near: 2, stroke: '#30264a', width: 0.05 });
  }),
};
