// Timber-country structures, modelled in 3D and drawn once from the south by the units' camera (model.ts):
// log walls, team roofs seen from above, stone footings, brass and steam.
// Building space: x to the right, y toward the camera, z up; the footprint is x and y in -1..1.
import { linearGradient, radialGradient, type Clips, type Paint, type PaintColor, type Shape } from '@slopwar/api';
import { b } from './ids.ts';
import { C, FUR, S, bob, flash, gear, hide, puffs, pulse, recoil, shade, spin, steam, sway, throb, type Fur } from './art.ts';
import { add, flash3, picture, type V3, type View } from './model.ts';

/** A building is only seen from the south, so its shapes paint in the order they are drawn: back to front. */
const ORDER = { near: 0 } as const;
const BOTH = { near: 0, both: true } as const;

const STONE: Fur = [C.stone, C.darkStone];
const BRICK: Fur = ['#c4664a', '#7a3424'];
const EARTH: Fur = [C.dirt, '#4e321b'];
const SUNNY: [PaintColor, PaintColor] = ['team-light', 'team'];
const SHADY: [PaintColor, PaintColor] = ['team', 'team-dark'];
const SEAM = '#00000030';
const HOLE = '#2a1a10';
const UP: V3 = [0, 0, 1];
const FRONT: V3 = [0, 1, 0];

const r3 = (n: number): number => Math.round(n * 1000) / 1000;

interface Look {
  part?: string;
  stroke?: Paint | false;
}
/** A flat polygon with its own paint (a gradient across a roof, a glowing pane). */
function poly(v: View, pts: readonly V3[], fill: Paint, o: Look = {}): void {
  const edge = o.stroke === false ? {} : { stroke: o.stroke ?? C.ink, width: 0.018 };
  v.paint(0, [{ ...(o.part ? { part: o.part } : {}), shape: 'poly', points: pts.map((p) => v.at(p)), fill, ...edge }]);
}
/** A paint going from the first stop at `a` to the second at `b`, on screen. */
const fade = (v: View, a: V3, b: V3, stops: readonly [PaintColor, PaintColor]): Paint => linearGradient(v.at(a), v.at(b), [stops[0], stops[1]]);

/** A soft shadow on the ground, cast back and to the right. */
function shadow(v: View, x0: number, x1: number, y0: number, y1: number): void {
  const d = 0.06;
  poly(v, [[x0, y1, 0], [x1, y1, 0], [x1 + d, y1 - d, 0], [x1 + d, y0 - d, 0], [x0 + d, y0 - d, 0], [x0, y0, 0]], '#0000002e', { stroke: false });
}

/** A footing slab `h` tall. */
function plinth(v: View, x0: number, x1: number, y0: number, y1: number, h = 0.08, fill: Fur = STONE): void {
  v.box([(x0 + x1) / 2, (y0 + y1) / 2, h / 2], [(x1 - x0) / 2, (y1 - y0) / 2, h / 2], fill, ORDER);
  for (let x = x0 + 0.22; x < x1 - 0.1; x += 0.27) v.line([x, y1, 0.012], [x, y1, h - 0.012], SEAM, 0.014, ORDER);
}

type Kind = 'logs' | 'stone' | 'brick';
const WALLS: Record<Kind, Fur> = { logs: FUR.wood, stone: STONE, brick: BRICK };

/**
 * A wall facing the camera at y, `n` courses high, from `base` up to `top` (or a top sloping from
 * top[0] at x0 to top[1] at x1). Logs show their round ends at the corners in `ends`.
 */
function wall(v: View, x0: number, x1: number, y: number, top: number | readonly [number, number], n: number, o: { kind?: Kind; ends?: readonly number[]; base?: number } = {}): void {
  const kind = o.kind ?? 'logs';
  const z0 = o.base ?? 0;
  const [zl, zr] = typeof top === 'number' ? [top, top] : top;
  v.face([[x0, y, z0], [x0, y, zl], [x1, y, zr], [x1, y, z0]], WALLS[kind], BOTH);
  const h = (Math.min(zl, zr) - z0) / n;
  const cut = (z: number, x: number, edge: number): number => (edge >= z ? x : x0 + ((z - zl) / (zr - zl)) * (x1 - x0));
  const logs = kind === 'logs';
  for (let z = z0 + h; z < Math.max(zl, zr) - 0.03; z += h) v.line([cut(z, x0, zl), y, z], [cut(z, x1, zr), y, z], logs ? C.darkWood : SEAM, logs ? 0.016 : 0.012, ORDER);
  for (const x of o.ends ?? (logs ? [x0, x1] : [])) {
    const edge = x === x0 ? zl : zr;
    for (let z = z0 + h / 2; z < edge; z += h) v.disc([x, y + 0.02, z], FRONT, h * 0.55, C.plank, { ...ORDER, stroke: C.darkWood, width: 0.012 });
  }
}

/** The triangle of wall under a gable facing the camera, from z0 across x0..x1 up to z1. */
function gable(v: View, x0: number, x1: number, y: number, z0: number, z1: number, n: number, kind: Kind = 'logs'): void {
  const xm = (x0 + x1) / 2;
  v.face([[x0, y, z0], [x1, y, z0], [xm, y, z1]], WALLS[kind], BOTH);
  for (let i = 1; i < n; i++) {
    const [z, w] = [z0 + ((z1 - z0) * i) / n, ((x1 - x0) / 2) * (1 - i / n)];
    v.line([xm - w, y, z], [xm + w, y, z], kind === 'logs' ? C.darkWood : SEAM, 0.016, ORDER);
  }
}

/**
 * A gable roof whose ridge runs away from the camera, from y1 back to y0: its left slope is in the sun.
 * Built against a bigger roof, its eaves end sooner, at `valley`.
 */
function frontRoof(v: View, x0: number, x1: number, y0: number, y1: number, eave: number, ridge: number, o: { n?: number; valley?: number } = {}): void {
  const xm = (x0 + x1) / 2;
  const [n, back] = [o.n ?? 3, o.valley ?? y0];
  for (const [x, stops] of [[x0, SUNNY], [x1, SHADY]] as const) {
    poly(v, [[x, y1, eave], [xm, y1, ridge], [xm, y0, ridge], [x, back, eave]], fade(v, [xm, y1, ridge], [x, y1, ridge], stops));
    for (let i = 1; i < n; i++) {
      const k = i / n;
      const [cx, cz] = [x + (xm - x) * k, eave + (ridge - eave) * k];
      v.line([cx, y1, cz], [cx, back + (y0 - back) * k, cz], SEAM, 0.016, ORDER);
    }
  }
  poly(v, [[x0, y1, eave], [xm, y1, ridge], [x1, y1, eave], [x1, y1, eave - 0.06], [xm, y1, ridge - 0.06], [x0, y1, eave - 0.06]], 'team-dark');
  v.limb([xm, y1 + 0.01, ridge + 0.015], [xm, y0, ridge + 0.015], 0.032, FUR.wood, ORDER);
}

/** A roof sloping up from its front eave at yf to its ridge at yr, facing the camera (a lean-to, or a gable hiding its back slope). */
function sideRoof(v: View, x0: number, x1: number, yr: number, yf: number, eave: number, ridge: number, n = 4): void {
  poly(v, [[x0, yf, eave], [x1, yf, eave], [x1, yr, ridge], [x0, yr, ridge]], fade(v, [x0, yr, ridge], [x1, yf, eave], SUNNY));
  for (let i = 1; i < n; i++) {
    const [y, z] = [yf + ((yr - yf) * i) / n, eave + ((ridge - eave) * i) / n];
    v.line([x0, y, z], [x1, y, z], SEAM, 0.016, ORDER);
  }
  poly(v, [[x0, yf, eave], [x1, yf, eave], [x1, yf, eave - 0.06], [x0, yf, eave - 0.06]], 'team-dark');
  v.limb([x0 - 0.01, yr, ridge + 0.015], [x1 + 0.01, yr, ridge + 0.015], 0.032, FUR.wood, ORDER);
}

