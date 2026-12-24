// TypeScript's language service over the open bot, in a worker so typing stays smooth.

import ts from 'typescript';
import { checkBotAst, isBannedGlobal } from '@slopwar/check/bot-ast.ts';
import type { Issue } from '@slopwar/check/issues.ts';
import { brainVersion } from '@slopwar/api';
import editorApi from './api.ts?raw';
import anyRace from './race.ts?raw';

export interface Edit {
  from: number;
  to: number;
  insert: string;
}

export interface Problem {
  from: number;
  to: number;
  /** `error` stops the bot from running, `warning` is a type error, `unused` is dead code. */
  level: 'error' | 'warning' | 'unused';
  message: string;
  fixes: { name: string; edits: Edit[] }[];
}

export interface Suggestion {
  name: string;
  kind: ts.ScriptElementKind;
  /** Lower comes first. */
  rank: number;
  insert?: string;
  /** Set when picking it also adds an import. */
  source?: string;
  data?: ts.CompletionEntryData;
}

const LIBS = import.meta.glob<string>('../../node_modules/typescript/lib/lib.{es5,es201*,es202[0-3]*,decorators*}.d.ts', { query: '?raw', import: 'default', eager: true });
const API = import.meta.glob<string>('../../../../packages/api/src/*.ts', { query: '?raw', import: 'default', eager: true });

const BRAINS = import.meta.glob<string>('../../../../packages/ai/src/*.ts', { query: '?raw', import: 'default', eager: true });

const BRAIN_DIR = '/node_modules/@slopwar/ai/';
const EDITOR_API = '/node_modules/@slopwar/api/index.ts';
const OWN_RACE = '/node_modules/@slopwar/api/race.ts';
const GLOBALS = '/globals.d.ts';
const raceFile = (id: string) => `/races/${id}.ts`;

const files = new Map<string, { text: string; version: number }>();
const put = (name: string, text: string): void => {
  const old = files.get(name);
  if (old?.text !== text) files.set(name, { text, version: (old?.version ?? 0) + 1 });
};
const putAll = (dir: string, sources: Record<string, string>) => {
  for (const [path, text] of Object.entries(sources)) put(dir + path.slice(path.lastIndexOf('/') + 1), text);
};
putAll('/lib/', LIBS);
putAll('/api/', API);
putAll(BRAIN_DIR, BRAINS);
put(EDITOR_API, editorApi);
put(OWN_RACE, anyRace);
put(GLOBALS, `/** Prints to the Test report. */\ndeclare const console: Record<'log' | 'info' | 'warn' | 'error' | 'debug', (...values: unknown[]) => void>;`);

/** Known to the program even when the bot imports none, so `brain` can be completed with its import. */
const LATEST_BRAIN = [...files.keys()].filter((f) => f.startsWith(BRAIN_DIR)).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).at(-1)!;

let bot = '/bot.js';

const resolve = (name: string, from: string): string => {
  if (name === '@slopwar/api') return from === bot ? EDITOR_API : '/api/index.ts';
  if (brainVersion(name)) return `${BRAIN_DIR}${brainVersion(name)}.ts`;
  const race = /\/races\/([a-z0-9-]+)\//.exec(name)?.[1];
  return race ? raceFile(race) : from.slice(0, from.lastIndexOf('/') + 1) + name.replace(/^\.\//, '');
};

const options: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2023,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ['lib.es2023.d.ts'],
  types: [],
  noEmit: true,
  allowJs: true,
  checkJs: true,
  allowImportingTsExtensions: true,
  // Not strict: a published bot is bundled JavaScript, and strict would flag every parameter that lost its type.
  strict: false,
};

const service = ts.createLanguageService({
  getCompilationSettings: () => options,
  getScriptFileNames: () => [bot, GLOBALS, LATEST_BRAIN],
  getScriptVersion: (f) => String(files.get(f)?.version ?? 0),
  getScriptSnapshot: (f) => (files.has(f) ? ts.ScriptSnapshot.fromString(files.get(f)!.text) : undefined),
  getCurrentDirectory: () => '/',
  getDefaultLibFileName: () => '/lib/lib.es2023.d.ts',
  fileExists: (f) => files.has(f),
  readFile: (f) => files.get(f)?.text,
  resolveModuleNameLiterals: (names, from) =>
    names.map(({ text }) => {
      const file = resolve(text, from);
      return { resolvedModule: files.has(file) ? { resolvedFileName: file, extension: ts.Extension.Ts, isExternalLibraryImport: false } : undefined };
    }),
});

