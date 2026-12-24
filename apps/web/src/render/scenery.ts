// What lies and grows on the ground. Every prop is painted a few times per landscape in
// -1..1 space, upright ones with their foot at the bottom, and stamped from then on.

import type { Tileset } from '@slopwar/engine/map/gamemap.ts';
import { alpha, poly, radial, stamp } from './matter.ts';
import { mulberry, shade } from './noise.ts';
import type { Palette } from './tilesets.ts';

export type Ctx = CanvasRenderingContext2D;
export type Rnd = () => number;
const TAU = Math.PI * 2;

interface PropArt {
  /** Half its width, px. */
  r: readonly [number, number];
  /** Lies on the ground: any heading, no shadow. */
  flat?: boolean;
  draw: (c: Ctx, rnd: Rnd, p: Palette) => void;
}

const pick = <T>(rnd: Rnd, list: readonly T[]): T => list[Math.floor(rnd() * list.length)]!;
export const disc = (c: Ctx, x: number, y: number, r: number, fill: string, ry = r, rot = 0): void => {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, r, ry, rot, 0, TAU);
  c.fill();
};
export const line = (c: Ctx, pts: readonly (readonly [number, number])[], w: number, col: string): void => {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};
export const curve = (c: Ctx, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number, col: string): void => {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x0, y0);
  c.quadraticCurveTo(cx, cy, x1, y1);
  c.stroke();
};
/** A small open flower. */
export const blossom = (c: Ctx, x: number, y: number, k: number, col: string): void => {
  for (let i = 0; i < 5; i++) disc(c, x + Math.cos((i / 5) * TAU) * 0.17 * k, y + Math.sin((i / 5) * TAU) * 0.15 * k, 0.15 * k, shade(col, i > 2 ? -0.12 : 0.1));
  disc(c, x, y, 0.1 * k, '#ffd84a');
};
/** The outline of a cell standing on a corner. */
export const hexagon = (c: Ctx, x: number, y: number, rx: number, ry: number): void => poly(c, [[x, y - ry], [x + rx, y - ry / 2], [x + rx, y + ry / 2], [x, y + ry], [x - rx, y + ry / 2], [x - rx, y - ry / 2]]);
/** A stone lit from the top left. */
const stone = (c: Ctx, pts: readonly (readonly [number, number])[], col: string, ridge: readonly [number, number]): void => {
  poly(c, pts);
  c.fillStyle = col;
  c.fill();
  c.save();
  c.clip();
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % n]!;
    const mx = (a[0] + b[0]) / 2 - ridge[0];
    const my = (a[1] + b[1]) / 2 - ridge[1];
    const lit = (-mx * 0.6 - my * 0.8) / (Math.hypot(mx, my) || 1);
    poly(c, [a, b, ridge]);
    c.fillStyle = shade(col, lit * (lit > 0 ? 0.32 : 0.42));
    c.fill();
  }
  c.restore();
};
const lump = (rnd: Rnd, w: number, top: number, n = 8): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU + rnd() * 0.3;
    const k = 0.82 + rnd() * 0.2;
    return [Math.cos(a) * w * k, 0.3 + Math.sin(a) * (Math.sin(a) < 0 ? 0.3 - top : 0.58) * k];
  });
const blades = (c: Ctx, rnd: Rnd, n: number, col: string, h: number, spread = 0.75): void => {
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * 0.7;
    const lean = x * spread * 2 + (rnd() - 0.5) * 0.3;
    const tip = 0.85 - h * (0.7 + rnd() * 0.4);
    c.beginPath();
    c.moveTo(x - 0.07, 0.85);
    c.quadraticCurveTo(x + lean * 0.3, 0.3, x + lean, tip);
    c.quadraticCurveTo(x + lean * 0.3 + 0.14, 0.4, x + 0.08, 0.85);
    c.fillStyle = shade(col, -0.25 + rnd() * 0.6);
    c.fill();
  }
};
export const crown = (c: Ctx, rnd: Rnd, col: string, y: number, w: number, h: number, dots?: readonly string[]): void => {
  for (const [k, dy, tone] of [[1, 0.08, -0.45], [0.92, 0, -0.12], [0.62, -0.18, 0.16]] as const) {
    c.fillStyle = shade(col, tone);
    c.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      const x = Math.cos(a) * w * 0.55 * k - (tone > 0 ? w * 0.16 : 0);
      const yy = y + Math.sin(a) * h * 0.5 * k + dy;
      c.moveTo(x + w * 0.45 * k, yy);
      c.arc(x, yy, w * 0.45 * k, 0, TAU);
    }
    c.fill();
  }
  if (dots) for (let i = 0; i < 7; i++) disc(c, (rnd() - 0.5) * w * 1.5, y + (rnd() - 0.5) * h * 1.1, 0.07, pick(rnd, dots));
};
export const branch = (c: Ctx, rnd: Rnd, x: number, y: number, a: number, len: number, w: number, col: string): void => {
  const ex = x + Math.cos(a) * len;
  const ey = y + Math.sin(a) * len;
  line(c, [[x, y], [ex, ey]], w, col);
  if (w < 0.05) return;
  for (const s of [-1, 1]) if (rnd() < 0.86) branch(c, rnd, ex, ey, a + s * (0.35 + rnd() * 0.4), len * (0.55 + rnd() * 0.2), w * 0.58, col);
};

