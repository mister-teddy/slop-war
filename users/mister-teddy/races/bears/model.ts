// Bear heads and what bears carry, for the kit's `model`.
import type { PaintColor } from '@slopwar/api';
import { add, mid, mul, orient, shine, toward, unit, type Tones, type V3, type View } from '@slopwar/api/kit';
import { C, T, type Kind } from './art.ts';

export interface Head {
  kind: Kind;
  s?: number;
  part?: string;
  iris?: PaintColor;
  worried?: boolean;
  /** Small bright eyes in this colour, ringed in the second, instead of big ones. */
  beads?: readonly [PaintColor, PaintColor?];
  /** What the mouth does (default: smiles). */
  mouth?: 'smile' | 'grin' | 'laugh';
  /** False: hidden under a hat. */
  ears?: boolean;
  /** False: hidden behind goggles. */
  eyes?: boolean;
  /** Degrees it looks up. */
  lift?: number;
  /** Fewer shapes, for a small head among others. */
  plain?: boolean;
}
export interface HeadFrame { near: number; s: number; at: (x: number, y: number, z: number) => V3; way: (n: V3) => V3; on: (n: V3, k: number) => number }
/** A bear's head at `H`, looking along +x, a little up and toward the camera. `at` finds places on it, `way` turns a direction with it, `on` paints over it. */
export function bearHead(v: View, H: V3, o: Head): HeadFrame {
  const { kind: { fur, muzzle, ears = fur, mask, shaggy }, s = 1, part = 'head', mouth = 'smile', lift = 14, plain } = o;
  const yaw = toward(v, 0.5);
  const way = (n: V3): V3 => orient(n, lift, yaw);
  const at = (x: number, y: number, z: number): V3 => add(H, mul(way([x, y, z]), s));
  const blob = (x: number, y: number, z: number, r: V3, fill?: Tones) => ({ at: at(x, y, z), r: mul(r, s), pitch: lift, yaw, ...(fill ? { fill } : {}) });
  const front = v.sees(way([1, 0, 0.1])) > 0.02;
  if (o.ears !== false) for (const y of [1, -1]) {
    const ear = v.mass([blob(-0.05, 0.235 * y, 0.215, [0.07, 0.115, 0.115])], ears, { part, near: v.near(at(-0.08, 0.2 * y, 0.1)) });
    const n = way([1, 0.35 * y, 0.1]);
    if (!plain && ears === fur) v.disc(at(0, 0.24 * y, 0.21), n, 0.068 * s, '#e59a86', { part, near: v.onto(ear, n) });
  }
  if (shaggy) for (const y of [1, -1]) for (const [z, l] of [[-0.02, 0.15], [-0.14, 0.19], [-0.24, 0.13]] as const) v.blade(at(0.02, 0.2 * y, z + 0.03), at(-0.04, (0.27 + l) * y, z - l * 0.45), 0.07 * s, way([1, 0.2 * y, 0.2]), fur, { part, at: 0.3, near: v.near(H) - 0.02 });
  const near = v.mass([
    blob(0, 0, 0.02, [0.29, 0.32, 0.28]),
    ...(plain ? [blob(0.07, 0, -0.12, [0.2, 0.34, 0.15])] : [1, -1].map((y) => blob(0.07, 0.165 * y, -0.12, [0.2, 0.17, 0.15]))),
    ...(front ? [...(mouth === 'laugh' ? [blob(0.2, 0, -0.29, [0.14, 0.14, 0.07], muzzle)] : []), blob(0.27, 0, -0.1, [0.15, 0.175, 0.13], muzzle), blob(0.4, 0, -0.025, [0.05, 0.085, 0.056], [C.nose, C.nose])] : []),
  ], fur, { part });
  const on = (n: V3, k: number): number => v.onto(near, way(n), k);
  if (!front) return { near, s, at, way, on };
  if (!plain) shine(v, on([1, 0, 0], 8), at(0.44, 0, 0), 0.1 * s, part);
  if (o.eyes !== false) for (const y of [1, -1]) {
    const m: V3 = [0.92, 0.32 * y, 0.22];
    const n = way(m);
    if (v.sees(n) < 0.05) continue;
    const eye = at(0.245, 0.135 * y, 0.085);
    if (o.beads) {
      const [color, ring] = o.beads;
      v.disc(eye, n, 0.068 * s, color, { part, near: on(m, 2), ...(ring ? { stroke: ring, width: 0.03 * s } : {}) });
      v.disc(at(0.26, 0.135 * y + 0.018, 0.112), n, 0.024 * s, C.white, { part, near: on(m, 3) });
      continue;
    }
    if (mask) v.mass([{ at: at(0.225, 0.155 * y, 0.065), r: [0.05 * s, 0.115 * s, 0.14 * s], pitch: lift, yaw: yaw + 18 * y }], mask, { part, near: on(m, 1), outline: false });
    v.disc(eye, n, 0.088 * s, C.white, { part, near: on(m, 2), stroke: v.ink, width: 0.022 * s });
    v.disc(at(0.25, 0.126 * y, 0.08), n, 0.062 * s, C.nose, { part, near: on(m, 4) });
    if (!plain) {
      v.disc(at(0.25, 0.126 * y, 0.08), n, 0.06 * s, `${C.nose}00`, { part, near: on(m, 4), stroke: o.iris ?? '#7a4420', width: 0.02 * s });
      v.disc(at(0.26, 0.126 * y + 0.024, 0.112), n, 0.028 * s, C.white, { part, near: on(m, 5) });
      v.disc(eye, n, 0.098 * s, fur[1], { part: 'lids', near: on(m, 6), stroke: v.ink, width: 0.016 * s });
    }
    if (o.worried && v.sees(n) > 0.25) v.tube([at(0.28, 0.045 * y, 0.24), at(0.25, 0.14 * y, 0.21), at(0.19, 0.225 * y, 0.16)], [0.032 * s, 0.034 * s, 0.012 * s], v.ink, { part, near: on(m, 7), stroke: false });
  }
  const k = on([1, 0, 0], 7);
  const lip = (y: number, z: number): V3 => at(0.415 - Math.abs(y) * 0.55, y, z);
  if (mouth === 'smile') {
    if (!plain) v.line(lip(0, -0.07), lip(0, -0.14), v.ink, 0.022 * s, { part, near: k });
    v.curve([lip(0.13, -0.11), lip(0, -0.2), lip(-0.13, -0.11)], v.ink, 0.026 * s, { part, near: k });
  } else if (mouth === 'grin') {
    v.face([lip(0.13, -0.1), lip(0, -0.125), lip(-0.13, -0.1), lip(-0.08, -0.19), lip(0, -0.215), lip(0.08, -0.19)], C.white, { part, both: true, near: k, width: 0.026 * s });
  } else {
    const jaw = (y: number, z: number): V3 => at(0.35 - Math.abs(y) * 0.4, y, z);
    v.face([jaw(0.14, -0.15), jaw(0, -0.18), jaw(-0.14, -0.15), jaw(-0.12, -0.28), jaw(0, -0.33), jaw(0.12, -0.28)], '#7c2433', { part, both: true, near: k, width: 0.026 * s });
    v.disc(jaw(0, -0.265), way([1, 0, 0.5]), 0.05 * s, '#ee7f86', { part, near: k });
  }
  return { near, s, at, way, on };
}