/** A hipped roof over x0..x1 and y0..y1: its front and both ends show; a pyramid when `inset` is half its width. Returns its peak. */
function hipRoof(v: View, x0: number, x1: number, y0: number, y1: number, eave: number, ridge: number, inset: number): V3 {
  const ym = (y0 + y1) / 2;
  const [xa, xb] = [x0 + inset, x1 - inset];
  poly(v, [[x0, y0, eave], [x0, y1, eave], [xa, ym, ridge]], 'team-light');
  poly(v, [[x1, y1, eave], [x1, y0, eave], [xb, ym, ridge]], 'team-dark');
  poly(v, [[x0, y1, eave], [x1, y1, eave], [xb, ym, ridge], [xa, ym, ridge]], fade(v, [xa, ym, ridge], [xb, y1, eave], SUNNY));
  for (const k of [1 / 3, 2 / 3]) {
    const [y, z, d] = [y1 + (ym - y1) * k, eave + (ridge - eave) * k, inset * k];
    v.line([x0 + d, y, z], [x1 - d, y, z], SEAM, 0.016, ORDER);
  }
  poly(v, [[x0, y1, eave], [x1, y1, eave], [x1, y1, eave - 0.05], [x0, y1, eave - 0.05]], 'team-dark');
  if (xb - xa > 0.05) v.limb([xa, ym, ridge + 0.015], [xb, ym, ridge + 0.015], 0.03, FUR.wood, ORDER);
  return [(xa + xb) / 2, ym, ridge];
}

/** A cone `h` tall on a round base at `at` (a tower roof, a hive cap). */
function cone(v: View, at: V3, r: number, h: number, o: { part?: string; stops?: readonly [PaintColor, PaintColor] } = {}): V3 {
  const [bx, by] = v.at(at);
  const ay = v.at(add(at, [0, 0, h]))[1];
  const ry = r * 0.6;
  const a = Math.asin(Math.min(0.95, ry / (by - ay)));
  const rim = Array.from({ length: 9 }, (_, i): [number, number] => {
    const t = Math.PI + a - (i / 8) * (Math.PI + 2 * a);
    return [r3(bx + Math.cos(t) * r), r3(by + Math.sin(t) * ry)];
  });
  const stops = o.stops ?? ['team-light', 'team-dark'];
  const part = o.part ? { part: o.part } : {};
  v.paint(0, [
    { ...part, shape: 'poly', points: [[bx, ay], ...rim], fill: linearGradient([r3(bx - r), by], [r3(bx + r), by], [stops[0], stops[1]]), stroke: C.ink, width: 0.018 },
    ...[3, 5].map((i): Shape => ({ ...part, shape: 'line', from: [bx, ay], to: rim[i]!, stroke: SEAM, width: 0.014 })),
  ]);
  return add(at, [0, 0, h]);
}

/** The front of a hoop around an upright cylinder at (x, y), from z0 up to z1: a drum under a dome, a band on a tank. */
function band(v: View, x: number, y: number, r: number, z0: number, z1: number, stops: readonly [PaintColor, PaintColor], part?: string): void {
  const [cx, lo] = v.at([x, y, z0]);
  const hi = v.at([x, y, z1])[1];
  const [k, ry] = [0.5523, 0.6 * r];
  const P = (px: number, py: number): [number, number] => [r3(px), r3(py)];
  v.paint(0, [{
    ...(part ? { part } : {}), shape: 'curve', start: P(cx - r, hi), closed: true,
    segments: [
      { cp1: P(cx - r, hi + k * ry), cp2: P(cx - k * r, hi + ry), to: P(cx, hi + ry) },
      { cp1: P(cx + k * r, hi + ry), cp2: P(cx + r, hi + k * ry), to: P(cx + r, hi) },
      { cp1: P(cx + r, lo), to: P(cx + r, lo) },
      { cp1: P(cx + r, lo + k * ry), cp2: P(cx + k * r, lo + ry), to: P(cx, lo + ry) },
      { cp1: P(cx - k * r, lo + ry), cp2: P(cx - r, lo + k * ry), to: P(cx - r, lo) },
    ],
    fill: linearGradient(P(cx - r, lo), P(cx + r, lo), [stops[0], stops[1]]), stroke: C.ink, width: 0.016,
  }]);
}

/** An upright barrel with iron hoops standing on `z0`. */
function barrel(v: View, x: number, y: number, r: number, h: number, lid: Paint, z0 = 0): void {
  v.cyl([x, y, z0], [x, y, z0 + h], r, FUR.wood, { ...ORDER, cap: lid });
  for (const k of [0.25, 0.75]) band(v, x, y, r + 0.004, z0 + h * k - 0.015, z0 + h * k + 0.015, [C.iron, C.ink]);
}

/** A lit window on a wall facing the camera; its glass is the part 'windows'. */
function pane(v: View, x: number, y: number, z: number, w: number, h: number): void {
  const rect = (e: number): V3[] => [[x - w / 2 - e, y, z - e], [x - w / 2 - e, y, z + h + e], [x + w / 2 + e, y, z + h + e], [x + w / 2 + e, y, z - e]];
  poly(v, rect(0.024), C.darkWood);
  const [cx, cy] = v.at([x, y, z + h / 2]);
  poly(v, rect(0), radialGradient(cx, cy, Math.max(w, h), ['#fff1b0', '#ffa83a']), { part: 'windows', stroke: false });
  v.line([x, y, z], [x, y, z + h], C.darkWood, 0.016, ORDER);
  v.line([x - w / 2, y, z + h / 2], [x + w / 2, y, z + h / 2], C.darkWood, 0.016, ORDER);
}

/** An arched opening on a wall facing the camera. */
function arch(x: number, y: number, w: number, h: number, z0 = 0): V3[] {
  const top = Array.from({ length: 7 }, (_, i): V3 => [x - Math.cos((i / 6) * Math.PI) * (w / 2), y, z0 + h * 0.72 + Math.sin((i / 6) * Math.PI) * h * 0.28]);
  return [[x - w / 2, y, z0], ...top, [x + w / 2, y, z0]];
}

/** An arched plank door with a brass knob. */
function door(v: View, x: number, y: number, w: number, h: number): void {
  poly(v, arch(x, y, w, h), fade(v, [x, y, h], [x, y, 0], ['#7a4e2a', '#3a2412']));
  v.line([x, y, 0.01], [x, y, h - 0.01], '#00000055', 0.014, ORDER);
  v.disc([x + w * 0.28, y + 0.005, h * 0.42], FRONT, 0.022, C.brass, ORDER);
}

/** The clan's paw on a team shield facing the camera. */
function paw(v: View, x: number, y: number, z: number, r: number): void {
  v.disc([x, y, z], FRONT, r, 'team', { ...ORDER, stroke: C.ink, width: 0.018 });
  v.disc([x, y, z - r * 0.2], FRONT, r * 0.36, C.canvas, ORDER);
  for (const d of [-0.42, -0.14, 0.14, 0.42]) v.disc([x + d * r, y, z + r * (Math.abs(d) < 0.2 ? 0.42 : 0.28)], FRONT, r * 0.13, C.canvas, ORDER);
}

