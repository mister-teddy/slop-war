// Replays: because the simulation is deterministic, a whole game is just its setup plus
// the command log. `simulateReplay` re-runs one headlessly; the web client plays them back
// with speed control (apps/web/src/net/replay.ts).

import { Game } from './game.ts';
import { loadMap } from './map/maps.ts';
import type { PlayerSetup } from './player.ts';
import type { Command, TickCommand } from './types.ts';

export const REPLAY_VERSION = 1;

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
}

export function makeReplay(game: Game, players: PlayerSetup[], log: [number, number, Command][], gameVersion: string): ReplayFile {
  return {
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
}

export function parseReplay(text: string): ReplayFile {
  const r = JSON.parse(text) as ReplayFile;
  if (r.format !== 'slop-wars-replay' || !Array.isArray(r.log) || !Array.isArray(r.players)) throw new Error('Not a Slop Wars replay file');
  if (r.version > REPLAY_VERSION) throw new Error('This replay was made with a newer version of the game');
  return r;
}

/** Build the game a replay starts from. */
export function replayGame(r: ReplayFile): Game {
  return new Game({ map: loadMap(r.map), players: r.players, seed: r.seed });
}

/** Re-simulate a whole replay headlessly; returns the final game. */
export function simulateReplay(r: ReplayFile, ticks = r.ticks): Game {
  const g = replayGame(r);
  let idx = 0;
  while (g.tick < ticks) {
    const cmds: TickCommand[] = [];
    while (idx < r.log.length && r.log[idx]![0] === g.tick) {
      const [, p, c] = r.log[idx++]!;
      cmds.push({ p, c });
    }
    g.step(cmds);
  }
  return g;
}
