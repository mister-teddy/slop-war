// How Mecha robots are put together: pressed enamel plates on dark joints, a rodent under a glass dome, clear tubes.
import type { Paint } from '@slopwar/api';
import { FRONT, TAU, UP, add, fade, mid, mul, pens, poly, sub, type Fill, type V3, type View } from '@slopwar/api/kit';
import { C, T } from './art.ts';

export const { model, picture } = pens(C.ink);

interface On { part?: string; near?: number }

/** A pressed plate: a box `h` tall on `at`, half `b` wide at its foot and half `t` at its top, which may `lean` over. */
export function plate(v: View, at: V3, b: readonly [number, number], t: readonly [number, number], h: number, fill: Fill, o: On & { lean?: readonly [number, number] } = {}): number {
  const [lx, ly] = o.lean ?? [0, 0];
  const lo = (x: number, y: number): V3 => add(at, [x * b[0], y * b[1], 0]);
  const hi = (x: number, y: number): V3 => add(at, [x * t[0] + lx, y * t[1] + ly, h]);
  const near = o.near ?? v.near(add(at, [lx / 2, ly / 2, h / 2]));
  const put = { ...(o.part ? { part: o.part } : {}), near };
  for (const k of [1, -1]) {
    v.face([lo(k, 1), lo(k, -1), hi(k, -1), hi(k, 1)], fill, { ...put, out: [k, 0, (b[0] - t[0] + k * -lx) / h] });
    v.face([lo(1, k), lo(-1, k), hi(-1, k), hi(1, k)], fill, { ...put, out: [0, k, (b[1] - t[1] + k * -ly) / h] });
  }
  v.face([hi(1, 1), hi(1, -1), hi(-1, -1), hi(-1, 1)], fill, { ...put, out: UP });
  return near;
}

export interface Pilot { fur: Fill; face?: Fill; /** How wide the ears are. */ ears?: number; asleep?: boolean; stripe?: Paint }

/** A rodent's head in a glass dome `r` wide, looking along +x. */
export function pilot(v: View, at: V3, r: number, o: Pilot, on: On & { open?: boolean } = {}): number {
  const { part = 'body', near = v.near(at) + 0.1 } = on;
  const P = (x: number, y: number, z: number): V3 => add(at, [x * r, y * r, z * r]);
  const look = v.sees([1, 0, 0.2]);
  const [front, side] = [look > 0.12, look > -0.3];
  if (!on.open) {
    v.mass([{ at, r: r * 1.04 }], ['#86aeb9', '#2f4c5e'], { part, near });
    v.hoop(P(0, 0, -0.42), UP, r * 0.98, v.ink, r * 0.4, { part, near: near + 1e-2 });
    v.hoop(P(0, 0, -0.42), UP, r * 0.98, T.steel[0], r * 0.24, { part, near: near + 1.01e-2 });
  }
  const e = o.ears ?? 0.26;
  for (const y of [1, -1]) {
    v.disc(P(-0.08, (0.34 + e * 0.45) * y, 0.34 + e * 0.5), [0.9, 0.25 * y, 0.2], r * e, typeof o.fur === 'string' ? o.fur : o.fur[0], { part, near: near + 1e-3, both: true, stroke: v.ink, width: r * 0.09 });
    if (front) v.disc(P(-0.06, (0.34 + e * 0.45) * y, 0.34 + e * 0.5), [0.9, 0.25 * y, 0.2], r * e * 0.55, C.pink, { part, near: near + 1.1e-3 });
  }
  v.mass([{ at: P(0, 0, -0.02), r: [r * 0.52, r * 0.56, r * 0.5] }, ...(side ? [{ at: P(0.26, 0, -0.2), r: [r * 0.34, r * 0.44, r * 0.28] as V3, fill: o.face ?? T.cream }] : [])], o.fur, { part, near: near + 2e-3 });
  if (o.stripe && v.sees([0.1, 0, 1]) > 0) v.line(P(0.36, 0, 0.36), P(-0.36, 0, 0.42), o.stripe, r * 0.16, { part, near: near + 2.4e-3 });
  if (side) {
    for (const y of [1, -1]) {
      const [p, n]: [V3, V3] = [P(0.44, 0.26 * y, 0.08), [0.9, 0.4 * y, 0.2]];
      if (o.asleep) { if (v.sees(n) > 0.04) v.line(P(0.46, 0.16 * y, 0.06), P(0.38, 0.38 * y, 0.04), v.ink, r * 0.09, { part, near: near + 3e-3 }); }
      else if (v.sees(n) > 0.04) {
        v.disc(p, n, r * 0.13, v.ink, { part, near: near + 3e-3 });
        v.disc(add(p, [0, 0, r * 0.05]), n, r * 0.045, '#ffffff', { part, near: near + 3.1e-3 });
      }
    }
    if (front) poly(v, [P(0.58, 0.1, -0.24), P(0.58, -0.1, -0.24), P(0.58, -0.09, -0.48), P(0.58, 0.09, -0.48)], C.tooth, { part, near: near + 3e-3, stroke: v.ink });
    v.mass([{ at: P(0.6, 0, -0.12), r: r * 0.085 }], C.pink, { part, near: near + 3.2e-3 });
  }
  if (!on.open) v.glass(at, r * 1.08, { part, near: near + 5e-3, tint: '#7fe6f540' });
  return near;
}

