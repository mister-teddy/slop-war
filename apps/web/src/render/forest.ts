// The trees of a map: they sway, they fall when cut down, and they leave a stump.

import { TILE } from '@slopwar/engine/constants.ts';
import type { Game } from '@slopwar/engine/game.ts';
import { F_TREE, F_WATER, type GameMap, type Tileset } from '@slopwar/engine/map/gamemap.ts';
import { Scout } from '@slopwar/engine/scout.ts';
import type { Camera } from './camera.ts';
import type { Effects } from './effects.ts';
import { poly, stamp, type Stamp } from './matter.ts';
import { hash2, mulberry, shade } from './noise.ts';
import { blossom, branch, crown, curve, disc, hexagon, line, plant, type Ctx, type Rnd } from './scenery.ts';
import { TILESETS, type Palette } from './tilesets.ts';

/** Painted in -1..1 space with the foot at (0, 0.86). */
type TreeArt = (c: Ctx, rnd: Rnd, p: Palette) => void;

const trunk = (c: Ctx, col: string, w: number, top: number): void => {
  c.beginPath();
  c.moveTo(-w * 1.7, 0.88);
  c.quadraticCurveTo(-w, 0.7, -w * 0.8, top);
  c.lineTo(w * 0.8, top);
  c.quadraticCurveTo(w, 0.7, w * 1.8, 0.88);
  c.quadraticCurveTo(0, 0.78, -w * 1.7, 0.88);
  c.fillStyle = shade(col, -0.25);
  c.fill();
  line(c, [[-w * 0.35, 0.72], [-w * 0.35, top]], w * 0.6, shade(col, 0.12));
};
const leafOf = (rnd: Rnd, p: Palette): string => p.leaf[Math.floor(rnd() * p.leaf.length)]!;
/** One tier of a conifer: a ragged skirt, lit from the left. */
const skirt = (c: Ctx, y: number, w: number, h: number, col: string): void => {
  for (const [from, to, tone] of [[-1, 1, -0.34], [-1, 0.12, 0.02]] as const) {
    c.beginPath();
    c.moveTo(0, y - h);
    c.lineTo(to * w, y);
    for (let i = 0; i <= 4; i++) {
      const x = to * w + ((from - to) * w * i) / 4;
      c.quadraticCurveTo(x + w * 0.16, y + 0.13, x, y + (i % 2 ? 0.02 : 0.08));
    }
    c.closePath();
    c.fillStyle = shade(col, tone);
    c.fill();
  }
};

