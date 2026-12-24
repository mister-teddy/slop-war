// Procedural terrain: a smooth height field derived from the tile elevations is
// hill-shaded per pixel (light from the top-left), giving plateaus, cliffs and ramps a
// 3D look without any image assets. Rendered lazily in cached chunks.

import { TILE } from '@slopwar/engine/constants.ts';
import { raceFxOf } from '@slopwar/engine/data/index.ts';
import { F_CLIFF, F_EDGE, F_RAMP, F_ROCK, F_ROUGH, F_TREE, F_WATER, type GameMap } from '@slopwar/engine/map/gamemap.ts';
import type { Comb } from '@slopwar/engine/systems/comb.ts';
import { COMB_CHUNK } from '@slopwar/engine/systems/comb.ts';
import type { Camera } from './camera.ts';
import { Liquid } from './liquid.ts';
import { fbm, hash2, hex, mix, mulberry, ramp, rgb, vnoise, type RGB } from './noise.ts';
import { drawRaceGround } from './race-ground.ts';
import { plant, sow } from './scenery.ts';
import { TILESETS, type Palette } from './tilesets.ts';

const CHUNK_TILES = COMB_CHUNK; // 8 tiles per chunk side
const CHUNK_PX = CHUNK_TILES * TILE; // 256 world px
const HALF = CHUNK_PX / 2; // shaded at half resolution
const RES = 2; // canvas px per world px, so props stay crisp when zoomed in
const LEVEL_H = 38; // px of height per elevation level (for shading)
const HANG = 6; // tiles that rock and water reach down from a floating island
const WHITE: RGB = [255, 255, 255];
const BLACK: RGB = [0, 0, 0];

interface Chunk {
  base: HTMLCanvasElement;
  final: HTMLCanvasElement;
  /** Two lines of foam that come and go in turn; only on chunks with a shore. */
  foam: HTMLCanvasElement[];
  wet: boolean;
  combVer: number;
  used: number;
}

const CELL = 44; // px across a cell of a comb
/** How far a spot lies from the middle (0) to the wall (1) of its cell, and a value of its own for each cell. */
function cellAt(wx: number, wy: number): [out: number, own: number] {
  const row = CELL * 0.866;
  let best: [i: number, j: number, d: number] = [0, 0, Infinity];
  const j0 = Math.floor(wy / row);
  for (const j of [j0, j0 + 1]) {
    const shift = j % 2 ? 0.5 : 0;
    const i = Math.round(wx / CELL - shift);
    const [dx, dy] = [Math.abs(wx - (i + shift) * CELL), Math.abs(wy - j * row)];
    const d = Math.max(dx, dx * 0.5 + dy * 0.866);
    if (d < best[2]) best = [i, j, d];
  }
  return [best[2] / (CELL / 2), hash2(best[0], best[1], 31)];
}

/** Fine speckle laid over the soft shading. */
let speckle: HTMLCanvasElement | null = null;
function grain(): HTMLCanvasElement {
  if (speckle) return speckle;
  const n = CHUNK_PX * RES;
  speckle = document.createElement('canvas');
  speckle.width = speckle.height = n;
  const ctx = speckle.getContext('2d')!;
  const img = ctx.createImageData(n, n);
  const rnd = mulberry(5);
  for (let o = 0; o < img.data.length; o += 4) {
    const v = rnd() + rnd() - 1;
    img.data[o] = img.data[o + 1] = img.data[o + 2] = v > 0 ? 255 : 0;
    img.data[o + 3] = Math.abs(v) * 30;
  }
  ctx.putImageData(img, 0, 0);
  return speckle;
}

export class TerrainRenderer {
  map: GameMap;
  pal: Palette;
  private heights: Float32Array;
  /** 1 on tiles of a kind; blended between tiles they get round, natural borders. */
  private wet: Float32Array;
  private rocky: Float32Array;
  private rough: Float32Array;
  private ramps: Float32Array;
  private woods: Float32Array;
  private liquid: Liquid;
  chunks = new Map<number, Chunk>();
  chunkCols: number;
  chunkRows: number;
  maxChunks = 64;
  frame = 0;
  private pool: HTMLCanvasElement[] = [];
  private shadeCanvas = canvas(HALF);
  private seed: number;
  /** cover gives way to bare ground below this noise value */
  private bareBelow: number;

