// Druid bodies and timber: leaves with ribs, bark with dashes, stones that glow where somebody carved them.
import { linearGradient, radialGradient, type Paint, type PaintColor, type Shape, type Track } from '@slopwar/api';
import { TAU, UP, add, along, mid, mul, pens, sub, unit, type Fill, type FolkFrame, type Tones, type V3, type View } from '@slopwar/api/kit';
import { C, T } from './art.ts';

export const { model, picture } = pens(C.ink);

interface Place { part?: string; near?: number }

/** Every tree here is somewhere between gold and wine. */
export const AUTUMN = [T.crimson, T.gold, T.rust, T.plum] as const;

/** One leaf from `root` to `tip`, lying in the plane that faces `n`; a big one shows its rib. */
export const leaf = (v: View, root: V3, tip: V3, w: number, n: V3, fill: Fill, o: Place = {}): number =>
  v.blade(root, tip, w, n, fill, { ...o, at: 0.42, width: 0.024, ...(w > 0.105 && typeof fill !== 'string' ? { vein: fill[1] } : {}) });

/** A ragged patch of leaves on screen: `n` tips round an oval that bulges `lobes` times, light from the top left. */
function ragged(x: number, y: number, rx: number, ry: number, n: number, [hi, lo]: Tones, o: { part?: string; stroke?: PaintColor; turn?: number; depth?: number; lobes?: number } = {}): Shape {
  const { turn = 0, depth = 0.13, lobes = 3 } = o;
  const q = (k: number): number => Math.round(k * 1e3) / 1e3;
  const points = Array.from({ length: n * 2 }, (_, i): [number, number] => {
    const g = (i / (n * 2)) * TAU + turn;
    const k = (i % 2 ? 1 - depth : 1) * (1 + (lobes ? 0.09 * Math.cos(lobes * g + turn * 5) : 0)) + 0.03 * Math.sin(i * 2.6);
    return [q(x + Math.cos(g) * rx * k), q(y + Math.sin(g) * ry * k)];
  });
  return { shape: 'poly', points, fill: linearGradient([q(x - rx * 0.6), q(y - ry * 0.9)], [q(x + rx * 0.5), q(y + ry)], [hi, lo]), ...(o.part === undefined ? {} : { part: o.part }), ...(o.stroke === undefined ? {} : { stroke: o.stroke, width: 0.036 }) };
}

/** A canopy of leaves about `at`, wider than it is tall: a dark mass, brighter clumps on it, and `leaves` about to let go. */
export function crown(v: View, at: V3, r: number, o: Place & { fills?: readonly [Tones, Tones, Tones]; leaves?: number } = {}): number {
  const { fills = [T.crimson, T.rust, T.gold], leaves = 2, part } = o;
  const near = o.near ?? v.near(at);
  const named = part === undefined ? {} : { part };
  const [x, y] = v.at(at);
  const big = r > 0.3;
  for (let i = 0; i < leaves; i++) {
    const [c, k] = i % 2 ? [-0.92, 0.3] : [0.8, 0.42];
    const from = add(at, [v.c * c * r, -v.s * c * r, -k * r * 0.9]);
    v.blade(from, add(from, [v.c * c * r * 0.3, -v.s * c * r * 0.3, -r * (big ? 0.42 : 0.5)]), r * (big ? 0.16 : 0.24), [v.s, v.c, 0.3], fills[2 - (i % 2)]!, { ...named, near: near - 1e-4, at: 0.42, width: 0.022 });
  }
  const clump = (dx: number, dy: number, rx: number, ry: number, fill: Tones, turn: number): Shape => ragged(x + dx * r, y + dy * r, rx * r, ry * r, big ? 10 : 7, fill, { ...named, turn, lobes: 0, depth: 0.16 });
  return v.paint(near, [
    ragged(x, y, r * 1.2, r * 0.86, big ? 12 : 10, fills[0], { ...named, stroke: v.ink, turn: 0.35 }),
    clump(0.46, -0.06, 0.58, 0.46, fills[1], 0.3),
    ...(big ? [clump(-0.5, 0.06, 0.54, 0.42, fills[1], 0.8)] : []),
    clump(-0.1, -0.32, 0.66, 0.42, fills[2], 0.1),
  ]);
}

