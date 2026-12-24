// The 3/4 drawing kit every race here shares: a unit is modelled once in 3D and drawn from each facing of a
// '3/4' sprite; a building is modelled the same way and drawn once, from the south, with `picture`.
// Unit space: x forward, y to the unit's right, z up, the ground at z = 0, 1 = the collision radius.
// Building space: x to the screen's right, y toward the camera, z up; the footprint is x and y in -1..1.
// The camera looks down at about 37° and the light comes from the top left of the screen.
// Shapes are painted far to near by their centre, which suits round, convex parts. Something on the
// surface of another part (an eye, a badge) passes `near: v.onto(host, normal)` to stay on its host.
import { linearGradient, radialGradient, spriteReach, type Clips, type Drawing, type Facing, type Keyframe, type Paint, type PaintColor, type Picture, type Shape, type ThreeQuarterSprite, type Track } from './index.ts';

export type V3 = readonly [number, number, number];
type P2 = [number, number];
/** A light and a dark tone of one material. */
export type Tones = readonly [PaintColor, PaintColor];
export type Fill = Tones | PaintColor;

const INK = '#24170f';
const WHITE = '#ffffff';
const FIRE = '#ff7a1a';
const FLAME = '#ffe66d';
const BRASS: Tones = ['#f6d878', '#a67c1e'];

const SIN = 0.6;
const COS = 0.8;
/** Screen y of the ground under the unit's centre, where the engine puts its shadow. */
const GROUND = 0.5;
/** Screen y of a building's ground centre: the front edge of its footprint lands on the footprint's bottom edge. */
const BUILDING_GROUND = 1 - SIN;
const OUT = 0.026;
const YAW: Record<Facing, number> = { s: Math.PI / 2, se: Math.PI / 4, e: 0, ne: -Math.PI / 4, n: -Math.PI / 2 };

const r3 = (v: number): number => Math.round(v * 1000) / 1000;
const pos = (v: number): number => Math.max(0.01, r3(v));
const p2 = (x: number, y: number): P2 => [r3(x), r3(y)];
/** Tracks move a part by at most half a unit. */
const clamp = (v: number): number => Math.max(-0.5, Math.min(0.5, v));
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const mid = (a: V3, b: V3): V3 => mul(add(a, b), 0.5);
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const LIGHT = unit([-0.55, 0.35, 0.76]);
const DEG = Math.PI / 180;
export const TAU = Math.PI * 2;

/** `v` tipped `pitch` degrees front up, then turned `yaw` degrees to the right. */
export function orient(v: V3, pitch = 0, yaw = 0): V3 {
  const [p, q] = [pitch * DEG, yaw * DEG];
  const x = v[0] * Math.cos(p) - v[2] * Math.sin(p);
  const z = v[0] * Math.sin(p) + v[2] * Math.cos(p);
  return [x * Math.cos(q) - v[1] * Math.sin(q), x * Math.sin(q) + v[1] * Math.cos(q), z];
}

/** Two unit vectors across `n`. */
function across(n: V3): [V3, V3] {
  const a = unit(n);
  const u = unit(cross(Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], a));
  return [u, cross(a, u)];
}

/** `v` turned `deg` degrees around `axis`. */
function spun(v: V3, axis: V3, deg: number): V3 {
  const [k, g] = [unit(axis), deg * DEG];
  return add(add(mul(v, Math.cos(g)), mul(cross(k, v), Math.sin(g))), mul(k, dot(k, v) * (1 - Math.cos(g))));
}

/** [t, radius] pairs along an axis. */
export type Profile = readonly (readonly [number, number])[];

/** Catmull-Rom between `b` and `c`. */
const flow = (a: number, b: number, c: number, d: number, f: number): number =>
  0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);

/** `n` rings along a profile. */
function sweep(profile: Profile, n: number, sharp = false): [number, number][] {
  const last = profile.length - 1;
  return Array.from({ length: n }, (_, i): [number, number] => {
    const x = (i / (n - 1)) * last;
    const k = Math.min(Math.floor(x), last - 1);
    const [a, b, c, d] = [profile[Math.max(0, k - 1)]!, profile[k]!, profile[k + 1]!, profile[Math.min(last, k + 2)]!];
    const f = x - k;
    return [b[0] + (c[0] - b[0]) * f, Math.max(0, sharp ? b[1] + (c[1] - b[1]) * f : flow(a[1], b[1], c[1], d[1], f))];
  });
}

/** The point `t` (0..1) along a smooth path through `pts`. */
export function along(pts: readonly V3[], t: number): V3 {
  const last = pts.length - 1;
  const x = t * last;
  const k = Math.min(Math.floor(x), last - 1);
  const [a, b, c, d] = [pts[Math.max(0, k - 1)]!, pts[k]!, pts[k + 1]!, pts[Math.min(last, k + 2)]!];
  const at = (i: 0 | 1 | 2): number => flow(a[i], b[i], c[i], d[i], x - k);
  return [at(0), at(1), at(2)];
}

/** The ellipse that columns `m` (2D images of 3D radii) sweep: radii, angle and its matrix. */
function conic(m: P2[]): { rx: number; ry: number; rotate: number; a: number; b: number; c: number } {
  let [a, b, c] = [0, 0, 0];
  for (const [x, y] of m) {
    a += x * x;
    b += x * y;
    c += y * y;
  }
  const t = (a + c) / 2;
  const d = Math.hypot((a - c) / 2, b);
  return { rx: Math.sqrt(t + d), ry: Math.sqrt(Math.max(t - d, 1e-6)), rotate: r3((Math.atan2(2 * b, a - c) * 90) / Math.PI), a, b, c };
}