  /** The land hangs in the open: no shore, an underside instead. */
  readonly floats: boolean;

  constructor(map: GameMap) {
    this.map = map;
    this.pal = TILESETS[map.tileset];
    this.floats = this.pal.liquid === 'sky' || this.pal.liquid === 'trunks';
    this.chunkCols = Math.ceil(map.w / CHUNK_TILES);
    this.chunkRows = Math.ceil(map.h / CHUNK_TILES);
    this.heights = computeHeights(map);
    const mask = (flag: number) => Float32Array.from(map.flags, (f) => (f & flag ? 1 : 0));
    this.wet = mask(F_WATER);
    this.rocky = mask(F_ROCK);
    this.rough = mask(F_ROUGH);
    this.ramps = mask(F_RAMP);
    this.woods = mask(F_TREE);
    this.liquid = new Liquid(this.pal);
    this.seed = map.seed * 131 + 7;
    this.bareBelow = this.pal.covered < 1 ? 0.5 + (0.5 - this.pal.covered) * 0.42 : -1;
  }

  private newCanvas(): HTMLCanvasElement {
    const c = this.pool.pop() ?? document.createElement('canvas');
    c.width = c.height = CHUNK_PX * RES;
    c.getContext('2d')!.scale(RES, RES);
    return c;
  }

  /** A per-tile field, blended between tile middles, at a world position. */
  private blend(field: Float32Array, wx: number, wy: number): number {
    const m = this.map;
    const u = wx / TILE - 0.5;
    const v = wy / TILE - 0.5;
    let x0 = Math.floor(u);
    let y0 = Math.floor(v);
    const fx = u - x0;
    const fy = v - y0;
    const cl = (a: number, n: number) => (a < 0 ? 0 : a >= n ? n - 1 : a);
    const x1 = cl(x0 + 1, m.w);
    const y1 = cl(y0 + 1, m.h);
    x0 = cl(x0, m.w);
    y0 = cl(y0, m.h);
    const a = field[y0 * m.w + x0]!;
    const b = field[y0 * m.w + x1]!;
    const c = field[y1 * m.w + x0]!;
    const d = field[y1 * m.w + x1]!;
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }

  /** 0 on land, 1 out on the water; the shore is at 0.5. */
  private wetAt(wx: number, wy: number): number {
    const w = this.blend(this.wet, wx, wy);
    return w > 0.02 && w < 0.98 ? w + (vnoise(wx / 17, wy / 17, this.seed + 61) - 0.5) * 0.34 : w;
  }

  /** How much of the ground's cover (grass, snow) lies here, 0 to 1. */
  private coverAt(wx: number, wy: number): number {
    const n = fbm(wx / 120, wy / 120, this.seed + 50, 3) + (vnoise(wx / 7, wy / 7, this.seed + 51) - 0.5) * 0.07;
    return ramp(n, this.bareBelow - 0.02, this.bareBelow + 0.035);
  }

  private flagsAt(tx: number, ty: number): number {
    return this.map.inBounds(tx, ty) ? this.map.flags[ty * this.map.w + tx]! : F_EDGE;
  }