const ring = (n: number, petal: readonly (readonly [number, number])[]): [number, number][] =>
  Array.from({ length: n }, (_, i) => petal.map(([g, k]): [number, number] => [Math.cos(((i + g) / n) * TAU) * k, Math.sin(((i + g) / n) * TAU) * k])).flat();
const mirror = (half: readonly (readonly [number, number])[]): [number, number][] => [...half.map(([x, y]): [number, number] => [x, y]), ...half.filter(([x]) => x).reverse().map(([x, y]): [number, number] => [-x, y])];
const round = (n: number) => ring(n, [[0, 0.44], [0.22, 0.94], [0.5, 1.02], [0.78, 0.94]]);
const star = (n: number) => ring(n, [[0, 0.6], [0.3, 0.84], [0.5, 1.14], [0.7, 0.84]]);
const rays = (n: number) => ring(n, [[0, 0.52], [0.3, 1.04], [0.7, 1.04]]);
const BELL = mirror([[0, -1.05], [0.3, -0.95], [0.54, -0.45], [0.6, 0.2], [0.98, 0.74], [0.52, 0.62], [0.3, 0.98], [0, 0.7]]);
const CUP = mirror([[0, -1.1], [0.32, -0.34], [0.76, -0.9], [0.84, 0.1], [0.56, 0.74], [0, 0.98]]);
const PLUME = mirror([[0, -1.7], [0.3, -1.25], [0.2, -1.05], [0.46, -0.66], [0.32, -0.46], [0.56, -0.02], [0.4, 0.16], [0.5, 0.56], [0, 0.8]]);
const TUFT = mirror([[0, -1.15], [0.26, -0.5], [0.64, -0.96], [0.6, -0.28], [1.04, -0.3], [0.56, 0.4], [0, 0.6]]);

/** Outline, colours from the middle out, and what sits at the heart: colour, how far down, how large. */
const BLOOMS = {
  rose: [round(5), ['#ffe3ec', '#f2719f'], '#ffd54a', 0, 0.3],
  foxglove: [BELL, ['#ffd0f4', '#b84db0'], '#6b2468', 0.72, 0.24],
  daisy: [rays(8), ['#ffffff', '#e3e8f6'], '#ffc42e', 0, 0.36],
  lotus: [star(6), ['#ffffff', '#ffb3d6'], '#ffd54a', 0, 0.3],
  crocus: [CUP, ['#d9bcff', '#6d40c9'], '#ffb52e', -0.72, 0.2],
  columbine: [star(5), ['#dbe7ff', '#4a66e6'], '#ffe680', 0, 0.3],
  snowdrop: [BELL, ['#ffffff', '#d5e6ea'], '#86bd5c', -1, 0.34],
  moonflower: [round(5), ['#ffffff', '#b3c4ff'], '#fff0a0', 0, 0.26],
  lavender: [PLUME, ['#dcc9ff', '#7350c8'], '#6f8a45', 0.9, 0.26],
  speedwell: [round(5), ['#dff3ff', '#3c8ee2'], '#ffe14d', 0, 0.32],
  clover: [TUFT, ['#ffd3ea', '#d9509a'], '#7ea24a', 0.46, 0.44],
  bluebell: [BELL, ['#c5d0ff', '#4a55d2'], '#fff2b0', 0.72, 0.2],
  cosmos: [round(6), ['#ffc0e2', '#cb2b84'], '#ffd54a', 0, 0.32],
  gentian: [star(5), ['#b3c4ff', '#3347d0'], '#ffffff', 0, 0.28],
  marigold: [rays(8), ['#ffd86a', '#f07a1c'], '#8f3a12', 0, 0.36],
  thistle: [TUFT, ['#ebc4ff', '#7f42b8'], '#7d8f3f', 0.46, 0.46],
  dogwood: [round(4), ['#fffef4', '#f6d5b0'], '#9dbb45', 0, 0.28],
  heather: [PLUME, ['#ffc6ea', '#b0458f'], '#6f8a45', 0.9, 0.26],
  poppy: [round(4), ['#ff9a6e', '#de2b2b'], '#2b1512', 0, 0.34],
  magnolia: [CUP, ['#ffffff', '#f08db4'], '#7ea24a', 0.94, 0.3],
  edelweiss: [star(6), ['#ffffff', '#cdd9ff'], '#ffe08a', 0, 0.36],
  cherry: [round(5), ['#fff6fa', '#ff97c0'], '#e0457b', 0, 0.28],
} as const satisfies Record<string, readonly [outline: readonly [number, number][], fill: Tones, heart: PaintColor, drop: number, size: number]>;

