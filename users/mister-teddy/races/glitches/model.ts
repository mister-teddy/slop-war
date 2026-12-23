// How Glitches are put together: soft skin under hard folded plates, on legs far too thin for it. They have no
// face. All of them wear the same mark, the switch that turns them off, and most wear it on their back.
import type { Clips, Track } from '@slopwar/api';
import { UP, add, mid, mul, pens, sub, unit, type Fill, type V3, type View } from '@slopwar/api/kit';
import { C, T } from './art.ts';

export const { model, picture } = pens(C.ink);

export interface On { part?: string; near?: number }
type Side = readonly (readonly [number, number])[];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export interface Solid extends On {
  /** How much smaller its flanks are than its middle (1: straight walls). */
  k?: number;
  /** Share of its width that keeps its full height. */
  belt?: number;
  flank?: Fill;
  /** Other fills for some of its edges, counted from the first point. */
  edges?: Readonly<Record<number, Fill>>;
  /** Shows a cyan and a pink double of itself now and then (parts `ghost-a`, `ghost-b`). */
  ghost?: boolean;
}
/** A folded solid: its side view `pts` ([x, z] from `at`, all the way round) with `w` to each side, every fold its own flat tone. */
export function solid(v: View, at: V3, pts: Side, w: number, fill: Fill, o: Solid = {}): number {
  const { k = 0.7, belt = 0.55 } = o;
  const n = pts.length;
  const [cx, cz] = [pts.reduce((s, p) => s + p[0], 0) / n, pts.reduce((s, p) => s + p[1], 0) / n];
  const core = add(at, [cx, 0, cz]);
  const near = o.near ?? v.near(core);
  const ring = (y: number, s: number): V3[] => pts.map(([x, z]) => add(at, [cx + (x - cx) * s, y, cz + (z - cz) * s]));
  const rings = k === 1 ? [ring(-w, 1), ring(w, 1)] : [ring(-w, k), ring(-w * belt, 1), ring(w * belt, 1), ring(w, k)];
  if (o.ghost) {
    const all = rings.flat().map((p) => v.at(p));
    const hull = wrap(all);
    for (const [part, color, d] of [['ghost-a', C.cyan, -0.09], ['ghost-b', C.pink, 0.09]] as const) v.paint(near - 2e-3, [{ part, shape: 'poly', points: hull.map(([x, y]) => [Math.round((x + d) * 1e3) / 1e3, y] as const), fill: `${color}b0` }]);
  }
  const put = { ...(o.part ? { part: o.part } : {}), near };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [dx, dz] = [pts[j]![0] - pts[i]![0], pts[j]![1] - pts[i]![1]];
    const m: readonly [number, number] = [(pts[i]![0] + pts[j]![0]) / 2 - cx, (pts[i]![1] + pts[j]![1]) / 2 - cz];
    const out: V3 = m[0] * dz - m[1] * dx > 0 ? [dz, 0, -dx] : [-dz, 0, dx];
    for (let r = 0; r + 1 < rings.length; r++) {
      const lean = rings.length === 2 || r === 1 ? 0 : (r ? 1 : -1) * Math.hypot(dx, dz) * (1 - k) * 1.4;
      v.face([rings[r]![i]!, rings[r]![j]!, rings[r + 1]![j]!, rings[r + 1]![i]!], o.edges?.[i] ?? fill, { ...put, out: [out[0], lean, out[2]] });
    }
  }
  for (const s of [0, rings.length - 1]) v.face(rings[s]!, o.flank ?? fill, { ...put, out: [0, s ? 1 : -1, 0] });
  return near;
}
/** The outline around a cloud of screen points. */
function wrap(pts: readonly (readonly [number, number])[]): (readonly [number, number])[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: typeof p): typeof p => {
    const h: typeof p = [];
    for (const q of list) {
      while (h.length > 1 && (h[h.length - 1]![0] - h[h.length - 2]![0]) * (q[1] - h[h.length - 2]![1]) - (h[h.length - 1]![1] - h[h.length - 2]![1]) * (q[0] - h[h.length - 2]![0]) <= 0) h.pop();
      h.push(q);
    }
    return h.slice(0, -1);
  };
  return [...half(p), ...half([...p].reverse())];
}

/** A cube `r` each way, or a bar. */
export const chip = (v: View, at: V3, [x, y, z]: V3, fill: Fill, o: Solid = {}): number => solid(v, at, [[x, -z], [x, z], [-x, z], [-x, -z]], y, fill, { k: 1, ...o });