/** A team pennant flying right from a pole standing at `at`: `sway` the 'flag'. */
function pennant(v: View, at: V3, h: number): void {
  const top = add(at, [0, 0, h]);
  v.limb(at, top, 0.016, FUR.wood, ORDER);
  v.face([top, add(top, [h * 0.55, 0, -h * 0.14]), add(top, [0, 0, -h * 0.32])], 'team', { ...BOTH, part: 'flag' });
}

/** A square chimney rising to `top` out of a roof met at zl and zr across its front; returns its mouth. */
function chimney(v: View, x: number, y: number, w: number, zl: number, zr: number, top: number, fill: Fur = STONE): V3 {
  const f = y + w;
  v.face([[x - w, f, zl], [x - w, f, top], [x + w, f, top], [x + w, f, zr]], fill, BOTH);
  v.line([x - w, f, top - 0.14], [x + w, f, top - 0.14], SEAM, 0.012, ORDER);
  v.box([x, y, top + 0.03], [w + 0.025, w + 0.025, 0.03], fill, ORDER);
  poly(v, [[x - w * 0.6, y - w * 0.6, top + 0.061], [x + w * 0.6, y - w * 0.6, top + 0.061], [x + w * 0.6, y + w * 0.6, top + 0.061], [x - w * 0.6, y + w * 0.6, top + 0.061]], HOLE, { stroke: false });
  return [x, y, top + 0.07];
}

/** A palisade of sharpened stakes facing the camera at y, `h` tall, `n` stakes from x0 to x1. */
function stakes(v: View, x0: number, x1: number, y: number, h: number, n: number): void {
  const w = (x1 - x0) / n;
  const pts: V3[] = [[x0, y, 0]];
  for (let i = 0; i < n; i++) pts.push([x0 + i * w, y, h], [x0 + (i + 0.5) * w, y, h + 0.08]);
  pts.push([x1, y, h], [x1, y, 0]);
  poly(v, pts, fade(v, [0, y, h + 0.08], [0, y, 0], [C.plank, C.darkWood]));
  for (let i = 1; i < n; i++) v.line([x0 + i * w, y, 0.02], [x0 + i * w, y, h], C.darkWood, 0.014, ORDER);
}

/** Steam puffs `prefix`0..n at a stack's mouth, over everything else: animate them with `steam`. */
function smoke(v: View, at: V3, n = 2, prefix = 'steam'): void {
  v.paint(1, puffs(...v.at(at), n, prefix));
}

/** A cog turned square to the camera, so `spin` turns it true. */
function cog(v: View, at: V3, r: number, teeth: number, part: string, fill?: Paint): void {
  v.paint(0, gear(...v.at(at), r, teeth, part, fill));
}

// --- Lodge & Fortress -------------------------------------------------------------

function lodgeArt(v: View): Clips {
  shadow(v, -0.95, 0.9, -0.62, 0.9);
  plinth(v, -0.97, 0.97, -0.6, 0.92);
  for (const s of [-1, 1]) {
    const [xo, xi] = [0.92 * s, 0.58 * s];
    wall(v, Math.min(xo, xi), Math.max(xo, xi), 0.5, s < 0 ? [0.36, 0.6] : [0.6, 0.36], 3, { ends: [xo] });
    pane(v, 0.76 * s, 0.5, 0.1, 0.13, 0.15);
    const [ro, ri] = [0.97 * s, 0.54 * s];
    poly(v, [[ro, 0.58, 0.33], [ri, 0.58, 0.64], [ri, -0.52, 0.64], [ro, -0.52, 0.33]], fade(v, [ri, 0.58, 0.64], [ro, 0.58, 0.64], s < 0 ? SUNNY : SHADY));
    v.line([0.755 * s, 0.58, 0.485], [0.755 * s, -0.52, 0.485], SEAM, 0.016, ORDER);
    poly(v, [[ro, 0.58, 0.33], [ri, 0.58, 0.64], [ri, 0.58, 0.58], [ro, 0.58, 0.27]], 'team-dark');
  }
  wall(v, -0.6, 0.6, 0.66, 0.5, 5);
  gable(v, -0.6, 0.6, 0.66, 0.5, 1.06, 3);
  paw(v, 0, 0.66, 0.73, 0.12);
  door(v, 0, 0.66, 0.26, 0.32);
  for (const s of [-1, 1]) pane(v, 0.38 * s, 0.66, 0.15, 0.2, 0.18);
  frontRoof(v, -0.76, 0.76, -0.64, 0.76, 0.44, 1.12);
  const roof = (x: number): number => 1.12 - (0.68 * Math.abs(x)) / 0.76;
  const mouth = chimney(v, 0.38, -0.3, 0.08, roof(0.3), roof(0.46), 1.2);
  pennant(v, [-0.88, 0.8, 0.08], 0.62);
  smoke(v, mouth);
  return {
    idle: [...steam(2, 1.8), sway('flag', 2.4, 10), pulse('windows', 3, 0.7)],
    attack: [...steam(2, 0.8), sway('flag', 1, 14), pulse('windows', 1, 0.7)],
  };
}

export const lodge = b.building({
  name: 'Lodge',
  desc: 'Timber headquarters. Trains Hardhats and stores what they gather.',
  role: 'townhall', footprint: 'large', hp: 1500, armor: 1, trains: ['hardhat'],
  art: picture(lodgeArt),
  sound: { ready: S.horn, death: S.crash },
});

function fortressArt(v: View): Clips {
  shadow(v, -0.95, 0.9, -0.72, 0.9);
  plinth(v, -0.97, 0.97, -0.7, 0.92, 0.1);
  wall(v, -0.6, 0.6, 0.3, 0.56, 4, { kind: 'stone' });
  gable(v, -0.6, 0.6, 0.3, 0.56, 1.0, 3);
  paw(v, 0, 0.3, 0.74, 0.11);
  for (const s of [-1, 1]) pane(v, 0.36 * s, 0.3, 0.3, 0.16, 0.16);
  frontRoof(v, -0.74, 0.74, -0.7, 0.4, 0.44, 1.06);
  v.box([0, -0.18, 0.98], [0.26, 0.22, 0.12], STONE, ORDER);
  v.mass([{ at: [0, -0.18, 1.22], r: 0.2 }], FUR.steel, ORDER);
  band(v, 0, -0.18, 0.21, 1.1, 1.22, [C.steel, C.darkSteel]);
  for (const a of [-0.6, 0, 0.6]) v.disc([Math.sin(a) * 0.21, -0.18 + Math.cos(a) * 0.21, 1.16], [Math.sin(a), Math.cos(a), 0], 0.02, C.brass, ORDER);
  v.cyl([0.17, -0.1, 1.27], [0.58, -0.1, 1.27], 0.065, FUR.iron, { ...ORDER, part: 'cannon', cap: C.ink });
  v.cyl([0.5, -0.1, 1.27], [0.58, -0.1, 1.27], 0.078, FUR.brass, { ...ORDER, part: 'cannon', cap: C.ink });
  for (const s of [-1, 1]) {
    const [x, y] = [0.74 * s, 0.56];
    v.cyl([x, y, 0.1], [x, y, 0.72], 0.2, STONE, { ...ORDER, cap: C.stone });
    band(v, x, y, 0.22, 0.7, 0.82, STONE);
    poly(v, [[x - 0.025, y + 0.2, 0.4], [x - 0.025, y + 0.2, 0.58], [x + 0.025, y + 0.2, 0.58], [x + 0.025, y + 0.2, 0.4]], HOLE, { stroke: false });
    const peak = cone(v, [x, y, 0.82], 0.25, 0.4);
    if (s < 0) pennant(v, peak, 0.22);
  }
  stakes(v, -0.56, 0.56, 0.74, 0.4, 8);
  poly(v, arch(0, 0.745, 0.3, 0.32), fade(v, [0, 0.74, 0.32], [0, 0.74, 0], ['#5a3a22', HOLE]));
  for (const z of [0.08, 0.2]) v.line([-0.15, 0.745, z], [0.15, 0.745, z], C.iron, 0.024, ORDER);
  flash3(v, [0.64, -0.1, 1.27], 0.9);
  return {
    idle: [pulse('windows', 3, 0.7), hide('flash'), sway('flag', 2.4, 10)],
    attack: [recoil('cannon', 2, 0.12), flash('flash', 2), pulse('windows', 1, 0.7), sway('flag', 1, 14)],
  };
}

