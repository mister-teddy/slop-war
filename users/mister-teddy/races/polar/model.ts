// Polar bodies for the kit's `model`: penguins, seals, knitted things, ice and lanterns.
import { add, mid, mul, pens, visage, type Fill, type V3, type View, type VisageFrame } from '@slopwar/api/kit';
import { C, T } from './art.ts';

export const { model, picture } = pens(C.ink);

/** A knitted scarf around `at`, `r` wide, with a tail that flies behind (part `scarf`). */
export function scarf(v: View, at: V3, r: number, near: number, o: { part?: string; w?: number; len?: number; flat?: number } = {}): void {
  const { part = 'body', w = 0.13, len = 0.5, flat = 1 } = o;
  const n: V3 = [0.12, 0, 1];
  v.hoop(at, n, r, C.ink, w + 0.05, { part, near, flat });
  v.hoop(at, n, r, 'team', w, { part, near: near + 1e-4, flat });
  v.hoop(add(at, [0, 0, w * 0.22]), n, r, 'team-light', w * 0.22, { part, near: near + 2e-4, flat });
  if (!len) return;
  const root = add(at, [-r * 0.85, r * 0.3, 0]);
  v.tube([root, add(root, [-len * 0.5, 0.04, -0.02]), add(root, [-len, 0.1, -len * 0.35])], [w * 0.4, w * 0.5, w * 0.62], T.team, { part: 'scarf' });
}

export interface Penguin {
  at?: V3;
  s?: number;
  back?: Fill;
  /** Colour at the throat and cheeks. */
  gold?: boolean;
  /** Where the flippers end, from the shoulders: right, left. */
  reach?: readonly [V3, V3];
  /** No feet: it sits on something. */
  seated?: boolean;
  tall?: number;
}
export interface PenguinFrame extends VisageFrame { s: number; body: number; neck: V3; shoulders: readonly [V3, V3]; hands: readonly [V3, V3]; arms: readonly [number, number] }
/** A penguin on its feet. Parts: `body`, `head`, `arm-r`, `arm-l`, `legs-a`, `legs-b`. */
export function penguin(v: View, o: Penguin = {}): PenguinFrame {
  const { s = 1, back = T.navy, tall = 1 } = o;
  const P = (x: number, y: number, z: number): V3 => add(o.at ?? [0, 0, 0], [x * s, y * s, z * s * tall]);
  if (!o.seated) for (const [y, part] of [[1, 'legs-a'], [-1, 'legs-b']] as const) v.mass([{ at: add(o.at ?? [0, 0, 0], [0.14 * s, 0.2 * y * s, 0.07 * s]), r: [0.24 * s, 0.15 * s, 0.07 * s] }], T.beak, { part });
  v.blade(P(-0.3, 0, 0.2), P(-0.62, 0, 0.08), 0.13 * s, [0, 0, 1], back, { part: 'body' });
  const body = v.lathe(P(0, 0, 0.06), [0.03 * s, 0, 1.12 * s * tall], [[0, 0.24 * s], [0.18, 0.43 * s], [0.45, 0.44 * s], [0.75, 0.31 * s], [1, 0.17 * s]], back, { part: 'body' });
  const front: V3 = [1, 0, 0.15];
  if (v.sees(front) > -0.35) v.mass([{ at: P(0.17, 0, 0.46), r: [0.27 * s, 0.35 * s, 0.4 * s * tall] }], T.cream, { part: 'body', near: v.onto(body, front, 2), outline: false });
  if (o.gold && v.sees(front) > -0.3) v.mass([{ at: P(0.2, 0, 0.84), r: [0.16 * s, 0.22 * s, 0.1 * s] }], ['#ffe08a', '#ffb347'], { part: 'body', near: v.onto(body, front, 3), outline: false });
  const shoulders = ([1, -1] as const).map((y) => P(0, 0.36 * y, 0.78)) as [V3, V3];
  const hands = shoulders.map((sh, i) => add(sh, mul(o.reach?.[i] ?? [-0.1, i ? -0.24 : 0.24, -0.46], s))) as [V3, V3];
  const arms = shoulders.map((sh, i) => {
    const near = v.near(mid(sh, hands[i]!)) + 0.03;
    v.blade(sh, hands[i]!, 0.13 * s, [0.3, i ? -1 : 1, 0.2], back, { part: i ? 'arm-l' : 'arm-r', at: 0.45, near });
    return near;
  }) as [number, number];
  const H = P(0.06, 0, 1.2);
  const face = visage(v, H, { fur: back, s: s * 1.06, r: [0.27, 0.28, 0.26], cheeks: o.gold ? ['#ffe08a', '#ffb347'] : T.cream, eyes: { r: 0.052, white: C.snow, iris: C.nose, at: [0.2, 0.14, 0.05], lid: '#3d5580' } });
  v.lathe(face.at(0.2, 0, -0.03), [0.26 * s, 0, -0.05 * s], [[0, 0.1 * s], [0.5, 0.065 * s], [1, 0.012 * s]], T.beak, { part: 'head', near: face.on([1, 0, 0], 6), width: 0.022 });
  return { ...face, s, body, neck: P(0.02, 0, 1.0), shoulders, hands, arms };
}

