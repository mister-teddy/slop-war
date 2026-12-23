// The garden's bodies for the kit's `model`: big faces, leaves, petals, root feet and pots.
import { add, mul, pens, sub, TAU, unit, UP, type Fill, type V3, type View } from '@slopwar/api/kit';
import { C, T } from './art.ts';

type Hex = `#${string}`;
export const { model, picture } = pens(C.ink);

export interface Mood {
  /** Which way the face looks (default: ahead and a little up, cheated toward the camera). */
  n?: V3;
  part?: string;
  iris?: Hex;
  /** Shiny black beads instead of eyes with a white. */
  bead?: boolean;
  /** Brows: above 0 angry, below 0 worried; 0 leaves them off. */
  brow?: number;
  /** Lids: 0 wide awake, 1 asleep (the eyes are two arcs). */
  lid?: number;
  /** Mouth width relative to the eyes (0 leaves it off), and its bend: above 0 smiles. */
  mouth?: number;
  smile?: number;
  open?: boolean;
  cheeks?: boolean;
  /** Eyelids in this colour on the part `lids`, for `groove` to blink with. */
  skin?: Hex;
}
/** Turns a point on the front of a round body toward the camera, so a face still shows both eyes from the side. */
export function gaze(v: View, [x, y, z]: V3): V3 {
  const away = Math.atan2(v.c, v.s);
  const g = Math.abs(away) < 1.8 ? away * 0.45 : 0;
  return [x * Math.cos(g) - y * Math.sin(g), x * Math.sin(g) + y * Math.cos(g), z];
}
/** A cartoon face on the part painted at `host`: two big eyes `gap` apart around `front`, brows, cheeks and a mouth. */
export function face(v: View, host: number, front: V3, r: number, gap: number, o: Mood = {}): void {
  const [at, n] = [o.n ? front : gaze(v, front), unit(o.n ?? gaze(v, [1, 0, 0.18]))];
  const part = o.part ?? 'head';
  const up: V3 = unit(sub([0, 0, 1], mul(n, n[2])));
  const side = (y: number): V3 => [-n[1] * y, n[0] * y, 0];
  const put = (y: number, z: number): V3 => add(add(at, mul(up, z)), side(y));
  const see = (m: V3): boolean => v.sees(m) > 0.04;
  for (const s of [1, -1]) {
    const m = unit(add(n, side(s * 0.42)));
    if (!see(m)) continue;
    const c = put(s * gap, 0);
    if (o.lid === 1) {
      v.curve([put(s * (gap + r), r * 0.2), put(s * gap, -r * 0.7), put(s * (gap - r), r * 0.2)], v.ink, r * 0.3, { part, near: v.onto(host, m, 6) });
    } else if (o.bead) {
      for (const z of [0.3, -0.3]) v.disc(put(s * gap, z * r), m, r * 0.78, C.black, { part, near: v.onto(host, m, 6) });
      v.disc(put(s * gap + r * 0.22, r * 0.46), m, r * 0.34, C.white, { part, near: v.onto(host, m, 8) });
      v.disc(put(s * gap - r * 0.24, -r * 0.5), m, r * 0.17, C.white, { part, near: v.onto(host, m, 8) });
    } else {
      v.disc(c, m, r, C.white, { part, near: v.onto(host, m, 5), stroke: v.ink, width: Math.max(0.018, r * 0.16) });
      const look = add(c, add(mul(m, r * 0.1), side(-s * r * 0.16)));
      v.disc(look, m, r * 0.62, o.iris ?? '#3c8f3a', { part, near: v.onto(host, m, 6) });
      v.disc(look, m, r * 0.38, C.black, { part, near: v.onto(host, m, 7) });
      v.disc(add(c, [0, 0, r * 0.3]), m, r * 0.2, C.white, { part, near: v.onto(host, m, 8) });
    }
    if (o.lid && o.lid < 1) v.curve([put(s * (gap + r * 1.05), r * (1 - o.lid)), put(s * gap, r * (1.5 - o.lid * 1.4)), put(s * (gap - r * 1.05), r * (1 - o.lid))], v.ink, r * 0.3, { part, near: v.onto(host, m, 9) });
    if (o.brow && v.sees(m) > 0.3) v.line(put(s * (gap - r * 0.8), r * (1.45 - o.brow * 0.55)), put(s * (gap + r * 0.95), r * (1.45 + o.brow * 0.45)), v.ink, r * 0.36, { part, near: v.onto(host, m, 10) });
    if (o.skin) {
      v.disc(c, m, r * (o.bead ? 1.2 : 1.06), o.skin, { part: 'lids', near: v.onto(host, m, 11) });
      v.curve([put(s * (gap + r * 0.95), 0), put(s * gap, -r * 0.45), put(s * (gap - r * 0.95), 0)], v.ink, r * 0.24, { part: 'lids', near: v.onto(host, m, 12) });
    }
    if (o.cheeks) v.disc(put(s * (gap + r * 0.9), -r * 1.25), m, r * 0.42, `${C.blush}c0`, { part, near: v.onto(host, m, 4) });
  }
  if (o.mouth && see(n)) {
    const [w, b, z] = [o.mouth * gap, (o.smile ?? 0.5) * r, -r * 1.7];
    if (o.open) {
      v.face([put(-w, z + b * 0.5), put(-w * 0.4, z + b * 0.3), put(w * 0.4, z + b * 0.3), put(w, z + b * 0.5), put(w * 0.5, z - b * 1.3), put(-w * 0.5, z - b * 1.3)], C.mouth, { part, both: true, near: v.onto(host, n, 5), width: 0.03 });
      v.disc(put(0, z - b * 0.8), n, w * 0.42, C.tongue, { part, near: v.onto(host, n, 6) });
    } else v.curve([put(-w, z + b * 0.5), put(0, z - b), put(w, z + b * 0.5)], v.ink, r * 0.24, { part, near: v.onto(host, n, 6) });
  }
}

