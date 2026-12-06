// The Editor's Code tab: a real editor (CodeMirror) over a unit file. Typing is parsed back into
// data with the same syntax tree that highlights it, never evaluated, so only plain literals
// count; anything else is marked where it stands.

import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { typescriptLanguage } from '@codemirror/lang-javascript';
import { HighlightStyle, LanguageSupport, bracketMatching, foldEffect, foldGutter, foldKeymap, indentOnInput, syntaxHighlighting } from '@codemirror/language';
import { lintGutter, setDiagnostics, type Diagnostic } from '@codemirror/lint';
import { EditorState } from '@codemirror/state';
import { EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from '@codemirror/view';
import type { SyntaxNode } from '@lezer/common';
import { tags as t } from '@lezer/highlight';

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

export function mountCodeEditor(parent: HTMLElement, text: string, onChange: (text: string) => void): CodeEditor {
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
        new LanguageSupport(typescriptLanguage),
        syntaxHighlighting(highlight),
        keymap.of([...defaultKeymap, ...historyKeymap, ...foldKeymap, indentWithTab]),
        theme,
        EditorView.updateListener.of((u) => {
          if (u.docChanged && !outside) onChange(u.state.doc.toString());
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
