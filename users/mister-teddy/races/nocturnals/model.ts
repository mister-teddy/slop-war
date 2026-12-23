// Nocturnal bodies and furniture: eyes that shine, velvet with a lace hem, leather wings, and candles on everything.
import type { PaintColor } from '@slopwar/api';
import { TAU, UP, add, mid, mul, pens, visage, type Fill, type FolkFrame, type V3, type View, type Visage, type VisageFrame } from '@slopwar/api/kit';
import { C, T } from './art.ts';

export const { model, picture } = pens(C.ink);

/** A head with eyes that catch the light, `r` wide. */
export function nightHead(v: View, H: V3, o: Omit<Visage, 'eyes'> & { gaze?: { r: number; at?: V3; white?: PaintColor; brow?: number } }): VisageFrame {
  const { gaze, ...rest } = o;
  const { r = 0.085, at = [0.18, 0.13, 0.06], white = C.moon } = gaze ?? {};
  const f = visage(v, H, { ...rest, eyes: { r, at, white, iris: C.ink, lid: typeof o.fur === 'string' ? o.fur : o.fur[1], ...(gaze?.brow === undefined ? {} : { brow: gaze.brow }) } });
  for (const y of [1, -1]) {
    const n: V3 = [0.8, 0.52 * y, 0.28];
    if (v.sees(n) > 0.04) v.glow(f.at(at[0], at[1] * y, at[2]), r * 2.3 * f.s, C.moon, { part: o.part ?? 'head', near: f.on(n, 0.5) });
  }
  return f;
}

/** Scallops of lace along an arc of radius `r` about `at`, on the side the camera sees. */
export function lace(v: View, at: V3, r: number, w: number, o: { part?: string; near: number; flat?: number; stroke?: PaintColor }): void {
  const g0 = Math.atan2(v.c, v.s);
  const pts = Array.from({ length: 15 }, (_, i): V3 => {
    const g = g0 + (i / 14 - 0.5) * Math.PI;
    return add(at, [Math.cos(g) * r, Math.sin(g) * r * (o.flat ?? 1), i % 2 ? -w : 0]);
  });
  v.curve(pts, o.stroke ?? C.lace, w * 0.9, o);
}

/** A gown from the chest to the ground, `r` wide at the hem. */
export function gown(v: View, f: FolkFrame, r: number, fill: Fill = T.velvet, o: { hem?: PaintColor; part?: string } = {}): number {
  const { part = 'body' } = o;
  const near = v.lathe([0, 0, 0.03], add(f.chest, [-0.02, 0, 0.02]), [[0, r], [0.25, r * 0.88], [0.62, r * 0.6], [1, r * 0.56]], fill, { part, near: f.body + 1e-3 });
  lace(v, [0, 0, 0.13], r * 0.97, 0.09, { part, near: near + 1e-4, stroke: o.hem ?? C.lace });
  return near;
}

/** A cape off the shoulders with a high collar (parts `cape` and `body`). */
export function cape(v: View, f: FolkFrame, o: { len?: number; w?: number; fill?: Fill; lining?: Fill; collar?: number; hem?: number } = {}): void {
  const { len = 0.95, w = 0.62, fill = T.velvet, lining = T.team, collar = 0.3, hem: band = 0 } = o;
  const [r, l] = f.shoulders;
  const s = f.s;
  const z = Math.max(0.1, r[2] - len * s);
  const back = v.sees([-1, 0, 0.1]) > 0;
  const hem: V3[] = [[-0.5 * s, -w * s, z + 0.05], [-0.66 * s, -w * 0.5 * s, z - 0.05], [-0.64 * s, 0, z + 0.05], [-0.66 * s, w * 0.5 * s, z - 0.05], [-0.5 * s, w * s, z + 0.05]];
  const near = v.near([-0.5 * s, 0, 0.6 * s]);
  v.face([add(r, [-0.14 * s, 0.04, 0.1 * s]), add(l, [-0.14 * s, -0.04, 0.1 * s]), ...hem], back ? fill : lining, { part: 'cape', both: true, near });
  if (band) v.curve(hem.map((p) => add(p, [0.02, 0, band * s])), 'team', band * s, { part: 'cape', near: near + 5e-4 });
  v.curve(hem, C.lace, 0.05 * s, { part: 'cape', near: near + 1e-3 });
  if (!collar) return;
  for (const y of [1, -1]) v.blade(add(f.chest, [-0.12 * s, 0.1 * y * s, 0.2 * s]), add(f.chest, [-0.24 * s, 0.44 * y * s, (0.3 + collar) * s]), 0.2 * s, [1, -0.5 * y, 0.1], back ? fill : lining, { part: 'body', at: 0.5, near: v.near(f.chest) + (back ? 0.3 : -0.04) });
}