const TREES = {
  oak: (c, rnd, p) => {
    trunk(c, '#6b4a2d', 0.13, 0);
    crown(c, rnd, leafOf(rnd, p), -0.28, 0.92, 0.8);
  },
  birch: (c, rnd, p) => {
    trunk(c, '#e8e2d2', 0.08, -0.4);
    for (const y of [0.55, 0.3, 0.12]) line(c, [[-0.05, y], [0.03, y + 0.02]], 0.045, '#3b352d');
    crown(c, rnd, leafOf(rnd, p), -0.4, 0.62, 0.95);
  },
  fir: (c, rnd, p) => {
    trunk(c, '#5b4130', 0.1, 0.4);
    const col = leafOf(rnd, p);
    for (const [y, w, h] of [[0.55, 0.72, 0.72], [0.14, 0.58, 0.66], [-0.24, 0.42, 0.68]] as const) {
      skirt(c, y, w, h, col);
      if (p.air?.fx.matter === 'snow') {
        c.beginPath();
        c.moveTo(0, y - h);
        c.lineTo(-w * 0.78, y - 0.06);
        c.quadraticCurveTo(-w * 0.34, y - 0.26, -w * 0.05, y - 0.2);
        c.quadraticCurveTo(w * 0.1, y - h * 0.62, 0, y - h);
        c.fillStyle = '#f6fbff';
        c.fill();
      }
    }
  },
  acacia: (c, rnd, p) => {
    curve(c, 0, 0.86, -0.02, 0.35, -0.24, -0.12, 0.13, '#5c4129');
    curve(c, 0, 0.6, 0.14, 0.2, 0.36, -0.2, 0.09, '#5c4129');
    const col = leafOf(rnd, p);
    for (const [x, y, w] of [[0.3, -0.24, 0.66], [-0.22, -0.4, 0.74]] as const) {
      disc(c, x, y + 0.07, w, shade(col, -0.42), 0.24);
      disc(c, x, y, w, shade(col, -0.1), 0.22);
      disc(c, x - 0.12, y - 0.07, w * 0.62, shade(col, 0.2), 0.11);
    }
  },
  bare: (c, rnd, p) => {
    trunk(c, p.leaf[0]!, 0.15, 0.35);
    branch(c, rnd, 0, 0.42, -Math.PI / 2 + (rnd() - 0.5) * 0.4, 0.55, 0.2, p.leaf[0]!);
  },
  willow: (c, rnd, p) => {
    trunk(c, '#4c443a', 0.14, 0);
    const col = leafOf(rnd, p);
    crown(c, rnd, col, -0.42, 0.72, 0.5);
    for (let i = 0; i < 11; i++) {
      const x = -0.82 + i * 0.164;
      const len = 0.62 + rnd() * 0.42 - Math.abs(x) * 0.15;
      curve(c, x * 0.82, -0.42, x * 1.12, -0.2, x * 1.08, -0.42 + len, 0.085, shade(col, i % 3 ? -0.18 : 0.14));
    }
  },
  palm: (c, rnd, p) => {
    curve(c, 0, 0.86, 0.1, 0.2, -0.12, -0.35, 0.13, '#7a5836');
    curve(c, -0.03, 0.86, 0.06, 0.2, -0.15, -0.35, 0.05, '#b48c5a');
    const col = leafOf(rnd, p);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rnd() * 0.3;
      curve(c, -0.12, -0.36, -0.12 + Math.cos(a) * 0.5, -0.78 + Math.sin(a) * 0.14, -0.12 + Math.cos(a) * 0.82, -0.2 + Math.sin(a) * 0.36, 0.13, shade(col, Math.sin(a) < 0 ? -0.32 : 0.08));
    }
  },
  /** Undergrowth: arching fronds around a dark heart. */
  fern: (c, rnd, p) => {
    disc(c, 0, 0.66, 0.42, shade(leafOf(rnd, p), -0.55), 0.2);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = ((i * 4) % n) / (n - 1) * 2 - 1;
      const col = shade(leafOf(rnd, p), -0.25 + 0.45 * (i / n));
      const [x, y] = [a * (0.6 + rnd() * 0.25), 0.3 - (1 - Math.abs(a)) * 0.5 + rnd() * 0.12];
      for (let k = 1; k <= 7; k++) {
        const t = k / 8;
        const at = (u: number): [number, number] => [x * u, 0.8 + (y - 0.8) * u - Math.sin(u * Math.PI) * 0.22 * (1 - Math.abs(a) * 0.4)];
        const [px, py] = at(t);
        const len = 0.2 * (1 - t * 0.75);
        for (const s of [1, -1]) line(c, [[px, py], [px + len * (0.5 * Math.sign(a || 1) + 0.3 * s), py + len * 0.8 * s]], 0.055 * (1.2 - t), col);
      }
      curve(c, 0, 0.8, x * 0.4, 0.8 + (y - 0.8) * 0.75, x, y, 0.035, shade(col, 0.25));
    }
  },
  /** Grows on the floating islands: a thin stalk with a lit bell. */
  bell: (c, rnd, p) => {
    curve(c, 0, 0.86, 0.22, 0.1, -0.08, -0.45, 0.09, '#3f4f78');
    const col = leafOf(rnd, p);
    disc(c, -0.1, -0.3, 0.72, shade(col, -0.45), 0.34);
    disc(c, -0.12, -0.42, 0.68, shade(col, -0.08), 0.36);
    disc(c, -0.3, -0.56, 0.34, shade(col, 0.32), 0.16);
    for (let i = 0; i < 6; i++) {
      const x = -0.62 + i * 0.2;
      const y = -0.1 + rnd() * 0.3;
      line(c, [[x, -0.26], [x, y]], 0.025, shade(col, 0.2));
      disc(c, x, y, 0.06, '#eaffd8');
    }
  },
  /** A block of a clipped hedge, as wide and deep as a tile in a row. */
  hedge: (c, rnd, p) => {
    const col = leafOf(rnd, p);
    const [half, back, front] = [TILE / ROW_R / 2, -0.86, 0.24];
    const leaves = (n: number, y0: number, y1: number, tone: number): void => {
      for (let i = 0; i < n; i++) disc(c, (rnd() * 2 - 1) * half, y0 + rnd() * (y1 - y0), 0.05 + rnd() * 0.04, shade(col, tone + (rnd() - 0.5) * 0.3), 0.045, rnd() * 3);
    };
    const block = (y0: number, y1: number, tone: number): void => {
      c.fillStyle = shade(col, tone);
      c.fillRect(-half - 0.03, y0, half * 2 + 0.06, y1 - y0);
    };
    block(front - 0.2, 0.88, -0.5);
    leaves(34, front + 0.05, 0.82, -0.42);
    block(back, front, 0.02);
    leaves(64, back + 0.04, front - 0.02, 0.08);
    c.fillStyle = shade(col, 0.24);
    c.fillRect(-half - 0.03, front - 0.05, half * 2 + 0.06, 0.05);
    if (rnd() < 0.3) for (let i = 0; i < 3; i++) blossom(c, (rnd() * 2 - 1) * 0.36, back + 0.2 + rnd() * 0.7, 0.3, p.bloom[Math.floor(rnd() * 2)]!);
  },
  /** A cell of a comb, open and full of honey or closed with a lid. Its corners meet those of its neighbours. */
  wax: (c, rnd, p) => {
    const col = leafOf(rnd, p);
    const half = TILE / ROW_R / 2 + 0.012;
    const [top, tall] = [-0.2, 0.5];
    for (const [side, tone] of [[-1, -0.16], [1, -0.4]] as const) {
      poly(c, [[side * half, top + half * 0.667], [0, top + half * 1.333], [0, top + half * 1.333 + tall], [side * half, top + half * 0.667 + tall]]);
      c.fillStyle = shade('#de8c1e', tone);
      c.fill();
    }
    const cell = (k: number, dy: number, fill: string): void => {
      hexagon(c, 0, top + dy, half * k, half * k * 1.333);
      c.fillStyle = fill;
      c.fill();
    };
    cell(1, 0, shade(col, 0.42));
    if (rnd() < 0.4) {
      cell(0.8, 0.015, shade(col, -0.08));
      cell(0.68, -0.02, shade(col, 0.14));
      disc(c, -0.1, top - 0.16, 0.13, shade(col, 0.5), 0.08, -0.5);
    } else {
      cell(0.78, 0, '#7a420c');
      cell(0.66, 0.06, p.water);
      disc(c, -0.1, top - 0.08, 0.11, '#ffe9a0', 0.06, -0.5);
      disc(c, 0.12, top + 0.2, 0.05, '#ffd676');
    }
  },
} satisfies Record<string, TreeArt>;
export type TreeKind = keyof typeof TREES;

