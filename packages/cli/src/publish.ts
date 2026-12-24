// Publish a users/<handle>/ folder of this repo to that user's branch checkout (users/mister-teddy
// in CI): every bot bundled into one file as bots/<id>/v<n>.ts, every race as plain data in
// races/<id>/v<n>.json, a new version only when the content changed, plus the index.json catalog
// (entries published from the Editor stay listed).
// A bot's name, desc and avatar are catalog data: changing only those updates index.json, not the version.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CATALOG_FILE, type BotCatalogEntry, type Catalog } from '@slopwar/api';
import { botMeta, bundleBot, contentEntries, raceJson, type BotMeta } from '@slopwar/sandbox';

export interface PublishResult {
  kind: 'bots' | 'races';
  id: string;
  version: number;
  changed: boolean;
}

type Same = (published: string, next: string) => boolean;

function writeVersion(branchDir: string, kind: 'bots' | 'races', id: string, ext: 'ts' | 'json', content: string, same: Same = (a, b) => a === b): PublishResult {
  const dir = join(branchDir, kind, id);
  mkdirSync(dir, { recursive: true });
  const re = new RegExp(`^v(\\d+)\\.${ext}$`);
  const versions = readdirSync(dir).map((f) => re.exec(f)?.[1]).filter((v): v is string => !!v).map(Number);
  const latest = versions.length ? Math.max(...versions) : 0;
  const file = (v: number) => join(dir, `v${v}.${ext}`);
  const unchanged = latest > 0 && existsSync(file(latest)) && same(readFileSync(file(latest), 'utf8'), content);
  const version = unchanged ? latest : latest + 1;
  if (!unchanged) writeFileSync(file(version), content);
  return { kind, id, version, changed: !unchanged };
}

/** True when `next` differs from `published` only in the bot's catalog strings. */
function sameBehaviour(published: string, next: string, was: BotCatalogEntry | undefined, now: BotMeta): boolean {
  if (published === next) return true;
  if (!was) return false;
  let back = next;
  for (const k of ['name', 'desc', 'avatar', 'color'] as const) {
    const a = was[k];
    const b = now[k];
    if (a === b) continue;
    if (!a || !b) return false;
    for (const q of ['"', "'"]) back = back.split(q + b + q).join(q + a + q);
  }
  return back === published;
}

export async function publish(userDir: string, branchDir: string): Promise<PublishResult[]> {
  const out: PublishResult[] = [];
  const catalog: Catalog = { bots: [], races: [] };
  const catalogPath = join(branchDir, CATALOG_FILE);
  const before = existsSync(catalogPath) ? (JSON.parse(readFileSync(catalogPath, 'utf8')) as Partial<Catalog>) : {};
  for (const { entry } of contentEntries(userDir, 'races')) {
    const json = await raceJson(entry);
    const race = JSON.parse(json) as { id: string; name: string };
    const r = writeVersion(branchDir, 'races', race.id, 'json', json);
    out.push(r);
    catalog.races.push({ id: race.id, version: r.version, name: race.name });
  }
  for (const { entry } of contentEntries(userDir, 'bots')) {
    const meta = await botMeta(entry);
    const was = before.bots?.find((b) => b.id === meta.id);
    const r = writeVersion(branchDir, 'bots', meta.id, 'ts', await bundleBot(entry), (published, next) => sameBehaviour(published, next, was, meta));
    out.push(r);
    catalog.bots.push({ ...meta, version: r.version });
  }
  // Entries the Editor published straight to the branch have no source here: keep them.
  for (const r of before.races ?? []) if (!catalog.races.some((x) => x.id === r.id)) catalog.races.push(r);
  for (const bot of before.bots ?? []) if (!catalog.bots.some((x) => x.id === bot.id)) catalog.bots.push(bot);
  writeFileSync(catalogPath, JSON.stringify(catalog, null, 2) + '\n');
  return out;
}
