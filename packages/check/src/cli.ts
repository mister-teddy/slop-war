#!/usr/bin/env node
// slop check [race entry files or race folders...] [--prices] [--json] [--no-typecheck]
// Default: every races/*/index.ts. Exit code 1 if any errors.

import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { RESEARCH_COST } from '@slopwars/api';
import { checkRaceFile, formatIssue, summary, type Issue } from './index.ts';

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith('--')));
let targets = args.filter((a) => !a.startsWith('--'));

if (targets.length === 0) {
  const dir = resolve('races');
  targets = existsSync(dir) ? readdirSync(dir).map((d) => join(dir, d)).filter((d) => statSync(d).isDirectory()) : [];
}
const entries = targets.map((t) => (existsSync(t) && statSync(t).isDirectory() ? join(t, 'index.ts') : t));

const all: Issue[] = [];
const json: unknown[] = [];
for (const entry of entries) {
  if (!existsSync(entry)) {
    all.push({ code: 'SW0005', severity: 'error', message: `No race entry at '${entry}'.`, fix: `Create ${entry} that ends with export default b.race({ ... }).` });
    continue;
  }
  const res = await checkRaceFile(entry, { typecheck: !flags.has('--no-typecheck') });
  const shown = res.issues.filter((i) => i.severity !== 'info');
  all.push(...shown);
  if (flags.has('--json')) {
    json.push({ entry, issues: res.issues.map(({ owner: _o, path: _p, ...rest }) => rest),
      prices: res.report ? Object.fromEntries([...res.report.prices].map(([id, p]) => [id, { minerals: p.minerals, gas: p.gas, time: p.time }])) : {} });
    continue;
  }
  for (const i of shown) console.log(formatIssue(i) + '\n');
  if (flags.has('--prices') && res.race && res.report) {
    const r = res.race;
    console.log(`\n${r.name} (${r.id}) — computed prices`);
    console.log('  unit'.padEnd(20) + 'tier  supply   min   gas  time   value');
    const rows = Object.entries(r.units).sort((a, b) => a[1].tier - b[1].tier || (res.report!.prices.get(a[0])!.value - res.report!.prices.get(b[0])!.value));
    for (const [id, u] of rows) {
      const p = res.report.prices.get(id)!;
      const note = u.morphFrom ? `  (morph from ${u.morphFrom}; full ${Math.round(p.full)})` : u.from === undefined && r.mechanics.production !== 'eggs' ? '  (summon only)' : '';
      console.log(`  ${id.padEnd(18)}${String(u.tier).padStart(4)}${String(u.supply).padStart(8)}${String(p.minerals).padStart(6)}${String(p.gas).padStart(6)}${String(p.time).padStart(6)}${String(Math.round(p.value)).padStart(8)}${note}`);
    }
    for (const [id, rs] of Object.entries(r.research)) {
      const c = RESEARCH_COST[rs.tier];
      console.log(`  ${(id + ' (research)').padEnd(22)}${String(rs.tier).padStart(4)}${''.padStart(8)}${String(c.minerals).padStart(6)}${String(c.gas).padStart(6)}${String(c.time).padStart(6)}`);
    }
    for (const [id, p] of res.report.defensePrices) {
      console.log(`  ${(id + ' (defense)').padEnd(30)}${String(p.minerals).padStart(6)}${String(p.gas).padStart(6)}${String(p.time).padStart(6)}${String(Math.round(p.value)).padStart(8)}`);
    }
    console.log('');
  }
}
if (flags.has('--json')) console.log(JSON.stringify(json, null, 2));
else console.log(summary(all));
process.exit(all.some((i) => i.severity === 'error') ? 1 : 0);