export const fortress = b.building({
  name: 'Fortress Lodge',
  desc: 'The Lodge armored in stone with a boulder cannon on the roof. Still trains Hardhats and takes resources.',
  role: 'defense', upgradeOf: 'lodge', requires: ['workshop'], footprint: 'large', hp: 1500, armor: 3, gas: 'low',
  weapons: [{ name: 'Roof Cannon', damage: 40, cooldown: 2, range: 6, targets: 'ground', splash: { radius: 1.25, falloff: 'linear' }, projectile: { speed: 16, look: 'shell' } }],
  art: picture(fortressArt),
  sound: { attack: S.mortar, ready: S.horn, death: S.crash },
});

// --- economy ------------------------------------------------------------------------

function cellarArt(v: View): Clips {
  shadow(v, -0.88, 0.86, -0.78, 0.84);
  v.mass([{ at: [0, -0.22, 0.32], r: [0.84, 0.66, 0.52] }], ['#86b24e', '#3f6424'], ORDER);
  for (const [x, y, z] of [[-0.45, -0.42, 0.74], [-0.1, -0.62, 0.66], [0.62, -0.12, 0.56], [-0.66, 0.0, 0.5]] as const) v.disc([x, y, z], UP, 0.07, C.leaf, ORDER);
  for (const [x, y, z] of [[-0.3, -0.55, 0.74], [0.3, -0.62, 0.64]] as const) v.disc([x, y, z], UP, 0.03, C.honey, ORDER);
  v.cyl([0.42, -0.42, 0.68], [0.42, -0.42, 0.98], 0.05, FUR.iron, { ...ORDER, cap: C.ink });
  wall(v, -0.4, 0.4, 0.5, 0.34, 3, { kind: 'stone' });
  gable(v, -0.4, 0.4, 0.5, 0.34, 0.68, 2);
  door(v, 0, 0.505, 0.3, 0.32);
  v.glow([0.28, 0.52, 0.24], 0.1, '#ffc23a', { ...ORDER, part: 'windows' });
  v.disc([0.28, 0.52, 0.24], FRONT, 0.03, C.flame, { ...ORDER, part: 'windows', stroke: C.darkBrass, width: 0.012 });
  frontRoof(v, -0.52, 0.52, 0.08, 0.6, 0.26, 0.74, { n: 2 });
  for (const [x, y, s] of [[-0.7, 0.5, 1], [-0.5, 0.7, 0.85], [0.68, 0.58, 1]] as const) {
    v.mass([{ at: [x, y, 0.12 * s], r: 0.12 * s }], [C.honey, C.darkBrass], ORDER);
    v.disc([x, y, 0.235 * s], UP, 0.075 * s, C.canvas, { ...ORDER, stroke: C.darkCanvas, width: 0.01 });
  }
  smoke(v, [0.42, -0.42, 1.0], 1);
  return { idle: [...steam(1, 2.4), pulse('windows', 2, 0.6)] };
}

export const cellar = b.building({
  name: 'Honey Cellar',
  desc: 'A root cellar stocked with honey pots. Feeds 8 more supply.',
  role: 'supply', footprint: 'small', hp: 400, armor: 1,
  art: picture(cellarArt),
  sound: { ready: S.whack, death: S.crash },
});

function sapTapArt(v: View): Clips {
  shadow(v, -0.94, 0.92, -0.68, 0.88);
  plinth(v, -0.96, 0.96, -0.66, 0.9, 0.1);
  const [wx, wy] = [-0.44, 0.18];
  v.limb([wx, -0.24, 0.1], [wx, wy, 0.92], 0.035, FUR.wood, ORDER);
  v.cyl([wx, wy, 0.1], [wx, wy, 0.28], 0.3, STONE, { ...ORDER, cap: C.darkStone });
  const [px, py] = v.at([wx, wy, 0.28]);
  v.disc([wx, wy, 0.285], UP, 0.24, radialGradient(px, py, 0.24, ['#fff1b0', C.honey]), { ...ORDER, part: 'sap' });
  v.line([wx, wy, 0.3], [wx, wy, 0.9], C.iron, 0.03, ORDER);
  for (const x of [wx - 0.32, wx + 0.32]) v.limb([x, wy + 0.04, 0.1], [wx, wy, 0.92], 0.035, FUR.wood, ORDER);
  v.line([wx - 0.22, wy + 0.03, 0.42], [wx + 0.22, wy + 0.03, 0.42], C.darkWood, 0.03, ORDER);
  cog(v, [wx, wy + 0.04, 0.92], 0.2, 6, 'gear');
  v.limb([-0.12, 0.12, 0.2], [0.12, 0.12, 0.2], 0.04, FUR.iron, ORDER);
  const [tx, ty] = [0.44, -0.12];
  v.cyl([tx, ty, 0.1], [tx, ty, 0.9], 0.36, FUR.copper, { ...ORDER, cap: C.copper });
  v.mass([{ at: [tx, ty, 0.9], r: [0.36, 0.36, 0.26] }], FUR.team, ORDER);
  band(v, tx, ty, 0.37, 0.78, 0.9, [C.copper, C.darkCopper]);
  band(v, tx, ty, 0.365, 0.42, 0.56, ['team-light', 'team-dark']);
  for (const a of [-1, -0.5, 0, 0.5, 1]) v.disc([tx + Math.sin(a) * 0.37, ty + Math.cos(a) * 0.37, 0.84], [Math.sin(a), Math.cos(a), 0], 0.018, C.brass, ORDER);
  v.disc([tx - 0.16, ty + 0.33, 0.68], [-0.4, 0.9, 0], 0.06, C.canvas, { ...ORDER, stroke: C.darkBrass, width: 0.016 });
  v.cyl([tx, ty, 1.1], [tx, ty, 1.22], 0.05, FUR.brass, { ...ORDER, cap: C.ink });
  barrel(v, -0.8, 0.6, 0.1, 0.24, C.honey, 0.1);
  barrel(v, -0.6, 0.74, 0.1, 0.24, C.plank, 0.1);
  barrel(v, tx, ty + 0.5, 0.09, 0.13, C.honey, 0.1);
  v.limb([tx, ty + 0.34, 0.36], [tx, ty + 0.48, 0.34], 0.025, FUR.brass, ORDER);
  v.mass([{ at: [tx, ty + 0.5, 0.28], r: 0.03 }], [C.honey, C.darkBrass], { ...ORDER, part: 'drip' });
  smoke(v, [tx, ty, 1.24]);
  return {
    idle: [spin('gear', 3), bob('drip', 1.4, 0.06), pulse('sap', 2, 0.6), ...steam(2, 1.8)],
    attack: [spin('gear', 1), bob('drip', 0.6, 0.08), pulse('sap', 0.6, 0.6), ...steam(2, 0.8)],
  };
}

export const sapTap = b.building({
  name: 'Sap Tap',
  desc: 'A pump rig that draws amber gas sap from a vent.',
  role: 'gas', footprint: 'medium', hp: 500, armor: 1,
  art: picture(sapTapArt),
  sound: { ready: S.steam, death: S.crash },
});

