// Publish a users/<handle>/ folder of this repo to that user's branch checkout (users/mister-teddy
// in CI): every bot bundled into one file as bots/<id>/v<n>.ts, every race as plain data in
// races/<id>/v<n>.json, a new version only when the content changed, plus the index.json catalog.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CATALOG_FILE, type Catalog } from '@slopwar/api';
import { botMeta, bundleBot, contentEntries, raceJson } from '@slopwar/sandbox';

export interface PublishResult {
  kind: 'bots' | 'races';
  id: string;
  version: number;
  changed: boolean;
}

function writeVersion(branchDir: string, kind: 'bots' | 'races', id: string, ext: 'ts' | 'json', content: string): PublishResult {
  const dir = join(branchDir, kind, id);
  mkdirSync(dir, { recursive: true });
  const re = new RegExp(`^v(\\d+)\\.${ext}$`);
  const versions = readdirSync(dir).map((f) => re.exec(f)?.[1]).filter((v): v is string => !!v).map(Number);
  const latest = versions.length ? Math.max(...versions) : 0;
  const file = (v: number) => join(dir, `v${v}.${ext}`);
  const same = latest > 0 && existsSync(file(latest)) && readFileSync(file(latest), 'utf8') === content;
  const version = same ? latest : latest + 1;
  if (!same) writeFileSync(file(version), content);
  return { kind, id, version, changed: !same };
}

export async function publish(userDir: string, branchDir: string): Promise<PublishResult[]> {
  const out: PublishResult[] = [];
  const catalog: Catalog = { bots: [], races: [] };
  for (const { entry } of contentEntries(userDir, 'races')) {
    const json = await raceJson(entry);
    const race = JSON.parse(json) as { id: string; name: string };
    const r = writeVersion(branchDir, 'races', race.id, 'json', json);
    out.push(r);
    catalog.races.push({ id: race.id, version: r.version, name: race.name });
  }
  for (const { entry } of contentEntries(userDir, 'bots')) {
    const meta = await botMeta(entry);
    const r = writeVersion(branchDir, 'bots', meta.id, 'ts', await bundleBot(entry));
    out.push(r);
    catalog.bots.push({ ...meta, version: r.version });
  }
  writeFileSync(join(branchDir, CATALOG_FILE), JSON.stringify(catalog, null, 2) + '\n');
  return out;
}
