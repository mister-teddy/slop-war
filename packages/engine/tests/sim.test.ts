import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { house, houseSource, newBotGame, newGame } from './helpers.ts';
import { prepareNodeSeats } from '../../sandbox/src/node.ts';
import { validateData, DEFS, RACE_IDS, RACES } from '../src/data/index.ts';
import { datan2, dcos, dsin } from '../src/math.ts';
import { MAPS, buildMapWithWarnings } from '../src/map/maps.ts';
import type { Command } from '../src/types.ts';
import { TILE } from '../src/constants.ts';
import { TranscriptRecorder, makeReplay, seatsNeedingBots, simulateReplay, takeControlOfSeat, type ReplayFile } from '../src/replay.ts';
import { Game } from '../src/game.ts';
import { loadMap } from '../src/map/maps.ts';

describe('data', () => {
  it('validates all cross references', () => {
    expect(() => validateData()).not.toThrow();
  });
  it('registers the built-in races', () => {
    expect(RACE_IDS).toEqual(['bears', 'fish', 'bugs', 'birds', 'plants']);
  });
  it('every race has worker, town hall, supply and gas building', () => {
    for (const r of RACE_IDS) {
      const race = RACES[r]!;
      expect(DEFS[race.worker]!.worker).toBe(true);
      expect(DEFS[race.townHall]!.townHall).toBe(true);
      expect(DEFS[race.refinery]!.refinery).toBe(true);
      expect(DEFS[race.supplyUnit]!.provides).toBeGreaterThan(0);
    }
  });
});

describe('deterministic math', () => {
  it('dsin/dcos match Math within tolerance', () => {
    for (let a = -10; a <= 10; a += 0.37) {
      expect(Math.abs(dsin(a) - Math.sin(a))).toBeLessThan(1e-8);
      expect(Math.abs(dcos(a) - Math.cos(a))).toBeLessThan(1e-8);
    }
  });
  it('datan2 matches Math.atan2 within tolerance', () => {
    for (let y = -5; y <= 5; y += 0.7) {
      for (let x = -5; x <= 5; x += 0.9) {
        if (x === 0 && y === 0) continue;
        expect(Math.abs(datan2(y, x) - Math.atan2(y, x))).toBeLessThan(2e-5);
      }
    }
  });
  it('simulation code never calls non-deterministic Math functions or the clock', () => {
    const banned = /Math\.(sin|cos|tan|asin|acos|atan|atan2|sinh|cosh|tanh|exp|expm1|log|log1p|log2|log10|pow|cbrt|hypot|random)\b|Date\.now|new Date\(|performance\.now/;
    const root = path.resolve(import.meta.dirname, '..', 'src');
    const files: string[] = [];
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = path.join(d, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (p.endsWith('.ts')) files.push(p);
      }
    };
    walk(root);
    const strip = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    // replay.ts stamps the save date on the file; it never feeds the simulation
    const offenders = files.filter((f) => !f.endsWith('math.ts') && !f.endsWith('replay.ts') && banned.test(strip(readFileSync(f, 'utf8'))));
    expect(offenders).toEqual([]);
  });
});

describe('maps', () => {
  for (const m of MAPS) {
    it(`${m.id} builds without warnings`, () => {
      const { map, warnings } = buildMapWithWarnings(m.id);
      expect(warnings).toEqual([]);
      expect(map.starts.length).toBe(m.players);
      expect(map.resources.filter((r) => r.kind === 'mineral').length).toBeGreaterThanOrEqual(8 * map.bases.length - 4);
    });
  }
});

describe('pathfinding', () => {
  it('finds a path between the two start locations', () => {
    const g = newGame('bears', 'birds');
    const [a, b] = g.map.starts;
    const ax = (a!.tx + 2.5) * TILE;
    const ay = (a!.ty + 8) * TILE;
    const bx = (b!.tx + 2.5) * TILE;
    const by = (b!.ty - 3) * TILE;
    const p = g.grid.findPath(ax, ay, bx, by, 1, 20000);
    expect(p).not.toBeNull();
    const ex = p![p!.length - 2]!;
    const ey = p![p!.length - 1]!;
    expect(Math.hypot(ex - bx, ey - by)).toBeLessThan(TILE * 2);
  });
});