/** Share of the trees that are giants, on tilesets that have them. */
const GIANTS = 0.4;
/** Half the size a tree in a row is drawn at, px: neighbours touch, and each row hides the foot of the one behind. */
export const ROW_R = 31;
/** How much of a giant is seen to fall, px. */
const LOG = 420;
const VARIANTS = 6;
export const FOOT = 0.86;
const FALL = 0.75;
const LIE = 0.7;
const PX = 128;
/** One of the ways a kind of tree grows, in a -1..1 square with its foot at (0, FOOT). */
export const treeStamp = (kind: TreeKind, tileset: Tileset, v: number): Stamp => stamp(`tree-${kind}-${tileset}-${v}`, (c) => TREES[kind](c, mulberry(v * 911 + 17), TILESETS[tileset]), PX);

interface Giant {
  x: number;
  y: number;
  /** half its width, px */
  w: number;
  /** where the land behind it ends, and where the next one hides it for good */
  rim: number;
  gone: number;
  /** shade, bark, light */
  tones: readonly [string, string, string];
}
const BANDS = [[-1.12, 1.12], [-1, 0.55], [-0.85, -0.2]] as const;
/** A straight trunk from its foot at (x, y) up to `top`. */
function pole(ctx: Ctx, x: number, y: number, w: number, top: number, tones: Giant['tones']): void {
  BANDS.forEach(([l, r], i) => {
    ctx.beginPath();
    ctx.moveTo(x + l * w, top);
    ctx.lineTo(x + l * w, y - 26);
    ctx.quadraticCurveTo(x + l * w, y - 5, x + l * w * 1.4, y);
    ctx.lineTo(x + r * w * 1.4, y);
    ctx.quadraticCurveTo(x + r * w, y - 5, x + r * w, y - 26);
    ctx.lineTo(x + r * w, top);
    ctx.fillStyle = tones[i]!;
    ctx.fill();
  });
}

