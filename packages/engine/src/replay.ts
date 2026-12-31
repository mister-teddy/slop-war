// Replays: because the simulation is deterministic, a whole game is just its setup (bots and
// user races pinned by ref) plus the human command log. Bots are re-run, not recorded.
// `simulateReplay` re-runs one headlessly; the web client plays them back with speed control,
// turning-point scrubbing, and mid-replay Take Control.

import { byline, parseRef } from '@slopwar/api';
import { BotSeat } from './bot-bridge.ts';
import { TICK_RATE } from './constants.ts';
import { ABILITY_DEFS, DEFS, RESEARCH_DEFS } from './data/index.ts';
import { Game, type SeatDrivers } from './game.ts';
import { loadMap } from './map/maps.ts';
import { raceOf, type PlayerSetup } from './player.ts';
import type { Command, TickCommand } from './types.ts';

export const REPLAY_VERSION = 2;
export const ENGINE_VERSION = '0.2.0';

/** Deterministic 64-bit FNV-1a hex digest for pinning race/unit/bot source content in matches. */
export function hashContent(content: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < content.length; i++) {
    const ch = content.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch ^ ((i & 0xff) + 1);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

export interface SeatIdentity {
  seat: number;
  name: string;
  race: string;
  raceHash?: string;
  botId?: string;
  botHash?: string;
  /** SW7xxx sandbox faults encountered during the match. */
  faults?: number;
  /** SW8xxx command rejections delivered in ctx.lastErrors. */
  rejectedCommands?: number;
  forfeited?: boolean;
}

export interface ReplayMilestone {
  tick: number;
  /** elapsed seconds */
  time: number;
  kind: 'expand' | 'tech' | 'battle' | 'base_lost' | 'gg';
  /** player index, or -1 for neutral/mutual events */
  player: number;
  text: string;
  x?: number;
  y?: number;
}

export interface ReplayMeta {
  matchId?: string;
  engineVersion?: string;
  /** Content-addressed identity pinning race & bot hashes per seat. */
  seats?: SeatIdentity[];
  /** Deterministic final state hash of the match. */
  stateHash?: number;
  /** tick right before the decisive clash (ideal for "Take Control") */
  turningPointTick?: number;
  summary?: string;
  /** The match a timeline branched from. */
  forkedFrom?: string;
}

/** A person takes a seat mid-match: its bot stops at `tick`, and `standIns` (bot refs by seat) drive the seats other people had. */
export interface Takeover {
  tick: number;
  seat: number;
  standIns: Readonly<Record<number, string>>;
  /** The seat's bot plays on instead, and the person commands only the units they `take`. */
  shared?: true;
}

/** What a match played by a person needs to run again. */
interface Played {
  seed: number;
  log: [number, number, Command][];
  ticks: number;
}

/**
 * A match waiting in `ledger:queue/matches/<id>.json` for the daily job to play it, written by the API's
 * submitMatch. A ranked match is seeded from its id so the browser can show it before the job plays it.
 */
export type QueuedMatch = { by: string; map: string; players: PlayerSetup[] } & (
  | { kind: 'ranked' }
  | ({ kind: 'skirmish' } & Played)
  | ({ kind: 'timeline'; takeovers: Takeover[] } & Played)
);
/**
 * Ranked: two players' bots on the ladder. Skirmish: a player against bots, recorded from the browser.
 * Timeline: a recorded match that a player took over partway and played to another end.
 */
export type MatchKind = QueuedMatch['kind'];

export interface LedgerSide {
  handle: string;
  /** null for a person */
  bot: string | null;
  name: string;
  race: string;
  /** Handle of the person who played some of its units (a shared takeover). */
  with?: string;
}

/** Who to name under a side: the bot's author and whoever played along, or the person. */
export const authorOf = (s: LedgerSide): string => [s.bot ? byline('bots', parseRef(s.bot)!) : `@${s.handle}`, ...(s.with ? [`@${s.with}`] : [])].join(' + ');

/** Who ends up in each seat: a takeover puts the person in one, alone or with its bot, and its stand-ins in those other people had. */
export function sidesOf(q: QueuedMatch): LedgerSide[] {
  const bots = q.players.map((p) => p.bot ?? null);
  const takeovers = q.kind === 'timeline' ? q.takeovers : [];
  for (const t of takeovers) {
    for (const [i, bot] of bots.entries()) bots[i] = i === t.seat && !t.shared ? null : (t.standIns[i] ?? bot);
  }
  const last = takeovers.at(-1);
  return q.players.map((p, i) => ({
    handle: bots[i] ? parseRef(bots[i])!.owner : q.by,
    bot: bots[i]!,
    name: p.name,
    race: raceOf(p),
    ...(last?.shared && last.seat === i ? { with: q.by } : {}),
  }));
}

/** Whether a match changes Elo: your own two bots would only hand it to each other. */
export const isForElo = (kind: MatchKind, players: readonly LedgerSide[]): boolean => kind === 'ranked' && players[0]!.handle !== players[1]!.handle;

/** A played match in `ledger:matches/index.json`, written by the daily job and listed in History. */
export interface LedgerMatch {
  id: string;
  kind: MatchKind;
  /** the job paired it, nobody challenged */
  auto?: true;
  date: string;
  map: string;
  durationSec: number;
  players: LedgerSide[];
  /** index into players, -1 = draw */
  winner: number;
  /** ranked only: what players[0] gained and players[1] lost */
  eloDelta?: number;
  /** timeline only: when the person took over */
  takeoverSec?: number;
  summary: string;
  milestones: ReplayMilestone[];
  turningPointTick: number;
  replayUrl: string;
}

export function matchSeed(id: string): number {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) % 0x7fffffff || 7;
}

