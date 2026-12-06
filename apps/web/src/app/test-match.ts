// A practice match from the Editor (or an agent over MCP): your race as it is right now, drafts
// included, flown by a bot, against a house bot. Returns what a coder needs to iterate:
// result, the game's story, bot faults, rejected commands and console.log lines.

import type { RaceDef } from '@slopwar/api';
import { MATCH_MINUTES, TICK_RATE } from '@slopwar/engine/constants.ts';
import { MAPS, loadMap } from '@slopwar/engine/map/maps.ts';
import type { Game } from '@slopwar/engine/game.ts';
import { TranscriptRecorder, makeReplay, simulateReplay, type ReplayFile, type ReplayMilestone } from '@slopwar/engine/replay.ts';
import { registerCheckedRace } from '@slopwar/sandbox/loader';
import type { MatchReport } from '@slopwar/mcp/protocol.ts';
import { prepareSeatsFor, startGame } from '../net/content.ts';


const seated = new Map<string, string>();
/** A race under a private id, so its drafts never touch the real one. */
function seatRace(race: RaceDef): string {
  const id = `draft-${race.id}`;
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

export async function testMatch(o: {
  you: Contender;
  vs: Contender;
  map?: string;
  minutes?: number;
  onProgress?: (f: number) => void;
}): Promise<{ report: MatchReport; replay: ReplayFile }> {
  const map = o.map ?? MAPS[0]!.id;
  const seed = ((Math.random() * 0x7fffffff) | 0) || 7;
  const g = await startGame({
    map: loadMap(map),
    seed,
    players: [
      { name: 'You', race: seatRace(o.you.race), color: 1, team: 0, bot: o.you.bot },
      { name: 'Them', race: seatRace(o.vs.race), color: 0, team: 1, bot: o.vs.bot },
    ],
  });
  const rec = new TranscriptRecorder();
  const maxTicks = Math.floor((o.minutes ?? MATCH_MINUTES) * 60 * TICK_RATE);
  while (g.tick < maxTicks && !g.over) {
    const end = Math.min(maxTicks, g.tick + 240);
    while (g.tick < end && !g.over) {
      g.step([]);
      rec.observe(g);
    }
    o.onProgress?.(g.over ? 1 : g.tick / maxTicks);
    await new Promise<void>((r) => setTimeout(r, 0));
  }
  const report = reportOf(g, 0, rec.summary(g), rec.milestones);
  const replay = makeReplay(g, g.setups, [], 'editor', { milestones: rec.milestones });
  for (const b of g.bots) b.driver.dispose();
  return { report, replay };
}

/** What one seat's bot did in a finished game. */
function reportOf(g: Game, pi: number, summary: string, milestones: readonly ReplayMilestone[], winner = g.winners.length === 1 ? g.winners[0]! : -1): MatchReport {
  const seat = g.bots.find((b) => b.pi === pi);
  const rejected = new Map<string, MatchReport['rejected'][number]>();
  for (const e of seat?.errors ?? []) {
    const r = rejected.get(e.code) ?? { code: e.code, count: 0, example: e.message, ...(e.hint ? { hint: e.hint } : {}) };
    r.count++;
    rejected.set(e.code, r);
  }
  return {
    result: winner < 0 ? 'draw' : winner === pi ? 'win' : 'loss',
    minutes: Math.round((g.time / 60) * 10) / 10,
    summary,
    story: milestones.map((m) => `${Math.floor(m.time / 60)}:${String(Math.floor(m.time % 60)).padStart(2, '0')} ${m.text}`),
    faults: (seat?.faults ?? []).slice(0, 10).map((f) => ({ tick: f.tick, code: f.code, message: f.message, ...(f.stack ? { stack: f.stack } : {}) })),
    rejected: [...rejected.values()].sort((a, b) => b.count - a.count),
    logs: (seat?.driver.logs ?? []).slice(-100),
  };
}

/** Replay a recorded match (a ranked one) and report on seat `pi`. Matches are deterministic, so the bot does exactly what it did then. */
export async function replayReport(replay: ReplayFile, pi: number, winner: number): Promise<MatchReport> {
  const bots = await prepareSeatsFor(replay.players);
  const g = simulateReplay(replay, bots);
  for (const b of g.bots) b.driver.dispose();
  const same = replay.meta?.stateHash === undefined || replay.meta.stateHash === g.hash();
  const summary = `${replay.meta?.summary ?? ''}${same ? '' : ' (The game changed since this match: the replay may differ from what happened.)'}`.trim();
  return reportOf(g, pi, summary, replay.milestones ?? [], winner);
}