/** Blossoms of one kind about `at`, each [across the screen, up, size] so that every side shows them. */
export function bloom(v: View, kind: keyof typeof BLOOMS, at: V3, r: number, spots: readonly (readonly [across: number, up: number, size?: number])[] = [[0, 0]], o: Place = {}): void {
  const [outline, fill, heart, drop, size] = BLOOMS[kind];
  const q = (k: number): number => Math.round(k * 1e3) / 1e3;
  const named = o.part === undefined ? {} : { part: o.part };
  v.paint(o.near ?? v.near(at) + 0.02, spots.flatMap(([dx, dz, k = 1]): Shape[] => {
    const [x, y] = v.at(add(at, [v.c * dx, -v.s * dx, dz]));
    const s = r * k;
    return [
      { ...named, shape: 'poly', points: outline.map(([a, b]): [number, number] => [q(x + a * s), q(y + b * s)]), fill: radialGradient(q(x), q(y), q(s), [...fill]), stroke: v.ink, width: q(Math.min(0.022, s * 0.15)) },
      { ...named, shape: 'circle', x: q(x), y: q(y + drop * s), r: q(size * s), fill: heart },
    ];
  }));
}

/** A birch stem through `pts` with its dark dashes. */
export function birch(v: View, pts: readonly V3[], radii: readonly number[], o: Place & { dashes?: number; fill?: Fill } = {}): number {
  const { dashes = 4, fill = T.birch, ...place } = o;
  const near = v.tube(pts, radii, fill, place);
  const named = o.part === undefined ? {} : { part: o.part };
  const r = radii.reduce((a, x) => a + x, 0) / radii.length;
  for (let i = 0; i < dashes; i++) {
    const p = along(pts, (i + 0.7) / (dashes + 0.4));
    const side: V3 = [v.s * r * 0.55, v.c * r * 0.55, 0];
    const lean: V3 = mul([v.c, -v.s, 0], r * (i % 2 ? 0.5 : -0.3));
    v.line(add(add(p, side), add(lean, mul([v.c, -v.s, 0], -r * 0.34))), add(add(p, side), add(lean, mul([v.c, -v.s, 0], r * 0.34))), C.bark, r * 0.2, { ...named, near: near + 1e-4 });
  }
  return near;
}

/** A carved sign on a face that looks along `n`, `r` tall each way (part `rune` unless told). */
export function rune(v: View, at: V3, n: V3, r: number, kind: 0 | 1 | 2, near: number, part = 'rune', color: `#${string}` = C.rune): void {
  if (v.sees(n) < 0.06) return;
  const side = unit([-n[1], n[0], 0]);
  const up = unit(sub(UP, mul(n, n[2])));
  const P = (x: number, z: number): V3 => add(at, add(mul(side, x * r), mul(up, z * r)));
  v.glow(at, r * 2, color, { part, near });
  const strokes: [V3, V3][] = kind === 0 ? [[P(0, -1), P(0, 1)], [P(0, 0.9), P(0.7, 0.3)], [P(0, 0.2), P(-0.7, -0.4)]]
    : kind === 1 ? [[P(-0.6, -0.9), P(0, 0.9)], [P(0, 0.9), P(0.6, -0.9)], [P(-0.34, -0.1), P(0.34, -0.1)]]
    : [[P(-0.6, 0), P(0, 0.9)], [P(0, 0.9), P(0.6, 0)], [P(0.6, 0), P(0, -0.9)], [P(0, -0.9), P(-0.6, 0)]];
  for (const [a, z] of strokes) v.line(a, z, color, r * 0.26, { part, near: near + 1e-4 });
}

