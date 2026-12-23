// Declarative, symmetric map construction. Shapes are described once in "canonical"
// space; the builder evaluates every tile through each symmetry transform so maps are
// fair (rotational or mirror symmetry). rot3 and rot6 turn by non-right angles, so their
// tiles only match up to rounding.

import { GameMap, F_BUILD, F_CLIFF, F_EDGE, F_RAMP, F_ROCK, F_ROUGH, F_TREE, F_WALK, F_WATER, type CampSize, type ResourceSpawn, type Tileset } from './gamemap.ts';
import { campGuards } from '../data/creeps.ts';
import { TAU, dcos, dsin, datan2 } from '../math.ts';
import { GEYSER_AMOUNT, MINERAL_AMOUNT, MINERAL_SMALL } from '../constants.ts';

export type Sym = 'none' | 'rot2' | 'rot3' | 'rot4' | 'rot6' | 'rot4mirror' | 'mirrorX' | 'mirrorY';
type P = [number, number];
interface Xf {
  f(x: number, y: number): P;
  inv(x: number, y: number): P;
  /** true if axis-aligned rectangles keep their orientation (no 90° turn) */
  keepsAxes: boolean;
}
/** Canonical-space bounds [x0, y0, x1, y1] that hold every point of a shape. */
type Box = readonly [number, number, number, number];
export type Shape = ((x: number, y: number) => boolean) & { readonly box: Box };
const withBox = (box: Box, test: (x: number, y: number) => boolean): Shape => Object.assign(test, { box });

export interface BaseOpts {
  start?: boolean;
  minerals?: number;
  geysers?: number;
  small?: boolean;
}

interface CanonBase {
  cx: number;
  cy: number;
  angle: number;
  opts: BaseOpts;
}

// ---------------------------------------------------------------- shapes