const SMALL = {
  tuft: { r: [5, 8.5], draw: (c, rnd, p) => blades(c, rnd, 6, shade(p.cover, 0.05), 1.3) },
  fern: {
    r: [7, 11],
    draw: (c, rnd, p) => {
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * (0.08 + (i / 5) * 0.84) + (rnd() - 0.5) * 0.15;
        const ex = Math.cos(a) * 0.95;
        const ey = 0.55 + Math.sin(a) * 0.95;
        const col = shade(p.cover, -0.1 + rnd() * 0.35);
        curve(c, 0, 0.75, ex * 0.4, ey - 0.35, ex, ey, 0.07, shade(col, -0.3));
        for (let k = 2; k < 8; k++) {
          const t = k / 8;
          const x = ex * t * (0.8 + t * 0.2);
          const y = 0.75 + (ey - 0.75) * t - Math.sin(t * Math.PI) * 0.17;
          disc(c, x, y, 0.17 * (1.15 - t), col, 0.07, a + 1.1);
          disc(c, x, y, 0.17 * (1.15 - t), shade(col, 0.12), 0.07, a - 1.1);
        }
      }
    },
  },
  flower: {
    r: [4.5, 7],
    draw: (c, rnd, p) => {
      blades(c, rnd, 3, p.cover, 0.8);
      const col = pick(rnd, p.bloom);
      for (const [x, y] of [[-0.45, -0.1], [0.35, -0.42], [0.5, 0.25]] as const) {
        line(c, [[x * 0.4, 0.8], [x, y]], 0.08, shade(p.cover, -0.2));
        blossom(c, x, y, 1, col);
      }
    },
  },
  daisy: {
    r: [6, 9],
    draw: (c, rnd, p) => {
      blades(c, rnd, 4, p.cover, 0.6);
      for (const [x, y, k] of [[-0.42, 0.05, 0.8], [0.32, -0.32, 1]] as const) {
        line(c, [[x * 0.4, 0.8], [x, y]], 0.07, shade(p.cover, -0.25));
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU;
          disc(c, x + Math.cos(a) * 0.24 * k, y + Math.sin(a) * 0.2 * k, 0.17 * k, i % 2 ? '#ffffff' : '#e8eef6', 0.09 * k, a);
        }
        disc(c, x, y, 0.13 * k, '#ffc62e', 0.11 * k);
      }
    },
  },
  clover: {
    r: [6, 10], flat: true,
    draw: (c, rnd, p) => {
      for (const [x, y] of [[-0.4, -0.25], [0.35, -0.35], [0, 0.42]] as const) {
        const turn = rnd() * TAU;
        for (let i = 0; i < 3; i++) {
          const a = turn + (i / 3) * TAU;
          disc(c, x + Math.cos(a) * 0.17, y + Math.sin(a) * 0.17, 0.16, shade(p.cover, -0.32));
          disc(c, x + Math.cos(a) * 0.15, y + Math.sin(a) * 0.15, 0.09, shade(p.cover, 0.12));
        }
      }
    },
  },
  ladybird: {
    r: [3, 4], flat: true,
    draw: (c) => {
      disc(c, 0.62, 0, 0.3, '#231a1c');
      disc(c, 0, 0, 0.72, '#231a1c', 0.64);
      disc(c, -0.04, 0, 0.66, '#e2382c', 0.58);
      line(c, [[-0.68, 0], [0.6, 0]], 0.09, '#231a1c');
      for (const [x, y] of [[-0.3, -0.3], [0.2, -0.28], [-0.3, 0.3], [0.2, 0.28]] as const) disc(c, x, y, 0.13, '#231a1c');
    },
  },
  pollen: {
    r: [4, 7],
    draw: (c, _, p) => {
      for (const [x, y, k] of [[-0.42, 0.45, 0.38], [0.4, 0.42, 0.42], [0, 0.05, 0.46]] as const) {
        const col = k > 0.4 ? p.bloom[1]! : p.bloom[2]!;
        for (let i = 0; i < 9; i++) disc(c, x + Math.cos((i / 9) * TAU) * k * 0.82, y + Math.sin((i / 9) * TAU) * k * 0.82, k * 0.3, shade(col, -0.2));
        disc(c, x, y, k * 0.86, col);
        disc(c, x - k * 0.28, y - k * 0.3, k * 0.36, shade(col, 0.45));
      }
    },
  },
  drip: {
    r: [8, 15], flat: true,
    draw: (c, rnd, p) => {
      const blobs = Array.from({ length: 5 }, (_, i) => [(rnd() - 0.5) * 1.1, (rnd() - 0.5) * 0.9, i ? 0.16 + rnd() * 0.2 : 0.46] as const);
      for (const [grow, fill] of [[0.07, alpha(p.deep, 0.75)], [0, p.water]] as const) for (const [x, y, k] of blobs) disc(c, x, y, k + grow, fill, (k + grow) * 0.86);
      const [x, y, k] = blobs[0]!;
      disc(c, x - k * 0.3, y - k * 0.3, k * 0.34, '#ffe9a0', k * 0.18, -0.5);
    },
  },
  crumbs: {
    r: [10, 14], flat: true,
    draw: (c, rnd, p) => {
      const col = p.leaf[0]!;
      hexagon(c, 0, 0, 0.72, 0.8);
      c.fillStyle = alpha(p.deep, 0.7);
      c.fill();
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + rnd() * 0.5;
        const [x, y, k] = [Math.cos(a) * 0.68, Math.sin(a) * 0.72, 0.1 + rnd() * 0.14];
        poly(c, [[x - k, y + k * 0.4], [x - k * 0.2, y - k], [x + k, y - k * 0.2], [x + k * 0.5, y + k]]);
        c.fillStyle = shade(col, -0.25 + rnd() * 0.5);
        c.fill();
      }
    },
  },
  berry: {
    r: [5, 7],
    draw: (c, rnd, p) => {
      crown(c, rnd, '#3f6a4c', 0.35, 0.8, 0.5, [p.bloom[0]!]);
      disc(c, -0.1, 0, 0.5, '#f4f9fc', 0.2);
    },
  },
  bush: { r: [9, 13], draw: (c, rnd, p) => crown(c, rnd, p.cover, 0.2, 0.9, 0.75, rnd() < 0.6 ? p.bloom : undefined) },
  mushroom: {
    r: [4, 6.5],
    draw: (c, rnd, p) => {
      const col = pick(rnd, p.bloom);
      for (const [x, y, k] of [[-0.35, 0.3, 0.55], [0.3, 0, 0.8]] as const) {
        poly(c, [[x - 0.12 * k, y], [x + 0.12 * k, y], [x + 0.17 * k, 0.85], [x - 0.17 * k, 0.85]]);
        c.fillStyle = '#eadcc4';
        c.fill();
        c.beginPath();
        c.ellipse(x, y, 0.62 * k, 0.6 * k, 0, Math.PI, TAU);
        c.quadraticCurveTo(x, y + 0.26 * k, x - 0.62 * k, y);
        c.fillStyle = shade(col, -0.15);
        c.fill();
        disc(c, x - 0.2 * k, y - 0.28 * k, 0.12 * k, '#fff4e0');
        disc(c, x + 0.2 * k, y - 0.18 * k, 0.08 * k, '#fff4e0');
      }
    },
  },
  fallen: {
    r: [8, 13], flat: true,
    draw: (c, rnd, p) => {
      for (let i = 0; i < 9; i++) {
        const a = rnd() * TAU;
        const d = Math.sqrt(rnd()) * 0.8;
        const col = shade(pick(rnd, p.bloom), -0.3 + rnd() * 0.25);
        disc(c, Math.cos(a) * d, Math.sin(a) * d, 0.16, col, 0.09, rnd() * TAU);
      }
    },
  },
  reed: {
    r: [7, 10],
    draw: (c, rnd, p) => {
      blades(c, rnd, 5, shade(p.cover, -0.1), 1.35, 0.35);
      for (const x of [-0.25, 0.05, 0.32]) {
        const top = -0.75 + rnd() * 0.4;
        line(c, [[x * 0.6, 0.85], [x * 1.3, top]], 0.05, shade(p.cover, 0.2));
        disc(c, x * 1.25, top + 0.14, 0.075, '#6a4326', 0.2);
      }
    },
  },
  cactlet: {
    r: [5, 8],
    draw: (c, rnd, p) => {
      disc(c, 0, 0.35, 0.6, '#3f6a42', 0.55);
      disc(c, -0.12, 0.25, 0.42, '#5f9455', 0.42);
      for (let i = -2; i <= 2; i++) curve(c, i * 0.2, -0.15, i * 0.34, 0.35, i * 0.2, 0.85, 0.04, '#33573a');
      if (rnd() < 0.6) for (let i = 0; i < 5; i++) disc(c, Math.cos((i / 5) * TAU) * 0.14, -0.2 + Math.sin((i / 5) * TAU) * 0.1, 0.13, p.bloom[0]!);
    },
  },
  pebble: {
    r: [2, 4.5],
    draw: (c, rnd, p) => {
      const col = shade(p.pebble, -0.25 + rnd() * 0.25);
      stone(c, lump(rnd, 0.85, 0.25, 7), col, [-0.15, 0.05]);
    },
  },
  crack: {
    r: [11, 18], flat: true,
    draw: (c, rnd, p) => {
      const col = alpha(shade(p.low, -0.62), 0.6);
      for (let k = 0; k < 2; k++) {
        const pts: [number, number][] = [[-0.9 + k * 0.6, (rnd() - 0.5) * 0.5]];
        for (let i = 1; i < 6; i++) pts.push([-0.9 + k * 0.6 + i * 0.3, pts[i - 1]![1] + (rnd() - 0.5) * 0.55]);
        line(c, pts.map(([x, y]) => [x, y + 0.05] as const), 0.05, alpha(shade(p.high, 0.3), 0.3));
        line(c, pts, 0.055, col);
      }
    },
  },
  ember: {
    r: [9, 15], flat: true,
    draw: (c, rnd) => {
      const pts: [number, number][] = [[-0.85, 0]];
      for (let i = 1; i < 6; i++) pts.push([-0.85 + i * 0.34, (rnd() - 0.5) * 0.7]);
      line(c, pts, 0.32, 'rgba(255,90,20,0.16)');
      line(c, pts, 0.13, 'rgba(20,8,5,0.85)');
      line(c, pts, 0.065, '#ff8a2e');
      line(c, pts.slice(1, 4), 0.03, '#ffe08a');
    },
  },
  ripple: {
    r: [14, 22], flat: true,
    draw: (c, _, p) => {
      for (let i = -2; i <= 2; i++) {
        curve(c, -0.8, i * 0.24, 0, i * 0.24 - 0.22, 0.8, i * 0.24 + 0.05, 0.06, alpha(shade(p.low, -0.25), 0.28));
        curve(c, -0.8, i * 0.24 + 0.07, 0, i * 0.24 - 0.15, 0.8, i * 0.24 + 0.12, 0.05, alpha(shade(p.high, 0.35), 0.4));
      }
    },
  },
  hex: {
    r: [16, 22], flat: true,
    draw: (c, rnd, p) => {
      for (const [x, y] of [[0, 0], [0.75, 0.43], [-0.75, 0.43], [0, -0.86], [0, 0.86]] as const) {
        if (rnd() < 0.2) continue;
        const pts = Array.from({ length: 7 }, (_, i) => [x * 0.62 + Math.cos((i / 6) * TAU) * 0.29, y * 0.62 + Math.sin((i / 6) * TAU) * 0.29] as const);
        line(c, pts.map(([a, b]) => [a + 0.02, b + 0.03] as const), 0.05, alpha(shade(p.low, -0.4), 0.35));
        line(c, pts, 0.05, 'rgba(255,255,255,0.8)');
      }
    },
  },
  drift: {
    r: [13, 22], flat: false,
    draw: (c, rnd, p) => {
      for (const [y, w, h] of [[0.3, 0.95, 0.24], [0.02, 0.62, 0.17]] as const) {
        const x = (rnd() - 0.5) * 0.3;
        disc(c, x + 0.04, y + h * 0.55, w * 0.95, alpha(shade(p.low, -0.05), 0.3), h * 0.55);
        disc(c, x, y, w, shade(p.cover, -0.06), h);
        disc(c, x - 0.06, y - h * 0.22, w * 0.86, '#ffffff', h * 0.6);
      }
    },
  },
  shardlet: {
    r: [5, 9],
    draw: (c, rnd, p) => {
      const col = p.bloom[0]!;
      for (const [x, h, w] of [[-0.42, 0.7, 0.2], [0.4, 0.9, 0.2], [0, 1.5, 0.27]] as const) {
        const top = 0.85 - h * (0.8 + rnd() * 0.3);
        poly(c, [[x - w, 0.85], [x - w * 0.9, top + 0.35], [x, top], [x + w, top + 0.45], [x + w * 0.9, 0.85]]);
        c.fillStyle = shade(col, -0.2);
        c.fill();
        poly(c, [[x - w, 0.85], [x - w * 0.9, top + 0.35], [x, top], [x + w * 0.1, 0.85]]);
        c.fillStyle = shade(col, 0.5);
        c.fill();
      }
    },
  },
  bone: {
    r: [6, 10], flat: true,
    draw: (c, rnd) => {
      const b = (col: string, g: number) => {
        line(c, [[-0.55, 0], [0.55, 0]], 0.2 + g, col);
        for (const [x, y] of [[-0.62, -0.13], [-0.62, 0.13], [0.62, -0.13], [0.62, 0.13]] as const) disc(c, x, y, 0.15 + g / 2, col);
      };
      c.rotate(rnd() * 0.4);
      b('rgba(60,40,30,0.6)', 0.12);
      b('#e6dac0', 0);
    },
  },
  twig: {
    r: [7, 11], flat: true,
    draw: (c, _, p) => {
      const col = shade(p.liquid === 'lava' ? '#2a2220' : '#6b4a2c', 0);
      line(c, [[-0.85, 0.12], [0.8, -0.08]], 0.17, 'rgba(0,0,0,0.25)');
      line(c, [[-0.85, 0.05], [0.8, -0.15]], 0.13, col);
      line(c, [[-0.1, -0.04], [0.3, -0.5]], 0.09, col);
      line(c, [[-0.8, 0.02], [0.7, -0.17]], 0.04, shade(col, 0.35));
    },
  },
  shell: {
    r: [3.5, 5.5], flat: true,
    draw: (c, rnd, p) => {
      const col = pick(rnd, p.bloom);
      if (rnd() < 0.35) {
        const pts = Array.from({ length: 10 }, (_, i) => [Math.cos((i / 10) * TAU) * (i % 2 ? 0.38 : 0.95), Math.sin((i / 10) * TAU) * (i % 2 ? 0.38 : 0.95)] as const);
        poly(c, pts);
        c.fillStyle = shade(col, -0.2);
        c.fill();
        for (let i = 0; i < 10; i += 2) disc(c, pts[i]![0] * 0.5, pts[i]![1] * 0.5, 0.1, shade(col, 0.4));
        return;
      }
      c.beginPath();
      c.moveTo(0, 0.8);
      c.bezierCurveTo(-1.2, 0.2, -0.7, -0.85, 0, -0.8);
      c.bezierCurveTo(0.7, -0.85, 1.2, 0.2, 0, 0.8);
      c.fillStyle = shade(col, 0.35);
      c.fill();
      for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) line(c, [[0, 0.75], [x, -0.62 + Math.abs(x) * 0.4]], 0.07, shade(col, -0.1));
    },
  },
  driftwood: {
    r: [13, 19],
    draw: (c, _, p) => {
      const col = shade(p.pebble, -0.35);
      line(c, [[-0.85, 0.5], [-0.2, 0.3], [0.85, 0.42]], 0.28, shade(col, -0.4));
      line(c, [[-0.85, 0.44], [-0.2, 0.24], [0.85, 0.36]], 0.2, col);
      line(c, [[-0.1, 0.25], [0.12, -0.25]], 0.13, col);
      line(c, [[-0.8, 0.39], [-0.2, 0.19], [0.75, 0.3]], 0.05, shade(col, 0.4));
    },
  },
  lily: {
    r: [6, 10], flat: true,
    draw: (c, rnd, p) => {
      for (const [x, y, r] of [[-0.2, 0.1, 0.62], [0.55, -0.4, 0.34]] as const) {
        const a = rnd() * TAU;
        c.beginPath();
        c.moveTo(x + 0.05, y + 0.06);
        c.arc(x + 0.05, y + 0.06, r, a, a + TAU - 0.5);
        c.fillStyle = 'rgba(0,20,20,0.35)';
        c.fill();
        c.beginPath();
        c.moveTo(x, y);
        c.arc(x, y, r, a, a + TAU - 0.5);
        c.fillStyle = shade(p.cover, 0.1);
        c.fill();
        c.beginPath();
        c.arc(x, y, r * 0.72, a, a + TAU - 0.5);
        c.lineWidth = 0.05;
        c.strokeStyle = shade(p.cover, 0.35);
        c.stroke();
      }
      if (rnd() < 0.55) {
        for (let i = 0; i < 7; i++) disc(c, -0.25 + Math.cos((i / 7) * TAU) * 0.18, 0.05 + Math.sin((i / 7) * TAU) * 0.15, 0.16, i % 2 ? '#ffe3ee' : '#ffc0d8', 0.09, (i / 7) * TAU);
        disc(c, -0.25, 0.05, 0.1, '#ffd84a');
      }
    },
  },
  floe: {
    r: [11, 21], flat: true,
    draw: (c, rnd) => {
      const pts = Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * TAU + rnd() * 0.5;
        const k = 0.62 + rnd() * 0.3;
        return [Math.cos(a) * k, Math.sin(a) * k] as [number, number];
      });
      poly(c, pts.map(([x, y]) => [x + 0.03, y + 0.1] as const));
      c.fillStyle = '#6fa6c6';
      c.fill();
      poly(c, pts);
      c.fillStyle = '#eef7fc';
      c.fill();
      poly(c, pts.map(([x, y]) => [x * 0.72 - 0.05, y * 0.72 - 0.06] as const));
      c.fillStyle = '#ffffff';
      c.fill();
      line(c, [pts[1]!, [0.05, 0.05], pts[4]!], 0.03, 'rgba(120,170,200,0.6)');
    },
  },
  slab: {
    r: [9, 17], flat: true,
    draw: (c, rnd) => {
      const pts = lump(rnd, 0.85, -0.4, 8).map(([x, y]) => [x, y - 0.25] as const);
      radial(c, [[0, 'rgba(255,210,90,0.8)'], [1, 'rgba(255,120,30,0)']]);
      poly(c, pts);
      c.fillStyle = '#2a1512';
      c.fill();
      poly(c, pts.map(([x, y]) => [x * 0.75 - 0.04, y * 0.72 - 0.06] as const));
      c.fillStyle = '#43241c';
      c.fill();
    },
  },
  reef: {
    r: [12, 20], flat: true,
    draw: (c, rnd, p) => {
      c.globalAlpha = 0.55;
      for (let i = 0; i < 9; i++) {
        const a = rnd() * TAU;
        const d = Math.sqrt(rnd()) * 0.7;
        const col = pick(rnd, ['#0d5a7a', '#146a80', p.bloom[0]!, p.bloom[1]!]);
        disc(c, Math.cos(a) * d, Math.sin(a) * d, 0.12 + rnd() * 0.14, col);
      }
    },
  },
} satisfies Record<string, PropArt>;

