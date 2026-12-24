// A practice match in the Editor. Its bot gets new code while it plays, and it goes to any of its moments:
// going back plays it as it went, with the code the bot had then, and from there on with the newest.

import { TICK_RATE } from '@slopwar/engine/constants.ts';
import { matchWinner, type BotSeat } from '@slopwar/engine/bot-bridge.ts';
import type { Game } from '@slopwar/engine/game.ts';
import { TranscriptRecorder, type ReplayMilestone } from '@slopwar/engine/replay.ts';
import type { BotFault } from '@slopwar/api';
import { botDebugger, type SourceSpan } from '@slopwar/sandbox/debug';
import type { SandboxedBot } from '@slopwar/sandbox/loader';
import type { buildForDebug, seatGame } from './content.ts';
import { SeekSession } from './seek.ts';
import { disposeBots } from './session.ts';

/** A match or a scene to play, watched or not. */
export interface Practice {
  /** Seats the match from its start, the same one every time. Your bot has seat 0. */
  seat: () => ReturnType<typeof seatGame>;
  /** Its longest. */
  minutes: number;
  /** Two armies set up by hand: seen whole, and still until someone presses Play. */
  scene?: true;
  /** What nobody's bot does, before every tick. */
  drive?: (g: Game) => void;
  /** Who won, when it is not for the game to say: a seat, -1 for a draw, null while they fight. */
  verdict?: (g: Game) => number | null;
}

export interface PracticeSetup extends Practice {
  /** The code your bot starts with. */
  source: string;
}

export const ticksIn = (p: Practice): number => Math.floor(p.minutes * 60 * TICK_RATE);

/** Plays one tick. True: that was the last one. */
export function advance(p: Practice, g: Game): boolean {
  p.drive?.(g);
  g.step([]);
  return g.over || g.tick >= ticksIn(p) || (p.verdict?.(g) ?? null) !== null;
}

/** Who won one that is over: a seat, or -1. */
export const winnerOf = (p: Practice, g: Game): number => (p.verdict ? p.verdict(g) ?? -1 : matchWinner(g));

interface Code {
  source: string;
  build: Awaited<ReturnType<typeof buildForDebug>>;
}

export interface PracticeEvents {
  /** The match starts over with a fresh bot. */
  onSeat: (seat: BotSeat) => void;
  /** The bot runs other code from now on. */
  onCode: () => void;
}

/** Until its end is known the timeline grows in steps of this many of its longest. */
const PAGES = 4;

export class PracticeSession extends SeekSession {
  readonly status = '';
  readonly setup: PracticeSetup;
  private on: PracticeEvents;
  private now!: { game: Game; seat: BotSeat; bot: SandboxedBot; debug: ReturnType<typeof botDebugger> };
  /** The code by the tick it went in, and how many of them the match has reached. */
  private codes: (Code & { tick: number })[] = [];
  private reached = 0;
  /** Played up to here at least once; its key moments and its end are known. */
  private seen = 0;
  private end: number | null = null;
  private recorder = new TranscriptRecorder();

  private constructor(setup: PracticeSetup, on: PracticeEvents) {
    super();
    this.setup = setup;
    this.on = on;
  }

  static async open(setup: PracticeSetup, on: PracticeEvents): Promise<PracticeSession> {
    const s = new PracticeSession(setup, on);
    s.take(await setup.seat());
    return s;
  }

  get game(): Game {
    return this.now.game;
  }
  get seat(): BotSeat {
    return this.now.seat;
  }
  get bot(): SandboxedBot {
    return this.now.bot;
  }
  get debug(): ReturnType<typeof botDebugger> {
    return this.now.debug;
  }
  get source(): string {
    return this.codes[this.reached - 1]?.source ?? this.setup.source;
  }
  /** Where the running code can stop; empty when it was built without stops. */
  get stops(): readonly SourceSpan[] {
    return this.codes[this.reached - 1]?.build.stops ?? [];
  }
  get milestones(): readonly ReplayMilestone[] {
    return this.recorder.milestones;
  }
  get over(): boolean {
    return this.end !== null && this.game.tick >= this.end;
  }
  get totalTicks(): number {
    const limit = ticksIn(this.setup);
    const page = limit / PAGES;
    return this.end ?? Math.min(limit, Math.ceil((this.seen + 1) / page) * page);
  }

  /** Puts code in the bot from this tick on. Code that fails to load changes nothing, and its faults come back. */
  install(code: Code): BotFault[] {
    const faults = this.debug.run(code.build);
    if (faults.length) return faults;
    const running = this.codes[this.reached - 1];
    // the same code built another way: nothing it did or will do changes
    if (running?.source === code.source) running.build = code.build;
    else {
      this.write(this.game.tick, code);
      this.reached = this.codes.length;
      this.on.onCode();
    }
    return [];
  }

  protected step(): void {
    const g = this.game;
    const last = advance(this.setup, g);
    this.runDue();
    if (g.tick <= this.seen) return;
    this.seen = g.tick;
    this.recorder.observe(g);
    if (last) this.end = g.tick;
  }

  protected async restart(tick: number, wanted: () => boolean): Promise<void> {
    const seated = await this.setup.seat();
    if (!wanted()) return disposeBots(seated.game);
    disposeBots(this.game);
    const newest = this.codes.at(-1);
    if (newest && newest.tick > tick) this.write(tick, newest);
    this.take(seated);
  }

  override dispose(): void {
    super.dispose();
    disposeBots(this.game);
  }

  private take({ game, bots }: Awaited<ReturnType<PracticeSetup['seat']>>): void {
    const bot = bots[0]!;
    this.now = { game, bot, seat: game.bots.find((b) => b.pi === 0)!, debug: botDebugger(bot) };
    this.reached = 0;
    this.on.onSeat(this.now.seat);
    this.runDue();
  }

  /** The code that went in on the tick the match is on. */
  private runDue(): void {
    while (this.codes[this.reached]?.tick === this.game.tick) {
      const code = this.codes[this.reached++]!;
      this.debug.run(code.build);
      this.on.onCode();
    }
  }

  /** Code goes in at `tick`: what came after it is no longer known. */
  private write(tick: number, code: Code): void {
    this.codes = [...this.codes.filter((c) => c.tick < tick), { ...code, tick }];
    this.end = null;
    if (this.seen <= tick) return;
    this.seen = tick;
    const { milestones } = this.recorder;
    this.recorder = new TranscriptRecorder();
    this.recorder.milestones = milestones.filter((m) => m.tick <= tick);
  }
}
