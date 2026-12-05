// Replay playback. The replay format lives in the engine (a replay is the setup, with its bots
// pinned by ref, plus the human command log); ReplaySession re-simulates it with full vision,
// speed control, deterministic timeline seeking, and mid-replay Take Control.

import { TICK_MS } from '@slopwar/engine/constants.ts';
import type { Game, SeatDrivers } from '@slopwar/engine/game.ts';
import { replayGame, seatsNeedingBots, takeControlOfSeat, type ReplayFile, type ReplayMilestone } from '@slopwar/engine/replay.ts';
import type { Command, GameEvent, TickCommand } from '@slopwar/engine/types.ts';
import { defaultBotRef, prepareSeatsFor } from './content.ts';
import { LocalSession, disposeBots, type Session } from './session.ts';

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
  /** Fresh bot drivers for the next rewind (bots keep state, so a rewind needs new ones). */
  private spare: Promise<SeatDrivers>;
  private handedOver = false;

  private constructor(replay: ReplayFile, bots: SeatDrivers, sourceRef?: string) {
    this.replay = replay;
    this.sourceRef = sourceRef;
    this.log = replay.log;
    this.game = replayGame(replay, bots);
    this.spare = this.nextSpare();
  }

  private nextSpare(): Promise<SeatDrivers> {
    const p = prepareSeatsFor(this.replay.players);
    p.catch(() => {});
    return p;
  }

  /** Load the replay's pinned races and bots, then build its first frame. */
  static async open(replay: ReplayFile, sourceRef?: string): Promise<ReplaySession> {
    return new ReplaySession(replay, await prepareSeatsFor(replay.players), sourceRef);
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
  async seek(targetTick: number): Promise<void> {
    const goal = Math.max(0, Math.min(this.replay.ticks, Math.floor(targetTick)));
    if (goal < this.game.tick) {
      const bots = await this.spare;
      this.spare = this.nextSpare();
      disposeBots(this.game);
      this.game = replayGame(this.replay, bots);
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
   * commands `seat`: the other bots keep running and the house default bot stands in for
   * the other human seats.
   */
  async takeControl(seat: number): Promise<LocalSession> {
    const g = this.game;
    const bot = defaultBotRef();
    const need = bot ? seatsNeedingBots(g, seat) : [];
    const drivers = await prepareSeatsFor(g.players.map((p) => ({ name: p.name, race: p.race, color: p.color, team: p.team, bot: need.includes(p.index) ? bot : null })));
    takeControlOfSeat(g, seat, Object.fromEntries(need.map((pi) => [pi, { bot: bot!, driver: drivers[pi]! }])));
    this.handedOver = true;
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

  dispose(): void {
    if (!this.handedOver) disposeBots(this.game);
    this.spare.then((s) => Object.values(s).forEach((d) => d.dispose()), () => {});
  }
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