describe('simulation', () => {
  it('workers mine minerals for every race', () => {
    for (const r of RACE_IDS) {
      const g = newGame(r, r);
      for (let i = 0; i < 20 * 60; i++) g.step([]);
      for (const p of g.players) expect(p.stats.mineralsGathered).toBeGreaterThan(400);
    }
  });

  it('egg races start with eggs, other races do not', () => {
    const g = newGame('bugs', 'fish');
    expect(g.entities.filter((e) => e.owner === 0 && e.def.kind === 'cub').length).toBe(3);
    expect(g.entities.filter((e) => e.owner === 1 && e.def.kind === 'cub').length).toBe(0);
  });

  it('is deterministic with identical commands', async () => {
    const script = (g: Game): Command[] => {
      if (g.tick !== 40) return [];
      const hall = g.entities.find((e) => e.owner === 0 && e.def.townHall)!;
      const ws = g.entities.filter((e) => e.owner === 0 && e.def.worker).map((e) => e.id);
      return [
        { c: 'train', ids: [hall.id], d: 'bears:hardhat' },
        { c: 'move', ids: ws.slice(0, 4), x: hall.x + 300, y: hall.y + 200 },
      ];
    };
    const runIt = async () => {
      const g = await newBotGame('bears', 'birds', 7, 'commander');
      for (let i = 0; i < 20 * 120; i++) g.step(script(g).map((c) => ({ p: 0, c })));
      return g.hash();
    };
    expect(await runIt()).toBe(await runIt());
  });

  it('build, train and fight: bots expand, produce armies and trade blows', async () => {
    const g = await newBotGame('fish', 'birds', 1234, 'commander');
    for (let i = 0; i < 20 * 60 * 14 && !g.over; i++) g.step([]);
    for (const p of g.players) {
      expect(p.stats.unitsProduced).toBeGreaterThan(30);
      expect(p.stats.buildingsBuilt).toBeGreaterThan(6);
    }
    const kills = g.players.reduce((s, p) => s + p.stats.unitsKilled + p.stats.buildingsKilled, 0);
    expect(kills).toBeGreaterThan(20);
  }, 120000);

  it('rejects commands for units the player does not own', () => {
    const g = newGame('bears', 'birds');
    const enemyWorker = g.entities.find((e) => e.owner === 1 && e.def.worker)!;
    const before = enemyWorker.orders.length;
    g.step([{ p: 0, c: { c: 'stop', ids: [enemyWorker.id] } }]);
    g.step([{ p: 0, c: { c: 'move', ids: [enemyWorker.id], x: 10, y: 10 } }]);
    expect(enemyWorker.orders.length).toBe(before);
  });

  it('ignores malformed commands without throwing', () => {
    const g = newGame('birds', 'fish');
    const junk = [
      { c: 'move', ids: 'nope', x: 'a', y: null },
      { c: 'build', ids: [1, 2, 3], d: 'doesnotexist', tx: -5, ty: 1e9 },
      { c: 'train', ids: [999999], d: 'bears:ranger' },
      { c: 'train', ids: [1], d: 'fish:minnow' },
      { c: 'ability', ids: [], a: 'fish:octopus#ink' },
      { c: 'cancel', id: 'x', slot: 'y' },
      { c: 'whatever' },
    ] as unknown as Command[];
    expect(() => g.step(junk.map((c) => ({ p: 0, c })))).not.toThrow();
  });

  it('replays re-run pinned bots and reproduce a game exactly', async () => {
    const players = [
      { name: 'A', race: 'fish', color: 0, team: 0 },
      { name: 'B', race: 'birds', color: 1, team: 1, bot: house('commander') },
    ];
    const g = new Game({ map: loadMap(MAPS[0]!.id), seed: 31, players, bots: await prepareNodeSeats(houseSource, players) });
    const log: [number, number, Command][] = [];
    for (let i = 0; i < 20 * 90; i++) {
      const cmds: Command[] = [];
      if (g.tick === 30 || g.tick === 900) {
        const hall = g.entities.find((e) => e.owner === 0 && e.def.townHall)!;
        cmds.push({ c: 'train', ids: [hall.id], d: 'fish:shrimp' });
        const ws = g.entities.filter((e) => e.owner === 0 && e.def.worker).map((e) => e.id);
        cmds.push({ c: 'move', ids: ws.slice(0, 2), x: hall.x + 250, y: hall.y - 100 });
      }
      for (const c of cmds) log.push([g.tick, 0, c]);
      g.step(cmds.map((c) => ({ p: 0, c })));
    }
    const rep = JSON.parse(JSON.stringify(makeReplay(g, g.setups, log, 'test'))) as ReplayFile;
    const r = simulateReplay(rep, await prepareNodeSeats(houseSource, rep.players));
    expect(r.tick).toBe(g.tick);
    expect(r.hash()).toBe(g.hash());
  });

  it('takeControlOfSeat hands control to human while opponents run live bots', async () => {
    const g = await newBotGame('bears', 'birds', 19, 'commander');
    const rec = new TranscriptRecorder();
    for (let i = 0; i < 20 * 60; i++) {
      g.step([]);
      rec.observe(g);
    }
    expect(g.bots.map((b) => b.pi)).toEqual([0, 1]);
    takeControlOfSeat(g, 0);
    expect(g.players[0]!.bot).toBeNull();
    expect(g.bots.map((b) => b.pi)).toEqual([1]);
    // Also works when the opponent had no bot (e.g. human-vs-human replay)
    g.bots = [];
    g.players[1]!.bot = null;
    expect(seatsNeedingBots(g, 0)).toEqual([1]);
    const standIn = await prepareNodeSeats(houseSource, [{ bot: house('cadet') }]);
    takeControlOfSeat(g, 0, { 1: { bot: house('cadet'), driver: standIn[0]! } });
    expect(g.players[0]!.bot).toBeNull();
    expect(g.players[1]!.bot).toBe(house('cadet'));
    expect(g.bots.map((b) => b.pi)).toEqual([1]);
    for (let i = 0; i < 40; i++) g.step([]);
    expect(rec.turningPointTick(g.tick)).toBeGreaterThanOrEqual(0);
  });

  it('surrender ends the game', () => {
    const g = newGame('birds', 'fish');
    g.step([{ p: 1, c: { c: 'surrender' } }]);
    for (let i = 0; i < 20; i++) g.step([]);
    expect(g.over).toBe(true);
    expect(g.winners).toEqual([0]);
  });
});