/** A walrus's head at `H`: whisker pads, two long tusks and small stern eyes. */
export function walrusHead(v: View, H: V3, s: number, part = 'head'): VisageFrame {
  const f = visage(v, H, { fur: T.walrus, s, part, r: [0.3, 0.31, 0.29], eyes: { r: 0.045, white: C.snow, iris: C.nose, at: [0.22, 0.16, 0.08], lid: '#a8735f', brow: 0.7 } });
  for (const y of [1, -1]) {
    const n: V3 = [1, 0.45 * y, -0.05];
    v.tube([f.at(0.3, 0.12 * y, -0.12), f.at(0.4, 0.15 * y, -0.36), f.at(0.34, 0.17 * y, -0.62)], [0.06 * s, 0.05 * s, 0.012 * s], T.bone, { part, near: f.on(n, 8), width: 0.022 });
    v.mass([{ at: f.at(0.28, 0.12 * y, -0.09), r: [0.15 * s, 0.15 * s, 0.13 * s] }], ['#f2cdb4', '#b98570'], { part, near: f.on(n, 9) });
    for (const k of [0, 1, 2]) v.line(f.at(0.38, (0.15 + k * 0.03) * y, -0.08 - k * 0.03), f.at(0.4, (0.32 + k * 0.02) * y, -0.1 - k * 0.09), C.snow, 0.02 * s, { part, near: f.on(n, 10) });
  }
  v.mass([{ at: f.at(0.36, 0, 0.0), r: [0.07 * s, 0.09 * s, 0.06 * s] }], '#3a2430', { part, near: f.on([1, 0, 0], 11), outline: false });
  return f;
}

/** A round knitted cap with a bobble. */
export function cap(v: View, f: VisageFrame, o: { part?: string; z?: number; r?: number } = {}): void {
  const { part = 'head', z = 0.1, r = 0.3 } = o;
  const k = f.s;
  const near = v.lathe(f.at(-0.02, 0, z), [-0.05 * k, 0, 0.27 * k], [[0, r * k], [0.4, r * 0.95 * k], [0.8, r * 0.62 * k], [1, r * 0.2 * k]], T.team, { part, near: f.near + 3e-3 });
  v.hoop(f.at(-0.02, 0, z + 0.02), [0.1, 0, 1], r * 1.02 * k, C.ink, 0.13 * k, { part, near: near + 1e-4 });
  v.hoop(f.at(-0.02, 0, z + 0.02), [0.1, 0, 1], r * 1.02 * k, C.snow, 0.09 * k, { part, near: near + 2e-4 });
  v.mass([{ at: f.at(-0.08, 0, z + 0.32), r: 0.085 * k }], T.snow, { part, near: near + 3e-4 });
}

/** A lit brass lantern hanging at `at` (part `lamp`, its light `light`). */
export function lantern(v: View, at: V3, s: number, o: { part?: string; near?: number; color?: `#${string}`; halo?: number } = {}): void {
  const { part = 'lamp', color = C.lamp, halo = 0.62 } = o;
  const near = o.near ?? v.near(at) + 0.05;
  v.glow(at, halo * s, color, { part: 'light', near: near - 2e-3 });
  v.cyl(add(at, [0, 0, -0.17 * s]), add(at, [0, 0, 0.12 * s]), 0.13 * s, ['#fff6cf', color], { part, near });
  v.lathe(add(at, [0, 0, 0.1 * s]), [0, 0, 0.16 * s], [[0, 0.17 * s], [0.6, 0.12 * s], [1, 0.03 * s]], T.brass, { part, near: near + 1e-3, sharp: true, width: 0.02 });
  v.cyl(add(at, [0, 0, -0.23 * s]), add(at, [0, 0, -0.17 * s]), 0.15 * s, T.brass, { part, near: near - 1e-3 });
}

/** A splinter of ice from `a`, `len` along `dir`: three lit faces. */
export function shard(v: View, a: V3, dir: V3, w: number, o: { part?: string; near?: number; fill?: Fill } = {}): number {
  const b = add(a, dir);
  const belly = add(a, mul(dir, 0.35));
  const near = o.near ?? v.near(mid(a, b));
  const part = o.part ?? 'body';
  // the camera's own right, so the splinter keeps its width from every side
  const side: V3 = [v.c * w, -v.s * w, 0];
  const fill = o.fill ?? T.ice;
  const [l, r] = [add(belly, mul(side, 1)), add(belly, mul(side, -1))];
  v.face([a, l, b, r], fill, { part, near, both: true, width: 0.024 });
  const [hi, lo] = typeof fill === 'string' ? [fill, fill] : fill;
  v.face([a, l, b, add(belly, mul(side, 0.2))], hi, { part, near: near + 1e-4, both: true, width: 0.01, stroke: hi });
  v.face([a, add(belly, mul(side, 0.2)), b, r], lo, { part, near: near + 2e-4, both: true, width: 0.01, stroke: lo });
  return near;
}

/** The snowy plinth a building stands on, `r` wide, with drifts blown against it at `drifts` (angle, size). */
export function plinth(v: View, r: number, h: number, drifts: readonly (readonly [number, number])[]): void {
  v.lathe([0, 0, 0], [0, 0, h], [[0, r], [0.55, r * 0.97], [1, r * 0.86]], T.snow, { near: -5 });
  v.disc([0, 0, h], [0, 0, 1], r * 0.86, '#e6f1fa', { near: -4.9 });
  for (const [g, k] of drifts) {
    const [x, y] = [Math.cos(g) * 0.92 * r, Math.sin(g) * 0.92 * r];
    v.mass([{ at: [x, y, 0.03], r: [k * 1.7, k, k * 0.55] }, { at: [x + k * 0.9, y + 0.02, 0.03], r: [k, k * 0.7, k * 0.36] }], T.snow, { near: y > 0 ? 8 + y : -4.8 });
  }
}
