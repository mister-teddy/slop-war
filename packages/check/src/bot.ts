// Static & determinism checker for Slop War bots (`SW6xxx`).
// Runs TypeScript strict compilation, walks the AST to forbid non-deterministic or host
// APIs (Math.random, Date, fetch, eval, etc.), checks bundle size, and validates metadata.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { BOT_DESC_MAX, type BotDef } from '@slopwar/api';
import type { Issue } from './issues.ts';

export const BOT_MAX_BYTES = 256 * 1024;
const SLUG_RE = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,39}$/;

const BANNED_NONDET_GLOBALS = new Set(['Date', 'performance', 'Intl', 'crypto', 'FinalizationRegistry', 'WeakRef']);
const BANNED_HOST_GLOBALS = new Set([
  'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'eval', 'Function',
  'setTimeout', 'setInterval', 'setImmediate', 'clearTimeout', 'clearInterval', 'clearImmediate',
  'queueMicrotask', 'process', 'require', 'Buffer', 'window', 'document', 'navigator',
  'localStorage', 'sessionStorage', 'indexedDB', 'Worker', 'SharedArrayBuffer', 'Atomics',
  'Deno', 'Bun', 'global', 'globalThis',
]);
const BANNED_MATH_PROPS = new Set(['random']);

export interface BotCheckResult {
  issues: Issue[];
  bot?: BotDef;
  sourceBytes?: number;
}

function locOf(sf: ts.SourceFile, node: ts.Node) {
  const pos = sf.getLineAndCharacterOfPosition(node.getStart(sf));
  return {
    file: sf.fileName,
    line: pos.line + 1,
    column: pos.character + 1,
    length: Math.max(1, node.getEnd() - node.getStart(sf)),
  };
}

function isPropertyAccessTarget(node: ts.Identifier): boolean {
  const parent = node.parent;
  if (!parent) return false;
  if (ts.isPropertyAccessExpression(parent) && parent.name === node) return true;
  if (ts.isPropertyAssignment(parent) && parent.name === node) return true;
  if (ts.isMethodDeclaration(parent) && parent.name === node) return true;
  if (ts.isPropertySignature(parent) && parent.name === node) return true;
  if (ts.isParameter(parent) && parent.name === node) return true;
  if (ts.isVariableDeclaration(parent) && parent.name === node) return true;
  if (ts.isFunctionDeclaration(parent) && parent.name === node) return true;
  if (ts.isInterfaceDeclaration(parent) && parent.name === node) return true;
  if (ts.isTypeAliasDeclaration(parent) && parent.name === node) return true;
  if (ts.isImportSpecifier(parent) || ts.isImportClause(parent) || ts.isNamespaceImport(parent)) return true;
  if (ts.isTypeReferenceNode(parent)) return true;
  return false;
}

function checkAst(sf: ts.SourceFile, issues: Issue[]): void {
  const visit = (node: ts.Node): void => {
    // 1. Check imports: only @slopwar/api, relative './', or `import type` allowed
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const spec = node.moduleSpecifier.text;
      const isTypeOnly = !!node.importClause?.isTypeOnly;
      const allowed =
        isTypeOnly ||
        spec === '@slopwar/api' ||
        spec.startsWith('./') ||
        spec.startsWith('../');
      if (!allowed) {
        issues.push({
          code: 'SW6005',
          severity: 'error',
          ...locOf(sf, node.moduleSpecifier),
          message: `Bot imports disallowed module '${spec}'.`,
          fix: `Only '@slopwar/api', local './' and '../' files, and 'import type ...' race type imports are allowed in sandboxed bots.`,
        });
      }
    }

    // 2. Dynamic import()
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      issues.push({
        code: 'SW6004',
        severity: 'error',
        ...locOf(sf, node),
        message: `Dynamic import() is not allowed in sandboxed bots.`,
        fix: `Remove dynamic import(); keep bot logic self-contained and deterministic.`,
      });
    }

    // 3. Math.random
    if (
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'Math' &&
      BANNED_MATH_PROPS.has(node.name.text)
    ) {
      issues.push({
        code: 'SW6003',
        severity: 'error',
        ...locOf(sf, node),
        message: `Math.${node.name.text} is non-deterministic and forbidden in bots.`,
        fix: `Use ctx.rng.next(), ctx.rng.int(min, max), or ctx.rng.pick(items) instead.`,
      });
    }

    // 4. Prototype tampering (Object.prototype / Array.prototype / String.prototype)
    if (
      ts.isPropertyAccessExpression(node) &&
      node.name.text === 'prototype' &&
      ts.isIdentifier(node.expression) &&
      ['Object', 'Array', 'String', 'Number', 'Function', 'Map', 'Set'].includes(node.expression.text)
    ) {
      issues.push({
        code: 'SW6008',
        severity: 'error',
        ...locOf(sf, node),
        message: `Touching built-in '${node.expression.text}.prototype' is forbidden in bots.`,
        fix: `Keep state in local variables or ctx.memory instead of modifying built-in prototypes.`,
      });
    }

    // 5. Banned globals
    if (ts.isIdentifier(node) && !isPropertyAccessTarget(node)) {
      const name = node.text;
      if (BANNED_NONDET_GLOBALS.has(name)) {
        issues.push({
          code: 'SW6003',
          severity: 'error',
          ...locOf(sf, node),
          message: `'${name}' is non-deterministic and forbidden in bots.`,
          fix: `Use ctx.tick / ctx.time for clocks and ctx.rng for randomness.`,
        });
      } else if (BANNED_HOST_GLOBALS.has(name)) {
        issues.push({
          code: 'SW6004',
          severity: 'error',
          ...locOf(sf, node),
          message: `'${name}' is unavailable in the deterministic bot sandbox.`,
          fix: `Remove '${name}'; bots communicate only through ctx observation and actions.`,
        });
      }
    }

    ts.forEachChild(node, visit);
  };
  visit(sf);
}

