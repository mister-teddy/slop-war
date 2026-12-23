// The ground a race spreads around its buildings, drawn from its `fx.ground`.

import { TILE } from '@slopwar/engine/constants.ts';
import type { Comb } from '@slopwar/engine/systems/comb.ts';
import type { Fx } from '@slopwar/api';
import { STUFF, alpha, bit, glow, radial } from './matter.ts';
import { hash2, mulberry, shade } from './noise.ts';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

interface Spot {
  tx: number;
  ty: number;
  x: number;
  y: number;
  h: number;
}

/** Tiles tx0..tx1, ty0..ty1 (exclusive) of a race's ground, with the middle of tile (0, 0) at (16, 16). */
export function drawRaceGround(c: Ctx, comb: Comb, race: number, fx: Fx, tx0: number, ty0: number, tx1: number, ty1: number): void {
  const mine = (tx: number, ty: number): boolean => comb.has(tx, ty) && comb.look[ty * comb.w + tx] === race;
  const at = (tx: number, ty: number): Spot => {
    const h = hash2(tx, ty, 99);
    return { tx, ty, h, x: tx * TILE + 16 + (h - 0.5) * 10, y: ty * TILE + 16 + (hash2(ty, tx, 98) - 0.5) * 10 };
  };
  const spots: Spot[] = [];
  for (let ty = ty0; ty < ty1; ty++) for (let tx = tx0; tx < tx1; tx++) if (mine(tx, ty)) spots.push(at(tx, ty));
  if (!spots.length) return;
  const light = fx.glow ?? fx.color;
  const blobs = (fill: string, scale: number, dx = 0, dy = 0, some = 1): void => {
    c.fillStyle = fill;
    c.beginPath();
    for (const s of spots) {
      if (s.h > some) continue;
      const r = (21 + s.h * 6) * scale;
      c.moveTo(s.x + dx + r, s.y + dy);
      c.arc(s.x + dx, s.y + dy, r, 0, TAU);
    }
    c.fill();
  };
  const each = (n: number, seed: number, draw: (x: number, y: number, rnd: () => number) => void): void => {
    for (const s of spots) {
      const rnd = mulberry(s.tx * 31 + s.ty * 1013 + seed);
      for (let i = 0; i < n; i++) draw(s.tx * TILE + rnd() * TILE, s.ty * TILE + rnd() * TILE, rnd);
    }
  };
  /** Soft lighter and darker patches, so the ground isn't one flat tone. */
  const mottle = (a: number): void => {
    c.globalAlpha = a;
    for (const s of spots) {
      if (s.h > 0.34 && s.h < 0.72) continue;
      const r = 26 + s.h * 26;
      c.drawImage(glow(shade(fx.color, s.h < 0.5 ? 0.35 : -0.55)), s.x - r, s.y - r, r * 2, r * 2);
    }
    c.globalAlpha = 1;
  };
  /** Lines wandering from tile to tile, so they branch like veins and roots. */
  const veins = (col: string, width: number): void => {
    c.strokeStyle = col;
    c.lineCap = 'round';
    for (const s of spots) {
      if (hash2(s.tx >> 2, s.ty >> 2, 43) < 0.35) continue;
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]] as const) {
        const k = hash2(s.tx * 3 + dx, s.ty * 5 + dy, 41);
        if (k > 0.26 || !mine(s.tx + dx, s.ty + dy)) continue;
        const e = at(s.tx + dx, s.ty + dy);
        const [nx, ny] = [(e.y - s.y) * 0.45, (s.x - e.x) * 0.45];
        const side = k < 0.13 ? 1 : -1;
        c.lineWidth = width * (0.55 + k * 3);
        c.beginPath();
        c.moveTo(s.x, s.y);
        c.bezierCurveTo(s.x + (e.x - s.x) * 0.33 + nx * side, s.y + (e.y - s.y) * 0.33 + ny * side, s.x + (e.x - s.x) * 0.67 - nx * side, s.y + (e.y - s.y) * 0.67 - ny * side, e.x, e.y);
        c.stroke();
      }
    }
  };

  switch (STUFF[fx.matter].family) {
    case 'wet':
      blobs('rgba(10,4,8,0.45)', 1.12, 2, 4);
      blobs(shade(fx.color, -0.5), 1.04);
      blobs(fx.color, 0.92, -1, -1);
      mottle(0.5);
      veins(shade(fx.color, -0.35), 5);
      veins(alpha(light, 0.45), 1.8);
      each(1, 5, (x, y, rnd) => {
        if (rnd() > 0.3) return;
        const r = 2 + rnd() * 3.5;
        c.save();
        c.translate(x, y);
        c.scale(r, r);
        radial(c, [[0, shade(light, 0.35)], [0.6, light], [0.85, shade(fx.color, -0.4)], [1, alpha(fx.color, 0)]]);
        c.restore();
        c.fillStyle = 'rgba(255,255,255,0.6)';
        c.beginPath();
        c.arc(x - r * 0.3, y - r * 0.35, r * 0.2, 0, TAU);
        c.fill();
      });
      break;
    case 'light':
      blobs('rgba(10,24,8,0.3)', 1.1, 1, 4);
      blobs(shade(fx.color, -0.35), 1.03, 0, 2);
      blobs(fx.color, 0.98, 0, -1);
      mottle(0.4);
      each(4, 5, (x, y, rnd) => {
        c.strokeStyle = shade(fx.color, rnd() < 0.5 ? -0.22 : 0.25);
        c.lineWidth = 1.2;
        c.beginPath();
        for (const d of [-2.4, 0, 2.4]) {
          c.moveTo(x, y);
          c.quadraticCurveTo(x + d * 0.4, y - 3, x + d, y - 5 - rnd() * 2);
        }
        c.stroke();
      });
      each(2, 77, (x, y, rnd) => {
        if (rnd() > 0.42) return;
        const r = 1.1 + rnd() * 0.8;
        c.fillStyle = rnd() < 0.7 ? light : shade(light, -0.12);
        c.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU;
          c.moveTo(x + Math.cos(a) * r * 1.5 + r, y + Math.sin(a) * r * 1.4);
          c.arc(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.4, r, 0, TAU);
        }
        c.fill();
        c.fillStyle = '#ffd24a';
        c.beginPath();
        c.arc(x, y, r * 0.9, 0, TAU);
        c.fill();
      });
      break;
    case 'arcane':
      blobs(alpha(shade(fx.color, -0.6), 0.5), 1.02);
      for (const s of spots) {
        c.globalAlpha = 0.34;
        const r = 30 + s.h * 16;
        c.drawImage(glow(s.h < 0.4 ? light : fx.color), s.x - r, s.y - r * 0.8, r * 2, r * 1.6);
      }
      c.globalAlpha = 1;
      veins(alpha(light, 0.16), 7);
      break;
    case 'cold':
      blobs(shade(fx.color, -0.45), 1.06, 1, 3);
      blobs(shade(fx.color, 0.45), 1);
      blobs('#ffffff', 0.66, -4, -5, 0.7);
      each(1, 5, (x, y, rnd) => rnd() < 0.4 && c.drawImage(bit(fx), x - 4, y - 4, 8, 8));
      break;
    default:
      blobs('rgba(0,0,0,0.35)', 1.08, 1, 3);
      blobs(shade(fx.color, -0.35), 1.02);
      blobs(fx.color, 0.9, -1, -1);
      veins(alpha(light, 0.6), 2);
      each(2, 5, (x, y, rnd) => rnd() < 0.5 && c.drawImage(bit(fx), x - 4, y - 4, 8, 8));
  }
}
