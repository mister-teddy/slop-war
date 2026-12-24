// An agent's change to the code, seen being typed. All of it is in the text at once, so it can be edited,
// undone and played right away: only its look is held back, and let in letter by letter.

import { foldedRanges } from '@codemirror/language';
import { StateEffect, StateField, Transaction, type EditorState } from '@codemirror/state';
import { Decoration, EditorView, WidgetType } from '@codemirror/view';
import type { Span } from './code-editor.ts';
import { h } from './ui.ts';

interface Edit extends Span {
  insert: string;
}

/** Tables of lines larger than this are not worth comparing. */
const MAX_CELLS = 4e6;

/** What turns `a` into `b`: the lines that differ, down to the letters that do. */
export function editsBetween(a: string, b: string): Edit[] {
  const [x, y] = [a.split(/(?<=\n)/), b.split(/(?<=\n)/)];
  let head = 0;
  while (head < x.length && head < y.length && x[head] === y[head]) head++;
  let [n, m] = [x.length, y.length];
  while (n > head && m > head && x[n - 1] === y[m - 1]) n--, m--;

  // same[i, j]: how many lines the rest of `a` from i and of `b` from j have in common
  const w = m - head + 1;
  const compared = (n - head) * w < MAX_CELLS;
  const same = new Uint32Array(compared ? (n - head + 1) * w : 0);
  const at = (i: number, j: number) => (i - head) * w + j - head;
  if (compared)
    for (let i = n - 1; i >= head; i--) {
      for (let j = m - 1; j >= head; j--) same[at(i, j)] = x[i] === y[j] ? same[at(i + 1, j + 1)]! + 1 : Math.max(same[at(i + 1, j)]!, same[at(i, j + 1)]!);
    }

  const edits: Edit[] = [];
  let pos = x.slice(0, head).join('').length;
  const add = (from: string, to: string) => {
    const short = Math.min(from.length, to.length);
    let l = 0;
    while (l < short && from[l] === to[l]) l++;
    let r = 0;
    while (r < short - l && from.at(-1 - r) === to.at(-1 - r)) r++;
    if (from !== to) edits.push({ from: pos + l, to: pos + from.length - r, insert: to.slice(l, to.length - r) });
    pos += from.length;
  };
  const common = (i: number, j: number) => compared && i < n && j < m && x[i] === y[j];
  for (let [i, j] = [head, head]; i < n || j < m; ) {
    const [i0, j0] = [i, j];
    while ((i < n || j < m) && !common(i, j)) if (j === m || (i < n && same[at(i + 1, j)]! >= same[at(i, j + 1)]!)) i++; else j++;
    if (i - i0 === j - j0) for (let k = i0; k < i; k++) add(x[k]!, y[j0 + k - i0]!);
    else add(x.slice(i0, i).join(''), y.slice(j0, j).join(''));
    if (common(i, j)) pos += x[i++]!.length, j++;
  }
  return edits;
}

/** Where the inserted text of `edits` ends up. */
export function landed(edits: readonly Edit[]): Span[] {
  let grown = 0;
  return edits.map(({ from, to, insert }) => {
    const span = { from: from + grown, to: from + grown + insert.length };
    grown += insert.length - (to - from);
    return span;
  });
}

export interface Typist {
  name: () => string;
  /** Told where on the screen its caret is; `ms`: how long it takes to get there from outside the code. */
  follow: (x: number, y: number, ms: number) => void;
}

interface Typing {
  name: string;
  /** What is new; none once all of it is seen. */
  spans: readonly Span[];
  /** Its caret, up to where it is typed. It stays there after that. */
  head: number;
  /** All of it is typed and its glow fades. */
  fading: boolean;
}

class Caret extends WidgetType {
  private readonly name: string;
  private readonly resting: boolean;
  constructor(name: string, resting: boolean) {
    super();
    this.name = name;
    this.resting = resting;
  }
  override eq(other: Caret): boolean {
    return other.name === this.name && other.resting === this.resting;
  }
  toDOM(): HTMLElement {
    return h('span', { class: 'cm-agent-caret' + (this.resting ? ' resting' : '') }, h('span', { class: 'ed-cursor-tag' }, this.name));
  }
}

const TYPED = Decoration.mark({ class: 'cm-typed' });
const UNTYPED = Decoration.mark({ class: 'cm-untyped' });
const FADING = Decoration.mark({ class: 'ed-flash' });