/** A flying helmet, goggles pushed up. */
export function aviator(v: View, h: HeadFrame, part = 'head'): void {
  const [hat, up, front] = [h.near + 6e-3, h.way([-0.1, 0, 1]), h.way([1, 0, 0.6])];
  v.lathe(h.at(-0.03, 0, 0.08), mul(up, 0.29 * h.s), [[0, 0.33 * h.s], [0.5, 0.3 * h.s], [0.85, 0.18 * h.s], [1, 0.05 * h.s]], T.leather, { part, near: hat });
  v.hoop(h.at(0, 0, 0.2), up, 0.31 * h.s, C.darkWood, 0.06 * h.s, { part, near: hat + 1e-4 });
  if (v.sees(front) > 0) for (const y of [1, -1]) v.disc(h.at(0.26, 0.11 * y, 0.27), h.way([1, 0.3 * y, 0.6]), 0.1 * h.s, C.glass, { part, near: hat + 2e-4, stroke: C.darkBrass, width: 0.04 * h.s });
}

/** Three hooked claws on a paw at `at`, reaching along `d`. */
export function claws(v: View, at: V3, d: V3, len: number, near: number, part: string, fill: Tones = T.steel): void {
  const across = unit([-d[1], d[0], 0]);
  for (const k of [-1, 0, 1]) {
    const root = add(at, mul(across, k * len * 0.34));
    const tip = add(root, add(mul(d, len), mul(across, k * len * 0.12)));
    v.tube([root, add(mid(root, tip), [0, 0, len * 0.2]), tip], [len * 0.15, len * 0.12, len * 0.02], fill, { part, near: near + k * 1e-5, width: 0.018 });
  }
}

/** A fat bee (its own part, so it can fly). */
export function bee(v: View, at: V3, part: string): void {
  const near = v.near(at) + 0.05;
  for (const y of [1, -1]) v.disc(add(at, [-0.03, 0.05 * y, 0.09]), [0, 0.5 * y, 1], 0.07, '#ffffffd0', { part, both: true, near: near - 1e-3, stroke: v.ink, width: 0.014 });
  v.mass([{ at, r: [0.1, 0.075, 0.075] }], T.honey, { part, near });
  v.line(add(at, [0, 0.07, 0]), add(at, [0, -0.07, 0.03]), v.ink, 0.035, { part, near: near + 1e-3 });
}

