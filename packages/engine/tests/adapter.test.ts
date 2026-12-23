import { describe, expect, it } from 'vitest';
import { BUILDING_COST, RESEARCH_COST, TECH_COST } from '@slopwar/api';
import { priceRace } from '../../check/src/pricing.ts';
import bearsData from '../../../users/mister-teddy/races/bears/index.ts';
import mini from '../../check/tests/fixtures/mini/index.ts';
import { Game } from '../src/game.ts';
import { loadMap } from '../src/map/maps.ts';
import { ABILITY_DEFS, DEFS, RACES, RESEARCH_DEFS, registerRace } from '../src/data/index.ts';
import { house, houseSource } from './helpers.ts';
import { prepareNodeSeats } from '../../sandbox/src/node.ts';

describe('adapter', () => {
  it('prices units with the checker and buildings with the engine tables', () => {
    const prices = priceRace(bearsData);
    const slinger = prices.get('slinger')!;
    expect(DEFS['bears:slinger']!.cost).toEqual({ m: slinger.minerals, g: slinger.gas });
    expect(DEFS['bears:slinger']!.time).toBe(slinger.time);
    expect(DEFS['fish:beacon']!.cost.m).toBe(BUILDING_COST.supply.minerals);
    expect(DEFS['fish:beacon']!.provides).toBe(BUILDING_COST.supply.supply);
    expect(DEFS['fish:tide-archive']!.cost).toEqual({ m: TECH_COST[2].minerals, g: TECH_COST[2].gas });
    // bear workers stay to build, so the minerals they don't mine meanwhile come off the price
    expect(DEFS['bears:cellar']!.cost.m).toBeLessThan(BUILDING_COST.supply.minerals);
    expect(RESEARCH_DEFS['bears:steel-plating']!.costs[0]).toEqual({ m: RESEARCH_COST[2].minerals, g: RESEARCH_COST[2].gas });
  });

  it('maps mechanics to flags, not race ids', () => {
    expect(DEFS['fish:grotto']!.needsPower).toBe(true);
    expect(DEFS['fish:beacon']!.powerRadius).toBe(6.5);
    expect(DEFS['bugs:mantid-den']!.needsComb).toBe(true);
    expect(DEFS['bugs:hive-heart']!.spawnsCubs).toBe(true);
    expect(DEFS['plants:potting-grove']!.needsComb).toBe(true);
    expect(DEFS['plants:sunbulb']!.combRadius).toBe(7);
    expect(DEFS['fish:crab']!.shields).toBe(60);
    expect(DEFS['bears:bruin']!.shields).toBeUndefined();
  });

  it('an upgraded building keeps what the old one did', () => {
    const bl = DEFS['bugs:brood-lair']!;
    expect(bl.townHall && bl.depot && bl.spawnsCubs).toBe(true);
    expect(bl.counts).toEqual(['bugs:hive-heart']);
    expect(bl.produces).toEqual(DEFS['bugs:hive-heart']!.produces);
    expect(DEFS['bugs:hive-heart']!.morphs).toEqual(['bugs:brood-lair']);
    expect(DEFS['bugs:queen-hive']!.counts).toEqual(['bugs:brood-lair', 'bugs:hive-heart']);
  });

  it('birds are all-flying except the tier-3 ground Ostrich', () => {
    const birdUnits = Object.values(DEFS).filter((d) => d.race === 'birds' && d.kind === 'unit' && !d.base);
    const groundBirds = birdUnits.filter((d) => !d.air).map((d) => d.id);
    expect(groundBirds).toEqual(['birds:ostrich']);
    expect(DEFS['birds:ostrich']!.tier).toBe(3);
  });

  it('builds mode defs and mode-switch abilities', () => {
    expect(DEFS['bears:crawler@braced']!.base).toBe('bears:crawler');
    expect(ABILITY_DEFS['bears:crawler#brace']!.mode).toEqual({ to: 'bears:crawler@braced', time: 2.7 });
    expect(ABILITY_DEFS['bears:crawler#unbrace']!.mode!.to).toBe('bears:crawler');
    // a mode that changes no stat is the base form
    expect(DEFS['bears:flapjack@flying']).toBeUndefined();
    expect(ABILITY_DEFS['bears:flapjack#take-off']!.mode!.to).toBe('bears:flapjack');
  });

  it('summon-only and evolution units are not trainable', () => {
    expect(DEFS['fish:minnow']!.trainable).toBe(false);
    expect(DEFS['fish:minnow']!.supply).toBe(0);
    expect(DEFS['birds:eagle']!.trainable).toBe(false);
    expect(DEFS['birds:hawk']!.unitMorphs).toEqual(['birds:eagle']);
  });

  it('any race is data: registering another race makes it playable', async () => {
    const r = registerRace(mini);
    expect(RACES.mini).toBe(r);
    const players = [
      { name: 'A', race: 'mini', color: 0, team: 0, bot: house('commander') },
      { name: 'B', race: 'bears', color: 1, team: 1, bot: house('commander') },
    ];
    const g = new Game({ map: loadMap('twin-craters'), seed: 3, players, bots: await prepareNodeSeats(houseSource, players) });
    for (let i = 0; i < 20 * 60 * 6 && !g.over; i++) g.step([]);
    expect(g.players[0]!.stats.unitsProduced).toBeGreaterThan(10);
  }, 60000);
});