export interface Mech {
  s?: number;
  /** Hip height, how wide it stands and is built, how deep and how tall its chest is. */
  hip?: number;
  wide?: number;
  deep?: number;
  tall?: number;
  /** How far the chest leans forward. */
  hunch?: number;
  leg?: number;
  arm?: number;
  hull: Fill;
  /** Shins and forearms (default: the hull). */
  trim?: Fill;
  pads?: Fill | null;
  fists?: Fill | null;
  /** Where the hands are, from the chest: right, left. */
  grip?: readonly [V3, V3];
}
export interface MechFrame { s: number; body: number; hips: V3; chest: V3; top: V3; shoulders: readonly [V3, V3]; hands: readonly [V3, V3]; near: readonly [number, number]; front: (y: number, z: number) => V3 }

/** A robot on two legs, without its cockpit. Parts: `body`, `arm-r`, `arm-l`, `legs-a` (right) and `legs-b`. */
export function mech(v: View, o: Mech): MechFrame {
  const { s = 1, hip = 0.6, wide = 1, deep = 1, tall = 0.52, hunch = 0, leg = 1, arm = 1 } = o;
  const trim = o.trim ?? o.hull;
  const P = (x: number, y: number, z: number): V3 => [x * s, y * s, z * s];
  for (const [y, part] of [[1, 'legs-a'], [-1, 'legs-b']] as const) {
    const w = 0.24 * wide * y;
    const near = v.near(P(0.02, w, hip * 0.4));
    v.tube([P(-0.02, w * 0.8, hip), P(0.08, w, hip * 0.58), P(0, w, hip * 0.2)], [0.13 * leg * s, 0.11 * leg * s, 0.09 * leg * s], T.joint, { part, near });
    plate(v, P(0.05, w, 0), [0.26 * leg * s, 0.17 * leg * s], [0.14 * leg * s, 0.12 * leg * s], 0.13 * s, T.joint, { part, near: near + 1e-3 });
    plate(v, P(0.02, w, 0.1), [0.17 * leg * s, 0.16 * leg * s], [0.13 * leg * s, 0.115 * leg * s], hip * 0.46 * s, trim, { part, near: near + 2e-3, lean: [0.05 * s, 0] });
    v.disc(P(0.08 + 0.15 * leg, w, hip * 0.6), [1, 0, 0.3], 0.075 * leg * s, C.hazard, { part, near: near + 3e-3, stroke: v.ink, width: 0.025 });
  }
  const hips = P(0, 0, hip);
  plate(v, P(0, 0, hip - 0.1), [0.16 * deep * s, 0.2 * wide * s], [0.19 * deep * s, 0.24 * wide * s], 0.24 * s, T.joint, { part: 'body', near: v.near(hips) });
  const foot = P(hunch * 0.16, 0, hip + 0.12);
  const lean = 0.18 * hunch * s;
  const body = plate(v, foot, [0.21 * deep * s, 0.27 * wide * s], [0.31 * deep * s, 0.42 * wide * s], tall * s, o.hull, { part: 'body', lean: [lean, 0] });
  const top = add(foot, [lean, 0, tall * s]);
  const chest = add(foot, [lean * 0.6, 0, tall * 0.6 * s]);
  const shoulders = ([1, -1] as const).map((y) => add(foot, [lean * 0.8, 0.5 * wide * y * s, tall * 0.8 * s])) as [V3, V3];
  const hands = shoulders.map((sh, i) => (o.grip ? add(chest, mul(o.grip[i]!, s)) : add(sh, P(0.1, i ? -0.06 : 0.06, -0.62)))) as [V3, V3];
  const near = shoulders.map((sh, i) => {
    const [part, y, hand] = [i ? 'arm-l' : 'arm-r', i ? -1 : 1, hands[i]!];
    const elbow = add(mid(sh, hand), P(-0.08, 0.08 * y, -0.05));
    const at = v.near(mid(sh, hand)) + 0.04;
    v.tube([sh, elbow], [0.1 * arm * s, 0.095 * arm * s], T.joint, { part, near: at });
    v.tube([elbow, mid(elbow, hand), hand], [0.12 * arm * s, 0.165 * arm * s, 0.17 * arm * s], trim, { part, near: at + 1e-3 });
    if (o.fists !== null) v.mass([{ at: add(hand, mul(sub(hand, elbow), 0.22)), r: 0.13 * arm * s }], o.fists ?? T.joint, { part, near: at + 2e-3 });
    if (o.pads !== null) plate(v, add(sh, P(0, 0.05 * y, -0.12)), [0.17 * arm * s, 0.16 * arm * s], [0.2 * arm * s, 0.13 * arm * s], 0.3 * s, o.pads ?? T.team, { part, near: at + 3e-3, lean: [0, 0.04 * y * s] });
    return at + 4e-3;
  }) as [number, number];
  const front = (y: number, z: number): V3 => add(foot, [(0.21 * deep + (0.1 * deep + 0.18 * hunch) * z) * s, y * (0.27 + 0.15 * z) * wide * s, z * tall * s]);
  return { s, body, hips, chest, top, shoulders, hands, near, front };
}

