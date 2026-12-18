// Player content in the browser: every bot and every user race comes from its owner's user
// branch (the house ones from users/mister-teddy), pinned to a version, through the same
// loader as `slop match`. The service worker caches them for offline play.

import { HOUSE_OWNER, botFilePath, isHouse, catalogRef, formatRef, parseRef, type BotCatalogEntry, type Catalog, type RaceDef } from '@slopwar/api';
import { RACES } from '@slopwar/engine/data/index.ts';
import { Game, type SeatDrivers } from '@slopwar/engine/game.ts';
import type { GameMap } from '@slopwar/engine/map/gamemap.ts';
import type { PlayerSetup } from '@slopwar/engine/player.ts';
import { githubSource, loadRace, prepareSeats, readCatalog, type ContentSource, type TypeScriptModule } from '@slopwar/sandbox/loader';

const DEV = (import.meta as unknown as { env: { DEV: boolean } }).env.DEV;
const github = githubSource();
/** In `pnpm dev` the dev server serves this repo's users/ folder; owners not checked out here come from their branches. */
const devSource: ContentSource = {
  async read(owner, path) {
    const res = await fetch(`/__content/${owner}/${path}`);
    return res.ok ? res.text() : github.read(owner, path);
  },
};

let tsModule: Promise<TypeScriptModule> | null = null;
/** TypeScript is only downloaded the first time a bot has to be compiled. */
const typescript = (): Promise<TypeScriptModule> => (tsModule ??= import('typescript').then((m) => (m.default ?? m) as TypeScriptModule));

const source = DEV ? devSource : github;
// TODO: remove once old browsers have dropped the content copies that lived in localStorage before the service worker cached them.
for (const k of Object.keys(localStorage)) if (k.startsWith('slopwar.content.')) localStorage.removeItem(k);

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
/** An owner's own published races (registered, so games can seat them) and bots. */
/** A race the Editor opens as `owner`'s own: theirs and not a house race (those are copied, not edited). */
export const isOwnRace = (owner: string | undefined, id: string): boolean =>
  !!owner && !isHouse(owner, 'races', id) && (!RACES[id] || !!RACES[id]!.ref?.startsWith(`${owner}/`));

export async function ownContent(owner: string): Promise<{ races: RaceDef[]; bots: BotCatalogEntry[] }> {
  // the live branch, not the house snapshot from boot: the house owner publishes their own content there too
  const cat = await readCatalog(source, owner);
  const races: RaceDef[] = [];
  for (const r of cat.races) {
    if (!isOwnRace(owner, r.id)) continue;
    if (!RACES[r.id]) await loadRace(source, parseRef(catalogRef(owner, r))!);
    if (RACES[r.id]) races.push(RACES[r.id]!.data);
  }
  return { races, bots: cat.bots.filter((b) => !isHouse(owner, 'bots', b.id)) };
}
export const DEFAULT_BOT_ID = 'commander';
export const houseBotRef = (id: string): string | null => {
  const e = house.bots.find((b) => b.id === id);
  return e ? catalogRef(HOUSE_OWNER, e) : null;
};
/** The house default bot, or null when the catalog never loaded. */
export const defaultBotRef = (): string | null => houseBotRef(DEFAULT_BOT_ID) ?? (house.bots[0] ? catalogRef(HOUSE_OWNER, house.bots[0]) : null);

/** A bot a game can seat, pinned by `ref`. */
export interface PlayableBot extends BotCatalogEntry {
  ref: string;
  owner: string;
}
let published: PlayableBot[] = [];
/** Every published bot, from the Arena registry. */
export const setPublishedBots = (bots: readonly PlayableBot[]): void => void (published = [...bots]);
/** The house account's bots, then every published one; a bot tied to a race this page has not loaded is left out. */
export const playableBots = (): readonly PlayableBot[] => {
  const all = [...house.bots.map((b) => ({ ...b, ref: catalogRef(HOUSE_OWNER, b), owner: HOUSE_OWNER })), ...published];
  return all.filter((b, i) => all.findIndex((x) => x.owner === b.owner && x.id === b.id) === i && (!b.race || RACES[b.race]));
};

/** Catalog entry of a pinned bot, for its name, race and avatar; house bots match any version. */
export function botInfo(ref: string | null | undefined): BotCatalogEntry | undefined {
  const r = ref ? parseRef(ref) : null;
  if (!r) return undefined;
  return r.owner === HOUSE_OWNER ? house.bots.find((b) => b.id === r.id) : published.find((b) => b.owner === r.owner && b.id === r.id);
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
