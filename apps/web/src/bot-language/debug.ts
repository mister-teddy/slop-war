// Breakpoints in the bot editor (a click on a line number, or F9), and the line where the match stands
// still with the values on it.

import { Prec, RangeSet, StateEffect, StateField, type EditorState, type Extension } from '@codemirror/state';
import { Decoration, EditorView, GutterMarker, WidgetType, keymap, lineNumberMarkers, lineNumbers, type DecorationSet } from '@codemirror/view';
import type { SourceSpan } from '@slopwar/sandbox/debug';
import { h } from '../app/ui.ts';

/** Where the bot stopped or crashed, in the source it runs. */
export interface Spot {
  source: string;
  at: SourceSpan;
  values: readonly (readonly [name: string, text: string])[];
  error?: string;
}

export type StepWay = 'run' | 'back' | 'over' | 'into' | 'out';

export interface BotDebug {
  extension: Extension;
  /** The lines with a breakpoint. */
  breaks: (state: EditorState) => SourceSpan[];
  show: (view: EditorView, spot: Spot | null) => void;
}

const toggle = StateEffect.define<number>();
const setSpot = StateEffect.define<Spot | null>();

const breakMark = new (class extends GutterMarker {
  override elementClass = 'cm-break';
})();

const breakpoints = StateField.define<RangeSet<GutterMarker>>({
  create: () => RangeSet.empty,
  update(set, tr) {
    let next = set.map(tr.changes);
    for (const e of tr.effects) {
      if (!e.is(toggle)) continue;
      const at = e.value;
      let had = false;
      next.between(at, at, () => void (had = true));
      next = next.update(had ? { filter: (from) => from !== at } : { add: [breakMark.range(at)] });
    }
    return next;
  },
  provide: (f) => lineNumberMarkers.from(f),
});

class Values extends WidgetType {
  readonly spot: Spot;
  constructor(spot: Spot) {
    super();
    this.spot = spot;
  }
  override eq(other: Values) {
    return JSON.stringify(other.spot.values) === JSON.stringify(this.spot.values) && other.spot.error === this.spot.error;
  }
  toDOM() {
    const { values, error } = this.spot;
    return h('span', { class: 'cm-values' }, ...values.map(([name, text]) => h('span', {}, h('b', {}, name), ` ${text}`)), error ? h('span', { class: 'cm-crash-text' }, error) : null);
  }
}

const spotField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(set, tr) {
    let next = tr.docChanged ? Decoration.none : set;
    for (const e of tr.effects) {
      if (!e.is(setSpot)) continue;
      const spot = e.value;
      if (!spot) next = Decoration.none;
      else {
        const line = tr.state.doc.lineAt(spot.at.from);
        next = Decoration.set([
          Decoration.line({ class: spot.error ? 'cm-crash' : 'cm-stopped' }).range(line.from),
          Decoration.widget({ widget: new Values(spot), side: 1 }).range(line.to),
        ]);
      }
    }
    return next;
  },
  provide: (f) => EditorView.decorations.from(f),
});

const theme = EditorView.theme({
  '.cm-lineNumbers .cm-gutterElement': { cursor: 'pointer' },
  '.cm-lineNumbers .cm-gutterElement:hover': { color: 'var(--bad)' },
  '.cm-lineNumbers .cm-gutterElement.cm-break': { backgroundColor: 'var(--bad)', borderRadius: '6px', color: '#fff', fontWeight: '700' },
  '.cm-line.cm-stopped': { backgroundColor: 'rgb(255 199 77 / 0.2)', boxShadow: 'inset 3px 0 0 var(--gold)' },
  '.cm-line.cm-crash': { backgroundColor: 'rgb(255 106 94 / 0.18)', boxShadow: 'inset 3px 0 0 var(--bad)' },
  '.cm-values': {
    // A line that runs out of the view would take its values with it
    position: 'sticky',
    right: '8px',
    display: 'inline-block',
    maxWidth: '320px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    verticalAlign: 'bottom',
    marginLeft: '18px',
    padding: '0 9px',
    borderRadius: '6px',
    backgroundColor: 'var(--plate-hi)',
    color: '#c9b36a',
  },
  '.cm-values > span': { marginRight: '14px' },
  '.cm-values b': { color: 'var(--gold)', fontWeight: '600' },
  '.cm-values .cm-crash-text': { color: '#ffb3ab' },
});

/** `step` walks a stopped match; false when none is stopped. */
export function botDebug(o: { onBreaks: () => void; step: (way: StepWay) => boolean }): BotDebug {
  const breaks = (state: EditorState): SourceSpan[] => {
    const lines = new Map<number, SourceSpan>();
    for (const at = state.field(breakpoints).iter(); at.value; at.next()) {
      const { from, to } = state.doc.lineAt(at.from);
      lines.set(from, { from, to });
    }
    return [...lines.values()];
  };
  const flip = (view: EditorView, pos: number) => {
    view.dispatch({ effects: toggle.of(view.state.doc.lineAt(pos).from) });
    o.onBreaks();
    return true;
  };
  return {
    extension: [
      breakpoints,
      spotField,
      theme,
      lineNumbers({ domEventHandlers: { mousedown: (view, line) => flip(view, line.from) } }),
      Prec.high(keymap.of([
        { key: 'F9', run: (view) => flip(view, view.state.selection.main.head) },
        { key: 'F10', run: () => o.step('over'), shift: () => o.step('back') },
        { key: 'F11', run: () => o.step('into'), shift: () => o.step('out') },
      ])),
    ],
    breaks,
    show: (view, spot) => {
      if (spot && spot.source !== view.state.doc.toString()) return;
      view.dispatch({ effects: [setSpot.of(spot), ...(spot && !spot.error ? [EditorView.scrollIntoView(spot.at.from, { y: 'nearest', yMargin: 80 })] : [])] });
    },
  };
}
