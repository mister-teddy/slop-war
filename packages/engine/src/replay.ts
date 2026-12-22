// Replays: because the simulation is deterministic, a whole game is just its setup (bots and
// user races pinned by ref) plus the human command log. Bots are re-run, not recorded.
// `simulateReplay` re-runs one headlessly; the web client plays them back with speed control,
// turning-point scrubbing, and mid-replay Take Control.

import { BotSeat } from './bot-bridge.ts';
import { TICK_RATE } from './constants.ts';
import { ABILITY_DEFS, DEFS, RESEARCH_DEFS } from './data/index.ts';
import { Game, type SeatDrivers } from './game.ts';
import { loadMap } from './map/maps.ts';
import type { PlayerSetup } from './player.ts';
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
  forkedFrom?: string;
  forkedAtTick?: number;
}

/** Ranked: two players' bots on the ladder. Skirmish: a player against bots, recorded from the browser. */
export type MatchKind = 'ranked' | 'skirmish';

/**
 * A match waiting in `ledger:queue/matches/<id>.json` for the daily job to play it, written by the API's
 * submitMatch. A ranked match is seeded from its id so the browser can show it before the job plays it.
 */
export type QueuedMatch = { by: string; map: string; players: PlayerSetup[] } & (
  | { kind: 'ranked' }
  | { kind: 'skirmish'; seed: number; log: [number, number, Command][]; ticks: number }
);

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
  extra?: { meta?: ReplayMeta; milestones?: ReplayMilestone[] },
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

/** Build the game a replay starts from; `bots` are fresh drivers for the seats' pinned bots. */
export function replayGame(r: ReplayFile, bots: SeatDrivers): Game {
  return new Game({ map: loadMap(r.map), players: r.players, seed: r.seed, bots });
}

/** Re-simulate a whole replay headlessly; returns the final game. */
export function simulateReplay(r: ReplayFile, bots: SeatDrivers, ticks = r.ticks, onTick?: (g: Game) => void): Game {
  const g = replayGame(r, bots);
  let idx = 0;
  while (g.tick < ticks) {
    const cmds: TickCommand[] = [];
    while (idx < r.log.length && r.log[idx]![0] === g.tick) {
      const [, p, c] = r.log[idx++]!;
      cmds.push({ p, c });
    }
    g.step(cmds);
    onTick?.(g);
  }
  return g;
}

/** Living seats other than `seat` that no bot drives (human seats of a replay). */
export function seatsNeedingBots(game: Game, seat: number): number[] {
  return game.players.filter((p) => p.index !== seat && !p.defeated && !game.bots.some((b) => b.pi === p.index)).map((p) => p.index);
}

/**
 * Hand live human control of `seat` during an in-progress replay/game. Its bot stops; the
 * other bots keep running. `stand-ins` (`bot` ref and driver) take over the seats that
 * seatsNeedingBots() names, so opponents react to the player's new commands.
 */
export function takeControlOfSeat(game: Game, seat: number, standIns: Readonly<Record<number, { bot: string; driver: BotSeat['driver'] }>> = {}): void {
  const me = game.players[seat];
  if (!me) throw new Error(`Invalid seat ${seat}`);
  game.bots = game.bots.filter((b) => b.pi !== seat);
  me.bot = null;
  for (const pi of seatsNeedingBots(game, seat)) {
    const s = standIns[pi];
    if (!s) continue;
    game.players[pi]!.bot = s.bot;
    game.bots.push(new BotSeat(game, pi, s.driver));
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
          this.milestones.push({ tick: t, time: sec, kind: 'base_lost', player: ev.owner, text: `${p.name} lost a ${d.name}!`, x: ev.x, y: ev.y });
          if (val + 500 > this.peakClashVal) {
            this.peakClashVal = val + 500;
            this.peakClashTick = t;
          }
        } else if (val > 0) {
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
      let sx = 0;
      let sy = 0;
      for (const s of this.deaths) {
        total += s.val;
        lossByPlayer[s.owner] = (lossByPlayer[s.owner] ?? 0) + s.val;
        sx += s.x;
        sy += s.y;
      }
      if (total >= 480) {
        this.lastBattleTick = t;
        const entries = Object.entries(lossByPlayer).sort((a, b) => b[1] - a[1]);
        const biggestLoser = Number(entries[0]![0]);
        const loserName = g.players[biggestLoser]?.name ?? 'Forces';
        const cx = sx / this.deaths.length;
        const cy = sy / this.deaths.length;
        this.milestones.push({
          tick: t,
          time: sec,
          kind: 'battle',
          player: biggestLoser,
          text: `Major clash — ${loserName} lost ~${Math.round(lossByPlayer[biggestLoser]!)} value`,
          x: cx,
          y: cy,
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

  summary(g: Game): string {
    const winners = g.winners.map((i) => g.players[i]?.name).filter(Boolean).join(', ');
    const mins = Math.floor(g.time / 60);
    const secs = String(Math.floor(g.time % 60)).padStart(2, '0');
    const dur = `${mins}m${secs}s`;
    if (!winners) return `Match ended in a draw after ${dur}.`;
    const key = this.milestones.find((m) => m.kind === 'base_lost') ?? this.milestones.filter((m) => m.kind === 'battle').at(-1);
    return key ? `${winners} won in ${dur} — decisive moment at ${fmtSec(key.time)}: ${key.text}.` : `${winners} won in ${dur}.`;
  }
}

function fmtSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = String(Math.floor(sec % 60)).padStart(2, '0');
  return `${m}:${s}`;
}
