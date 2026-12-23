// The brood's bodies for the kit's `model`: ribbed shells, jointed legs, bone spikes, eye clusters, toothed maws and slime.
import type { Clips, Track } from '@slopwar/api';
import { add, along, bob3, falls, hide, mid, mul, pens, sub, unit, UP, wings3, type Fill, type Moves, type V3, type View } from '@slopwar/api/kit';
import { C, T } from './art.ts';

type Hex = `#${string}`;
export const { model, picture } = pens(C.ink);

/** A bone spike from `a` to `b`. */
export function spike(v: View, a: V3, b: V3, r: number, o: { part?: string; near?: number; fill?: Fill } = {}): void {
  v.lathe(a, sub(b, a), [[0, r], [0.5, r * 0.62], [1, 0.006]], o.fill ?? T.bone, { part: o.part ?? 'body', width: 0.022, ...(o.near === undefined ? {} : { near: o.near }) });
}

/** A body of overlapping rings along `pts`, `radii` thick, each with a ridge on top. Returns its paint order. */
export function ribs(v: View, pts: readonly V3[], radii: readonly number[], n: number, fill: Fill, o: { part?: string; flat?: number; near?: number; spine?: number; belly?: Fill } = {}): number {
  const part = o.part ?? 'body';
  const host = o.near ?? v.near(along(pts, 0.5));
  const size = (t: number): number => {
    const x = t * (radii.length - 1);
    const k = Math.min(Math.floor(x), radii.length - 2);
    return radii[k]! + (radii[k + 1]! - radii[k]!) * (x - k);
  };
  const rings = Array.from({ length: n }, (_, i) => {
    const [t, q] = [i / n, (i + 1) / n];
    const [a, b] = [along(pts, t), along(pts, q)];
    return { a, axis: mul(sub(b, a), 1.35), r: size((t + q) / 2), i };
  }).sort((p, q) => v.near(p.a) - v.near(q.a));
  rings.forEach(({ a, axis, r, i }, k) => {
    const near = host + k * 1e-4;
    v.lathe(a, axis, [[0, r * 0.82], [0.3, r], [0.75, r * 0.94], [1, r * 0.6]], i % 2 && o.belly ? o.belly : fill, { part, flat: o.flat ?? 1, near, width: 0.026 });
    if (o.spine) spike(v, add(a, add(mul(axis, 0.5), [0, 0, r * (o.flat ?? 1) * 0.8])), add(a, add(mul(axis, -0.1), [0, 0, r * (o.flat ?? 1) + o.spine])), o.spine * 0.32, { part, near: near + 5e-5 });
  });
  return host + n * 1e-4;
}

/** `n` pairs of jointed legs with bone claws, stepping in two sets, along x from `from` to `to`. */
export function legs(v: View, o: { from: number; to: number; n: number; hip: number; w: number; reach: number; knee: number; r: number; fill?: Fill }): void {
  for (const y of [1, -1]) {
    for (let i = 0; i < o.n; i++) {
      const x = o.n === 1 ? o.from : o.from + ((o.to - o.from) * i) / (o.n - 1);
      const lean = (x - (o.from + o.to) / 2) * 0.55;
      const part = (i + (y > 0 ? 0 : 1)) % 2 ? 'legs-b' : 'legs-a';
      const knee: V3 = [x + lean * 0.7, y * (o.w + o.reach * 0.62), o.knee];
      const foot: V3 = [x + lean * 1.4, y * (o.w + o.reach), 0.02];
      const near = v.near([x, y * (o.w + o.reach * 0.5), o.knee * 0.4]);
      v.tube([[x, o.w * y, o.hip], knee, mid(knee, foot)], [o.r, o.r * 1.1, o.r * 0.7], o.fill ?? T.chitin, { part, near, width: 0.024 });
      spike(v, mid(knee, foot), foot, o.r * 0.72, { part, near: near + 1e-4 });
    }
  }
}

/** Unblinking eyes with no pupils, on the part painted at `host`: [where, looking along, size]. */
export function eyes(v: View, host: number, list: readonly (readonly [V3, V3, number])[], o: { part?: string; color?: Hex } = {}): void {
  for (const [at, n, r] of list) {
    v.disc(at, n, r, o.color ?? C.slime, { part: o.part ?? 'head', near: v.onto(host, n, 5), stroke: C.ink, width: Math.max(0.014, r * 0.28) });
    v.disc(add(at, [0, 0, r * 0.35]), n, r * 0.3, C.white, { part: o.part ?? 'head', near: v.onto(host, n, 6) });
  }
}