/** A standing stone, `w` wide, leaning along `axis`, with a cap of moss. */
export function standing(v: View, at: V3, axis: V3, w: number, o: Place & { fill?: Fill; moss?: boolean; flat?: number } = {}): number {
  const named = o.part === undefined ? {} : { part: o.part };
  const near = v.lathe(at, axis, [[0, w * 0.9], [0.12, w], [0.6, w * 0.92], [0.88, w * 0.72], [1, w * 0.3]], o.fill ?? T.stone, { ...named, sharp: true, ...(o.near === undefined ? {} : { near: o.near }), ...(o.flat === undefined ? {} : { flat: o.flat }) });
  if (o.moss !== false) v.mass([{ at: add(at, mul(axis, 0.95)), r: [w * 0.62, w * 0.62, w * 0.26] }, { at: add(at, add(mul(axis, 0.84), [w * 0.3, w * 0.3, 0])), r: [w * 0.36, w * 0.36, w * 0.24] }], T.moss, { ...named, near: near + 1e-3 });
  return near;
}

/** A cloak of leaves off the shoulders (part `cloak`): `rows` of them, the hem in the team's colour. */
export function leafCloak(v: View, f: FolkFrame, o: { len?: number; w?: number; rows?: readonly Fill[]; hem?: Fill } = {}): void {
  const { len = 0.85, w = 0.46, rows = [T.crimson, T.rust], hem = T.team } = o;
  const s = f.s;
  const back = v.sees([-1, 0, 0.15]) > 0;
  const [r, l] = f.shoulders;
  const base = v.near(add(f.chest, [-0.34 * s, 0, -0.3 * s])) + (back ? 0.12 : -0.12);
  const fills = [hem, ...rows];
  for (const [i, fill] of fills.entries()) {
    const k = 1 - i / fills.length;
    const n = 5 - (i % 2);
    for (let j = 0; j < n; j++) {
      const y = n === 1 ? 0 : (j / (n - 1)) * 2 - 1;
      const from = add(add(mid(r, l), [-0.16 * s, y * w * (0.5 + 0.34 * k) * s, 0.08 * s]), [-0.2 * k * s, 0, -len * (k - 0.34) * 0.74 * s]);
      const to = add(from, [-0.12 * s, y * 0.1 * s, -len * 0.5 * s]);
      v.blade(from, to, 0.17 * s, [-1, y * 0.4, 0.3], fill, { part: 'cloak', at: 0.42, width: 0.024, near: base + (back ? 1 : -1) * i * 2e-3 + j * 1e-4 });
    }
  }
}

/** A woven sash across the chest, in the team's colour, with a leaf for a pin. */
export function sash(v: View, f: FolkFrame, r = 0.36, o: { lean?: number } = {}): void {
  const s = f.s;
  const at = add(f.chest, [0, 0, -0.04 * s]);
  const n: V3 = [0.15, o.lean ?? 0.7, 1];
  v.hoop(at, n, r * s, v.ink, 0.19 * s, { part: 'body', near: f.body + 1e-3 });
  v.hoop(at, n, r * s, 'team', 0.14 * s, { part: 'body', near: f.body + 1.1e-3 });
  if (v.sees([1, 0, 0.2]) > 0) leaf(v, add(f.chest, [0.3 * s, 0.1 * s, 0.04 * s]), add(f.chest, [0.34 * s, 0.2 * s, -0.14 * s]), 0.07 * s, [1, 0, 0.2], T.gold, { part: 'body', near: f.body + 1.3e-3 });
}