export function disc(cx: number, cy: number, r: number): Shape {
  const r2 = r * r;
  return withBox([cx - r, cy - r, cx + r, cy + r], (x, y) => (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r2);
}

export function ellipse(cx: number, cy: number, rx: number, ry: number): Shape {
  return withBox([cx - rx, cy - ry, cx + rx, cy + ry], (x, y) => ((x - cx) * (x - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry) <= 1);
}

export function rect(x0: number, y0: number, x1: number, y1: number): Shape {
  return withBox([x0, y0, x1, y1], (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
}

export function poly(pts: P[]): Shape {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return withBox([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], (x, y) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i];
      const [xj, yj] = pts[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  });
}

/** A thick line segment (stadium shape). */
export function capsule(x0: number, y0: number, x1: number, y1: number, width: number): Shape {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len2 = dx * dx + dy * dy;
  const hw = width / 2;
  const hw2 = hw * hw;
  return withBox([Math.min(x0, x1) - hw, Math.min(y0, y1) - hw, Math.max(x0, x1) + hw, Math.max(y0, y1) + hw], (x, y) => {
    let t = len2 > 0 ? ((x - x0) * dx + (y - y0) * dy) / len2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = x0 + dx * t - x;
    const py = y0 + dy * t - y;
    return px * px + py * py <= hw2;
  });
}

export function union(...shapes: Shape[]): Shape {
  const box: Box = [
    Math.min(...shapes.map((s) => s.box[0])),
    Math.min(...shapes.map((s) => s.box[1])),
    Math.max(...shapes.map((s) => s.box[2])),
    Math.max(...shapes.map((s) => s.box[3])),
  ];
  return withBox(box, (x, y) => shapes.some((s) => s(x, y)));
}

export function minus(a: Shape, b: Shape): Shape {
  return withBox(a.box, (x, y) => a(x, y) && !b(x, y));
}

/** Domain-warp a shape so its edges look organic. amp is in tiles. */
export function warp(s: Shape, amp: number, seed = 1): Shape {
  const s1 = seed * 1.7;
  const s2 = seed * 2.3;
  const [x0, y0, x1, y1] = s.box;
  return withBox([x0 - amp, y0 - amp, x1 + amp, y1 + amp], (x, y) => {
    const nx = dsin(x * 0.31 + y * 0.17 + s1) * 0.6 + dsin(x * 0.73 - y * 0.41 + s2) * 0.4;
    const ny = dcos(y * 0.29 - x * 0.19 + s2) * 0.6 + dsin(y * 0.67 + x * 0.37 + s1) * 0.4;
    return s(x + nx * amp, y + ny * amp);
  });
}

// ---------------------------------------------------------------- builder

export class MapBuilder {
  id: string;
  name: string;
  desc = '';
  w: number;
  h: number;
  tileset: Tileset;
  seed: number;
  xfs: Xf[];
  elev: Uint8Array;
  rock: Uint8Array;
  water: Uint8Array;
  ramp: Uint8Array;
  rough: Uint8Array;
  tree: Uint8Array;
  camps: { x: number; y: number; size: CampSize }[] = [];
  beacons: { x: number; y: number }[] = [];
  nightly = false;
  sky = false;
  bases: CanonBase[] = [];
  warnings: string[] = [];

  constructor(id: string, name: string, w: number, h: number, sym: Sym, tileset: Tileset, seed = 1) {
    this.id = id;
    this.name = name;
    this.w = w;
    this.h = h;
    this.tileset = tileset;
    this.seed = seed;
    const n = w * h;
    this.elev = new Uint8Array(n);
    this.rock = new Uint8Array(n);
    this.water = new Uint8Array(n);
    this.ramp = new Uint8Array(n);
    this.rough = new Uint8Array(n);
    this.tree = new Uint8Array(n);
    const W = w;
    const H = h;
    const id2: Xf = { f: (x, y) => [x, y], inv: (x, y) => [x, y], keepsAxes: true };
    const r180: Xf = { f: (x, y) => [W - x, H - y], inv: (x, y) => [W - x, H - y], keepsAxes: true };
    const r90: Xf = { f: (x, y) => [W - y, x], inv: (x, y) => [y, W - x], keepsAxes: false };
    const r270: Xf = { f: (x, y) => [y, W - x], inv: (x, y) => [W - y, x], keepsAxes: false };
    const mx: Xf = { f: (x, y) => [W - x, y], inv: (x, y) => [W - x, y], keepsAxes: true };
    const my: Xf = { f: (x, y) => [x, H - y], inv: (x, y) => [x, H - y], keepsAxes: true };
    const spin = (k: number, n: number): Xf => {
      const c = dcos((TAU * k) / n);
      const s = dsin((TAU * k) / n);
      const ox = W / 2;
      const oy = H / 2;
      return {
        f: (x, y) => [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c],
        inv: (x, y) => [ox + (x - ox) * c + (y - oy) * s, oy - (x - ox) * s + (y - oy) * c],
        keepsAxes: false,
      };
    };
    if (W !== H && (sym === 'rot3' || sym === 'rot4' || sym === 'rot6' || sym === 'rot4mirror')) throw new Error(`${sym} symmetry needs a square map`);
    switch (sym) {
      case 'none':
        this.xfs = [id2];
        break;
      case 'rot2':
        this.xfs = [id2, r180];
        break;
      case 'rot3':
        this.xfs = [id2, spin(1, 3), spin(2, 3)];
        break;
      case 'rot4':
        // order: P1 canonical, P2 opposite corner, then the other two
        this.xfs = [id2, r180, r90, r270];
        break;
      case 'rot6':
        this.xfs = [id2, spin(1, 6), spin(2, 6), r180, spin(4, 6), spin(5, 6)];
        break;
      case 'rot4mirror': {
        const tr: Xf = { f: (x, y) => [y, x], inv: (x, y) => [y, x], keepsAxes: false };
        const anti: Xf = { f: (x, y) => [W - y, W - x], inv: (x, y) => [W - y, W - x], keepsAxes: false };
        // clockwise around the map, starting from a canonical spot on the top edge
        this.xfs = [id2, mx, r90, anti, r180, my, r270, tr];
        break;
      }
      case 'mirrorX':
        this.xfs = [id2, mx];
        break;
      case 'mirrorY':
        this.xfs = [id2, my];
        break;
    }
  }

  /** Calls fn for every tile whose centre lies in the shape under any symmetry transform. fn must be idempotent. */
  private paint(shape: Shape, fn: (i: number) => void): void {
    const { w, h } = this;
    const [x0, y0, x1, y1] = shape.box;
    for (const xf of this.xfs) {
      const corners = [xf.f(x0, y0), xf.f(x1, y0), xf.f(x0, y1), xf.f(x1, y1)];
      const tx0 = Math.max(0, Math.floor(Math.min(...corners.map((c) => c[0]))) - 1);
      const ty0 = Math.max(0, Math.floor(Math.min(...corners.map((c) => c[1]))) - 1);
      const tx1 = Math.min(w - 1, Math.ceil(Math.max(...corners.map((c) => c[0]))) + 1);
      const ty1 = Math.min(h - 1, Math.ceil(Math.max(...corners.map((c) => c[1]))) + 1);
      for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
          const [ux, uy] = xf.inv(tx + 0.5, ty + 0.5);
          if (shape(ux, uy)) fn(ty * w + tx);
        }
      }
    }
  }

  fillElev(e: number): this {
    this.elev.fill(e);
    return this;
  }
  setElev(shape: Shape, e: number): this {
    this.paint(shape, (i) => (this.elev[i] = e));
    return this;
  }
  addRock(shape: Shape): this {
    this.paint(shape, (i) => (this.rock[i] = 1));
    return this;
  }
  clearRock(shape: Shape): this {
    this.paint(shape, (i) => (this.rock[i] = 0));
    return this;
  }
  addWater(shape: Shape): this {
    this.paint(shape, (i) => (this.water[i] = 1));
    return this;
  }
  clearWater(shape: Shape): this {
    this.paint(shape, (i) => (this.water[i] = 0));
    return this;
  }
  addRamp(shape: Shape): this {
    this.paint(shape, (i) => (this.ramp[i] = 1));
    return this;
  }
  addRough(shape: Shape): this {
    this.paint(shape, (i) => (this.rough[i] = 1));
    return this;
  }
  /** A forest: blocks the way until splash or area damage knocks it down. */
  trees(shape: Shape): this {
    this.paint(shape, (i) => (this.tree[i] = 1));
    return this;
  }
  clearTrees(shape: Shape): this {
    this.paint(shape, (i) => (this.tree[i] = 0));
    return this;
  }
  /** Creeps guarding (x, y). They pay minerals and hero experience. */
  camp(x: number, y: number, size: CampSize): this {
    this.camps.push({ x, y, size });
    return this;
  }
  /** A beacon at (x, y): the side that takes it sees around it and earns minerals. */
  beacon(x: number, y: number): this {
    this.beacons.push({ x, y });
    return this;
  }
  /** Day and night take turns. */
  nights(): this {
    this.nightly = true;
    return this;
  }
  /** Islands with no way between the players on foot. */
  islands(): this {
    this.sky = true;
    return this;
  }
  /** cx, cy: town hall center in tiles (use x.5 values). angle: direction the minerals lie in. */
  base(cx: number, cy: number, angle: number, opts: BaseOpts = {}): this {
    this.bases.push({ cx, cy, angle, opts });
    return this;
  }

  build(): GameMap {
    const { w, h } = this;
    const map = new GameMap(this.id, this.name, w, h, this.tileset, this.seed);
    map.desc = this.desc;
    const elev = this.elev;
    const blocked = (i: number) => this.rock[i] || this.water[i];

    // cliffs: a tile is a cliff if a neighbor is lower, unless both are ramp tiles
    const cliff = new Uint8Array(w * h);
    for (let ty = 0; ty < h; ty++) {
      for (let tx = 0; tx < w; tx++) {
        const i = ty * w + tx;
        const e = elev[i];
        let isCliff = false;
        for (let dy = -1; dy <= 1 && !isCliff; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const nx = tx + dx;
            const ny = ty + dy;
            if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
            const j = ny * w + nx;
            if (elev[j] < e && !(this.ramp[i] && this.ramp[j])) {
              isCliff = true;
              break;
            }
          }
        }
        cliff[i] = isCliff ? 1 : 0;
      }
    }

    // bases and resources
    let startCount = 0;
    for (const b of this.bases) if (b.opts.start) startCount++;
    map.maxPlayers = Math.max(1, startCount * this.xfs.length);
    const canonStarts = this.bases.filter((b) => b.opts.start);
    // a base on a mirror line or the centre maps onto itself, so it is placed once
    const placed = new Set<number>();
    this.xfs.forEach((xf, t) => {
      for (const b of this.bases) {
        const [X, Y] = xf.f(b.cx, b.cy);
        const at = Math.round(Y * 2) * (w * 2 + 1) + Math.round(X * 2);
        if (!b.opts.start && placed.has(at)) continue;
        placed.add(at);
        const [X2, Y2] = xf.f(b.cx + dcos(b.angle), b.cy + dsin(b.angle));
        const ang = datan2(Y2 - Y, X2 - X);
        let htx = Math.round(X - 2.5);
        let hty = Math.round(Y - 2.5);
        let res: ResourceSpawn[];
        if (t === 0 || !xf.keepsAxes) {
          res = layoutResources(htx, hty, ang, b.opts);
        } else {
          // map the canonical layout exactly, so mirrored bases are pixel-identical
          const mapRect = (tx: number, ty: number, sw: number, sh: number): P => {
            const [ax, ay] = xf.f(tx, ty);
            const [bx, by] = xf.f(tx + sw, ty + sh);
            return [Math.round(Math.min(ax, bx)), Math.round(Math.min(ay, by))];
          };
          const chx = Math.round(b.cx - 2.5);
          const chy = Math.round(b.cy - 2.5);
          [htx, hty] = mapRect(chx, chy, 5, 5);
          res = layoutResources(chx, chy, b.angle, b.opts).map((r) => {
            const [tx, ty] = mapRect(r.tx, r.ty, r.kind === 'mineral' ? 2 : 3, r.kind === 'mineral' ? 1 : 3);
            return { ...r, tx, ty };
          });
        }
        const start = b.opts.start ? t * canonStarts.length + canonStarts.indexOf(b) : -1;
        map.bases.push({ tx: htx, ty: hty, start });
        map.resources.push(...res);
      }
    });

    // woods leave room for bases
    const clear = (tx: number, ty: number, tw: number, th: number, gap: number): void => {
      for (let y = Math.max(0, ty - gap); y < Math.min(h, ty + th + gap); y++) this.tree.fill(0, y * w + Math.max(0, tx - gap), y * w + Math.min(w, tx + tw + gap));
    };
    for (const m of map.bases) clear(m.tx, m.ty, 5, 5, 3);
    for (const r of map.resources) clear(r.tx, r.ty, ...resourceSize(r), 1);

    for (let ty = 0; ty < h; ty++) {
      for (let tx = 0; tx < w; tx++) {
        const i = ty * w + tx;
        let f = 0;
        const edge = tx === 0 || ty === 0 || tx === w - 1 || ty === h - 1;
        if (edge) f |= F_EDGE;
        if (cliff[i]) f |= F_CLIFF;
        if (this.rock[i]) f |= F_ROCK;
        if (this.water[i]) f |= F_WATER;
        if (this.ramp[i]) f |= F_RAMP;
        if (this.rough[i]) f |= F_ROUGH;
        if (!edge && !cliff[i] && !blocked(i)) {
          if (this.tree[i] && !this.ramp[i]) f |= F_TREE;
          else {
            f |= F_WALK;
            if (!this.ramp[i] && !this.rough[i]) f |= F_BUILD;
          }
        }
        map.flags[i] = f;
      }
    }
    map.elev.set(elev);

    map.nights = this.nightly;
    this.camps.forEach((c, k) => {
      for (const at of this.copies(c)) map.camps.push({ ...at, size: c.size, guards: campGuards(c.size, k) });
    });
    for (const b of this.beacons) map.beacons.push(...this.copies(b));
    for (const b of map.beacons) {
      for (let ty = Math.floor(b.y - 2); ty <= b.y + 2; ty++) for (let tx = Math.floor(b.x - 2); tx <= b.x + 2; tx++) if (map.inBounds(tx, ty)) map.flags[map.idx(tx, ty)]! &= ~F_BUILD;
    }

    this.verify(map);
    return map;
  }

  /** A spot under every symmetry transform; one on a mirror line or the centre counts once. */
  private copies(p: { x: number; y: number }): { x: number; y: number }[] {
    const spots = new Map<string, { x: number; y: number }>();
    for (const xf of this.xfs) {
      const [x, y] = xf.f(p.x, p.y);
      const at = `${x.toFixed(1)},${y.toFixed(1)}`;
      if (!spots.has(at)) spots.set(at, { x, y });
    }
    return [...spots.values()];
  }

  private verify(map: GameMap): void {
    const { w } = map;
    for (const [bi, b] of map.bases.entries()) {
      for (let y = b.ty; y < b.ty + 5; y++) {
        for (let x = b.tx; x < b.tx + 5; x++) {
          if (!map.buildable(x, y)) {
            this.warnings.push(`${map.id}: base ${bi} hall tile ${x},${y} not buildable`);
            y = 1e9;
            break;
          }
        }
      }
    }
    for (const [ri, r] of map.resources.entries()) {
      const [sw, sh] = resourceSize(r);
      for (let y = r.ty; y < r.ty + sh; y++) {
        for (let x = r.tx; x < r.tx + sw; x++) {
          if (!map.walkable(x, y)) this.warnings.push(`${map.id}: ${r.kind} at ${r.tx},${r.ty} on unwalkable tile`);
        }
      }
      for (const o of map.resources.slice(ri + 1)) {
        if (overlap(r.tx, r.ty, sw, sh, o.tx, o.ty, ...resourceSize(o))) this.warnings.push(`${map.id}: ${r.kind} at ${r.tx},${r.ty} overlaps ${o.kind} at ${o.tx},${o.ty}`);
      }
      for (const [bi, b] of map.bases.entries()) {
        if (overlap(r.tx, r.ty, sw, sh, b.tx - 3, b.ty - 3, 11, 11)) this.warnings.push(`${map.id}: ${r.kind} at ${r.tx},${r.ty} crowds base ${bi}`);
      }
    }
    for (const [bi, b] of map.bases.entries()) {
      for (const o of map.bases.slice(bi + 1)) {
        if (overlap(b.tx, b.ty, 5, 5, o.tx, o.ty, 5, 5)) this.warnings.push(`${map.id}: base ${bi} at ${b.tx},${b.ty} overlaps base at ${o.tx},${o.ty}`);
      }
    }
    // connectivity between all bases
    const seen = new Uint8Array(map.w * map.h);
    for (const c of map.camps) if (!map.walkable(Math.floor(c.x), Math.floor(c.y))) this.warnings.push(`${map.id}: camp at ${c.x},${c.y} on unwalkable tile`);
    for (const b of map.beacons) if (!map.walkable(Math.floor(b.x), Math.floor(b.y))) this.warnings.push(`${map.id}: beacon at ${b.x},${b.y} on unwalkable tile`);
    const b0 = map.bases[0];
    if (!b0) return;
    const q: number[] = [b0.ty * w + b0.tx];
    seen[q[0]] = 1;
    while (q.length) {
      const i = q.pop()!;
      const x = i % w;
      const y = (i - x) / w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (!map.walkable(nx, ny)) continue;
        const j = ny * w + nx;
        if (!seen[j]) {
          seen[j] = 1;
          q.push(j);
        }
      }
    }
    for (const [bi, b] of map.bases.entries()) {
      if (!this.sky && !seen[b.ty * w + b.tx]) this.warnings.push(`${map.id}: base ${bi} at ${b.tx},${b.ty} unreachable from base 0`);
    }
  }
}