/** Leaves (or petals) fanned around `at`, tipped up by `lift`, the far ones first. */
export function leaves(v: View, at: V3, len: number, w: number, n: number, fill: Fill, o: { lift?: number; turn?: number; part?: string; near?: number; vein?: Hex; from?: number; to?: number; peak?: number; bend?: number } = {}): void {
  const [from, to, lift] = [o.from ?? 0, o.to ?? 1, o.lift ?? 0.4];
  Array.from({ length: n }, (_, i): V3 => {
    const g = (from + ((to - from) * (i + (o.turn ?? 0))) / n) * Math.PI * 2;
    return [Math.cos(g), Math.sin(g), 0];
  }).sort((a, b) => v.near(a) - v.near(b)).forEach(([c, s]) => {
    v.blade(at, add(at, [c * len, s * len, lift * len]), w, unit([-c * lift, -s * lift, 1]), fill, { part: o.part ?? 'body', at: o.peak ?? 0.55, near: o.near ?? v.near(add(at, [c * len * 0.4, s * len * 0.4, 0])), ...(o.bend ? { bend: [0, 0, o.bend] } : {}), ...(o.vein ? { vein: o.vein } : {}) });
  });
}

/** Stubby root feet that step: `legs-a` on the right, `legs-b` on the left; `x` spreads them into four. */
export function feet(v: View, hip: number, w: number, r: number, fill: Fill = T.stem, x = 0): void {
  for (const y of [1, -1]) {
    for (const k of x ? [x, -x] : [0]) {
      const part = (y > 0) === (k >= 0) ? 'legs-a' : 'legs-b';
      const near = v.near([k, w * y, hip * 0.4]);
      v.tube([[k, w * y * 0.9, hip], [k + 0.01, w * y, hip * 0.5], [k + 0.02, w * y, 0.1]], [r * 0.8, r * 0.72, r * 0.8], fill, { part, near });
      v.mass([{ at: [k + r * 0.55, w * y, r * 0.5], r: [r * 1.3, r * 0.92, r * 0.62] }], fill, { part, near: near + 1e-3 });
    }
  }
}