/** A long splinter from `a` to its tip `b`: a leg, a horn, a stinger. */
export function shard(v: View, a: V3, b: V3, r: number, fill: Fill, o: On & { belly?: number } = {}): void {
  const u = unit(sub(b, a));
  const s = unit(Math.abs(u[2]) > 0.98 ? [0, 1, 0] : cross(u, UP));
  const t = cross(u, s);
  const at = add(a, mul(sub(b, a), o.belly ?? 0.3));
  const rim = [s, t, mul(s, -1), mul(t, -1)];
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % 4]!;
    v.face([a, add(at, mul(p, r)), b, add(at, mul(q, r))], fill, { ...(o.part ? { part: o.part } : {}), near: o.near ?? v.near(at), out: add(p, q) });
  });
}
/** A leg like a needle: skin down to the knee, a hard point below it. */
export function stilt(v: View, hip: V3, knee: V3, foot: V3, r: number, part: string, skin: Fill, point: Fill = T.graphite): void {
  const near = v.near(mid(knee, foot));
  v.limb(hip, knee, r * 0.7, skin, { part, near });
  shard(v, knee, foot, r * 1.15, point, { part, near: near + 1e-3, belly: 0.14 });
  v.mass([{ at: knee, r: r * 1.05 }], skin, { part, near: near + 2e-3 });
}

/** The switch: a ring with a gap and a bar in it, glowing on a dark plate that faces `n`. Its light is the part `core`. */
export function mark(v: View, at: V3, r: number, near: number, o: { part?: string; n?: V3 } = {}): void {
  const { part = 'body', n = [-1, 0, 0.25] } = o;
  const seen = v.sees(n) > 0.05;
  v.glow(add(at, mul(unit(n), r * 0.4)), Math.min(0.55, r * 1.9), C.lime, { part: 'core', near: near + (seen ? 1e-3 : -5e-3) });
  if (!seen) return;
  v.disc(at, n, r, C.screen, { part, near: near + 2e-3, stroke: C.ink, width: 0.05 });
  const up = Math.abs(unit(n)[2]) > 0.9 ? ([-1, 0, 0] as V3) : UP;
  const side = unit(cross(up, unit(n)));
  const top = cross(unit(n), side);
  const P = (a: number, k: number): V3 => add(at, add(mul(side, Math.sin(a) * r * k), mul(top, Math.cos(a) * r * k)));
  v.curve([0.75, 1.55, 2.35, Math.PI, 3.93, 4.73, 5.53].map((a) => P(a, 0.6)), C.lime, r * 0.24, { part: 'core', near: near + 3e-3 });
  v.line(P(0, 0.78), P(0, 0.12), C.lime, r * 0.24, { part: 'core', near: near + 3e-3 });
}

/** The doubles jump out for a blink, about every `period` seconds. */
export const stutter = (period = 3.1): Track[] => (['ghost-a', 'ghost-b'] as const).map((part, i) => ({
  part, period, keys: [{ t: 0, alpha: 0 }, { t: 0.62, alpha: 0 }, { t: 0.63, alpha: 1, dx: i ? 0.06 : -0.06 }, { t: 0.67, alpha: 1, dx: i ? -0.02 : 0.02 }, { t: 0.68, alpha: 0 }, { t: 1, alpha: 0 }],
}));
export const beat = (period = 1.6): Track => ({ part: 'core', period, keys: [{ t: 0, alpha: 0.7 }, { t: 0.5, alpha: 1 }, { t: 1, alpha: 0.7 }] });
/** They come apart before they strike: each part slides its way, waits, and falls shut. */
export const gape = (v: View, period: number, ways: Readonly<Record<string, V3>>): Track[] => Object.entries(ways).map(([part, move]) => v.track(part, period, [
  { t: 0, move: [0, 0, 0] }, { t: 0.14, move }, { t: 0.46, move }, { t: 0.62, move: [0, 0, 0] }, { t: 1, move: [0, 0, 0] },
]));
/** `clips` with the tracks of `parts` in the attack replaced by `tracks`. */
export const striking = (clips: Clips, tracks: readonly Track[]): Clips => ({ ...clips, attack: [...(clips.attack ?? []).filter((t) => !tracks.some((q) => q.part === t.part)), ...tracks] });
/** The hot inside, seen through the gaps. */
export function core(v: View, at: V3, r: number, near: number, color: `#${string}` = C.lime): void {
  v.glow(at, r * 2.2, color, { part: 'core', near: near - 1e-3 });
  v.mass([{ at, r }], [C.white, color], { part: 'core', near, outline: false });
}