const setTyping = StateEffect.define<Typing | null>();
/** What is being typed; an edit of the player's shows all of it at once. */
export const typingField = StateField.define<Typing | null>({
  create: () => null,
  update(typing, tr) {
    for (const e of tr.effects) if (e.is(setTyping)) return e.value;
    if (!typing || !tr.docChanged) return typing;
    const to = (pos: number) => tr.changes.mapPos(pos);
    return { ...typing, spans: tr.annotation(Transaction.userEvent) ? [] : typing.spans.map((s) => ({ from: to(s.from), to: to(s.to) })), head: to(typing.head) };
  },
  provide: (field) =>
    EditorView.decorations.from(field, (typing) => {
      if (!typing) return Decoration.none;
      const { name, spans, head, fading } = typing;
      const marks = spans.flatMap(({ from, to }) => {
        const cut = fading ? to : Math.max(from, Math.min(to, head));
        return [...(cut > from ? [(fading ? FADING : TYPED).range(from, cut)] : []), ...(to > cut ? [UNTYPED.range(cut, to)] : [])];
      });
      return Decoration.set([...marks, Decoration.widget({ widget: new Caret(name, !spans.length), side: -1 }).range(head)], true);
    }),
});

const LETTER_MS = 40;
/** At most this long for all letters, and for all ways between them, however much there is. */
const TYPE_MS = 1600;
const GLIDES_MS = 1000;
const GLIDE_MS = 300;
const FADE_MS = 1300;

/** Also goes on in a pane that draws no frames. */
const frame = (): Promise<void> =>
  new Promise((r) => {
    requestAnimationFrame(() => r());
    window.setTimeout(r, 100);
  });

/** Holds back `spans` until `typeIn`, or shows them right away where nothing is to move. */
export function startTyping(by: Typist, spans: readonly Span[]): StateEffect<Typing | null> {
  const still = document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [first, last] = [spans[0], spans.at(-1)];
  return setTyping.of(first && last ? { name: by.name(), spans: still ? [] : spans, head: still ? last.to : first.from, fading: false } : null);
}

/** The parts of what is being typed that are not folded away. */
const unfolded = (state: EditorState): Span[] =>
  (state.field(typingField)?.spans ?? []).flatMap((s) => {
    const parts: Span[] = [];
    let { from } = s;
    foldedRanges(state).between(s.from, s.to, (a, b) => {
      if (a > from) parts.push({ from, to: a });
      from = Math.max(from, b);
    });
    return from < s.to || from === s.from ? [...parts, { from, to: s.to }] : parts;
  });

/** Types what `typingField` holds back. */
export async function typeIn(view: EditorView, by: Typist): Promise<void> {
  const update = (change: Partial<Typing>, ...effects: StateEffect<unknown>[]) => {
    const typing = view.state.field(typingField);
    if (typing) view.dispatch({ effects: [setTyping.of({ ...typing, ...change }), ...effects] });
  };
  // what gets folded away does so by the next frame
  await frame();
  const spans = unfolded(view.state);
  update({ spans });
  const letterMs = Math.min(LETTER_MS, TYPE_MS / spans.reduce((n, s) => n + s.to - s.from, 1));
  const glide = Math.min(GLIDE_MS, GLIDES_MS / spans.length);
  for (const i of spans.keys()) {
    const start = performance.now() + glide;
    for (let last; ; await frame()) {
      const span = view.state.field(typingField)?.spans[i];
      if (!span || !view.dom.isConnected) return;
      if (document.hidden) return update({ spans: [] });
      const length = span.to - span.from;
      // -1: on its way there
      const typed = Math.max(-1, Math.min(length, Math.floor((performance.now() - start) / letterMs)));
      if (typed !== last) {
        const head = span.from + Math.max(0, typed);
        update({ head }, EditorView.scrollIntoView(head, { yMargin: 60 }));
        const at = view.coordsAtPos(head);
        if (at) by.follow(at.left, at.bottom, typed < 0 ? glide : 0);
        last = typed;
      }
      if (typed === length) break;
    }
  }
  update({ fading: true });
  window.setTimeout(() => view.state.field(typingField)?.fading && update({ spans: [], fading: false }), FADE_MS);
}
