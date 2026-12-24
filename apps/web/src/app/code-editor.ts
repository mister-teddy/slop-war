// The Editor's Code tab: a real editor (CodeMirror). A bot is TypeScript, helped by ../bot-language.
// A unit file is parsed back into data as you type, with the same syntax tree that highlights it,
// never evaluated, so only plain literals count; anything else is marked where it stands.

import { acceptCompletion, autocompletion, closeBrackets, closeBracketsKeymap, startCompletion, type Completion, type CompletionContext, type CompletionResult } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { typescriptLanguage } from '@codemirror/lang-javascript';
import { HighlightStyle, LanguageSupport, bracketMatching, foldEffect, foldGutter, foldKeymap, indentOnInput, syntaxHighlighting, syntaxTree } from '@codemirror/language';
import { lintGutter, lintKeymap, setDiagnostics, type Diagnostic } from '@codemirror/lint';
import { highlightSelectionMatches, search, searchKeymap } from '@codemirror/search';
import { EditorState, type Extension, type StateEffect } from '@codemirror/state';
import { EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, hoverTooltip, keymap, lineNumbers, rectangularSelection } from '@codemirror/view';
import type { SyntaxNode } from '@lezer/common';
import { highlightCode, tags as t } from '@lezer/highlight';
import { defaultFor, fieldsOf, parseDocs, resolve, step, typeLabel, variantDoc, type FieldInfo } from '@slopwar/check/codex.ts';
import type { Issue } from '@slopwar/check/issues.ts';
import { UNIT, type RefTo, type Spec } from '@slopwar/check/schema.ts';
import { findPanel } from '../components/find-panel.ts';
import { editsBetween, landed, startTyping, typeIn, typingField, type Typist } from './code-typing.ts';
import typesSource from '../../../../packages/api/src/types.ts?raw';

export type Literal = string | number | boolean | null | Literal[] | { [k: string]: Literal };

/** The `defineUnit({...})` argument of a unit file. */
export interface UnitFileData {
  id: unknown;
  baseRace: unknown;
  replaces?: unknown;
  unit: unknown;
}

export interface Span {
  from: number;
  to: number;
}

export type ParseResult =
  | { ok: true; file: UnitFileData; spans: Map<string, Span> }
  | { ok: false; error: Span & { message: string } };

class ParseError extends Error {
  readonly span: Span;
  constructor(span: Span, message: string) {
    super(message);
    this.span = span;
  }
}

const SKIP = new Set(['LineComment', 'BlockComment', '{', '}', '[', ']', ',', ':', '(', ')']);

function kids(n: SyntaxNode): SyntaxNode[] {
  const out: SyntaxNode[] = [];
  for (let c = n.firstChild; c; c = c.nextSibling) if (!SKIP.has(c.name)) out.push(c);
  return out;
}

function unquote(raw: string, at: Span): string {
  const q = raw[0];
  if ((q !== "'" && q !== '"') || raw[raw.length - 1] !== q) throw new ParseError(at, 'Unclosed string.');
  return raw.slice(1, -1).replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|.)/g, (_, e: string) => {
    if (e[0] === 'u') return String.fromCodePoint(parseInt(e.replace(/[u{}]/g, ''), 16));
    if (e[0] === 'x') return String.fromCharCode(parseInt(e.slice(1), 16));
    return ({ n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', '0': '\0' } as Record<string, string>)[e] ?? e;
  });
}