const hex = (c: string): number[] | null => (/^#[0-9a-f]{6}$/i.test(c) ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : null);
/** A flat colour between `f`'s dark (0) and light (1) tone. */
export function tone(f: Fill, t: number): PaintColor {
  if (typeof f === 'string') return f;
  const [hi, lo] = [hex(f[0]), hex(f[1])];
  const k = Math.max(0, Math.min(1, t));
  if (!hi || !lo) return k > 0.55 ? f[0] : f[1];
  return `#${hi.map((h, i) => Math.round(lo[i]! + (h - lo[i]!) * k).toString(16).padStart(2, '0')).join('')}`;
}

const isTones = (f: Fill | Paint): f is Tones => Array.isArray(f);

export interface Blob {
  at: V3;
  r: V3 | number;
  pitch?: number;
  yaw?: number;
  /** Its own fill inside a mass. */
  fill?: Fill;
}
interface Opt {
  part?: string;
  /** Paint order: see `onto`. */
  near?: number;
}
const named = (o: Opt): { part?: string } => (o.part ? { part: o.part } : {});

/** One camera on a model, turned `yaw`: draw into it, then `shapes()`. */
export class View {
  readonly c: number;
  readonly s: number;
  /** Outline colour. */
  readonly ink: PaintColor;
  private readonly ground: number;
  private items: { near: number; shapes: Shape[] }[] = [];

  constructor(yaw: number, ground = GROUND, ink: PaintColor = INK) {
    this.c = Math.cos(yaw);
    this.s = Math.sin(yaw);
    this.ground = ground;
    this.ink = ink;
  }

  /** Screen offset of a model-space vector. */
  dir(d: V3): P2 {
    const wx = d[0] * this.c - d[1] * this.s;
    const wy = d[0] * this.s + d[1] * this.c;
    return [wx, wy * SIN - d[2] * COS];
  }
  /** Screen point of a model-space point. */
  at(p: V3): P2 {
    const [x, y] = this.dir(p);
    return p2(x, this.ground + y);
  }
  /** How near the camera a point is: parts paint from low to high. */
  near(p: V3): number {
    return (p[0] * this.s + p[1] * this.c) * COS + p[2] * SIN;
  }
  /** Above 0 when a model-space normal faces the camera. */
  sees(n: V3): number {
    return this.near(unit(n));
  }
  /** Paint order for something on the surface of a part painted at `host`, facing `n`: just above it, or just under it when it faces away. */
  onto(host: number, n: V3, k = 1): number {
    return host + (this.sees(n) >= 0 ? 1 : -1) * k * 1e-4;
  }
  private lit(n: V3): number {
    const [x, y] = [n[0] * this.c - n[1] * this.s, n[0] * this.s + n[1] * this.c];
    return Math.max(0, dot(unit([x, y, n[2]]), LIGHT));
  }
  /** Shapes already in screen space (a bolt, a flash), painted at `near`. */
  paint(near: number, shapes: Shape[]): number {
    if (shapes.length) this.items.push({ near, shapes });
    return near;
  }
  shapes(): Shape[] {
    return this.items
      .map((it, i) => ({ ...it, i }))
      .sort((a, b) => a.near - b.near || a.i - b.i)
      .flatMap((it) => it.shapes);
  }

  private oval(b: Blob): { x: number; y: number; rx: number; ry: number; rotate: number } {
    const r = typeof b.r === 'number' ? [b.r, b.r, b.r] : b.r;
    const k = conic(([[r[0]!, 0, 0], [0, r[1]!, 0], [0, 0, r[2]!]] as V3[]).map((a) => this.dir(orient(a, b.pitch, b.yaw))));
    const [x, y] = this.at(b.at);
    return { x, y, rx: pos(k.rx), ry: pos(k.ry), rotate: k.rotate };
  }

  /** Round masses (a body, a head) under one outline and one light. Returns its paint order. */
  mass(blobs: Blob[], fill: Fill, o: Opt & { outline?: boolean } = {}): number {
    const ovals = blobs.map((b) => ({ b, e: this.oval(b), near: this.near(b.at) }));
    const ext = (e: { rx: number; ry: number }) => Math.max(e.rx, e.ry);
    const x0 = Math.min(...ovals.map(({ e }) => e.x - ext(e)));
    const x1 = Math.max(...ovals.map(({ e }) => e.x + ext(e)));
    const y0 = Math.min(...ovals.map(({ e }) => e.y - ext(e)));
    const y1 = Math.max(...ovals.map(({ e }) => e.y + ext(e)));
    const light = (f: Fill): Paint =>
      typeof f === 'string' ? f : radialGradient(r3(x0 + (x1 - x0) * 0.32), r3(y0 + (y1 - y0) * 0.26), pos(Math.max(x1 - x0, y1 - y0) * 0.8), [f[0], f[1]]);
    const near = o.near ?? ovals.reduce((s, x) => s + x.near, 0) / ovals.length;
    return this.paint(near, [
      ...(o.outline === false ? [] : ovals.map(({ e }): Shape => ({ ...named(o), shape: 'ellipse', ...e, rx: pos(e.rx + OUT), ry: pos(e.ry + OUT), fill: this.ink }))),
      ...[...ovals].sort((a, b) => a.near - b.near).map(({ b, e }): Shape => ({ ...named(o), shape: 'ellipse', ...e, fill: light(b.fill ?? fill) })),
    ]);
  }

  /** Light to dark across a stroke from A to B, `r` wide each side. */
  private shaded(A: P2, B: P2, r: number, f: Fill): Paint {
    if (typeof f === 'string') return f;
    let [px, py] = [A[1] - B[1], B[0] - A[0]];
    const l = Math.hypot(px, py);
    if (l < 1e-3) return f[0];
    [px, py] = [px / l, py / l];
    if (px + py > 0) [px, py] = [-px, -py];
    const [mx, my] = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    return linearGradient(p2(mx + px * r, my + py * r), p2(mx - px * r, my - py * r), [f[0], f[1]]);
  }

  /** A rounded limb or pole from a to b. */
  limb(a: V3, b: V3, r: number, fill: Fill, o: Opt & { outline?: boolean } = {}): number {
    const [A, B] = [this.at(a), this.at(b)];
    return this.paint(o.near ?? this.near(mid(a, b)), [
      ...(o.outline === false ? [] : [{ ...named(o), shape: 'line', from: A, to: B, stroke: this.ink, width: pos(2 * r + 2 * OUT) } as Shape]),
      { ...named(o), shape: 'line', from: A, to: B, stroke: this.shaded(A, B, r, fill), width: pos(2 * r) },
    ]);
  }

  /** A plain stroke from a to b. */
  line(a: V3, b: V3, stroke: Paint, width: number, o: Opt = {}): number {
    return this.paint(o.near ?? this.near(mid(a, b)), [{ ...named(o), shape: 'line', from: this.at(a), to: this.at(b), stroke, width: pos(width) }]);
  }

  /** A smooth stroke through 3+ points. */
  curve(pts: V3[], stroke: Paint, width: number, o: Opt = {}): number {
    const P = pts.map((p) => this.at(p));
    const segs = P.slice(1, -1).map((cp, i) => ({ cp1: cp, to: i === P.length - 3 ? P[P.length - 1]! : p2((cp[0] + P[i + 2]![0]) / 2, (cp[1] + P[i + 2]![1]) / 2) }));
    return this.paint(o.near ?? this.near(pts[Math.floor(pts.length / 2)]!), [{ ...named(o), shape: 'curve', start: P[0]!, segments: segs, stroke, width: pos(width) }]);
  }

  /** A flat circle facing `n`; seen from one side unless `both`. */
  disc(at: V3, n: V3, r: number, fill: Paint, o: Opt & { stroke?: Paint; width?: number; both?: boolean } = {}): number {
    if (!o.both && this.sees(n) < 0.04) return this.near(at);
    const [u, w] = across(n);
    const k = conic([this.dir(mul(u, r)), this.dir(mul(w, r))]);
    const [x, y] = this.at(at);
    return this.paint(o.near ?? this.near(at), [{ ...named(o), shape: 'ellipse', x, y, rx: pos(k.rx), ry: pos(k.ry), rotate: k.rotate, fill, ...(o.stroke ? { stroke: o.stroke, width: pos(o.width ?? 0.018) } : {}) }]);
  }

  /** A soft glow `r` wide on screen. */
  glow(at: V3, r: number, color: `#${string}`, o: Opt = {}): number {
    const [x, y] = this.at(at);
    return this.paint(o.near ?? this.near(at), [{ ...named(o), shape: 'circle', x, y, r: pos(r), fill: radialGradient(x, y, pos(r), [`${color}cc`, `${color}00`]) }]);
  }

  /** A box `half` its size each way, lit face by face. */
  box(at: V3, half: V3, fill: Fill, o: Opt & { pitch?: number; yaw?: number; round?: boolean } = {}): number {
    const ax = ([[half[0], 0, 0], [0, half[1], 0], [0, 0, half[2]]] as V3[]).map((a) => orient(a, o.pitch, o.yaw));
    const faces: Shape[] = [];
    for (let i = 0; i < 3; i++) {
      for (const sg of [1, -1]) {
        const n = mul(ax[i]!, sg);
        if (this.sees(n) < 0.01) continue;
        const [j, k] = [ax[(i + 1) % 3]!, ax[(i + 2) % 3]!];
        const c = add(at, n);
        const points = ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as const).map(([p, q]) => this.at(add(c, add(mul(j, p), mul(k, q)))));
        faces.push({ ...named(o), shape: 'poly', points, fill: tone(fill, this.lit(n) * 1.15), stroke: this.ink, width: 0.018 });
      }
    }
    return this.paint(o.near ?? this.near(at), faces);
  }

  /** A cylinder from a to b (wheels, barrels, boilers); `cap` paints the end facing the camera. */
  cyl(a: V3, b: V3, r: number, fill: Fill, o: Opt & { cap?: Paint; edges?: boolean } = {}): number {
    const n = unit(sub(b, a));
    const [u, w] = across(n);
    const k = conic([this.dir(mul(u, r)), this.dir(mul(w, r))]);
    const [A, B] = [this.at(a), this.at(b)];
    const [F, N] = this.sees(n) >= 0 ? [A, B] : [B, A];
    const end = (P: P2, f: Paint): Shape => ({ ...named(o), shape: 'ellipse', x: P[0], y: P[1], rx: pos(k.rx), ry: pos(k.ry), rotate: k.rotate, fill: f, stroke: this.ink, width: 0.018 });
    const shapes: Shape[] = [end(F, tone(fill, 0.15))];
    let [px, py] = [A[1] - B[1], B[0] - A[0]];
    const l = Math.hypot(px, py);
    if (l > 1e-3) {
      [px, py] = [px / l, py / l];
      const hw = Math.sqrt(k.a * px * px + 2 * k.b * px * py + k.c * py * py);
      const side: P2[] = [p2(A[0] + px * hw, A[1] + py * hw), p2(B[0] + px * hw, B[1] + py * hw), p2(B[0] - px * hw, B[1] - py * hw), p2(A[0] - px * hw, A[1] - py * hw)];
      shapes.push({ ...named(o), shape: 'poly', points: side, fill: this.shaded(A, B, hw, fill) });
      if (o.edges !== false) {
        shapes.push(
          { ...named(o), shape: 'line', from: side[0]!, to: side[1]!, stroke: this.ink, width: 0.018 },
          { ...named(o), shape: 'line', from: side[3]!, to: side[2]!, stroke: this.ink, width: 0.018 },
        );
      }
    }
    shapes.push(end(N, o.cap ?? tone(fill, 0.85)));
    return this.paint(o.near ?? this.near(mid(a, b)), shapes);
  }

  /** A flat polygon (a wing, a fin, a blade); seen from one side unless `both`. Its corners wind to face `out` when given, else by their order. */
  face(corners: V3[], fill: Fill, o: Opt & { both?: boolean; out?: V3; stroke?: Paint; width?: number } = {}): number {
    const wound = cross(sub(corners[1]!, corners[0]!), sub(corners[2]!, corners[0]!));
    const pts = o.out && dot(wound, o.out) < 0 ? [...corners].reverse() : corners;
    const n = cross(sub(pts[1]!, pts[0]!), sub(pts[2]!, pts[0]!));
    const seen = this.sees(n);
    if (!o.both && seen < 0.02) return this.near(pts[0]!);
    const c = mul(pts.reduce((s, p) => add(s, p), [0, 0, 0] as V3), 1 / pts.length);
    return this.paint(o.near ?? this.near(c), [
      { ...named(o), shape: 'poly', points: pts.map((p) => this.at(p)), fill: tone(fill, this.lit(seen < 0 ? mul(n, -1) : n) * 1.15), stroke: o.stroke ?? this.ink, width: pos(o.width ?? 0.018) },
    ]);
  }

  /** A track moving `part` in model space: `move` offsets it (x forward, z up), `pitch` tips its front up, `roll` leans it right (degrees). */
  track(part: string, period: number, keys: readonly { t: number; move?: V3; pitch?: number; roll?: number; scale?: number; stretch?: number; alpha?: number }[]): Track {
    return {
      part,
      period: r3(Math.max(0.1, period)),
      keys: keys.map((k): Keyframe => {
        const [dx, dy] = k.move ? this.dir(k.move) : [0, 0];
        const turn = k.pitch !== undefined || k.roll !== undefined ? r3(-(k.pitch ?? 0) * this.c + (k.roll ?? 0) * this.s) : undefined;
        return {
          t: k.t,
          ...(k.move ? { dx: r3(clamp(dx)), dy: r3(clamp(dy)) } : {}),
          ...(turn !== undefined ? { rotate: turn } : {}),
          ...(k.scale !== undefined ? { scale: k.scale } : {}),
          ...(k.stretch !== undefined ? { stretch: k.stretch } : {}),
          ...(k.alpha !== undefined ? { alpha: k.alpha } : {}),
        };
      }),
    };
  }

  /** The outline on screen of a `lathe` body: down one side, back up the other. */
  outline(base: V3, axis: V3, profile: Profile, o: { flat?: number; sharp?: boolean } = {}): P2[] {
    const [u, w] = across(axis);
    const [U, W, A] = [this.dir(u), this.dir(mul(w, o.flat ?? 1)), this.dir(axis)];
    const len = Math.hypot(A[0], A[1]);
    const s: P2 = len > 1e-3 ? [A[0] / len, A[1] / len] : [0, 1];
    const along = (m: P2): number => m[0] * s[0] + m[1] * s[1];
    const over = (m: P2): number => m[1] * s[0] - m[0] * s[1];
    const a = Math.sqrt(Math.max(along(U) ** 2 + along(W) ** 2, 1e-6));
    const shear = (along(U) * over(U) + along(W) * over(W)) / a;
    const half = Math.sqrt(Math.max(over(U) ** 2 + over(W) ** 2 - shear ** 2, 0));
    const rings = sweep(profile, 40, o.sharp).map(([t, r]) => ({ x: t * len, r }));
    const lo = Math.min(...rings.map((g) => g.x - a * g.r));
    const hi = Math.max(...rings.map((g) => g.x + a * g.r));
    const gap = (2 * len) / rings.length;
    const O = this.at(base);
    const sides: [P2[], P2[]] = [[], []];
    for (let i = 0; i < 12; i++) {
      const x = lo + (hi - lo) * (0.5 - 0.5 * Math.cos(Math.PI * (0.03 + 0.94 * (i / 11))));
      let [p, q] = [Infinity, -Infinity];
      for (const g of rings) {
        const d = (x - g.x) / Math.max(a * g.r, gap, 1e-4);
        if (Math.abs(d) > 1) continue;
        const [m, h] = [shear * d * g.r, half * g.r * Math.sqrt(1 - d * d)];
        p = Math.min(p, m - h);
        q = Math.max(q, m + h);
      }
      if (p > q) continue;
      sides[0].push(p2(O[0] + s[0] * x - s[1] * p, O[1] + s[1] * x + s[0] * p));
      sides[1].push(p2(O[0] + s[0] * x - s[1] * q, O[1] + s[1] * x + s[0] * q));
    }
    return [...sides[0], ...sides[1].reverse()];
  }

  /**
   * A body turned on a lathe (a bell, a tent, a bowl, a beak): `profile` lists [t, radius] from `base` (t = 0) to
   * `base + axis` (t = 1), smoothed unless `sharp`. `flat` squashes it across its up side. One shape.
   */
  lathe(base: V3, axis: V3, profile: Profile, fill: Fill, o: Opt & { flat?: number; sharp?: boolean; stroke?: Paint | false; width?: number } = {}): number {
    const points = this.outline(base, axis, profile, o);
    const edge = o.stroke === false ? {} : { stroke: o.stroke ?? this.ink, width: pos(o.width ?? 0.03) };
    return this.paint(o.near ?? this.near(add(base, mul(axis, 0.5))), [{ ...named(o), shape: 'poly', points, fill: this.rounded(points, fill), ...edge }]);
  }

  /** Lengthwise panels on a `lathe` body, cycling through `fills` (null leaves the body bare): tent stripes, a melon's ribs. */
  gores(base: V3, axis: V3, profile: Profile, n: number, fills: readonly (Fill | null)[], o: Opt & { flat?: number; sharp?: boolean; from?: number; to?: number; turn?: number; stroke?: Paint } = {}): void {
    const [u, w] = across(axis);
    const rings = sweep(profile, 40, o.sharp).filter(([t]) => t >= (o.from ?? -9) && t <= (o.to ?? 9));
    const cut = Array.from({ length: 8 }, (_, i) => Math.round((i * (rings.length - 1)) / 7));
    const spoke = (g: number): V3 => add(mul(u, Math.cos(g)), mul(w, Math.sin(g) * (o.flat ?? 1)));
    const len = Math.hypot(...axis);
    for (let i = 0; i < n; i++) {
      const fill = fills[i % fills.length];
      if (!fill) continue;
      const g = (o.turn ?? 0) + (i / n) * Math.PI * 2;
      const [g0, g1] = [g - Math.PI / n, g + Math.PI / n];
      const out = (k: number): V3 => {
        const [b, c] = [rings[Math.max(0, k - 1)]!, rings[Math.min(rings.length - 1, k + 1)]!];
        return unit(sub(mul(spoke(g), (c[0] - b[0]) * len), mul(unit(axis), c[1] - b[1])));
      };
      const seen = cut.filter((k) => this.sees(out(k)) > 0.01);
      if (seen.length < 2) continue;
      const on = (k: number, h: number): P2 => this.at(add(add(base, mul(axis, rings[k]![0])), mul(spoke(h), rings[k]![1])));
      const points = [...seen.map((k) => on(k, g0)), ...[...seen].reverse().map((k) => on(k, g1))];
      this.paint(o.near ?? this.near(base), [{ ...named(o), shape: 'poly', points, fill: tone(fill, this.lit(out(seen[seen.length >> 1]!)) * 1.15), ...(o.stroke ? { stroke: o.stroke, width: 0.012 } : {}) }]);
    }
  }

  /** The half of a circle facing `n` that the camera sees, or the `far` one: a band around a round body, a planet's ring. `rim`: with an outline, that wide in all. */
  hoop(at: V3, n: V3, r: number, stroke: Paint, width: number, o: Opt & { flat?: number; far?: boolean; rim?: number } = {}): number {
    const [u, w] = across(n);
    const mid = Math.atan2(this.near(w), this.near(u)) + (o.far ? Math.PI : 0);
    const pts = Array.from({ length: 8 }, (_, i): V3 => {
      const g = mid + (i / 7 - 0.5) * Math.PI;
      return add(at, add(mul(u, r * Math.cos(g)), mul(w, r * (o.flat ?? 1) * Math.sin(g))));
    });
    const on = { ...o, near: o.near ?? this.near(at) };
    if (o.rim) this.curve(pts, this.ink, o.rim, on);
    return this.curve(pts, stroke, width, on);
  }

  /** A tapering tube through `pts`, `radii` wide along the way (a neck, a tail, a tentacle, a scarf), with round ends. One shape. */
  tube(pts: readonly V3[], radii: readonly number[], fill: Fill | Paint, o: Opt & { stroke?: Paint | false; width?: number } = {}): number {
    // 24 points at most: a stout limb needs them for its round ends, a long one for its bends
    const stout = Math.max(...radii) * 3.4 > Math.hypot(...sub(pts[pts.length - 1]!, pts[0]!));
    const N = stout ? 6 : 10;
    const cap = stout ? [[0.94, 0.26], [0.72, 0.5], [0.34, 0.64]] as const : [[0.56, 0.58]] as const;
    const P = Array.from({ length: N }, (_, i) => this.at(along(pts, i / (N - 1))));
    const sides: [P2[], P2[]] = [[], []];
    P.forEach((p, i) => {
      const [b, c] = [P[Math.max(0, i - 1)]!, P[Math.min(N - 1, i + 1)]!];
      const l = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
      const [tx, ty] = [(c[0] - b[0]) / l, (c[1] - b[1]) / l];
      const f = (i / (N - 1)) * (radii.length - 1);
      const k = Math.min(Math.floor(f), radii.length - 2);
      const r = radii[k]! + (radii[k + 1]! - radii[k]!) * (f - k);
      const put = (wide: number, on: number): void => sides.forEach((side, k) => side.push(p2(p[0] + (k ? ty : -ty) * wide * r + tx * on * r, p[1] + (k ? -tx : tx) * wide * r + ty * on * r)));
      if (i === 0) for (const [wide, on] of [...cap].reverse()) put(wide, -on);
      put(1, 0);
      if (i === N - 1) for (const [wide, on] of cap) put(wide, on);
    });
    const points = [...sides[0], ...sides[1].reverse()];
    const edge = o.stroke === false ? {} : { stroke: o.stroke ?? this.ink, width: pos(o.width ?? 0.03) };
    return this.paint(o.near ?? this.near(along(pts, 0.5)), [{ ...named(o), shape: 'poly', points, fill: this.rounded(points, fill), ...edge }]);
  }

  /** A flat pointed blade from `a` to `b` in the plane facing `n` (a feather, a petal, a leaf, a fin), widest at `at` and bowed by `bend`. */
  blade(a: V3, b: V3, w: number, n: V3, fill: Fill, o: Opt & { at?: number; bend?: V3; stroke?: Paint | false; width?: number; vein?: Paint } = {}): number {
    const side = unit(cross(n, sub(b, a)));
    const e = Math.log(0.5) / Math.log(o.at ?? 0.5);
    const spine = (t: number): V3 => add(add(a, mul(sub(b, a), t)), mul(o.bend ?? [0, 0, 0], Math.sin(Math.PI * t)));
    const edge = (k: number): V3[] => [1, 2, 3, 4, 5].map((i) => add(spine(i / 6), mul(side, k * w * Math.sin(Math.PI * (i / 6) ** e))));
    const points = [a, ...edge(1), b, ...edge(-1).reverse()].map((p) => this.at(p));
    const lit = this.lit(this.sees(n) < 0 ? mul(n, -1) : n);
    const line = o.stroke === false ? {} : { stroke: o.stroke ?? this.ink, width: pos(o.width ?? 0.022) };
    return this.paint(o.near ?? this.near(spine(0.5)), [
      { ...named(o), shape: 'poly', points, fill: tone(fill, 0.2 + lit * 0.85), ...line },
      ...(o.vein ? [{ ...named(o), shape: 'line', from: this.at(spine(0.08)), to: this.at(spine(0.8)), stroke: o.vein, width: 0.014 } as Shape] : []),
    ]);
  }

  /** A glass globe: a tint, a rim and a highlight, over what is inside it. */
  glass(at: V3, r: V3 | number, o: Opt & { tint?: `#${string}`; rim?: Paint } = {}): number {
    const e = this.oval({ at, r });
    const near = o.near ?? this.near(at) + 0.5;
    const k = Math.min(e.rx, e.ry);
    return this.paint(near, [
      { ...named(o), shape: 'ellipse', ...e, fill: radialGradient(r3(e.x - k * 0.3), r3(e.y - k * 0.4), pos(k * 1.5), ['#ffffff30', o.tint ?? '#7fd6ee70']), stroke: o.rim ?? '#e9fbff', width: 0.022 },
      { ...named(o), shape: 'ellipse', x: r3(e.x - e.rx * 0.42), y: r3(e.y - e.ry * 0.5), rx: pos(k * 0.24), ry: pos(k * 0.12), rotate: -38, fill: '#ffffffd0' },
    ]);
  }

  /** An eye on the part painted at `host`, looking along `n`. */
  eye(host: number, at: V3, n: V3, r: number, o: { part?: string; white?: Paint; iris?: Paint } = {}): void {
    if (this.sees(n) < 0.04) return;
    const p = o.part ? { part: o.part } : {};
    this.disc(at, n, r, o.white ?? WHITE, { ...p, near: this.onto(host, n, 1), stroke: this.ink, width: r * 0.25 });
    this.disc(add(at, mul(unit(n), r * 0.12)), n, r * 0.6, o.iris ?? this.ink, { ...p, near: this.onto(host, n, 2) });
    if (r > 0.05) this.disc(add(at, [0, 0, r * 0.3]), n, r * 0.22, WHITE, { ...p, near: this.onto(host, n, 3) });
  }

  /** Light and dark across a silhouette: from the top left on a round one, across a long one. */
  private rounded(points: P2[], f: Fill | Paint): Paint {
    if (!isTones(f)) return f;
    const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return radialGradient(r3(x0 + (x1 - x0) * 0.32), r3(y0 + (y1 - y0) * 0.26), pos(Math.max(x1 - x0, y1 - y0) * 0.8), [f[0], f[1]]);
  }

  /** The centre a part turns about: the middle of the box around its shapes. */
  private centre(part: string): P2 | undefined {
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    const fit = (x: number, y: number, dx = 0, dy = 0): void => {
      box[0] = Math.min(box[0]!, x - dx);
      box[1] = Math.min(box[1]!, y - dy);
      box[2] = Math.max(box[2]!, x + dx);
      box[3] = Math.max(box[3]!, y + dy);
    };
    for (const s of this.items.flatMap((it) => it.shapes)) {
      if (s.part !== part) continue;
      if (s.shape === 'poly') s.points.forEach(([x, y]) => fit(x, y));
      else if (s.shape === 'line') [s.from, s.to].forEach(([x, y]) => fit(x, y));
      else if (s.shape === 'curve') [s.start, ...s.segments.flatMap((g) => [g.cp1, g.to, ...(g.cp2 ? [g.cp2] : [])])].forEach(([x, y]) => fit(x, y));
      else if (s.shape === 'circle') fit(s.x, s.y, s.r, s.r);
      else if (s.shape === 'ellipse') {
        const g = (s.rotate ?? 0) * DEG;
        fit(s.x, s.y, Math.hypot(s.rx * Math.cos(g), s.ry * Math.sin(g)), Math.hypot(s.rx * Math.sin(g), s.ry * Math.cos(g)));
      }
    }
    return box[0] === Infinity ? undefined : [(box[0]! + box[2]!) / 2, (box[1]! + box[3]!) / 2];
  }

  /**
   * `part` leaning (degrees clockwise on screen), squashing and moving while `pivot` stays put: a plant on its feet, a
   * tail on its root. `on` is the lean and squash about the ground of whatever carries it. Draw the part first.
   */
  dance(part: string, pivot: V3, period: number, keys: readonly { t: number; turn?: number; stretch?: number; on?: { turn: number; stretch: number }; move?: V3; alpha?: number }[]): Track {
    const p = this.at(pivot);
    const c = this.centre(part) ?? p;
    const foot = this.at([0, 0, 0]);
    const lean = ([x, y]: P2, turn: number, s: number): P2 => {
      const [g, a, b] = [turn * DEG, x / s, y * s];
      return [a * Math.cos(g) - b * Math.sin(g) - x, a * Math.sin(g) + b * Math.cos(g) - y];
    };
    return {
      part,
      period: r3(Math.max(0.1, period)),
      keys: keys.map((k): Keyframe => {
        const s = k.stretch ?? 1;
        const [mx, my] = k.move ? this.dir(k.move) : [0, 0];
        const [ox, oy] = lean([c[0] - p[0], c[1] - p[1]], k.turn ?? 0, s);
        const [bx, by] = k.on ? lean([p[0] - foot[0], p[1] - foot[1]], k.on.turn, k.on.stretch) : [0, 0];
        return {
          t: r3(k.t),
          dx: r3(clamp(ox + bx + mx)),
          dy: r3(clamp(oy + by + my)),
          rotate: r3(k.turn ?? 0),
          stretch: r3(s),
          ...(k.alpha !== undefined ? { alpha: k.alpha } : {}),
        };
      }),
    };
  }

  /** `part` turning about `pivot` around `axis` (right-handed, degrees at each [t, degrees] key), as its `tip` would: a wing on its shoulder, a lid on its hinge. Draw the part first. */
  swivel(part: string, pivot: V3, tip: V3, axis: V3, period: number, turns: readonly (readonly [number, number])[]): Track {
    const c = this.centre(part);
    const p = this.at(pivot);
    const arm = sub(tip, pivot);
    const from = this.dir(arm);
    const rest = Math.hypot(from[0], from[1]);
    const fine = turns.flatMap(([t, d], i): [number, number][] => {
      const last = turns[i - 1];
      return last && Math.abs(d - last[1]) > 28 && turns.length < 7 ? [[(t + last[0]) / 2, (d + last[1]) / 2], [t, d]] : [[t, d]];
    });
    let before = 0;
    return {
      part,
      period: r3(Math.max(0.1, period)),
      keys: fine.map(([t, d]): Keyframe => {
        const to = this.dir(spun(arm, axis, d));
        if (!c || rest < 0.12) return { t: r3(t), dx: r3(clamp((to[0] - from[0]) / 2)), dy: r3(clamp((to[1] - from[1]) / 2)) };
        let g = (Math.atan2(to[1], to[0]) - Math.atan2(from[1], from[0])) / DEG;
        g -= Math.round((g - before) / 360) * 360;
        before = g;
        const k = Math.max(0.35, Math.min(1.7, Math.hypot(to[0], to[1]) / rest));
        const [x, y] = [c[0] - p[0], c[1] - p[1]];
        const [cs, sn] = [Math.cos(g * DEG) * k, Math.sin(g * DEG) * k];
        return { t: r3(t), dx: r3(clamp(x * cs - y * sn - x)), dy: r3(clamp(x * sn + y * cs - y)), rotate: r3(g), scale: r3(k) };
      }),
    };
  }
}

