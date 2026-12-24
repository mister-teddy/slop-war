// Player content in the browser: every bot and every user race comes from its owner's user
// branch (the house ones from users/mister-teddy), pinned to a version, through the same
// loader as `slop match`. The service worker caches them for offline play.

import { HOUSE_OWNER, botFilePath, isHouse, catalogRef, contentKey, formatRef, parseRef, userBranch, type BotCatalogEntry, type Catalog, type RaceDef } from '@slopwar/api';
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

/** All HOUSE_OWNER has published: the house content and their own. */
let account: Catalog = { bots: [], races: [] };

/** The newest version of each race, for new matches and every page. A replay swaps in the ones it was recorded with while it is open. */
const newest = new Map<RaceId, { ref: string; data: RaceDef }>();
async function loadNewest(owner: string, races: Catalog['races']): Promise<void> {
  const fresh = races.map(({ id, version }) => ({ owner, id, version })).filter((r) => newest.get(r.id)?.ref !== formatRef(r));
  await loadRaces(source, fresh);
  for (const r of fresh) newest.set(r.id, { ref: formatRef(r), data: RACES[r.id]!.data });
}

/**
 * Load the account's catalog and register its races before anything reads the race registry. Returns an error message when it could not (offline on first visit).
 */
export async function bootContent(): Promise<string | null> {
  try {
    account = await readCatalog(source, HOUSE_OWNER);
    await loadNewest(HOUSE_OWNER, account.races);
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}

/** What `owner` has published on their user branch. */
export const userCatalog = (owner: string): Promise<Catalog> => readCatalog(latest, owner);
/** A race the Editor opens as `owner`'s own: theirs and not a house race (those are copied, not edited). */
export const isOwnRace = (owner: string | undefined, id: string): boolean =>
  !!owner && !isHouse(owner, 'races', id) && (!RACES[id] || !!RACES[id]!.ref?.startsWith(`${owner}/`));

/** An owner's own published races (registered, so games can seat them) and bots. */
export async function ownContent(owner: string): Promise<{ races: RaceDef[]; bots: BotCatalogEntry[] }> {
  const cat = await userCatalog(owner);
  const own = cat.races.filter((r) => isOwnRace(owner, r.id));
  await loadNewest(owner, own);
  return { races: own.map((r) => newest.get(r.id)!.data), bots: cat.bots.filter((b) => !isHouse(owner, 'bots', b.id)) };
}

/** A bot a game can seat, pinned by `ref`. */
export interface PlayableBot extends BotCatalogEntry {
  ref: string;
  owner: string;
}
export const accountBots = (): PlayableBot[] => account.bots.map((b) => ({ ...b, ref: catalogRef(HOUSE_OWNER, b), owner: HOUSE_OWNER }));
/** The bots everyone copies from. */
export const houseBots = (): PlayableBot[] => accountBots().filter((b) => isHouse(b.owner, 'bots', b.id));
export const accountBotRef = (id: string): string | null => accountBots().find((b) => b.id === id)?.ref ?? null;
export const DEFAULT_BOT_ID = 'commander';
/** The default opponent, or null when the catalog never loaded. */
export const defaultBotRef = (): string | null => accountBotRef(DEFAULT_BOT_ID) ?? accountBots()[0]?.ref ?? null;
let published: PlayableBot[] = [];
/** Every published bot, from the Arena registry. */
export const setPublishedBots = (bots: PlayableBot[]): void => void (published = bots);
/** The account's bots, then every published one; a bot tied to a race this page has not loaded is left out. */
export const playableBots = (): readonly PlayableBot[] => {
  const all = [...accountBots(), ...published];
  return all.filter((b, i) => all.findIndex((x) => contentKey(x) === contentKey(b)) === i && (!b.race || RACES[b.race]));
};

/** Catalog entry of a pinned bot, for its name, race and avatar, whatever its version. */
export function botInfo(ref: string | null | undefined): BotCatalogEntry | undefined {
  const r = ref ? parseRef(ref) : null;
  if (!r) return undefined;
  return [...accountBots(), ...published].find((b) => contentKey(b) === contentKey(r));
}
export const botName = (ref: string | null | undefined): string => botInfo(ref)?.name ?? (ref ? parseRef(ref)?.id ?? ref : 'Bot');

export const newestRef = (race: RaceId): string | undefined => newest.get(race)?.ref;
/** Pin each seat's race to its newest version. */
export const pinRaces = <T extends PlayerSetup>(players: T[]): T[] =>
  players.map((p) => ({ raceRef: newestRef(p.race), ...p }));

/** Load the seats' pinned races and start their bots. */
export const prepareSeatsFor = (players: BotSeats): Promise<Record<number, SandboxedBot>> => prepareSeats(compiler, seatSource, players);
/** The same for everyone who plays in a replay. */
export const prepareReplay = (r: ReplayFile): Promise<SeatDrivers[]> => Promise.all(castsOf(r).map(prepareSeatsFor));

const openReplays = new Set<symbol>();
let lastOpened: Promise<unknown> = Promise.resolve();
/** Runs `start` on the races a replay was recorded with, one replay after another. Once every open one is released, the newest races are back. */
export function openReplay<T>(r: ReplayFile, start: (bots: SeatDrivers[], release: () => void) => T | Promise<T>): Promise<T> {
  const self = Symbol();
  openReplays.add(self);
  const release = (): void => {
    openReplays.delete(self);
    if (openReplays.size) return;
    for (const [id, { ref, data }] of newest) if (RACES[id]!.ref !== ref) installRace(data).ref = ref;
  };
  const opened = lastOpened.then(async () => start(await prepareReplay(r), release));
  lastOpened = opened.catch(release);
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
