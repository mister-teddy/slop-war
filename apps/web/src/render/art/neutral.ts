import type { ArtDef } from './index.ts';
import { circle, ellipse, glow, poly, rnd, type Ctx } from './kit.ts';

function crystal(ctx: Ctx, x: number, y: number, h: number, w: number, lean: number): void {
  // a hexagonal prism seen from above-ish: bright face + dark face
  const tx = x + lean;
  const ty = y - h;
  poly(ctx, [x - w, y, x - w * 0.6, y - h * 0.8, tx, ty, x + w * 0.1, y - h * 0.2], '#bff3ff', '#1b5f86', 0.7);
  poly(ctx, [x + w * 0.1, y - h * 0.2, tx, ty, x + w * 0.6, y - h * 0.75, x + w, y], '#3aa6dd', '#1b5f86', 0.7);
  poly(ctx, [x - w, y, x + w * 0.1, y - h * 0.2, x + w, y, x, y + w * 0.4], '#1d78b3', '#123e5a', 0.7);
}

export const NEUTRAL_ART: Record<string, ArtDef> = {
  mineral: {
    pad: 8,
    frames: 3,
    draw(ctx, _c, f) {
      ellipse(ctx, 2, 8, 32, 9, 0, 'rgba(0,0,0,0.35)');
      const r = rnd(7 + f);
      const n = [7, 5, 3][f];
      const scale = [1, 0.8, 0.6][f];
      const pts: [number, number, number, number, number][] = [];
      for (let i = 0; i < n; i++) {
        const x = -24 + (48 * (i + 0.5)) / n + (r() - 0.5) * 6;
        const y = 8 + (r() - 0.5) * 6;
        pts.push([x, y, (14 + r() * 14) * scale, (4 + r() * 3) * scale, (r() - 0.5) * 8]);
      }
      pts.sort((a, b) => a[1] - b[1]);
      for (const p of pts) crystal(ctx, p[0], p[1], p[2], p[3], p[4]);
      glow(ctx, 0, -2, 22, '#7fdcff', 0.18);
    },
  },
  geyser: {
    pad: 14,
    draw(ctx) {
      ellipse(ctx, 5, 16, 52, 36, 0, 'rgba(0,0,0,0.3)');
      glow(ctx, 0, 0, 58, '#5fe07a', 0.22);
      const r = rnd(3);
      const rock = (x: number, y: number, w: number, h: number): void => {
        const j = () => (r() - 0.5) * w * 0.25;
        const [px, py] = [x - w * 0.12 + j(), y - h];
        const foot: [number, number][] = [[x - w, y - h * 0.1], [x - w * 0.5, y + w * 0.35], [x + w * 0.45, y + w * 0.38], [x + w, y - h * 0.05]];
        const [a, b, c, d] = foot;
        const [sl, sr] = [[x - w * 0.62 + j(), y - h * 0.72], [x + w * 0.6 + j(), y - h * 0.62]];
        poly(ctx, [...a!, ...sl!, px, py, ...sr!, ...d!, ...c!, ...b!], '#7a6d60', '#2b251e', 1.4);
        poly(ctx, [...a!, ...sl!, px, py, x - w * 0.1, y - h * 0.35, ...b!], '#a3937f', null);
        poly(ctx, [px, py, ...sr!, x + w * 0.35, y - h * 0.2, x - w * 0.1, y - h * 0.35], '#8c7e6d', null);
        poly(ctx, [...sr!, ...d!, ...c!, x + w * 0.35, y - h * 0.2], '#54493f', null);
      };
      const ring = Array.from({ length: 11 }, (_, i) => (i / 11) * Math.PI * 2 + 0.2).map((a) => [Math.cos(a) * 34, Math.sin(a) * 25] as const).sort((p, q) => p[1] - q[1]);
      for (const [x, y] of ring) if (y < 3) rock(x, y + 6, 11 + r() * 4, 20 + r() * 12);
      ellipse(ctx, 0, 2, 29, 20, 0, '#14301c', '#0c1d10', 1.4);
      ellipse(ctx, 0, 4, 25, 16, 0, '#2f9a4c');
      ellipse(ctx, -2, 3, 18, 11, 0, '#5fe07a');
      ellipse(ctx, -5, 1, 9, 5, 0, '#c4ffc8');
      for (const [x, y, k] of [[10, 8, 3.2], [-12, 9, 2.4], [14, 0, 2]] as const) circle(ctx, x, y, k, '#8dffa0', '#2f9a4c', 0.8);
      glow(ctx, 0, 2, 32, '#8dffa0', 0.4);
      for (const [x, y] of ring) if (y >= 3) rock(x, y + 9, 10 + r() * 4, 12 + r() * 7);
    },
  },
};