function drawn(v: View, draw: (v: View) => Clips): Drawing {
  const anim = draw(v);
  const parts = v.shapes();
  const names = new Set(parts.map((p) => p.part));
  const keep = (ts?: readonly Track[]) => ts?.filter((t) => names.has(t.part));
  return { parts, anim: { idle: keep(anim.idle), move: keep(anim.move), attack: keep(anim.attack), death: keep(anim.death) } };
}

/** The two ways to draw, outlined in `ink`. */
export const pens = (ink?: PaintColor) => ({
  /** A '3/4' sprite drawn by `draw` once per facing; it returns that facing's clips. Tracks of parts a facing hides are dropped. */
  model(draw: (v: View) => Clips, scale?: number): ThreeQuarterSprite {
    const one = (f: Facing): Drawing => drawn(new View(YAW[f], GROUND, ink), draw);
    return { view: '3/4', ...(scale ? { scale } : {}), facings: { s: one('s'), se: one('se'), e: one('e'), ne: one('ne'), n: one('n') } };
  },
  /** A building drawn by `draw` in building space, seen from the south by the units' camera, and shrunk to its footprint if it pokes out. */
  picture(draw: (v: View) => Clips): Picture {
    const art = drawn(new View(0, BUILDING_GROUND, ink), draw);
    const reach = spriteReach(art);
    return reach > 1 ? { ...art, scale: Math.floor(100 / reach) / 100 } : art;
  },
});
export const { model, picture } = pens();