function literal(n: SyntaxNode, src: string, path: string, spans: Map<string, Span>): Literal {
  const at = { from: n.from, to: n.to };
  const text = src.slice(n.from, n.to);
  if (path) spans.set(path, at);
  switch (n.name) {
    case 'String':
      return unquote(text, at);
    case 'Number': {
      const v = Number(text.replace(/_/g, ''));
      if (!Number.isFinite(v)) throw new ParseError(at, `'${text}' is not a number.`);
      return v;
    }
    case 'BooleanLiteral':
      return text === 'true';
    case 'null':
      return null;
    case 'UnaryExpression': {
      const [op, arg] = kids(n);
      const v = arg ? literal(arg, src, '', spans) : undefined;
      if (op && typeof v === 'number' && (src.slice(op.from, op.to) === '-' || src.slice(op.from, op.to) === '+')) return src.slice(op.from, op.to) === '-' ? -v : v;
      break;
    }
    case 'ParenthesizedExpression': {
      const [inner] = kids(n);
      if (inner) return literal(inner, src, path, spans);
      break;
    }
    case 'ArrayExpression':
      return kids(n).map((c, i) => literal(c, src, path ? `${path}.${i}` : String(i), spans));
    case 'ObjectExpression': {
      const out: { [k: string]: Literal } = {};
      for (const p of kids(n)) {
        const [k, v] = kids(p);
        if (p.name !== 'Property' || !k || !v) throw new ParseError({ from: p.from, to: p.to }, 'Only `key: value` entries are allowed here.');
        const key = k.name === 'PropertyDefinition' ? src.slice(k.from, k.to) : k.name === 'String' ? unquote(src.slice(k.from, k.to), k) : k.name === 'Number' ? String(Number(src.slice(k.from, k.to))) : null;
        if (key === null) throw new ParseError(k, 'Use a plain name or a string as the key.');
        if (key in out) throw new ParseError(k, `'${key}' is set twice.`);
        out[key] = literal(v, src, path ? `${path}.${key}` : key, spans);
      }
      return out;
    }
  }
  throw new ParseError(at, `\`${text.length > 30 ? text.slice(0, 30) + '…' : text}\` is not a plain value. Use numbers, strings, true/false, null, [ ] and { }.`);
}

function findErrorNode(n: SyntaxNode): SyntaxNode | null {
  if (n.type.isError) return n;
  for (let c = n.firstChild; c; c = c.nextSibling) {
    const e = findErrorNode(c);
    if (e) return e;
  }
  return null;
}

/** Read a unit file's `export default defineUnit({...})` back into data, with each field's place in the text. */
export function parseUnitSource(src: string): ParseResult {
  const top = typescriptLanguage.parser.parse(src).topNode;
  try {
    const bad = findErrorNode(top);
    if (bad) throw new ParseError({ from: bad.from, to: Math.max(bad.to, bad.from + 1) }, 'Syntax error.');
    const exp = top.getChildren('ExportDeclaration').find((e) => e.getChild('default'));
    const call = exp?.getChild('CallExpression');
    if (!exp || !call) throw new ParseError({ from: 0, to: Math.min(src.length, 1) }, 'Expected `export default defineUnit({ ... })`.');
    const callee = call.firstChild;
    const name = callee ? src.slice(callee.from, callee.to).replace(/<.*$/s, '').trim() : '';
    if (name !== 'defineUnit') throw new ParseError({ from: call.from, to: callee?.to ?? call.to }, 'Expected `defineUnit(...)`.');
    const args = call.getChild('ArgList');
    const obj = args ? kids(args) : [];
    if (obj.length !== 1 || obj[0]!.name !== 'ObjectExpression') throw new ParseError(args ?? call, '`defineUnit` takes one `{ ... }`.');
    const head = new Map<string, Span>();
    const file = literal(obj[0]!, src, '', head) as { [k: string]: Literal };
    for (const k of Object.keys(file)) if (!['id', 'baseRace', 'replaces', 'unit'].includes(k)) throw new ParseError(head.get(k)!, `Unknown field '${k}'. Use id, baseRace, replaces and unit.`);
    if (!file.unit || typeof file.unit !== 'object' || Array.isArray(file.unit)) throw new ParseError(head.get('unit') ?? obj[0]!, '`unit` must be `{ ... }`.');
    const spans = new Map<string, Span>();
    for (const [k, v] of head) if (k.startsWith('unit.')) spans.set(k.slice(5), v);
    for (const k of ['id', 'baseRace', 'replaces']) if (head.has(k)) spans.set(`@${k}`, head.get(k)!);
    return { ok: true, file: file as unknown as UnitFileData, spans };
  } catch (e) {
    if (e instanceof ParseError) return { ok: false, error: { ...e.span, message: e.message } };
    throw e;
  }
}

export type ObjectParse = { ok: true; value: { [k: string]: Literal }; spans: Map<string, Span> } | { ok: false; error: Span & { message: string } };