const TYPES: readonly string[] = [ts.ScriptElementKind.interfaceElement, ts.ScriptElementKind.typeElement];
/** What a bot can import by picking a suggestion: the brain, and `defineBot` and the types of the API. */
const importable = ({ name, kind, data }: ts.CompletionEntry): boolean =>
  data?.fileName === LATEST_BRAIN || ((data?.moduleSpecifier === '@slopwar/api' || data?.fileName === EDITOR_API) && (name === 'defineBot' || TYPES.includes(kind)));

const formatting: ts.FormatCodeSettings = { ...ts.getDefaultFormatCodeSettings('\n'), indentSize: 2, tabSize: 2 };
const preferences: ts.UserPreferences = {
  includeCompletionsForModuleExports: true,
  includeCompletionsWithInsertText: true,
  importModuleSpecifierPreference: 'non-relative',
};

const span = (s: ts.TextSpan) => ({ from: s.start, to: s.start + s.length });
const edits = (changes: readonly ts.TextChange[]): Edit[] => changes.map((c) => ({ ...span(c.span), insert: c.newText }));
const botEdits = (changes: readonly ts.FileTextChanges[]): Edit[] => changes.filter((c) => c.fileName === bot).flatMap((c) => edits(c.textChanges));
const plain = (parts: readonly ts.SymbolDisplayPart[] | undefined): string => ts.displayPartsToString(parts as ts.SymbolDisplayPart[] | undefined);

/** Type syntax makes the file TypeScript; without any it is JavaScript, where a parameter may be left out. */
const isTyped = (text: string): boolean =>
  !!ts.transpileModule(text, { fileName: 'bot.js', reportDiagnostics: true, compilerOptions: { allowJs: true, target: options.target } }).diagnostics?.some((d) => d.code >= 8000 && d.code < 9000);

/** Fixes that silence a problem instead of solving it. */
const SILENCERS = new Set(['disableJsDiagnostics', 'inferFromUsage', 'annotateWithTypeFromJSDoc']);
const MAX_FIXED = 20;