// --- bodies ------------------------------------------------------------------------------

export interface Beast {
  fur: Fill;
  at?: V3;
  s?: number;
  /** Height of the hips, half the way from rump to chest, and the trunk's half width. */
  hip?: number;
  len?: number;
  girth?: number;
  /** Size of the chest and the rump against the trunk (default 1.1 and 1). */
  chest?: number;
  rump?: number;
  belly?: Fill;
  legs?: Fill;
  /** Leg radius. */
  leg?: number;
  paws?: Fill;
  /** The head's place from the chest, and the neck's radius (0: none). */
  neck?: V3;
  neckR?: number;
}
export interface BeastFrame { s: number; body: number; back: V3; rump: V3; chest: V3; head: V3; paws: readonly [V3, V3] }
/** A body on four legs, without its head. Parts: `body`, and the diagonal pairs `legs-a` and `legs-b`. */
export function beast(v: View, o: Beast): BeastFrame {
  const { s = 1, hip = 0.62, len = 0.46, girth = 0.3, chest = 1.1, rump = 1, leg = 0.085, neck = [0.34, 0, 0.34], neckR = 0.17 } = o;
  const P = (x: number, y: number, z: number): V3 => add(o.at ?? [0, 0, 0], [x * s, y * s, z * s]);
  const z = hip + girth * 0.35;
  const [c, r]: [V3, V3] = [P(len, 0, z + girth * 0.08), P(-len, 0, z)];
  const head = add(c, mul(neck, s));
  for (const [x, y, part] of [[1, 1, 'legs-a'], [1, -1, 'legs-b'], [-1, -1, 'legs-a'], [-1, 1, 'legs-b']] as const) {
    const w = girth * 0.62 * y;
    const [top, knee, foot] = x > 0 ? [P(len, w, hip), P(len + 0.02, w * 1.04, hip * 0.52), P(len + 0.02, w * 1.05, leg * 0.8)] : [P(-len, w, hip), P(-len - 0.08, w * 1.05, hip * 0.48), P(-len + 0.02, w * 1.05, leg * 0.8)];
    const near = v.near(mid(top, foot));
    v.tube([top, knee, foot], [leg * 1.45 * s, leg * 0.92 * s, leg * 0.8 * s], o.legs ?? o.fur, { part, near });
    v.mass([{ at: add(foot, [leg * 0.5 * s, 0, 0]), r: [leg * 1.5 * s, leg * 1.15 * s, leg * 0.85 * s] }], o.paws ?? o.legs ?? o.fur, { part, near: near + 1e-3 });
  }
  if (neckR) v.tube([add(c, [-0.08 * s, 0, 0.02 * s]), add(c, mul(neck, 0.55 * s)), head], [girth * 0.9 * s, neckR * 1.15 * s, neckR * s], o.fur, { part: 'body', near: v.near(mid(c, head)) - 0.02 });
  const body = v.mass([
    { at: r, r: [girth * 1.12 * rump * s, girth * rump * s, girth * rump * s] },
    { at: P(0, 0, z - 0.01), r: [len * 1.05 * s, girth * 0.94 * s, girth * 0.92 * s] },
    { at: c, r: [girth * 1.05 * chest * s, girth * chest * s, girth * chest * s] },
    ...(o.belly ? [{ at: add(c, [girth * 0.42 * s, 0, -girth * 0.2 * s]), r: [girth * 0.72 * s, girth * 0.7 * s, girth * 0.82 * s] as V3, fill: o.belly }] : []),
  ], o.fur, { part: 'body' });
  return { s, body, back: P(0, 0, z + girth * 0.94), rump: add(r, [-girth * rump * s, 0, girth * 0.35 * s]), chest: c, head, paws: [P(len + 0.02, girth * 0.65, leg * 0.8), P(len + 0.02, -girth * 0.65, leg * 0.8)] };
}

