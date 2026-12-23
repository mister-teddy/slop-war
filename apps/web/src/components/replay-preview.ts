// A silent replay that plays by itself in a panel: it opens at the match's first big clash, runs at
// double speed and follows the fighting. Until it is ready its poster shows.

import { TICK_RATE } from '@slopwar/engine/constants.ts';
import { exit, h } from '../app/ui.ts';
import { ReplaySession, type ReplayFile } from '../net/replay.ts';
import { Director } from '../render/director.ts';
import { Renderer, type ViewState } from '../render/renderer.ts';
import { loader } from './loader.ts';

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
/** A battle milestone fires once ~480 value has died within 15 s, so the fight is already on by then. */
const CLASH_LEAD = TICK_RATE * 4;

export function replayPreview(poster: HTMLElement, load: () => Promise<ReplayFile>, onError: (e: Error) => void): { el: HTMLElement; dispose: () => void } {
  const canvas = h('canvas', { class: 'world' });
  const wait = h('div', { class: 'replay-poster' }, poster, loader());
  const el = h('div', { class: 'replay-preview' }, canvas, wait);
  const renderer = new Renderer(canvas);
  renderer.maxDpr = 1.5;
  const fit = () => {
    if (el.clientWidth && el.clientHeight) renderer.resize(el.clientWidth, el.clientHeight);
  };
  const ro = new ResizeObserver(fit);
  ro.observe(el);
  let disposed = false;
  let raf = 0;
  let session: ReplaySession | null = null;

  void (async () => {
    try {
      const replay = await load();
      if (disposed) return;
      const s = await ReplaySession.open(replay);
      if (disposed) return s.dispose();
      session = s;
      const clash = s.milestones.find((m) => m.kind === 'battle') ?? s.milestones.find((m) => m.kind === 'base_lost');
      const goal = clash ? Math.max(0, clash.tick - CLASH_LEAD) : s.turningPointTick;
      s.speed = 2;
      renderer.setGame(s.game);
      if (renderer.terrain) renderer.terrain.budgetMs = 60;
      fit();
      renderer.cam.setZoom(0.8);
      const director = new Director(renderer.cam, 5000);
      director.step(s.game, -1, true);
      void s.seek(goal).then((arrived) => arrived && director.step(s.game, -1, true));
      exit(wait);
      let last = performance.now();
      const frame = (t: number) => {
        const dtMs = Math.min(100, t - last);
        last = t;
        const g = s.game;
        const alpha = s.update(dtMs);
        const events = s.drainEvents();
        if (events.length) renderer.fx.onEvents(events, g);
        director.step(g);
        renderer.draw(g, alpha, VIEW, dtMs / 1000);
        if (g.tick < s.totalTicks) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    } catch (e) {
      if (!disposed) onError(e as Error);
    }
  })();

  return {
    el,
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      session?.dispose();
    },
  };
}
