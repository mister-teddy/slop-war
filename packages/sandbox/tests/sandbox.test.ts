import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import '@slopwar/engine/races.ts';
import '@slopwar/engine/bots.ts';
import {
  computeUnitCounters,
  registerStandaloneUnit,
  runBotMatch,
  runDuelHeadless,
} from '@slopwar/engine';
import frostKodiak from '../../../units/frost-kodiak.ts';
import { createQuickJsBotDriver, loadQuickJsBotFile } from '../src/index.ts';

const root = resolve(import.meta.dirname, '..', '..', '..');

describe('QuickJS WASM deterministic bot sandbox', () => {
  it('runs two sandboxed TypeScript bots deterministically with identical state hashes', async () => {
    const b1a = await loadQuickJsBotFile(resolve(root, 'bots/bear-siege/index.ts'));
    const b2a = await loadQuickJsBotFile(resolve(root, 'bots/commander/index.ts'));
    const r1 = runBotMatch({
      mapId: 'twin-craters',
      seed: 42,
      maxTicks: 1200,
      seats: [
        { name: b1a.meta.name, race: 'bears', color: 1, team: 0, driver: b1a.driver },
        { name: b2a.meta.name, race: 'fish', color: 0, team: 1, driver: b2a.driver },
      ],
    });

    const b1b = await loadQuickJsBotFile(resolve(root, 'bots/bear-siege/index.ts'));
    const b2b = await loadQuickJsBotFile(resolve(root, 'bots/commander/index.ts'));
    const r2 = runBotMatch({
      mapId: 'twin-craters',
      seed: 42,
      maxTicks: 1200,
      seats: [
        { name: b1b.meta.name, race: 'bears', color: 1, team: 0, driver: b1b.driver },
        { name: b2b.meta.name, race: 'fish', color: 0, team: 1, driver: b2b.driver },
      ],
    });

    expect(r1.faultsBySeat[0]).toEqual([]);
    expect(r1.faultsBySeat[1]).toEqual([]);
    expect(r1.stateHash).toBe(r2.stateHash);
    expect(r1.ticks).toBe(r2.ticks);
    expect(r1.replay.meta?.seats?.[0]?.botHash).toBe(b1a.hash);
  });

  it('isolates runtime exceptions (SW7002) and deterministic fuel overruns (SW7003 -> SW7005 forfeit)', async () => {
    const crashBot = await createQuickJsBotDriver({
      id: 'crash-bot',
      name: 'Crash Bot',
      maxFaults: 3,
      jsCode: `exports.default = defineBot({
        id: 'crash-bot', name: 'Crash Bot',
        onStep(ctx) {
          if (ctx.tick === 0) throw new TypeError('boom on tick 0');
          while (true) {}
        }
      });`,
    });

    const res = runBotMatch({
      mapId: 'twin-craters',
      seed: 7,
      maxTicks: 200,
      seats: [
        { name: 'Crash Bot', race: 'bears', color: 1, team: 0, driver: crashBot },
        { name: 'Defender', race: 'fish', color: 0, team: 1, bot: 'commander' },
      ],
    });

    const codes = res.faultsBySeat[0]!.map((f) => f.code);
    expect(codes).toContain('SW7002');
    expect(codes).toContain('SW7003');
    expect(codes).toContain('SW7005');
    expect(res.seats[0]!.forfeited).toBe(true);
    expect(res.winners).toEqual([1]);
  });

  it('delivers structured SW8xxx rejections in ctx.lastErrors without forfeiting and enforces fog of war', async () => {
    const probeBot = await createQuickJsBotDriver({
      id: 'probe-bot',
      name: 'Probe Bot',
      jsCode: `exports.default = defineBot({
        id: 'probe-bot', name: 'Probe Bot',
        onStep(ctx) {
          const w = ctx.units[0];
          const hall = ctx.buildings[0];
          if (ctx.tick === 0) {
            // 1. Cast ability not on unit -> SW8005
            w.cast('brace');
            // 2. Train unknown unit -> SW8004
            hall.train('nonexistent-dragon');
            // 3. Build Larder with only 50m -> SW8007
            w.build('larder', { x: hall.tx, y: hall.ty });
            // 4. Attack unseen enemy id -> SW8003
            ctx.act.attack([w.id], 99999);
          } else if (!ctx.memory.triedBadPlace && ctx.me.minerals >= 100) {
            ctx.memory.triedBadPlace = true;
            // 5. Build on occupied townhall tile once affordable -> SW8008 with nearestValid
            w.build('larder', { x: hall.tx, y: hall.ty });
          }
          if (ctx.lastErrors.length) {
            ctx.memory.saw = ctx.lastErrors.map((e) => e.code);
          }
        }
      });`,
    });

    const res = runBotMatch({
      mapId: 'twin-craters',
      seed: 11,
      maxTicks: 400,
      seats: [
        { name: 'Probe', race: 'bears', color: 1, team: 0, driver: probeBot },
        { name: 'AI', race: 'fish', color: 0, team: 1, bot: 'commander' },
      ],
    });

    expect(res.faultsBySeat[0]).toEqual([]);
    expect(res.seats[0]!.forfeited).toBe(false);
    const codes = res.errorsBySeat[0]!.map((e) => e.code);
    expect(codes).toContain('SW8005');
    expect(codes).toContain('SW8004');
    expect(codes).toContain('SW8007');
    expect(codes).toContain('SW8008');
    expect(codes).toContain('SW8003');
    const buildErr = res.errorsBySeat[0]!.find((e) => e.code === 'SW8008');
    expect(buildErr?.nearestValid).toBeDefined();
  });
});

describe('standalone unit registration, deterministic duels, and counter matrix', () => {
  it('registers Frost Kodiak and computes deterministic Strong Against / Weak Against matchups', () => {
    const composed = registerStandaloneUnit(frostKodiak);
    expect(composed.id).toBe('bears+frost-kodiak');

    const d1 = runDuelHeadless({
      a: { race: composed.id, unit: 'frost-kodiak' },
      b: { race: 'fish', unit: 'crab' },
      budget: 1500,
      seed: 1337,
    });
    const d2 = runDuelHeadless({
      a: { race: composed.id, unit: 'frost-kodiak' },
      b: { race: 'fish', unit: 'crab' },
      budget: 1500,
      seed: 1337,
    });
    expect(d1.score).toBe(d2.score);
    expect(d1.ticks).toBe(d2.ticks);
    expect(d1.ticks).toBeGreaterThan(20);

    const counters = computeUnitCounters(composed.id, 'frost-kodiak', { budget: 1500 });
    expect(counters.all.length).toBeGreaterThan(10);
    expect(counters.strongAgainst.length).toBeGreaterThan(0);
    expect(counters.weakAgainst.length).toBeGreaterThan(0);
  });
});
