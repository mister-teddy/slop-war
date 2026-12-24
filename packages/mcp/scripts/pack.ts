// Serve the MCP server from the site, so a player runs `npx -y <site>/mcp.tgz` (no clone, no
// npm registry). npx caches that package by URL forever, so it is only a launcher: each start
// it fetches <site>/mcp.mjs (the whole server in one file) and runs that, falling back to the
// last copy when offline. The server therefore always matches the live Editor.
//   node packages/mcp/scripts/pack.ts <out-dir> <site-url>
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';
import * as apiDocs from '../src/api-docs.ts';

const out = resolve(process.argv[2] ?? 'dist');
const site = (process.argv[3] ?? 'https://slop-war.com').replace(/\/$/, '');
const own = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string; description: string };

await build({
  entryPoints: [new URL('../src/main.ts', import.meta.url).pathname],
  outfile: join(out, 'mcp.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  plugins: [
    {
      name: 'inline-api-docs',
      setup(b) {
        b.onLoad({ filter: /[\\/]api-docs\.ts$/ }, () => ({ contents: Object.entries(apiDocs).map(([name, text]) => `export const ${name} = () => ${JSON.stringify(text())};`).join('\n'), loader: 'js' }));
      },
    },
  ],
});

const launcher = `#!/usr/bin/env node
import { existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const file = join(tmpdir(), 'slop-war-mcp.mjs');
try {
  const res = await fetch(${JSON.stringify(`${site}/mcp.mjs`)}, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(String(res.status));
  writeFileSync(file, await res.text());
} catch (e) {
  if (!existsSync(file)) throw e;
}
await import(pathToFileURL(file).href);
`;
const dir = mkdtempSync(join(tmpdir(), 'slop-mcp-'));
writeFileSync(join(dir, 'launch.mjs'), launcher);
writeFileSync(
  join(dir, 'package.json'),
  JSON.stringify({ name: 'slop-war-mcp', version: own.version, description: own.description, type: 'module', bin: { 'slop-war-mcp': 'launch.mjs' }, files: ['launch.mjs'] }, null, 2),
);
const tgz = execFileSync('npm', ['pack', '--silent', '--pack-destination', dir], { cwd: dir, encoding: 'utf8' }).trim().split('\n').at(-1)!;
renameSync(join(dir, tgz), join(out, 'mcp.tgz'));
console.log(`${out}/mcp.tgz ${out}/mcp.mjs`);
