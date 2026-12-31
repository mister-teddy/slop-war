// Player content in the browser: every bot and every user race comes from its owner's user
// branch (the house ones from users/mister-teddy), pinned to a version, through the same
// loader as `slop match`. The service worker caches them for offline play.

import { HOUSE_OWNER, botFilePath, isHouse, catalogRef, contentKey, formatRef, parseRef, raceFilePath, raceKey, racesFor, userBranch, type BotCatalogEntry, type Catalog, type ContentRef, type Picture, type RaceDef, type Rating } from '@slopwar/api';
import { RACES, installRace, type RaceId } from '@slopwar/engine/data/index.ts';
import { Game, type SeatDrivers } from '@slopwar/engine/game.ts';
import type { GameMap } from '@slopwar/engine/map/gamemap.ts';
import type { PlayerSetup } from '@slopwar/engine/player.ts';
import { castsOf, type BotSeats, type ReplayFile } from '@slopwar/engine/replay.ts';
import { debugBuild } from '@slopwar/sandbox/debug';
import { CONTENT_REPO, githubSource, loadRaces, prepareSeats, readCatalog, type BotCompiler, type ContentSource, type SandboxedBot, type TypeScriptModule } from '@slopwar/sandbox/loader';

const DEV = (import.meta as unknown as { env: { DEV: boolean } }).env.DEV;
/** In `pnpm dev` the dev server serves this repo's users/ folder; owners not checked out here come from their branches. */
const checkout = (branches: ContentSource): ContentSource =>
  DEV
    ? {
        async read(owner, path) {
          const res = await fetch(`/__content/${owner}/${path}`);
          return res.ok ? res.text() : branches.read(owner, path);
        },
      }
    : branches;
const github = githubSource();
const source = checkout(github);

/** A file or a folder's list as it is on a branch now, where raw.githubusercontent.com is up to 5 minutes behind. GitHub answers 60 of these an hour. */
export const branchNow = (branch: string, path: string): Promise<Response> =>
  fetch(`https://api.github.com/repos/${CONTENT_REPO}/contents/${path}?ref=${encodeURIComponent(branch)}`, { headers: { accept: 'application/vnd.github.raw+json' }, cache: 'no-cache' });
const latest = checkout({
  async read(owner, path) {
    const res = await branchNow(userBranch(owner), path);
    return res.ok ? res.text() : github.read(owner, path);
  },
});

const BRAINS = import.meta.glob<string>('../../../../packages/ai/src/*.ts', { query: '?raw', import: 'default' });
let botCompiler: Promise<BotCompiler> | null = null;
/** TypeScript and the shared brains are only downloaded the first time a bot has to be compiled. */
const compiler = (): Promise<BotCompiler> =>
  (botCompiler ??= import('typescript').then((m) => ({
    ts: (m.default ?? m) as TypeScriptModule,
    brain: async (version) => (await BRAINS[`../../../../packages/ai/src/${version}.ts`]?.()) ?? null,
  })));

/** Bots that only exist in the Editor, seated as `draft/<id>@<n>` and read like any published file. */
export const DRAFT_OWNER = 'draft';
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