/** A staff from `foot` to `top`, all in part `part`. */
export const staff = (v: View, foot: V3, top: V3, r: number, part: string, near: number): number => birch(v, [foot, add(mid(foot, top), [0.03, 0.02, 0]), top], [r * 0.8, r, r * 0.9], { part, near, dashes: 3 });

/** Leaves let go one after another (parts `fall-0`...): draw them, and get their tracks. */
export function shed(v: View, at: readonly V3[], near: number, drop = 0.5): Track[] {
  return at.map((p, i): Track => {
    const part = `fall-${i}`;
    leaf(v, add(p, [-0.05, 0, 0.03]), add(p, [0.09, 0.02, -0.05]), 0.055, [0.3, 0.5, 1], AUTUMN[i % 3]!, { part, near: near + i * 1e-3 });
    const d = Math.min(0.48, drop);
    return { part, period: 3.4 + i * 1.1, keys: [{ t: 0, dx: 0, dy: -0.04, rotate: 0, alpha: 0 }, { t: 0.12, dx: 0, dy: 0, rotate: 10, alpha: 1 }, { t: 0.36, dx: 0.12, dy: d * 0.36, rotate: -50, alpha: 1 }, { t: 0.6, dx: -0.04, dy: d * 0.68, rotate: 30, alpha: 1 }, { t: 0.8, dx: 0.1, dy: d, rotate: -20, alpha: 0 }, { t: 1, dx: 0.1, dy: d, rotate: 0, alpha: 0 }] };
  });
}

/** Six stout roots that have learned to walk (parts `legs-a`, `legs-b`), for a trunk about 0.4 `s` wide. */
export function rootLegs(v: View, s: number, z = 0.42): void {
  for (let i = 0; i < 6; i++) {
    const g = (i / 6) * TAU + 0.52;
    const d: V3 = [Math.cos(g), Math.sin(g), 0];
    const P = (k: number, h: number, turn = 0): V3 => [(d[0] - d[1] * turn) * k * s, (d[1] + d[0] * turn) * k * s, h];
    v.tube([P(0.16, z), P(0.42, z * 0.82), P(0.62, z * 0.36, 0.1), P(0.92, 0.04, 0.24)], [0.2 * s, 0.17 * s, 0.12 * s, 0.035 * s], T.root, { part: i % 2 ? 'legs-a' : 'legs-b' });
  }
}

// --- trees that stand and trees that walk ----------------------------------------------

/** Turns (forward, side, up) into model space, so one tree serves as a building and as the unit it walks as. */
export type Stance = (fwd: number, side: number, up: number) => V3;
export const strides: Stance = (f, y, z) => [f, y, z];
export const stands: Stance = (f, y, z) => [y, f, z];

/** A crescent moon that faces forward (part `moon`). */
export function crescent(v: View, P: Stance, at: V3, r: number, near: number): void {
  const n = P(1, 0, 0.1);
  if (v.sees(n) < 0.04 && v.sees(mul(n, -1)) < 0.04) return;
  const arc = (k: number, rr: number, off: number, m: number): V3[] => Array.from({ length: m }, (_, i) => { const g = (0.16 + (0.68 * (k > 0 ? i : m - 1 - i)) / (m - 1)) * TAU; return add(at, P(0, Math.cos(g) * rr + off, Math.sin(g) * rr)); });
  v.glow(at, r * 1.7, '#9fdcff', { part: 'moon', near: near - 1e-3 });
  v.face([...arc(1, r, 0, 12), ...arc(-1, r * 0.8, r * 0.34, 10)], '#effbff', { part: 'moon', near, both: true, width: 0.026 });
}

