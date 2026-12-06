// A practice match from the Editor (or an agent over MCP): your race as it is right now, drafts
// included, flown by a bot, against a house bot. Returns what a coder needs to iterate:
// result, the game's story, bot faults, rejected commands and console.log lines.

import type { RaceDef } from '@slopwar/api';
import { TICK_RATE } from '@slopwar/engine/constants.ts';
import { MAPS, loadMap } from '@slopwar/engine/map/maps.ts';
import { TranscriptRecorder, makeReplay, type ReplayFile } from '@slopwar/engine/replay.ts';
import { registerCheckedRace } from '@slopwar/sandbox/loader';
import type { MatchReport } from '@slopwar/mcp/protocol.ts';
import { startGame } from '../net/content.ts';


const seated = new Map<string, string>();
/** Your race under a private id, so its drafts never touch the real one. */
function seatRace(race: RaceDef): string {
  const id = `draft-${race.id}`;
  const json = JSON.stringify({ ...race, id });
  if (seated.get(id) !== json) {
    registerCheckedRace(JSON.parse(json) as RaceDef, `Your ${race.name}`);
    seated.set(id, json);
  }
  return id;
}

export async function testMatch(o: {
  race: RaceDef;
  bot: string;
  vs: string;
  vsRace: string;
  map?: string;
  minutes?: number;
  onProgress?: (f: number) => void;
}): Promise<{ report: MatchReport; replay: ReplayFile }> {
  const mine = seatRace(o.race);
  const map = o.map ?? MAPS[0]!.id;
  const seed = ((Math.random() * 0x7fffffff) | 0) || 7;
  const g = await startGame({
    map: loadMap(map),
    seed,
    players: [
      { name: 'You', race: mine, color: 1, team: 0, bot: o.bot },
      { name: 'House', race: o.vsRace, color: 0, team: 1, bot: o.vs },
    ],
  });
  const rec = new TranscriptRecorder();
  const maxTicks = Math.floor((o.minutes ?? 12) * 60 * TICK_RATE);
  while (g.tick < maxTicks && !g.over) {
    const end = Math.min(maxTicks, g.tick + 240);
    while (g.tick < end && !g.over) {
      g.step([]);
      rec.observe(g);
    }
    o.onProgress?.(g.over ? 1 : g.tick / maxTicks);
    await new Promise<void>((r) => setTimeout(r, 0));
  }
  const seat = g.bots.find((b) => b.pi === 0);
  const rejected = new Map<string, MatchReport['rejected'][number]>();
  for (const e of seat?.errors ?? []) {
    const r = rejected.get(e.code) ?? { code: e.code, count: 0, example: e.message, ...(e.hint ? { hint: e.hint } : {}) };
    r.count++;
    rejected.set(e.code, r);
  }
  const won = g.winners.includes(0);
  const report: MatchReport = {
    result: g.winners.length !== 1 ? 'draw' : won ? 'win' : 'loss',
    minutes: Math.round((g.time / 60) * 10) / 10,
    summary: rec.summary(g),
    story: rec.milestones.map((m) => `${Math.floor(m.time / 60)}:${String(Math.floor(m.time % 60)).padStart(2, '0')} ${m.text}`),
    faults: (seat?.faults ?? []).slice(0, 10).map((f) => ({ tick: f.tick, code: f.code, message: f.message, ...(f.stack ? { stack: f.stack } : {}) })),
    rejected: [...rejected.values()].sort((a, b) => b.count - a.count),
    logs: (seat?.driver.logs ?? []).slice(-100),
  };
  const replay = makeReplay(g, g.setups, [], 'editor', { milestones: rec.milestones });
  for (const b of g.bots) b.driver.dispose();
  return { report, replay };
}
