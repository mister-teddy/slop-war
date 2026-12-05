// Race data checks without the file system or the TypeScript compiler, so the browser runs the
// same checks on a race it downloads from a user branch as `slop check` runs on a race folder.

import type { RaceDef } from '@slopwar/api';
import { Issues } from './issues.ts';
import { checkRace, type RaceReport } from './rules.ts';
import { BUILDING, RACE, RESEARCH, UNIT, validate } from './schema.ts';

/** Schema plus semantic rules. Rules about definitions that are already malformed are dropped. */
export function checkRaceData(race: RaceDef, issues: Issues): RaceReport | undefined {
  const structural = new Issues();
  validate(race, RACE, structural, race, [], `race '${race.id ?? '?'}'`);
  const units = (race.units ?? {}) as Record<string, object>;
  const buildings = (race.buildings ?? {}) as Record<string, object>;
  const research = (race.research ?? {}) as Record<string, object>;
  for (const [id, u] of Object.entries(units)) validate(u, UNIT, structural, u, [], `unit '${id}'`);
  for (const [id, b] of Object.entries(buildings)) validate(b, BUILDING, structural, b, [], `building '${id}'`);
  for (const [id, r] of Object.entries(research)) validate(r, RESEARCH, structural, r, [], `research '${id}'`);
  issues.list.push(...structural.list);
  const broken = new Set(structural.list.filter((i) => i.severity === 'error').map((i) => i.owner));
  const raceBroken = broken.has(race);
  const semantic = new Issues();
  let report: RaceReport | undefined;
  try {
    if (!raceBroken) report = checkRace(race, semantic);
  } catch {
    issues.list.push({ code: 'SW0006', severity: 'info', message: 'Some cross-checks (references, tiers, prices) were skipped because of the errors above; they run once those are fixed.' });
  }
  issues.list.push(...semantic.list.filter((i) => !broken.has(i.owner)));
  if (raceBroken) issues.list.push({ code: 'SW0006', severity: 'warning', message: 'Cross-checks (references, tiers, prices) were skipped because the race definition itself has errors.', fix: 'Fix the race-level errors first.' });
  return report;
}