export interface Folk {
  skin: Fill;
  at?: V3;
  s?: number;
  /** Height of the hips. */
  hip?: number;
  /** 0 stands straight, 1 leans far forward. */
  hunch?: number;
  /** Width of the shoulders and chest (default 1); the belly against it. */
  bulk?: number;
  belly?: number;
  torso?: Fill;
  /** Null leaves them off: it sits in something. */
  legs?: Fill | null;
  feet?: Fill;
  hands?: Fill;
  /** Arm length and thickness (default 1). */
  reach?: number;
  arm?: number;
  /** Where the hands are, from the chest: right, left. Default: hanging. */
  grip?: readonly [V3, V3];
}
export interface FolkFrame { s: number; body: number; hips: V3; chest: V3; head: V3; shoulders: readonly [V3, V3]; hands: readonly [V3, V3]; near: readonly [number, number] }
/** A body on two legs, without its head. Parts: `body`, `arm-r`, `arm-l`, `legs-a` (right) and `legs-b`. */
export function folk(v: View, o: Folk): FolkFrame {
  const { s = 1, hip = 0.6, hunch = 0, bulk = 1, belly = 0.95, reach = 1, arm = 1 } = o;
  const P = (x: number, y: number, z: number): V3 => add(o.at ?? [0, 0, 0], [x * s, y * s, z * s]);
  if (o.legs !== null) for (const [y, part] of [[1, 'legs-a'], [-1, 'legs-b']] as const) {
    const [top, knee, foot] = [P(-0.03, 0.17 * y * bulk, hip), P(0.07 + 0.05 * hunch, 0.2 * y * bulk, hip * 0.5), P(0, 0.2 * y * bulk, 0.08)];
    const near = v.near(mid(top, foot));
    v.tube([top, knee, foot], [0.17 * bulk * s, 0.125 * bulk * s, 0.11 * bulk * s], o.legs ?? o.skin, { part, near });
    v.mass([{ at: add(foot, [0.08 * s, 0, 0]), r: [0.19 * s, 0.125 * s, 0.085 * s] }], o.feet ?? o.legs ?? o.skin, { part, near: near + 1e-3 });
  }
  const hips = P(-0.02, 0, hip + 0.1);
  const chest = P(0.04 + 0.32 * hunch, 0, hip + 0.52 - 0.14 * hunch);
  const body = v.mass([
    { at: hips, r: [0.27 * bulk * belly * s, 0.31 * bulk * belly * s, 0.26 * s] },
    { at: mid(hips, chest), r: [0.29 * bulk * belly * s, 0.33 * bulk * belly * s, 0.3 * s] },
    { at: chest, r: [0.29 * bulk * s, 0.38 * bulk * s, 0.29 * s], pitch: -30 * hunch },
  ], o.torso ?? o.skin, { part: 'body' });
  const shoulders = ([1, -1] as const).map((y) => add(chest, [0.02 * s, 0.35 * bulk * y * s, 0.12 * s])) as [V3, V3];
  const hands = shoulders.map((sh, i) => o.grip ? add(chest, mul(o.grip[i]!, s)) : add(sh, [(0.14 + 0.14 * hunch) * s, (i ? -0.08 : 0.08) * s, -0.6 * reach * s])) as [V3, V3];
  const near = shoulders.map((sh, i) => {
    const part = i ? 'arm-l' : 'arm-r';
    const hand = hands[i]!;
    const y = i ? -1 : 1;
    const elbow = add(mid(sh, hand), [-0.08 * s, 0.09 * y * s, -0.05 * s]);
    const at = v.near(mid(sh, hand)) + 0.02;
    v.tube([sh, elbow, hand], [0.15 * bulk * arm * s, 0.115 * bulk * arm * s, 0.1 * bulk * arm * s], o.skin, { part, near: at });
    return v.mass([{ at: hand, r: 0.125 * bulk * arm * s }], o.hands ?? o.skin, { part, near: at + 1e-3 });
  }) as [number, number];
  return { s, body, hips, chest, head: add(chest, [(0.1 + 0.2 * hunch) * s, 0, (0.48 - 0.16 * hunch) * s]), shoulders, hands, near };
}

