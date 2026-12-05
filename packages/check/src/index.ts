import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { sourceOf, type RaceDef } from '@slopwar/api';
import { Issues, type Issue } from './issues.ts';
import { locate } from './locate.ts';
import { checkRace, type RaceReport } from './rules.ts';
import { BUILDING, RACE, RESEARCH, UNIT, validate } from './schema.ts';

export { formatIssue, summary } from './format.ts';
export { priceRace, priceUnit, type Price } from './pricing.ts';
export { checkBotFile, BOT_MAX_BYTES, type BotCheckResult } from './bot.ts';
export { checkUnitFile, composeRaceWithUnit, type UnitCheckResult } from './unit.ts';
export type { Issue } from './issues.ts';

export interface CheckResult {
  issues: Issue[];
  race?: RaceDef;
  report?: RaceReport;
}

/** Run the TypeScript compiler on the race's files, reported as TSxxxx issues. */
export function typecheck(entry: string): Issue[] {
  const configPath = ts.findConfigFile(dirname(entry), ts.sys.fileExists);
  const parsed = configPath
    ? ts.parseJsonConfigFileContent(ts.readConfigFile(configPath, ts.sys.readFile).config, ts.sys, dirname(configPath))
    : { options: { strict: true, allowImportingTsExtensions: true, noEmit: true, module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext } };
  const program = ts.createProgram([entry], { ...parsed.options, noEmit: true });
  const dir = resolve(dirname(entry));
  return ts.getPreEmitDiagnostics(program)
    .filter((d) => !d.file || resolve(d.file.fileName).startsWith(dir))
    .map((d): Issue => {
      const issue: Issue = {
        code: `TS${d.code}`,
        severity: d.category === ts.DiagnosticCategory.Error ? 'error' : 'warning',
        message: ts.flattenDiagnosticMessageText(d.messageText, '\n  '),
      };
      const text = issue.message;
      if (/Cannot find module '@slopwar\/api'/.test(text)) {
        issue.fix = `Give the race folder a package.json with "dependencies": { "@slopwar/api": "workspace:*" }, then run pnpm install.`;
      } else if (/is not assignable to type 'Paint'/.test(text)) {
        issue.fix = `Use a colour like '#a0522d', or 'team' / 'team-dark' / 'team-light' (type the variable as Paint).`;
      }
      if (d.file && d.start !== undefined) {
        const pos = d.file.getLineAndCharacterOfPosition(d.start);
        issue.file = d.file.fileName;
        issue.line = pos.line + 1;
        issue.column = pos.character + 1;
        issue.length = d.length ?? 1;
      }
      return issue;
    });
}

/** Load a race module (its default export) and check it. Never throws. */
export async function checkRaceFile(entry: string, opts: { typecheck?: boolean } = {}): Promise<CheckResult> {
  const issues = new Issues();
  const file = resolve(entry);
  const tsIssues = opts.typecheck === false ? [] : typecheck(file);

  let race: RaceDef | undefined;
  try {
    const mod = (await import(pathToFileURL(file).href)) as { default?: unknown };
    if (!mod.default || typeof mod.default !== 'object') {
      issues.list.push({ code: 'SW0002', severity: 'error', file, line: 1, column: 1,
        message: `'${entry}' has no default export, so there's no race to check.`,
        fix: `End the file with: export default b.race({ ... }) (b = kit<Units, Buildings, Research>()).` });
    } else {
      race = mod.default as RaceDef;
      if (sourceOf(race)?.kind !== 'race') {
        issues.list.push({ code: 'SW0003', severity: 'warning', file, line: 1, column: 1,
          message: `The default export of '${entry}' wasn't made with kit().race(), so errors can't point at exact lines.`,
          fix: `Wrap it: export default b.race({ ... }).` });
      }
    }
  } catch (err) {
    const e = err as Error;
    const m = /(\/[^\s:()]+\.ts):(\d+):(\d+)/.exec(e.stack ?? '');
    issues.list.push({ code: 'SW0001', severity: 'error', file: m?.[1] ?? file, line: Number(m?.[2] ?? 1), column: Number(m?.[3] ?? 1),
      message: `The race module threw while loading: ${e.name}: ${e.message}`,
      fix: `Definitions must be plain data; fix the error at this line (the TypeScript errors above usually point to the same cause).` });
  }

  let report: RaceReport | undefined;
  if (race) {
    validate(race, RACE, issues, race, [], `race '${race.id ?? '?'}'`);
    const units = (race.units ?? {}) as Record<string, object>;
    const buildings = (race.buildings ?? {}) as Record<string, object>;
    const research = (race.research ?? {}) as Record<string, object>;
    for (const [id, u] of Object.entries(units)) validate(u, UNIT, issues, u, [], `unit '${id}'`);
    for (const [id, b] of Object.entries(buildings)) validate(b, BUILDING, issues, b, [], `building '${id}'`);
    for (const [id, r] of Object.entries(research)) validate(r, RESEARCH, issues, r, [], `research '${id}'`);
    // Semantic rules run even when some definitions are malformed, so one typo doesn't hide
    // every other problem. Their findings about already-broken definitions are dropped
    // (they'd just be noise caused by the structural error).
    const broken = new Set(issues.list.filter((i) => i.severity === 'error').map((i) => i.owner));
    const raceBroken = broken.has(race);
    const semantic = new Issues();
    try {
      if (!raceBroken) report = checkRace(race, semantic);
    } catch {
      issues.list.push({ code: 'SW0006', severity: 'info', message: 'Some cross-checks (references, tiers, prices) were skipped because of the errors above; they run once those are fixed.' });
    }
    issues.list.push(...semantic.list.filter((i) => !broken.has(i.owner)));
    if (raceBroken) issues.list.push({ code: 'SW0006', severity: 'warning', file, line: 1, column: 1, message: 'Cross-checks (references, tiers, prices) were skipped because the race definition itself has errors.', fix: 'Fix the race-level errors first.' });
  }
  for (const i of issues.list) locate(i);
  // One problem, one message: when TypeScript and the checker flag the same spot, keep the
  // checker's (it has a Fix line).
  const swAt = new Set(issues.list.filter((i) => i.file).map((i) => `${i.file}:${i.line}`));
  const all = [...tsIssues.filter((t) => !(t.file && swAt.has(`${t.file}:${t.line}`) && /^TS(2353|2322|2561|2820)$/.test(t.code))), ...issues.list];
  const rank = { error: 0, warning: 1, info: 2 } as const;
  all.sort((a, b) => rank[a.severity] - rank[b.severity] || (a.file ?? '').localeCompare(b.file ?? '') || (a.line ?? 0) - (b.line ?? 0));
  return { issues: all, ...(race && { race }), ...(report && { report }) };
}

export type ContentKind = 'race' | 'unit' | 'bot';

/** Detect whether a TypeScript entry defines a race, standalone unit, or bot. */
export function detectContentKind(source: string): ContentKind {
  if (/\bdefineBot\b/.test(source) || /\bonStep\s*\(/.test(source)) return 'bot';
  if (/\bdefineUnit\b/.test(source) || (/\bbaseRace\s*:/.test(source) && !/\bbuildings\s*:/.test(source))) return 'unit';
  return 'race';
}