/** A round mouth facing `n` with a ring of teeth and light in its throat. */
export function maw(v: View, host: number, at: V3, n: V3, r: number, o: { part?: string; teeth?: number; throat?: Hex } = {}): void {
  if (v.sees(n) < 0.05) return;
  const part = o.part ?? 'head';
  const a = unit(n);
  const u = unit([-a[1], a[0], 0]);
  const w: V3 = [-a[2] * u[1], a[2] * u[0], a[0] * u[1] - a[1] * u[0]];
  const rim = (g: number, k: number): V3 => add(at, add(mul(u, Math.cos(g) * r * k), mul(w, Math.sin(g) * r * k)));
  v.disc(at, n, r, T.flesh[1], { part, near: v.onto(host, n, 5), stroke: C.ink, width: 0.03 });
  v.disc(at, n, r * 0.84, C.maw, { part, near: v.onto(host, n, 6) });
  v.disc(add(at, mul(a, -0.01)), n, r * 0.4, o.throat ?? C.acid, { part, near: v.onto(host, n, 7) });
  const k = o.teeth ?? 7;
  for (let i = 0; i < k; i++) {
    const g = ((i + 0.5) / k) * Math.PI * 2;
    v.face([rim(g - 1.1 / k, 0.94), rim(g + 1.1 / k, 0.94), rim(g, 0.4)], C.bone, { part, both: true, near: v.onto(host, n, 8), width: 0.012 });
  }
}

/** A swollen sac you can see into, with bubbles. */
export function sac(v: View, at: V3, r: V3 | number, o: { part?: string; near?: number; fill?: Fill } = {}): number {
  const part = o.part ?? 'sac';
  const q = typeof r === 'number' ? r : Math.min(...r);
  const host = v.mass([{ at, r }], o.fill ?? T.slime, { part, ...(o.near === undefined ? {} : { near: o.near }) });
  const face: V3 = [v.s * 0.8, v.c * 0.8, 0.6];
  for (const [x, z, s] of [[-0.4, 0.42, 0.2], [0.28, -0.2, 0.16], [0.02, -0.46, 0.1], [-0.42, -0.12, 0.09]] as const) v.disc(add(at, [v.c * x * q, -v.s * x * q, z * q]), face, s * q, '#ffffff90', { part, near: host + 1e-3 });
  return host;
}

/** Ragged, veined wings: [root, tip, width] for the right side, mirrored to the left. Parts `wing-r` and `wing-l`. */
export function wings(v: View, list: readonly (readonly [V3, V3, number])[], fill: Fill = T.team, skin: Hex = '#ffd9a870'): [V3, V3][] {
  for (const y of [1, -1]) {
    const part = y > 0 ? 'wing-r' : 'wing-l';
    const m = (p: V3): V3 => [p[0], p[1] * y, p[2]];
    for (const [a, b, w] of list) {
      const n: V3 = [0, -0.2 * y, 1];
      const near = v.near(mid(m(a), m(b)));
      v.blade(m(a), m(b), w, n, fill, { part, at: 0.62, near });
      v.blade(m(add(a, mul(sub(b, a), 0.1))), m(add(a, mul(sub(b, a), 0.9))), w * 0.66, n, skin, { part, at: 0.62, stroke: false, near: near + 1e-4 });
      for (const k of [-0.5, 0, 0.5]) v.line(m(add(a, mul(sub(b, a), 0.08))), m(add(add(a, mul(sub(b, a), 0.78)), [k * w * 1.3, 0, 0])), C.ink, 0.018, { part, near: near + 2e-4 });
    }
  }
  return list.map(([a, b]) => [a, b]);
}
/** Clips for a winged bug: `body` and `head` hang under beating wings, `legs-a` dangles. */
export function flyClips(v: View, w: readonly [V3, V3][], o: Moves & { beat?: number } = {}): Clips {
  const t = o.beat ?? 0.24;
  const beat = (period: number): Track[] => wings3(v, ...w[0]!, period, 26, -20);
  const hidden = (o.hidden ?? []).map(hide);
  const hang = (p: number, h: number): Track[] => ['body', 'head', 'legs-a'].map((part) => bob3(v, part, p, h));
  return {
    idle: [...beat(t), ...hang(1.6, 0.05), ...hidden, ...(o.idle ?? [])],
    move: [...beat(t * 0.75), ...hang(0.8, 0.05), ...hidden, ...(o.move ?? o.idle ?? [])],
    attack: [...beat(t), ...(o.attack ?? [])],
    death: falls(v, ['body', 'head', 'wing-r', 'wing-l', 'legs-a'], o),
  };
}

/** Slime on the ground around `at`, reaching `r` out. */
export function puddle(v: View, at: V3, r: number, fill: Hex = '#8fc93ad0', part = 'body', near = -8): void {
  for (const [x, y, s] of [[0, 0, 0.8], [0.6, 0.22, 0.36], [-0.56, 0.4, 0.4], [-0.3, -0.6, 0.42], [0.5, -0.5, 0.34]] as const) v.disc(add(at, [x * r, y * r, 0.02]), UP, s * r, fill, { part, near });
}

/** The lump of living ground a building grows from, `r` wide and `h` high, with roots reaching to the front. */
export function nest(v: View, r: number, h: number, fill: Fill = T.mud): void {
  puddle(v, [0, 0, 0], r * 1.16);
  v.lathe([0, 0, 0], [0, 0, h], [[0, r], [0.45, r * 0.9], [0.8, r * 0.66], [1, r * 0.46]], fill, { near: -5 });
  for (const [x, k] of [[-0.78, -0.95], [-0.34, -0.42], [0.26, 0.4], [0.74, 0.98]] as const) v.tube([[x * r * 0.62, 0.3 * r, h * 0.7], [x * r, 0.62 * r, h * 0.45], [k * r, 0.94 * r, 0.03]], [0.07 * r, 0.075 * r, 0.02], T.rust, { near: -4, width: 0.022 });
}
