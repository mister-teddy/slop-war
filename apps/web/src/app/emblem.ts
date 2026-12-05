// Race emblems: each race's `emblem` sprite (or a plain badge in its colour), and an
// "any race" badge for race-agnostic bots. Canvases are cloned so one emblem can appear
// in many places at once.

import type { PaintColor, Sprite } from '@slopwar/api';
import { RACES, RACE_IDS } from '@slopwar/engine/data/index.ts';
import type { RaceId } from '@slopwar/engine/data/types.ts';
import { drawSprite } from '@slopwar/render';

const cache = new Map<string, HTMLCanvasElement>();

function fallback(color: PaintColor): Sprite {
  return {
    parts: [
      { shape: 'circle', x: 0, y: 0, r: 0.95, fill: '#101820', stroke: color, width: 0.12 },
      { shape: 'circle', x: 0, y: 0, r: 0.45, fill: color },
    ],
  };
}

export function emblemSprite(race: RaceId): Sprite {
  const r = RACES[race];
  return r?.data.emblem ?? fallback((r?.color ?? '#9aa4ad') as PaintColor);
}

function draw(ctx: CanvasRenderingContext2D, sprite: Sprite, x: number, y: number, radius: number): void {
  drawSprite(ctx, sprite, { x, y, radius, team: '#9aa4ad', anim: 'idle', time: 0 });
}

function clone(src: HTMLCanvasElement, cls: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  c.className = cls;
  c.getContext('2d')!.drawImage(src, 0, 0);
  return c;
}

/** A race's emblem at `px` CSS pixels; `null` = the "any race" badge. */
export function emblemCanvas(race: RaceId | null, px: number): HTMLCanvasElement {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const size = Math.round(px * dpr);
  const key = `${race ?? '*'}|${size}`;
  let src = cache.get(key);
  if (!src) {
    src = document.createElement('canvas');
    src.width = size;
    src.height = size;
    const ctx = src.getContext('2d')!;
    const half = size / 2;
    if (race) draw(ctx, emblemSprite(race), half, half, half * 0.98);
    else {
      // ring of every race's emblem
      const n = RACE_IDS.length;
      RACE_IDS.forEach((id, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        draw(ctx, emblemSprite(id), half + Math.cos(a) * half * 0.56, half + Math.sin(a) * half * 0.56, half * 0.42);
      });
    }
    cache.set(key, src);
  }
  const c = clone(src, 'emblem');
  c.style.width = `${px}px`;
  c.style.height = `${px}px`;
  return c;
}