// --- production ---------------------------------------------------------------------

function denArt(v: View): Clips {
  shadow(v, -0.95, 0.6, -0.66, 0.84);
  plinth(v, -0.96, 0.6, -0.62, 0.82);
  wall(v, -0.9, 0.52, 0.4, 0.56, 4);
  pane(v, 0.22, 0.405, 0.1, 0.2, 0.18);
  sideRoof(v, -0.98, 0.6, -0.22, 0.48, 0.5, 1.08);
  const roofAt = 0.5 + (0.58 * (0.48 - 0.02)) / 0.7;
  const mouth = chimney(v, 0.3, -0.05, 0.07, roofAt, roofAt, 1.2);
  const [x0, x1, y] = [-0.66, -0.1, 0.64];
  const xm = (x0 + x1) / 2;
  wall(v, x0, x1, y, 0.5, 4);
  gable(v, x0, x1, y, 0.5, 0.86, 2);
  poly(v, [[xm - 0.15, y + 0.005, 0], [xm - 0.15, y + 0.005, 0.38], [xm + 0.15, y + 0.005, 0.38], [xm + 0.15, y + 0.005, 0]], fade(v, [xm, y, 0.38], [xm, y, 0], ['#7a4e2a', '#3a2412']));
  v.line([xm - 0.13, y + 0.01, 0.02], [xm + 0.13, y + 0.01, 0.36], C.plank, 0.03, ORDER);
  v.line([xm + 0.13, y + 0.01, 0.02], [xm - 0.13, y + 0.01, 0.36], C.plank, 0.03, ORDER);
  for (const s of [-1, 1]) {
    v.limb([xm - 0.09 * s, y + 0.02, 0.52], [xm + 0.06 * s, y + 0.02, 0.67], 0.012, FUR.wood, ORDER);
    v.face([[xm + 0.04 * s, y + 0.02, 0.66], [xm + 0.08 * s, y + 0.02, 0.61], [xm + 0.12 * s, y + 0.02, 0.66], [xm + 0.08 * s, y + 0.02, 0.71]], FUR.steel, BOTH);
  }
  v.disc([xm, y + 0.03, 0.58], FRONT, 0.055, 'team', { ...ORDER, stroke: C.ink, width: 0.014 });
  frontRoof(v, x0 - 0.06, x1 + 0.06, 0.05, y + 0.05, 0.47, 0.86, { n: 2, valley: 0.48 });
  v.limb([0.78, 0.36, 0], [0.78, 0.36, 0.56], 0.03, FUR.wood, ORDER);
  v.limb([0.62, 0.36, 0.48], [0.94, 0.36, 0.48], 0.026, FUR.wood, { ...ORDER, part: 'dummy' });
  v.mass([{ at: [0.78, 0.36, 0.4], r: [0.12, 0.1, 0.16] }, { at: [0.78, 0.36, 0.64], r: 0.085 }], [C.flame, C.darkBrass], { ...ORDER, part: 'dummy' });
  v.disc([0.78, 0.46, 0.4], FRONT, 0.06, 'team', { ...ORDER, part: 'dummy', stroke: C.ink, width: 0.012 });
  v.disc([0.78, 0.462, 0.4], FRONT, 0.025, C.canvas, { ...ORDER, part: 'dummy' });
  v.cyl([0.62, 0.76, 0.0], [0.62, 0.76, 0.14], 0.08, FUR.wood, { ...ORDER, cap: C.plank });
  v.limb([0.6, 0.76, 0.15], [0.74, 0.7, 0.36], 0.018, FUR.wood, ORDER);
  v.face([[0.72, 0.7, 0.32], [0.82, 0.7, 0.36], [0.78, 0.7, 0.44], [0.7, 0.7, 0.4]], FUR.steel, BOTH);
  pennant(v, [-0.86, -0.22, 1.1], 0.3);
  smoke(v, mouth, 1);
  return {
    idle: [sway('flag', 2.4, 10), pulse('windows', 3, 0.7), ...steam(1, 2.2)],
    attack: [sway('flag', 1, 14), sway('dummy', 0.5, 12), pulse('windows', 1, 0.7), ...steam(1, 1.2)],
  };
}

export const den = b.building({
  name: 'Den',
  desc: 'Log barracks. Trains Slingers, Timberjacks, Prowlers, Bruins, Shamans and Shades.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1, requires: ['cellar'],
  trains: ['slinger', 'timberjack', 'prowler', 'bruin', 'shaman', 'shade'],
  art: picture(denArt),
  sound: { ready: S.drum, death: S.crash },
});

function foundryArt(v: View): Clips {
  shadow(v, -0.95, 0.92, -0.58, 0.9);
  plinth(v, -0.97, 0.97, -0.56, 0.92);
  wall(v, -0.92, 0.92, 0.78, 0.58, 5, { kind: 'brick' });
  poly(v, arch(0.36, 0.785, 0.56, 0.44), fade(v, [0.36, 0.78, 0], [0.36, 0.78, 0.44], ['#ff9a3a', '#3a1a0a']));
  v.glow([0.36, 0.8, 0.16], 0.22, '#ff8a3a', { ...ORDER, part: 'forge' });
  for (const x of [0.16, 0.36, 0.56]) v.line([x, 0.79, 0.3], [x, 0.79, 0.42], C.iron, 0.02, ORDER);
  v.box([0.36, 0.84, 0.08], [0.1, 0.06, 0.06], FUR.iron, ORDER);
  cog(v, [-0.58, 0.8, 0.28], 0.17, 6, 'gear');
  cog(v, [-0.33, 0.8, 0.15], 0.1, 4, 'gear2', shade(...v.at([-0.33, 0.8, 0.15]), 0.1, FUR.steel));
  const teeth = [-0.5, -0.047, 0.407, 0.86];
  const tooth = (i: number): void => {
    const [yb, yf] = [teeth[i]!, teeth[i + 1]!];
    poly(v, [[-0.96, yf, 0.56], [0.96, yf, 0.56], [0.96, yb, 0.9], [-0.96, yb, 0.9]], fade(v, [-0.96, yb, 0.9], [0.96, yf, 0.56], SUNNY));
    const at = (x: number, k: number): V3 => [x, yf + (yb - yf) * k, 0.56 + 0.34 * k];
    if (i < 2) poly(v, [at(-0.96, 0.5), at(0.96, 0.5), at(0.96, 0.64), at(-0.96, 0.64)], fade(v, at(0, 0.5), at(0, 0.64), ['#00000060', '#00000000']), { stroke: false });
    poly(v, [at(-0.72, 0.66), at(0.72, 0.66), at(0.72, 0.9), at(-0.72, 0.9)], fade(v, at(0, 0.9), at(0, 0.66), ['#fff1b0', '#ffa83a']), { part: 'forge', stroke: C.darkSteel });
    for (const x of [-0.36, 0, 0.36]) v.line(at(x, 0.66), at(x, 0.9), C.darkSteel, 0.016, ORDER);
    v.line(at(-0.95, 0.985), at(0.95, 0.985), '#ffffff50', 0.02, ORDER);
  };
  tooth(0);
  v.cyl([-0.62, -0.28, 0.7], [-0.62, -0.28, 1.3], 0.12, BRICK, { ...ORDER, cap: HOLE });
  band(v, -0.62, -0.28, 0.135, 1.2, 1.28, FUR.brass);
  v.cyl([0.0, -0.3, 0.7], [0.0, -0.3, 1.08], 0.08, FUR.iron, { ...ORDER, cap: HOLE });
  band(v, 0.0, -0.3, 0.09, 1.0, 1.06, FUR.brass);
  tooth(1);
  tooth(2);
  poly(v, [[-0.96, 0.86, 0.56], [0.96, 0.86, 0.56], [0.96, 0.86, 0.5], [-0.96, 0.86, 0.5]], 'team-dark');
  smoke(v, [-0.62, -0.28, 1.32]);
  smoke(v, [0.0, -0.3, 1.1], 2, 'smoke');
  return {
    idle: [spin('gear', 6), spin('gear2', 3.4), pulse('forge', 2.4, 0.5), ...steam(2, 1.8), ...steam(2, 2.2, [-0.2, -0.5], 'smoke')],
    attack: [spin('gear', 1.6), spin('gear2', 0.9), pulse('forge', 0.5, 0.6), ...steam(2, 0.7), ...steam(2, 0.9, [-0.2, -0.5], 'smoke')],
  };
}

