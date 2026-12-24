// A replay on a match screen: it opens at the match's first big clash and runs at double speed.

import { TICK_RATE } from '@slopwar/engine/constants.ts';
import { ReplaySession, type ReplayFile } from '../net/replay.ts';
import { matchScreen } from './match-screen.ts';

/** A battle milestone fires once ~480 value has died within 15 s, so the fight is already on by then. */
const CLASH_LEAD = TICK_RATE * 4;

/** `wait` is up until it plays, and stays when it will not load. */
export function replayPreview(wait: HTMLElement, load: () => Promise<ReplayFile>, onError?: () => void): { el: HTMLElement; dispose: () => void } {
  const screen = matchScreen(wait);
  let disposed = false;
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
      const director = screen.show(s, { resting: () => s.game.tick >= s.totalTicks });
      void s.seek(goal).then((arrived) => arrived && director.step(s.game, -1, true));
    } catch {
      if (!disposed) onError?.();
    }
  })();

  return {
    el: screen.el,
    dispose: () => {
      disposed = true;
      screen.dispose();
      session?.dispose();
    },
  };
}
