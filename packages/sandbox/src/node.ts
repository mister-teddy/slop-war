// Node side of the content loader: bundle a bot folder from disk the way `slop publish` does,
// and serve this repo's users/<handle>/ folders as if they were the published user branches,
// so tests and local matches run content through exactly the path the game uses.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import ts from 'typescript';
import { parseRef, type BotCatalogEntry, type BotDef, type Catalog, type ContentRef, type RaceDef } from '@slopwar/api';
import type { BotDriver } from '@slopwar/engine';
import { driverFromSource, githubSource, prepareSeats, registerCheckedRace, type BotCompiler, type ContentSource, type DriverOptions } from './loader.ts';

const packages = createRequire(import.meta.url);
const compiler: BotCompiler = {
  ts,
  async brain(version) {
    try {
      return readFileSync(packages.resolve(`@slopwar/ai/${version}`), 'utf8');
    } catch {
      return null;
    }
  },
};

/** The one file a bot is published as: its source as written, or a bundle when it is split over several files. */
export async function bundleBot(entry: string): Promise<string> {
  const res = await build({
    entryPoints: [resolve(entry)],
    bundle: true,
    // the bundle names its files by path: from the bot's folder, the same wherever it is built
    absWorkingDir: dirname(resolve(entry)),
    write: false,
    metafile: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2020',
    external: ['@slopwar/api', '@slopwar/ai/*'],
    legalComments: 'none',
    logLevel: 'silent',
  });
  if (Object.keys(res.metafile.inputs).length === 1) return readFileSync(entry, 'utf8');
  const out = res.outputFiles[0]?.text;
  if (!out) throw new Error(`esbuild produced no output for ${entry}`);
  return out;
}

/** Plain JSON of a race module's default export (what gets published). */
export async function raceJson(entry: string): Promise<string> {
  const mod = (await import(pathToFileURL(resolve(entry)).href)) as { default?: RaceDef };
  if (!mod.default?.id) throw new Error(`${entry}: default export is not a race`);
  return JSON.stringify(mod.default);
}

export type BotMeta = Omit<BotCatalogEntry, 'version'>;

export async function botMeta(entry: string): Promise<BotMeta> {
  const mod = (await import(pathToFileURL(resolve(entry)).href)) as { default?: Partial<BotDef> };
  const d = mod.default;
  if (!d || typeof d.id !== 'string' || typeof d.name !== 'string') throw new Error(`${entry}: default export is not a bot`);
  return { id: d.id, name: d.name, desc: typeof d.desc === 'string' ? d.desc : '', ...(d.race ? { race: d.race } : {}), ...(d.avatar ? { avatar: d.avatar } : {}), ...(d.color ? { color: d.color } : {}) };
}

/** Folders `<root>/<kind>/<id>/index.ts`. */
export function contentEntries(root: string, kind: 'bots' | 'races'): { id: string; entry: string }[] {
  const dir = resolve(root, kind);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(dir, d.name, 'index.ts')))
    .map((d) => ({ id: d.name, entry: join(dir, d.name, 'index.ts') }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * This repo's `users/<owner>/` folder as a ContentSource: what the next publish would put on the
 * branch, every version number reading the current source. For tests and local matches.
 */
export function localSource(usersDir = 'users'): ContentSource {
  return {
    async read(owner, path) {
      const root = resolve(usersDir, owner);
      if (!existsSync(root)) throw new Error(`${root}: not checked out`);
      if (path === 'index.json') {
        const cat: Catalog = { bots: [], races: [] };
        for (const b of contentEntries(root, 'bots')) cat.bots.push({ ...(await botMeta(b.entry)), version: 1 });
        for (const r of contentEntries(root, 'races')) cat.races.push({ id: r.id, version: 1, name: (JSON.parse(await raceJson(r.entry)) as RaceDef).name });
        return JSON.stringify(cat);
      }
      const m = /^(bots|races)\/([a-z0-9-]+)\/v\d+\.(ts|json)$/.exec(path);
      if (!m) throw new Error(`${path}: not a content file`);
      const entry = join(root, m[1]!, m[2]!, 'index.ts');
      if (!existsSync(entry)) throw new Error(`${entry}: not found`);
      return m[1] === 'bots' ? bundleBot(entry) : raceJson(entry);
    },
  };
}

/** Where content for `slop match`/`slop replay` comes from: the repo (`--local`) or GitHub. */
export const nodeSource = (local: boolean): ContentSource => (local ? localSource() : githubSource());

/** Start every seat's pinned race and bot. */
export const prepareNodeSeats = (src: ContentSource, players: Parameters<typeof prepareSeats>[2]): Promise<Record<number, BotDriver>> =>
  prepareSeats(() => Promise.resolve(compiler), src, players);

/** Register a user race straight from its source folder (same checks as a downloaded one). */
export async function registerLocalRace(entry: string): Promise<void> {
  const race = JSON.parse(await raceJson(entry)) as RaceDef;
  registerCheckedRace(race, entry);
}

/** A bot file on disk, bundled and run in the sandbox under the ref `local/<id>@1`. */
export async function loadBotFile(entry: string, opts: DriverOptions = {}): Promise<{ driver: BotDriver; ref: ContentRef; meta: BotMeta }> {
  const meta = await botMeta(entry);
  const ref = parseRef(`local/${meta.id}@1`)!;
  const driver = await driverFromSource(compiler, ref, meta.name, await bundleBot(entry), opts);
  return { driver, ref, meta };
}
