// The shoal's bodies for the kit's `model`: starry swimmers, planets, rings and comet tails. All of them float.
import { radialGradient, type PaintColor } from '@slopwar/api';
import { add, fade, mul, pens, sub, unit, UP, type Fill, type Profile, type Tones, type V3, type View } from '@slopwar/api/kit';
import { C, T } from './art.ts';

type Hex = `#${string}`;
/** A point on screen. */
export type Spot = readonly [number, number];
export const { model, picture } = pens(C.ink);

/** Light on the ground under something that floats. */
export function hover(v: View, r: number, color: Hex = C.cyan, at: V3 = [0, 0, 0.02]): void {
  const [x, y] = v.at(at);
  v.disc(at, UP, r, radialGradient(x, y, r, [`${color}b0`, `${color}00`]), { part: 'hover', near: -9 });
}

/** A glowing eye on the part painted at `host`. */
export function eye(v: View, host: number, at: V3, n: V3, r: number, color: Hex = C.cyan, part = 'body'): void {
  v.disc(at, n, r, color, { part, near: v.onto(host, n, 5), stroke: v.ink, width: Math.max(0.014, r * 0.2) });
  v.disc(add(at, mul(unit(n), r * 0.1)), n, r * 0.52, C.void, { part, near: v.onto(host, n, 6) });
  v.disc(add(at, [0, 0, r * 0.36]), n, r * 0.26, C.white, { part, near: v.onto(host, n, 7) });
}

export const SLEEK: Profile = [[0, 0.1], [0.2, 0.42], [0.5, 0.9], [0.74, 1], [0.93, 0.66], [1, 0.14]];
export const girth = (p: Profile, t: number): number => {
  const i = Math.max(1, p.findIndex(([x]) => x >= t));
  const [[a, q], [b, w]] = [p[i - 1]!, p[i]!];
  return q + ((w - q) * (t - a)) / (b - a);
};
/** [along the body, angle up its side, size] of the stars every swimmer wears. */
const SKY = [[0.34, 0.5, 1], [0.6, 0.25, 1.3], [0.47, 0.95, 0.8], [0.72, 0.8, 0.9], [0.5, -0.15, 0.7], [0.24, 0.1, 0.7], [0.66, -0.35, 0.8], [0.4, -0.5, 0.6]] as const;

export interface Swimmer {
  /** Tail root and nose. */
  tail: V3;
  nose: V3;
  r: number;
  fill: Fill;
  fin?: Fill;
  shape?: Profile;
  flat?: number;
  /** Tail fin size (0 leaves it off) and whether it lies flat, like a whale's. */
  fluke?: number;
  level?: boolean;
  /** Eye size relative to the body, and its light. */
  eye?: number;
  light?: Hex;
  stars?: number;
  part?: string;
  tailPart?: string;
  near?: number;
}
/** A body with stars in its skin, along `tail` to `nose`. Returns its paint order. */
export function swimmer(v: View, o: Swimmer): number {
  const part = o.part ?? 'body';
  const d = sub(o.nose, o.tail);
  const f = unit(d);
  const size = (o.fluke ?? 1) * o.r;
  const shape = o.shape ?? SLEEK;
  if (size) {
    const root = add(o.tail, mul(d, 0.06));
    const near = o.near === undefined ? v.near(o.tail) - 0.02 : o.near - 2e-3;
    for (const k of [1, -1]) {
      const out: V3 = o.level ? [0, k, 0.12] : [0, 0, k];
      const tip = add(add(root, mul(f, -1.25 * size)), mul(out, 1.05 * size));
      // seen end on, an upright fin still has some thickness
      if (!o.level) v.tube([root, mul(add(root, tip), 0.5), tip], [0.14 * size, 0.12 * size, 0.02 * size], o.fin ?? 'team', { part: o.tailPart ?? part, near, width: 0.02 });
      v.blade(root, tip, 0.36 * size, o.level ? UP : [0, 1, 0], o.fin ?? T.team, { part: o.tailPart ?? part, at: 0.55, bend: mul(out, 0.28 * size), near: near + 1e-4, vein: o.light ?? C.cyan });
    }
  }
  const host = v.lathe(o.tail, d, shape.map(([t, r]): readonly [number, number] => [t, r * o.r]), o.fill, { part, flat: o.flat ?? 1, ...(o.near === undefined ? {} : { near: o.near }) });
  for (const y of [1, -1]) {
    for (const [t, g, s] of SKY.slice(0, o.stars ?? 5)) {
      const n: V3 = [0, y * Math.cos(g), Math.sin(g)];
      const q = o.r * girth(shape, t);
      v.disc(add(add(o.tail, mul(d, t)), [0, n[1] * q, n[2] * q * (o.flat ?? 1)]), n, Math.max(0.012, o.r * 0.055 * s), C.star, { part, near: v.onto(host, n, 3) });
    }
    if (o.eye !== 0) {
      const n: V3 = [f[0] * 0.6, y * 0.8, 0.26];
      eye(v, host, add(add(o.tail, mul(d, 0.85)), [0, y * o.r * 0.7, o.r * 0.2 * (o.flat ?? 1)]), n, (o.eye ?? 1) * o.r * 0.26, o.light, part);
    }
  }
  return host;
}