export interface ReplayFile {
  format: 'slop-wars-replay';
  version: number;
  gameVersion: string;
  date: string;
  map: string;
  seed: number;
  players: PlayerSetup[];
  /** [tick, player, command] */
  log: [number, number, Command][];
  takeovers?: Takeover[];
  ticks: number;
  winners: number[];
  meta?: ReplayMeta;
  milestones?: ReplayMilestone[];
}

export function makeReplay(
  game: Game,
  players: PlayerSetup[],
  log: [number, number, Command][],
  gameVersion: string,
  extra?: Pick<ReplayFile, 'takeovers' | 'meta' | 'milestones'>,
): ReplayFile {
  const r: ReplayFile = {
    format: 'slop-wars-replay',
    version: REPLAY_VERSION,
    gameVersion,
    date: new Date().toISOString(),
    map: game.map.id,
    seed: game.seed,
    players,
    log,
    ticks: game.tick,
    winners: game.winners,
  };
  if (extra?.takeovers?.length) r.takeovers = extra.takeovers;
  if (extra?.meta) r.meta = extra.meta;
  if (extra?.milestones?.length) r.milestones = extra.milestones;
  return r;
}

export function parseReplay(text: string): ReplayFile {
  const r = JSON.parse(text) as ReplayFile;
  if (r.format !== 'slop-wars-replay' || !Array.isArray(r.log) || !Array.isArray(r.players)) throw new Error('Not a Slop War replay file');
  if (r.version > REPLAY_VERSION) throw new Error('This replay was made with a newer version of the game');
  if (r.version < REPLAY_VERSION) throw new Error('This replay was made with an older version of the game');
  return r;
}

export type BotSeats = readonly Pick<PlayerSetup, 'raceRef' | 'bot'>[];

/** The seats a takeover starts bots in. */
export const standInSeats = (players: BotSeats, t: Takeover): BotSeats => players.map((_, i) => ({ bot: t.standIns[i] ?? null }));

/** Every group of seats a match starts bots in: the opening one, then each takeover's stand-ins. */
export const castsOf = (r: { players: BotSeats; takeovers?: Takeover[] }): BotSeats[] => [r.players, ...(r.takeovers ?? []).map((t) => standInSeats(r.players, t))];

/** Plays a match from its record: the bots re-run, and the commands and takeovers land on their ticks. */
export class Playback {
  readonly game: Game;
  private record: Pick<ReplayFile, 'log' | 'takeovers'>;
  private drivers: readonly SeatDrivers[];
  private logged = 0;
  private taken = 0;

  /** `drivers`: fresh ones for each group of castsOf(). */
  constructor(r: Pick<ReplayFile, 'map' | 'seed' | 'players' | 'log' | 'takeovers'>, drivers: readonly SeatDrivers[]) {
    this.record = r;
    this.drivers = drivers;
    this.game = new Game({ map: loadMap(r.map), players: r.players, seed: r.seed, bots: drivers[0] ?? {} });
  }