const TALL = {
  sunflower: {
    r: [15, 21],
    draw: (c, rnd, p) => {
      const lean = (rnd() - 0.5) * 0.3;
      const stem = shade(p.leaf[0]!, -0.1);
      curve(c, 0, 0.88, -lean, 0.3, lean, -0.35, 0.1, stem);
      for (const [s, y] of [[-1, 0.42], [1, 0.2]] as const) {
        disc(c, s * 0.3, y, 0.28, shade(stem, -0.15), 0.12, s * -0.5);
        disc(c, s * 0.28, y - 0.03, 0.2, shade(stem, 0.25), 0.05, s * -0.5);
      }
      for (const [n, r, col] of [[13, 0.4, '#e8980f'], [13, 0.33, '#ffc928']] as const) for (let i = 0; i < n; i++) {
        const a = ((i + (r < 0.4 ? 0.5 : 0)) / n) * TAU;
        disc(c, lean + Math.cos(a) * r, -0.42 + Math.sin(a) * r, 0.17, col, 0.085, a);
      }
      disc(c, lean, -0.42, 0.27, '#5b3216');
      disc(c, lean - 0.04, -0.46, 0.18, '#7d4a22');
      for (let i = 0; i < 8; i++) disc(c, lean + Math.cos(i * 2.4) * 0.05 * Math.sqrt(i + 1), -0.44 + Math.sin(i * 2.4) * 0.05 * Math.sqrt(i + 1), 0.022, '#e8b45a');
    },
  },
  tulips: {
    r: [12, 17],
    draw: (c, rnd, p) => {
      for (const [x, top] of [[-0.5, 0.02], [0.48, -0.1], [0, -0.38]] as const) {
        curve(c, x * 0.35, 0.88, x * 0.6, 0.5, x, top, 0.075, shade(p.leaf[0]!, -0.05));
        curve(c, x * 0.35, 0.88, x * 0.4 + 0.22, 0.5, x * 0.8 + 0.3, 0.3, 0.11, shade(p.leaf[0]!, 0.18));
        const col = pick(rnd, p.bloom.slice(1));
        for (const [s, tone] of [[1, -0.2], [-1, 0.08]] as const) {
          c.beginPath();
          c.moveTo(x, top + 0.16);
          c.bezierCurveTo(x + s * 0.32, top + 0.12, x + s * 0.26, top - 0.2, x + s * 0.2, top - 0.36);
          c.quadraticCurveTo(x + s * 0.06, top - 0.2, x, top + 0.16);
          c.fillStyle = shade(col, tone);
          c.fill();
        }
        c.beginPath();
        c.moveTo(x, top + 0.17);
        c.bezierCurveTo(x - 0.24, top, x - 0.1, top - 0.26, x, top - 0.4);
        c.bezierCurveTo(x + 0.1, top - 0.26, x + 0.24, top, x, top + 0.17);
        c.fillStyle = shade(col, 0.28);
        c.fill();
      }
    },
  },
  flowerpot: {
    r: [12, 16],
    draw: (c, rnd, p) => {
      const clay = '#c8673a';
      crown(c, rnd, p.leaf[0]!, -0.3, 0.62, 0.62, [pick(rnd, p.bloom), pick(rnd, p.bloom)]);
      poly(c, [[-0.46, 0.12], [0.46, 0.12], [0.32, 0.88], [-0.32, 0.88]]);
      c.fillStyle = shade(clay, -0.12);
      c.fill();
      poly(c, [[0.14, 0.12], [0.46, 0.12], [0.32, 0.88], [0.1, 0.88]]);
      c.fillStyle = shade(clay, -0.36);
      c.fill();
      c.fillStyle = clay;
      c.beginPath();
      c.roundRect(-0.56, -0.02, 1.12, 0.22, 0.06);
      c.fill();
      line(c, [[-0.46, 0.05], [0.3, 0.05]], 0.05, shade(clay, 0.35));
    },
  },
  gnome: {
    r: [12, 15],
    draw: (c) => {
      for (const s of [-1, 1]) disc(c, s * 0.2, 0.8, 0.2, '#4a2f20', 0.1);
      c.beginPath();
      c.moveTo(-0.26, 0.05);
      c.bezierCurveTo(-0.62, 0.45, -0.5, 0.78, 0, 0.78);
      c.bezierCurveTo(0.5, 0.78, 0.62, 0.45, 0.26, 0.05);
      c.fillStyle = '#3f78c8';
      c.fill();
      line(c, [[-0.46, 0.58], [0.46, 0.58]], 0.1, '#3a2a22');
      disc(c, 0, 0.58, 0.08, '#ffd23f');
      disc(c, 0, 0.02, 0.3, '#f2bd96', 0.24);
      c.beginPath();
      c.moveTo(-0.32, 0.02);
      c.quadraticCurveTo(-0.26, 0.42, 0, 0.56);
      c.quadraticCurveTo(0.26, 0.42, 0.32, 0.02);
      c.quadraticCurveTo(0, 0.2, -0.32, 0.02);
      c.fillStyle = '#f7f4ec';
      c.fill();
      disc(c, 0, 0.06, 0.09, '#e59a72');
      c.beginPath();
      c.moveTo(-0.4, -0.06);
      c.quadraticCurveTo(-0.16, -0.5, 0.1, -0.95);
      c.quadraticCurveTo(0.22, -0.45, 0.4, -0.06);
      c.quadraticCurveTo(0, 0.06, -0.4, -0.06);
      c.fillStyle = '#e0403a';
      c.fill();
      curve(c, -0.22, -0.16, -0.06, -0.45, 0.06, -0.72, 0.07, '#ff8a7a');
    },
  },
  combs: {
    r: [19, 27],
    draw: (c, rnd, p) => {
      for (const [x, foot, h] of [[0.06, 0.5, 1.05], [-0.42, 0.68, 0.6], [0.44, 0.72, 0.42]] as const) {
        const top = foot - h * (0.85 + rnd() * 0.25);
        for (const [s, tone] of [[-1, -0.2], [1, -0.46]] as const) {
          poly(c, [[x + s * 0.36, top + 0.1], [x, top + 0.22], [x, foot + 0.2], [x + s * 0.36, foot + 0.08]]);
          c.fillStyle = shade(p.water, tone);
          c.fill();
        }
        hexagon(c, x, top, 0.36, 0.22);
        c.fillStyle = shade(p.leaf[0]!, 0.35);
        c.fill();
        hexagon(c, x, top + 0.01, 0.25, 0.15);
        c.fillStyle = p.water;
        c.fill();
        disc(c, x - 0.07, top - 0.03, 0.07, '#ffe9a0', 0.03);
        curve(c, x - 0.2, top + 0.13, x - 0.2, top + 0.2, x - 0.2, top + 0.3 + rnd() * 0.12, 0.09, p.water);
      }
    },
  },
  queencell: {
    r: [17, 23],
    draw: (c, _, p) => {
      const col = shade(p.water, -0.1);
      c.beginPath();
      c.moveTo(-0.5, 0.84);
      c.bezierCurveTo(-0.72, 0.1, -0.44, -0.85, 0, -0.9);
      c.bezierCurveTo(0.44, -0.85, 0.72, 0.1, 0.5, 0.84);
      c.quadraticCurveTo(0, 1, -0.5, 0.84);
      c.fillStyle = shade(col, -0.3);
      c.fill();
      c.save();
      c.clip();
      disc(c, -0.16, 0, 0.5, col, 1);
      for (let row = 0; row < 7; row++) for (let i = -2; i <= 2; i++) {
        const x = (i + (row % 2 ? 0.5 : 0)) * 0.27;
        disc(c, x, -0.66 + row * 0.24, 0.1, shade(col, -0.42), 0.085);
        disc(c, x - 0.02, -0.68 + row * 0.24, 0.05, shade(col, x < 0 ? 0.3 : 0), 0.03);
      }
      c.restore();
      disc(c, -0.24, -0.5, 0.09, shade(col, 0.6), 0.16, 0.4);
    },
  },
  boulder: {
    r: [11, 17],
    draw: (c, rnd, p) => {
      stone(c, lump(rnd, 0.92, 1, 10), p.rock, [-0.2 + rnd() * 0.25, -0.12]);
      if (p.covered > 0.5) {
        c.globalAlpha = 0.9;
        disc(c, -0.12, -0.42, 0.42, p.cover, 0.16, -0.15);
      }
    },
  },
  spire: {
    r: [12, 19],
    draw: (c, rnd, p) => {
      const col = p.bloom[0]!;
      for (const [x, h, w] of [[-0.55, 0.9, 0.24], [0.55, 1.1, 0.24], [0.02, 1.8, 0.33]] as const) {
        const top = 0.85 - h * (0.85 + rnd() * 0.15);
        const lean = x * 0.35;
        poly(c, [[x - w, 0.85], [x - w + lean, top + 0.45], [x + lean, top], [x + w + lean, top + 0.6], [x + w, 0.85]]);
        c.fillStyle = shade(col, -0.35);
        c.fill();
        poly(c, [[x - w, 0.85], [x - w + lean, top + 0.45], [x + lean, top], [x + w * 0.1 + lean * 0.7, 0.85]]);
        c.fillStyle = shade(col, 0.45);
        c.fill();
        line(c, [[x - w * 0.55 + lean, top + 0.5], [x - w * 0.5, 0.6]], 0.05, 'rgba(255,255,255,0.8)');
      }
    },
  },
  deadtree: {
    r: [15, 22],
    draw: (c, rnd, p) => {
      const col = shade(p.liquid === 'lava' ? '#2c2321' : '#5c4636', 0);
      poly(c, [[-0.26, 0.9], [-0.1, 0.4], [0.1, 0.4], [0.3, 0.9]]);
      c.fillStyle = shade(col, -0.2);
      c.fill();
      branch(c, rnd, 0, 0.55, -Math.PI / 2 + (rnd() - 0.5) * 0.3, 0.5, 0.17, col);
    },
  },
  stump: {
    r: [9, 13],
    draw: (c, rnd, p) => {
      const col = '#6d4a2e';
      poly(c, [[-0.62, 0], [0.62, 0], [0.74, 0.8], [0.3, 0.68], [0, 0.88], [-0.36, 0.7], [-0.78, 0.8]]);
      c.fillStyle = shade(col, -0.25);
      c.fill();
      poly(c, [[-0.62, 0], [-0.15, 0], [-0.2, 0.75], [-0.36, 0.7], [-0.78, 0.8]]);
      c.fillStyle = shade(col, 0.08);
      c.fill();
      disc(c, 0, 0, 0.63, '#c79a62', 0.32);
      for (const r of [0.44, 0.26]) {
        c.beginPath();
        c.ellipse(0.02, 0, r, r * 0.5, 0, 0, TAU);
        c.lineWidth = 0.05;
        c.strokeStyle = '#8f6838';
        c.stroke();
      }
      if (rnd() < 0.7) disc(c, -0.45, 0.42, 0.24, p.cover, 0.14, 0.5);
    },
  },
  cactus: {
    r: [12, 17],
    draw: (c, rnd, p) => {
      const arm = (pts: readonly (readonly [number, number])[], w: number) => {
        line(c, pts, w + 0.07, '#28492f');
        line(c, pts, w, '#4b7f4a');
        line(c, pts.map(([x, y]) => [x - w * 0.24, y] as const), w * 0.24, '#7db069');
      };
      const flip = rnd() < 0.5 ? 1 : -1;
      arm([[0.1 * flip, 0.3], [0.55 * flip, 0.25], [0.57 * flip, -0.3]], 0.22);
      arm([[-0.1 * flip, 0.5], [-0.5 * flip, 0.42], [-0.52 * flip, 0]], 0.2);
      arm([[0, 0.85], [0, -0.65]], 0.34);
      for (let i = 0; i < 4; i++) disc(c, Math.cos((i / 4) * TAU) * 0.09, -0.86 + Math.sin((i / 4) * TAU) * 0.06, 0.1, p.bloom[0]!);
    },
  },
  palm: {
    r: [20, 27],
    draw: (c, rnd, p) => {
      const lean = (rnd() - 0.5) * 0.5;
      curve(c, 0, 0.88, lean * 0.2, 0.2, lean, -0.3, 0.16, '#6d4e30');
      curve(c, -0.03, 0.88, lean * 0.2 - 0.03, 0.2, lean - 0.03, -0.3, 0.07, '#a98254');
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + rnd() * 0.3;
        const ex = lean + Math.cos(a) * 0.82;
        const ey = -0.22 + Math.sin(a) * 0.42 + 0.12;
        const col = shade(p.cover, Math.sin(a) < 0 ? -0.3 : 0.05);
        c.beginPath();
        c.moveTo(lean, -0.32);
        c.quadraticCurveTo(lean + Math.cos(a) * 0.45, -0.75 + Math.sin(a) * 0.15, ex, ey);
        c.quadraticCurveTo(lean + Math.cos(a) * 0.4, -0.45 + Math.sin(a) * 0.3, lean, -0.32);
        c.fillStyle = col;
        c.fill();
        curve(c, lean, -0.32, lean + Math.cos(a) * 0.45, -0.68 + Math.sin(a) * 0.15, ex, ey, 0.03, shade(col, 0.35));
      }
      for (const x of [-0.08, 0.07]) disc(c, lean + x, -0.27, 0.08, '#5f3d22');
    },
  },
  ribs: {
    r: [16, 24],
    draw: (c) => {
      line(c, [[-0.9, 0.62], [0.9, 0.5]], 0.13, '#8d7c62');
      for (let i = 0; i < 5; i++) {
        const x = -0.66 + i * 0.33;
        const h = 0.75 + Math.sin((i / 4) * Math.PI) * 0.45;
        curve(c, x, 0.6, x - 0.24, 0.6 - h, x + 0.28, 0.5 - h * 0.92, 0.12, '#9b8a6e');
        curve(c, x, 0.58, x - 0.26, 0.6 - h, x + 0.26, 0.49 - h * 0.92, 0.075, '#efe4ca');
      }
      line(c, [[-0.9, 0.58], [0.9, 0.46]], 0.07, '#e9dcc0');
    },
  },
  mound: {
    r: [11, 16],
    draw: (c, rnd, p) => {
      const col = shade(p.tintB, 0.08);
      for (const [x, h, w] of [[-0.42, 0.95, 0.34], [0.42, 1.15, 0.32], [0, 1.7, 0.4]] as const) {
        const top = 0.85 - h * (0.9 + rnd() * 0.1);
        poly(c, [[x - w, 0.85], [x - w * 0.7, top + 0.5], [x - w * 0.2, top], [x + w * 0.25, top + 0.1], [x + w * 0.75, top + 0.6], [x + w, 0.85]]);
        c.fillStyle = shade(col, -0.3);
        c.fill();
        poly(c, [[x - w, 0.85], [x - w * 0.7, top + 0.5], [x - w * 0.2, top], [x, top + 0.4], [x - w * 0.1, 0.85]]);
        c.fillStyle = shade(col, 0.18);
        c.fill();
      }
      for (const [x, y] of [[0.02, 0.1], [-0.4, 0.45], [0.42, 0.3]] as const) disc(c, x, y, 0.07, 'rgba(20,10,5,0.75)');
    },
  },
  vent: {
    r: [13, 18],
    draw: (c, rnd, p) => {
      radial(c, [[0, 'rgba(255,120,40,0.55)'], [1, 'rgba(255,80,20,0)']], 0, -0.25, 0.75);
      stone(c, [[-0.95, 0.75], [-0.35, -0.35], [0.35, -0.4], [0.95, 0.7], [0.3, 0.9], [-0.4, 0.92]], p.rock, [-0.1, 0.3]);
      disc(c, 0, -0.35, 0.36, '#1a0a07', 0.16);
      disc(c, 0, -0.33, 0.27, '#ff7a24', 0.1);
      disc(c, 0, -0.32, 0.14, '#ffe08a', 0.05);
      line(c, [[0.1, -0.25], [0.2 + rnd() * 0.1, 0.15], [0.12, 0.55]], 0.08, '#ff7a24');
    },
  },
  pillar: {
    r: [12, 17],
    draw: (c, rnd, p) => {
      const col = shade(p.pebble, -0.12);
      const h = 0.7 + rnd() * 0.75;
      poly(c, [[-0.6, 0.65], [0.6, 0.65], [0.66, 0.9], [-0.66, 0.9]]);
      c.fillStyle = shade(col, -0.35);
      c.fill();
      poly(c, [[-0.42, 0.68], [-0.42, 0.68 - h], [-0.1, 0.55 - h], [0.14, 0.72 - h], [0.42, 0.62 - h], [0.42, 0.68]]);
      c.fillStyle = col;
      c.fill();
      poly(c, [[0.1, 0.68], [0.14, 0.72 - h], [0.42, 0.62 - h], [0.42, 0.68]]);
      c.fillStyle = shade(col, -0.35);
      c.fill();
      for (const x of [-0.27, -0.09]) line(c, [[x, 0.64], [x, 0.76 - h]], 0.05, shade(col, -0.22));
      for (const [x, y] of [[-0.42, 0.55], [-0.36, 0.2], [0.3, 0.6]] as const) disc(c, x, y, 0.2, p.cover, 0.13);
    },
  },
  menhir: {
    r: [12, 18],
    draw: (c, rnd, p) => {
      const l = (rnd() - 0.5) * 0.2;
      stone(c, [[-0.5, 0.88], [-0.55 + l, -0.2], [-0.25 + l, -0.9], [0.2 + l, -0.82], [0.48 + l, -0.25], [0.5, 0.88]], shade(p.rock, 0.1), [0.12 + l, -0.05]);
      const rune = '#9fe8d8';
      line(c, [[l - 0.12, -0.45], [l - 0.12, 0.1]], 0.07, rune);
      line(c, [[l - 0.12, -0.3], [l + 0.14, -0.45]], 0.07, rune);
      line(c, [[l - 0.12, -0.1], [l + 0.14, 0.05]], 0.07, rune);
      disc(c, -0.3, 0.75, 0.32, p.cover, 0.14);
    },
  },
  totem: {
    r: [11, 15],
    draw: (c, rnd, p) => {
      const col = '#7a4a2c';
      const [a, b] = rnd() < 0.5 ? [p.bloom[0]!, p.bloom[1]!] : [p.bloom[1]!, p.bloom[0]!];
      poly(c, [[-0.3, 0.88], [-0.34, -0.8], [0.34, -0.8], [0.3, 0.88]]);
      c.fillStyle = col;
      c.fill();
      poly(c, [[0.08, 0.88], [0.1, -0.8], [0.34, -0.8], [0.3, 0.88]]);
      c.fillStyle = shade(col, -0.3);
      c.fill();
      poly(c, [[-0.34, -0.5], [-0.95, -0.78], [-0.72, -0.28], [-0.33, -0.2]]);
      c.fillStyle = a;
      c.fill();
      poly(c, [[0.34, -0.5], [0.95, -0.78], [0.72, -0.28], [0.33, -0.2]]);
      c.fillStyle = shade(a, -0.25);
      c.fill();
      for (const y of [-0.45, 0.3]) {
        for (const x of [-0.14, 0.14]) {
          disc(c, x, y, 0.1, '#f6ead0');
          disc(c, x, y + 0.02, 0.045, '#20130c');
        }
        line(c, [[-0.18, y + 0.24], [0.18, y + 0.24]], 0.09, b);
      }
    },
  },
  gravestone: {
    r: [8, 12],
    draw: (c, rnd, p) => {
      c.rotate((rnd() - 0.5) * 0.34);
      const col = shade(p.rock, 0.18);
      const slab = (dx: number, fill: string) => {
        c.beginPath();
        c.moveTo(-0.5 + dx, 0.85);
        c.lineTo(-0.5 + dx, -0.25);
        c.arc(dx, -0.25, 0.5, Math.PI, TAU);
        c.lineTo(0.5 + dx, 0.85);
        c.fillStyle = fill;
        c.fill();
      };
      slab(0.16, shade(col, -0.5));
      slab(0, col);
      line(c, [[-0.38, 0.6], [-0.38, -0.25]], 0.06, shade(col, 0.35));
      if (rnd() < 0.5) {
        line(c, [[0, -0.4], [0, 0.2]], 0.1, shade(col, -0.35));
        line(c, [[-0.2, -0.2], [0.2, -0.2]], 0.1, shade(col, -0.35));
      } else for (const y of [-0.25, 0, 0.25]) line(c, [[-0.24, y], [0.26, y]], 0.07, shade(col, -0.35));
      disc(c, 0.3, 0.8, 0.34, p.cover, 0.16);
    },
  },
} satisfies Record<string, PropArt>;

