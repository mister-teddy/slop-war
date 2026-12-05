// Standalone custom unit checker: splices a `StandaloneUnitDef` into its base race
// (built-in or custom) and runs the full @slopwar/check schema, reference, pricing,
// art/sound and mechanics checks against the resulting unit.

import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { RaceDef, StandaloneUnitDef } from '@slopwar/api';
import { Issues, type Issue } from './issues.ts';
import { locate } from './locate.ts';
import { checkRace, type RaceReport } from './rules.ts';
import { UNIT, validate } from './schema.ts';
import type { Price } from './pricing.ts';

const SLUG_RE = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,39}$/;

export interface UnitCheckResult {
  issues: Issue[];
  standalone?: StandaloneUnitDef;
  composedRace?: RaceDef;
  price?: Price;
  report?: RaceReport;
}

/** Splice a standalone custom unit into a copy of `baseRace`. */
export function composeRaceWithUnit(baseRace: RaceDef, def: StandaloneUnitDef): RaceDef {
  const units: Record<string, RaceDef['units'][string]> = { ...baseRace.units };
  const buildings: Record<string, RaceDef['buildings'][string]> = {};
  for (const [bid, b] of Object.entries(baseRace.buildings)) {
    const trains = b.trains ? [...b.trains] : undefined;
    if (trains && def.replaces) {
      const idx = trains.indexOf(def.replaces);
      if (idx >= 0) trains.splice(idx, 1);
    }
    if (trains && def.unit.from === bid && !trains.includes(def.id)) {
      trains.push(def.id);
    }
    buildings[bid] = trains ? { ...b, trains } : { ...b };
  }
  if (def.replaces && def.replaces !== def.id) {
    delete units[def.replaces];
  }
  units[def.id] = def.unit;
  const worker = def.replaces && baseRace.worker === def.replaces ? def.id : baseRace.worker;
  return {
    ...baseRace,
    id: `${baseRace.id}+${def.id}`,
    units,
    buildings,
    worker,
  };
}

