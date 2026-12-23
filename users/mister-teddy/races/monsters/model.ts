// Monster bodies and their loot: blunt jaws lit from inside, coral growing out of old scars, and bits of harbour worn as armour.
import type { PaintColor } from '@slopwar/api';
import { FRONT, TAU, add, fade, mid, mul, pens, poly, sub, type Fill, type V3, type View } from '@slopwar/api/kit';
import { C, T } from './art.ts';

export const { model, picture } = pens(C.ink);
const lo = (f: Fill): PaintColor => (typeof f === 'string' ? f : f[1]);
const hi = (f: Fill): PaintColor => (typeof f === 'string' ? f : f[0]);

export interface Jaws {
  hide: Fill;
  belly?: Fill;
  s?: number;
  part?: string;
  /** Length, width and height of the muzzle. */
  len?: number;
  w?: number;
  h?: number;
  /** How far the mouth hangs open. */
  gape?: number;
  teeth?: number;
  /** Eye size, and how angry (negative: worried). */
  eye?: number;
  brow?: number;
  iris?: PaintColor;
}
export interface JawsFrame { near: number; s: number; at: (x: number, y: number, z: number) => V3; on: (n: V3, k: number) => number }

/** A heavy skull looking along +x, its mouth lit from inside. */
export function jaws(v: View, H: V3, o: Jaws): JawsFrame {
  const { s = 1, part = 'head', len = 0.24, w = 0.19, h = 0.13, gape = 0.05, teeth = 3, eye = 0.062, brow = 0.05, belly = T.belly, iris = C.ink } = o;
  const at = (x: number, y: number, z: number): V3 => add(H, [x * s, y * s, z * s]);
  const base = v.near(H);
  const front = 0.14 + len;
  v.mass([{ at: at(0.0, 0, -0.13 - gape * 0.4), r: [0.18 * s, 0.19 * s, 0.11 * s] }, { at: at(0.12 + len * 0.5, 0, -0.15 - gape), r: [len * 0.98 * s, w * 0.92 * s, 0.075 * s] }], belly, { part, near: base - 2e-3 });
  if (v.sees([1, 0, 0]) > -0.5) v.mass([{ at: at(0.13 + len * 0.5, 0, -0.1 - gape * 0.5), r: [len * 0.86 * s, w * 0.8 * s, (0.05 + gape * 0.4) * s] }], C.glow, { part, near: base - 1e-3, outline: false });
  const near = v.mass([
    { at: at(0, 0, 0.03), r: [0.24 * s, 0.23 * s, 0.2 * s] },
    { at: at(0.12 + len * 0.5, 0, 0), r: [len * 1.02 * s, w * s, h * s] },
  ], o.hide, { part, near: base });
  const on = (n: V3, k: number): number => v.onto(near, n, k);
  for (const y of [1, -1]) {
    const side: V3 = [0.25, y, 0];
    if (v.sees(side) > 0.05) for (let i = 0; i < teeth; i++) {
      const x = 0.14 + len * (0.25 + (0.95 * i) / Math.max(1, teeth - 1));
      const wide = w * (i === teeth - 1 ? 0.7 : 0.93) * y;
      v.blade(at(x, wide, -0.055), at(x + 0.01, wide * 1.02, -0.15 - gape * 0.4), 0.032 * s, side, T.bone, { part, near: on(side, 2 + i), at: 0.2, width: 0.016 });
    }
    const n: V3 = [0.7, 0.62 * y, 0.35];
    if (v.sees(n) > 0.03) {
      v.disc(at(0.165, 0.145 * y, 0.105), n, eye * s, C.lamp, { part, near: on(n, 6), stroke: v.ink, width: 0.024 * s });
      v.disc(at(0.2, 0.15 * y, 0.105), n, eye * 0.42 * s, iris, { part, near: on(n, 7) });
    }
    if (v.sees([0.5, 0.5 * y, 0.6]) > 0) v.limb(at(0.24, 0.075 * y, 0.15 - brow * 0.4), at(0.08, 0.2 * y, 0.17 + brow), 0.042 * s, o.hide, { part, near: on([0.7, 0.5 * y, 0.5], 9) });
    if (v.sees([1, 0, 0.4]) > 0.1) v.disc(at(front + len * 0.42, 0.055 * y, 0.055), [0.8, 0.3 * y, 0.6], 0.022 * s, v.ink, { part, near: on([1, 0, 0.4], 5) });
  }
  return { near, s, at, on };
}