export type Prop = keyof typeof SMALL | keyof typeof TALL;
export type Growth = Partial<Record<keyof typeof SMALL, number>>;
const PROPS: Record<Prop, PropArt> = { ...SMALL, ...TALL };

const VARIANTS = 5;
/** Paint one prop with its foot at (x, y). */
export function plant(c: Ctx, prop: Prop, x: number, y: number, rnd: Rnd, tileset: Tileset, pal: Palette): void {
  const art = PROPS[prop];
  const v = Math.floor(rnd() * VARIANTS);
  const r = art.r[0] + (art.r[1] - art.r[0]) * rnd();
  const img = stamp(`${prop}-${tileset}-${v}`, (k) => art.draw(k, mulberry(v * 7919 + prop.length * 131), pal), Math.min(128, Math.round(art.r[1] * 5)));
  c.save();
  c.translate(x, y);
  if (art.flat) {
    c.rotate(rnd() * TAU);
    c.drawImage(img, -r, -r, r * 2, r * 2);
  } else {
    disc(c, r * 0.32, r * 0.1, r * 0.95, 'rgba(8,8,14,0.24)', r * 0.34);
    if (rnd() < 0.5) c.scale(-1, 1);
    c.drawImage(img, -r, -r * 1.85, r * 2, r * 2);
  }
  c.restore();
}

/** What grows on one tile: each kind on its own chance, so weights add up to a density. */
export function sow(c: Ctx, growth: Growth, x: number, y: number, size: number, rnd: Rnd, tileset: Tileset, pal: Palette, fits: (x: number, y: number) => boolean): void {
  for (const prop in growth) {
    let n = growth[prop as keyof Growth]!;
    for (; n > 0; n--) {
      if (rnd() > n) continue;
      const px = x + rnd() * size;
      const py = y + rnd() * size;
      if (fits(px, py)) plant(c, prop as Prop, px, py, rnd, tileset, pal);
    }
  }
}