/** Check a bot TypeScript entry file for type safety, determinism, size, and contract compliance. */
export async function checkBotFile(
  entry: string,
  opts: {
    typecheck?: boolean;
    knownRaces?: readonly string[];
    /** Unit keys of a race, to validate `avatar` (SW6010). */
    raceUnits?: (race: string) => readonly string[] | undefined;
  } = {},
): Promise<BotCheckResult> {
  const file = resolve(entry);
  const issues: Issue[] = [];

  if (!existsSync(file)) {
    issues.push({
      code: 'SW6001',
      severity: 'error',
      file,
      line: 1,
      column: 1,
      message: `Bot file '${entry}' does not exist.`,
      fix: `Create '${entry}' with: export default defineBot({ id: 'my-bot', name: 'My Bot', onStep(ctx) { ... } }).`,
    });
    return { issues };
  }

  const size = statSync(file).size;
  if (size > BOT_MAX_BYTES) {
    issues.push({
      code: 'SW6007',
      severity: 'error',
      file,
      line: 1,
      column: 1,
      message: `Bot source is ${(size / 1024).toFixed(1)} KB, exceeding the ${BOT_MAX_BYTES / 1024} KB limit.`,
      fix: `Shrink or simplify the bot so the file stays under ${BOT_MAX_BYTES / 1024} KB.`,
    });
  }

  const dir = resolve(dirname(file));
  const configPath = ts.findConfigFile(dir, ts.sys.fileExists);
  const parsed = configPath
    ? ts.parseJsonConfigFileContent(ts.readConfigFile(configPath, ts.sys.readFile).config, ts.sys, dirname(configPath))
    : {
        options: {
          strict: true,
          allowImportingTsExtensions: true,
          noEmit: true,
          target: ts.ScriptTarget.ES2022,
          module: ts.ModuleKind.NodeNext,
          moduleResolution: ts.ModuleResolutionKind.NodeNext,
        },
      };
  const program = ts.createProgram([file], { ...parsed.options, noEmit: true });

  // AST determinism checks on all source files inside the bot's directory
  for (const sf of program.getSourceFiles()) {
    const sfPath = resolve(sf.fileName);
    if (!sf.isDeclarationFile && (sfPath === file || sfPath.startsWith(dir + '/'))) {
      checkAst(sf, issues);
    }
  }

  // Strict TypeScript diagnostics (TSxxxx)
  if (opts.typecheck !== false) {
    for (const d of ts.getPreEmitDiagnostics(program)) {
      if (d.file && resolve(d.file.fileName) !== file && !resolve(d.file.fileName).startsWith(dir + '/')) continue;
      const issue: Issue = {
        code: `TS${d.code}`,
        severity: d.category === ts.DiagnosticCategory.Error ? 'error' : 'warning',
        message: ts.flattenDiagnosticMessageText(d.messageText, '\n  '),
      };
      if (d.file && d.start !== undefined) {
        const pos = d.file.getLineAndCharacterOfPosition(d.start);
        issue.file = d.file.fileName;
        issue.line = pos.line + 1;
        issue.column = pos.character + 1;
        issue.length = d.length ?? 1;
      }
      issues.push(issue);
    }
  }

  // Load default export to validate metadata & onStep presence
  let bot: BotDef | undefined;
  const hasAstOrTsErrors = issues.some((i) => i.severity === 'error');
  if (!hasAstOrTsErrors) {
    try {
      const mod = (await import(pathToFileURL(file).href)) as { default?: unknown };
      const def = mod.default as Partial<BotDef> | undefined;
      if (!def || typeof def !== 'object') {
        issues.push({
          code: 'SW6001',
          severity: 'error',
          file,
          line: 1,
          column: 1,
          message: `'${entry}' has no default export.`,
          fix: `Export your bot with: export default defineBot({ id: 'my-bot', name: 'My Bot', onStep(ctx) { ... } }).`,
        });
      } else {
        if (typeof def.id !== 'string' || !SLUG_RE.test(def.id)) {
          issues.push({
            code: 'SW6002',
            severity: 'error',
            file,
            line: 1,
            column: 1,
            message: `Bot 'id' must be 1-40 lowercase letters, digits or single hyphens (got ${JSON.stringify(def.id)}).`,
            fix: `Set id to a valid slug, e.g. id: 'iron-macro'.`,
          });
        }
        if (typeof def.name !== 'string' || !def.name.trim()) {
          issues.push({
            code: 'SW6002',
            severity: 'error',
            file,
            line: 1,
            column: 1,
            message: `Bot 'name' must be a non-empty string.`,
            fix: `Add name: 'My Bot' to defineBot({ ... }).`,
          });
        }
        if (typeof def.onStep !== 'function') {
          issues.push({
            code: 'SW6002',
            severity: 'error',
            file,
            line: 1,
            column: 1,
            message: `Bot is missing an 'onStep(ctx)' function.`,
            fix: `Add onStep(ctx) { ... } inside defineBot({ ... }).`,
          });
        }
        if (def.onStart !== undefined && typeof def.onStart !== 'function') {
          issues.push({
            code: 'SW6002',
            severity: 'error',
            file,
            line: 1,
            column: 1,
            message: `Bot 'onStart' must be a function when provided.`,
            fix: `Change onStart to a function onStart(ctx) { ... } or remove it.`,
          });
        }
        if (def.race !== undefined) {
          if (typeof def.race !== 'string' || !SLUG_RE.test(def.race)) {
            issues.push({
              code: 'SW6006',
              severity: 'error',
              file,
              line: 1,
              column: 1,
              message: `Bot 'race' must be a valid race slug (got ${JSON.stringify(def.race)}).`,
              fix: `Set race to a valid race id (e.g. 'bears', 'fish', 'birds', 'bugs', 'plants') or omit it for a race-agnostic bot.`,
            });
          } else if (opts.knownRaces?.length && !opts.knownRaces.includes(def.race)) {
            issues.push({
              code: 'SW6006',
              severity: 'warning',
              file,
              line: 1,
              column: 1,
              message: `Bot targets race '${def.race}', which is not a known race (${opts.knownRaces.join(', ')}).`,
              fix: `Make sure custom race '${def.race}' is loaded when running matches, or use a known race id.`,
            });
          }
        }
        if (def.desc !== undefined && (typeof def.desc !== 'string' || def.desc.length > BOT_DESC_MAX || /[\r\n]/.test(def.desc))) {
          issues.push({
            code: 'SW6009',
            severity: 'error',
            file,
            line: 1,
            column: 1,
            message: `Bot 'desc' must be one line of at most ${BOT_DESC_MAX} characters (got ${typeof def.desc === 'string' ? def.desc.length : typeof def.desc}).`,
            fix: `Shorten desc so it fits on one line of an Arena card.`,
          });
        }
        // A race-typed bot names a unit of its race; one that plays any race names `race:unit`.
        const [avatarRace, avatarUnit] = typeof def.race === 'string' ? [def.race, def.avatar] : String(def.avatar ?? '').split(':');
        if (def.avatar !== undefined || typeof def.race !== 'string') {
          const units = avatarRace ? opts.raceUnits?.(avatarRace) : undefined;
          if (typeof def.race !== 'string' && !avatarUnit) {
            issues.push({
              code: 'SW6010',
              severity: 'error',
              file,
              line: 1,
              column: 1,
              message: `A bot that plays any race needs an 'avatar' as 'race:unit'.`,
              fix: `Add avatar: 'bears:bruin' (any race's unit key).`,
            });
          } else if (typeof avatarUnit !== 'string' || (units && !units.includes(avatarUnit))) {
            issues.push({
              code: 'SW6010',
              severity: 'error',
              file,
              line: 1,
              column: 1,
              message: `Bot 'avatar' ${JSON.stringify(def.avatar)} is not a unit of race '${avatarRace}'.`,
              fix: units ? `Pick one of: ${units.join(', ')}.` : `Pick a unit key of race '${avatarRace}'.`,
            });
          }
        }
        if (typeof def.onStep === 'function' && typeof def.id === 'string' && typeof def.name === 'string') {
          bot = def as BotDef;
        }
      }
    } catch (err) {
      const e = err as Error;
      issues.push({
        code: 'SW6001',
        severity: 'error',
        file,
        line: 1,
        column: 1,
        message: `Bot module threw while loading: ${e.name}: ${e.message}`,
        fix: `Keep top-level code pure and side-effect-free; run logic inside onStart(ctx) or onStep(ctx).`,
      });
    }
  }

  // Also check raw text for sneaky dynamic Function constructor via bracket access if missed
  const raw = readFileSync(file, 'utf8');
  if (/\[\s*['"`]constructor['"`]\s*\]/.test(raw)) {
    issues.push({
      code: 'SW6004',
      severity: 'error',
      file,
      line: 1,
      column: 1,
      message: `Bracket access to 'constructor' is forbidden in sandboxed bots.`,
      fix: `Remove dynamic constructor access.`,
    });
  }

  const rank = { error: 0, warning: 1, info: 2 } as const;
  issues.sort((a, b) => rank[a.severity] - rank[b.severity] || (a.file ?? '').localeCompare(b.file ?? '') || (a.line ?? 0) - (b.line ?? 0));
  return { issues, ...(bot && { bot }), sourceBytes: size };
}
