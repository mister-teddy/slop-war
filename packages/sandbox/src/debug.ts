// Looks inside a bot while it plays: its ctx and variables between steps, and with breakpoints every line
// a step ran. The VM can't wait mid-step, so from a breakpoint on it records each stop with the variables
// there as they were, and the debugger walks that record, back as well as forward.

import type ts from 'typescript';
import { compileBot, type BotCompiler, type TypeScriptModule } from './loader.ts';
import type { BotCode, SandboxedBot } from './runtime.ts';

/** A stretch of the bot's source. */
export interface SourceSpan {
  from: number;
  to: number;
}

/** One value: its name, how it reads in short, and whether it opens. */
export type ValueRow = [name: string, text: string, opens: boolean];

/** The stops a step made from its first breakpoint on, in order: which one, and how many calls deep. */
export interface StepTrace {
  stops: number[];
  depths: number[];
}

/** Recording costs VM work a match would not have. */
const DEBUG_FUEL = 2400;

const DEBUG_JS = /* js */ `globalThis.__slopDebug = globalThis.__slopDebug || (function () {
  const MAX_STOPS = 1500, MAX_ROWS = 100, MAX_TEXT = 48, MAX_DEEP = 5, MAX_COPIES = 250000;
  const d = { on: false, at: -1, depth: 0, breaks: {}, vars: {} };
  let ctx = null, trace = [], full = false, copies = 0, fixed = new Set();
  const isObject = (v) => typeof v === 'object' && v !== null;
  const entries = (v) => {
    if (Array.isArray(v)) return v.map((x, i) => [String(i), x]);
    if (v instanceof Map) return [...v].map(([k, x]) => [brief(k, 0), x]);
    if (v instanceof Set) return [...v].map((x, i) => [String(i), x]);
    const out = [];
    for (const k of Object.keys(v)) {
      const p = Object.getOwnPropertyDescriptor(v, k);
      if (!p || p.get) continue;
      if (typeof p.value !== 'function') out.push([k, p.value]);
    }
    return out;
  };
  const isTools = (v) => isObject(v) && !Array.isArray(v) && Object.keys(v).length > 0 && !entries(v).length;
  const cut = (s) => (s.length > MAX_TEXT ? s.slice(0, MAX_TEXT - 1) + '…' : s);
  function brief(v, deep) {
    if (typeof v === 'string') return cut(JSON.stringify(v));
    if (typeof v === 'number') return String(Math.round(v * 1000) / 1000);
    if (typeof v === 'function') return 'ƒ';
    if (!isObject(v)) return String(v);
    const size = Array.isArray(v) ? v.length : v instanceof Map || v instanceof Set ? v.size : -1;
    if (size >= 0) return (Array.isArray(v) ? '' : v instanceof Map ? 'Map ' : 'Set ') + '[' + size + ']';
    if (!deep) return '{…}';
    const all = entries(v);
    return cut('{' + all.slice(0, 5).map(([k, x]) => k + ': ' + brief(x, 0)).join(', ') + (all.length > 5 ? ', …' : '') + '}');
  }
  const rows = (list) => {
    const seen = list.filter(([, v]) => !isTools(v));
    const out = seen.slice(0, MAX_ROWS).map(([k, v]) => [k, k === 'ctx' ? '' : brief(v, 1), isObject(v) && entries(v).length > 0]);
    if (seen.length > MAX_ROWS) out.push(['…', '+' + (seen.length - MAX_ROWS), false]);
    return out;
  };
  const read = (vars) => {
    const out = [];
    for (const k of Object.keys(vars)) {
      let v;
      try { v = vars[k](); } catch (e) { continue; }
      if (typeof v !== 'function' && v !== ctx) out.push([k, v]);
    }
    return out;
  };
  const copy = (v, known, deep) => {
    if (!isObject(v) || deep > MAX_DEEP || copies > MAX_COPIES || fixed.has(v)) return v;
    const had = known.get(v);
    if (had) return had;
    copies++;
    const out = Array.isArray(v) ? [] : v instanceof Map ? new Map() : v instanceof Set ? new Set() : {};
    known.set(v, out);
    if (Array.isArray(v)) for (const x of v) out.push(copy(x, known, deep + 1));
    else if (v instanceof Map) for (const [k, x] of v) out.set(k, copy(x, known, deep + 1));
    else if (v instanceof Set) for (const x of v) out.add(copy(x, known, deep + 1));
    else for (const [k, x] of entries(v)) out[k] = copy(x, known, deep + 1);
    return out;
  };
  const settle = () => {
    fixed = new Set();
    for (const [k, v] of entries(ctx)) {
      if (k === 'memory' || !isObject(v)) continue;
      fixed.add(v);
      if (Array.isArray(v)) for (const x of v) fixed.add(x);
    }
  };
  const begin = (next) => {
    if (next === ctx) return;
    ctx = next;
    trace = [];
    full = d.on = false;
    d.depth = copies = 0;
  };
  d.hit = (n, vars) => {
    if (full) return;
    d.on = true;
    if (!trace.length) settle();
    const known = new Map();
    const keep = ([k, v]) => [k, copy(v, known, 0)];
    trace.push([n, d.depth, read(vars).map(keep), read(d.vars).map(keep), copy(ctx.memory, known, 0)]);
    if (trace.length >= MAX_STOPS) { full = true; d.on = false; }
  };
  d.wrap = (bot) => {
    if (!bot || typeof bot.onStep !== 'function') return bot;
    const out = Object.assign({}, bot, { onStep(c) { begin(c); try { bot.onStep(c); } finally { d.on = false; } } });
    if (typeof bot.onStart === 'function') out.onStart = (c) => { begin(c); bot.onStart(c); };
    return out;
  };
  globalThis.__slopLook = (json) => {
    const { at, open } = JSON.parse(json);
    const [, , locals, shared, memory] = trace[at] || [0, 0, [], read(d.vars), ctx && ctx.memory];
    const root = [...locals, ...shared, ...(ctx ? [['ctx', Object.assign({ memory }, Object.fromEntries(entries(ctx).filter((e) => e[0] !== 'memory')))]] : [])];
    return JSON.stringify([rows(root), ...open.map((path) => {
      let list = root;
      for (const k of path) {
        const next = list.find((e) => e[0] === k);
        if (!next || !isObject(next[1])) return [];
        list = entries(next[1]);
      }
      return rows(list);
    })]);
  };
  globalThis.__slopTrace = () => JSON.stringify({ stops: trace.map((t) => t[0]), depths: trace.map((t) => t[1]) });
  globalThis.__slopAt = () => JSON.stringify(d.at);
  globalThis.__slopBreaks = (json) => { d.breaks = {}; for (const n of JSON.parse(json)) d.breaks[n] = true; return 'null'; };
  return d;
})();`.replace(/\n\s*/g, ' ');

