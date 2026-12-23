// Replay playback. The replay format lives in the engine (a replay is the setup, with its bots
// pinned by ref, plus the human command log); ReplaySession re-simulates it with full vision,
// speed control, deterministic timeline seeking, and mid-replay Take Control.

import { TICK_MS } from '@slopwar/engine/constants.ts';
import type { Game, SeatDrivers } from '@slopwar/engine/game.ts';
import { TranscriptRecorder, replayGame, seatsNeedingBots, takeControlOfSeat, type ReplayFile, type ReplayMilestone } from '@slopwar/engine/replay.ts';
import type { Command, GameEvent, TickCommand } from '@slopwar/engine/types.ts';
import { defaultBotRef, prepareSeatsFor } from './content.ts';
import { LocalSession, disposeBots, type Session } from './session.ts';

export {
  REPLAY_VERSION,
  TranscriptRecorder,
  makeReplay,
  parseReplay,
  type ReplayFile,
  type ReplayMeta,
  type ReplayMilestone,
} from '@slopwar/engine/replay.ts';

/** Simulation time per frame: with drawing, about 30 frames a second. A replay that asks for more runs slower instead of freezing the page. */
const BUDGET_MS = 28;

export class ReplaySession implements Session {
  game: Game;
  readonly localPlayer = -1;
  readonly online = false;
  speed = 1;
  paused = false;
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
  /** Where the running seek is heading: each frame simulates a slice of the way there, so the match is seen going by. */
  private goal: { tick: number; done: (arrived: boolean) => void } | null = null;
  /** Finds the milestones of a match that has none yet (a ranked one being played for the first time), up to `seen`. */
  private recorder: TranscriptRecorder | null;
  private seen = 0;

  private constructor(replay: ReplayFile, bots: SeatDrivers, sourceRef?: string) {
    this.replay = replay;
    this.sourceRef = sourceRef;
    this.log = replay.log;
    this.game = replayGame(replay, bots);
    this.recorder = replay.milestones ? null : new TranscriptRecorder();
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
    return this.replay.milestones ?? this.recorder?.milestones ?? [];
  }

  get turningPointTick(): number {
    if (this.replay.meta?.turningPointTick !== undefined) return this.replay.meta.turningPointTick;
    const hit = this.milestones.find((m) => m.kind === 'battle' || m.kind === 'base_lost');
    return hit ? Math.max(0, hit.tick - 200) : Math.floor(this.replay.ticks * 0.5);
  }

  issue(): void {}

  /**
   * Head for any tick; `update` gets there over the next frames. Going back starts over from tick 0.
   * Resolves true on arrival, false when another seek took its place.
   */
  async seek(targetTick: number): Promise<boolean> {
    const tick = Math.max(0, Math.min(this.replay.ticks, Math.floor(targetTick)));
    this.goal?.done(false);
    let goal!: NonNullable<ReplaySession['goal']>;
    const arrival = new Promise<boolean>((done) => (goal = this.goal = { tick, done }));
    this.acc = 0;
    this.events = [];
    if (tick < this.game.tick) {
      const spare = this.spare;
      this.spare = this.nextSpare();
      const bots = await spare;
      if (this.goal !== goal) {
        Object.values(bots).forEach((d) => d.dispose());
        return false;
      }
      disposeBots(this.game);
      this.game = replayGame(this.replay, bots);
      this.idx = 0;
    }
    return arrival;
  }

  /** The tick a running seek is heading for. */
  get heading(): number | null {
    return this.goal?.tick ?? null;
  }

  get status(): string {
    return !this.goal && this.game.tick >= this.replay.ticks ? 'Replay finished' : '';
  }

  private step(): void {
    const cmds: TickCommand[] = [];
    while (this.idx < this.log.length && this.log[this.idx][0] === this.game.tick) {
      const [, p, c] = this.log[this.idx++];
      cmds.push({ p, c });
    }
    const g = this.game;
    g.step(cmds);
    if (!this.recorder || g.tick <= this.seen) return;
    this.seen = g.tick;
    this.recorder.observe(g);
    if (!g.over && g.tick < this.replay.ticks) return;
    this.replay = {
      ...this.replay,
      ticks: g.tick,
      winners: g.winners,
      milestones: this.recorder.milestones,
      meta: { turningPointTick: this.recorder.turningPointTick(g.tick), summary: this.recorder.summary(g), ...this.replay.meta },
    };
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
    const drivers = await prepareSeatsFor(g.seats.map((p) => ({ name: p.name, race: p.race, color: p.color, team: p.team, bot: need.includes(p.index) ? bot : null })));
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
    const until = performance.now() + BUDGET_MS;
    const goal = this.goal;
    if (goal) {
      // still ahead of the goal: the game that starts over is on its way
      if (this.game.tick > goal.tick) return 0;
      while (this.game.tick < goal.tick && !this.game.over && performance.now() < until) this.step();
      if (this.game.tick < goal.tick && !this.game.over) return 0;
      this.goal = null;
      goal.done(true);
    }
    if (goal || this.paused || this.status) return 0;
    this.acc += dtMs * this.speed;
    while (this.acc >= TICK_MS && this.game.tick < this.replay.ticks) {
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