/** The old hollow oak: a door for a mouth, knots for eyes, two boughs and a roof of leaves (parts `body`, `crown`, `arm-r`, `arm-l`, `glow`). */
export function hollowOak(v: View, P: Stance, z = 0.2): void {
  const body = v.lathe([0, 0, z], [0, 0, 1.06], [[0, 0.56], [0.12, 0.47], [0.45, 0.4], [0.8, 0.44], [1, 0.52]], T.oak, { part: 'body', near: v.near([0, 0, z + 0.5]) });
  const front = P(1, 0, 0.06);
  for (const [y, h] of [[0.3, 0.3], [-0.32, 0.36], [0.22, 0.86], [-0.24, 0.9]] as const) { const d = P(0.9, y, 0); if (v.sees(d) > 0.05) v.line(add(mul(d, 0.44), [0, 0, z + h - 0.1]), add(mul(d, 0.44), [0, 0, z + h + 0.12]), T.oak[1], 0.035, { part: 'body', near: body + 1e-3 }); }
  if (v.sees(front) > 0.05) {
    v.disc(P(0.42, 0, z + 0.3), front, 0.22, T.oak[1], { part: 'body', near: body + 2e-3, stroke: v.ink, width: 0.035 });
    v.disc(P(0.43, 0, z + 0.29), front, 0.17, '#2b1712', { part: 'body', near: body + 3e-3 });
    v.glow(P(0.44, 0, z + 0.24), 0.24, C.amber, { part: 'glow', near: body + 4e-3 });
    for (const y of [1, -1]) {
      v.disc(P(0.4, 0.17 * y, z + 0.68), front, 0.085, C.eye, { part: 'body', near: body + 5e-3, stroke: v.ink, width: 0.05 });
      v.tube([P(0.43, 0.04 * y, z + 0.76), P(0.44, 0.17 * y, z + 0.81), P(0.38, 0.31 * y, z + 0.78)], [0.04, 0.05, 0.03], T.moss, { part: 'body', near: body + 6e-3 });
    }
  }
  v.hoop([0, 0, z + 0.5], UP, 0.42, v.ink, 0.12, { part: 'body', near: body + 1.4e-3 });
  v.hoop([0, 0, z + 0.5], UP, 0.42, 'team', 0.08, { part: 'body', near: body + 1.5e-3 });
  for (const y of [1, -1]) {
    const part = y > 0 ? 'arm-r' : 'arm-l';
    const [a, e, h]: [V3, V3, V3] = [P(0.02, 0.34 * y, z + 0.8), P(0.1, 0.78 * y, z + 0.86), P(0.3, 0.94 * y, z + 0.5)];
    const near = v.near(mid(e, h));
    v.tube([a, e, h], [0.17, 0.12, 0.08], T.oak, { part, near });
    for (const k of [-0.1, 0.1]) v.tube([h, add(h, P(0.08, k, -0.12)), add(h, P(0.12, k * 1.5, -0.24))], [0.055, 0.045, 0.02], T.oak, { part, near: near + 1e-3 });
    v.face([add(e, P(0.1, -0.13, -0.04)), add(e, P(0.1, 0.13, -0.04)), add(e, P(0.12, 0.12, -0.44)), add(e, P(0.12, 0, -0.34)), add(e, P(0.12, -0.12, -0.44))], T.team, { part, near: near + 2e-3, both: true });
    crown(v, add(e, [0, 0, 0.14]), 0.24, { part, near: near + 3e-3, leaves: 2, fills: y > 0 ? [T.rust, T.gold, T.linen] : [T.plum, T.crimson, T.rust] });
  }
  const roof = crown(v, [0, 0, z + 1.26], 0.62, { part: 'crown', leaves: 2, near: v.near([0, 0, z + 1.2]) + 0.1 });
  bloom(v, 'rose', [0, 0, z + 1.26], 0.12, [[-0.5, -0.1], [-0.2, 0.24, 1.15], [0.2, 0.02], [0.5, 0.16, 0.9]], { part: 'crown', near: roof + 1e-3 });
}