export const foundry = b.building({
  name: 'Foundry',
  desc: 'Brick machine works. Builds Firecarts, Snaptraps, Siege Crawlers, Harpooners and the Iron Kodiak.',
  role: 'production', footprint: 'large', hp: 1250, armor: 1, requires: ['den'],
  trains: ['firecart', 'snaptrap', 'crawler', 'harpooner', 'iron-kodiak'],
  art: picture(foundryArt),
  sound: { ready: S.clank, death: S.crash },
});

function aerieArt(v: View): Clips {
  shadow(v, -0.94, 0.92, -0.6, 0.9);
  plinth(v, -0.96, -0.04, -0.56, 0.4, 0.08);
  v.box([0.5, 0.48, 0.05], [0.45, 0.42, 0.05], FUR.wood, ORDER);
  for (const x of [0.2, 0.42, 0.64]) v.line([x, 0.06, 0.1], [x, 0.9, 0.1], C.darkWood, 0.012, ORDER);
  v.disc([0.5, 0.48, 0.105], UP, 0.26, 'team', { ...ORDER, stroke: C.ink, width: 0.016 });
  v.disc([0.5, 0.48, 0.106], UP, 0.15, C.canvas, ORDER);
  v.disc([0.5, 0.48, 0.107], UP, 0.08, 'team', ORDER);
  const ship: V3 = [0.42, 0.2, 1.12];
  v.disc([ship[0], ship[1], 0.11], UP, 0.3, '#00000030', ORDER);
  v.limb([0.88, -0.36, 0], [0.88, -0.36, 1.08], 0.03, FUR.iron, ORDER);
  v.limb([0.74, -0.36, 1.0], [0.96, -0.36, 1.0], 0.02, FUR.iron, ORDER);
  const legs = (y: number): void => {
    for (const x of [-0.82, -0.18]) v.limb([x, y, 0.08], [x * 0.9, y * 0.85, 0.82], 0.04, FUR.wood, ORDER);
    v.line([-0.8, y, 0.12], [-0.2, y * 0.9, 0.72], C.darkWood, 0.022, ORDER);
    v.line([-0.2, y, 0.12], [-0.8, y * 0.9, 0.72], C.darkWood, 0.022, ORDER);
  };
  legs(-0.42);
  legs(0.26);
  for (const z of [0.2, 0.34, 0.48, 0.62]) v.line([-0.08, 0.36, z], [0.04, 0.36, z], C.darkWood, 0.02, ORDER);
  for (const x of [-0.08, 0.04]) v.line([x, 0.36, 0.08], [x, 0.3, 0.86], C.wood, 0.022, ORDER);
  v.box([-0.5, -0.1, 0.86], [0.4, 0.4, 0.04], FUR.wood, ORDER);
  wall(v, -0.76, -0.24, 0.12, 1.16, 2, { base: 0.9 });
  pane(v, -0.5, 0.125, 0.93, 0.14, 0.1);
  const peak = hipRoof(v, -0.84, -0.16, -0.5, 0.16, 1.1, 1.4, 0.34);
  const pin = add(peak, [0, 0, 0.12]);
  v.limb(peak, pin, 0.014, FUR.iron, ORDER);
  v.face([pin, add(pin, [0.26, 0, -0.04]), add(pin, [0.26, 0, -0.09]), add(pin, [0, 0, -0.1])], 'team', { ...BOTH, part: 'sock' });
  v.line(add(pin, [0.09, 0, -0.01]), add(pin, [0.09, 0, -0.09]), C.white, 0.03, { ...ORDER, part: 'sock' });
  for (const x of [-0.9, -0.5, -0.1]) v.limb([x, 0.3, 0.9], [x, 0.3, 1.02], 0.015, FUR.wood, ORDER);
  v.limb([-0.9, 0.3, 1.0], [-0.1, 0.3, 1.0], 0.015, FUR.wood, ORDER);
  v.line([0.88, -0.36, 1.06], add(ship, [0.34, 0, 0]), C.darkWood, 0.012, { ...ORDER, part: 'balloon' });
  for (const x of [-0.08, 0.08]) v.line(add(ship, [x * 2.4, 0, -0.17]), add(ship, [x, 0, -0.3]), C.darkWood, 0.012, { ...ORDER, part: 'balloon' });
  v.box(add(ship, [0, 0, -0.34]), [0.12, 0.07, 0.05], FUR.wood, { ...ORDER, part: 'balloon' });
  v.face([add(ship, [-0.26, 0, 0.04]), add(ship, [-0.42, 0, 0.04]), add(ship, [-0.44, 0, 0.2]), add(ship, [-0.3, 0, 0.14])], FUR.canvas, { ...BOTH, part: 'balloon' });
  v.mass([{ at: ship, r: [0.34, 0.2, 0.2] }], FUR.team, { ...ORDER, part: 'balloon' });
  for (const z of [0.06, -0.06]) v.curve([add(ship, [-0.3, 0.11, z]), add(ship, [0, 0.24, z * 1.2]), add(ship, [0.3, 0.11, z])], '#ffffff60', 0.02, { ...ORDER, part: 'balloon' });
  return {
    idle: [sway('sock', 2, 8), bob('balloon', 2.6, 0.05), pulse('windows', 3, 0.7)],
    attack: [sway('sock', 0.8, 14), bob('balloon', 1.2, 0.08), pulse('windows', 1, 0.7)],
  };
}

export const aerie = b.building({
  name: 'Aerie',
  desc: 'A launch tower with a mooring mast. Builds Ambulloons, Flapjacks, Nightgliders, Lookouts and Ursa Major.',
  role: 'production', footprint: 'large', hp: 1300, armor: 1, requires: ['foundry'],
  trains: ['ambulloon', 'flapjack', 'nightglider', 'lookout', 'ursa-major'],
  art: picture(aerieArt),
  sound: { ready: S.prop, death: S.crash },
});

// --- tech & research ----------------------------------------------------------------

