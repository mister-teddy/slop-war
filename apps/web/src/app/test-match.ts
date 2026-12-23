// A practice match from the Editor (or an agent over MCP): your race as it is right now, drafts
// included, flown by a bot, against a house bot. Returns what a coder needs to iterate:
// result, the game's story, bot faults, rejected commands and console.log lines.

import type { RaceDef } from '@slopwar/api';
import { MATCH_MINUTES, TICK_RATE } from '@slopwar/engine/constants.ts';
import { MAPS, loadMap } from '@slopwar/engine/map/maps.ts';
import type { Game } from '@slopwar/engine/game.ts';
import { EventLog, TranscriptRecorder, makeReplay, simulateReplay, type ReplayFile } from '@slopwar/engine/replay.ts';
import { registerCheckedRace } from '@slopwar/sandbox/loader';
import type { MatchReport } from '@slopwar/mcp/protocol.ts';
import { prepareSeatsFor, startGame } from '../net/content.ts';
import { BUILD } from '../net/builds.ts';


const seated = new Map<string, string>();
/** A race under a private id, so its drafts never touch the real one; `+` keeps it out of race pickers. */
function seatRace(race: RaceDef): string {
  const id = `${race.id}+draft`;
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

/** `map` left out: a random 1v1 map, so a bot isn't tuned to one map. */
export async function testMatch(o: {
  you: Contender;
  vs: Contender;
  map?: string;
  minutes?: number;
  onProgress?: (f: number) => void;
}): Promise<{ report: MatchReport; replay: ReplayFile }> {
  const map = o.map ?? DUEL_MAPS[Math.floor(Math.random() * DUEL_MAPS.length)]!.id;
  const seed = ((Math.random() * 0x7fffffff) | 0) || 7;
  const g = await startGame({
    map: loadMap(map),
    seed,
    players: [
      { name: 'You', race: seatRace(o.you.race), color: 1, team: 0, bot: o.you.bot },
      { name: 'Rival', race: seatRace(o.vs.race), color: 0, team: 1, bot: o.vs.bot },
    ],
  });
  const rec = new TranscriptRecorder();
  const log = new EventLog(0);
  const maxTicks = Math.floor((o.minutes ?? MATCH_MINUTES) * 60 * TICK_RATE);
  while (g.tick < maxTicks && !g.over) {
    const end = Math.min(maxTicks, g.tick + 240);
    while (g.tick < end && !g.over) {
      g.step([]);
      rec.observe(g);
      log.observe(g);
    }
    o.onProgress?.(g.over ? 1 : g.tick / maxTicks);
    await new Promise<void>((r) => setTimeout(r, 0));
  }
  const report = reportOf(g, 0, rec.summary(g), log.lines);
  const replay = makeReplay(g, g.setups, [], BUILD, { milestones: rec.milestones });
  for (const b of g.bots) b.driver.dispose();
  return { report, replay };
}

/** What one seat's bot did in a finished game. */
/** The story keeps the latest lines, so an agent's reply stays small. */
const STORY_MAX = 300;

function reportOf(g: Game, pi: number, summary: string, story: readonly string[], winner = g.winners.length === 1 ? g.winners[0]! : -1): MatchReport {
  const seat = g.bots.find((b) => b.pi === pi);
  const rejected = new Map<string, MatchReport['rejected'][number]>();
  for (const e of seat?.errors ?? []) {
    const r = rejected.get(e.code) ?? { code: e.code, count: 0, example: e.message, ...(e.hint ? { hint: e.hint } : {}) };
    r.count++;
    rejected.set(e.code, r);
  }
  return {
    result: winner < 0 ? 'draw' : winner === pi ? 'win' : 'loss',
    map: g.map.id,
    minutes: Math.round((g.time / 60) * 10) / 10,
    summary,
    story: story.slice(-STORY_MAX),
    faults: (seat?.faults ?? []).slice(0, 10).map((f) => ({ tick: f.tick, code: f.code, message: f.message, ...(f.stack ? { stack: f.stack } : {}) })),
    rejected: [...rejected.values()].sort((a, b) => b.count - a.count),
    logs: (seat?.driver.logs ?? []).slice(-100),
  };
}

/** Replay a recorded match (a ranked one) and report on seat `pi`. Matches are deterministic, so the bot does exactly what it did then. */
export async function replayReport(replay: ReplayFile, pi: number, winner: number): Promise<MatchReport> {
  const bots = await prepareSeatsFor(replay.players);
  const log = new EventLog(pi);
  const g = simulateReplay(replay, bots, replay.ticks, (s) => log.observe(s));
  for (const b of g.bots) b.driver.dispose();
  const same = replay.meta?.stateHash === undefined || replay.meta.stateHash === g.hash();
  const summary = `${replay.meta?.summary ?? ''}${same ? '' : ' (The game changed since this match: the replay may differ from what happened.)'}`.trim();
  return reportOf(g, pi, summary, log.lines, winner);
}
