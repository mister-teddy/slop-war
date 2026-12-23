// The Editor's Code tab: a real editor (CodeMirror) over a unit file. Typing is parsed back into
// data with the same syntax tree that highlights it, never evaluated, so only plain literals
// count; anything else is marked where it stands.

import { autocompletion, completionKeymap, startCompletion, type Completion, type CompletionContext, type CompletionResult } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { typescriptLanguage } from '@codemirror/lang-javascript';
import { HighlightStyle, LanguageSupport, bracketMatching, foldEffect, foldGutter, foldKeymap, indentOnInput, syntaxHighlighting, syntaxTree } from '@codemirror/language';
import { lintGutter, setDiagnostics, type Diagnostic } from '@codemirror/lint';
import { EditorState } from '@codemirror/state';
import { EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, hoverTooltip, keymap, lineNumbers } from '@codemirror/view';
import type { SyntaxNode } from '@lezer/common';
import { tags as t } from '@lezer/highlight';
import { defaultFor, fieldsOf, parseDocs, resolve, step, typeLabel, variantDoc, type FieldInfo } from '@slopwar/check/codex.ts';
import type { Issue } from '@slopwar/check/issues.ts';
import { UNIT, type RefTo, type Spec } from '@slopwar/check/schema.ts';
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

function tip(head: string, doc?: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'cm-codex';
  el.append(Object.assign(document.createElement('code'), { textContent: head }));
  if (doc) el.append(Object.assign(document.createElement('div'), { textContent: doc }));
  return el;
}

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
  { tag: [t.string, t.special(t.string)], color: '#a5e88d' },
  { tag: [t.number, t.bool, t.null], color: '#ffb070' },
  { tag: [t.keyword, t.moduleKeyword, t.definitionKeyword, t.operatorKeyword], color: '#c792ea' },
  { tag: [t.propertyName, t.definition(t.propertyName)], color: '#82c8ff' },
  { tag: [t.function(t.variableName), t.typeName], color: '#e6f0fa' },
  { tag: t.comment, color: '#5d7488', fontStyle: 'italic' },
]);

const theme = EditorView.theme(
  {
    '&': { color: '#dbe7f3', backgroundColor: '#03060b', fontSize: '12px', border: '1px solid var(--line)', borderRadius: '4px' },
    '&.cm-focused': { outline: 'none', borderColor: 'var(--line-strong)' },
    '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.7' },
    '.cm-content': { caretColor: '#ffbe4a', padding: '8px 0' },
    '.cm-cursor': { borderLeftColor: '#ffbe4a', borderLeftWidth: '2px' },
    '.cm-gutters': { backgroundColor: '#03060b', color: '#3d5468', border: 'none' },
    '.cm-activeLine': { backgroundColor: 'rgba(96, 168, 224, 0.06)' },
    '.cm-activeLineGutter': { backgroundColor: 'transparent', color: '#9fb4c8' },
    '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': { backgroundColor: 'rgba(78, 203, 255, 0.22) !important' },
    '.cm-foldGutter .cm-gutterElement': { cursor: 'pointer', color: '#5d7488', padding: '0 4px' },
    '.cm-foldGutter .cm-gutterElement:hover': { color: '#e6f0fa' },
    '.cm-foldPlaceholder': { backgroundColor: 'rgba(96, 168, 224, 0.12)', border: '1px solid var(--line)', color: '#9fb4c8', padding: '0 6px', margin: '0 2px', borderRadius: '3px' },
    '.cm-matchingBracket': { backgroundColor: 'rgba(255, 190, 74, 0.18)', outline: 'none' },
    '.cm-lintRange-error': { backgroundImage: 'none', textDecoration: 'underline wavy #ff5447', textUnderlineOffset: '4px' },
    '.cm-lintRange-warning': { backgroundImage: 'none', textDecoration: 'underline wavy #f5c84c', textUnderlineOffset: '4px' },
    '.cm-tooltip': { backgroundColor: '#07101c', border: '1px solid var(--line-strong)', color: 'var(--text)', borderRadius: '4px' },
    '.cm-diagnostic': { fontFamily: 'var(--sans, system-ui)', fontSize: '12px', whiteSpace: 'pre-line' },
    '.cm-diagnosticAction': { backgroundColor: '#ffbe4a', color: '#1a1206', borderRadius: '3px', fontWeight: '600' },
    '.cm-codex': { maxWidth: '360px', padding: '6px 8px', fontSize: '12px', lineHeight: '1.5' },
    '.cm-codex code': { display: 'block', color: '#82c8ff', fontFamily: 'var(--mono)', marginBottom: '2px' },
    '.cm-codex-doc': { maxWidth: '300px', padding: '6px 8px', fontSize: '12px', lineHeight: '1.5' },
    '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: 'rgba(78, 203, 255, 0.22)', color: 'var(--text)' },
    '.cm-completionDetail': { color: '#5d7488', fontStyle: 'normal', marginLeft: '8px' },
  },
  { dark: true },
);