  private renderBase(cx: number, cy: number): Chunk {
    const { pal, seed } = this;
    const ox = cx * CHUNK_PX;
    const oy = cy * CHUNK_PX;
    // height samples at half resolution (2 world px per sample), with 1-sample margin
    const S = HALF + 2;
    const hbuf = new Float32Array(S * S);
    const rockMask = new Float32Array(S * S);
    const cover = new Float32Array(S * S);
    for (let j = 0; j < S; j++) {
      for (let i = 0; i < S; i++) {
        const wx = ox + (i - 1) * 2 + 1;
        const wy = oy + (j - 1) * 2 + 1;
        let h = this.blend(this.heights, wx, wy) * LEVEL_H;
        const f = this.flagsAt(Math.floor(wx / TILE), Math.floor(wy / TILE));
        // boulders on rock tiles
        let rm = this.blend(this.rocky, wx, wy);
        if (rm > 0) {
          const n = fbm(wx / 24, wy / 24, seed + 3, 2);
          rm = ramp(rm + (n - 0.5) * 0.9, 0.42, 0.62) * (0.55 + n * 0.6);
          h += rm * 15 + rm * Math.max(0, vnoise(wx / 13, wy / 13, seed + 4) - 0.45) * 22;
        }
        // rugged cliff faces, broken into ledges
        if (f & F_CLIFF) h += (vnoise(wx / 9, wy / 9, seed + 9) - 0.5) * 7 + Math.sin(h * 0.42 + vnoise(wx / 34, wy / 34, seed + 8) * 6) * 1.5;
        h += (vnoise(wx / 23, wy / 23, seed + 1) - 0.5) * 3;
        const k = j * S + i;
        // cover has a thickness, so its rim catches the light
        cover[k] = f & (F_WATER | F_EDGE) ? 0 : this.coverAt(wx, wy) * (f & (F_CLIFF | F_RAMP) ? 0.35 : 1) * Math.max(0, 1 - rm * 1.6);
        if (pal.pattern === 'comb' && !(f & (F_WATER | F_EDGE))) h += ramp(cellAt(wx, wy)[0], 0.76, 0.95) * 2.6;
        hbuf[k] = h + cover[k]! * 1.7;
        rockMask[k] = rm;
      }
    }
    const img = new ImageData(HALF, HALF);
    const data = img.data;
    const cLow = hex(pal.low);
    const cMid = hex(pal.mid);
    const cHigh = hex(pal.high);
    const cRock = hex(pal.rock);
    const cDeep = hex(pal.deep);
    const cEdge = hex(pal.edge);
    const cTA = hex(pal.tintA);
    const cTB = hex(pal.tintB);
    const cCover = hex(pal.cover);
    const cBright = hex(pal.pebble);
    const cHot: RGB = [255, 110, 30];
    const lava = pal.liquid === 'lava';
    const sky = pal.liquid === 'sky';
    const { floats } = this;
    const foamAt = [new ImageData(HALF, HALF), new ImageData(HALF, HALF)];
    const cFoam: RGB = lava ? [255, 214, 110] : pal.liquid === 'honey' ? [255, 226, 140] : [240, 252, 255];
    let wetChunk = false;
    // light direction (from top-left, above)
    const lx = -0.55;
    const ly = -0.62;
    const lz = 0.56;
    for (let j = 0; j < HALF; j++) {
      for (let i = 0; i < HALF; i++) {
        const k = (j + 1) * S + (i + 1);
        const o = (j * HALF + i) * 4;
        const wx = ox + i * 2 + 1;
        const wy = oy + j * 2 + 1;
        const f = this.flagsAt(Math.floor(wx / TILE), Math.floor(wy / TILE));
        if (f & F_EDGE) {
          for (let q = 0; q < 3; q++) data[o + q] = cEdge[q]!;
          data[o + 3] = 255;
          continue;
        }
        const wet = this.wetAt(wx, wy);
        const open = ramp(wet, 0.46, 0.54);
        if (open > 0) {
          wetChunk = true;
          // foam lines run along the shore, broken up by noise
          const gaps = ramp(vnoise(wx / 12, wy / 12, seed + 70), 0.3, 0.6);
          for (const [n, mid] of [[0, 0.57], [1, 0.71]] as const) {
            if (floats) break;
            const a = Math.max(0, 1 - Math.abs(wet - mid) / 0.045) * (n ? gaps : 1) * (lava ? 0.9 : 0.8);
            if (a <= 0) continue;
            const d = foamAt[n]!.data;
            for (let q = 0; q < 3; q++) d[o + q] = cFoam[q]!;
            d[o + 3] = a * 255;
          }
        }
        const gx = (hbuf[k + 1]! - hbuf[k - 1]!) / 4;
        const gy = (hbuf[k + S]! - hbuf[k - S]!) / 4;
        const nl = 1 / Math.sqrt(gx * gx + gy * gy + 1);
        const dot = (-gx * lx - gy * ly + lz) * nl;
        let sh = 0.42 + dot * 0.78;
        const steep = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 0.9);
        const h = hbuf[k]!;
        const lev = Math.max(0, Math.min(2, h / LEVEL_H));
        let col: RGB = lev < 1 ? mix(cLow, cMid, lev) : mix(cMid, cHigh, lev - 1);
        // large-scale tint patches
        const t1 = fbm(wx / 160, wy / 160, seed + 21, 2);
        const t2 = fbm(wx / 110, wy / 110, seed + 33, 2);
        col = mix(col, cTA, Math.max(0, t1 - 0.45) * 1.3);
        col = mix(col, cTB, Math.max(0, t2 - 0.5) * 1.3);
        const cv = cover[k]!;
        if (cv > 0) col = mix(col, mix(cCover, t1 > 0.5 ? WHITE : BLACK, Math.abs(t1 - 0.5) * 0.55 + (vnoise(wx / 5, wy / 5, seed + 52) - 0.5) * 0.12), cv * (1 - steep * 0.8) * 0.92);
        if (pal.pattern) {
          const tone = pal.pattern === 'mown' ? ramp(Math.sin((wx * Math.PI) / 64), -0.25, 0.25) * 0.2 - 0.1 : (cellAt(wx, wy)[1] - 0.5) * 0.22;
          col = mix(col, tone > 0 ? cBright : BLACK, Math.abs(tone) * (pal.pattern === 'mown' ? cv : 1));
        }
        const wood = this.blend(this.woods, wx, wy);
        if (wood > 0) {
          // shade and old leaves under the trees
          sh -= wood * 0.2;
          col = mix(col, cTB, wood * (0.2 + vnoise(wx / 9, wy / 9, seed + 18) * 0.35));
        }
        const way = this.blend(this.ramps, wx, wy);
        if (way > 0) {
          // a trodden way up: worn soil in low steps
          const worn = ramp(way + (t2 - 0.5) * 0.5, 0.35, 0.65);
          col = mix(col, cTA, worn * 0.4);
          sh += Math.sin((h / LEVEL_H) * Math.PI * 9 + vnoise(wx / 20, wy / 20, seed + 12) * 2) * 0.07 * worn;
        }
        const face = steep * (f & F_CLIFF ? 1 : 0.6);
        if (face > 0.05) {
          // layers of rock, each its own tone
          const layer = vnoise(h * 0.3 + vnoise(wx / 40, wy / 40, seed + 14) * 3, 0.5, seed + 15);
          col = mix(col, mix(cRock, layer > 0.5 ? WHITE : BLACK, Math.abs(layer - 0.5) * 0.7), Math.min(0.95, face * 1.15));
        }
        const rm = rockMask[k]!;
        if (rm > 0) col = mix(col, cRock, Math.min(0.92, rm * 1.6));
        const rough = this.blend(this.rough, wx, wy);
        if (rough > 0) col = pal.path ? mix(col, hex(pal.path), ramp(rough + (t1 - 0.5) * 0.3, 0.42, 0.5) * Math.max(0, 1 - rm * 2)) : mix(col, cRock, ramp(rough + (t1 - 0.5) * 0.8, 0.3, 0.6) * (0.2 + vnoise(wx / 8, wy / 8, seed + 16) * 0.3));
        // high ground to the top left shades what lies below it
        const above = this.blend(this.heights, wx - 18, wy - 24) - this.blend(this.heights, wx, wy);
        if (above > 0.12) sh -= Math.min(0.3, (above - 0.12) * 0.55);
        // light thrown back by the ground keeps steep faces readable
        if (sh < 0.62) sh = 0.62 - (0.62 - sh) * 0.32;
        // fine grain
        sh += vnoise(wx / 3.1, wy / 3.1, seed + 5) * 0.12 + vnoise(wx / 11, wy / 11, seed + 6) * 0.1 - 0.11;
        if (wet > 0.12 && !floats) {
          if (lava) col = mix(col, cHot, ramp(wet, 0.12, 0.5) * 0.65);
          else sh -= ramp(wet, 0.2, 0.46) * 0.2;
        }
        const land = 1 - open;
        const deep = floats ? 0 : open * ramp(wet, 0.6, 1) * (lava ? 0.3 : 0.72);
        const a = land + deep;
        for (let q = 0; q < 3; q++) data[o + q] = a > 0 ? (Math.min(255, Math.max(0, col[q]! * sh)) * land + cDeep[q]! * deep) / a : 0;
        data[o + 3] = a * 255;
      }
    }
    const base = this.newCanvas();
    const ctx = base.getContext('2d')!;
    const lay = (into: CanvasRenderingContext2D, what: ImageData): void => {
      this.shadeCanvas.getContext('2d')!.putImageData(what, 0, 0);
      into.drawImage(this.shadeCanvas, 0, 0, CHUNK_PX, CHUNK_PX);
    };
    lay(ctx, img);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.drawImage(grain(), 0, 0, CHUNK_PX, CHUNK_PX);
    ctx.globalCompositeOperation = 'source-over';
    if (floats) {
      ctx.globalCompositeOperation = 'destination-over';
      this.drawUnderside(ctx, cx, cy);
      ctx.globalCompositeOperation = 'source-over';
    }
    this.drawScenery(ctx, cx, cy);
    const foam = wetChunk
      ? foamAt.map((f, i) => {
          const c = canvas(HALF);
          const k = c.getContext('2d')!;
          k.putImageData(f, 0, 0);
          if (sky) this.drawFalls(k, cx, cy, i);
          return c;
        })
      : [];
    return { base, final: base, foam, wet: wetChunk, combVer: 0, used: this.frame };
  }

  /** Tiles of open air with land above them, as far as what hangs from it reaches into a chunk. */
  private *rims(cx: number, cy: number): Generator<[tx: number, ty: number, rnd: () => number]> {
    for (let ty = cy * CHUNK_TILES - HANG; ty < (cy + 1) * CHUNK_TILES + 1; ty++) {
      for (let tx = cx * CHUNK_TILES - 2; tx < (cx + 1) * CHUNK_TILES + 2; tx++) {
        if (this.flagsAt(tx, ty) & F_WATER && !(this.flagsAt(tx, ty - 1) & (F_WATER | F_EDGE))) yield [tx, ty, mulberry((tx * 92821) ^ (ty * 68917) ^ this.seed)];
      }
    }
  }

  /** The rock under a floating island, tapering off into haze. */
  private drawUnderside(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
    ctx.save();
    ctx.translate(-cx * CHUNK_PX, -cy * CHUNK_PX);
    for (const layer of [0, 1]) {
      for (const [tx, ty, rnd] of this.rims(cx, cy)) {
        const x = (tx + 0.5) * TILE;
        const y = ty * TILE - 14;
        const big = vnoise(tx / 5, ty / 5, this.seed + 80);
        const len = (0.9 + big * 2.6 + rnd() * 0.9) * TILE * (layer ? 1.25 : 0.8);
        const w = TILE * (0.8 + rnd() * 0.5);
        const lean = (rnd() - 0.5) * 16;
        const col = mix(hex(this.pal.rock), layer ? BLACK : WHITE, layer ? 0.32 : 0.02 + rnd() * 0.08);
        for (const [half, tone] of [[-1, 0.12], [1, -0.18]] as const) {
          const g = ctx.createLinearGradient(0, y, 0, y + len);
          const c = mix(col, tone > 0 ? WHITE : BLACK, Math.abs(tone));
          g.addColorStop(0, rgb(mix(c, BLACK, 0.35)));
          g.addColorStop(0.35, rgb(c));
          g.addColorStop(1, rgb(mix(c, hex(this.pal.water), 0.75), 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + half * w, y);
          ctx.lineTo(x + half * w * 0.72 + lean * 0.3, y + len * (0.36 + rnd() * 0.12));
          ctx.lineTo(x + half * w * 0.3 + lean * 0.7, y + len * 0.72);
          ctx.lineTo(x + lean, y + len);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    ctx.restore();
    ctx.save();
    ctx.translate(-cx * CHUNK_PX, -cy * CHUNK_PX);
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineCap = 'round';
    for (const [tx, ty, rnd] of this.rims(cx, cy)) {
      // roots and lit vines hang over the edge
      for (let i = 0; i < 2; i++) {
        if (rnd() < 0.45) continue;
        const x = (tx + rnd()) * TILE;
        const y = ty * TILE - 6;
        const len = TILE * (0.5 + rnd() * 1.1);
        const bend = (rnd() - 0.5) * 22;
        const lit = rnd() < 0.4;
        ctx.strokeStyle = lit ? this.pal.leaf[Math.floor(rnd() * this.pal.leaf.length)]! : '#4a4038';
        ctx.lineWidth = lit ? 1.8 : 2.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + bend, y + len * 0.5, x + bend * 0.3, y + len);
        ctx.stroke();
        if (lit) {
          ctx.fillStyle = this.pal.bloom[0]!;
          ctx.beginPath();
          ctx.arc(x + bend * 0.3, y + len, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  /** Waterfalls over the rim; two takes of each, so they shimmer. */
  private drawFalls(ctx: CanvasRenderingContext2D, cx: number, cy: number, take: number): void {
    ctx.save();
    ctx.scale(0.5, 0.5);
    ctx.translate(-cx * CHUNK_PX, -cy * CHUNK_PX);
    for (const [tx, ty, rnd] of this.rims(cx, cy)) {
      if (rnd() > 0.045) continue;
      const x = (tx + 0.5) * TILE;
      const y = ty * TILE - 10;
      const len = TILE * (HANG - 1.2);
      const r2 = mulberry(tx * 31 + ty * 17 + take * 7);
      for (let i = 0; i < 9; i++) {
        const dx = (i - 4) * 3.4 + (r2() - 0.5) * 3;
        const from = r2() * 0.25 * len;
        const g = ctx.createLinearGradient(0, y, 0, y + len);
        g.addColorStop(0, 'rgba(235,250,255,0.95)');
        g.addColorStop(0.5, 'rgba(200,235,255,0.6)');
        g.addColorStop(1, 'rgba(220,240,255,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.6 + r2() * 3;
        ctx.beginPath();
        ctx.moveTo(x + dx, y + (take ? from : 0));
        ctx.quadraticCurveTo(x + dx, y + len * 0.5, x + dx * 1.7, y + len);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** Props of this chunk and those reaching in from its neighbours, back to front. */
  private drawScenery(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
    const { map: m, pal } = this;
    const ox = cx * CHUNK_PX;
    const oy = cy * CHUNK_PX;
    ctx.save();
    ctx.translate(-ox, -oy);
    for (let ty = cy * CHUNK_TILES - 1; ty < (cy + 1) * CHUNK_TILES + 2; ty++) {
      for (let tx = cx * CHUNK_TILES - 1; tx < (cx + 1) * CHUNK_TILES + 1; tx++) {
        const f = this.flagsAt(tx, ty);
        if (f & F_EDGE) continue;
        const rnd = mulberry((tx * 73856093) ^ (ty * 19349663) ^ (this.seed * 7));
        const x = tx * TILE;
        const y = ty * TILE;
        const here = (g: typeof pal.grows, fits: (x: number, y: number) => boolean) => sow(ctx, g, x, y, TILE, rnd, m.tileset, pal, fits);
        if (f & F_WATER) {
          here(pal.afloat, (px, py) => this.wetAt(px, py) > 0.8);
        } else if (f & F_ROCK) {
          here({ pebble: 0.8 }, () => true);
          if (rnd() < 0.62) plant(ctx, pal.tall[Math.floor(rnd() * pal.tall.length)]!, x + 8 + rnd() * 16, y + 14 + rnd() * 14, rnd, m.tileset, pal);
        } else if (f & F_CLIFF) {
          // rubble gathers at the foot
          here({ pebble: 1.1 }, (px, py) => this.blend(this.heights, px, py) < m.elev[ty * m.w + tx]! - 0.42);
        } else {
          const dry = (px: number, py: number) => this.wetAt(px, py) < 0.4;
          if (this.wetAt(x + 16, y + 16) > 0.02) here(pal.shore, dry);
          here(this.coverAt(x + 16, y + 16) > 0.5 && !(pal.path && f & F_ROUGH) ? pal.grows : pal.bare, dry);
        }
      }
    }
    ctx.restore();
  }

  private renderComb(chunk: Chunk, cx: number, cy: number, comb: Comb): void {
    const ctx = chunk.final.getContext('2d')!;
    ctx.clearRect(0, 0, CHUNK_PX, CHUNK_PX);
    ctx.drawImage(chunk.base, 0, 0, CHUNK_PX, CHUNK_PX);
    ctx.save();
    ctx.translate(-cx * CHUNK_PX, -cy * CHUNK_PX);
    comb.races.forEach((race, i) =>
      drawRaceGround(ctx, comb, i, raceFxOf(race).ground, cx * CHUNK_TILES - 1, cy * CHUNK_TILES - 1, (cx + 1) * CHUNK_TILES + 1, (cy + 1) * CHUNK_TILES + 1));
    ctx.restore();
    chunk.combVer = comb.chunkVer[cy * comb.cw + cx]!;
  }

  private getChunk(cx: number, cy: number, comb: Comb): Chunk {
    const key = cy * this.chunkCols + cx;
    let ch = this.chunks.get(key);
    if (!ch) {
      ch = this.renderBase(cx, cy);
      this.chunks.set(key, ch);
      this.evict();
    }
    ch.used = this.frame;
    const ver = comb.chunkVer[cy * comb.cw + cx];
    if (ver !== ch.combVer) {
      if (ch.final === ch.base) ch.final = this.newCanvas();
      this.renderComb(ch, cx, cy, comb);
    }
    return ch;
  }

  private evict(): void {
    if (this.chunks.size <= this.maxChunks) return;
    let oldestKey = -1;
    let oldest = Infinity;
    for (const [k, c] of this.chunks) {
      if (c.used < oldest) {
        oldest = c.used;
        oldestKey = k;
      }
    }
    const c = this.chunks.get(oldestKey);
    if (c) {
      this.pool.push(c.base);
      if (c.final !== c.base) this.pool.push(c.final);
      this.chunks.delete(oldestKey);
    }
  }

  /** ms of chunk generation allowed per frame (at least one chunk is always made) */
  budgetMs = 8;

  /** Draw visible chunks. ctx must be in world coordinates. At most `budget` new chunks per frame.
   * `behind` draws what stands between the liquid and the land. */
  draw(ctx: CanvasRenderingContext2D, cam: Camera, comb: Comb, time: number, behind?: () => void, budget = 6): void {
    this.frame++;
    const t0 = performance.now();
    const x0 = Math.max(0, Math.floor(cam.x / CHUNK_PX));
    const y0 = Math.max(0, Math.floor(cam.y / CHUNK_PX));
    const x1 = Math.min(this.chunkCols - 1, Math.floor((cam.x + cam.viewW) / CHUNK_PX));
    const y1 = Math.min(this.chunkRows - 1, Math.floor((cam.y + cam.viewH) / CHUNK_PX));
    this.liquid.flow(time, cam);
    // whole device pixels, so no seam shows between see-through chunks
    const m = ctx.getTransform();
    const snap = (v: number, off: number): number => (Math.round(v * CHUNK_PX * m.a + off) - off) / m.a;
    let made = 0;
    const land: (() => void)[] = [];
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const x = snap(cx, m.e);
        const y = snap(cy, m.f);
        const w = snap(cx + 1, m.e) - x;
        const h = snap(cy + 1, m.f) - y;
        if (!this.chunks.has(cy * this.chunkCols + cx)) {
          if (made >= budget || (made > 0 && performance.now() - t0 > this.budgetMs)) {
            ctx.fillStyle = this.pal.low;
            ctx.fillRect(x, y, w, h);
            continue;
          }
          made++;
        }
        const ch = this.getChunk(cx, cy, comb);
        if (ch.wet) this.liquid.draw(ctx, x, y, w, h);
        land.push(() => {
          ctx.drawImage(ch.final, x, y, w, h);
          ch.foam.forEach((f, i) => {
            ctx.globalAlpha = 0.45 + 0.4 * Math.sin(time * 1.3 + i * 2.6);
            ctx.drawImage(f, x, y, w, h);
          });
          ctx.globalAlpha = 1;
        });
      }
    }
    behind?.();
    for (const put of land) put();
    this.maxChunks = Math.max(64, (x1 - x0 + 2) * (y1 - y0 + 2) + 8);
  }
}

function canvas(size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

function computeHeights(m: GameMap): Float32Array {
  const { w, h } = m;
  const H = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) H[i] = m.elev[i];
  // cliffs sit halfway down
  for (let ty = 0; ty < h; ty++) {
    for (let tx = 0; tx < w; tx++) {
      const i = ty * w + tx;
      if (!(m.flags[i] & F_CLIFF)) continue;
      let lo = m.elev[i];
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const x = tx + dx;
          const y = ty + dy;
          if (x < 0 || y < 0 || x >= w || y >= h) continue;
          lo = Math.min(lo, m.elev[y * w + x]);
        }
      }
      H[i] = (m.elev[i] + lo) / 2;
    }
  }
  // ramps: relax towards the average of their neighbours (harmonic interpolation)
  const ramps: number[] = [];
  for (let i = 0; i < w * h; i++) if (m.flags[i] & F_RAMP) ramps.push(i);
  for (let it = 0; it < 40; it++) {
    for (const i of ramps) {
      const tx = i % w;
      const ty = (i - tx) / w;
      let s = 0;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const x = tx + dx;
          const y = ty + dy;
          if (x < 0 || y < 0 || x >= w || y >= h) continue;
          s += H[y * w + x];
          n++;
        }
      }
      if (n) H[i] = s / n;
    }
  }
  for (let i = 0; i < w * h; i++) if (m.flags[i] & F_WATER) H[i] -= 0.45;
  return H;
}

/** Ground colours by height as seen from afar. */
const levels = (pal: Palette): RGB[] => [pal.low, pal.mid, pal.high].map((c) => mix(hex(c), hex(pal.cover), pal.covered * 0.6));

/** Open ground on the overview where a tree fell. */
export function clearTree(c: HTMLCanvasElement, m: GameMap, i: number, scale = 2): void {
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = rgb(levels(TILESETS[m.tileset])[Math.min(2, m.elev[i]!)]!);
  ctx.fillRect((i % m.w) * scale, Math.floor(i / m.w) * scale, scale, scale);
}

/** Small overview image for the minimap (one pixel per tile, scaled up later). */
export function minimapImage(m: GameMap, scale = 2): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = m.w * scale;
  c.height = m.h * scale;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(c.width, c.height);
  const pal = TILESETS[m.tileset];
  const lv = levels(pal);
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      const tx = Math.floor(x / scale);
      const ty = Math.floor(y / scale);
      const f = m.flags[ty * m.w + tx];
      let col: RGB = lv[Math.min(2, m.elev[ty * m.w + tx])];
      if (f & F_CLIFF) col = mix(col, [0, 0, 0], 0.45);
      if (f & F_ROCK) col = hex(pal.rock);
      if (f & F_WATER) col = hex(pal.water);
      if (f & F_TREE) col = mix(hex(pal.leaf[0]!), BLACK, pal.rows === undefined ? 0.25 + ((tx * 7 + ty * 13) % 5) * 0.05 : 0);
      if (f & F_EDGE) col = hex(pal.edge);
      if (f & F_RAMP) col = mix(col, [255, 255, 255], 0.08);
      const o = (y * c.width + x) * 4;
      img.data[o] = col[0];
      img.data[o + 1] = col[1];
      img.data[o + 2] = col[2];
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}