function workshopArt(v: View): Clips {
  shadow(v, -0.94, 0.92, -0.66, 0.86);
  plinth(v, -0.96, 0.96, -0.62, 0.88);
  poly(v, [[-0.08, 0.62, 0], [-0.08, 0.62, 0.5], [0.92, 0.62, 0.5], [0.92, 0.62, 0]], fade(v, [0, 0.62, 0.42], [0, 0.62, 0], ['#1e140c', '#4a3220']));
  v.box([0.4, 0.5, 0.25], [0.36, 0.1, 0.03], FUR.wood, ORDER);
  for (const x of [0.08, 0.72]) v.limb([x, 0.58, 0.0], [x, 0.58, 0.22], 0.025, FUR.wood, ORDER);
  cog(v, [0.56, 0.54, 0.36], 0.11, 6, 'saw', shade(...v.at([0.56, 0.54, 0.36]), 0.11, FUR.steel));
  v.box([0.18, 0.54, 0.31], [0.06, 0.05, 0.04], FUR.iron, ORDER);
  v.limb([0.22, 0.52, 0.29], [0.34, 0.52, 0.29], 0.012, FUR.wood, ORDER);
  for (const x of [0.36, 0.9]) v.limb([x, 0.66, 0.0], [x, 0.66, 0.5], 0.035, FUR.wood, ORDER);
  sideRoof(v, -0.1, 0.96, -0.52, 0.72, 0.5, 0.82, 4);
  const roofZ = (y: number): number => 0.5 + ((0.72 - y) / 1.24) * 0.32;
  v.cyl([0.62, -0.24, roofZ(-0.2)], [0.62, -0.24, 1.2], 0.06, FUR.iron, { ...ORDER, cap: HOLE });
  band(v, 0.62, -0.24, 0.07, 1.1, 1.15, FUR.brass);
  const [x0, x1, y] = [-0.9, -0.12, 0.56];
  wall(v, x0, x1, y, 0.48, 4);
  gable(v, x0, x1, y, 0.48, 1.0, 3);
  cog(v, [(x0 + x1) / 2, y + 0.01, 0.7], 0.15, 6, 'gear');
  pane(v, -0.72, y + 0.005, 0.14, 0.14, 0.18);
  door(v, -0.38, y + 0.005, 0.26, 0.34);
  frontRoof(v, x0 - 0.08, x1 + 0.08, -0.64, y + 0.1, 0.42, 1.06);
  smoke(v, [0.62, -0.24, 1.22]);
  return {
    idle: [spin('gear', 5), ...steam(2, 1.8), pulse('windows', 3, 0.7)],
    attack: [spin('gear', 1.2), spin('saw', 0.3), ...steam(2, 0.8), pulse('windows', 1, 0.7)],
  };
}

export const workshop = b.building({
  name: 'Workshop',
  desc: 'Tinkers improve gear: Honey Rush and Thick Hide for Slingers.',
  role: 'research', footprint: 'medium', hp: 850, armor: 1, requires: ['lodge'],
  art: picture(workshopArt),
  sound: { ready: S.clank, death: S.crash },
});

function armoryArt(v: View): Clips {
  shadow(v, -0.94, 0.92, -0.62, 0.86);
  plinth(v, -0.96, 0.96, -0.6, 0.88);
  const mouth = chimney(v, 0.5, -0.34, 0.1, 0.4, 0.4, 1.22);
  wall(v, -0.86, 0.86, 0.66, 0.5, 4, { kind: 'stone' });
  poly(v, arch(0.42, 0.665, 0.48, 0.42), fade(v, [0.42, 0.66, 0], [0.42, 0.66, 0.42], ['#ff9a3a', '#3a1a0a']));
  v.glow([0.42, 0.7, 0.14], 0.22, '#ff8a3a', { ...ORDER, part: 'forge' });
  for (const [a, b2] of [[[-0.72, 0.67, 0.08], [-0.28, 0.67, 0.42]], [[-0.28, 0.67, 0.08], [-0.72, 0.67, 0.42]]] as const) v.limb(a, b2, 0.018, FUR.wood, ORDER);
  for (const [x, d] of [[-0.3, 1], [-0.7, -1]] as const) v.face([[x, 0.67, 0.42], [x + 0.1 * d, 0.67, 0.46], [x + 0.06 * d, 0.67, 0.34]], FUR.steel, BOTH);
  paw(v, -0.5, 0.675, 0.25, 0.12);
  hipRoof(v, -0.95, 0.95, -0.6, 0.76, 0.42, 1.02, 0.45);
  v.box([0.42, 0.82, 0.08], [0.1, 0.05, 0.04], FUR.iron, ORDER);
  v.box([0.42, 0.82, 0.15], [0.14, 0.06, 0.03], FUR.iron, ORDER);
  for (const [x, z] of [[0.36, 0.3], [0.5, 0.34], [0.44, 0.42]] as const) v.mass([{ at: [x, 0.84, z], r: 0.025 }], [C.white, C.flame], { ...ORDER, part: 'sparks', outline: false });
  v.cyl([-0.76, 0.8, 0.08], [-0.76, 0.8, 0.26], 0.1, FUR.wood, { ...ORDER, cap: HOLE });
  for (const [dx, dy] of [[-0.04, 0], [0.04, -0.02], [0, 0.03]] as const) {
    v.limb([-0.76 + dx, 0.8 + dy, 0.2], [-0.76 + dx * 2.5, 0.8 + dy, 0.62], 0.012, FUR.wood, ORDER);
    v.face([[-0.76 + dx * 2.5 - 0.025, 0.8 + dy, 0.6], [-0.76 + dx * 2.5 + 0.025, 0.8 + dy, 0.6], [-0.76 + dx * 2.6, 0.8 + dy, 0.7]], FUR.steel, BOTH);
  }
  band(v, -0.76, 0.8, 0.105, 0.2, 0.23, [C.iron, C.ink]);
  smoke(v, mouth);
  return {
    idle: [pulse('forge', 2.2, 0.4), hide('sparks'), ...steam(2, 1.8)],
    attack: [pulse('forge', 0.4, 0.5), flash('sparks', 0.4), ...steam(2, 0.8)],
  };
}

export const armory = b.building({
  name: 'Armory',
  desc: 'Stone smithy. Unlocks tier 2 and plates the Siege Crawler.',
  role: 'tech', techLevel: 2, footprint: 'medium', hp: 1000, armor: 1, requires: ['den'],
  art: picture(armoryArt),
  sound: { ready: S.clank, death: S.crash },
});

function observatoryArt(v: View): Clips {
  v.paint(0, [[0.72, -0.8, 0.06], [0.88, -0.5, 0.045], [-0.82, -0.84, 0.05]].map(([x, y, r]): Shape => ({
    part: 'stars', shape: 'poly', fill: C.flame,
    points: [[x!, y! - r!], [x! + r! * 0.3, y! - r! * 0.3], [x! + r!, y!], [x! + r! * 0.3, y! + r! * 0.3], [x!, y! + r!], [x! - r! * 0.3, y! + r! * 0.3], [x! - r!, y!], [x! - r! * 0.3, y! - r! * 0.3]].map(([a, c]) => [r3(a!), r3(c!)] as [number, number]),
  })));
  shadow(v, -0.94, 0.92, -0.64, 0.86);
  plinth(v, -0.96, 0.96, -0.62, 0.88, 0.1);
  const [ox, oy, r] = [-0.18, -0.08, 0.52];
  v.cyl([ox, oy, 0.1], [ox, oy, 0.42], r, STONE, { ...ORDER, cap: C.stone });
  pane(v, ox - 0.2, oy + r - 0.02, 0.18, 0.12, 0.14);
  v.mass([{ at: [ox, oy, 0.64], r: r - 0.02 }], FUR.team, ORDER);
  for (const a of [-0.9, 0.9]) v.curve([[ox + Math.sin(a) * 0.5, oy + Math.cos(a) * 0.5, 0.64], [ox + Math.sin(a) * 0.62, oy + Math.cos(a) * 0.62, 1.02], [ox, oy, 1.14]], 'team-dark', 0.022, ORDER);
  v.curve([[ox + 0.05, oy + 0.48, 0.66], [ox + 0.1, oy + 0.62, 1.0], [ox, oy, 1.14]], '#1d2233', 0.13, ORDER);
  band(v, ox, oy, 0.53, 0.42, 0.66, FUR.brass);
  for (const a of [-1.1, -0.4, 0.4, 1.1]) v.disc([ox + Math.sin(a) * 0.53, oy + Math.cos(a) * 0.53, 0.54], [Math.sin(a), Math.cos(a), 0], 0.022, C.darkBrass, ORDER);
  v.cyl([ox + 0.04, oy + 0.38, 0.92], [0.46, 0.3, 1.3], 0.075, FUR.brass, { ...ORDER, part: 'scope', cap: C.glass });
  v.cyl([0.36, 0.28, 1.24], [0.46, 0.3, 1.3], 0.09, FUR.iron, { ...ORDER, part: 'scope', cap: C.glass });
  wall(v, 0.38, 0.9, 0.62, 0.46, 3);
  door(v, 0.52, 0.625, 0.16, 0.28);
  pane(v, 0.76, 0.625, 0.16, 0.12, 0.13);
  hipRoof(v, 0.32, 0.96, 0.16, 0.68, 0.42, 0.72, 0.22);
  return {
    idle: [pulse('stars', 1.6, 0.2), sway('scope', 8, 4), pulse('windows', 3, 0.7)],
    attack: [pulse('stars', 0.6, 0.2), sway('scope', 3, 6), pulse('windows', 1, 0.7)],
  };
}