/** Degrees a head turns to face the camera by `share` of the way, so it still shows both eyes from the side. */
export function toward(v: View, share: number): number {
  const away = Math.atan2(v.c, v.s);
  return Math.abs(away) < 1.8 ? (away * share) / DEG : 0;
}
/** `p` turned with such a head. */
export const gaze = (v: View, p: V3, share = 0.45): V3 => orient(p, 0, toward(v, share));

/** The gloss on something round and `r` wide at `at`: upper left, wherever the camera stands. */
export function shine(v: View, near: number, at: V3, r: number, part = 'body'): void {
  const [x, y] = v.at(at);
  v.paint(near, [{ part, shape: 'ellipse', x: x - r * 0.42, y: y - r * 0.52, rx: r * 0.27, ry: r * 0.15, rotate: -36, fill: '#ffffff9c' }]);
}

export interface Visage {
  fur: Fill;
  s?: number;
  part?: string;
  /** Half sizes of the skull. */
  r?: V3;
  /** Fluff on the cheeks. */
  cheeks?: Fill;
  snout?: { len: number; r: number; drop?: number; fill?: Fill; nose?: Paint };
  ears?: { shape: 'point' | 'round'; len: number; w: number; /** How far they lean out and back. */ out?: number; back?: number; fill?: Fill; inner?: PaintColor };
  eyes?: { r: number; white?: Paint; iris?: Paint; /** Apart, up and forward. */ at?: V3; /** Lids that shut now and then (part `lids`), in this colour. */ lid?: PaintColor; /** Above 0 angry, below 0 worried. */ brow?: number };
}
export interface VisageFrame { near: number; s: number; at: (x: number, y: number, z: number) => V3; nose: V3; on: (n: V3, k: number) => number }
/** An animal's head at `H`, looking along +x: skull, snout, ears and eyes. `at` finds places on it, `on` paints over it. */
export function visage(v: View, H: V3, o: Visage): VisageFrame {
  const { s = 1, part = 'head', r = [0.25, 0.26, 0.24], snout, ears, eyes } = o;
  const at = (x: number, y: number, z: number): V3 => add(H, [x * s, y * s, z * s]);
  const R = (x: number, y: number, z: number): V3 => [x * s, y * s, z * s];
  const ear = (y: number): void => {
    if (!ears) return;
    const [out, back] = [ears.out ?? 0.3, ears.back ?? 0.2];
    const root = at(-0.04, y * r[1] * 0.62, r[2] * 0.7);
    const tip = add(root, R(-back * ears.len, y * out * ears.len, ears.len));
    const n: V3 = unit([1, y * 0.5, 0.25]);
    const near = v.near(mid(root, tip)) - 0.01;
    if (ears.shape === 'round') {
      const c = add(root, R(-back * ears.len * 0.6, y * out * ears.len * 0.8, ears.len * 0.5));
      const e = v.mass([{ at: c, r: R(ears.w * 0.5, ears.w, ears.len * 0.62) }], ears.fill ?? o.fur, { part, near });
      if (ears.inner) v.disc(add(c, mul(n, ears.w * 0.45 * s)), n, ears.w * 0.62 * s, ears.inner, { part, near: v.onto(e, n) });
      return;
    }
    v.blade(add(root, R(0, 0, -0.06)), tip, ears.w * s, n, ears.fill ?? o.fur, { part, at: 0.34, near });
    if (ears.inner && v.sees(n) > 0.04) v.blade(root, add(root, mul(sub(tip, root), 0.8)), ears.w * 0.55 * s, n, ears.inner, { part, at: 0.34, near: near + 1e-3, stroke: false });
  };
  ear(1);
  ear(-1);
  const nose = snout ? at(r[0] * 0.7 + snout.len, 0, -(snout.drop ?? 0.06)) : at(r[0], 0, -0.04);
  const near = v.mass([
    { at: H, r: R(...r) },
    ...(o.cheeks ? [1, -1].map((y) => ({ at: at(0.04, y * r[1] * 0.66, -r[2] * 0.42), r: R(r[0] * 0.62, r[1] * 0.5, r[2] * 0.5), fill: o.cheeks! })) : []),
    ...(snout ? [
      { at: at(r[0] * 0.7 + snout.len * 0.42, 0, -(snout.drop ?? 0.06) - 0.01), r: R(snout.len * 0.62 + 0.03, snout.r * 1.1, snout.r), fill: snout.fill ?? o.fur },
      { at: add(nose, R(0.01, 0, snout.r * 0.45)), r: R(snout.r * 0.34, snout.r * 0.46, snout.r * 0.34), fill: (snout.nose as PaintColor | undefined) ?? '#1c1a20' },
    ] : []),
  ], o.fur, { part });
  const on = (n: V3, k: number): number => v.onto(near, n, k);
  if (eyes) {
    const [ex, ey, ez] = eyes.at ?? [r[0] * 0.62, r[1] * 0.5, r[2] * 0.3];
    for (const y of [1, -1]) {
      const n: V3 = unit([0.8, 0.52 * y, 0.28]);
      const p = at(ex, ey * y, ez);
      if (v.sees(n) < 0.04) continue;
      const q = eyes.r * s;
      if (eyes.white) v.disc(p, n, q, eyes.white, { part, near: on(n, 1), stroke: v.ink, width: Math.max(0.012, q * 0.22) });
      v.disc(p, n, eyes.white ? q * 0.6 : q, eyes.iris ?? '#1c1a20', { part, near: on(n, 2) });
      v.disc(add(p, [0, 0, q * 0.34]), n, q * 0.24, WHITE, { part, near: on(n, 3) });
      if (eyes.lid) v.disc(p, n, q * 1.12, eyes.lid, { part: 'lids', near: on(n, 5), stroke: v.ink, width: 0.012 });
      if (eyes.brow) v.line(add(p, R(0.02, -y * eyes.r * 0.9, eyes.r * (1.35 - eyes.brow * 0.6))), add(p, R(0, y * eyes.r * 1.1, eyes.r * (1.35 + eyes.brow * 0.5))), v.ink, q * 0.42, { part, near: on(n, 4) });
    }
  }
  return { near, s, at, nose, on };
}

/** Two sticks of antler (or bare branches) from the brow at `root`, `h` tall, in one stroke each. */
export function antlers(v: View, root: V3, h: number, fill: Fill, o: { part?: string; w?: number; spread?: number; prongs?: number } = {}): void {
  const { part = 'head', w = 0.035, spread = 0.7, prongs = 3 } = o;
  for (const y of [1, -1]) {
    const pts: V3[] = [add(root, [0, y * 0.08, 0]), add(root, [-h * 0.28, y * (0.08 + spread * h * 0.55), h * 0.45]), add(root, [-h * 0.1, y * (0.08 + spread * h * 0.75), h])];
    const near = v.near(pts[1]!);
    for (let i = 0; i < prongs; i++) {
      const t = 0.3 + (0.55 * i) / Math.max(1, prongs - 1);
      const p = along(pts, t);
      v.tube([p, add(p, [h * 0.14, y * h * 0.02, h * 0.16]), add(p, [h * (0.24 - i * 0.03), y * h * 0.04, h * 0.36])], [w * 0.8, w * 0.6, w * 0.25], fill, { part, near: near - 1e-3, width: 0.022 });
    }
    v.tube(pts, [w * 1.25, w, w * 0.3], fill, { part, near, width: 0.022 });
  }
}

// --- motion in model space -------------------------------------------------------------

export const bob3 = (v: View, part: string, period: number, up = 0.04): Track =>
  v.track(part, period, [{ t: 0, move: [0, 0, 0] }, { t: 0.5, move: [0, 0, up] }, { t: 1, move: [0, 0, 0] }]);
export const lunge3 = (v: View, part: string, period: number, reach = 0.15): Track =>
  v.track(part, period, [{ t: 0, move: [0, 0, 0] }, { t: 0.3, move: [reach, 0, 0] }, { t: 1, move: [0, 0, 0] }]);
export const recoil3 = (v: View, part: string, period: number, kick = 0.1): Track =>
  v.track(part, period, [{ t: 0, move: [0, 0, 0] }, { t: 0.12, move: [-kick, 0, 0] }, { t: 1, move: [0, 0, 0] }]);
/** Wind up, swing forward fast, settle (an arm, a lever). */
export const swing3 = (v: View, part: string, period: number, back = 30, fwd = -50): Track =>
  v.track(part, period, [{ t: 0, pitch: 0 }, { t: 0.35, pitch: back }, { t: 0.5, pitch: fwd }, { t: 1, pitch: 0 }]);