/** A branch of living coral from `a` towards `b` with two forks, lit at the tips (part `coral` unless given). */
export function coral(v: View, a: V3, b: V3, r: number, o: { part?: string; near?: number; fill?: Fill } = {}): number {
  const { part = 'body', fill = T.coral } = o;
  const d = sub(b, a);
  const m = add(a, mul(d, 0.45));
  const h = Math.hypot(...d);
  const near = o.near ?? v.near(m);
  const off: V3 = Math.abs(d[1]) > Math.abs(d[0]) ? [h * 0.3, 0, h * 0.2] : [0, h * 0.3, h * 0.2];
  v.tube([m, add(add(m, off), mul(d, 0.2)), add(add(m, mul(off, 1.1)), mul(d, 0.45))], [r * 0.7, r * 0.62, r * 0.3], fill, { part, near: near - 1e-4, width: 0.022 });
  v.tube([a, m, b], [r, r * 0.8, r * 0.34], fill, { part, near, width: 0.022 });
  return near;
}

/** Barnacles stuck on a surface facing `n`. */
export function barnacles(v: View, host: number, n: V3, spots: readonly (readonly [V3, number])[], part = 'body'): void {
  if (v.sees(n) < 0.05) return;
  for (const [i, [at, r]] of spots.entries()) v.disc(at, n, r, T.bone[0], { part, near: v.onto(host, n, 3 + i), stroke: T.bone[1], width: r * 0.55 });
}

/** A scar with the light coming through. */
export const seam = (v: View, pts: V3[], w: number, near: number, part = 'body'): void => { v.curve(pts, C.glow, w, { part, near }); v.curve(pts, C.hot, w * 0.4, { part, near: near + 1e-5 }); };

/** A shipping container, ribbed, `half` its size each way. */
export function container(v: View, at: V3, half: V3, fill: Fill, o: { part?: string; near?: number; ribs?: number } = {}): number {
  const { part = 'body', ribs = 4 } = o;
  const near = v.box(at, half, fill, { part, near: o.near ?? v.near(at) });
  for (const y of [1, -1]) {
    if (v.sees([0, y, 0]) < 0.1) continue;
    for (let i = 0; i < ribs; i++) {
      const x = ((i + 0.5) / ribs) * 2 - 1;
      v.line(add(at, [x * half[0], half[1] * y, half[2] * 0.72]), add(at, [x * half[0], half[1] * y, -half[2] * 0.72]), lo(fill), 0.034, { part, near: near + 1e-3 });
    }
  }
  for (const x of [1, -1]) if (v.sees([x, 0, 0]) > 0.1) for (const y of [-0.34, 0.34]) v.line(add(at, [half[0] * x, half[1] * y, half[2] * 0.7]), add(at, [half[0] * x, half[1] * y, -half[2] * 0.7]), lo(fill), 0.034, { part, near: near + 1e-3 });
  return near;
}

/** A block of flats with the lights still on (part `lights`). */
export function flats(v: View, at: V3, half: V3, o: { part?: string; near?: number; fill?: Fill; rows?: number; cols?: number; roof?: Fill } = {}): number {
  const { part = 'body', fill = T.concrete, rows = 3, cols = 2 } = o;
  const near = v.box(at, half, fill, { part, near: o.near ?? v.near(at) });
  for (const [n, a] of [[[1, 0, 0], 0], [[-1, 0, 0], 0], [[0, 1, 0], 1], [[0, -1, 0], 1]] as const) {
    if (v.sees(n) < 0.12) continue;
    const across = half[1 - a]!;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if ((r * 5 + c * 3 + a) % 7 === 3) continue;
      const u = (((c + 0.5) / cols) * 2 - 1) * across * 0.94;
      const z = (1 - ((r + 0.6) / rows) * 2) * half[2] * 0.92;
      const [du, dz] = [(across / cols) * 0.5, (half[2] / rows) * 0.5];
      const P = (x: number, y: number): V3 => add(at, a ? [u + x * du, n[1] * half[1], z + y * dz] : [n[0] * half[0], u + x * du, z + y * dz]);
      poly(v, [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], (r + c + a) % 3 ? C.lamp : '#7fb4c9', { part: 'lights', near: near + 1e-3, stroke: false });
    }
  }
  if (o.roof) v.box(add(at, [0, 0, half[2] + 0.03]), [half[0] * 1.08, half[1] * 1.08, 0.03], o.roof, { part, near: near + 2e-3 });
  return near;
}

