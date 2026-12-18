// Bears 3D kit: a unit is modelled once in 3D and drawn from each facing of a '3/4' sprite; a building is
// modelled the same way and drawn once, from the south, with `picture`.
// Unit space: x forward, y to the unit's right, z up, the ground at z = 0, 1 = the collision radius.
// Building space: x to the screen's right, y toward the camera, z up; the footprint is x and y in -1..1.
// The camera looks down at about 37° and the light comes from the top left of the screen.
// Shapes are painted far to near by their centre, which suits round, convex parts. Something on the
// surface of another part (an eye, a badge) passes `near: v.onto(host, normal)` to stay on its host.
import { linearGradient, radialGradient, type Clips, type Drawing, type Facing, type Keyframe, type Paint, type PaintColor, type Picture, type Shape, type ThreeQuarterSprite, type Track } from '@slopwar/api';
import { C, FUR, puffs, type Fur } from './art.ts';

export type V3 = readonly [number, number, number];
type P2 = [number, number];
export type Fill = Fur | PaintColor;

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
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const mid = (a: V3, b: V3): V3 => mul(add(a, b), 0.5);
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const LIGHT = unit([-0.55, 0.35, 0.76]);
const DEG = Math.PI / 180;

/** `v` tipped `pitch` degrees front up, then turned `yaw` degrees to the right. */
function orient(v: V3, pitch = 0, yaw = 0): V3 {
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
  private readonly ground: number;
  private items: { near: number; shapes: Shape[] }[] = [];

  constructor(yaw: number, ground = GROUND) {
    this.c = Math.cos(yaw);
    this.s = Math.sin(yaw);
    this.ground = ground;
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
      ...(o.outline === false ? [] : ovals.map(({ e }): Shape => ({ ...named(o), shape: 'ellipse', ...e, rx: pos(e.rx + OUT), ry: pos(e.ry + OUT), fill: C.ink }))),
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
      ...(o.outline === false ? [] : [{ ...named(o), shape: 'line', from: A, to: B, stroke: C.ink, width: pos(2 * r + 2 * OUT) } as Shape]),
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
        faces.push({ ...named(o), shape: 'poly', points, fill: tone(fill, this.lit(n) * 1.15), stroke: C.ink, width: 0.018 });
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
    const end = (P: P2, f: Paint): Shape => ({ ...named(o), shape: 'ellipse', x: P[0], y: P[1], rx: pos(k.rx), ry: pos(k.ry), rotate: k.rotate, fill: f, stroke: C.ink, width: 0.018 });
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
          { ...named(o), shape: 'line', from: side[0]!, to: side[1]!, stroke: C.ink, width: 0.018 },
          { ...named(o), shape: 'line', from: side[3]!, to: side[2]!, stroke: C.ink, width: 0.018 },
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
      { ...named(o), shape: 'poly', points: pts.map((p) => this.at(p)), fill: tone(fill, this.lit(seen < 0 ? mul(n, -1) : n) * 1.15), stroke: o.stroke ?? C.ink, width: pos(o.width ?? 0.018) },
    ]);
  }

  /** A track moving `part` in model space: `move` offsets it (x forward, z up), `pitch` tips its front up, `roll` leans it right (degrees). */
  track(part: string, period: number, keys: readonly { t: number; move?: V3; pitch?: number; roll?: number; scale?: number; alpha?: number }[]): Track {
    const clamp = (v: number) => r3(Math.max(-0.5, Math.min(0.5, v)));
    return {
      part,
      period: r3(Math.max(0.1, period)),
      keys: keys.map((k): Keyframe => {
        const [dx, dy] = k.move ? this.dir(k.move) : [0, 0];
        const turn = k.pitch !== undefined || k.roll !== undefined ? r3(-(k.pitch ?? 0) * this.c + (k.roll ?? 0) * this.s) : undefined;
        return {
          t: k.t,
          ...(k.move ? { dx: clamp(dx), dy: clamp(dy) } : {}),
          ...(turn !== undefined ? { rotate: turn } : {}),
          ...(k.scale !== undefined ? { scale: k.scale } : {}),
          ...(k.alpha !== undefined ? { alpha: k.alpha } : {}),
        };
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

/** A '3/4' sprite drawn by `draw` once per facing; it returns that facing's clips. Tracks of parts a facing hides are dropped. */
export function model(draw: (v: View) => Clips, scale?: number): ThreeQuarterSprite {
  const one = (f: Facing): Drawing => drawn(new View(YAW[f]), draw);
  return { view: '3/4', ...(scale ? { scale } : {}), facings: { s: one('s'), se: one('se'), e: one('e'), ne: one('ne'), n: one('n') } };
}

/** A building drawn by `draw` in building space, seen from the south by the units' camera. */
export function picture(draw: (v: View) => Clips): Picture {
  return drawn(new View(0, BUILDING_GROUND), draw);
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
/** A diagonal trot of `legs-a` and `legs-b`. */
const trot3 = (v: View, period: number, len = 0.13): Track[] => [
  v.track('legs-a', period, [{ t: 0, move: [len, 0, 0] }, { t: 0.25, move: [0, 0, 0.07] }, { t: 0.5, move: [-len, 0, 0] }, { t: 1, move: [len, 0, 0] }]),
  v.track('legs-b', period, [{ t: 0, move: [-len, 0, 0] }, { t: 0.5, move: [len, 0, 0] }, { t: 0.75, move: [0, 0, 0.07] }, { t: 1, move: [-len, 0, 0] }]),
];
/** Slumps to the ground. */
export const slump3 = (v: View, part: string, period = 0.7, drop = 0.25): Track =>
  v.track(part, period, [{ t: 0, move: [0, 0, 0], roll: 0, alpha: 1 }, { t: 1, move: [0, 0, -drop], roll: 55, alpha: 0.2 }]);

// --- bears --------------------------------------------------------------------------------

export type Hat = 'none' | 'hardhat' | 'beanie' | 'bandana' | 'hood' | 'headdress' | 'cap' | 'nurse' | 'goggles' | 'helmet';

export interface Bear {
  fur: Fur;
  /** Overall size (default 1). */
  s?: number;
  /** Slimmer body on longer legs. */
  lean?: boolean;
  hat?: Hat;
  /** Front paws: claws or gauntlets. */
  paws?: Fill;
  /** Where the bear stands (a driver sits in a machine). */
  at?: V3;
  /** Only the head and shoulders, for a bear inside a machine. */
  bust?: boolean;
  /** Snout colour (default a tan muzzle). */
  muzzle?: Fur;
}

/** Points on a four-legged body to hang gear on, already scaled and placed. */
export interface QuadFrame {
  s: number;
  /** Top of the back, between the shoulders and the rump. */
  back: V3;
  /** Top of the shoulder hump. */
  hump: V3;
  /** Where the head (or an upper body) goes. */
  neck: V3;
  /** Front paws, right then left. */
  paws: [V3, V3];
  /** Paint order of the body. */
  body: number;
}

export interface HeadFrame {
  head: V3;
  /** Tip of the snout. */
  snout: V3;
  /** Under the snout, where it holds things. */
  mouth: V3;
  /** Paint order of the head. */
  skull: number;
}

export type BearFrame = QuadFrame & HeadFrame;

/** A bear's body on all fours, without a head. Parts: `body`, `legs-a` (front right and back left), `legs-b`, `tail`. */
export function quad(v: View, o: Omit<Bear, 'hat' | 'bust' | 'muzzle'>): QuadFrame {
  const s = o.s ?? 1;
  const base = o.at ?? [0, 0, 0];
  const P = (x: number, y: number, z: number): V3 => add(base, [x * s, y * s, z * s]);
  const R = (x: number, y: number, z: number): V3 => [x * s, y * s, z * s];
  const lean = o.lean ? 0.82 : 1;
  const hip = o.lean ? 0.58 : 0.5;
  const fur = o.fur;
  const body = v.mass(
    [
      { at: P(-0.42, 0, hip + 0.12), r: R(0.46, 0.42 * lean, 0.4 * lean) },
      { at: P(0.16, 0, hip + 0.1), r: R(0.5, 0.44 * lean, 0.42 * lean) },
      { at: P(0.2, 0, hip + 0.33), r: R(0.32, 0.36 * lean, 0.24) },
    ],
    fur,
    { part: 'body' },
  );
  v.curve([P(-0.74, 0, hip + 0.38), P(-0.4, 0, hip + 0.55), P(0.05, 0, hip + 0.52), P(0.32, 0, hip + 0.58)], '#ffffff38', 0.07 * s, { part: 'body', near: v.onto(body, [0, 0, 1]) });
  v.mass([{ at: P(-0.88, 0, hip + 0.24), r: R(0.08, 0.08, 0.08) }], [fur[1], fur[1]], { part: 'tail' });
  for (const [x, y, part] of [[0.36, 1, 'legs-a'], [0.36, -1, 'legs-b'], [-0.5, -1, 'legs-a'], [-0.5, 1, 'legs-b']] as const) {
    const top = P(x, 0.24 * y * lean, hip);
    const foot = P(x + 0.02, 0.25 * y * lean, 0.09);
    const near = v.near(mid(top, foot));
    const front = x > 0;
    const pawFill = front && o.paws ? o.paws : ([fur[0], fur[1]] as Fur);
    v.limb(top, foot, 0.12 * s * lean, fur, { part, near });
    v.mass([{ at: add(foot, R(0.07, 0, -0.02)), r: R(0.15, 0.12, 0.07) }], pawFill, { part, near: near + 1e-4 });
    if (front && o.paws) for (const d of [-0.06, 0, 0.06]) v.line(add(foot, R(0.18, d, -0.03)), add(foot, R(0.34, d * 1.4, -0.06)), C.steel, 0.03 * s, { part, near: near + 2e-4 });
  }
  return { s, back: P(-0.12, 0, hip + 0.48), hump: P(0.2, 0, hip + 0.57), neck: P(0.8, 0, hip + 0.18), paws: [P(0.45, 0.25 * lean, 0.07), P(0.45, -0.25 * lean, 0.07)], body };
}

/** A bear's head at `H` looking along +x, `hs` its size. Parts: `head` (with what it wears), `head-lids` (shut unless a blink opens them). */
export function bearHead(v: View, H: V3, hs: number, fur: Fur, o: { hat?: Hat; muzzle?: Fur; ears?: PaintColor } = {}): HeadFrame {
  const { hat = 'none', muzzle = [C.muzzle, C.muzzleDark], ears = C.pink } = o;
  const RH = (x: number, y: number, z: number): V3 => [x * hs, y * hs, z * hs];
  const at = (x: number, y: number, z: number): V3 => add(H, RH(x, y, z));
  const head: Blob[] = [
    { at: H, r: RH(0.27, 0.28, 0.26) },
    { at: at(0.22, 0, -0.08), r: RH(0.16, 0.14, 0.11), fill: muzzle },
    { at: at(0.36, 0, -0.05), r: RH(0.055, 0.07, 0.045), fill: [C.nose, C.nose] },
  ];
  if (hat === 'hood') head.push({ at: at(-0.06, 0, 0.05), r: RH(0.31, 0.33, 0.31), fill: FUR.night });
  if (hat === 'beanie') head.push({ at: at(-0.03, 0, 0.15), r: RH(0.25, 0.27, 0.16), fill: FUR.team });
  if (hat === 'bandana') head.push({ at: at(-0.01, 0, 0.1), r: RH(0.275, 0.29, 0.085), fill: FUR.team });
  if (hat === 'cap') head.push({ at: at(-0.02, 0, 0.13), r: RH(0.26, 0.28, 0.17), fill: FUR.team });
  if (hat === 'helmet') head.push({ at: at(-0.02, 0, 0.1), r: RH(0.29, 0.3, 0.22), fill: FUR.iron });
  if (hat === 'headdress') head.push({ at: at(0, 0, 0.12), r: RH(0.27, 0.29, 0.08), fill: FUR.wood });
  const skull = v.mass(head, fur, { part: 'head' });
  const on = (n: V3, k: number) => v.onto(skull, n, k);
  // a cub's head is a few pixels across: its smallest details only cost shapes
  const tiny = hs < 0.72;

  if (hat !== 'hood' && hat !== 'beanie' && hat !== 'helmet') {
    for (const y of [1, -1]) {
      const ear = at(-0.1, 0.2 * y, 0.22);
      const n: V3 = [1, 0.4 * y, 0.2];
      const e = v.mass([{ at: ear, r: RH(0.09, 0.09, 0.09) }], fur, { part: 'head' });
      if (!tiny) v.disc(add(ear, mul(unit(n), 0.06 * hs)), n, 0.05 * hs, ears, { part: 'head', near: v.onto(e, n) });
    }
  }
  for (const y of [1, -1]) {
    const n: V3 = [0.75, 0.5 * y, 0.32];
    const eye = at(0.15, 0.13 * y, 0.08);
    v.disc(eye, n, 0.05 * hs, C.white, { part: 'head', near: on(n, 1), stroke: C.ink, width: 0.012 * hs });
    v.disc(add(eye, RH(0.012, 0.004 * y, 0)), n, 0.03 * hs, C.nose, { part: 'head', near: on(n, 2) });
    if (!tiny) v.disc(add(eye, RH(0.012, 0, 0.018)), n, 0.011 * hs, C.white, { part: 'head', near: on(n, 3) });
    v.disc(eye, n, 0.056 * hs, fur[1], { part: 'head-lids', near: on(n, 4), stroke: C.ink, width: 0.012 * hs });
  }
  hatOn(v, hat, at, RH, hs, skull);
  return { head: H, snout: at(0.38, 0, -0.05), mouth: at(0.3, 0, -0.17), skull };
}

/** A bear on all fours (see `quad` and `bearHead` for its parts), or only its head and shoulders with `bust`. */
export function bear(v: View, o: Bear): BearFrame {
  const s = o.s ?? 1;
  if (!o.bust) {
    const q = quad(v, o);
    return { ...q, ...bearHead(v, q.neck, s * 1.12, o.fur, o) };
  }
  const P = (x: number, y: number, z: number): V3 => add(o.at ?? [0, 0, 0], [x * s, y * s, z * s]);
  const lean = o.lean ? 0.82 : 1;
  const hip = o.lean ? 0.58 : 0.5;
  const body = v.mass([{ at: P(0.05, 0, 0.55), r: [0.36 * s, 0.4 * lean * s, 0.34 * s] }], o.fur, { part: 'body' });
  const neck = P(0.32, 0, 0.98);
  return { s, back: P(-0.12, 0, hip + 0.48), hump: P(0.2, 0, hip + 0.57), neck, paws: [P(0.45, 0.25 * lean, 0.07), P(0.45, -0.25 * lean, 0.07)], body, ...bearHead(v, neck, s * 1.12, o.fur, o) };
}

export interface Upper {
  fur: Fur;
  /** Overall size (default 1). */
  s?: number;
  /** 0 stands straight, 1 hunches forward like a beast. */
  hunch?: number;
  /** Shoulder width (default 1). */
  bulk?: number;
  /** Arm length (default 1). */
  arms?: number;
  hat?: Hat;
  /** Hands: fur by default, or gauntlets. */
  paws?: Fill;
  /** Steel claws on the hands. */
  claws?: boolean;
  /** Chest and arms when not fur (armour, an iron frame). */
  skin?: Fill;
}

/** Points on an upper body: arms reach from `shoulders` through `elbows` to `hands`, right then left. */
export interface UpperFrame extends HeadFrame {
  s: number;
  chest: V3;
  shoulders: [V3, V3];
  elbows: [V3, V3];
  hands: [V3, V3];
  /** Paint order of the chest. */
  body: number;
}

/** A bear's upright chest, arms and head above `waist`. Parts: `body`, `arm-r`, `arm-l`, `head`, `head-lids`. */
export function upper(v: View, waist: V3, o: Upper): UpperFrame {
  const s = o.s ?? 1;
  const h = o.hunch ?? 0;
  const bulk = o.bulk ?? 1;
  const reach = o.arms ?? 1;
  const skin = o.skin ?? o.fur;
  const P = (x: number, y: number, z: number): V3 => add(waist, [x * s, y * s, z * s]);
  const chest = P(0.08 + 0.3 * h, 0, 0.46 - 0.12 * h);
  const body = v.mass(
    [
      { at: P(0.02 + 0.1 * h, 0, 0.14), r: [0.27 * s, 0.33 * bulk * s, 0.26 * s] },
      { at: chest, r: [0.31 * s, 0.4 * bulk * s, 0.34 * s], pitch: -35 * h },
    ],
    skin,
    { part: 'body' },
  );
  const shoulders = ([1, -1] as const).map((y) => P(0.1 + 0.32 * h, 0.38 * bulk * y, 0.66 - 0.2 * h)) as [V3, V3];
  const elbows = shoulders.map((sh, i) => add(sh, [(0.12 + 0.16 * h) * s, (i ? -0.08 : 0.08) * s, -0.36 * reach * s])) as [V3, V3];
  const hands = elbows.map((el, i) => add(el, [(0.22 + 0.12 * h) * s, (i ? 0.03 : -0.03) * s, -0.3 * reach * s])) as [V3, V3];
  shoulders.forEach((sh, i) => {
    const part = i ? 'arm-l' : 'arm-r';
    const near = v.near(mid(sh, hands[i]!));
    v.mass([{ at: sh, r: 0.17 * bulk * s }], skin, { part, near: near - 1e-4 });
    v.limb(sh, elbows[i]!, 0.12 * bulk * s, skin, { part, near });
    v.limb(elbows[i]!, hands[i]!, 0.1 * bulk * s, skin, { part, near: near + 1e-4 });
    const paw = v.mass([{ at: hands[i]!, r: [0.13 * s, 0.11 * s, 0.12 * s] }], o.paws ?? o.fur, { part, near: near + 2e-4 });
    if (o.claws) for (const d of [-0.05, 0, 0.05]) v.line(add(hands[i]!, [0.08 * s, d * s, -0.06 * s]), add(hands[i]!, [0.22 * s, d * 1.3 * s, -0.2 * s]), C.steel, 0.028 * s, { part, near: paw + 1e-4 });
  });
  const head = P(0.3 + 0.36 * h, 0, 0.98 - 0.36 * h);
  return { s, chest, shoulders, elbows, hands, body, ...bearHead(v, head, s * 1.08, o.fur, o) };
}

/** A bear standing on two legs (see `upper` for the rest). Legs are `legs-a` (right) and `legs-b`; `pants` dresses the hips. */
export function biped(v: View, o: Upper & { at?: V3; pants?: Fill; legs?: Fill }): UpperFrame {
  const s = o.s ?? 1;
  const bulk = o.bulk ?? 1;
  const P = (x: number, y: number, z: number): V3 => add(o.at ?? [0, 0, 0], [x * s, y * s, z * s]);
  const legs = o.legs ?? o.skin ?? o.fur;
  const bend = 0.1 + 0.12 * (o.hunch ?? 0);
  for (const [y, part] of [[1, 'legs-a'], [-1, 'legs-b']] as const) {
    const [hip, knee, foot] = [P(-0.06, 0.21 * y * bulk, 0.92), P(bend, 0.23 * y * bulk, 0.48), P(-0.02, 0.23 * y * bulk, 0.1)];
    const near = v.near(mid(hip, foot));
    v.limb(hip, knee, 0.16 * bulk * s, legs, { part, near });
    v.limb(knee, foot, 0.13 * bulk * s, legs, { part, near: near + 1e-4 });
    v.mass([{ at: add(foot, [0.09 * s, 0, -0.03 * s]), r: [0.19 * s, 0.12 * s, 0.08 * s] }], o.fur, { part, near: near + 2e-4 });
  }
  v.mass([{ at: P(-0.04, 0, 0.98), r: [0.29 * s, 0.35 * bulk * s, 0.24 * s] }], o.pants ?? o.skin ?? o.fur, { part: 'body' });
  return upper(v, P(-0.02, 0, 1.02), o);
}

function hatOn(v: View, hat: Hat, at: (x: number, y: number, z: number) => V3, R: (x: number, y: number, z: number) => V3, s: number, skull: number): void {
  switch (hat) {
    case 'hardhat': {
      v.disc(at(0, 0, 0.13), [0, 0, 1], 0.32 * s, 'team', { part: 'head', both: true, stroke: C.ink, width: 0.016 * s, near: skull + 1e-5 });
      v.mass([{ at: at(-0.02, 0, 0.16), r: R(0.27, 0.27, 0.19) }], ['#ffe066', '#c98d10'], { part: 'head', near: skull + 2e-5 });
      v.curve([at(-0.27, 0, 0.18), at(-0.04, 0, 0.36), at(0.22, 0, 0.2)], '#ffffff80', 0.04 * s, { part: 'head', near: skull + 3e-5 });
      return;
    }
    case 'beanie':
      v.mass([{ at: at(-0.04, 0, 0.36), r: R(0.08, 0.08, 0.08) }], FUR.canvas, { part: 'head' });
      return;
    case 'bandana':
      v.face([at(-0.24, 0.06, 0.12), at(-0.55, 0.14, 0.02), at(-0.46, 0.02, -0.06), at(-0.25, -0.02, 0.06)], FUR.team, { part: 'head-tails', both: true });
      return;
    case 'cap':
      v.face([at(0.2, -0.2, 0.12), at(0.42, -0.16, 0.08), at(0.42, 0.16, 0.08), at(0.2, 0.2, 0.12)], ['team-light', 'team-dark'], { part: 'head', both: true, near: skull + 1e-5 });
      return;
    case 'nurse':
      v.box(at(-0.02, 0, 0.3), R(0.14, 0.16, 0.06), [C.white, '#c9c3b8'], { part: 'head' });
      v.disc(at(-0.02, 0, 0.365), [0, 0, 1], 0.06 * s, C.honey, { part: 'head', stroke: C.darkBrass, width: 0.012 * s });
      return;
    case 'goggles':
      for (const y of [1, -1]) v.disc(at(0.17, 0.11 * y, 0.2), [0.8, 0.35 * y, 0.5], 0.075 * s, C.glass, { part: 'head', near: v.onto(skull, [0.8, 0.35 * y, 0.5], 6), stroke: C.darkBrass, width: 0.03 * s });
      return;
    case 'headdress':
      [-0.3, -0.1, 0.1, 0.3].forEach((y, i) => {
        const root = at(-0.1, y, 0.16);
        const tip = at(-0.3 - Math.abs(y) * 0.2, y * 1.6, 0.66 - Math.abs(y) * 0.3);
        v.face([root, add(mid(root, tip), R(0.06, 0, 0)), tip, add(mid(root, tip), R(-0.06, 0, 0))], i % 2 ? FUR.team : FUR.canvas, { part: 'head', both: true });
      });
      v.disc(at(0.26, 0, 0.14), [1, 0, 0.2], 0.05 * s, C.spirit, { part: 'head', near: v.onto(skull, [1, 0, 0.2], 6), stroke: C.ink, width: 0.01 * s });
      return;
    default:
  }
}

// --- machines -----------------------------------------------------------------------------

/** A wheel `r` tall and `w` wide on an axle across y, with a brass hub on the side the camera sees. */
export function wheel3(v: View, at: V3, r: number, w: number, o: Opt & { tire?: Fill } = {}): number {
  const near = v.cyl(add(at, [0, -w, 0]), add(at, [0, w, 0]), r, o.tire ?? ['#5a4e46', '#1e1a17'], { ...o, cap: '#2b2622' });
  for (const y of [1, -1]) v.disc(add(at, [0, y * (w + 0.005), 0]), [0, y, 0], r * 0.42, C.brass, { ...o, near: near + 1e-4, stroke: C.ink, width: 0.012 });
  return near;
}

/** A jet of flame `len` long from `at`, tipped `pitch` degrees up: hide it outside the attack clip. */
export function flame3(v: View, at: V3, len: number, pitch = 0, part = 'flame'): number {
  const tip = (k: number): V3 => add(at, orient([len * k, 0, 0], pitch));
  v.mass([{ at: tip(0.5), r: [len * 0.5, len * 0.2, len * 0.2], pitch }], [C.flame, C.fire], { part, outline: false, near: v.near(tip(0.5)) + 0.02 });
  return v.mass([{ at: tip(0.32), r: [len * 0.3, len * 0.09, len * 0.09], pitch }], [C.white, C.flame], { part, outline: false, near: v.near(tip(0.5)) + 0.021 });
}

/** A muzzle flash at `at`, painted over the barrel. */
export function flash3(v: View, at: V3, size = 1, part = 'flash'): number {
  v.glow(at, 0.28 * size, C.fire, { part, near: v.near(at) + 0.02 });
  return v.mass([{ at, r: 0.08 * size }], [C.white, C.flame], { part, outline: false, near: v.near(at) + 0.021 });
}

/** Steam puffs `steam0..n` rising from a stack's mouth at `at`; `steam` animates them. */
export const steam3 = (v: View, at: V3, n = 2): number => v.paint(v.near(at) + 0.03, puffs(...v.at(at), n));

/** A bear's clips: breathing, blinking, a trot when moving, and slumping when it dies. `hidden` parts (flashes) show only when attacking. */
export function bearClips(v: View, o: { period?: number; hidden?: string[]; idle?: Track[]; move?: Track[]; attack?: Track[]; death?: Track[] } = {}): Clips {
  const p = o.period ?? 0.5;
  const hide = (part: string): Track => ({ part, period: 1, keys: [{ t: 0, alpha: 0 }, { t: 1, alpha: 0 }] });
  const blink = (period: number): Track => ({ part: 'head-lids', period, keys: [{ t: 0, alpha: 0 }, { t: 0.9, alpha: 0 }, { t: 0.93, alpha: 1 }, { t: 0.97, alpha: 1 }, { t: 1, alpha: 0 }] });
  const hidden = (o.hidden ?? []).map(hide);
  return {
    idle: [{ part: 'body', period: 2.4, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.025 }, { t: 1, scale: 1 }] }, blink(3.4), ...hidden, ...(o.idle ?? [])],
    move: [...trot3(v, p), bob3(v, 'body', p / 2, 0.035), bob3(v, 'head', p / 2, 0.03), blink(3.4), ...hidden, ...(o.move ?? [])],
    attack: [blink(5), ...(o.attack ?? [])],
    death: [slump3(v, 'body'), slump3(v, 'head', 0.7, 0.32), hide('head-lids'), ...hidden, ...(o.death ?? [])],
  };
}

/** `bearClips` for a bear with arms (`upper`): they swing against the legs when it walks and drop when it dies. */
export function armClips(v: View, o: Parameters<typeof bearClips>[1] = {}): Clips {
  const p = o.period ?? 0.5;
  const swing = (part: string, deg: number): Track => v.track(part, p, [{ t: 0, pitch: -deg }, { t: 0.5, pitch: deg }, { t: 1, pitch: -deg }]);
  return bearClips(v, { ...o, move: [swing('arm-r', 18), swing('arm-l', -18), ...(o.move ?? [])], death: [slump3(v, 'arm-r'), slump3(v, 'arm-l'), ...(o.death ?? [])] });
}