/** Two birches grown into one bow, with arrows ready (parts `body`, `crown`, `arm-r`, `arm-l`). */
export function bowBirch(v: View, P: Stance, z = 0.2): void {
  const mids = v.near([0, 0, z + 0.5]);
  for (const y of [1, -1]) {
    birch(v, [P(0, 0.12 * y, z), P(0.06, 0.34 * y, z + 0.34), P(0, 0.3 * y, z + 0.7), P(-0.06, 0.04 * y, z + 1.04)], [0.19, 0.15, 0.13, 0.11], { part: 'body', near: mids + y * v.c * 1e-2, dashes: 5 });
    const part = y > 0 ? 'arm-r' : 'arm-l';
    const [a, e, h]: [V3, V3, V3] = [P(0.02, 0.28 * y, z + 0.62), P(0.14, 0.72 * y, z + 0.74), P(0.34, 0.8 * y, z + 0.42)];
    birch(v, [a, e, h], [0.09, 0.07, 0.045], { part, dashes: 2 });
    const tuft = crown(v, add(e, [0, 0, 0.1]), 0.2, { part, near: v.near(e) + 0.05, leaves: 0, fills: [T.rust, T.gold, T.linen] });
    bloom(v, 'foxglove', add(e, [0, 0, -0.08]), 0.1, [[0, 0]], { part, near: tuft + 1e-3 });
  }
  // the string they share, and three arrows on it
  v.line(P(0.1, 0, z + 0.06), P(0.02, 0, z + 0.98), C.moon, 0.025, { part: 'body', near: mids + 0.05 });
  for (const [i, h] of [0.36, 0.5, 0.64].entries()) {
    v.line(P(-0.24, 0, z + h), P(0.5, 0, z + h + 0.02), T.bone[0], 0.04, { part: 'body', near: mids + 0.06 + i * 1e-3 });
    leaf(v, P(0.44, 0, z + h + 0.02), P(0.64, 0, z + h + 0.02), 0.06, [0, 0, 1], C.rune, { part: 'body', near: mids + 0.07 + i * 1e-3 });
  }
  for (const y of [1, -1]) v.disc(P(0.16, 0.3 * y, z + 0.52), P(1, 0.2 * y, 0.05), 0.055, C.eye, { part: 'body', near: mids + 0.03, stroke: v.ink, width: 0.04 });
  v.hoop([0, 0, z + 0.2], UP, 0.3, v.ink, 0.15, { part: 'body', near: mids + 0.02 });
  v.hoop([0, 0, z + 0.2], UP, 0.3, 'team', 0.105, { part: 'body', near: mids + 0.021 });
  const top = crown(v, [0, 0, z + 1.26], 0.42, { part: 'crown', leaves: 0, fills: [T.rust, T.gold, T.linen], near: v.near([0, 0, z + 1.12]) });
  bloom(v, 'foxglove', [0, 0, z + 1.02], 0.12, [[-0.32, 0.02], [0, 0.1, 1.1], [0.32, 0.04]], { part: 'crown', near: top + 1e-3 });
}