/** A lighthouse from its foot `a` to its lamp `b` (parts: `part`, and `lamp` for the light). */
export function lighthouse(v: View, a: V3, b: V3, r: number, part: string, near: number): void {
  const d = sub(b, a);
  const p = (k: number): V3 => add(a, mul(d, k));
  v.tube([a, p(0.4), p(0.8)], [r, r * 0.82, r * 0.68], T.silver, { part, near });
  for (const [k, w] of [[0.2, 0.92], [0.55, 0.78]] as const) v.tube([p(k - 0.07), p(k), p(k + 0.07)], [r * w * 1.02, r * w, r * w * 0.97], T.team, { part, near: near + 1e-3 });
  v.tube([p(0.79), p(0.81), p(0.83)], [r * 0.98, r * 0.98, r * 0.98], T.asphalt, { part, near: near + 2e-3 });
  v.glow(p(0.9), r * 1.7, C.lamp, { part: 'lamp', near: near + 2.4e-3 });
  v.tube([p(0.83), p(0.89), p(0.94)], [r * 0.6, r * 0.62, r * 0.6], [C.foam, C.lamp], { part, near: near + 3e-3 });
  v.tube([p(0.93), p(0.97), p(1.03)], [r * 0.86, r * 0.6, r * 0.1], T.team, { part, near: near + 4e-3 });
}

/** A steel pylon from `a` to `b`, `w` wide at its foot, with two arms and their insulators. */
export function pylon(v: View, a: V3, b: V3, w: number, part: string, near: number): void {
  const d = sub(b, a);
  const p = (k: number, x: number): V3 => add(add(a, mul(d, k)), [0, x * w * (1 - k * 0.72), 0]);
  const bar = (m: V3, n: V3, t: number): void => { v.line(m, n, v.ink, t + 0.03, { part, near }); v.line(m, n, T.steel[0], t, { part, near: near + 1e-3 }); };
  for (const y of [1, -1]) bar(p(0, y), p(1, y * 0.4), 0.045);
  for (const [k, y] of [[0.06, 1], [0.3, -1], [0.54, 1]] as const) v.line(p(k, y), p(k + 0.24, -y), T.steel[1], 0.032, { part, near: near + 2e-3 });
  for (const [k, l] of [[0.7, 2.6], [0.88, 2]] as const) {
    bar(p(k, -l), p(k, l), 0.045);
    for (const y of [1, -1]) v.mass([{ at: add(p(k, l * y), [0, 0, -0.05]), r: 0.045 }], T.team, { part, near: near + 3e-3 });
  }
}

/** A car that has had a bad day. */
export function car(v: View, at: V3, s: number, fill: Fill, o: { part?: string; near?: number } = {}): number {
  const { part = 'body' } = o;
  const near = v.box(at, [0.24 * s, 0.12 * s, 0.06 * s], fill, { part, near: o.near ?? v.near(at) });
  v.box(add(at, [-0.02 * s, 0, 0.1 * s]), [0.13 * s, 0.1 * s, 0.05 * s], T.glass, { part, near: near + 1e-3 });
  for (const y of [1, -1]) if (v.sees([0, y, 0]) > 0.05) for (const x of [0.14, -0.14]) v.disc(add(at, [x * s, 0.125 * y * s, -0.05 * s]), [0, y, 0], 0.055 * s, T.rubber[1], { part, near: near + 2e-3, stroke: T.steel[0], width: 0.018 * s });
  return near;
}

