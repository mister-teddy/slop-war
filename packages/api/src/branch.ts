// Where player content lives: every bot and every user race, the house ones included, is a
// versioned file on its owner's `users/<handle>` branch of the game repo. A ContentRef pins one
// exact version, so replays and lockstep rooms run the same content on every machine.

import type { BotColor } from './bot.ts';

/** Owner of the house content, published on their branch next to their own. */
export const HOUSE_OWNER = 'mister-teddy';
/** The house bots and races everyone plays and forks from; the rest of HOUSE_OWNER's content is personal. */
export const HOUSE_BOTS: readonly string[] = ['cadet', 'captain', 'commander'];
export const HOUSE_RACES: readonly string[] = ['bears', 'fish', 'bugs'];
export const isHouse = (owner: string, kind: 'bots' | 'races', id: string): boolean =>
  owner === HOUSE_OWNER && (kind === 'bots' ? HOUSE_BOTS : HOUSE_RACES).includes(id);
/** The author to name under a bot or race. */
export const byline = (kind: 'bots' | 'races', c: { owner: string; id: string }): string => `@${isHouse(c.owner, kind, c.id) ? 'slop-war' : c.owner}`;
/** Catalog of an owner's published content, at the root of their branch. */
export const CATALOG_FILE = 'index.json';

export interface BotCatalogEntry {
  id: string;
  version: number;
  name: string;
  desc: string;
  race?: string;
  avatar?: string;
  color?: BotColor;
}

/** A published bot on the ladder, in `ledger:registry.json`. */
export interface Rating extends BotCatalogEntry {
  owner: string;
  elo: number;
  wins: number;
  losses: number;
}

export interface RaceCatalogEntry {
  id: string;
  version: number;
  name: string;
}

export interface Catalog {
  bots: BotCatalogEntry[];
  races: RaceCatalogEntry[];
}

export interface ContentRef {
  owner: string;
  id: string;
  version: number;
}

/** The version of a shared brain a bot imports (`@slopwar/ai/v1` -> `v1`). */
export const brainVersion = (module: string): string | undefined => /^@slopwar\/ai\/(v\d+)$/.exec(module)?.[1];

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const userBranch = (owner: string): string => `users/${owner}`;
export const botFilePath = (ref: ContentRef): string => `bots/${ref.id}/v${ref.version}.ts`;
export const raceFilePath = (ref: ContentRef): string => `races/${ref.id}/v${ref.version}.json`;
/** `owner/id`: the same content in any version. */
export const contentKey = (c: { owner: string; id: string }): string => `${c.owner}/${c.id}`;
/** `owner/id@version`, the form stored in game setups, replays and room slots. */
export const formatRef = (ref: ContentRef): string => `${contentKey(ref)}@${ref.version}`;

export function parseRef(s: string): ContentRef | null {
  const m = /^([a-z0-9-]{1,40})\/([a-z0-9-]{1,40})@(\d{1,6})$/.exec(s.trim());
  if (!m || !SLUG.test(m[1]!) || !SLUG.test(m[2]!)) return null;
  const version = Number(m[3]);
  return version >= 1 ? { owner: m[1]!, id: m[2]!, version } : null;
}

/** What the game files a race under: HOUSE_OWNER's by its id, anyone else's by `owner/id`, so two players can use one name. */
export const raceKey = (r: { owner: string; id: string }): string => (r.owner === HOUSE_OWNER ? r.id : contentKey(r));
/** The races a bot of `owner` can name by id: its owner's, then HOUSE_OWNER's. */
export const racesFor = (catalogs: ReadonlyMap<string, Catalog>, owner: string): (RaceCatalogEntry & { owner: string })[] =>
  [owner, HOUSE_OWNER].flatMap((o) => (catalogs.get(o)?.races ?? []).map((r) => ({ ...r, owner: o })));

export const catalogRef = (owner: string, e: { id: string; version: number }): string => formatRef({ owner, id: e.id, version: e.version });