/** The gloss on something round and `r` wide at `at`: upper left, wherever the camera stands. */
export function shine(v: View, near: number, at: V3, r: number, part = 'body'): void {
  const [x, y] = v.at(at);
  v.paint(near, [{ part, shape: 'ellipse', x: x - r * 0.42, y: y - r * 0.52, rx: r * 0.27, ry: r * 0.15, rotate: -36, fill: '#ffffff9c' }]);
}

/** A springy stem up to `top`, on a whorl of four broad leaves that take turns to step. */
export function stalk(v: View, top: V3, r: number, len: number, fill: Fill = T.leaf): void {
  for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    const tip: V3 = [x * len * 0.72, y * len * 0.7, 0.05];
    v.blade([x * 0.03, y * 0.03, 0.18], tip, len * 0.36, [-x * 0.3, -y * 0.3, 1], fill, { part: x === y ? 'legs-a' : 'legs-b', at: 0.6, bend: [0, 0, 0.14], near: v.near([tip[0] * 0.6, tip[1] * 0.6, 0.1]), vein: C.lime });
  }
  v.tube([[0, 0, 0.12], [top[0] - r * 0.9, top[1], top[2] * 0.55], top], [r * 1.3, r, r * 1.05], T.stem, { part: 'body', near: v.near([0, 0, top[2] * 0.5]) });
}

/** A flower for a head at `at`, facing `n`: `count` petals `len` long around a face `r` wide. Returns the face's paint order. */
export function bloom(v: View, at: V3, n: V3, r: number, len: number, count: number, heart: Fill = T.honey): number {
  const [m, host] = [unit(n), v.near(at) + 0.1];
  const [side, up]: [V3, V3] = [unit([-m[1], m[0], 0]), unit(sub([0, 0, 1], mul(m, m[2])))];
  const front = v.sees(m) > 0;
  for (const back of [1, 0]) for (let i = 0; i < count; i++) {
    const g = ((i + back * 0.5) / count) * TAU;
    const u = add(mul(side, Math.cos(g)), mul(up, Math.sin(g)));
    const l = len * (back ? 1 : 0.9);
    v.blade(add(at, mul(u, r * 0.6)), add(at, add(mul(u, l), mul(m, 0.05))), len * 0.3, m, back ? 'team' : 'team-light', { part: 'head', at: 0.66, near: host + (front ? -0.01 - back * 0.01 : 0.01 + back * 0.01) + i * 1e-5 });
  }
  if (front) v.mass([{ at, r }], heart, { part: 'head', near: host });
  if (!front) v.mass([{ at: sub(at, mul(m, 0.1)), r: r * 0.62 }], T.moss, { part: 'head', near: host + 0.03 });
  else shine(v, host + 1e-4, add(at, mul(m, 0.05)), r, 'head');
  return host + 1e-3;
}