const api = {
  /** The bot's text, the races it names as JSON, and the one it plays. */
  sync(text: string, races: Record<string, string>, own: string | null): void {
    for (const [id, json] of Object.entries(races)) {
      const name = id.replace(/(?:^|-)(\w)/g, (_, c: string) => c.toUpperCase()).replace(/^\d/, '_$&');
      put(raceFile(id), `interface ${name} ${json}\n\ndeclare const race: ${name};\nexport default race;\n`);
    }
    put(OWN_RACE, own && races[own] ? `import type race from '../races/${own}/index.ts';\nexport type Race = typeof race;\n` : anyRace);
    bot = isTyped(text) ? '/bot.ts' : '/bot.js';
    put(bot, text);
  },

  check(): Problem[] {
    const sf = service.getProgram()!.getSourceFile(bot)!;
    const issues: Issue[] = [];
    checkBotAst(sf, issues);
    const out: Problem[] = issues.map((i) => {
      const from = sf.getPositionOfLineAndCharacter(i.line! - 1, i.column! - 1);
      return { from, to: from + i.length!, level: 'error', message: `${i.code} ${i.message}${i.fix ? `\n→ ${i.fix}` : ''}`, fixes: [] };
    });
    const refused = new Set(out.map((p) => p.from));
    const add = (list: readonly ts.Diagnostic[], level: Problem['level']) => {
      for (const d of list) {
        if (d.start === undefined || refused.has(d.start)) continue;
        const at = span({ start: d.start, length: d.length ?? 0 });
        const fixes = level === 'unused' || out.length >= MAX_FIXED ? [] : service.getCodeFixesAtPosition(bot, at.from, at.to, [d.code], formatting, preferences);
        out.push({
          ...at,
          level,
          message: ts.flattenDiagnosticMessageText(d.messageText, '\n'),
          fixes: fixes.filter((f) => !SILENCERS.has(f.fixName)).map((f) => ({ name: f.description, edits: botEdits(f.changes) })).filter((f) => f.edits.length).slice(0, 3),
        });
      }
    };
    add(service.getSyntacticDiagnostics(bot), 'error');
    add(service.getSemanticDiagnostics(bot), 'warning');
    add(service.getSuggestionDiagnostics(bot).filter((d) => d.reportsUnnecessary), 'unused');
    return out;
  },

  complete(pos: number, trigger?: ts.CompletionsTriggerCharacter): { from?: number; to?: number; items: Suggestion[] } | null {
    const list = service.getCompletionsAtPosition(bot, pos, { ...preferences, ...(trigger ? { triggerCharacter: trigger } : {}) }, formatting);
    if (!list) return null;
    const at = list.optionalReplacementSpan;
    return {
      ...(at ? span(at) : {}),
      items: list.entries
        .filter((e) => e.kind !== ts.ScriptElementKind.warning && (list.isMemberCompletion || !isBannedGlobal(e.name)) && (!e.data || importable(e)))
        .map((e) => ({
          name: e.name,
          kind: e.kind,
          rank: Number.parseInt(e.sortText, 10) || 50,
          ...(e.insertText !== undefined ? { insert: e.insertText } : {}),
          ...(e.source ? { source: e.source } : {}),
          ...(e.data ? { data: e.data } : {}),
        })),
    };
  },

  /** A suggestion's type and docs, and the import it needs. */
  details(pos: number, s: Suggestion): { code: string; doc: string; edits: Edit[] } | null {
    const d = service.getCompletionEntryDetails(bot, pos, s.name, formatting, s.source, preferences, s.data);
    return d ? { code: plain(d.displayParts), doc: plain(d.documentation), edits: (d.codeActions ?? []).flatMap((a) => botEdits(a.changes)) } : null;
  },

  hover(pos: number): { from: number; to: number; code: string; doc: string } | null {
    const q = service.getQuickInfoAtPosition(bot, pos);
    return q ? { ...span(q.textSpan), code: plain(q.displayParts), doc: plain(q.documentation) } : null;
  },

  /** The call around `pos`: its text split at the argument being typed. */
  signature(pos: number, reason: ts.SignatureHelpTriggerReason): { at: number; before: string; arg: string; after: string; doc: string } | null {
    const help = service.getSignatureHelpItems(bot, pos, { triggerReason: reason });
    const item = help?.items[help.selectedItemIndex];
    if (!help || !item) return null;
    const args = item.parameters.map((p) => plain(p.displayParts));
    const sep = plain(item.separatorDisplayParts);
    const i = Math.min(help.argumentIndex, args.length - 1);
    return {
      at: help.applicableSpan.start,
      before: plain(item.prefixDisplayParts) + args.slice(0, Math.max(0, i)).map((a) => a + sep).join(''),
      arg: args[i] ?? '',
      after: args.slice(i + 1).map((a) => sep + a).join('') + plain(item.suffixDisplayParts),
      doc: plain(item.parameters[i]?.documentation) || plain(item.documentation),
    };
  },

  /** Where the symbol at `pos` is defined; `file` when that is outside the bot. */
  definition(pos: number): { from: number; to: number; file?: { name: string; text: string } } | null {
    const d = service.getDefinitionAtPosition(bot, pos)?.[0];
    if (!d) return null;
    return { ...span(d.textSpan), ...(d.fileName === bot ? {} : { file: { name: d.fileName.slice(d.fileName.lastIndexOf('/') + 1), text: files.get(d.fileName)!.text } }) };
  },

  /** Every place that says the name at `pos`, with the text to add around a shorthand `{ name }`; empty when it isn't the bot's own. */
  rename(pos: number): { from: number; to: number; prefix: string; suffix: string }[] {
    if (!service.getRenameInfo(bot, pos, {}).canRename) return [];
    const at = service.findRenameLocations(bot, pos, false, false, { providePrefixAndSuffixTextForRename: true }) ?? [];
    return at.some((l) => l.fileName !== bot) ? [] : at.map((l) => ({ ...span(l.textSpan), prefix: l.prefixText ?? '', suffix: l.suffixText ?? '' }));
  },

  occurrences(pos: number): { from: number; to: number }[] {
    return (service.getDocumentHighlights(bot, pos, [bot]) ?? []).flatMap((f) => f.highlightSpans.map((h) => span(h.textSpan)));
  },

  format: (): Edit[] => edits(service.getFormattingEditsForDocument(bot, formatting)),
};

export type Service = typeof api;
export type Request = { [K in keyof Service]: { id: number; method: K; args: Parameters<Service[K]> } }[keyof Service];
export type Reply = { id: number; value: unknown } | { id: number; error: string };

self.onmessage = ({ data: { id, method, args } }: MessageEvent<Request>) => {
  let reply: Reply;
  try {
    reply = { id, value: (api[method] as (...a: unknown[]) => unknown)(...args) };
  } catch (e) {
    reply = { id, error: String((e as Error).stack ?? e) };
  }
  self.postMessage(reply);
};
