// Player content in the browser: every bot and every user race comes from its owner's user
// branch (the house ones from users/mister-teddy), pinned to a version, through the same
// loader as `slop match`. Versioned files never change, so they are cached for offline play.

import { CATALOG_FILE, HOUSE_BOTS, HOUSE_OWNER, HOUSE_RACES, botFilePath, catalogRef, formatRef, parseRef, type BotCatalogEntry, type Catalog, type RaceDef } from '@slopwar/api';
import { RACES } from '@slopwar/engine/data/index.ts';
import { Game, type SeatDrivers } from '@slopwar/engine/game.ts';
import type { GameMap } from '@slopwar/engine/map/gamemap.ts';
import type { PlayerSetup } from '@slopwar/engine/player.ts';
import { githubSource, loadRace, prepareSeats, readCatalog, type ContentSource, type TypeScriptModule } from '@slopwar/sandbox/loader';

const FILE_KEY = 'slopwar.content.';
/** In `pnpm dev` the dev server serves this repo's users/ folder in place of the branches. */
const DEV = (import.meta as unknown as { env: { DEV: boolean } }).env.DEV;
const devSource: ContentSource = {
  async read(owner, path) {
    const res = await fetch(`/__content/${owner}/${path}`);
    if (!res.ok) throw new Error(await res.text());
    return res.text();
  },
};
const remote = DEV ? devSource : githubSource();

let tsModule: Promise<TypeScriptModule> | null = null;
/** TypeScript is only downloaded the first time a bot has to be compiled. */
const typescript = (): Promise<TypeScriptModule> => (tsModule ??= import('typescript').then((m) => (m.default ?? m) as TypeScriptModule));

/** Versioned files are cached forever; catalogs are fetched fresh and cached for offline play. */
const source: ContentSource = DEV ? devSource : {
  async read(owner, path) {
    const key = `${FILE_KEY}${owner}/${path}`;
    const hit = localStorage.getItem(key);
    if (hit !== null && path !== CATALOG_FILE) return hit;
    try {
      const text = await remote.read(owner, path);
      try {
        localStorage.setItem(key, text);
      } catch {
        /* storage full: still playable online */
      }
      return text;
    } catch (e) {
      if (hit !== null) return hit;
      throw e;
    }
  },
};

/** Bots that only exist in the Editor, seated as `draft/<id>@<n>` and read like any published file. */
const DRAFT_OWNER = 'draft';
const draftFiles = new Map<string, string>();
let draftCount = 0;
export function draftBotRef(id: string, text: string): string {
  const ref = { owner: DRAFT_OWNER, id, version: ++draftCount };
  draftFiles.set(botFilePath(ref), text);
  return formatRef(ref);
}
const seatSource: ContentSource = {
  read: (owner, path) => (owner === DRAFT_OWNER ? Promise.resolve(draftFiles.get(path) ?? Promise.reject(new Error(`No draft ${path}`))) : source.read(owner, path)),
};
/** The published source of a bot, to start a draft from. */
export const botSourceText = (ref: string): Promise<string> => {
  const r = parseRef(ref)!;
  return seatSource.read(r.owner, botFilePath(r));
};

let house: Catalog = { bots: [], races: [] };

/**
 * Load the house catalog and register its races before anything reads the race registry. Returns an error message when it could not (offline on first visit).
 */
export async function bootContent(): Promise<string | null> {
  try {
    house = await readCatalog(source, HOUSE_OWNER);
    for (const r of house.races) await loadRace(source, parseRef(catalogRef(HOUSE_OWNER, r))!);
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}

export const houseBots = (): readonly BotCatalogEntry[] => house.bots;
/** What `owner` has published on their user branch. */
export const userCatalog = (owner: string): Promise<Catalog> => (owner === HOUSE_OWNER ? Promise.resolve(house) : readCatalog(source, owner));
/** The house races, the ones everyone forks from. */
export const houseRaceList = (): readonly RaceDef[] => HOUSE_RACES.flatMap((id) => (RACES[id] ? [RACES[id]!.data] : []));
/** The house bots, the ones everyone plays against and forks from. */
export const houseBotList = (): readonly BotCatalogEntry[] => house.bots.filter((b) => HOUSE_BOTS.includes(b.id));
/** An owner's own published races (registered, so games can seat them) and bots. */
export async function ownContent(owner: string): Promise<{ races: RaceDef[]; bots: BotCatalogEntry[] }> {
  const cat = await userCatalog(owner);
  const races: RaceDef[] = [];
  for (const r of cat.races) {
    if (owner === HOUSE_OWNER && HOUSE_RACES.includes(r.id)) continue;
    if (RACES[r.id] && !RACES[r.id]!.ref?.startsWith(`${owner}/`)) continue;
    if (!RACES[r.id]) await loadRace(source, parseRef(catalogRef(owner, r))!);
    if (RACES[r.id]) races.push(RACES[r.id]!.data);
  }
  return { races, bots: cat.bots.filter((b) => !(owner === HOUSE_OWNER && HOUSE_BOTS.includes(b.id))) };
}
export const DEFAULT_BOT_ID = 'commander';
export const houseBotRef = (id: string): string | null => {
  const e = house.bots.find((b) => b.id === id);
  return e ? catalogRef(HOUSE_OWNER, e) : null;
};
/** The house default bot, or null when the catalog never loaded. */
export const defaultBotRef = (): string | null => houseBotRef(DEFAULT_BOT_ID) ?? (house.bots[0] ? catalogRef(HOUSE_OWNER, house.bots[0]) : null);

/** Catalog entry of a pinned house bot (any version), for its name, race and avatar. */
export function botInfo(ref: string | null | undefined): BotCatalogEntry | undefined {
  const r = ref ? parseRef(ref) : null;
  return r?.owner === HOUSE_OWNER ? house.bots.find((b) => b.id === r.id) : undefined;
}
export const botName = (ref: string | null | undefined): string => botInfo(ref)?.name ?? (ref ? parseRef(ref)?.id ?? ref : 'Bot');

/** Pin each seat's user race to the version this page has registered. */
export const pinRaces = <T extends PlayerSetup>(players: T[]): T[] =>
  players.map((p) => (p.raceRef || !RACES[p.race]?.ref ? p : { ...p, raceRef: RACES[p.race]!.ref! }));

/** Load the seats' pinned races and start their bots. */
export const prepareSeatsFor = (players: readonly PlayerSetup[]): Promise<SeatDrivers> => prepareSeats(typescript, seatSource, players);

/** The one way the client builds a game: pinned races registered, every bot running in the sandbox. */
export async function startGame(init: { map: GameMap; players: PlayerSetup[]; seed: number }): Promise<Game> {
  const players = pinRaces(init.players);
  return new Game({ ...init, players, bots: await prepareSeatsFor(players) });
}