/** A planet's ring around `at`, facing `n`: the far half goes under what is painted at `host`, the near half over it. */
export function ring(v: View, host: number, at: V3, n: V3, r: number, width: number, fill: readonly [Hex, Hex] = [C.gold, C.pink], part = 'body'): void {
  for (const far of [true, false]) {
    const near = host + (far ? -4e-3 : 4e-3);
    v.hoop(at, n, r, v.ink, width + 0.04, { part, near, far });
    v.hoop(at, n, r, fill[1], width, { part, near: near + 1e-5, far });
    v.hoop(at, n, r * 0.97, fill[0], width * 0.4, { part, near: near + 2e-5, far });
  }
}

/** A comet's tail streaming from `at` to `end`, fading out. */
export function trail(v: View, at: V3, end: V3, r: number, color: Hex, part = 'trail', near?: number): void {
  v.tube([at, add(mul(add(at, end), 0.5), [0, 0, r * 0.3]), end], [r, r * 0.7, r * 0.12], fade(v, at, end, [`${color}e0`, `${color}00`]), { part, stroke: false, near: near ?? v.near(end) - 0.05 });
}

/** A cloud of nebula light around `at`, turned to the camera. It has no edge, so it lights whatever is around it. */
export function nebula(v: View, at: V3, r: number, color: Hex, near: number, part = 'body'): void {
  const [x, y] = v.at(at);
  v.paint(near, [{ part, shape: 'circle', x, y, r, fill: radialGradient(x, y, r, [`${color}b8`, `${color}00`]) }]);
}

/** The skin of a creature made of night sky. */
export const NIGHT = ['#22317c', '#050a24'] as const satisfies Tones;
/** A four-pointed star that faces the camera. */
export function sparkle(v: View, at: V3, r: number, near: number, part = 'stars', color: Hex = C.white): void {
  const [x, y] = v.at(at);
  v.paint(near, [{ part, shape: 'poly', points: Array.from({ length: 8 }, (_, i): [number, number] => {
    const [g, q] = [(i / 8) * Math.PI * 2, i % 2 ? r * 0.2 : r];
    return [x + Math.cos(g) * q, y + Math.sin(g) * q];
  }), fill: color }]);
}
/** Evenly strewn numbers from 0 to 1: the `i`th on `axis`. */
export const strew = (i: number, axis: 0 | 1 | 2): number => ((i + 1) * [0.8192, 0.671, 0.5497][axis]!) % 1;

/** Stars as [where, size] (in the model or already on screen), four to a shape: small diamonds on one outline that doubles back on itself between them, so nothing shows in between. */
export function starfield(v: View, stars: readonly (readonly [V3 | Spot, number])[], near: number, part = 'body', colors: readonly PaintColor[] = [C.white]): void {
  for (let i = 0; i < stars.length; i += 4) {
    const four = stars.slice(i, i + 4).map(([at, r]) => ({ c: at.length === 2 ? at : v.at(at), r }));
    const points = four.flatMap(({ c: [x, y], r }): [number, number][] => [[x, y - r], [x + r, y], [x, y + r], [x - r, y], [x, y - r]]);
    const back = four.slice(1, -1).reverse().map(({ c: [x, y], r }): [number, number] => [x, y - r]);
    v.paint(near, [{ part, shape: 'poly', points: [...points, ...back], fill: colors[(i / 4) % colors.length]! }]);
  }
}
/** `n` points evenly spaced along the closed outline `pts`. */
export function beads(pts: readonly Spot[], n: number): Spot[] {
  const loop = [...pts, pts[0]!];
  const run = loop.slice(1).map(([x, y], i) => Math.hypot(x - loop[i]![0], y - loop[i]![1]));
  const total = run.reduce((a, b) => a + b, 0);
  return Array.from({ length: n }, (_, i): Spot => {
    let [left, k] = [(i / n) * total, 0];
    while (k < run.length - 1 && left > run[k]!) left -= run[k++]!;
    const [[ax, ay], [bx, by]] = [loop[k]!, loop[k + 1]!];
    const f = run[k]! > 0 ? left / run[k]! : 0;
    return [ax + (bx - ax) * f, ay + (by - ay) * f];
  });
}
/** `n` stars strewn evenly over a `lathe` body, those on the side the camera sees: they crowd together toward its edges. */
export function skinStars(v: View, base: V3, axis: V3, profile: Profile, n: number, size: number, flat = 1): { at: V3; r: number; t: number }[] {
  return Array.from({ length: n }, (_, i) => {
    const [t, g] = [0.04 + 0.94 * strew(i, 0), strew(i, 1) * Math.PI * 2];
    const out: V3 = [0, Math.cos(g), Math.sin(g)];
    const q = girth(profile, t);
    return { at: add(add(base, mul(axis, t)), [0, out[1] * q, out[2] * q * flat]), r: size * (0.45 + 1.1 * strew(i, 2) ** 2), t, out };
  }).filter(({ out }) => v.sees(out) > 0.02);
}