/** `wing-r` and its mirror image `wing-l` beating on their shoulders, `up` and `down` degrees from how they are drawn; `root` to `tip` is the right one. */
export const wings3 = (v: View, root: V3, tip: V3, period: number, up: number, down = -up): Track[] => [1, -1].map((y) => {
  const side = (p: V3): V3 => [p[0], p[1] * y, p[2]];
  return v.swivel(y > 0 ? 'wing-r' : 'wing-l', side(root), side(tip), [1, 0, 0], period, [[0, up * y], [0.5, down * y], [1, up * y]]);
});
/** A diagonal trot of `legs-a` and `legs-b`. */
export const trot3 = (v: View, period: number, len = 0.13): Track[] => [
  v.track('legs-a', period, [{ t: 0, move: [len, 0, 0] }, { t: 0.25, move: [0, 0, 0.07] }, { t: 0.5, move: [-len, 0, 0] }, { t: 1, move: [len, 0, 0] }]),
  v.track('legs-b', period, [{ t: 0, move: [-len, 0, 0] }, { t: 0.5, move: [len, 0, 0] }, { t: 0.75, move: [0, 0, 0.07] }, { t: 1, move: [-len, 0, 0] }]),
];
/** Slumps to the ground. */
export const slump3 = (v: View, part: string, period = 0.7, drop = 0.25): Track =>
  v.track(part, period, [{ t: 0, move: [0, 0, 0], roll: 0, alpha: 1 }, { t: 1, move: [0, 0, -drop], roll: 55, alpha: 0.2 }]);

/** What a unit's clips add to its walk or its flight. */
export interface Moves {
  hidden?: string[];
  idle?: Track[];
  move?: Track[];
  attack?: Track[];
  /** Other parts that fall when it dies. */
  parts?: string[];
}
/** `parts` slumping to the ground, within the 8 tracks a clip may hold. */
export function falls(v: View, parts: string[], o: Moves): Track[] {
  const hidden = (o.hidden ?? []).map(hide);
  return [...[...parts, ...(o.parts ?? [])].slice(0, 8 - hidden.length).map((p) => slump3(v, p, 0.75, 0.3)), ...hidden];
}
/** Clips for a body on legs: parts `body`, `head` and two sets of legs that step in turn, `legs-a` and `legs-b`. */
export function walkClips(v: View, o: Moves & { period?: number; stride?: number } = {}): Clips {
  const [p, len] = [o.period ?? 0.36, o.stride ?? 0.1];
  const hidden = (o.hidden ?? []).map(hide);
  const steps = ['legs-a', 'legs-b'].map((part, i) =>
    v.track(part, p, [{ t: 0, move: [i ? -len : len, 0, 0] }, { t: 0.25, move: [0, 0, i ? 0 : 0.06] }, { t: 0.5, move: [i ? len : -len, 0, 0] }, { t: 0.75, move: [0, 0, i ? 0.06 : 0] }, { t: 1, move: [i ? -len : len, 0, 0] }]));
  return {
    idle: [bob3(v, 'head', 1.8, 0.025), ...hidden, ...(o.idle ?? [])],
    move: [...steps, bob3(v, 'body', p / 2, 0.03), bob3(v, 'head', p / 2, 0.04), ...hidden, ...(o.move ?? [])],
    attack: o.attack ?? [],
    death: falls(v, ['body', 'head', 'legs-a', 'legs-b'], o),
  };
}
/** Clips for anything that drifts through the air: `float` parts bob together. */
export function driftClips(v: View, float: string[], o: Moves & { period?: number; up?: number } = {}): Clips {
  const [p, up] = [o.period ?? 2.4, o.up ?? 0.05];
  const hidden = (o.hidden ?? []).map(hide);
  const bobs = (q: number, h: number): Track[] => float.map((part) => bob3(v, part, q, h));
  return {
    idle: [...bobs(p, up), ...hidden, ...(o.idle ?? [])],
    move: [...bobs(p * 0.45, up * 1.3), ...hidden, ...(o.move ?? o.idle ?? [])],
    attack: o.attack ?? [],
    death: falls(v, float, o),
  };
}

/** Something that grows on the body: its part, where it is rooted, and how far it swings behind (0: moves as one with it). */
export interface Joint { part: string; at: V3; loose?: number }
interface Pose { turn: number; stretch: number; move: V3; alpha?: number }
const STILL: V3 = [0, 0, 0];
/**
 * One body in motion: `body` sways and breathes on its feet (or in the `air`), hops when it walks, squashes before it
 * strikes, and whatever hangs on it swings along a moment later. `eyes` names the part whose face blinks. `force` scales
 * the strike; a body that `topples` falls on its side instead of flopping down.
 */
export function groove(v: View, joints: readonly Joint[], o: { beat?: number; step?: number; hit?: number; hop?: number; sway?: number; air?: number; eyes?: string; force?: number; topples?: boolean; hidden?: string[]; idle?: Track[]; move?: Track[]; attack?: Track[] } = {}): Clips {
  const [beat, step, hit, hop, sway] = [o.beat ?? 2.2, o.step ?? 0.44, o.hit ?? 0.75, o.hop ?? 0.07, o.sway ?? 3];
  const all: Joint[] = [{ part: 'body', at: o.air ? [0, 0, o.air] : STILL, loose: 0 }, ...joints];
  const lids = { ...all.find(({ part }) => part === (o.eyes ?? 'body'))!, part: 'lids' };
  const act = (period: number, keys: readonly (readonly [number, Pose, Pose])[], parts = all): Track[] => parts.map(({ part, at, loose = 2.4 }) => v.dance(part, at, period, keys.map(([t, now, before]) => ({
    t, on: o.air ? { turn: 0, stretch: 1 } : now, turn: now.turn + loose * (before.turn - now.turn), stretch: now.stretch, move: now.move, ...(now.alpha === undefined ? {} : { alpha: now.alpha }),
  }))));
  const cycle = (pose: (t: number) => Pose, ts: readonly number[]): [number, Pose, Pose][] => ts.map((t) => [t, pose(t), pose(t - 0.12)]);
  const eighths = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875];
  const rest = (t: number): Pose => ({ turn: sway * Math.sin(TAU * t), stretch: 1 + 0.03 * Math.cos(2 * TAU * t), move: [0, 0, o.air ? 0.06 * Math.sin(TAU * t) : 0] });
  const walk = (t: number): Pose => ({ turn: sway * 1.7 * Math.sin(TAU * t) + 6 * v.c, stretch: 1 - 0.07 * Math.cos(2 * TAU * t), move: [0, 0, hop * Math.abs(Math.sin(TAU * t))] });
  const once = (list: readonly (readonly [number, number, number, V3, number?])[]): [number, Pose, Pose][] => {
    const poses = list.map(([, turn, stretch, move, alpha]): Pose => ({ turn, stretch, move, ...(alpha === undefined ? {} : { alpha }) }));
    return list.map(([t], i) => [t, poses[i]!, poses[Math.max(0, i - 1)]!]);
  };
  const blink = act(beat * 2, cycle((t) => ({ ...rest(t * 2), alpha: t > 0.71 && t < 0.75 ? 1 : 0 }), [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.69, 0.72, 0.74, 0.77, 0.875]), [lids]);
  const f = o.force ?? 1;
  const strike = once(([[0, 0, 0, 0], [0.2, -9, -0.2, -0.08], [0.34, 15, 0.2, 0.14], [0.5, 5, -0.08, 0.04], [0.68, -2, 0.04, 0], [0.84, 0, 0, 0]] as const).map(([t, turn, squash, x]): [number, number, number, V3] => [t, turn * v.c * f, 1 + squash * f, [x * f, 0, 0]]));
  const side = v.c > -0.1 ? 1 : -1;
  const flop = once(o.topples ? [[0, 0, 1, STILL, 1], [0.12, -6 * side, 1.05, STILL, 1], [0.42, 72 * side, 1, STILL, 1], [0.52, 66 * side, 1, STILL, 1], [0.62, 74 * side, 1, STILL, 1], [1, 76 * side, 0.9, STILL, 0]] : [[0, 0, 1, STILL, 1], [0.14, 0, 1.22, STILL, 1], [0.34, 6, 0.66, STILL, 1], [0.46, 9, 0.78, STILL, 1], [0.62, 10, 0.64, STILL, 1], [1, 10, 0.6, STILL, 0]]);
  const legs = ['legs-a', 'legs-b'];
  const hidden = (o.hidden ?? []).map(hide);
  return {
    idle: [...act(beat, cycle(rest, eighths)), ...blink, ...hidden, ...(o.idle ?? [])],
    move: [...act(step, cycle(walk, eighths)), ...(o.air ? [] : trot3(v, step)), hide('lids'), ...hidden, ...(o.move ?? o.idle ?? [])],
    attack: [...act(hit, strike), hide('lids'), ...(o.attack ?? [])],
    death: [...act(0.9, flop, [...all, { ...lids }]), ...hidden, ...(o.air ? [] : legs.map((part) => v.track(part, 0.9, [{ t: 0, alpha: 1 }, { t: 0.62, alpha: 1 }, { t: 1, alpha: 0 }])))],
  };
}

// --- machines -----------------------------------------------------------------------------