/** The root object of an `export default { ... } satisfies T` file. */
const defaultObject = (top: SyntaxNode): SyntaxNode | null => {
  const exp = top.getChildren('ExportDeclaration').find((e) => e.getChild('default'));
  const body = exp?.getChild('ObjectExpression') ?? exp?.getChild('BinaryExpression')?.getChild('ObjectExpression');
  return body ?? null;
};

/** Read an `export default { ... }` file (a building, a research, a race's own fields) back into data. */
export function parseObjectSource(src: string): ObjectParse {
  const top = typescriptLanguage.parser.parse(src).topNode;
  try {
    const bad = findErrorNode(top);
    if (bad) throw new ParseError({ from: bad.from, to: Math.max(bad.to, bad.from + 1) }, 'Syntax error.');
    const body = defaultObject(top);
    if (!body) throw new ParseError({ from: 0, to: Math.min(src.length, 1) }, 'Expected `export default { ... }`.');
    const spans = new Map<string, Span>();
    return { ok: true, value: literal(body, src, '', spans) as { [k: string]: Literal }, spans };
  } catch (e) {
    if (e instanceof ParseError) return { ok: false, error: { ...e.span, message: e.message } };
    throw e;
  }
}

// ------------------------------------------------------------------ codex assist

const docs = parseDocs(typesSource);