/** The bot's source with a stop before every statement inside its functions. All of it stays on its line. */
function withStops(ts: TypeScriptModule, sf: ts.SourceFile): { text: string; stops: SourceSpan[] } {
  const stops: SourceSpan[] = [];
  const added: [pos: number, text: string][] = [];
  const scopes: string[][] = [];
  let calls = 0;

  const names = (n: ts.BindingName): string[] => (ts.isIdentifier(n) ? [n.text] : n.elements.flatMap((e) => (ts.isOmittedExpression(e) ? [] : names(e.name))));
  const declared = (list: ts.VariableDeclarationList): string[] => list.declarations.flatMap((d) => names(d.name));
  const within = (vars: string[], run: () => void) => {
    scopes.push(vars);
    run();
    scopes.pop();
  };
  const stop = (s: ts.Statement): string => {
    const n = stops.push({ from: s.getStart(sf), to: s.end }) - 1;
    const vars = [...new Set(scopes.flat())].map((v) => `${v}:()=>${v}`);
    return `;__d.at=${n};if(__d.on||__d.breaks[${n}])__d.hit(${n},{${vars}});`;
  };
  const silent = (s: ts.Statement) => ts.isFunctionDeclaration(s) || ts.isClassDeclaration(s) || ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s) || ts.isEnumDeclaration(s) || ts.isBlock(s) || ts.isEmptyStatement(s);

  const statements = (list: readonly ts.Statement[]) => {
    const vars: string[] = [];
    within(vars, () => {
      for (const s of list) {
        if (calls && !silent(s)) added.push([s.getStart(sf), stop(s)]);
        visit(s);
        if (calls && ts.isVariableStatement(s)) vars.push(...declared(s.declarationList));
      }
    });
  };
  /** The body of an `if` or a loop, which may have no braces to put a stop in. */
  const branch = (s: ts.Statement | undefined) => {
    if (!s) return;
    if (!calls || ts.isBlock(s)) return visit(s);
    added.push([s.getStart(sf), `{${silent(s) ? '' : stop(s)}`]);
    visit(s);
    added.push([s.end, '}']);
  };
  const visit = (n: ts.Node): void => {
    if (ts.isFunctionLike(n) && 'body' in n && n.body) {
      const body = n.body as ts.ConciseBody;
      return within(n.parameters.flatMap((p) => names(p.name)), () => {
        if (!ts.isBlock(body)) return visit(body);
        calls++;
        const pausable = !('asteriskToken' in n && n.asteriskToken) && !ts.getModifiers(n as ts.HasModifiers)?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword);
        if (pausable) added.push([body.getStart(sf) + 1, '__d.depth++;try{']);
        statements(body.statements);
        if (pausable) added.push([body.end - 1, '}finally{__d.depth--}']);
        calls--;
      });
    }
    if (ts.isSourceFile(n) || ts.isBlock(n) || ts.isCaseOrDefaultClause(n)) {
      if (ts.isCaseClause(n)) visit(n.expression);
      return statements(n.statements);
    }
    if (ts.isIfStatement(n)) {
      visit(n.expression);
      branch(n.thenStatement);
      return branch(n.elseStatement);
    }
    if (ts.isIterationStatement(n, false)) {
      const init = 'initializer' in n ? (n.initializer as ts.Node | undefined) : undefined;
      return within(init && ts.isVariableDeclarationList(init) ? declared(init) : [], () => ts.forEachChild(n, (c) => (c === n.statement ? branch(n.statement) : visit(c))));
    }
    if (ts.isCatchClause(n)) return within(n.variableDeclaration ? names(n.variableDeclaration.name) : [], () => visit(n.block));
    ts.forEachChild(n, visit);
  };
  visit(sf);

  let text = '';
  let done = 0;
  for (const [pos, insert] of added.sort((a, b) => a[0] - b[0])) {
    text += sf.text.slice(done, pos) + insert;
    done = pos;
  }
  return { text: text + sf.text.slice(done), stops };
}