/** A lit globe with craters or land on the side the camera sees. */
export function globe(v: View, at: V3, r: number, fill: Fill, spots: readonly (readonly [V3, number, Hex])[] = [], part = 'body', near?: number): number {
  const host = v.mass([{ at, r }], fill, { part, ...(near === undefined ? {} : { near }) });
  for (const [n, s, color] of spots) v.disc(add(at, mul(unit(n), r * Math.sqrt(1 - s * s))), n, r * s, color, { part, near: v.onto(host, n, 2) });
  return host;
}

/** A crystal grown from `a` to `b`, with a lit edge. */
export function crystal(v: View, a: V3, b: V3, r: number, fill: Fill, near: number, part?: string): void {
  const o = { near, ...(part ? { part } : {}) };
  v.lathe(a, sub(b, a), [[0, r * 0.6], [0.24, r], [0.74, r * 0.72], [1, 0.004]], fill, { ...o, sharp: true, width: 0.022 });
  v.line(add(a, add(mul(sub(b, a), 0.2), [-r * 0.36, 0, 0])), add(a, add(mul(sub(b, a), 0.82), [-r * 0.1, 0, 0])), '#ffffffa0', r * 0.2, o);
}

/** A floating rock with a level top at `z`, `r` wide, over its own light. */
export function islet(v: View, r: number, z: number, near = 0, top: Fill = T.nebula): void {
  const [x, y] = v.at([0, 0, 0.02]);
  v.disc([0, 0, 0.02], UP, r * 1.12, radialGradient(x, y, r * 1.12, [`${C.cyan}c0`, `${C.violet}00`]), { near, part: 'hover' });
  v.lathe([0, 0, z], [0, 0, -z + 0.04], [[0, r], [0.35, r * 0.86], [0.7, r * 0.5], [1, r * 0.12]], T.rock, { near });
  for (const [g, k, h] of [[0.7, 0.8, 0.34], [1.5, 0.62, 0.5], [2.3, 0.84, 0.3]] as const) v.disc([Math.cos(g) * r * k, Math.sin(g) * r * k, z - z * h], [Math.cos(g), Math.sin(g), -0.2], r * 0.09, '#3a2c58', { near });
  v.disc([0, 0, z], UP, r, top[0] as Hex, { near, stroke: v.ink, width: 0.03 });
  const [a, b] = v.at([0, 0, z]);
  v.disc([0, 0, z], UP, r * 0.92, radialGradient(a, b - r * 0.2, r, [top[0] as Hex, top[1] as Hex]), { near });
}

/** A branch of living coral with a light on every tip. */
export function coral(v: View, at: V3, h: number, near: number, fill: Fill = T.rose, light: Hex = C.gold): void {
  const p = (x: number, z: number): V3 => add(at, [x * h, 0, z * h]);
  for (const [a, b, c] of [[p(0, 0), p(-0.06, 0.4), p(-0.3, 0.8)], [p(0, 0.1), p(0.12, 0.45), p(0.34, 0.68)], [p(0, 0), p(0.03, 0.5), p(0.04, 1)]] as const) {
    v.tube([a, b, c], [h * 0.12, h * 0.09, h * 0.06], fill, { near, width: 0.02 });
    v.mass([{ at: c, r: h * 0.09 }], light, { near });
  }
}
