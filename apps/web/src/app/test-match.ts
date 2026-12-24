// A match of the Editor's Test tab, or of an agent over MCP: your race as it is right now, drafts
// included, flown by a bot, against another. Played to its end it gives what a coder needs to iterate:
// result, who is left, the bot's orders and faults, refused orders, the game's story and console.log lines.

import type { RaceDef } from '@slopwar/api';
import { MATCH_MINUTES } from '@slopwar/engine/constants.ts';
import { MAPS, loadMap } from '@slopwar/engine/map/maps.ts';
import type { Game } from '@slopwar/engine/game.ts';
import { armyOf, type Army } from '@slopwar/engine/duel.ts';
import { EventLog, Playback, TranscriptRecorder, makeReplay, type ReplayFile } from '@slopwar/engine/replay.ts';
import type { Command } from '@slopwar/engine/types.ts';
import { registerCheckedRace } from '@slopwar/sandbox/loader';
import type { MatchReport } from '@slopwar/mcp/protocol.ts';
import { fmtDur } from '../components/match.ts';
import { openReplay, seatGame } from '../net/content.ts';
import { advance, ticksIn, winnerOf, type Practice } from '../net/practice.ts';
import { BUILD } from '../net/builds.ts';

const seated = new Map<string, string>();
const DRAFT = '+draft';
/** A race under a private id, so its drafts never touch the real one; `+` keeps it out of race pickers. */
export function seatRace(race: RaceDef): string {
  const id = race.id + DRAFT;
  const json = JSON.stringify({ ...race, id });
  if (seated.get(id) !== json) {
    registerCheckedRace(JSON.parse(json) as RaceDef, race.name);
    seated.set(id, json);
  }
  return id;
}

/** A bot and the race it plays, drafts applied. */
export interface Contender {
  bot: string;
  race: RaceDef;
}

/** Maps a practice match can be played on: the 1v1 ones. */
export const DUEL_MAPS = MAPS.filter((m) => m.players === 2);

/** Two bots and where they meet. `map` or `seed` left out: a random one, so a bot isn't tuned to one match. */
export interface Pairing {
  you: Contender;
  vs: Contender;
  map?: string;
  seed?: number;
}

export function matchPractice({ you, vs, map = DUEL_MAPS[Math.floor(Math.random() * DUEL_MAPS.length)]!.id, seed = ((Math.random() * 0x7fffffff) | 0) || 7 }: Pairing): Practice {
  return {
    minutes: MATCH_MINUTES,
    seat: () =>
      seatGame({
        map: loadMap(map),
        seed,
        players: [
          { name: 'You', race: seatRace(you.race), color: 1, team: 0, bot: you.bot },
          { name: 'Rival', race: seatRace(vs.race), color: 0, team: 1, bot: vs.bot },
        ],
      }),
  };
}

/** Plays it to its end without drawing it. A scene has no replay: its armies were never commands. */
export async function playOut(p: Practice, onProgress: (f: number) => void): Promise<{ report: MatchReport; replay: ReplayFile | null }> {
  const { game: g } = await p.seat();
  const rec = new TranscriptRecorder();
  const seat = follow(g, 0);
  await runThrough(() => {
    const last = advance(p, g);
    rec.observe(g);
    seat.observe();
    onProgress(last ? 1 : g.tick / ticksIn(p));
    return last;
  });
  const winner = winnerOf(p, g);
  const report = seat.report(rec.summary(g, winner < 0 ? [] : [winner]), winner);
  const replay = p.scene ? null : makeReplay(g, g.setups, [], BUILD, { milestones: rec.milestones });
  for (const b of g.bots) b.driver.dispose();
  return { report, replay };
}

const SLICE = 240;
/** Calls `step` until it is done, with a breath for the page in between. Not a timer's: those crawl in a tab nobody looks at, where an agent's Editor often is. */
async function runThrough(step: () => boolean): Promise<void> {
  const { port1, port2 } = new MessageChannel();
  for (;;) {
    for (let i = 0; i < SLICE; i++) if (step()) return port1.close();
    await new Promise<void>((r) => {
      port1.onmessage = () => r();
      port2.postMessage(0);
    });
  }
}

/** The story keeps the latest lines, so an agent's reply stays small. */
const STORY_MAX = 300;

export const resultFor = (pi: number, winner: number): MatchReport['result'] => (winner < 0 ? 'draw' : winner === pi ? 'win' : 'loss');

/** An order's kind and what it is about: a unit or building to make, a research, an ability. */
export const orderKey = (c: Command): string => ('d' in c ? `${c.c} ${c.d}` : 'r' in c ? `${c.c} ${c.r}` : 'a' in c ? `${c.c} ${c.a}` : c.c);

/** Watches seat `pi` from the start of a game, for a report on what its bot did. */
function follow(g: Game, pi: number) {
  const log = new EventLog(pi);
  const seat = g.bots.find((b) => b.pi === pi);
  const orders: Record<string, number> = {};
  if (seat)
    seat.onOrders = (list) => {
      for (const c of list) {
        const key = orderKey(c).replace(DRAFT, '');
        orders[key] = (orders[key] ?? 0) + 1;
      }
    };
  const left = (mine: boolean): Army => {
    const army: Record<string, number> = {};
    for (const p of g.seats) {
      if ((p.index === pi) !== mine) continue;
      for (const e of armyOf(g, p.index)) {
        const id = (e.def.base ?? e.def.id).replace(DRAFT, '');
        army[id] = (army[id] ?? 0) + 1;
      }
    }
    return army;
  };
  return {
    observe: () => log.observe(g),
    report: (summary: string, winner: number): MatchReport => {
      const rejected = new Map<string, MatchReport['rejected'][number]>();
      for (const e of seat?.errors ?? []) {
        const r = rejected.get(e.code) ?? { code: e.code, count: 0, example: e.message, ...(e.hint ? { hint: e.hint } : {}) };
        r.count++;
        rejected.set(e.code, r);
      }
      const story = new Map<string, number>();
      for (const line of log.lines) story.set(line, (story.get(line) ?? 0) + 1);
      return {
        result: resultFor(pi, winner),
        map: g.map.id,
        seed: g.seed,
        time: fmtDur(g.time),
        summary,
        left: { you: left(true), enemy: left(false) },
        orders: Object.fromEntries(Object.entries(orders).sort((a, b) => b[1] - a[1])),
        story: [...story].slice(-STORY_MAX).map(([line, n]) => (n > 1 ? `${line} ×${n}` : line)),
        faults: (seat?.faults ?? []).slice(0, 10).map((f) => ({ tick: f.tick, code: f.code, message: f.message, ...(f.stack ? { stack: f.stack } : {}) })),
        rejected: [...rejected.values()].sort((a, b) => b.count - a.count),
        logs: (seat?.driver.logs ?? []).slice(-100),
      };
    },
  };
}

/** Replay a recorded match (a ranked one) and report on seat `pi`. Matches are deterministic, so the bot does exactly what it did then. */
export const replayReport = (replay: ReplayFile, pi: number, winner: number): Promise<MatchReport> =>
  openReplay(replay, async (bots, release) => {
    const play = new Playback(replay, bots);
    const { game: g } = play;
    const seat = follow(g, pi);
    await runThrough(() => {
      if (g.tick >= replay.ticks) return true;
      play.step();
      seat.observe();
      return false;
    });
    const same = replay.meta?.stateHash === undefined || replay.meta.stateHash === g.hash();
    const report = seat.report(`${replay.meta?.summary ?? ''}${same ? '' : ' (The game changed since this match: the replay may differ from what happened.)'}`.trim(), winner);
    play.dispose();
    release();
    return report;
  });
