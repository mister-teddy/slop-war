// A match that plays by itself in a panel, silent, with the camera on the fighting until someone takes
// it. Until it has one to show, `wait` is up.

import { exit, h } from '../app/ui.ts';
import type { Session } from '../net/session.ts';
import { Pinch, type Camera } from '../render/camera.ts';
import { Director } from '../render/director.ts';
import { Renderer, type ViewState } from '../render/renderer.ts';
import { capture } from '../ui/held-mouse.ts';

const VIEW: ViewState = {
  player: -1,
  team: -1,
  selection: [],
  hover: null,
  placement: null,
  showPower: false,
  dragBox: null,
  markers: [],
  showAllBars: false,
  rangeRing: null,
};

export interface MatchScreen {
  el: HTMLElement;
  /** Plays a session from now on, in place of the one before. `team`: whose side the camera takes (-1: everyone's). `whole`: it keeps both armies in view. */
  show(s: Session, o?: { team?: number; whole?: boolean; resting?: () => boolean; onFrame?: (dt: number) => void }): Director;
  dispose(): void;
}

/** Dragging moves the camera; the wheel and two fingers zoom it. */
function steer(canvas: HTMLCanvasElement, cam: Camera, onSteer: () => void): void {
  const down = new Map<number, { x: number; y: number }>();
  let pinch: Pinch | null = null;
  const lift = (e: PointerEvent) => {
    down.delete(e.pointerId);
    pinch = null;
  };
  canvas.classList.add('steered');
  canvas.addEventListener('pointerdown', (e) => {
    capture(canvas, e.pointerId);
    down.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    const [a, b] = down.values();
    pinch = a && b ? new Pinch(cam, a, b) : null;
  });
  canvas.addEventListener('pointermove', (e) => {
    const was = down.get(e.pointerId);
    if (!was) return;
    down.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    const [a, b] = down.values();
    if (pinch && a && b) pinch.move(a, b);
    else cam.pan(was.x - e.offsetX, was.y - e.offsetY);
    onSteer();
  });
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('wheel', (e) => {
    cam.wheel(e);
    onSteer();
  }, { passive: false });
}

/** With `onSteer` anyone can take the camera from the director; it is told when they do. */
export function matchScreen(wait: HTMLElement, onSteer?: () => void): MatchScreen {
  const canvas = h('canvas', { class: 'world' });
  const el = h('div', { class: 'replay-preview' }, canvas, wait);
  const renderer = new Renderer(canvas);
  renderer.maxDpr = 1.5;
  /** A resize cleared the canvas: it needs a frame, resting or not. */
  let blank = true;
  const fit = () => {
    if (!el.clientWidth || !el.clientHeight) return;
    renderer.resize(el.clientWidth, el.clientHeight);
    blank = true;
  };
  const ro = new ResizeObserver(fit);
  ro.observe(el);
  let raf = 0;
  let director: Director | null = null;
  if (onSteer) {
    renderer.cam.minZoom = 0.2;
    steer(canvas, renderer.cam, () => {
      if (!director) return;
      director.free = true;
      onSteer();
    });
  }

  return {
    el,
    show(s, { team = -1, whole = false, resting, onFrame } = {}) {
      cancelAnimationFrame(raf);
      let shown = s.game;
      renderer.setGame(shown);
      if (renderer.terrain) renderer.terrain.budgetMs = 60;
      fit();
      renderer.cam.setZoom(0.8);
      const eye = (director = new Director(renderer.cam, 5000));
      eye.whole = whole;
      eye.step(shown, team, true);
      if (wait.isConnected && !wait.inert) exit(wait);
      else wait.remove();
      let last = performance.now();
      const frame = (t: number) => {
        raf = requestAnimationFrame(frame);
        const dtMs = Math.min(100, t - last);
        last = t;
        if (!el.clientWidth || (!blank && resting?.())) return;
        blank = false;
        const g = s.game;
        // it went back: the same match in a new game
        if (g !== shown) renderer.setGame((shown = g));
        const alpha = s.update(dtMs);
        const events = s.drainEvents();
        if (events.length) renderer.fx.onEvents(events, g);
        eye.step(g, team);
        renderer.draw(g, alpha, VIEW, dtMs / 1000);
        onFrame?.(dtMs / 1000);
      };
      raf = requestAnimationFrame(frame);
      return eye;
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
    },
  };
}