/** A pea pod for a head, `k` big: its peas along the ridge, eyes under the peak and a blossom for a muzzle (part `muzzle`). */
export function podHead(v: View, at: V3, k: number, skin: Fill, pea: Fill, mood: Mood): number {
  const p = (x: number, y: number, z: number): V3 => add(at, [x * k, y * k, z * k]);
  const host = v.near(p(-0.1, 0, 0.1));
  v.lathe(p(-0.98, 0, 0.5), [1.5 * k, 0, -0.5 * k], [[0, 0.015 * k], [0.14, 0.12 * k], [0.4, 0.36 * k], [0.68, 0.5 * k], [0.88, 0.44 * k], [1, 0.2 * k]], skin, { part: 'head', near: host });
  // the peas sit in the open seam: far lip, peas, near lip
  const near = v.c >= 0 ? 1 : -1;
  const lip = (y: number, order: number): number => v.blade(p(-0.72, y * 0.05, 0.42), p(0.4, y * 0.09, 0.36), 0.13 * k, [0, y, 0.7], skin, { part: 'head', at: 0.6, bend: [0, y * 0.13 * k, 0.17 * k], near: host + order });
  lip(-near, 1e-3);
  for (const [x, z, r] of ([[-0.5, 0.5, 0.13], [-0.24, 0.58, 0.18], [0.09, 0.58, 0.2]] as const).toSorted((a, b) => v.near([a[0], 0, 0]) - v.near([b[0], 0, 0]))) v.mass([{ at: p(x, 0, z), r: r * k }], pea, { part: 'head', near: host + 2e-3 });
  lip(near, 3e-3);
  face(v, host + 5e-3, p(0.43, 0, 0.2), 0.17 * k, 0.2 * k, { n: gaze(v, [1, 0, 0.35]), ...mood });
  // the blossom it fires through
  const flower = host + (v.s > -0.1 ? 0.03 : -0.03);
  v.lathe(p(0.34, 0, -0.12), [0.5 * k, 0, 0], [[0, 0.17 * k], [0.5, 0.17 * k], [1, 0.27 * k]], T.team, { part: 'muzzle', near: flower });
  for (let i = 0; i < 5; i++) {
    const g = ((i + 0.25) / 5) * TAU;
    const u: V3 = [0, Math.cos(g) * k, Math.sin(g) * k];
    v.blade(add(p(0.82, 0, -0.12), mul(u, 0.12)), add(p(0.92, 0, -0.12), mul(u, 0.45)), 0.2 * k, [1, 0, 0.1], T.petal, { part: 'muzzle', at: 0.6, near: flower + (v.s > -0.1 ? 1e-3 : -1e-3) });
  }
  v.disc(p(0.86, 0, -0.12), [1, 0, 0], 0.2 * k, C.mouth, { part: 'muzzle', near: flower + 2e-3, stroke: C.ink, width: 0.03 });
  return host;
}

/** An arm from `a` through `b` to a mitten of a leaf at `c`. */
export function arm(v: View, a: V3, b: V3, c: V3, r: number, part: string, fill: Fill = T.stem, hand: Fill = T.leaf, near?: number): number {
  const at = near ?? v.near(mul(add(a, c), 0.5)) + 0.04;
  v.tube([a, b, c], [r, r * 0.85, r * 0.8], fill, { part, near: at });
  return v.mass([{ at: c, r: r * 1.7 }], hand, { part, near: at + 1e-3 });
}

/** A clay pot with a rim, full of soil, painted at `near`. */
export function pot(v: View, at: V3, r: number, h: number, near: number, fill: Fill = T.clay, part = 'body'): void {
  v.lathe(at, [0, 0, h], [[0, r * 0.68], [1, r * 0.94]], fill, { part, sharp: true, near });
  v.disc(add(at, [0, 0, h * 1.04]), UP, r, C.soil, { part, near: near + 1e-4, stroke: v.ink, width: 0.02 });
  v.lathe(add(at, [0, 0, h * 0.76]), [0, 0, h * 0.28], [[0, r * 1.04], [1, r * 1.06]], fill, { part, sharp: true, near: near + 2e-4 });
}

/** The bed of earth and grass a building grows in, `r` wide. */
export function bed(v: View, r: number, h = 0.2): void {
  v.lathe([0, 0, 0], [0, 0, h], [[0, r], [0.6, r * 0.95], [1, r * 0.8]], T.moss, { near: -5 });
  v.disc([0, 0, h], UP, r * 0.8, T.leaf[0], { near: -4.9 });
  v.disc([0, 0.02, h], UP, r * 0.56, C.soil, { near: -4.8, stroke: v.ink, width: 0.02 });
  for (const [x, y] of [[-0.86, 0.3], [0.88, 0.2], [-0.5, 0.78], [0.54, 0.76]] as const) for (const k of [-1, 0, 1]) v.blade([x * r, y * r, h * 0.5], [(x + k * 0.1) * r, y * r, h * 0.5 + 0.2 - Math.abs(k) * 0.05], 0.045, [0, 1, 0.2], T.leaf, { near: 8 + y, part: 'grass', width: 0.018 });
}
