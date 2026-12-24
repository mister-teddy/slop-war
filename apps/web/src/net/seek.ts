// A match that goes to any of its moments: ahead by simulating as fast as it can, back by starting over.

import { TICK_MS } from '@slopwar/engine/constants.ts';
import type { Game } from '@slopwar/engine/game.ts';
import type { ReplayMilestone } from '@slopwar/engine/replay.ts';
import type { Command, GameEvent } from '@slopwar/engine/types.ts';
import type { Session } from './session.ts';

/** Simulation time per frame: with drawing, about 30 frames a second. A match that asks for more runs slower instead of freezing the page. */
const BUDGET_MS = 28;

export abstract class SeekSession implements Session {
  readonly localPlayer = -1;
  readonly online = false;
  speed = 1;
  paused = false;
  log: [number, number, Command][] = [];
  private acc = 0;
  private events: GameEvent[] = [];
  /** Where the running seek is heading: each frame simulates a slice of the way there, so the match is seen going by. */
  private goal: { tick: number; done: (arrived: boolean) => void } | null = null;

  abstract get game(): Game;
  /** How far it goes. */
  abstract get totalTicks(): number;
  abstract get milestones(): readonly ReplayMilestone[];
  abstract get status(): string;
  /** Played to its end. */
  abstract get over(): boolean;
  protected abstract step(): void;
  /** Puts a new game in place that plays the same up to `tick`, if it is still `wanted` once it is ready. */
  protected abstract restart(tick: number, wanted: () => boolean): Promise<void>;

  /** The tick a running seek is heading for. */
  get heading(): number | null {
    return this.goal?.tick ?? null;
  }

  issue(): void {}

  /**
   * Head for any tick; `update` gets there over the next frames. Going back starts over from tick 0.
   * Resolves true on arrival, false when another seek took its place.
   */
  async seek(targetTick: number): Promise<boolean> {
    const tick = Math.max(0, Math.min(this.totalTicks, Math.floor(targetTick)));
    this.goal?.done(false);
    let goal!: NonNullable<typeof this.goal>;
    const arrival = new Promise<boolean>((done) => (goal = this.goal = { tick, done }));
    this.acc = 0;
    this.events = [];
    if (tick < this.game.tick) {
      const wanted = () => this.goal === goal;
      try {
        await this.restart(tick, wanted);
      } catch (e) {
        if (wanted()) this.goal = null;
        throw e;
      }
      if (!wanted()) return false;
    }
    return arrival;
  }

  update(dtMs: number): number {
    const until = performance.now() + BUDGET_MS;
    const goal = this.goal;
    if (goal) {
      // still ahead of the goal: the game that starts over is on its way
      if (this.game.tick > goal.tick) return 0;
      while (this.game.tick < goal.tick && !this.over && performance.now() < until) this.step();
      if (this.game.tick < goal.tick && !this.over) return 0;
      this.goal = null;
      goal.done(true);
      return 0;
    }
    if (this.paused || this.over) return 0;
    this.acc += dtMs * this.speed;
    while (this.acc >= TICK_MS && !this.over && !this.paused) {
      this.step();
      for (const ev of this.game.events) this.events.push(ev);
      this.acc -= TICK_MS;
      if (performance.now() >= until) this.acc = Math.min(this.acc, TICK_MS - 1);
    }
    return Math.min(0.999, this.acc / TICK_MS);
  }

  drainEvents(): GameEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  dispose(): void {
    this.goal?.done(false);
    this.goal = null;
  }
}