/** A gun barrel from `a` to `b` with a collar and a dark mouth. */
export function barrel(v: View, a: V3, b: V3, r: number, part: string, near: number, fill: Fill = T.steel): void {
  v.cyl(a, b, r, fill, { part, near, cap: C.dark });
  const d = sub(b, a);
  v.cyl(add(a, mul(d, 0.8)), add(a, mul(d, 1.02)), r * 1.28, T.joint, { part, near: near + 1e-4, cap: C.dark });
}

/** A nozzle at `at` pointing along `d`, and its flame (part `jet`). */
export function nozzle(v: View, at: V3, d: V3, r: number, part: string, near: number): void {
  const mouth = add(at, mul(d, r * 1.6));
  v.mass([{ at: add(mouth, mul(d, r * 1.6)), r: [r * (0.7 + Math.abs(d[0]) * 1.4), r * 0.7, r * (0.7 + Math.abs(d[2]) * 1.4)] }], ['#fff3c4', '#ff8a3a'], { part: 'jet', near: near - 1e-3, outline: false });
  v.tube([at, mouth], [r * 0.7, r * 1.15], T.joint, { part, near });
}

/** A lit lamp facing `n`. */
export function lamp(v: View, at: V3, n: V3, r: number, color: `#${string}`, part: string, near: number): void {
  if (v.sees(n) < 0.05) return;
  v.disc(at, n, r, color, { part, near, stroke: v.ink, width: r * 0.4 });
}

/** A whole ring, far half first: `gap` paints what goes between. */
export function ring(v: View, at: V3, n: V3, r: number, w: number, fill: Paint, o: { part: string; back: number; front: number }): void {
  for (const [far, near] of [[true, o.back], [false, o.front]] as const) {
    v.hoop(at, n, r, v.ink, w + 0.05, { part: o.part, near, far });
    v.hoop(at, n, r, fill, w, { part: o.part, near: near + 1e-4, far });
  }
}

// --- the base ----------------------------------------------------------------------------