export const observatory = b.building({
  name: 'Observatory',
  desc: 'Star-gazers\' tower. Unlocks tier 3 and charts the Big Dipper.',
  role: 'tech', techLevel: 3, footprint: 'medium', hp: 1100, armor: 1, requires: ['armory'],
  art: picture(observatoryArt),
  sound: { ready: S.chime, death: S.crash },
});

// --- defense ------------------------------------------------------------------------

function stockadeArt(v: View): Clips {
  shadow(v, -0.95, 0.9, -0.72, 0.9);
  plinth(v, -0.97, 0.97, -0.7, 0.92, 0.06, EARTH);
  stakes(v, -0.86, 0.86, -0.62, 0.56, 10);
  wall(v, -0.36, 0.36, -0.08, 0.5, 3);
  door(v, 0, -0.075, 0.2, 0.3);
  const peak = hipRoof(v, -0.46, 0.46, -0.64, 0.04, 0.46, 0.94, 0.46);
  pennant(v, peak, 0.28);
  for (const s of [-1, 1]) {
    v.box([0.85 * s, 0.05, 0.26], [0.07, 0.67, 0.26], FUR.wood, ORDER);
    for (let y = -0.55; y < 0.7; y += 0.18) v.disc([0.85 * s, y, 0.525], UP, 0.062, C.plank, { ...ORDER, stroke: C.darkWood, width: 0.012 });
  }
  stakes(v, -0.92, 0.92, 0.74, 0.46, 10);
  for (const x of [-0.56, 0, 0.56]) {
    poly(v, [[x - 0.11, 0.745, 0.22], [x - 0.11, 0.745, 0.3], [x + 0.11, 0.745, 0.3], [x + 0.11, 0.745, 0.22]], '#1a100a', { stroke: false });
    v.glow([x, 0.76, 0.26], 0.13, C.fire, { ...ORDER, part: 'muzzles' });
    v.disc([x, 0.76, 0.26], FRONT, 0.05, C.flame, { ...ORDER, part: 'muzzles' });
  }
  poly(v, [[-0.26, 0.75, 0.42], [-0.26, 0.75, 0.12], [-0.33, 0.75, 0.16], [-0.4, 0.75, 0.12], [-0.4, 0.75, 0.42]], 'team');
  poly(v, [[0.26, 0.75, 0.42], [0.26, 0.75, 0.12], [0.33, 0.75, 0.16], [0.4, 0.75, 0.12], [0.4, 0.75, 0.42]], 'team');
  return {
    idle: [sway('flag', 2.4, 10), hide('muzzles')],
    attack: [sway('flag', 1, 14), flash('muzzles', 0.6)],
  };
}

export const stockade = b.building({
  name: 'Stockade',
  desc: 'A log fort for 4 bears: they fire out with +1 range and cannot be hit while inside.',
  role: 'defense', footprint: 'medium', hp: 600, armor: 1, requires: ['den'], cargo: 4,
  art: picture(stockadeArt),
  sound: { ready: S.whack, death: S.crash },
});

function hiveTowerArt(v: View): Clips {
  v.disc([0.04, 0.02, 0], UP, 0.56, '#0000002e', ORDER);
  for (const [x, y] of [[0, -0.46], [-0.52, 0.5], [0.52, 0.5]] as const) v.box([x, y, 0.04], [0.08, 0.08, 0.04], STONE, ORDER);
  v.limb([0, -0.46, 0.08], [0, -0.1, 0.72], 0.04, FUR.wood, ORDER);
  for (const s of [-1, 1]) v.limb([0.52 * s, 0.5, 0.08], [0.12 * s, 0.1, 0.72], 0.045, FUR.wood, ORDER);
  v.line([-0.36, 0.36, 0.3], [0.36, 0.36, 0.3], C.darkWood, 0.03, ORDER);
  v.line([-0.42, 0.42, 0.22], [0.2, 0.22, 0.5], C.darkWood, 0.022, ORDER);
  v.cyl([0, 0, 0.68], [0, 0, 0.76], 0.36, FUR.wood, { ...ORDER, cap: C.plank });
  v.mass([{ at: [0, 0, 1.0], r: [0.3, 0.3, 0.32] }], [C.honey, C.darkBrass], { ...ORDER, part: 'hive' });
  for (const z of [0.82, 0.94, 1.06, 1.18]) {
    const rr = 0.3 * Math.sqrt(Math.max(0, 1 - ((z - 1) / 0.32) ** 2));
    v.curve([[-rr, 0, z], [0, rr * 2, z], [rr, 0, z]], C.darkBrass, 0.022, { ...ORDER, part: 'hive' });
  }
  v.disc([0.1, 0.28, 0.86], [0.3, 1, 0], 0.05, C.ink, { ...ORDER, part: 'hive' });
  v.glow([0, 0.3, 1.1], 0.16, C.glass, { ...ORDER, part: 'eye' });
  v.disc([0, 0.3, 1.1], [0, 0.8, 0.6], 0.06, C.glass, { ...ORDER, part: 'eye', stroke: C.darkBrass, width: 0.02 });
  cone(v, [0, 0, 1.24], 0.36, 0.34, { part: 'hive' });
  v.paint(1, [[0.52, -0.5], [-0.56, -0.3], [0.3, -0.88]].flatMap(([x, y], i): Shape[] => [
    { part: `bee${i}`, shape: 'ellipse', x: x!, y: y!, rx: 0.05, ry: 0.035, fill: C.honey, stroke: C.ink, width: 0.012 },
    { part: `bee${i}`, shape: 'ellipse', x: x! - 0.01, y: y! - 0.04, rx: 0.04, ry: 0.025, fill: '#ffffffb0' },
  ]));
  return {
    idle: [pulse('eye', 1.6, 0.4), bob('bee0', 0.6, 0.12), bob('bee1', 0.7, -0.1), bob('bee2', 0.5, 0.1)],
    attack: [throb('hive', 0.43, 1.06), pulse('eye', 0.4, 0.4), bob('bee0', 0.3, 0.16), bob('bee1', 0.3, -0.14), bob('bee2', 0.3, 0.14)],
  };
}

export const hiveTower = b.building({
  name: 'Hive Tower',
  desc: 'A beehive on a lookout pole. Its bees sting air units and spot cloaked ones.',
  role: 'defense', footprint: 'small', hp: 400, armor: 1, requires: ['workshop'], detector: true,
  weapons: [{ name: 'Stinger Volley', damage: 12, hits: 2, cooldown: 0.86, range: 7, targets: 'air', projectile: { speed: 18, look: 'spike' } }],
  art: picture(hiveTowerArt),
  sound: { attack: S.sting, ready: S.buzz, death: S.crash },
});
