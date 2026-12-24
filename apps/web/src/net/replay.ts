// Replay playback. The replay format lives in the engine (a replay is the setup, with its bots
// pinned by ref, plus the human command log); ReplaySession re-simulates it with full vision,
// speed control, deterministic timeline seeking, and mid-replay Take Control.

import type { Game, SeatDrivers } from '@slopwar/engine/game.ts';
import { Playback, TranscriptRecorder, disposeDrivers, makeReplay, seatsNeedingBots, standInSeats, takeControlOfSeat, type ReplayFile, type ReplayMilestone, type Takeover } from '@slopwar/engine/replay.ts';
import { BUILD } from './builds.ts';
import { defaultBotRef, openReplay, prepareReplay, prepareSeatsFor } from './content.ts';
import { SeekSession } from './seek.ts';
import { LocalSession, type Session } from './session.ts';

export {
  REPLAY_VERSION,
  TranscriptRecorder,
  parseReplay,
  type ReplayFile,
  type ReplayMeta,
  type ReplayMilestone,
} from '@slopwar/engine/replay.ts';

export class ReplaySession extends SeekSession {
  private playback: Playback;
  replay: ReplayFile;
  /** Optional source URL or match id (for share links & preserving across OAuth redirect). */
  sourceRef?: string;
  /** Fresh bot drivers for the next rewind (bots keep state, so a rewind needs new ones). */
  private spare: Promise<SeatDrivers[]>;
  private handedOver = false;
  private readonly release: () => void;
  /** Finds the milestones of a match that has none yet (a ranked one being played for the first time), up to `seen`. */
  private recorder: TranscriptRecorder | null;
  private seen = 0;

  private constructor(replay: ReplayFile, bots: SeatDrivers[], release: () => void, sourceRef?: string) {
    super();
    this.replay = replay;
    this.release = release;
    this.sourceRef = sourceRef;
    this.log = replay.log;
    this.playback = new Playback(replay, bots);
    this.recorder = replay.milestones ? null : new TranscriptRecorder();
    this.spare = this.nextSpare();
  }

  private nextSpare(): Promise<SeatDrivers[]> {
    const p = prepareReplay(this.replay);
    p.catch(() => {});
    return p;
  }

  /** Load the replay's pinned races and bots, then build its first frame. */
  static open(replay: ReplayFile, sourceRef?: string): Promise<ReplaySession> {
    return openReplay(replay, (bots, release) => new ReplaySession(replay, bots, release, sourceRef));
  }

  get game(): Game {
    return this.playback.game;
  }

  get totalTicks(): number {
    return this.replay.ticks;
  }

  /** What a link to this replay names, unless it is only here. */
  get ref(): string | undefined {
    return this.replay.meta?.matchId ?? this.sourceRef;
  }

  get milestones(): ReplayMilestone[] {
    return this.replay.milestones ?? this.recorder?.milestones ?? [];
  }

  get turningPointTick(): number {
    if (this.replay.meta?.turningPointTick !== undefined) return this.replay.meta.turningPointTick;
    const hit = this.milestones.find((m) => m.kind === 'battle' || m.kind === 'base_lost');
    return hit ? Math.max(0, hit.tick - 200) : Math.floor(this.replay.ticks * 0.5);
  }

  protected async restart(_tick: number, wanted: () => boolean): Promise<void> {
    const spare = this.spare;
    this.spare = this.nextSpare();
    const bots = await spare;
    if (!wanted()) return disposeDrivers(bots);
    this.playback.dispose();
    this.playback = new Playback(this.replay, bots);
  }

  get over(): boolean {
    return this.game.over || this.game.tick >= this.replay.ticks;
  }

  get status(): string {
    return this.heading === null && this.over ? 'Replay finished' : '';
  }

  protected step(): void {
    this.playback.step();
    const g = this.game;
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
   * commands `seat`, or with `units` only those of it and its bot the rest: the other bots keep
   * running and the house default bot stands in for the other human seats.
   */
  async takeControl(seat: number, units?: number[]): Promise<LocalSession> {
    const g = this.game;
    const bot = defaultBotRef();
    const standIns = bot ? Object.fromEntries(seatsNeedingBots(g, units ? null : seat).map((pi) => [pi, bot])) : {};
    const takeover: Takeover = { tick: g.tick, seat, standIns, ...(units ? { shared: true } : {}) };
    takeControlOfSeat(g, takeover, await prepareSeatsFor(standInSeats(g.setups, takeover)));
    this.handedOver = true;
    const live = new LocalSession(g, seat, this.log.filter(([t]) => t < g.tick), {
      from: this.ref,
      takeovers: [...(this.replay.takeovers ?? []).filter((t) => t.tick < g.tick), takeover],
    }, this.release);
    if (units) live.issue({ c: 'take', ids: units });
    return live;
  }

  override dispose(): void {
    super.dispose();
    if (!this.handedOver) {
      this.playback.dispose();
      this.release();
    }
    this.spare.then(disposeDrivers, () => {});
  }
}

/** The replay of a game as it was played here. */
export const recordingOf = ({ game, log, timeline }: Session): ReplayFile =>
  makeReplay(game, game.setups, log, BUILD, timeline && { takeovers: timeline.takeovers, meta: { forkedFrom: timeline.from } });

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
