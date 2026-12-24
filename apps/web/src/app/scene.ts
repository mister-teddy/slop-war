// A scene: a fight set up by hand, or rolled, to test a bot's handling of its units. It is played on open ground
// of a map with everything researched; the enemies have no bot, they attack and cast on their own.

import type { RaceDef } from '@slopwar/api';
import { DEFS, RESEARCH_DEFS, unitDefsFor } from '@slopwar/engine/data/index.ts';
import type { EntityDef } from '@slopwar/engine/data/types.ts';
import { loadMap } from '@slopwar/engine/map/maps.ts';
import type { SceneSetup } from '@slopwar/mcp/protocol.ts';
import { armyOf, driveArmies, openGround, stageArmies, unitMineralValue, type Army } from '@slopwar/engine/duel.ts';
export type { Army };
import { seatGame } from '../net/content.ts';
import type { Practice } from '../net/practice.ts';
import { seatRace, type Contender } from './test-match.ts';

export interface Scene extends SceneSetup {
  /** Made by the dice, which put the next one in its place. */
  rolled?: true;
}

export const MAX_COUNT = 99;
/** What a rolled army is worth, in minerals. */
const BUDGETS = [500, 1000, 2000];

export const raceIn = (unit: string): string => unit.split(':', 1)[0]!;
export const racesIn = ({ mine, enemies }: SceneSetup): string[] => [...Object.keys(mine), ...Object.keys(enemies)].map(raceIn);

/** The fighters of a race, drafts applied. */
export const fightersOf = (race: RaceDef): EntityDef[] => unitDefsFor(seatRace(race)).filter((d) => !d.worker && d.trainable !== false);

/** An army someone wrote down, held to what the scene editor offers from these races. */
export function checkArmy(army: Army, races: readonly RaceDef[]): Army {
  if (!Object.keys(army).length) throw new Error('An army needs at least one unit.');
  for (const [unit, n] of Object.entries(army)) {
    const race = races.find((r) => r.id === raceIn(unit));
    if (!race) throw new Error(`'${unit}' is not race:unit of a race that can be here: ${races.map((r) => r.id).join(', ')}.`);
    const units = fightersOf(race).map((d) => `${race.id}:${d.key}`);
    if (!units.includes(unit)) throw new Error(`No fighter '${unit}'. There are: ${units.join(', ')}.`);
    if (!Number.isInteger(n) || n < 1 || n > MAX_COUNT) throw new Error(`${unit}: a whole number from 1 to ${MAX_COUNT}, not ${n}.`);
  }
  return army;
}

const pick = <T>(from: readonly T[]): T => from[Math.floor(Math.random() * from.length)]!;

/** Two armies worth about the same, both able to attack. */
export function rollScene(mine: RaceDef, enemies: RaceDef): Scene {
  const budget = pick(BUDGETS);
  const army = (race: RaceDef): Army => {
    const all = fightersOf(race);
    const kinds = [...new Set([pick(all.filter((d) => d.weapons?.length)), ...Array.from({ length: Math.floor(Math.random() * 3) }, () => pick(all))])];
    return Object.fromEntries(kinds.map((d) => [`${race.id}:${d.key}`, Math.max(1, Math.min(MAX_COUNT, Math.round(budget / kinds.length / unitMineralValue(d))))]));
  };
  return { mine: army(mine), enemies: army(enemies), rolled: true };
}

export function scenePractice({ mine, enemies }: SceneSetup, map: string, you: Contender, raceDef: (id: string) => RaceDef | null): Practice {
  const seatedRace = (id: string): string => {
    const race = raceDef(id);
    if (!race) throw new Error(`Race '${id}' is not loaded.`);
    return seatRace(race);
  };
  const seated = (army: Army): Army =>
    Object.fromEntries(
      Object.entries(army).map(([unit, n]) => {
        const id = `${seatedRace(raceIn(unit))}:${unit.slice(raceIn(unit).length + 1)}`;
        if (!DEFS[id]) throw new Error(`No unit '${unit}'.`);
        return [id, n];
      }),
    );
  const armies = [seated(mine), seated(enemies)] as const;
  const [enemy] = Object.keys(armies[1]);
  return {
    scene: true,
    minutes: 2,
    seat: async () => {
      const seats = await seatGame({
        map: loadMap(map),
        seed: 1337,
        players: [
          { name: 'You', race: seatRace(you.race), color: 1, team: 0, bot: you.bot },
          { name: 'Enemy', race: raceIn(enemy!), color: 0, team: 1 },
        ],
      });
      const { game: g } = seats;
      armies.forEach((army, i) => {
        const p = g.players[i]!;
        const races = new Set([p.race, ...Object.keys(army).map(raceIn)]);
        for (const r of Object.values(RESEARCH_DEFS)) if (races.has(r.race)) p.upgrades[r.id] = 1;
        p.minerals = p.gas = 0;
        p.growsFree = true;
      });
      stageArmies(g, armies, openGround(g));
      g.vision.update(g);
      return seats;
    },
    drive: (g) => driveArmies(g, [1]),
    verdict: (g) => {
      const [a, b] = [armyOf(g, 0).length, armyOf(g, 1).length];
      return a && b ? null : a ? 0 : b ? 1 : -1;
    },
  };
}
