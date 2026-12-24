import { h } from '../app/ui.ts';

/** How far the knob travels, in px. */
const THROW = 46;
const DEAD = 0.2;

/** Which way the pad points: up to 1 long, 0 at rest. */
export interface Push {
  x: number;
  y: number;
}

/** A round pad under the left thumb. Its `push` changes in place, so whoever steers by it reads it every frame. */
export function joypad(...knob: Node[]): { el: HTMLElement; push: Push } {
  const push: Push = { x: 0, y: 0 };
  let finger: number | null = null;
  const turn = (x: number, y: number): void => {
    const live = Math.hypot(x, y) > DEAD;
    push.x = live ? x : 0;
    push.y = live ? y : 0;
    el.style.setProperty('--x', `${x * THROW}px`);
    el.style.setProperty('--y', `${y * THROW}px`);
  };
  const follow = (e: PointerEvent): void => {
    if (e.pointerId !== finger) return;
    const r = el.getBoundingClientRect();
    const dx = e.clientX - r.left - r.width / 2;
    const dy = e.clientY - r.top - r.height / 2;
    const k = 1 / Math.max(THROW, Math.hypot(dx, dy));
    turn(dx * k, dy * k);
  };
  const release = (e: PointerEvent): void => {
    if (e.pointerId !== finger) return;
    finger = null;
    el.classList.remove('held');
    turn(0, 0);
  };
  const el = h('div', {
    class: 'joypad',
    onpointerdown: (e: PointerEvent) => {
      if (finger !== null) return;
      finger = e.pointerId;
      el.classList.add('held');
      follow(e);
    },
    onpointermove: follow,
    onpointerup: release,
    onpointercancel: release,
  }, h('i', {}, ...knob));
  return { el, push };
}