const foldMarker = (open: boolean): HTMLElement => {
  const el = document.createElement('span');
  el.textContent = open ? '▾' : '▸';
  return el;
};

export interface CodeEditor {
  readonly view: EditorView;
  /** Replace the whole text (an outside change), keeping the scroll position. */
  setText(text: string): void;
  text(): string;
  setDiagnostics(list: Diagnostic[]): void;
  /** Fold the `{ ... }` / `[ ... ]` values that start at these offsets. */
  fold(spans: Span[]): void;
  /** The DOM line showing offset `pos`, to point the agent cursor at. */
  lineAt(pos: number): HTMLElement | null;
  destroy(): void;
}

/** `root` null: plain TypeScript, no codex (a bot). */
export function mountCodeEditor(parent: HTMLElement, text: string, onChange: (text: string) => void, root: CodexRoot | null, readOnly = false): CodeEditor {
  let outside = false;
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
        indentOnInput(),
        bracketMatching(),
        EditorState.tabSize.of(2),
        EditorState.readOnly.of(readOnly),
        new LanguageSupport(typescriptLanguage),
        syntaxHighlighting(highlight),
        ...(root ? [autocompletion({ override: [complete(root)], icons: false }), hover(root)] : []),
        keymap.of([...completionKeymap, ...defaultKeymap, ...historyKeymap, ...foldKeymap, indentWithTab]),
        theme,
        EditorView.updateListener.of((u) => {
          if (u.docChanged && !outside) onChange(u.state.doc.toString());
          // Moving the cursor into a value (click or arrow keys) lists its choices. Moves to another
          // line are skipped, so arrowing up and down through the file isn't caught by the list.
          const head = u.state.selection.main.head;
          const moved = root && !u.docChanged && u.transactions.some((t) => t.isUserEvent('select'));
          const sameLine = moved && (u.transactions.some((t) => t.isUserEvent('select.pointer')) || u.startState.doc.lineAt(u.startState.selection.main.head).number === u.state.doc.lineAt(head).number);
          if (sameLine && locate(u.view, head, -1, root)?.mode === 'value') startCompletion(u.view);
        }),
      ],
    }),
  });
  return {
    view,
    setText(next) {
      if (next === view.state.doc.toString()) return;
      const top = view.scrollDOM.scrollTop;
      outside = true;
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: next } });
      outside = false;
      view.scrollDOM.scrollTop = top;
    },
    text: () => view.state.doc.toString(),
    setDiagnostics(list) {
      view.dispatch(setDiagnostics(view.state, list));
    },
    fold(spans) {
      const doc = view.state.doc;
      const effects = spans
        .filter((s) => s.to - s.from > 2 && doc.lineAt(s.from).number !== doc.lineAt(s.to).number)
        .map((s) => foldEffect.of({ from: s.from + 1, to: s.to - 1 }));
      if (effects.length) view.dispatch({ effects });
    },
    lineAt(pos) {
      const { node } = view.domAtPos(Math.min(pos, view.state.doc.length));
      const el = node instanceof HTMLElement ? node : node.parentElement;
      return el?.closest<HTMLElement>('.cm-line') ?? null;
    },
    destroy: () => view.destroy(),
  };
}
