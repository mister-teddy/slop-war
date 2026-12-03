// Replay playback. The replay format lives in the engine (a replay is the setup plus the
// command log); ReplaySession re-simulates it with full vision, speed control, deterministic
// timeline seeking, and mid-replay Take Control.

import { TICK_MS } from '@slopwar/engine/constants.ts';
import { Game } from '@slopwar/engine/game.ts';
import { loadMap } from '@slopwar/engine/map/maps.ts';
import { takeControlOfSeat, type ReplayFile, type ReplayMilestone } from '@slopwar/engine/replay.ts';
import type { Command, GameEvent, TickCommand } from '@slopwar/engine/types.ts';
import { LocalSession, type Session } from './session.ts';

export {
  REPLAY_VERSION,
  TranscriptRecorder,
  formatBattleReport,
  makeReplay,
  parseReplay,
  type ReplayFile,
  type ReplayMeta,
  type ReplayMilestone,
} from '@slopwar/engine/replay.ts';

export class ReplaySession implements Session {
  game: Game;
  readonly localPlayer = -1;
  readonly online = false;
  speed = 1;
  paused = false;
  status = '';
  log: [number, number, Command][];
  replay: ReplayFile;
  /** Optional source URL or match id (for share links & preserving across OAuth redirect). */
  sourceRef?: string;
  private idx = 0;
  private acc = 0;
  private events: GameEvent[] = [];

  constructor(replay: ReplayFile, sourceRef?: string) {
    this.replay = replay;
    this.sourceRef = sourceRef;
    this.log = replay.log;
    this.game = new Game({ map: loadMap(replay.map), players: replay.players, seed: replay.seed });
  }

  get totalTicks(): number {
    return this.replay.ticks;
  }

  get milestones(): ReplayMilestone[] {
    return this.replay.milestones ?? [];
  }

  get turningPointTick(): number {
    if (this.replay.meta?.turningPointTick !== undefined) return this.replay.meta.turningPointTick;
    const hit = this.milestones.find((m) => m.kind === 'battle' || m.kind === 'base_lost');
    return hit ? Math.max(0, hit.tick - 200) : Math.floor(this.replay.ticks * 0.5);
  }

  issue(): void {}

  /** Deterministically seek to any tick (re-simulates from tick 0 when seeking backwards). */
  seek(targetTick: number): void {
    const goal = Math.max(0, Math.min(this.replay.ticks, Math.floor(targetTick)));
    if (goal < this.game.tick) {
      this.game = new Game({ map: loadMap(this.replay.map), players: this.replay.players, seed: this.replay.seed });
      this.idx = 0;
    }
    this.acc = 0;
    this.events = [];
    while (this.game.tick < goal && !this.game.over) {
      const cmds: TickCommand[] = [];
      while (this.idx < this.log.length && this.log[this.idx][0] === this.game.tick) {
        const [, p, c] = this.log[this.idx++];
        cmds.push({ p, c });
      }
      this.game.step(cmds);
    }
    this.status = this.game.tick >= this.replay.ticks ? 'Replay finished' : '';
  }

  /**
   * Fork this replay at the current tick into a live playable LocalSession where the user
   * commands `seat` and all surviving opponents run live AI.
   */
  takeControl(seat: number): LocalSession {
    const g = this.game;
    takeControlOfSeat(g, seat, 'hard');
    const priorLog = this.log.filter(([t]) => t < g.tick);
    return new LocalSession(g, seat, priorLog, {
      fromMatch: this.replay.meta?.matchId ?? this.sourceRef,
      seatName: g.players[seat]?.name ?? `Player ${seat + 1}`,
      startedAtTick: g.tick,
    });
  }

  update(dtMs: number): number {
    if (this.paused) return 0;
    if (this.game.tick >= this.replay.ticks) {
      this.status = 'Replay finished';
      return 0;
    }
    this.acc += Math.min(dtMs, 250) * this.speed;
    let steps = 0;
    while (this.acc >= TICK_MS && steps < 200 && this.game.tick < this.replay.ticks) {
      const cmds: TickCommand[] = [];
      while (this.idx < this.log.length && this.log[this.idx][0] === this.game.tick) {
        const [, p, c] = this.log[this.idx++];
        cmds.push({ p, c });
      }
      this.game.step(cmds);
      for (const ev of this.game.events) this.events.push(ev);
      this.acc -= TICK_MS;
      steps++;
    }
    this.status = '';
    return Math.min(0.999, this.acc / TICK_MS);
  }

  drainEvents(): GameEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }

  dispose(): void {}
}

/** Offer a file to the user. */
export function downloadText(name: string, text: string): void {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