/** The floor everything stands on: a steel tray of wood shavings. */
export function tray(v: View, r: number, o: { shavings?: boolean } = {}): void {
  const at = (k: number, z: number): V3[] => Array.from({ length: 12 }, (_, i): V3 => { const g = ((i + 0.5) / 12) * TAU; const q = r * k * (i % 3 === 1 ? 1.02 : 0.97); return [Math.cos(g) * q, Math.sin(g) * q, z]; });
  poly(v, at(1, -0.03), T.joint[1], { near: -6 });
  poly(v, at(1, 0.05), fade(v, [-r, -r, 0], [r, r, 0], T.steel), { near: -5.9 });
  poly(v, at(0.9, 0.055), fade(v, [-r, -r, 0], [r, r, 0], ['#f3dcae', '#c79a5c']), { near: -5.8 });
  if (o.shavings !== false) for (const [x, y] of [[-0.62, 0.56], [0.66, 0.5], [0.1, 0.8], [-0.24, 0.76]] as const) v.curve([[(x - 0.06) * r, y * r, 0.07], [x * r, (y - 0.05) * r, 0.1], [(x + 0.06) * r, y * r, 0.07]], '#fff0cf', 0.035, { near: -5.7 });
}

/** A clear plastic tube, with rings where the pieces join. */
export function tubeway(v: View, pts: readonly V3[], r: number, near: number): void {
  v.tube(pts, [r, r], ['#d9fbff', '#5fb7cd'], { near });
  v.tube(pts.map((p) => add(p, [-r * 0.3, 0, r * 0.45])), [r * 0.16, r * 0.16], '#ffffffb0', { near: near + 1e-3, stroke: false });
  for (const [a, b] of [[pts[0]!, pts[1]!], [pts[pts.length - 1]!, pts[pts.length - 2]!]] as const) {
    const d = mul(sub(b, a), (r * 0.7) / Math.hypot(...sub(b, a)));
    v.tube([a, add(a, d)], [r * 1.22, r * 1.22], T.team, { near: near + 2e-3 });
  }
}

/** The way in: an arch gnawed out of the wall that faces south at `y`. */
export function hole(v: View, x: number, y: number, z: number, r: number, near: number): void {
  const arch = (k: number): V3[] => [[x - r * k, y, z], ...Array.from({ length: 7 }, (_, i): V3 => { const g = Math.PI * (1 - i / 6); return [x + Math.cos(g) * r * k, y, z + r * 0.75 + Math.sin(g) * r * k]; }), [x + r * k, y, z]];
  poly(v, arch(1.22), fade(v, [x, y, z + r * 2], [x, y, z], T.team), { near });
  poly(v, arch(1), C.dark, { near: near + 1e-3 });
  v.glow([x, y, z + r * 0.5], r * 0.9, C.lamp, { near: near + 2e-3, part: 'warmth' });
}

/** A face looking out of a hole (part `eyes`). */
export function lodger(v: View, at: V3, r: number, o: Pilot, near: number): void {
  const P = (x: number, z: number): V3 => add(at, [x * r, 0, z * r]);
  const e = o.ears ?? 0.26;
  for (const k of [1, -1]) {
    v.disc(P((0.36 + e * 0.45) * k, 0.4 + e * 0.5), FRONT, r * e * 1.1, typeof o.fur === 'string' ? o.fur : o.fur[0], { near, stroke: v.ink, width: r * 0.1 });
    v.disc(P((0.36 + e * 0.45) * k, 0.4 + e * 0.5), FRONT, r * e * 0.55, C.pink, { near: near + 1e-3 });
  }
  v.mass([{ at: P(0, 0), r: [r * 0.6, r * 0.3, r * 0.52] }, { at: P(0, -0.24), r: [r * 0.42, r * 0.32, r * 0.28], fill: o.face ?? T.cream }], o.fur, { near: near + 2e-3 });
  for (const k of [1, -1]) v.disc(P(0.27 * k, 0.08), FRONT, r * 0.12, v.ink, { near: near + 3e-3, part: 'eyes' });
  poly(v, [P(0.09, -0.3), P(-0.09, -0.3), P(-0.08, -0.52), P(0.08, -0.52)], C.tooth, { near: near + 3e-3, stroke: v.ink });
  v.disc(P(0, -0.18), FRONT, r * 0.1, C.pink, { near: near + 4e-3, stroke: v.ink, width: r * 0.05 });
}