// --- Buildings only: they are seen from the south ------------------------------------

/** Torn-up road under a nest, `r` wide, with its white line, a flood and rubble. */
export function street(v: View, r: number, o: { flood?: readonly [number, number, number]; line?: boolean } = {}): void {
  const edge = Array.from({ length: 13 }, (_, i): V3 => { const g = (i / 13) * TAU + 0.2; const k = r * (0.9 + ((i * 5) % 4) * 0.035); return [Math.cos(g) * k, Math.sin(g) * k, 0]; });
  poly(v, edge.map((p) => add(p, [0, 0.03, -0.03])), T.rubber[1], { near: -6 });
  poly(v, edge.map((p) => add(p, [0, 0, 0.06])), fade(v, [-r, -r, 0], [r, r, 0], T.asphalt), { near: -5.5 });
  if (o.line !== false) for (const x of [-0.62, -0.12, 0.38]) v.line([x * r, 0.8 * r - Math.abs(x + 0.1) * 0.24, 0.07], [(x + 0.28) * r, 0.8 * r - Math.abs(x + 0.24) * 0.24, 0.07], C.road, 0.045, { near: -5.2 });
  if (o.flood) {
    const [x, y, k] = o.flood;
    v.mass([{ at: [x, y, 0.07], r: [k, k * 0.62, 0.01] }, { at: [x + k * 0.6, y + k * 0.18, 0.07], r: [k * 0.6, k * 0.4, 0.01] }], ['#8fdde6', '#2f7f98'], { near: -5.1, outline: false });
    v.line([x - k * 0.4, y - k * 0.1, 0.08], [x + k * 0.2, y - k * 0.16, 0.08], C.foam, 0.03, { near: -5.05, part: 'water' });
  }
}

/** A heap of broken wall. */
export function rubble(v: View, spots: readonly (readonly [number, number, number])[], near: number): void {
  for (const [i, [x, y, r]] of spots.entries()) v.box([x, y, r * 0.7], [r, r * 0.8, r * 0.6], i % 3 === 1 ? T.rusty : T.concrete, { near: near + y });
}

/** A traffic cone. */
export function cone(v: View, x: number, y: number, h: number, near: number): void {
  v.box([x, y, 0.09], [h * 0.42, h * 0.42, 0.02], T.rusty, { near });
  v.lathe([x, y, 0.1], [0, 0, h], [[0, h * 0.3], [1, h * 0.06]], ['#ff9550', '#c9441f'], { near: near + 1e-3 });
  v.lathe([x, y, 0.1 + h * 0.36], [0, 0, h * 0.24], [[0, h * 0.215], [1, h * 0.155]], C.foam, { near: near + 2e-3, stroke: false });
}

/** Eggs that are nearly ready, in a heap (part `eggs`). */
export function eggs(v: View, spots: readonly (readonly [V3, number])[], near: number, part = 'eggs'): void {
  for (const [i, [at, r]] of spots.entries()) {
    const k = v.mass([{ at, r: [r, r, r * 1.25] }], [C.hot, '#e0557f'], { near: near + i * 1e-2, part });
    for (const [x, z] of [[-0.35, 0.3], [0.3, -0.1], [-0.1, -0.5]] as const) v.disc(add(at, [x * r, r * 0.8, z * r]), FRONT, r * 0.16, '#b52a55', { near: k + 1e-3, part });
  }
}

/** A girder between two points, with its rivets showing. */
export function girder(v: View, a: V3, b: V3, r: number, near: number, fill: Fill = T.rusty, part?: string): void {
  const p = part ? { part } : {};
  v.limb(a, b, r, fill, { near, ...p });
  for (const k of [0.2, 0.4, 0.6, 0.8]) v.disc(add(mid(a, b), mul(sub(b, a), k - 0.5)), FRONT, r * 0.3, hi(fill), { near: near + 1e-3, stroke: lo(fill), width: 0.012, ...p });
}
