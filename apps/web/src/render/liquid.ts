// What lies under the land: water, lava, clouds or a deep wood: two repeating textures slide past each other and
// show through wherever a terrain chunk is cut open.

import { hash2, mix, ramp, vnoise, type RGB } from './noise.ts';
import type { Camera } from './camera.ts';
import type { Palette } from './tilesets.ts';

const SIZE = 256;
type Texel = (x: number, y: number) => readonly [number, number, number, number];

function texture(at: Texel): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(SIZE, SIZE);
  for (let y = 0, o = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++, o += 4) {
      const [r, g, b, a] = at(x / SIZE, y / SIZE);
      img.data[o] = r;
      img.data[o + 1] = g;
      img.data[o + 2] = b;
      img.data[o + 3] = a * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}
/** Thin bright lines where noise crosses its middle, like light on the floor of a pool. */
const web = (u: number, v: number, cells: number, seed: number): number => {
  const bend = vnoise(u * cells, v * cells, seed + 7, cells) * 0.12;
  const n = vnoise((u + bend) * cells, (v + bend) * cells, seed, cells) * 0.68 + vnoise(u * cells * 2, v * cells * 2, seed + 3, cells * 2) * 0.32;
  return 1 - Math.abs(n * 2 - 1);
};
/** A heap of cloud: white where it is thick, bluish below its lit side. */
const cloud = (u: number, v: number, seed: number, from: number): readonly [number, number, number, number] => {
  const at = (x: number, y: number): number => {
    let n = 0;
    for (const [cells, w] of [[3, 0.42], [7, 0.27], [15, 0.18], [31, 0.13]] as const) n += vnoise(x * cells, y * cells, seed + cells, cells) * w;
    return n;
  };
  const n = at(u, v);
  const lit = ramp(n - at(u + 0.02, v + 0.03), -0.05, 0.05);
  return [205 + lit * 50, 224 + lit * 31, 248 + lit * 7, ramp(n, from, from + 0.12) * 0.9];
};
/** Upright trunks, one to a cell, lit from the left. */
const stem = (u: number, v: number, cells: number, seed: number, light: RGB, dark: RGB): readonly [number, number, number, number] => {
  const i = Math.floor(u * cells);
  const half = 0.17 + hash2(i, 0, seed) * 0.13;
  const at = (u * cells - i - 0.5 - (hash2(i, 1, seed) - 0.5) * (1 - 2 * half)) / half;
  if (Math.abs(at) > 1) return [0, 0, 0, 0];
  // furrows run up the bark, broken here and there, and moss creeps over it
  const furrow = ramp(vnoise((u + vnoise(u * 8, v * 8, seed + 4, 8) * 0.012) * 96, v * 9, seed + 2, 9), 0.58, 0.72) * 0.42;
  const bare = mix(light, dark, Math.min(1, ramp(at, -0.8, 0.85) + furrow));
  const [r, g, b] = mix(bare, [96, 156, 62], ramp(vnoise(u * 20, v * 5, seed + 3, 5) + at * 0.12, 0.6, 0.8) * 0.6);
  return [r, g, b, ramp(1 - Math.abs(at), 0, 0.12) * 0.94];
};
const TEXELS: Record<Palette['liquid'], readonly [Texel, Texel]> = {
  water: [
    (u, v) => [225, 250, 255, ramp(web(u, v, 7, 1), 0.86, 1) * 0.42],
    (u, v) => [0, 18, 40, ramp(vnoise(u * 5, v * 5, 9, 5), 0.45, 0.85) * 0.3],
  ],
  sky: [
    (u, v) => cloud(u, v, 41, 0.45),
    (u, v) => cloud(u, v, 51, 0.52),
  ],
  /** No ground in sight: rows of giant trunks standing in pale light, the near ones darker. */
  trunks: [
    (u, v) => stem(u, v, 9, 61, [240, 238, 208], [168, 176, 118]),
    (u, v) => stem(u, v, 4, 81, [214, 203, 158], [58, 60, 32]),
  ],
  /** Thick and slow: broad soft shines over darker folds. */
  honey: [
    (u, v) => [255, 232, 150, ramp(vnoise(u * 4, v * 7, 13, 4), 0.62, 0.86) * 0.55],
    (u, v) => [120, 52, 0, ramp(vnoise(u * 5, v * 5, 17, 5), 0.5, 0.9) * 0.4],
  ],
  lava: [
    (u, v) => {
      const crack = ramp(web(u, v, 9, 21), 0.72, 0.97);
      return [48, 14, 8, (1 - crack) * 0.86];
    },
    (u, v) => [255, 225, 120, ramp(web(u, v, 8, 33), 0.88, 1) * 0.7],
  ],
};
/** px/s of each texture. */
const FLOW: Record<Palette['liquid'], readonly [readonly [number, number], readonly [number, number]]> = {
  water: [[9, 4], [-6, 7]],
  honey: [[2, 1], [-1.5, 1.5]],
  lava: [[3, 1.5], [-2.5, 2]],
  sky: [[7, 1], [13, 3]],
  trunks: [[0, 0], [0, 0]],
};
/** Share of the camera's way each texture keeps up with: far things seem to stand still. */
const FAR: Record<Palette['liquid'], readonly [number, number]> = { water: [0, 0], honey: [0, 0], lava: [0, 0], sky: [0.72, 0.5], trunks: [0.6, 0.25] };
const GRAIN: Record<Palette['liquid'], readonly [number, number]> = { water: [1, 1.35], honey: [1, 1.35], lava: [1, 1.35], sky: [2.6, 3.7], trunks: [2.4, 2.8] };

export class Liquid {
  private layers: { pattern: CanvasPattern; flow: readonly [number, number]; scale: number; far: number }[];

  private water: string;

  constructor(pal: Palette) {
    this.water = pal.water;
    const ctx = document.createElement('canvas').getContext('2d')!;
    this.layers = TEXELS[pal.liquid].map((t, i) => ({ pattern: ctx.createPattern(texture(t), 'repeat')!, flow: FLOW[pal.liquid][i]!, scale: GRAIN[pal.liquid][i]!, far: FAR[pal.liquid][i]! }));
  }

  flow(time: number, cam: Camera): void {
    for (const l of this.layers) {
      const wrap = SIZE * l.scale;
      l.pattern.setTransform(new DOMMatrix([l.scale, 0, 0, l.scale, (l.flow[0] * time + cam.x * l.far) % wrap, (l.flow[1] * time + cam.y * l.far) % wrap]));
    }
  }

  draw(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    ctx.fillStyle = this.water;
    ctx.fillRect(x, y, w, h);
    for (const l of this.layers) {
      ctx.fillStyle = l.pattern;
      ctx.fillRect(x, y, w, h);
    }
  }
}
