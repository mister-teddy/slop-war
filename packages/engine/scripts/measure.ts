#!/usr/bin/env node
// Layer 2 headless pricing benchmark:
//   node packages/engine/scripts/measure.ts                 measure every house race
//   node packages/engine/scripts/measure.ts bears           measure one race
//   node packages/engine/scripts/measure.ts bears kodiak    measure one unit
import { resolve } from 'node:path';
import { contentEntries, registerLocalRace } from '../../sandbox/src/node.ts';
import { RACE_IDS, RACES } from '../src/data/index.ts';
import { measureRace, measureUnit, type UnitMeasurement } from '../src/measure.ts';

for (const r of contentEntries(resolve(import.meta.dirname, '../../../users/mister-teddy'), 'races')) await registerLocalRace(r.entry);

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const json = process.argv.includes('--json');

const t0 = performance.now();
const results: UnitMeasurement[] = [];

if (args.length >= 2) {
  results.push(measureUnit(args[0]!, args[1]!));
} else {
  const targets = args.length === 1 ? [args[0]!] : RACE_IDS;
  for (const r of targets) results.push(...measureRace(r));
}
const elapsed = ((performance.now() - t0) / 1000).toFixed(2);

if (json) {
  console.log(JSON.stringify({ seconds: Number(elapsed), results }, null, 2));
  process.exit(0);
}

let curRace = '';
for (const m of results) {
  if (m.race !== curRace) {
    curRace = m.race;
    const rName = RACES[curRace]?.name ?? curRace;
    console.log(`\n${rName} (${curRace}) — Layer 1 computed vs Layer 2 measured`);
    console.log('  unit'.padEnd(18) + 'tier  role      computed  measured   ratio  status       matchups');
  }
  if (m.role === 'skipped') {
    console.log(`  ${m.unit.padEnd(16)}${String(m.tier).padStart(4)}  ${'skipped'.padEnd(9)}${String(m.computed).padStart(9)}${'-'.padStart(10)}${'-'.padStart(8)}  ${'non-combat'.padEnd(12)}`);
    continue;
  }
  const detail = Object.entries(m.matchups).map(([k, v]) => `${k}:${v}`).join(' ');
  const flag = m.status === 'ok' ? 'ok' : m.status === 'underpriced' ? 'UNDERPRICED' : 'OVERPRICED';
  console.log(
    `  ${m.unit.padEnd(16)}${String(m.tier).padStart(4)}  ${m.role.padEnd(9)}` +
    `${String(m.computed).padStart(9)}${String(m.measured).padStart(10)}` +
    `${m.ratio.toFixed(2).padStart(8)}  ${flag.padEnd(12)} ${detail}`,
  );
}
const outliers = results.filter((r) => r.status === 'underpriced' || r.status === 'overpriced');
console.log(`\nMeasured ${results.filter((r) => r.role !== 'skipped').length} units in ${elapsed}s (${outliers.length} outlier${outliers.length === 1 ? '' : 's'}).`);