// ---------------------------------------------------------------- resources

const resourceSize = (r: ResourceSpawn): P => (r.kind === 'mineral' ? [2, 1] : [3, 3]);

function overlap(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number): boolean {
  return ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;
}

/** Chebyshev gap in tiles between two rects (0 if touching/overlapping). */
function gapBetween(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number): number {
  const gx = Math.max(bx - (ax + aw), ax - (bx + bw), 0);
  const gy = Math.max(by - (ay + ah), ay - (by + bh), 0);
  return Math.max(gx, gy);
}

/**
 * Lay out a mineral line and geysers around a 5x5 town hall at (hx, hy), facing `angle`.
 * Resources must stay 3 tiles away from the hall footprint (so the hall can be rebuilt).
 */
export function layoutResources(hx: number, hy: number, angle: number, opts: BaseOpts = {}): ResourceSpawn[] {
  const nMin = opts.minerals ?? 8;
  const nGas = opts.geysers ?? 2;
  const amount = opts.small ? MINERAL_SMALL : MINERAL_AMOUNT;
  const cx = hx + 2.5;
  const cy = hy + 2.5;
  const dx = dcos(angle);
  const dy = dsin(angle);
  const zx = hx - 3;
  const zy = hy - 3;
  const out: ResourceSpawn[] = [];

  const cands: { tx: number; ty: number; score: number }[] = [];
  for (let ty = hy - 7; ty <= hy + 11; ty++) {
    for (let tx = hx - 8; tx <= hx + 11; tx++) {
      if (overlap(tx, ty, 2, 1, zx, zy, 11, 11)) continue;
      const gap = gapBetween(tx, ty, 2, 1, zx, zy, 11, 11);
      if (gap > 1) continue;
      const mx = tx + 1 - cx;
      const my = ty + 0.5 - cy;
      const len = Math.sqrt(mx * mx + my * my);
      const cos = (mx * dx + my * dy) / len;
      if (cos < 0.25) continue;
      cands.push({ tx, ty, score: (1 - cos) * 10 + gap * 1.6 });
    }
  }
  cands.sort((a, b) => a.score - b.score || a.ty - b.ty || a.tx - b.tx);
  const mins: { tx: number; ty: number }[] = [];
  for (const c of cands) {
    if (mins.length >= nMin) break;
    if (mins.some((m) => overlap(c.tx, c.ty, 2, 1, m.tx, m.ty, 2, 1))) continue;
    mins.push(c);
    out.push({ kind: 'mineral', tx: c.tx, ty: c.ty, amount });
  }

  const sides = nGas >= 2 ? [1, -1] : nGas === 1 ? [1] : [];
  for (const s of sides) {
    const ga = angle + s * 1.35;
    const gdx = dcos(ga);
    const gdy = dsin(ga);
    let best: { tx: number; ty: number; score: number } | null = null;
    for (let ty = hy - 8; ty <= hy + 10; ty++) {
      for (let tx = hx - 8; tx <= hx + 10; tx++) {
        if (overlap(tx, ty, 3, 3, zx, zy, 11, 11)) continue;
        const gap = gapBetween(tx, ty, 3, 3, zx, zy, 11, 11);
        if (gap > 1) continue;
        if (mins.some((m) => gapBetween(tx, ty, 3, 3, m.tx, m.ty, 2, 1) < 1)) continue;
        if (out.some((r) => r.kind === 'geyser' && gapBetween(tx, ty, 3, 3, r.tx, r.ty, 3, 3) < 1)) continue;
        const mx = tx + 1.5 - cx;
        const my = ty + 1.5 - cy;
        const len = Math.sqrt(mx * mx + my * my);
        const cos = (mx * gdx + my * gdy) / len;
        const score = (1 - cos) * 10 + gap * 2;
        if (!best || score < best.score) best = { tx, ty, score };
      }
    }
    if (best) out.push({ kind: 'geyser', tx: best.tx, ty: best.ty, amount: GEYSER_AMOUNT });
  }
  return out;
}
