import { parseRef, raceKey } from '@slopwar/api';
import type { RaceId } from './data/types.ts';
import { STARTING_GAS, STARTING_MINERALS } from './constants.ts';

export interface PlayerSetup {
  name: string;
  race: RaceId;
  color: number;
  team: number;
  /** `owner/id@version` of the bot driving this seat; omit for a human */
  bot?: string | null;
  /** `owner/id@version` of the seat's race when it is a user race */
  raceRef?: string;
  /** preferred start location index; -1 or undefined = random */
  start?: number;
}

/** The race a seat plays: a pinned one goes by its ref, as matches queued before races had owners name it by its id alone. */
export const raceOf = (s: Pick<PlayerSetup, 'race' | 'raceRef'>): RaceId => (s.raceRef ? raceKey(parseRef(s.raceRef)!) : s.race);

/** The side of the creeps, after the last seat: no economy, no bot, and it can't win or lose. */
export const WILD: PlayerSetup = { name: 'Creeps', race: 'neutral', color: -1, team: -1 };

export interface PlayerStats {
  mineralsGathered: number;
  gasGathered: number;
  mineralsSpent: number;
  gasSpent: number;
  unitsProduced: number;
  unitsLost: number;
  unitsKilled: number;
  buildingsBuilt: number;
  buildingsLost: number;
  buildingsKilled: number;
  commands: number;
}

export class Player {
  index: number;
  name: string;
  race: RaceId;
  color: number;
  team: number;
  bot: string | null;
  /** the creeps' side */
  readonly wild: boolean;
  minerals = STARTING_MINERALS;
  gas = STARTING_GAS;
  supplyUsed = 0;
  supplyMax = 0;
  /** Its units grow and merge at no cost and without buildings: in a scene there is no base to pay for it. */
  growsFree = false;
  /** completed research levels */
  upgrades: Record<string, number> = {};
  /** research currently in progress (id -> count) */
  researching: Record<string, number> = {};
  /** completed buildings per tech id (includes `counts` aliases) */
  tech: Record<string, number> = {};
  /** fallen heroes, by unit id: they come back as strong as they left */
  fallen: Record<string, { level: number; xp: number }> = {};
  /** stat bonuses from completed research, per unit family id */
  bonus: Record<string, { hp: number; armor: number; shields: number; speed: number; sight: number; range: number }> = {};
  defeated = false;
  left = false;
  /** tick since which the player has had no town hall (-1 = has one) */
  noHallSince = -1;
  /** players without a town hall for 30s have their structures revealed */
  revealed = false;
  startBase = 0;
  lastAttackAlert = -100000;
  lastSupplyAlert = -100000;
  stats: PlayerStats = {
    mineralsGathered: 0,
    gasGathered: 0,
    mineralsSpent: 0,
    gasSpent: 0,
    unitsProduced: 0,
    unitsLost: 0,
    unitsKilled: 0,
    buildingsBuilt: 0,
    buildingsLost: 0,
    buildingsKilled: 0,
    commands: 0,
  };

  constructor(index: number, setup: PlayerSetup) {
    this.index = index;
    this.name = setup.name;
    this.race = setup.race;
    this.color = setup.color;
    this.team = setup.team;
    this.bot = setup.bot ?? null;
    this.wild = setup === WILD;
  }

  level(upgrade: string): number {
    return this.upgrades[upgrade] ?? 0;
  }
  has(research: string): boolean {
    return (this.upgrades[research] ?? 0) > 0;
  }
}