  step(): void {
    const { game: g, record: { log, takeovers = [] } } = this;
    while (takeovers[this.taken]?.tick === g.tick) takeControlOfSeat(g, takeovers[this.taken]!, this.drivers[++this.taken]);
    const cmds: TickCommand[] = [];
    while (log[this.logged]?.[0] === g.tick) {
      const [, p, c] = log[this.logged++]!;
      cmds.push({ p, c });
    }
    g.step(cmds);
  }

  dispose(): void {
    disposeDrivers(this.drivers);
  }
}

export const disposeDrivers = (casts: readonly SeatDrivers[]): void => casts.forEach((c) => Object.values(c).forEach((d) => d.dispose()));

/** Re-simulate a whole replay headlessly; returns the final game. */
export function simulateReplay(r: ReplayFile, drivers: readonly SeatDrivers[], ticks = r.ticks, onTick?: (g: Game) => void): Game {
  const play = new Playback(r, drivers);
  while (play.game.tick < ticks) {
    play.step();
    onTick?.(play.game);
  }
  return play.game;
}

/** Living seats that no bot drives (human seats of a replay), but for the one a person is about to play `alone`. */
export function seatsNeedingBots(game: Game, alone: number | null): number[] {
  return game.seats.filter((p) => p.index !== alone && !p.defeated && !game.bots.some((b) => b.pi === p.index)).map((p) => p.index);
}

/**
 * Hand `seat` to a person during a match. Its bot stops, unless the two share it; the other bots
 * keep running, and the takeover's stand-ins drive the seats that seatsNeedingBots() names, so
 * opponents react to the player's new commands.
 */
export function takeControlOfSeat(game: Game, { seat, standIns, shared }: Omit<Takeover, 'tick'>, drivers: SeatDrivers = {}): void {
  const me = game.players[seat];
  if (!me) throw new Error(`Invalid seat ${seat}`);
  // variants of an earlier takeover go back to their bots
  for (const e of game.entities) e.takenBy = null;
  if (!shared) {
    for (const b of game.bots) if (b.pi === seat) b.driver.dispose();
    game.bots = game.bots.filter((b) => b.pi !== seat);
    me.bot = null;
  }
  for (const pi of seatsNeedingBots(game, shared ? null : seat)) {
    const driver = drivers[pi];
    if (!driver) continue;
    game.players[pi]!.bot = standIns[pi]!;
    game.bots.push(new BotSeat(game, pi, driver));
  }
  game.bots.sort((a, b) => a.pi - b.pi);
}

interface DeathSample {
  tick: number;
  owner: number;
  val: number;
  x: number;
  y: number;
}

/** Every gameplay event of a match as one timed line, from `owner`'s side: "2:06 enemy Teddy Crab died (by you: Archerfish Lancer)". */
export class EventLog {
  lines: string[] = [];
  private owner: number;
  constructor(owner: number) {
    this.owner = owner;
  }

  observe(g: Game): void {
    const sec = Math.floor(g.tick / TICK_RATE);
    const at = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    const who = (p: number) => (p === this.owner ? 'you' : p < 0 ? 'neutral' : 'enemy');
    const def = (id: string) => DEFS[id]?.name ?? id;
    for (const ev of g.events) {
      const line =
        ev.k === 'placed' ? `${who(ev.owner)} placed ${def(ev.def)}`
        : ev.k === 'built' ? `${who(ev.owner)} built ${def(ev.def)}`
        : ev.k === 'trained' ? `${who(ev.owner)} trained ${def(ev.def)}`
        : ev.k === 'researched' ? `${who(ev.owner)} researched ${RESEARCH_DEFS[ev.id]?.name ?? ev.id} ${ev.level}`
        : ev.k === 'ability' ? `${who(ev.owner)} cast ${ABILITY_DEFS[ev.ab]?.name ?? ev.ab}`
        : ev.k === 'death' && ev.owner >= 0 ? `${who(ev.owner)} ${def(ev.def)} died${ev.by ? ` (by ${who(ev.by.owner)}: ${def(ev.by.def)})` : ''}`
        : ev.k === 'defeat' ? `${who(ev.player)} defeated`
        : null;
      if (line) this.lines.push(`${at} ${line}`);
    }
  }
}

/**
 * Deterministically extracts turning points and a play-by-play transcript from
 * `game.events` while a match is simulated.
 */
export class TranscriptRecorder {
  milestones: ReplayMilestone[] = [];
  private seenTech = new Set<string>();
  private deaths: DeathSample[] = [];
  private lastBattleTick = -TICK_RATE * 60;
  private peakClashVal = 0;
  private peakClashTick = 0;

