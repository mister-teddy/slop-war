// The one way player content gets into a game, in Node and in the browser: read it from its
// owner's user branch, pinned by a ContentRef. Bots are compiled with TypeScript and run in
// QuickJS; races are JSON data that must pass the same checks as `slop check` before the
// engine registers them.

import type tsModule from 'typescript';
import {
  CATALOG_FILE,
  botFilePath,
  formatRef,
  parseRef,
  raceFilePath,
  userBranch,
  type Catalog,
  type ContentRef,
  type RaceDef,
} from '@slopwar/api';
import { Issues } from '@slopwar/check/issues.ts';
import { checkRaceData } from '@slopwar/check/race.ts';
import { RACES, hashContent, installRace, type BotDriver, type PlayerSetup } from '@slopwar/engine';
import { createQuickJsBotDriver, type QuickJsBotOptions } from './runtime.ts';

export type TypeScriptModule = typeof tsModule;

/** GitHub repo whose `users/<handle>` branches hold every published bot and race. */
export const CONTENT_REPO = 'mister-teddy/slop-war';

export const rawBranchUrl = (owner: string, path: string, repo = CONTENT_REPO): string =>
  `https://raw.githubusercontent.com/${repo}/refs/heads/${userBranch(owner)}/${path}`;

/** Reads files of user branches. Versioned files never change, so they can be cached forever. */
export interface ContentSource {
  read(owner: string, path: string): Promise<string>;
}

export function githubSource(repo = CONTENT_REPO, fetchImpl: typeof fetch = fetch): ContentSource {
  return {
    async read(owner, path) {
      const url = rawBranchUrl(owner, path, repo);
      const res = await fetchImpl(url, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`${url}: ${res.status}`);
      return res.text();
    },
  };
}

export async function readCatalog(src: ContentSource, owner: string): Promise<Catalog> {
  const c = JSON.parse(await src.read(owner, CATALOG_FILE)) as Partial<Catalog>;
  return { bots: c.bots ?? [], races: c.races ?? [] };
}

const refOrThrow = (s: string, what: string): ContentRef => {
  const ref = parseRef(s);
  if (!ref) throw new Error(`${what}: '${s}' is not a ref (owner/id@version).`);
  return ref;
};

async function readPinned(src: ContentSource, ref: ContentRef, path: string, what: string): Promise<string> {
  try {
    return await src.read(ref.owner, path);
  } catch (e) {
    throw new Error(`Could not load ${what} ${formatRef(ref)}: ${(e as Error).message}`);
  }
}

/** Transpile bot TypeScript (or plain JS) to CommonJS for QuickJS. */
export function transpileBot(ts: TypeScriptModule, source: string, fileName = 'bot.ts'): string {
  return ts.transpileModule(source, {
    fileName,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      strict: false,
      esModuleInterop: true,
      removeComments: false,
    },
  }).outputText;
}

export type DriverOptions = Partial<Omit<QuickJsBotOptions, 'id' | 'name' | 'jsCode' | 'hash'>>;

/** Turn bot source text into a sandboxed driver. */
export function driverFromSource(ts: TypeScriptModule, ref: ContentRef, name: string, source: string, opts: DriverOptions = {}): Promise<BotDriver> {
  return createQuickJsBotDriver({
    id: formatRef(ref),
    name,
    jsCode: transpileBot(ts, source, `${ref.id}.ts`),
    hash: hashContent(source),
    ...opts,
  });
}

export async function loadBot(ts: TypeScriptModule, src: ContentSource, ref: ContentRef, opts: DriverOptions = {}): Promise<BotDriver> {
  const source = await readPinned(src, ref, botFilePath(ref), 'bot');
  return driverFromSource(ts, ref, ref.id, source, opts);
}

/** Check race data and register it with the engine; throws on any check error. */
export function registerCheckedRace(race: RaceDef, label: string): void {
  const issues = new Issues();
  checkRaceData(race, issues);
  const errors = issues.list.filter((i) => i.severity === 'error');
  if (errors.length) throw new Error(`${label} fails its checks: ${errors.slice(0, 3).map((i) => `${i.code} ${i.message}`).join('; ')}`);
  installRace(race);
}

/** Fetches side by side, registers in the order given. */
export async function loadRaces(src: ContentSource, refs: readonly ContentRef[]): Promise<void> {
  const texts = await Promise.all(refs.map((ref) => readPinned(src, ref, raceFilePath(ref), 'race')));
  for (const [i, ref] of refs.entries()) {
    const race = JSON.parse(texts[i]!) as RaceDef;
    if (race.id !== ref.id) throw new Error(`Race ${formatRef(ref)} declares id '${race.id}'.`);
    if (RACES[race.id]?.ref === formatRef(ref)) continue;
    registerCheckedRace(race, formatRef(ref));
    RACES[race.id]!.ref = formatRef(ref);
  }
}

/** Everything a game needs before it starts: the seats' pinned races, then their bots. */
export async function prepareSeats(
  ts: () => Promise<TypeScriptModule>,
  src: ContentSource,
  players: readonly Pick<PlayerSetup, 'raceRef' | 'bot'>[],
): Promise<Record<number, BotDriver>> {
  const races = [...new Set(players.map((p) => p.raceRef).filter((r): r is string => !!r))];
  await loadRaces(src, races.map((r) => refOrThrow(r, 'Race')));
  const out: Record<number, BotDriver> = {};
  if (!players.some((p) => p.bot)) return out;
  const compiler = await ts();
  await Promise.all(
    players.map(async (p, i) => {
      if (p.bot) out[i] = await loadBot(compiler, src, refOrThrow(p.bot, `Seat ${i + 1}`));
    }),
  );
  return out;
}
