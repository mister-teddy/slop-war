// What drifts over a landscape, and the shadows of clouds on it. Positions follow from the
// clock alone, so nothing has to be kept between frames.

import type { Camera } from './camera.ts';
import { F_WATER, type GameMap } from '@slopwar/engine/map/gamemap.ts';
import { TILE } from '@slopwar/engine/constants.ts';
import { bit, glow, poly, stamp } from './matter.ts';
import { hash2, mulberry, ramp, shade, vnoise } from './noise.ts';
import type { Air, Palette } from './tilesets.ts';

const mod = (v: number, n: number): number => ((v % n) + n) % n;

export function drawAir(ctx: CanvasRenderingContext2D, air: Air, cam: Camera, time: number, amount: number): void {
  const w = cam.viewW + 80;
  const h = cam.viewH + 80;
  const img = air.blinks ? glow(air.fx.glow ?? air.fx.color) : bit(air.fx);
  const n = Math.min(260, Math.round(((w * h) / 100_000) * air.n * amount));
  const px = Math.max(1, 1 / cam.zoom);
  ctx.save();
  const m = ctx.getTransform();
  for (let i = 0; i < n; i++) {
    const k = hash2(i, 7, 3);
    const speed = 0.6 + k * 0.8;
    const x = cam.x - 40 + mod(hash2(i, 1, 3) * w * 7 + air.vx * speed * time + Math.sin(time * (0.5 + k) + i) * air.sway - cam.x, w);
    const y = cam.y - 40 + mod(hash2(i, 2, 3) * h * 7 + air.vy * speed * time + Math.cos(time * (0.4 + k * 0.6) + i * 2) * air.sway * 0.4 - cam.y, h);
    const r = air.size * (0.6 + k * 0.8) * px;
    ctx.globalAlpha = air.alpha * (air.blinks ? ramp(Math.sin(time * (0.7 + k) + i * 1.7), -0.1, 0.9) : 1);
    const a = time * (k - 0.5) * 3 + i;
    const c = Math.cos(a) * m.a * r;
    const s = Math.sin(a) * m.a * r;
    // leaves and petals tumble: their height breathes
    const flat = 0.45 + 0.55 * Math.abs(Math.sin(time * (0.8 + k) + i));
    ctx.setTransform(c, s, -s * flat, c * flat, m.e + x * m.a, m.f + y * m.a);
    ctx.drawImage(img, -1, -1, 2, 2);
  }
  ctx.restore();
}

const CELL = 7;
/** Loose stones that hang in the open air and bob. */
export function drawStones(ctx: CanvasRenderingContext2D, map: GameMap, pal: Palette, cam: Camera, time: number): void {
  const step = CELL * TILE;
  for (let cy = Math.floor(cam.y / step) - 1; cy * step < cam.y + cam.viewH + 40; cy++) {
    for (let cx = Math.floor(cam.x / step) - 1; cx * step < cam.x + cam.viewW + 40; cx++) {
      const k = hash2(cx, cy, 31);
      if (k < 0.4) continue;
      const tx = cx * CELL + 1 + Math.floor(hash2(cx, cy, 32) * (CELL - 2));
      const ty = cy * CELL + 1 + Math.floor(hash2(cx, cy, 33) * (CELL - 2));
      const open = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => map.inBounds(tx + dx!, ty + dy!) && map.flags[map.idx(tx + dx!, ty + dy!)]! & F_WATER);
      if (!open) continue;
      const v = Math.floor(hash2(cx, cy, 34) * 5);
      const img = stamp(`skystone${v}`, (c) => {
        const rnd = mulberry(v * 77 + 5);
        const tip = (rnd() - 0.5) * 0.4;
        const under = (from: number, to: number, col: string) => {
          poly(c, [[from * 0.8, -0.2], [from * 0.62, 0.15], [from * 0.3 + tip * 0.6, 0.5], [tip, 0.95], [to * 0.34 + tip * 0.6, 0.42], [to * 0.7, 0.1], [to * 0.8, -0.2]]);
          c.fillStyle = col;
          c.fill();
        };
        under(-1, 1, shade(pal.rock, -0.35));
        under(-1, 0.1, shade(pal.rock, 0.02));
        c.beginPath();
        c.ellipse(0, -0.24, 0.84, 0.3, 0, 0, Math.PI * 2);
        c.fillStyle = shade(pal.cover, -0.25);
        c.fill();
        c.beginPath();
        c.ellipse(-0.03, -0.3, 0.78, 0.25, 0, 0, Math.PI * 2);
        c.fillStyle = pal.cover;
        c.fill();
        for (let i = 0; i < 5; i++) {
          c.fillStyle = pal.bloom[i % pal.bloom.length]!;
          c.beginPath();
          c.arc((rnd() - 0.5) * 1.1, -0.32 + (rnd() - 0.5) * 0.25, 0.05 + rnd() * 0.05, 0, Math.PI * 2);
          c.fill();
        }
      }, 96);
      const r = 13 + k * 26;
      const y = (ty + 0.5) * TILE + Math.sin(time * (0.4 + k * 0.4) + cx * 2 + cy) * 7;
      ctx.drawImage(img, (tx + 0.5) * TILE - r, y - r, r * 2, r * 2);
    }
  }
}

let cover: CanvasPattern | null = null;
export function drawClouds(ctx: CanvasRenderingContext2D, strength: number, cam: Camera, time: number): void {
  if (!cover) {
    const n = 128;
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const k = c.getContext('2d')!;
    const img = k.createImageData(n, n);
    for (let y = 0, o = 3; y < n; y++) {
      for (let x = 0; x < n; x++, o += 4) img.data[o] = ramp(vnoise((x / n) * 3, (y / n) * 3, 5, 3) * 0.65 + vnoise((x / n) * 8, (y / n) * 8, 6, 8) * 0.35, 0.48, 0.68) * 255;
    }
    k.putImageData(img, 0, 0);
    cover = ctx.createPattern(c, 'repeat')!;
  }
  const scale = 13;
  cover.setTransform(new DOMMatrix([scale, 0, 0, scale, (time * 11) % (128 * scale), (time * 5) % (128 * scale)]));
  ctx.globalAlpha = strength;
  ctx.fillStyle = cover;
  ctx.fillRect(cam.x - 10, cam.y - 10, cam.viewW + 20, cam.viewH + 20);
  ctx.globalAlpha = 1;
}
