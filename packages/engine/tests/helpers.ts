import { resolve } from 'node:path';
import '../src/races.ts';
import { contentEntries, localSource, prepareNodeSeats, registerLocalRace } from '../../sandbox/src/node.ts';
import { Game } from '../src/game.ts';
import { MapBuilder, rect } from '../src/map/builder.ts';
import { MAPS, loadMap } from '../src/map/maps.ts';
import type { Command, GameEvent } from '../src/types.ts';
import { TILE } from '../src/constants.ts';
import type { Entity } from '../src/entity.ts';

// The house user races (Plants, Birds), from this repo's users/ folder through the same checks
// as a downloaded race; bots likewise come through the sandbox loader.
const USERS = resolve(import.meta.dirname, '../../../users');
for (const r of contentEntries(resolve(USERS, 'mister-teddy'), 'races')) await registerLocalRace(r.entry);
export const houseSource = localSource(USERS);

export const house = (id: string): string => `mister-teddy/${id}@1`;

export function newGame(r1: string, r2: string, seed = 42): Game {
  return new Game({
    map: loadMap(MAPS[0]!.id),
    seed,
    players: [
      { name: 'A', race: r1, color: 0, team: 0 },
      { name: 'B', race: r2, color: 1, team: 1 },
    ],
    bots: {},
  });
}

/** Both seats driven by the same house bot, run in the sandbox. */
export async function newBotGame(r1: string, r2: string, seed: number, bot: string): Promise<Game> {
  const players = [
    { name: 'A', race: r1, color: 0, team: 0, bot: house(bot) },
    { name: 'B', race: r2, color: 1, team: 1, bot: house(bot) },
  ];
  return new Game({ map: loadMap(MAPS[0]!.id), seed, players, bots: await prepareNodeSeats(houseSource, players) });
}

/** An open arena with both players' workers removed and plenty of supply. */
export function arena(r0: string, r1: string, plateau = false): Game {
  const b = new MapBuilder('arena', 'Arena', 64, 40, 'none', 'badlands', 1);
  b.fillElev(0);
  if (plateau) b.setElev(rect(30, 4, 42, 14), 2);
  b.base(6.5, 6.5, -2.3, { start: true });
  b.base(57.5, 33.5, 0.8, { start: true });
  const g = new Game({ map: b.build(), seed: 5, players: [{ name: 'A', race: r0, color: 0, team: 0 }, { name: 'B', race: r1, color: 1, team: 1 }], bots: {} });
  for (const e of g.entities) if (e.def.worker || e.def.kind === 'cub') g.removeSilently(e);
  for (const p of g.players) p.supplyMax = 200;
  for (const ex of g.vision.explored) ex.fill(1);
  return g;
}

export const run = (g: Game, ticks: number, cmds: { p: number; c: Command }[] = []): GameEvent[] => {
  const evs: GameEvent[] = [];
  g.step(cmds);
  evs.push(...g.events);
  for (let i = 1; i < ticks; i++) {
    g.step([]);
    evs.push(...g.events);
  }
  return evs;
};

/** Spawn a unit (`race:key`), full energy, holding position. */
export function spawn(g: Game, id: string, owner: number, tx: number, ty: number, hold = true): Entity {
  const u = g.spawnUnit(id, owner, tx * TILE, ty * TILE);
  u.energy = u.def.energy ?? 0;
  u.holdPos = hold;
  return u;
}

export const ability = (u: Entity, key: string, x?: number, y?: number, t?: Entity) =>
  [{ p: u.owner, c: { c: 'ability', ids: [u.id], a: `${u.def.base ?? u.def.id}#${key}`, x, y, t: t?.id } as Command }];

export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
export { TILE };