/** A leather wing on side `y` (parts `wing-r`, `wing-l`): `root`, `wrist` and `tip` are the right one's, the skin hangs back `depth`. */
export function leatherWing(v: View, y: 1 | -1, root: V3, wrist: V3, tip: V3, depth: number, fill: Fill, o: { bone?: Fill; r?: number; tatter?: number } = {}): void {
  const part = y > 0 ? 'wing-r' : 'wing-l';
  const { bone = T.bat, r = 0.05, tatter = 0.35 } = o;
  const side = (p: V3): V3 => [p[0], p[1] * y, p[2]];
  const [a, w, t] = [side(root), side(wrist), side(tip)];
  const drop: V3 = [-depth, 0, -depth * 0.12];
  const ends = [0.82, 0.5, 0.2].map((k): V3 => add(add(a, mul(add(t, mul(a, -1)), k)), mul(drop, 1.05 - k * 0.3)));
  const bay = (p: V3, q: V3): V3 => add(mid(p, q), mul(drop, -tatter));
  const near = v.near(mid(w, ends[1]!));
  v.face([a, w, t, bay(t, ends[0]!), ends[0]!, bay(ends[0]!, ends[1]!), ends[1]!, bay(ends[1]!, ends[2]!), ends[2]!, add(a, mul(drop, 0.75))], fill, { part, both: true, near, width: 0.026 });
  for (const e of ends.slice(0, 2)) v.line(w, e, typeof bone === 'string' ? bone : bone[1], r * 0.7, { part, near: near + 1e-3 });
  v.tube([a, w, t], [r * 1.3, r, r * 0.4], bone, { part, near: near + 2e-3, width: 0.022 });
  v.blade(w, add(w, [0.13, 0.04 * y, 0.12]), r, [0, 1, 0.3], T.bone, { part, near: near + 3e-3, at: 0.35 });
}

/** A candle `h` tall with its drips and light (part `flame`, or `part` for both). */
export function candle(v: View, at: V3, h: number, r: number, near: number, o: { part?: string; flame?: string; halo?: number; ghost?: boolean } = {}): void {
  const named = o.part ? { part: o.part } : {};
  const lit = o.flame ?? o.part ?? 'flame';
  const top = add(at, [0, 0, h]);
  const c = o.ghost ? C.ghost : C.flame;
  v.cyl(at, top, r, T.wax, { near, ...named });
  v.line(add(top, [-r * 0.5, r * 0.8, 0]), add(top, [-r * 0.5, r * 0.85, -h * 0.4]), T.wax[0], r * 0.5, { near: near + 1e-4, ...named });
  v.glow(add(top, [0, 0, r * 1.6]), o.halo ?? r * 4.2, c, { near: near + 2e-4, part: lit });
  v.lathe(add(top, [0, 0, r * 0.2]), [0, 0, r * 3.2], [[0, r * 0.3], [0.3, r * 0.62], [1, 0.004]], ['#fff8d8', c], { near: near + 3e-4, part: lit, width: 0.014 });
}

/** A headstone that has started to lean. Buildings only. */
export function headstone(v: View, at: V3, w: number, h: number, lean: number, near: number, fill: Fill = T.stone): void {
  const P = (x: number, z: number, d = 0): V3 => add(at, [x * w + z * h * lean, d, z * h - x * w * lean]);
  const arch = (d: number): V3[] => [P(-1, 0, d), P(-1, 0.62, d), P(-0.7, 0.88, d), P(0, 1, d), P(0.7, 0.88, d), P(1, 0.62, d), P(1, 0, d)];
  v.face(arch(-0.09), typeof fill === 'string' ? fill : fill[1], { near, both: true });
  v.face(arch(0), fill, { near: near + 1e-4, both: true });
  for (const z of [0.7, 0.52]) v.line(P(-0.45, z, 0.01), P(0.45, z, 0.01), typeof fill === 'string' ? fill : fill[1], w * 0.14, { near: near + 2e-4 });
}

/** Grave soil under a building, `r` wide, with cold mist creeping round it (parts `mist-a`, `mist-b`). */
export function plot(v: View, r: number, mist: readonly (readonly [number, number, number])[]): void {
  v.lathe([0, 0, 0], [0, 0, 0.12], [[0, r], [0.5, r * 0.97], [1, r * 0.86]], T.soil, { near: -5 });
  v.disc([0, 0, 0.12], UP, r * 0.86, '#4a4264', { near: -4.9 });
  for (const [i, [g, k, l]] of mist.entries()) {
    const at: V3 = [Math.cos(g * TAU) * r * 0.86, Math.sin(g * TAU) * r * 0.86, 0.08];
    v.mass([{ at, r: [l, k, k * 0.6] }, { at: add(at, [l * 0.6, 0.03, 0]), r: [l * 0.7, k * 0.7, k * 0.42] }], ['#c3ccf5', '#7580bd'], { near: at[1] > 0 ? 9 + at[1] : -4.8, part: i % 2 ? 'mist-a' : 'mist-b', outline: false });
  }
}

/** A window with someone home: a pointed arch, lit (part `glow`). Buildings only. */
export function lancet(v: View, at: V3, w: number, h: number, near: number, color: PaintColor = C.flame, part = 'glow'): void {
  const P = (x: number, z: number): V3 => add(at, [x * w, 0, z * h]);
  v.face([P(-1.35, -0.06), P(1.35, -0.06), P(1.35, 0.62), P(0, 1.16), P(-1.35, 0.62)], T.slate[1], { near, both: true });
  v.face([P(-1, 0), P(1, 0), P(1, 0.6), P(0, 1), P(-1, 0.6)], color, { near: near + 1e-4, both: true, part });
  v.line(P(0, 0), P(0, 1), T.slate[1], w * 0.24, { near: near + 2e-4 });
}