/** One tall birch with one large eye (parts `body`, `crown`, `eye`). */
export function eyeBirch(v: View, P: Stance, z = 0.2): void {
  const body = birch(v, [[0, 0, z], P(0.05, 0.02, z + 0.5), P(0.02, -0.03, z + 1.12)], [0.3, 0.24, 0.17], { part: 'body', dashes: 6, near: v.near([0, 0, z + 0.5]) });
  const front = P(1, 0, 0.1);
  const at = P(0.24, 0, z + 0.7);
  if (v.sees(front) > 0.05) {
    v.disc(at, front, 0.2, T.oak[1], { part: 'body', near: body + 2e-3, stroke: v.ink, width: 0.035 });
    v.disc(at, front, 0.155, '#fff6d8', { part: 'body', near: body + 3e-3 });
    v.glow(at, 0.3, C.rune, { part: 'eye', near: body + 4e-3 });
    v.disc(at, front, 0.095, '#1c8f86', { part: 'eye', near: body + 5e-3, stroke: v.ink, width: 0.025 });
    v.disc(add(at, [0, 0, 0.03]), front, 0.03, '#ffffff', { part: 'eye', near: body + 6e-3 });
  }
  v.hoop([0.01, 0, z + 0.26], UP, 0.275, v.ink, 0.15, { part: 'body', near: body + 1e-3 });
  v.hoop([0.01, 0, z + 0.26], UP, 0.275, 'team', 0.105, { part: 'body', near: body + 1.1e-3 });
  for (const y of [1, -1]) {
    const e = P(0.06, 0.5 * y, z + 0.98);
    birch(v, [P(0.02, 0.12 * y, z + 0.78), P(0.05, 0.36 * y, z + 0.82), e], [0.08, 0.06, 0.04], { part: 'body', dashes: 2 });
    crown(v, add(e, [0, 0, 0.06]), 0.2, { part: 'crown', near: v.near(e) + 0.04, leaves: 2, ...(y > 0 ? { fills: [T.rust, T.gold, T.linen] as const } : {}) });
  }
  const top = crown(v, P(0, -0.03, z + 1.3), 0.4, { part: 'crown', leaves: 2, near: v.near([0, 0, z + 1.2]) });
  bloom(v, 'daisy', [0, 0, z + 1.3], 0.11, [[-0.28, -0.04], [0.02, 0.2, 1.1], [0.3, 0.02]], { part: 'crown', near: top + 1e-3 });
}

// --- buildings ------------------------------------------------------------------------

/** Where a building stands: a carpet of fallen leaves, and `roots` holding on to it, with the front left open. */
export function clearing(v: View, r: number, o: { roots?: number; litter?: number } = {}): void {
  const { roots = 5, litter = 7 } = o;
  const [x, y] = v.at([0, 0, 0.02]);
  v.paint(-6, [
    ragged(x, y, r * 0.98, r * 0.58, 12, ['#a3552c', '#6b3020'], { depth: 0.07 }),
    ragged(x - 0.02, y - 0.01, r * 0.86, r * 0.5, 12, ['#c97136', '#994626'], { turn: 0.13, depth: 0.08 }),
    ragged(x + 0.02, y, r * 0.62, r * 0.36, 11, ['#8a5238', '#623626'], { turn: 0.3, depth: 0.08 }),
  ]);
  for (let i = 0; i < litter; i++) {
    const g = i * 2.4 + 0.5;
    const q = r * (0.62 + 0.3 * ((i * 0.37) % 1));
    const p: V3 = [Math.cos(g) * q, Math.sin(g) * q, 0.03];
    leaf(v, p, add(p, [Math.cos(g * 3) * 0.17, Math.sin(g * 3) * 0.17, 0]), 0.065, UP, AUTUMN[i % 4]!, { near: -5.8 + i * 1e-3 });
  }
  for (let i = 0; i < roots; i++) {
    const g = 2.3 + (i / Math.max(1, roots - 1)) * (TAU - 1.46);
    const d: V3 = [Math.cos(g), Math.sin(g), 0];
    v.tube([add(mul(d, r * 0.3), [0, 0, 0.26]), add(mul(d, r * 0.56), [0, 0, 0.14]), add(mul(d, r * 0.84), [d[1] * 0.12, -d[0] * 0.12, 0.04])], [0.13, 0.09, 0.03], T.root, { near: d[1] > 0 ? 0.2 + d[1] * 0.1 : -3 + d[1] });
  }
}

/** A paper lantern on a string (part `lamp`). */
export function lantern(v: View, from: V3, drop: number, r: number, near: number, fill: Paint = '#ffe7a8'): void {
  const at = add(from, [0, 0, -drop]);
  v.line(from, at, C.ink, 0.02, { near, part: 'lamp' });
  v.glow(at, r * 2.6, C.amber, { near: near + 1e-3, part: 'lamp' });
  v.lathe(add(at, [0, 0, -r * 1.2]), [0, 0, r * 2.3], [[0, r * 0.45], [0.4, r], [0.7, r * 0.95], [1, r * 0.4]], typeof fill === 'string' ? fill : C.amber, { near: near + 2e-3, part: 'lamp', width: 0.024 });
}