export class Forest {
  private map: GameMap;
  private giants = new Map<number, Giant>();
  private pal: Palette;
  private tileset: Tileset;
  /** 1 while the viewer knows of a standing tree */
  private up: Uint8Array;
  private falling = new Map<number, number>();
  private stumps: number[] = [];
  private scout: Scout;
  private first = true;

  constructor(map: GameMap, team: number) {
    this.map = map;
    this.tileset = map.tileset;
    this.pal = TILESETS[map.tileset];
    this.up = Uint8Array.from(map.flags, (f) => (f & F_TREE ? 1 : 0));
    this.scout = new Scout(team);
    const barks = this.pal.giants;
    if (!barks) return;
    const { w, flags } = map;
    for (let i = 0; i < flags.length; i++) {
      if (!this.up[i] || hash2(i, 6, 9) > GIANTS) continue;
      const [x, y] = this.foot(i);
      const half = 5 + hash2(i, 8, 9) * 5;
      if ([...this.giants.values()].some((g) => Math.abs(g.x - x) < g.w + half + 7 && y - g.y < 9 * TILE)) continue;
      let row = Math.floor(i / w);
      const open = (px: number): boolean => !!(flags[row * w + Math.floor(px / TILE)]! & F_WATER);
      while (row >= 0 && !open(x)) row--;
      const rim = row * TILE;
      while (row >= 0 && (open(x - half) || open(x + half))) row--;
      const bark = barks[Math.floor(hash2(i, 7, 9) * barks.length)]!;
      this.giants.set(i, { x, y, w: half, rim, gone: row < 0 ? -Infinity : row * TILE, tones: [shade(bark, -0.5), bark, shade(bark, 0.4)] });
    }
  }

  /** Where the foot of a tile's tree stands. */
  private foot(i: number): [number, number] {
    const { w } = this.map;
    const tx = i % w;
    const ty = (i - tx) / w;
    const { rows } = this.pal;
    if (rows !== undefined) return [(tx + 0.5 + (ty % 2 ? rows : -rows)) * TILE, (ty + 1.02) * TILE];
    return [(tx + 0.5 + (ty % 2 ? 0.22 : -0.22) + (hash2(tx, ty, 3) - 0.5) * 0.5) * TILE, (ty + 0.7 + (hash2(tx, ty, 4) - 0.5) * 0.7) * TILE];
  }

  update(g: Game, dt: number, fx: Effects): void {
    if (!g.trees) return;
    for (const i of this.scout.fallen(g)) {
      this.up[i] = 0;
      this.stumps.push(i);
      // cut down before this view opened
      if (!this.first) this.falling.set(i, 0);
    }
    this.first = false;
    for (const [i, t] of this.falling) {
      if (t < FALL && t + dt >= FALL) {
        const [x, y] = this.foot(i);
        const lay = x + this.side(i) * 34;
        fx.spray({ matter: this.pal.leafMatter, color: this.pal.leaf[0]! }, lay, y - 4, 9, { from: 18, up: 1.2 });
        fx.spray({ matter: 'dust', color: this.pal.pebble }, lay, y, 5, { from: 20 });
        fx.quake(lay, y, 1.4);
      }
      if (t + dt > FALL + LIE) this.falling.delete(i);
      else this.falling.set(i, t + dt);
    }
  }

  /** Which way it topples. One in a row sinks where it stands. */
  private side(i: number): number {
    return this.pal.rows !== undefined ? 0 : hash2(i, 5, 9) < 0.5 ? -1 : 1;
  }