/** A wheel `r` tall and `w` wide on an axle across y, with a brass hub on the side the camera sees. */
export function wheel3(v: View, at: V3, r: number, w: number, o: Opt & { tire?: Fill } = {}): number {
  const near = v.cyl(add(at, [0, -w, 0]), add(at, [0, w, 0]), r, o.tire ?? ['#5a4e46', '#1e1a17'], { ...o, cap: '#2b2622' });
  for (const y of [1, -1]) v.disc(add(at, [0, y * (w + 0.005), 0]), [0, y, 0], r * 0.42, '#f0c64e', { ...o, near: near + 1e-4, stroke: v.ink, width: 0.012 });
  return near;
}

/** A jet of flame `len` long from `at`, tipped `pitch` degrees up: hide it outside the attack clip. */
export function flame3(v: View, at: V3, len: number, pitch = 0, part = 'flame'): number {
  const tip = (k: number): V3 => add(at, orient([len * k, 0, 0], pitch));
  v.mass([{ at: tip(0.5), r: [len * 0.5, len * 0.2, len * 0.2], pitch }], [FLAME, FIRE], { part, outline: false, near: v.near(tip(0.5)) + 0.02 });
  return v.mass([{ at: tip(0.32), r: [len * 0.3, len * 0.09, len * 0.09], pitch }], [WHITE, FLAME], { part, outline: false, near: v.near(tip(0.5)) + 0.021 });
}

/** A muzzle flash at `at`, painted over the barrel. */
export function flash3(v: View, at: V3, size = 1, part = 'flash'): number {
  v.glow(at, 0.28 * size, FIRE, { part, near: v.near(at) + 0.02 });
  return v.mass([{ at, r: 0.08 * size }], [WHITE, FLAME], { part, outline: false, near: v.near(at) + 0.021 });
}

/** Steam puffs `steam0..n` rising from a stack's mouth at `at`; `steam` animates them. */
export const steam3 = (v: View, at: V3, n = 2): number => v.paint(v.near(at) + 0.03, puffs(...v.at(at), n));

/** Top-left lit round fill for fur, metal or anything round. */
export const shade = (x: number, y: number, r: number, [hi, lo]: Tones): Paint =>
  radialGradient(r3(x - r * 0.35), r3(y - r * 0.4), pos(r * 1.4), [hi, lo]);

// --- machines & effects -------------------------------------------------------------

/** A cog with up to 6 teeth, for `spin`. */
export function gear(x: number, y: number, r: number, teeth: number, part: string, fill: Paint = shade(x, y, r, BRASS)): Shape[] {
  const n = Math.min(teeth, 6) * 4;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = i % 4 < 2 ? r : r * 0.78;
    pts.push(p2(x + Math.cos(a) * rr, y + Math.sin(a) * rr));
  }
  return [
    { part, shape: 'poly', points: pts, fill, stroke: INK, width: pos(r * 0.07) },
    { part, shape: 'circle', x: r3(x), y: r3(y), r: pos(r * 0.3), fill: '#363c45', stroke: INK, width: pos(r * 0.05) },
  ];
}

/** A soft glow that fades to nothing. */
const glow = (x: number, y: number, r: number, color: Color6, part: string): Shape =>
  ({ part, shape: 'circle', x: r3(x), y: r3(y), r: pos(r), fill: radialGradient(r3(x), r3(y), pos(r), [`${color}cc`, `${color}00`]) });
type Color6 = `#${string}`;

/** A jagged lightning bolt from (x0, y0) to (x1, y1). */
export function bolt(x0: number, y0: number, x1: number, y1: number, part: string, color: Color6 = '#bfe8ff'): Shape[] {
  const pts: [number, number][] = [];
  const n = 5;
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const j = i === 0 || i === n ? 0 : i % 2 ? 0.08 : -0.08;
    pts.push(p2(x0 + (x1 - x0) * f + j, y0 + (y1 - y0) * f - j));
  }
  return [
    glow(x1, y1, 0.24, color, part),
    { part, shape: 'poly', points: [...pts, ...pts.slice(1, -1).reverse().map(([x, y]) => p2(x + 0.03, y + 0.035))], fill: color, stroke: WHITE, width: 0.02 },
  ];
}

/** Steam puffs `${prefix}0..n` at a stack's mouth, for `steam`. */
export const puffs = (x: number, y: number, n: number, prefix = 'steam', r = 0.12): Shape[] =>
  Array.from({ length: n }, (_, i): Shape => ({ part: `${prefix}${i}`, shape: 'circle', x: r3(x), y: r3(y), r: pos(r * (1 - i * 0.12)), fill: '#f6f2ead8' }));

// --- animation tracks ---------------------------------------------------------------

export const bob = (part: string, period = 1, dy = 0.03): Track => ({
  part, period, keys: [{ t: 0, dy: 0 }, { t: 0.5, dy: clamp(dy) }, { t: 1, dy: 0 }],
});
export const drift = (part: string, period = 1, dx = 0.03): Track => ({
  part, period, keys: [{ t: 0, dx: 0 }, { t: 0.5, dx: clamp(dx) }, { t: 1, dx: 0 }],
});
export const sway = (part: string, period = 2, deg = 6): Track => ({
  part, period, keys: [{ t: 0, rotate: -deg }, { t: 0.5, rotate: deg }, { t: 1, rotate: -deg }],
});
/** Full turns, clockwise: a wheel rolling right. */
export const spin = (part: string, period = 0.4): Track => ({
  part, period: Math.max(0.1, period), keys: [{ t: 0, rotate: 0 }, { t: 1, rotate: 360 }],
});
export const pulse = (part: string, period = 1, lo = 0.4): Track => ({
  part, period, keys: [{ t: 0, alpha: lo }, { t: 0.5, alpha: 1 }, { t: 1, alpha: lo }],
});
export const throb = (part: string, period = 1, big = 1.2): Track => ({
  part, period, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: big }, { t: 1, scale: 1 }],
});
export const recoil = (part: string, period = 0.5, kick = 0.12): Track => ({
  part, period, keys: [{ t: 0, dx: 0 }, { t: 0.12, dx: clamp(-kick) }, { t: 1, dx: 0 }],
});
/** Hidden for the whole clip (a muzzle flash outside the attack clip). */
export const hide = (part: string): Track => ({ part, period: 1, keys: [{ t: 0, alpha: 0 }, { t: 1, alpha: 0 }] });
/** A flash at the start of every period. */
export const flash = (part: string, period: number): Track => ({
  part, period, keys: [{ t: 0, alpha: 1, scale: 1.1 }, { t: 0.2, alpha: 0, scale: 0.8 }, { t: 1, alpha: 0 }],
});
/** Flickers on and off quickly (flames). */
export const flicker = (part: string, period = 0.2): Track => ({
  part, period, keys: [{ t: 0, alpha: 1, scale: 1 }, { t: 0.5, alpha: 0.75, scale: 0.9 }, { t: 1, alpha: 1, scale: 1 }],
});
/** Puffs rising and drifting back from a stack. */
export const steam = (n: number, period = 1.6, to: readonly [number, number] = [-0.25, -0.5], prefix = 'steam'): Track[] =>
  Array.from({ length: n }, (_, i): Track => ({
    part: `${prefix}${i}`, period: r3(period * (1 + i * 0.21)),
    keys: [{ t: 0, dx: 0, dy: 0, scale: 0.4, alpha: 0.9 }, { t: 1, dx: clamp(to[0]), dy: clamp(to[1]), scale: 1.8, alpha: 0 }],
  }));

// --- buildings ----------------------------------------------------------------------------

/** A building is only seen from the south, so its shapes paint in the order they are drawn: back to front. */
export const ORDER = { near: 0 } as const;
export const BOTH = { near: 0, both: true } as const;
export const UP: V3 = [0, 0, 1];
/** Toward the camera. */
export const FRONT: V3 = [0, 1, 0];

interface Look {
  part?: string;
  near?: number;
  stroke?: Paint | false;
}
/** A flat polygon with its own paint (a gradient across a roof, a glowing pane). */
export function poly(v: View, pts: readonly V3[], fill: Paint, o: Look = {}): void {
  const edge = o.stroke === false ? {} : { stroke: o.stroke ?? v.ink, width: 0.018 };
  v.paint(o.near ?? 0, [{ ...(o.part ? { part: o.part } : {}), shape: 'poly', points: pts.map((p) => v.at(p)), fill, ...edge }]);
}
/** A paint going from the first stop at `a` to the second at `b`, on screen. */
export const fade = (v: View, a: V3, b: V3, stops: readonly [PaintColor, PaintColor]): Paint => linearGradient(v.at(a), v.at(b), [stops[0], stops[1]]);

/** A soft shadow on the ground, cast back and to the right. */
export function shadow(v: View, x0: number, x1: number, y0: number, y1: number): void {
  const d = 0.06;
  poly(v, [[x0, y1, 0], [x1, y1, 0], [x1 + d, y1 - d, 0], [x1 + d, y0 - d, 0], [x0 + d, y0 - d, 0], [x0, y0, 0]], '#0000002e', { stroke: false });
}