const DEFAULT_LEDGER = 'https://raw.githubusercontent.com/mister-teddy/slop-war/ledger';
export function resolveLedgerUrl(): string {
  const envUrl = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_LEDGER_URL ?? '';
  return (envUrl || DEFAULT_LEDGER).trim().replace(/\/+$/, '');
}
export async function readLedger<T>(file: string): Promise<T | null> {
  try {
    const res = await fetch(`${resolveLedgerUrl()}/${file}`, { cache: 'no-cache' });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}
export const readRatings = async (): Promise<Rating[]> => (await readLedger<{ bots: Rating[] }>('registry.json'))?.bots ?? [];

/** What everyone has published, HOUSE_OWNER first. */
const catalogs = new Map<string, Catalog>([[HOUSE_OWNER, { bots: [], races: [] }]]);
const readInto = async (from: ContentSource, owner: string): Promise<void> => void catalogs.set(owner, await readCatalog(from, owner));

/** Everyone with a branch. GitHub answers this 60 times an hour; past that the ladder names whoever has a bot on it. */
async function listOwners(): Promise<string[]> {
  const branches = `heads/${userBranch('')}`;
  const res = await fetch(`https://api.github.com/repos/${CONTENT_REPO}/git/matching-refs/${branches}`, { signal: AbortSignal.timeout(3000) }).catch(() => null);
  if (!res?.ok) return (await readRatings()).map((b) => b.owner);
  return ((await res.json()) as { ref: string }[]).map((b) => b.ref.slice(`refs/${branches}`.length));
}

/** A race anyone can pick, under the `key` it is registered by. */
export type PublishedRace = ContentRef & { key: RaceId; name: string };
export const publishedRaces = (): PublishedRace[] =>
  [...catalogs].flatMap(([owner, { races }]) => races.map((r) => ({ ...r, owner, key: raceKey({ owner, id: r.id }) })));
export const newestRef = (key: RaceId): string | undefined => {
  const race = publishedRaces().find((r) => r.key === key);
  return race && formatRef(race);
};
/** The key of the race `owner` calls `id`: their own, else the house's. */
export const raceKeyOf = (owner: string, id: string): RaceId | undefined => {
  const race = racesFor(catalogs, owner).find((r) => r.id === id);
  return race && raceKey(race);
};

const readRace = async (r: ContentRef): Promise<RaceDef> => JSON.parse(await source.read(r.owner, raceFilePath(r))) as RaceDef;
const emblems = new Map<string, Promise<Picture | undefined>>();
/** The emblem of a published race, for lists that show it before it is registered. */
export function publishedEmblem(key: RaceId): Promise<Picture | undefined> {
  const ref = newestRef(key);
  if (!ref) return Promise.resolve(undefined);
  if (!emblems.has(ref)) emblems.set(ref, readRace(parseRef(ref)!).then((r) => r.emblem, () => undefined));
  return emblems.get(ref)!;
}

let lastTurn: Promise<unknown> = Promise.resolve();
/** Whatever swaps registered races runs one after another. */
function inTurn<T>(run: () => Promise<T>): Promise<T> {
  const done = lastTurn.then(run);
  lastTurn = done.catch(() => {});
  return done;
}
const openReplays = new Set<symbol>();

/** The newest version of each race shown so far. A replay swaps in the ones it was recorded with while it is open. */
const newest = new Map<RaceId, { ref: string; data: RaceDef }>();
/** Registers the newest version of these races. A race an open replay may be playing stays as it is. */
export async function showRaces(keys: readonly RaceId[]): Promise<void> {
  const stale = () => keys.flatMap((key) => {
    const ref = newestRef(key);
    return ref && RACES[key]?.ref !== ref && !(RACES[key] && openReplays.size) ? [{ key, ref }] : [];
  });
  if (!stale().length) return;
  await inTurn(async () => {
    const wanted = stale();
    await loadRaces(source, wanted.map((r) => parseRef(r.ref)!));
    for (const { key, ref } of wanted) newest.set(key, { ref, data: RACES[key]!.data });
  });
}

/**
 * Read what everyone has published and register HOUSE_OWNER's races before anything reads the race registry. Returns an error message when it could not (offline on first visit).
 */
export async function bootContent(me?: string): Promise<string | null> {
  const read = (owner: string) => readInto(owner === me ? latest : source, owner);
  const everyone = listOwners().then(async (listed) => {
    const owners = [...new Set(me ? [...listed, me] : listed)].filter((o) => o !== HOUSE_OWNER);
    // in their place at once, so lists keep one order whoever answers first
    for (const o of owners) catalogs.set(o, { bots: [], races: [] });
    await Promise.allSettled(owners.map(read));
  }).catch(() => {});
  try {
    await read(HOUSE_OWNER);
    await showRaces(publishedRaces().filter((r) => r.owner === HOUSE_OWNER).map((r) => r.key));
    await everyone;
    await Promise.allSettled([...new Set(allBots().flatMap((b) => b.race ?? []))].map((race) => showRaces([race])));
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}

/** Lists what `owner` published a moment ago. */
export const refreshCatalog = (owner: string): Promise<void> => readInto(latest, owner);

/** What `owner` has published now, for their Editor: without the house content, which is copied instead. */
export async function ownContent(owner: string): Promise<{ races: RaceDef[]; bots: BotCatalogEntry[] }> {
  await refreshCatalog(owner);
  const { races, bots } = catalogs.get(owner)!;
  return {
    races: await Promise.all(races.filter((r) => !isHouse(owner, 'races', r.id)).map((r) => readRace({ ...r, owner }))),
    bots: bots.filter((b) => !isHouse(owner, 'bots', b.id)),
  };
}

/** A bot a game can seat, pinned by `ref`. */
export interface PlayableBot extends BotCatalogEntry {
  ref: string;
  owner: string;
}
const allBots = (): PlayableBot[] =>
  [...catalogs].flatMap(([owner, { bots }]) =>
    bots.map((b) => ({ ...b, ...(b.race ? { race: raceKeyOf(owner, b.race) ?? b.race } : {}), owner, ref: catalogRef(owner, b) })));
/** Every published bot; one tied to a race that could not be loaded is left out. */
export const playableBots = (): PlayableBot[] => allBots().filter((b) => !b.race || RACES[b.race]);
const accountBots = (): PlayableBot[] => playableBots().filter((b) => b.owner === HOUSE_OWNER);
/** The bots everyone copies from. */
export const houseBots = (): PlayableBot[] => playableBots().filter((b) => isHouse(b.owner, 'bots', b.id));
export const accountBotRef = (id: string): string | null => accountBots().find((b) => b.id === id)?.ref ?? null;
export const DEFAULT_BOT_ID = 'commander';
/** The default opponent, or null when the catalog never loaded. */
export const defaultBotRef = (): string | null => accountBotRef(DEFAULT_BOT_ID) ?? accountBots()[0]?.ref ?? null;

/** Catalog entry of a pinned bot, for its name, race and avatar, whatever its version. */
export function botInfo(ref: string | null | undefined): BotCatalogEntry | undefined {
  const r = ref ? parseRef(ref) : null;
  if (!r) return undefined;
  return allBots().find((b) => contentKey(b) === contentKey(r));
}
export const botName = (ref: string | null | undefined): string => botInfo(ref)?.name ?? (ref ? parseRef(ref)?.id ?? ref : 'Bot');

/** Pin each seat's race to its newest version. */
export const pinRaces = <T extends PlayerSetup>(players: T[]): T[] =>
  players.map((p) => ({ raceRef: newestRef(p.race), ...p }));

/** Load the seats' pinned races and start their bots. */
export const prepareSeatsFor = (players: BotSeats): Promise<Record<number, SandboxedBot>> => prepareSeats(compiler, seatSource, players);
/** The same for everyone who plays in a replay. */
export const prepareReplay = (r: ReplayFile): Promise<SeatDrivers[]> => Promise.all(castsOf(r).map(prepareSeatsFor));

/** Runs `start` on the races a replay was recorded with, one replay after another. Once every open one is released, the newest races are back. */
export function openReplay<T>(r: ReplayFile, start: (bots: SeatDrivers[], release: () => void) => T | Promise<T>): Promise<T> {
  const self = Symbol();
  openReplays.add(self);
  const release = (): void => {
    openReplays.delete(self);
    if (openReplays.size) return;
    for (const [id, { ref, data }] of newest) if (RACES[id]!.ref !== ref) installRace(data).ref = ref;
  };
  const opened = inTurn(async () => start(await prepareReplay(r), release));
  opened.catch(release);
  return opened;
}

/** The one way the client builds a game: pinned races registered, every bot running in the sandbox. */
export async function seatGame(init: { map: GameMap; players: PlayerSetup[]; seed: number }): Promise<{ game: Game; bots: Record<number, SandboxedBot> }> {
  const players = pinRaces(init.players);
  const bots = await prepareSeatsFor(players);
  return { game: new Game({ ...init, players, bots }), bots };
}
export const startGame = async (init: Parameters<typeof seatGame>[0]): Promise<Game> => (await seatGame(init)).game;

export const buildForDebug = async (source: string, traced: boolean): ReturnType<typeof debugBuild> => debugBuild(await compiler(), source, traced);