  private art(i: number): [img: Stamp, r: number] {
    const tx = i % this.map.w;
    const ty = (i - tx) / this.map.w;
    const kinds = this.pal.trees;
    // one kind takes a patch of the wood, with a few strangers
    const patch = hash2(tx >> 2, ty >> 2, 11) * 0.75 + hash2(tx, ty, 12) * 0.25;
    const kind = kinds[Math.floor(patch * kinds.length)]!;
    const v = Math.floor(hash2(tx, ty, 13) * VARIANTS);
    return [treeStamp(kind, this.tileset, v), this.pal.rows === undefined ? 22 + hash2(tx, ty, 14) * 14 : ROW_R];
  }

  drawStumps(ctx: Ctx, cam: Camera): void {
    for (const i of this.stumps) {
      const [x, y] = this.foot(i);
      if (x < cam.x - 20 || y < cam.y - 20 || x > cam.x + cam.viewW + 20 || y > cam.y + cam.viewH + 30) continue;
      ctx.globalAlpha = 0.95;
      plant(ctx, this.pal.stump ?? 'stump', x, y, mulberry(i), this.tileset, this.pal);
    }
    ctx.globalAlpha = 1;
  }

  /** The giants above the abyss: they pass behind the land further north, or leave at the top of the view. */
  drawBehind(ctx: Ctx, cam: Camera): void {
    for (const [i, { x, y, w, gone, tones }] of this.giants) {
      if (this.up[i] && y > cam.y && gone < cam.y + cam.viewH && x + w * 2 > cam.x && x - w * 2 < cam.x + cam.viewW) pole(ctx, x, y, w, Math.max(gone, cam.y - 4), tones);
    }
  }

  /** `behind`: tiles somebody stands on; the trees that would hide them turn see-through. */
  draw(ctx: Ctx, cam: Camera, time: number, behind: ReadonlySet<number>): void {
    const { w, h } = this.map;
    const x0 = Math.max(0, Math.floor(cam.x / TILE) - 1);
    const x1 = Math.min(w - 1, Math.floor((cam.x + cam.viewW) / TILE) + 1);
    const y0 = Math.max(0, Math.floor(cam.y / TILE));
    const y1 = Math.min(h - 1, Math.floor((cam.y + cam.viewH) / TILE) + 6);
    const m = ctx.getTransform();
    const row = this.pal.rows !== undefined;
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const i = ty * w + tx;
        const t = this.falling.get(i);
        if (!this.up[i] && t === undefined) continue;
        const [x, y] = this.foot(i);
        const [img, r] = this.art(i);
        let turn = 0;
        let lean = row ? 0 : Math.sin(time * 1.1 + tx * 0.7 + ty * 0.4) * 0.035;
        let tall = 1;
        ctx.globalAlpha = 1;
        if (t !== undefined) {
          const down = Math.min(1, t / FALL) ** 2.6;
          turn = down * 1.5 * this.side(i);
          if (row) tall = 1 - down * 0.85;
          lean = 0;
          ctx.globalAlpha = Math.min(1, (FALL + LIE - t) / (LIE * 0.6));
        } else if (behind.has(i - w) || behind.has(i - w - 1) || behind.has(i - w + 1) || behind.has(i - 2 * w)) ctx.globalAlpha = 0.42;
        const giant = this.giants.get(i);
        if (giant) {
          const [gc, gs] = [Math.cos(turn) * m.a, Math.sin(turn) * m.a];
          ctx.setTransform(gc, gs, -gs, gc, m.e + x * m.a, m.f + y * m.a);
          pole(ctx, 0, 0, giant.w, t === undefined ? giant.rim - y : -LOG, giant.tones);
        }
        const c = Math.cos(turn) * m.a * r;
        const s = Math.sin(turn) * m.a * r;
        ctx.setTransform(c, s, -s - lean * m.a * r, c * tall, m.e + x * m.a, m.f + y * m.a);
        ctx.drawImage(img, -1, -1 - FOOT, 2, 2);
      }
    }
    ctx.setTransform(m);
    ctx.globalAlpha = 1;
  }
}
