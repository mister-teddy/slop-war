// The one way player content gets into a game, in Node and in the browser: read it from its
// owner's user branch, pinned by a ContentRef. Bots are compiled with TypeScript and run in
// QuickJS; races are JSON data that must pass the same checks as `slop check` before the
// engine registers them.

import type tsModule from 'typescript';
import {
  CATALOG_FILE,
  botFilePath,
  brainVersion,
  formatRef,
  parseRef,
  raceFilePath,
  raceKey,
  userBranch,
  type Catalog,
  type ContentRef,
  type RaceDef,
} from '@slopwar/api';
import { Issues } from '@slopwar/check/issues.ts';
import { checkRaceData } from '@slopwar/check/race.ts';
import { RACES, hashContent, installRace, type PlayerSetup } from '@slopwar/engine';
import { createQuickJsBotDriver, type BotCode, type QuickJsBotOptions, type SandboxedBot } from './runtime.ts';

export type { SandboxedBot };

export type TypeScriptModule = typeof tsModule;

/** What it takes to compile a bot, in Node and in the browser. */
export interface BotCompiler {
  ts: TypeScriptModule;
  /** Source of a shared brain (`v1`), or null when there is no such version. */
  brain(version: string): Promise<string | null>;
}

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
function transpile(ts: TypeScriptModule, source: string, fileName = 'bot.ts'): string {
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

const brains = new Map<string, string>();

/** The bot as the sandbox runs it, with the brain versions it imports. */
export async function compileBot(c: BotCompiler, source: string, fileName?: string): Promise<BotCode> {
  const jsCode = transpile(c.ts, source, fileName);
  const modules: Record<string, string> = {};
  for (const [, name = ''] of jsCode.matchAll(/\brequire\(["']([^"']+)["']\)/g)) {
    const version = brainVersion(name);
    if (!version) continue;
    if (!brains.has(version)) {
      const text = await c.brain(version);
      // no such version: the bot faults on its import like on any other it may not use
      if (text === null) continue;
      brains.set(version, transpile(c.ts, text, `${version}.ts`));
    }
    modules[name] = brains.get(version)!;
  }
  return { jsCode, modules };
}

export type DriverOptions = Partial<Omit<QuickJsBotOptions, 'id' | 'name' | keyof BotCode | 'hash'>>;

/** Turn bot source text into a sandboxed driver. */
export async function driverFromSource(c: BotCompiler, ref: ContentRef, name: string, source: string, opts: DriverOptions = {}): Promise<SandboxedBot> {
  return createQuickJsBotDriver({
    id: formatRef(ref),
    name,
    ...(await compileBot(c, source, `${ref.id}.ts`)),
    hash: hashContent(source),
    ...opts,
  });
}

export async function loadBot(c: BotCompiler, src: ContentSource, ref: ContentRef, opts: DriverOptions = {}): Promise<SandboxedBot> {
  const source = await readPinned(src, ref, botFilePath(ref), 'bot');
  return driverFromSource(c, ref, ref.id, source, opts);
}

/** Check race data and register it with the engine as `key`; throws on any check error. */
export function registerCheckedRace(race: RaceDef, label: string, key = race.id): ReturnType<typeof installRace> {
  const issues = new Issues();
  checkRaceData(race, issues);
  const errors = issues.list.filter((i) => i.severity === 'error');
  if (errors.length) throw new Error(`${label} fails its checks: ${errors.slice(0, 3).map((i) => `${i.code} ${i.message}`).join('; ')}`);
  return installRace({ ...race, id: key });
}

/** Fetches side by side, registers in the order given. */
export async function loadRaces(src: ContentSource, refs: readonly ContentRef[]): Promise<void> {
  const missing = (ref: ContentRef) => RACES[raceKey(ref)]?.ref !== formatRef(ref);
  const wanted = refs.filter(missing);
  const texts = await Promise.all(wanted.map((ref) => readPinned(src, ref, raceFilePath(ref), 'race')));
  for (const [i, ref] of wanted.entries()) {
    if (!missing(ref)) continue;
    const race = JSON.parse(texts[i]!) as RaceDef;
    if (race.id !== ref.id) throw new Error(`Race ${formatRef(ref)} declares id '${race.id}'.`);
    registerCheckedRace(race, formatRef(ref), raceKey(ref)).ref = formatRef(ref);
  }
}

/** Everything a game needs before it starts: the seats' pinned races, then their bots. */
export async function prepareSeats(
  compiler: () => Promise<BotCompiler>,
  src: ContentSource,
  players: readonly Pick<PlayerSetup, 'raceRef' | 'bot'>[],
): Promise<Record<number, SandboxedBot>> {
  const races = [...new Set(players.map((p) => p.raceRef).filter((r): r is string => !!r))];
  await loadRaces(src, races.map((r) => refOrThrow(r, 'Race')));
  const out: Record<number, SandboxedBot> = {};
  if (!players.some((p) => p.bot)) return out;
  const c = await compiler();
  await Promise.all(
    players.map(async (p, i) => {
      if (p.bot) out[i] = await loadBot(c, src, refOrThrow(p.bot, `Seat ${i + 1}`));
    }),
  );
  return out;
}