  observe(g: Game): void {
    const t = g.tick;
    const sec = Math.floor(t / TICK_RATE);
    for (const ev of g.events) {
      if (ev.k === 'built') {
        const d = DEFS[ev.def];
        const p = g.players[ev.owner];
        if (!d || !p) continue;
        if (d.townHall) {
          this.milestones.push({ tick: t, time: sec, kind: 'expand', player: ev.owner, text: `${p.name} expanded (${d.name})`, x: ev.x, y: ev.y });
        } else if (d.requires?.length && !d.provides && !d.weapons) {
          const key = `${ev.owner}:${d.id}`;
          if (!this.seenTech.has(key)) {
            this.seenTech.add(key);
            this.milestones.push({ tick: t, time: sec, kind: 'tech', player: ev.owner, text: `${p.name} teched to ${d.name}`, x: ev.x, y: ev.y });
          }
        }
      } else if (ev.k === 'death' && ev.owner >= 0) {
        const d = DEFS[ev.def];
        const p = g.players[ev.owner];
        if (!d || !p) continue;
        const val = d.cost.m + d.cost.g * 1.5;
        if (d.townHall) {
          this.milestones.push({ tick: t, time: sec, kind: 'base_lost', player: ev.owner, text: `${p.name} lost a ${d.name}`, x: ev.x, y: ev.y });
          if (val + 500 > this.peakClashVal) {
            this.peakClashVal = val + 500;
            this.peakClashTick = t;
          }
        } else if (val > 0 && !p.wild && ev.by && !g.players[ev.by.owner]?.wild) {
          this.deaths.push({ tick: t, owner: ev.owner, val, x: ev.x, y: ev.y });
        }
      } else if (ev.k === 'defeat') {
        const p = g.players[ev.player];
        if (p) this.milestones.push({ tick: t, time: sec, kind: 'gg', player: ev.player, text: `${p.name} was defeated` });
      }
    }

    // Prune death samples outside the 15s sliding window
    const cutoff = t - TICK_RATE * 15;
    while (this.deaths.length && this.deaths[0]!.tick < cutoff) this.deaths.shift();

    if (this.deaths.length >= 4 && t - this.lastBattleTick >= TICK_RATE * 35) {
      let total = 0;
      const lossByPlayer: Record<number, number> = {};
      for (const s of this.deaths) {
        total += s.val;
        lossByPlayer[s.owner] = (lossByPlayer[s.owner] ?? 0) + s.val;
      }
      if (total >= 480) {
        this.lastBattleTick = t;
        const entries = Object.entries(lossByPlayer).sort((a, b) => b[1] - a[1]);
        const biggestLoser = Number(entries[0]![0]);
        const loserName = g.players[biggestLoser]?.name ?? 'Forces';
        const { x, y } = this.deaths.at(-1)!;
        this.milestones.push({
          tick: t,
          time: sec,
          kind: 'battle',
          player: biggestLoser,
          text: `Major clash: ${loserName} lost ~${Math.round(lossByPlayer[biggestLoser]!)} value`,
          x,
          y,
        });
        if (total > this.peakClashVal) {
          this.peakClashVal = total;
          this.peakClashTick = t;
        }
      }
    }
  }

  /** Ideal tick to jump in and Take Control (~10s before the decisive clash). */
  turningPointTick(totalTicks: number): number {
    if (this.peakClashTick > TICK_RATE * 20) return Math.max(TICK_RATE * 10, this.peakClashTick - TICK_RATE * 12);
    const battle = this.milestones.find((m) => m.kind === 'battle' || m.kind === 'base_lost');
    if (battle) return Math.max(TICK_RATE * 10, battle.tick - TICK_RATE * 12);
    return Math.max(0, Math.floor(totalTicks * 0.55));
  }

  /** `won`: who, when it was decided before or without the game's own end. */
  summary(g: Game, won: readonly number[] = g.winners): string {
    const winners = won.map((i) => g.players[i]?.name).filter(Boolean).join(', ');
    if (!winners) return `Draw after ${fmtSec(g.time)}.`;
    const key = this.milestones.find((m) => m.kind === 'base_lost') ?? this.milestones.filter((m) => m.kind === 'battle').at(-1);
    return `${winners} won in ${fmtSec(g.time)}.${key ? ` Turning point at ${fmtSec(key.time)}: ${key.text}.` : ''}`;
  }
}

function fmtSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = String(Math.floor(sec % 60)).padStart(2, '0');
  return `${m}:${s}`;
}
