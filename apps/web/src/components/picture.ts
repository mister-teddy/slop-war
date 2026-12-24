// A canvas that plays its drawing for as long as it is on the page and in view.

import type { EntityDef } from '@slopwar/engine/data/types.ts';
import { drawSprite } from '@slopwar/render';
import { h } from '../app/ui.ts';
import { fitRadius } from '../render/sprites.ts';
import { stageTeam } from './team-picker.ts';

/** The stylesheet's --ink. */
export const INK = '#0b0918';

/** Draws one frame in CSS pixels; `t` is in seconds. */
export type Paint = (c: CanvasRenderingContext2D, w: number, h: number, t: number) => void;

const paints = new WeakMap<Element, Paint>();
const shown = new Set<HTMLCanvasElement>();

const frame = (now: number): void => {
  if (shown.size) requestAnimationFrame(frame);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  for (const el of shown) {
    const { clientWidth: w, clientHeight: ht } = el;
    const [pw, ph] = [Math.round(w * dpr), Math.round(ht * dpr)];
    if (!pw || !ph) continue;
    if (el.width !== pw) el.width = pw;
    if (el.height !== ph) el.height = ph;
    const c = el.getContext('2d')!;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, ht);
    paints.get(el)!(c, w, ht, now / 1000);
  }
};

const seen = new IntersectionObserver(
  (entries) => {
    const idle = !shown.size;
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) shown.add(target as HTMLCanvasElement);
      else shown.delete(target as HTMLCanvasElement);
    }
    if (idle && shown.size) requestAnimationFrame(frame);
  },
  { rootMargin: '120px' },
);

export function picture(cls: string, paint: Paint): HTMLCanvasElement {
  const el = h('canvas', { class: cls });
  paints.set(el, paint);
  seen.observe(el);
  return el;
}

/** A unit or building at ease, in the previews' team colour. */
export const defPicture = (cls: string, { sprite, kind }: EntityDef): HTMLCanvasElement =>
  picture(cls, (c, w, ht, time) => {
    const px = Math.min(w, ht);
    if (sprite) drawSprite(c, sprite, { x: w / 2, y: ht / 2, radius: Math.min(px / 3.5, fitRadius(sprite, px)), team: stageTeam(), anim: 'idle', time, facing: kind === 'building' || sprite.view === '3/4' ? undefined : (time * 0.55) % (Math.PI * 2) });
  });