async function resolveBaseRace(baseRaceId: string, explicitRacePath?: string): Promise<RaceDef | undefined> {
  if (explicitRacePath) {
    const full = resolve(explicitRacePath);
    const mod = (await import(pathToFileURL(full).href)) as { default?: RaceDef };
    return mod.default;
  }
  // Search upward for `races/<baseRaceId>/index.ts`
  let cur = resolve('.');
  for (let i = 0; i < 6; i++) {
    const candidate = join(cur, 'races', baseRaceId, 'index.ts');
    if (existsSync(candidate)) {
      const mod = (await import(pathToFileURL(candidate).href)) as { default?: RaceDef };
      return mod.default;
    }
    const parent = dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return undefined;
}

/** Load and validate a standalone unit file against its base race (built-in or `--race <path>`). */
export async function checkUnitFile(
  entry: string,
  opts: { typecheck?: boolean; baseRace?: RaceDef; baseRacePath?: string; typecheckFn?: (f: string) => Issue[] } = {},
): Promise<UnitCheckResult> {
  const file = resolve(entry);
  const issues = new Issues();
  const tsIssues = opts.typecheck === false || !opts.typecheckFn ? [] : opts.typecheckFn(file);

  let standalone: StandaloneUnitDef | undefined;
  try {
    const mod = (await import(pathToFileURL(file).href)) as { default?: unknown };
    const raw = mod.default as Partial<StandaloneUnitDef> | undefined;
    if (!raw || typeof raw !== 'object' || !raw.unit || typeof raw.unit !== 'object') {
      issues.list.push({
        code: 'SW0002',
        severity: 'error',
        file,
        line: 1,
        column: 1,
        message: `'${entry}' does not export a standalone unit (expected default export from defineUnit({ id, baseRace, unit })).`,
        fix: `Export your unit with: export default defineUnit({ id: 'my-unit', baseRace: 'bears', unit: { ... } }).`,
      });
    } else {
      if (typeof raw.id !== 'string' || !SLUG_RE.test(raw.id)) {
        issues.list.push({
          code: 'SW1005',
          severity: 'error',
          file,
          line: 1,
          column: 1,
          message: `Standalone unit 'id' must be 1-40 lowercase letters, digits or single hyphens (got ${JSON.stringify(raw.id)}).`,
          fix: `Use a lowercase slug like id: 'frost-kodiak'.`,
        });
      }
      if (typeof raw.baseRace !== 'string' || !SLUG_RE.test(raw.baseRace)) {
        issues.list.push({
          code: 'SW1001',
          severity: 'error',
          file,
          line: 1,
          column: 1,
          message: `Standalone unit must declare 'baseRace' (e.g. 'bears', 'fish', 'birds', 'bugs', 'plants' or a custom race id).`,
          fix: `Add baseRace: 'bears' (or your custom race id).`,
        });
      }
      standalone = raw as StandaloneUnitDef;
    }
  } catch (err) {
    const e = err as Error;
    issues.list.push({
      code: 'SW0001',
      severity: 'error',
      file,
      line: 1,
      column: 1,
      message: `Standalone unit module threw while loading: ${e.name}: ${e.message}`,
      fix: `Fix the syntax or runtime error in '${entry}'.`,
    });
  }

  let composedRace: RaceDef | undefined;
  let report: RaceReport | undefined;
  let price: Price | undefined;

  if (standalone && typeof standalone.id === 'string' && typeof standalone.baseRace === 'string') {
    validate(standalone.unit, UNIT, issues, standalone.unit, [], `unit '${standalone.id}'`);

    const baseRace = opts.baseRace ?? (await resolveBaseRace(standalone.baseRace, opts.baseRacePath));
    if (!baseRace) {
      issues.list.push({
        code: 'SW2001',
        severity: 'error',
        file,
        line: 1,
        column: 1,
        message: `Unknown baseRace '${standalone.baseRace}'.`,
        fix: `Set baseRace to one of the built-in races ('bears', 'fish', 'birds', 'bugs', 'plants') or pass --race <path> for a custom race.`,
      });
    } else {
      if (standalone.replaces && !baseRace.units[standalone.replaces]) {
        issues.list.push({
          code: 'SW2001',
          severity: 'error',
          file,
          line: 1,
          column: 1,
          message: `Standalone unit '${standalone.id}' tries to replace unknown unit '${standalone.replaces}' in race '${baseRace.id}'.`,
          fix: `Choose an existing unit in '${baseRace.id}' (${Object.keys(baseRace.units).join(', ')}) or remove 'replaces'.`,
        });
      } else {
        composedRace = composeRaceWithUnit(baseRace, standalone);
        const broken = issues.list.some((i) => i.severity === 'error');
        if (!broken) {
          const sem = new Issues();
          report = checkRace(composedRace, sem);
          // Only surface issues pertaining to the standalone unit itself (not unmodified base race items)
          for (const i of sem.list) {
            if (i.owner === standalone.unit || i.message.includes(`'${standalone.id}'`)) {
              if (!i.file) {
                i.file = file;
                i.line ??= 1;
                i.column ??= 1;
              }
              issues.list.push(i);
            }
          }
          price = report.prices.get(standalone.id);
        }
      }
    }
  }

  for (const i of issues.list) {
    locate(i);
    if (!i.file) {
      i.file = file;
      i.line ??= 1;
      i.column ??= 1;
    }
  }
  const all = [...tsIssues, ...issues.list];
  const rank = { error: 0, warning: 1, info: 2 } as const;
  all.sort((a, b) => rank[a.severity] - rank[b.severity] || (a.file ?? '').localeCompare(b.file ?? '') || (a.line ?? 0) - (b.line ?? 0));
  return { issues: all, ...(standalone && { standalone }), ...(composedRace && { composedRace }), ...(price && { price }), ...(report && { report }) };
}
