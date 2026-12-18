// Sprite cache. Race units and buildings are drawn from their Sprite data (shapes in
// normalized space) with @slopwar/render; neutral things use procedural art (art/*.ts).
// Static images (icons, construction, remembered buildings) are rendered once per
// (type, team colour, frame) into an offscreen canvas; live units are drawn directly so
// their keyframe animations play (see Renderer).

import { spriteReach, type Sprite as Art } from '@slopwar/api';
import { drawSprite } from '@slopwar/render';
import { TEAM_COLORS } from '@slopwar/engine/constants.ts';
import type { EntityDef } from '@slopwar/engine/data/types.ts';
import { ART, fallbackArt, type ArtDef, type TeamPal } from './art/index.ts';

export interface Sprite {
  canvas: HTMLCanvasElement;
  /** size in world px */
  w: number;
  h: number;
}

const NEUTRAL_PAL: TeamPal = { main: '#9aa4ad', light: '#d5dde4', dark: '#4a525a', index: -1 };

export function teamPal(color: number): TeamPal {
  const c = TEAM_COLORS[color] ?? TEAM_COLORS[0];
  return { main: c.main, light: c.light, dark: c.dark, index: color };
}

export function teamHex(color: number): string {
  return (TEAM_COLORS[color] ?? TEAM_COLORS[0]).main;
}

const isStructDef = (def: EntityDef) => def.kind === 'building' || def.kind === 'mineral' || def.kind === 'geyser';

/** Px per sprite unit: a unit's collision radius, or half a building's footprint. */
export function spriteRadius(def: EntityDef): number {
  if (isStructDef(def) && def.size) return (Math.min(def.size[0], def.size[1]) * 32) / 2;
  return def.radius ?? 10;
}

/** Px per sprite unit that fits all of `art` in a `px` square. */
export function fitRadius(art: Art, px: number): number {
  return px / (2.1 * Math.max(1, spriteReach(art)));
}

/** A UI icon: the sprite facing east, fit so all of it shows. */
export function drawIcon(ctx: CanvasRenderingContext2D, art: Art, px: number, team: string): void {
  drawSprite(ctx, art, { x: px / 2, y: px / 2, radius: fitRadius(art, px), team, anim: 'idle', time: 0, facing: 0 });
}

/** ArtDef wrapper for data sprites, so data and procedural art share one cache. */
const dataArt = new Map<string, ArtDef>();
function artFor(def: EntityDef): ArtDef {
  let a = dataArt.get(def.id);
  if (a) return a;
  const r = spriteRadius(def);
  const reach = Math.max(1.6, spriteReach(def.sprite!));
  a = {
    size: Math.ceil(r * reach * 2.125),
    pad: Math.ceil(r * (reach - 0.95)),
    draw(ctx, c) {
      drawSprite(ctx, def.sprite!, { x: 0, y: 0, radius: r, team: c.main, anim: 'idle', time: 0 });
    },
  };
  dataArt.set(def.id, a);
  return a;
}

export class SpriteCache {
  unitScale: number;
  buildingScale: number;
  private cache = new Map<string, Sprite>();

  constructor(unitScale = 2, buildingScale = 1.5) {
    this.unitScale = unitScale;
    this.buildingScale = buildingScale;
  }

  art(def: EntityDef): ArtDef {
    if (def.sprite) return artFor(def);
    return ART[def.id] ?? fallbackArt(def);
  }

  /** layer: 'body' | 'turret'; frame: animation frame index */
  get(def: EntityDef, color: number, layer: 'body' | 'turret' = 'body', frame = 0): Sprite | null {
    const art = this.art(def);
    const frames = art.frames ?? 1;
    const f = frames > 1 ? ((frame % frames) + frames) % frames : 0;
    const key = `${def.id}|${color}|${layer}|${f}`;
    let s = this.cache.get(key);
    if (s) return s;
    if (layer === 'turret' && !art.turret) return null;
    const isStruct = isStructDef(def);
    const scale = isStruct ? this.buildingScale : this.unitScale;
    let w: number;
    let h: number;
    if (isStruct && def.size) {
      w = def.size[0] * 32 + (art.pad ?? 8) * 2;
      h = def.size[1] * 32 + (art.pad ?? 8) * 2;
    } else {
      w = h = art.size ?? (def.radius ?? 10) * 3;
    }
    if (layer === 'turret') w = h = art.turretSize ?? w;
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * scale);
    c.height = Math.ceil(h * scale);
    const ctx = c.getContext('2d')!;
    ctx.setTransform(scale, 0, 0, scale, (w * scale) / 2, (h * scale) / 2);
    const pal = color < 0 ? NEUTRAL_PAL : teamPal(color);
    try {
      if (layer === 'turret') art.turret!(ctx, pal, f, def);
      else art.draw(ctx, pal, f, def);
    } catch (err) {
      console.error('sprite draw failed', def.id, err);
    }
    s = { canvas: c, w, h };
    this.cache.set(key, s);
    return s;
  }

  /** Icon for UI buttons and portraits. */
  icon(def: EntityDef, color: number, px: number): HTMLCanvasElement {
    const key = `icon|${def.id}|${color}|${px}`;
    const hit = this.cache.get(key);
    if (hit) return hit.canvas;
    const c = document.createElement('canvas');
    c.width = px;
    c.height = px;
    const ctx = c.getContext('2d')!;
    if (def.sprite) drawIcon(ctx, def.sprite, px, color < 0 ? '#9aa4ad' : teamHex(color));
    else {
      const s = this.get(def, color, 'body', 0)!;
      const span = Math.max(s.w, s.h);
      const k = px / span;
      ctx.translate(px / 2, px / 2);
      ctx.drawImage(s.canvas, (-s.w * k) / 2, (-s.h * k) / 2, s.w * k, s.h * k);
    }
    this.cache.set(key, { canvas: c, w: px, h: px });
    return c;
  }

  clear(): void {
    this.cache.clear();
  }
}