/** Source text for a plain value, in the file's own style. */
export function literalText(v: unknown): string {
  if (typeof v === 'string') return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  if (Array.isArray(v)) return `[${v.map(literalText).join(', ')}]`;
  if (v && typeof v === 'object') {
    const e = Object.entries(v);
    return e.length ? `{ ${e.map(([k, x]) => `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`}: ${literalText(x)}`).join(', ')} }` : '{}';
  }
  return String(v);
}

type Where =
  | { mode: 'key'; spec: Spec; obj: SyntaxNode; tag: unknown; on?: SyntaxNode }
  | { mode: 'value'; spec: Spec; parent: Spec; key: string; tag: unknown; node?: SyntaxNode };

const keyOf = (p: SyntaxNode, src: string): string | null => {
  const k = p.firstChild;
  if (!k) return null;
  const text = src.slice(k.from, k.to);
  return k.name === 'String' ? text.slice(1, -1) : text;
};

const tagOf = (obj: SyntaxNode, spec: Spec, src: string): unknown => {
  const s = resolve(spec);
  if (s.t !== 'tagged') return undefined;
  for (const p of obj.getChildren('Property')) {
    if (keyOf(p, src) !== s.tag) continue;
    const v = kids(p)[1];
    return v?.name === 'String' ? src.slice(v.from + 1, v.to - 1) : undefined;
  }
  return undefined;
};

/** Where `pos` is inside the `unit: { ... }` object, and what the schema says is there. */
/** Which object of the file the codex describes: a unit file's `unit: { ... }`, or the default export. */
/** What the file is, and the race ids its refs can name. */
export type CodexRoot = ({ kind: 'unit' } | { kind: 'default'; spec: Spec }) & { ids: (to: RefTo) => readonly string[] };

const isRoot = (n: SyntaxNode, src: string, root: CodexRoot): boolean =>
  n.name === 'ObjectExpression' &&
  (root.kind === 'unit'
    ? n.parent?.name === 'Property' && keyOf(n.parent, src) === 'unit' && n.parent.parent?.parent?.name === 'ArgList'
    : n.parent?.name === 'ExportDeclaration' || (n.parent?.name === 'BinaryExpression' && n.parent.parent?.name === 'ExportDeclaration'));

function locate(view: EditorView, pos: number, side: -1 | 1, rootDef: CodexRoot): Where | null {
  const src = view.state.doc.toString();
  const chain: SyntaxNode[] = [];
  for (let n: SyntaxNode | null = syntaxTree(view.state).resolveInner(pos, side); n; n = n.parent) chain.unshift(n);
  const root = chain.findIndex((n) => isRoot(n, src, rootDef));
  if (root < 0) return null;
  let spec: Spec = rootDef.kind === 'unit' ? UNIT : rootDef.spec;
  for (let j = root; j < chain.length; ) {
    const n = chain[j]!;
    const next = chain[j + 1];
    if (n.name === 'ObjectExpression') {
      const tag = tagOf(n, spec, src);
      if (next?.name !== 'Property') return { mode: 'key', spec, obj: n, tag };
      const key = keyOf(next, src);
      const [k, v] = kids(next);
      if (!key || !k) return { mode: 'key', spec, obj: n, tag };
      if (pos <= k.to) return { mode: 'key', spec, obj: n, tag, on: k };
      const child = step(spec, key, tag);
      if (!child) return null;
      if (!v || chain[j + 2] !== v) return { mode: 'value', spec: child, parent: spec, key, tag, node: v };
      if (v.name !== 'ObjectExpression' && v.name !== 'ArrayExpression') return { mode: 'value', spec: child, parent: spec, key, tag, node: v };
      spec = child;
      j += 2;
    } else if (n.name === 'ArrayExpression') {
      const idx = next ? kids(n).indexOf(next) : -1;
      const child = step(spec, Math.max(0, idx));
      if (!child) return null;
      if (!next || (next.name !== 'ObjectExpression' && next.name !== 'ArrayExpression')) return { mode: 'value', spec: child, parent: spec, key: String(idx), tag: undefined, node: next };
      spec = child;
      j += 1;
    } else return null;
  }
  return null;
}

const info = (text: string | undefined) => (text ? () => Object.assign(document.createElement('div'), { className: 'cm-codex-doc', textContent: text }) : undefined);

const complete = (root: CodexRoot) => (ctx: CompletionContext): CompletionResult | null => {
  const view = (ctx as CompletionContext & { view?: EditorView }).view;
  if (!view) return null;
  const word = ctx.matchBefore(/['"]?[\w-]*['"]?/);
  if (!ctx.explicit && (!word || word.from === word.to)) return null;
  const at = locate(view, ctx.pos, -1, root);
  if (!at) return null;
  const from = word?.from ?? ctx.pos;
  const src = ctx.state.doc.toString();
  if (at.mode === 'key') {
    const have = new Set(at.obj.getChildren('Property').filter((p) => p.firstChild !== at.on).map((p) => keyOf(p, src)));
    const s = resolve(at.spec);
    const fields: FieldInfo[] = s.t === 'tagged' && at.tag === undefined ? [{ key: s.tag, spec: step(s, s.tag)!, required: true, type: typeLabel(step(s, s.tag)!) }] : fieldsOf(at.spec, docs, at.tag);
    const options: Completion[] = fields
      .filter((f) => !have.has(f.key))
      .map((f) => ({ label: f.key, type: 'property', detail: f.type.length > 40 ? f.type.slice(0, 39) + '…' : f.type, info: info(f.doc), boost: f.required ? 1 : 0, apply: (view: EditorView, _c: Completion, from: number, to: number) => {
          const next = view.state.sliceDoc(to).match(/^\s*(.)/)?.[1];
          const insert = `${f.key}: ${literalText(defaultFor(f.spec))}${next === ',' || next === '}' ? '' : ','}`;
          view.dispatch({ changes: { from, to, insert }, selection: { anchor: from + insert.length - (next === ',' || next === '}' ? 0 : 1) } });
        } }));
    return { from, options, validFor: /^[\w-]*$/ };
  }
  const s = resolve(at.spec);
  const tagged = resolve(at.parent);
  const values = s.t === 'enum' ? s.values.map(String) : s.t === 'ref' ? root.ids(s.to) : s.t === 'boolean' ? ['true', 'false'] : [];
  if (!values.length) return null;
  const str = at.node?.name === 'String' ? at.node : null;
  // CodeMirror would match the quotes too, so an empty '' finds nothing: match the text inside them instead.
  // A value that is already valid lists every choice, so it can be swapped.
  const inside = str ? ctx.state.sliceDoc(str.from + 1, str.to - 1) : '';
  const typed = values.includes(inside) ? '' : inside;
  return {
    from: str ? str.from : from,
    to: str ? str.to : undefined,
    filter: false,
    options: values.filter((v) => v.includes(typed)).map((v) => ({
      label: s.t === 'boolean' || (s.t === 'enum' && typeof s.values[0] === 'number') ? v : `'${v}'`,
      type: 'enum',
      info: info(tagged.t === 'tagged' && at.key === tagged.tag ? variantDoc(tagged, v, docs) : undefined),
    })),
  };
};

const hover = (root: CodexRoot) => hoverTooltip((view, pos, side) => {
  const at = locate(view, pos, side, root);
  let head: string | undefined;
  let doc: string | undefined;
  if (at?.mode === 'key' && at.on) {
    const key = view.state.sliceDoc(at.on.from, at.on.to).replace(/^['"]|['"]$/g, '');
    const s = resolve(at.spec);
    const f = fieldsOf(at.spec, docs, at.tag).find((x) => x.key === key);
    if (s.t === 'tagged' && key === s.tag) head = `${key}: ${typeLabel(step(s, key)!)}`;
    else if (f) [head, doc] = [`${key}${f.required ? '' : '?'}: ${f.type}`, f.doc];
    else head = `'${key}' is not a field here`;
    return { pos: at.on.from, end: at.on.to, create: () => ({ dom: tip(head!, doc) }) };
  }
  if (at?.mode === 'value' && at.node?.name === 'String') {
    const p = resolve(at.parent);
    if (p.t !== 'tagged' || at.key !== p.tag) return null;
    doc = variantDoc(p, view.state.sliceDoc(at.node.from + 1, at.node.to - 1), docs);
    if (!doc) return null;
    return { pos: at.node.from, end: at.node.to, create: () => ({ dom: tip(view.state.sliceDoc(at.node!.from, at.node!.to), doc) }) };
  }
  return null;
});

/** `code` in the editor's colours. */
export function colored(code: string): Node[] {
  const out: Node[] = [];
  highlightCode(code, typescriptLanguage.parser.parse(code), highlight, (text, classes) => out.push(Object.assign(document.createElement('span'), { className: classes, textContent: text })), () => out.push(document.createTextNode('\n')));
  return out;
}

/** A type and what it means, as shown on hover. */
export function tip(head: string, doc?: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'cm-codex';
  const code = document.createElement('code');
  code.append(...colored(head));
  el.append(code);
  if (doc) el.append(Object.assign(document.createElement('div'), { textContent: doc }));
  return el;
}

/** Suggestions with the picked one's description beside the list or, without room, above or below it: it covers neither the list nor the line being typed. */
export const suggestions = (config: Parameters<typeof autocompletion>[0]): Extension =>
  autocompletion({
    ...config,
    positionInfo: (view, list, option, info, space) => {
      const [w, tall] = [info.right - info.left, info.bottom - info.top];
      const right = space.right - list.right >= w;
      if (right || list.left - space.left >= w) return { style: `${right ? 'left' : 'right'}: 100%; top: ${Math.min(option.top, space.bottom - tall) - list.top}px` };
      const line = view.coordsAtPos(view.state.selection.main.head) ?? option;
      const up = list.top < line.top;
      const far = (up ? list.top - space.top : space.bottom - list.bottom) >= tall;
      const gap = far ? 0 : up ? line.bottom - list.bottom : list.top - line.top;
      return { style: `${up === far ? 'bottom' : 'top'}: calc(100% + ${gap}px); left: ${Math.min(0, space.right - list.left - w)}px` };
    },
  });

/** Field names, allowed values and docs from the schema, for a unit or race file. */
export const codex = (root: CodexRoot): Extension => [
  suggestions({ override: [complete(root)], icons: false }),
  hover(root),
  EditorView.updateListener.of((u) => {
    // Moving the cursor into a value (click or arrow keys) lists its choices. Moves to another
    // line are skipped, so arrowing up and down through the file isn't caught by the list.
    if (u.docChanged || !u.transactions.some((t) => t.isUserEvent('select'))) return;
    const head = u.state.selection.main.head;
    const sameLine = u.transactions.some((t) => t.isUserEvent('select.pointer')) || u.startState.doc.lineAt(u.startState.selection.main.head).number === u.state.doc.lineAt(head).number;
    if (sameLine && locate(u.view, head, -1, root)?.mode === 'value') startCompletion(u.view);
  }),
];

/** A diagnostic for a check issue, with a one-click fix when the hint names the exact change. */
export function issueDiagnostic(src: string, span: Span, i: Issue, exact: boolean): Diagnostic {
  const d: Diagnostic = { ...span, severity: i.severity === 'error' ? 'error' : 'warning', message: `${i.code} ${i.message}${i.fix ? `\n→ ${i.fix}` : ''}` };
  if (!exact || !i.fix) return d;
  const replace = (from: number, to: number, insert: string, name: string): Diagnostic => ({
    ...d,
    actions: [{ name, apply: (view) => view.dispatch({ changes: { from, to, insert } }) }],
  });
  const use = /^Use (-?\d+(?:\.\d+)?)/.exec(i.fix);
  if (use && (i.code === 'SW1003' || i.code === 'SW1002')) return replace(span.from, span.to, use[1]!, `Use ${use[1]}`);
  const mean = /Did you mean '([^']+)'/.exec(i.fix);
  if (mean && i.code === 'SW1005') return replace(span.from, span.to, `'${mean[1]}'`, `Use '${mean[1]}'`);
  const key = String(i.path?.at(-1) ?? '');
  const k = src.lastIndexOf(key, span.from);
  if (mean && i.code === 'SW1004' && key && k >= 0) return replace(k, k + key.length, mean[1]!, `Rename to ${mean[1]}`);
  return d;
}

const highlight = HighlightStyle.define([
  { tag: [t.string, t.special(t.string)], color: '#a9f7a0' },
  { tag: [t.number, t.bool, t.null], color: '#ffb678' },
  { tag: [t.keyword, t.moduleKeyword, t.definitionKeyword, t.operatorKeyword], color: '#d8a6ff' },
  { tag: [t.propertyName, t.definition(t.propertyName)], color: '#8fd6ff' },
  { tag: [t.function(t.variableName), t.typeName], color: 'var(--text)' },
  { tag: t.comment, color: '#8380bd', fontStyle: 'italic' },
]);

const theme = EditorView.theme(
  {
    '&': { color: '#dcdaf8', height: '100%', fontSize: '12.5px' },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.7' },
    '.cm-content': { caretColor: 'var(--gold)', padding: '10px 0' },
    '.cm-cursor': { borderLeftColor: 'var(--gold)', borderLeftWidth: '2.5px' },
    '.cm-gutters': { backgroundColor: 'var(--well)', color: '#5d59a0', border: 'none' },
    '.cm-activeLine': { backgroundColor: 'rgb(255 255 255 / 0.05)' },
    '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--text)' },
    '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': { backgroundColor: 'rgb(98 212 255 / 0.25) !important' },
    '.cm-foldGutter .cm-gutterElement': { cursor: 'pointer', padding: '0 4px' },
    '.cm-foldGutter .cm-gutterElement:hover': { color: 'var(--text)' },
    '.cm-foldPlaceholder': { backgroundColor: 'var(--key)', border: 'none', color: 'var(--text)', padding: '0 8px', margin: '0 2px', borderRadius: '6px' },
    '.cm-matchingBracket': { backgroundColor: 'rgb(255 199 77 / 0.25)', outline: 'none' },
    '.cm-lintRange-error': { backgroundImage: 'none', textDecoration: 'underline wavy var(--bad)', textUnderlineOffset: '4px' },
    '.cm-lintRange-warning': { backgroundImage: 'none', textDecoration: 'underline wavy var(--warn)', textUnderlineOffset: '4px' },
    '.cm-tooltip': { backgroundColor: 'var(--plate-hi)', border: '3px solid var(--ink)', color: 'var(--text)', borderRadius: '11px', overflow: 'hidden' },
    '.cm-diagnostic': { maxWidth: '460px', padding: '8px 12px', fontFamily: 'var(--font)', fontSize: '13px', whiteSpace: 'pre-line' },
    '.cm-diagnosticAction': { backgroundColor: 'var(--gold)', color: '#3b1d02', borderRadius: '6px', fontWeight: '700' },
    '.cm-codex, .cm-codex-doc': { maxWidth: '360px', padding: '8px 12px', fontFamily: 'var(--font)', fontSize: '13px', lineHeight: '1.5' },
    '.cm-codex code': { display: 'block', color: '#8fd6ff', marginBottom: '2px' },
    '.cm-tooltip.cm-tooltip-autocomplete': { overflow: 'visible' },
    '.cm-tooltip.cm-tooltip-autocomplete > ul': { maxHeight: '16em', borderRadius: '8px' },
    '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: 'var(--key)', color: '#fff' },
    '.cm-selectionMatch': { backgroundColor: 'rgb(255 199 77 / 0.2)', borderRadius: '3px' },
    '.cm-searchMatch': { backgroundColor: 'rgb(255 199 77 / 0.3)', borderRadius: '3px' },
    '.cm-searchMatch-selected': { backgroundColor: 'rgb(255 199 77 / 0.6)' },
    '.cm-panels': { backgroundColor: 'var(--plate)', color: 'var(--text)', borderBottom: '3px solid var(--ink) !important' },
    '.cm-completionDetail': { color: 'var(--muted)', fontStyle: 'normal', marginLeft: '8px' },
  },
  { dark: true },
);

const foldMarker = (open: boolean): HTMLElement => {
  const el = document.createElement('span');
  el.textContent = open ? '▾' : '▸';
  return el;
};

/** Select `at` and bring it to the middle. */
export function reveal(view: EditorView, at: Span): void {
  view.dispatch({ selection: { anchor: at.from, head: at.to }, effects: EditorView.scrollIntoView(at.from, { y: 'center' }) });
  view.focus();
}

export interface CodeEditor {
  readonly view: EditorView;
  /** An outside change: only what differs is replaced, so the caret, folds and breakpoints stay. */
  setText(text: string): void;
  /** The same, typed by an agent: what is new since `old` comes in letter by letter. Done once all of it is seen. */
  type(text: string, by: Typist, old?: string): Promise<void>;
  text(): string;
  setDiagnostics(list: Diagnostic[]): void;
  /** Fold the `{ ... }` / `[ ... ]` values that start at these offsets. */
  fold(spans: Span[]): void;
  destroy(): void;
}

/** `assist` completes and explains the code: `codex` for data files, the bot language for bots. */
export function mountCodeEditor(parent: HTMLElement, text: string, onChange: (text: string) => void, assist: Extension = [], readOnly = false): CodeEditor {
  let outside = false;
  parent.replaceChildren();
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc: text,
      extensions: [
        lineNumbers(),
        foldGutter({ markerDOM: foldMarker }),
        lintGutter(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        drawSelection(),
        rectangularSelection(),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        highlightSelectionMatches(),
        search({ createPanel: findPanel }),
        EditorState.allowMultipleSelections.of(true),
        // Alt, as Cmd or Ctrl with a click goes to a definition in a bot
        EditorView.clickAddsSelectionRange.of((e) => e.altKey),
        EditorState.tabSize.of(2),
        EditorState.readOnly.of(readOnly),
        new LanguageSupport(typescriptLanguage),
        syntaxHighlighting(highlight),
        assist,
        keymap.of([...closeBracketsKeymap, { mac: 'Alt-Escape', run: startCompletion }, { key: 'Tab', run: acceptCompletion }, ...searchKeymap, ...lintKeymap, ...defaultKeymap, ...historyKeymap, ...foldKeymap, indentWithTab]),
        theme,
        typingField,
        EditorView.updateListener.of((u) => {
          if (u.docChanged && !outside) onChange(u.state.doc.toString());
        }),
      ],
    }),
  });
  const replace = (next: string, effects: readonly StateEffect<unknown>[] = []) => {
    outside = true;
    view.dispatch({ changes: editsBetween(view.state.doc.toString(), next), effects });
    outside = false;
  };
  return {
    view,
    setText: (next) => replace(next.replace(/\r\n?/g, '\n')),
    async type(raw, by, old = view.state.doc.toString()) {
      const next = raw.replace(/\r\n?/g, '\n');
      replace(next, [startTyping(by, landed(editsBetween(old, next)))]);
      await typeIn(view, by);
    },
    text: () => view.state.doc.toString(),
    setDiagnostics(list) {
      view.dispatch(setDiagnostics(view.state, list));
    },
    fold(spans) {
      const doc = view.state.doc;
      const effects = spans
        .filter((s) => s.to - s.from > 2 && doc.lineAt(s.from).number !== doc.lineAt(s.to).number)
        // the folding extension throws unless they come in the order of the text
        .sort((a, b) => a.from - b.from)
        .map((s) => foldEffect.of({ from: s.from + 1, to: s.to - 1 }));
      if (effects.length) view.dispatch({ effects });
    },
    destroy: () => view.destroy(),
  };
}