/** The variables outside every function that the code changes: state the bot keeps next to ctx.memory. */
function moduleState(ts: TypeScriptModule, sf: ts.SourceFile): string[] {
  const changed = new Set<string>();
  const target = (n: ts.Expression): void => {
    if (ts.isIdentifier(n)) changed.add(n.text);
    else if (ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n) || ts.isNonNullExpression(n)) target(n.expression);
  };
  const visit = (n: ts.Node): void => {
    if (ts.isBinaryExpression(n) && n.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && n.operatorToken.kind <= ts.SyntaxKind.LastAssignment) target(n.left);
    else if ((ts.isPrefixUnaryExpression(n) || ts.isPostfixUnaryExpression(n)) && (n.operator === ts.SyntaxKind.PlusPlusToken || n.operator === ts.SyntaxKind.MinusMinusToken)) target(n.operand);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return sf.statements.flatMap((s) =>
    ts.isVariableStatement(s) && !s.modifiers
      ? s.declarationList.declarations.flatMap((d) => (ts.isIdentifier(d.name) && (changed.has(d.name.text) || (d.initializer && ts.isNewExpression(d.initializer))) ? [d.name.text] : []))
      : [],
  );
}

/** Code for a bot that can be looked into. `traced`: it can also stop on breakpoints, at the returned places. */
export async function debugBuild(c: BotCompiler, source: string, traced: boolean): Promise<BotCode & { stops: SourceSpan[] }> {
  const { ts } = c;
  const sf = ts.createSourceFile('bot.ts', source, ts.ScriptTarget.ES2020, true);
  const { text, stops } = traced ? withStops(ts, sf) : { text: source, stops: [] };
  const vars = moduleState(ts, sf).map((v) => `${v}:()=>${v}`);
  const code = await compileBot(c, text);
  return {
    ...code,
    jsCode: `${DEBUG_JS} var __d = globalThis.__slopDebug;\n${code.jsCode}\n;__d.vars={${vars}};module.exports={default:__d.wrap((module.exports&&module.exports.default)||exports.default||module.exports)};`,
    stops,
  };
}

/** What a playing bot answers once it runs a debugBuild. */
export const botDebugger = (bot: SandboxedBot) => ({
  /** Swaps the code in; its faults if it failed to load. */
  run: (build: BotCode & { stops: readonly SourceSpan[] }) => bot.replace(build, build.stops.length ? DEBUG_FUEL : undefined),
  /** The variables at stop `at` of the last step (null: only what outlives it) with ctx, then what is in each opened path. */
  look: (at: number | null, open: readonly (readonly string[])[]) => (bot.ask('__slopLook', { at, open }) ?? []) as ValueRow[][],
  trace: () => (bot.ask('__slopTrace', null) ?? { stops: [], depths: [] }) as StepTrace,
  /** The stop the code reached last. */
  at: () => (bot.ask('__slopAt', null) ?? -1) as number,
  breakOn: (stops: readonly number[]) => void bot.ask('__slopBreaks', stops),
});