/** A light patch on the front of the body painted at `host`. */
export function patch(v: View, host: number, at: V3, r: V3, fill: Tones, part = 'body'): void {
  if (v.sees([1, 0, 0.1]) > -0.3) v.mass([{ at, r }], fill, { part, near: v.onto(host, [1, 0, 0.1], 2), outline: false });
}

/** `k` to the camera's right: flat things (an axe, a screen) keep their width from every side. */
export const facing = (v: View, k: number): V3 => [k * v.c, -k * v.s, 0];

/** Overlapping plates of armour in the team's colour along `spine`, tail to neck: [x, z, radius]. Plates that end behind `tail` go with that part. */
export function plates(v: View, spine: readonly (readonly [number, number, number])[], host: number, tail = -Infinity): void {
  spine.slice(1).map((b, i) => ({ a: spine[i]!, b })).sort((p, q) => v.near([p.a[0], 0, 0]) - v.near([q.a[0], 0, 0])).forEach(({ a: [x, z, r], b: [X, Z, R] }, k) => {
    const [near, part] = [host + k * 1e-3, X < tail ? 'tail' : 'body'];
    v.lathe([x, 0, z], [(X - x) * 1.3, 0, (Z - z) * 1.3], [[0, r * 0.9], [0.2, r * 1.03], [0.5, (r + R) * 0.525], [0.8, R * 1.03], [1, R * 0.88]], T.team, { part, near });
    for (const g of [0.75, 2.39]) {
      const n: V3 = [0, Math.cos(g), Math.sin(g)];
      v.disc(add([(x + X) / 2 + 0.06, 0, (z + Z) / 2], mul(n, (r + R) * 0.52)), n, 0.042, C.brass, { part, near: near + 5e-4, stroke: v.ink, width: 0.016 });
    }
  });
}

export const PLATE: Tones = ['#f6f9fd', '#66738c'];
const VISOR: Tones = ['#4a6fa8', '#0d1630'];

/** A bear's head in steel from its neck at `H`: round ears, and two lit eyes, `[light, glow]`, behind a dark visor. */
export function steelHead(v: View, H: V3, near: number, s: number, [light, glow]: readonly [PaintColor, `#${string}`]): void {
  const part = 'head';
  const at = (x: number, y: number, z: number): V3 => add(H, mul([x, y, z], s));
  const turned = (profile: readonly (readonly [number, number])[]): [number, number][] => profile.map(([t, r]) => [t, r * s]);
  v.lathe(H, mul([0.86, 0, -0.24], s), turned([[0, 0.44], [0.2, 0.55], [0.46, 0.52], [0.62, 0.38], [0.86, 0.34], [1, 0.24]]), PLATE, { part, near });
  for (const y of [1, -1]) {
    const ear = near + (v.sees([-0.6, y * 0.5, 0.2]) > 0 ? 2e-3 : -2e-3);
    v.mass([{ at: at(0.14, 0.42 * y, 0.44), r: mul([0.16, 0.21, 0.22], s) }], T.team, { part, near: ear });
    v.disc(at(0.24, 0.43 * y, 0.46), [0.9, 0.25 * y, 0.2], 0.13 * s, C.iron, { part, near: ear + 1e-4 });
  }
  v.lathe(at(0.4, 0, -0.38), mul([0.42, 0, -0.04], s), turned([[0, 0.28], [0.5, 0.29], [1, 0.18]]), T.iron, { part, near: near - 1e-3 });
  if (v.sees([1, 0, 0.4]) > 0) {
    v.mass([{ at: at(0.34, 0, 0.2), r: mul([0.34, 0.42, 0.18], s), pitch: -14 }], VISOR, { part, near: near + 3e-3 });
    for (const y of [1, -1]) {
      const n: V3 = [0.95, 0.2 * y, 0.3];
      if (v.sees(n) < 0.05) continue;
      v.glow(at(0.57, 0.19 * y, 0.22), 0.24 * s, glow, { part, near: near + 4e-3 });
      v.disc(at(0.57, 0.19 * y, 0.22), n, 0.115 * s, light, { part, near: near + 5e-3, stroke: glow, width: 0.04 * s });
    }
  }
  if (v.sees([1, 0, 0]) > 0) {
    v.mass([{ at: at(0.87, 0, -0.12), r: mul([0.1, 0.16, 0.11], s) }], C.nose, { part, near: near + 6e-3 });
    v.curve([at(0.68, 0.3, -0.28), at(0.86, 0.13, -0.38), at(0.88, 0, -0.33), at(0.86, -0.13, -0.38), at(0.68, -0.3, -0.28)], v.ink, 0.034 * s, { part, near: near + 5e-3 });
  }
}
