// What makes the bot editor an IDE: completion, types on hover, argument hints, problems, go to
// definition, rename and format, all answered by service.worker.ts.

import { insertCompletionText, type Completion, type CompletionContext, type CompletionResult } from '@codemirror/autocomplete';
import { syntaxTree } from '@codemirror/language';
import { nextDiagnostic, setDiagnostics } from '@codemirror/lint';
import { EditorSelection, Prec, StateEffect, StateField, type Extension } from '@codemirror/state';
import { Decoration, EditorView, ViewPlugin, hoverTooltip, keymap, showTooltip, type DecorationSet, type Tooltip } from '@codemirror/view';
import type { RaceDef } from '@slopwar/api';
import type { SignatureHelpTriggerReason } from 'typescript';
import { colored, reveal, suggestions, tip, type Span } from '../app/code-editor.ts';
import { LOOK } from '../app/editor-shell.ts';
import { h } from '../app/ui.ts';
import { icon } from '../components/icon.ts';
import LanguageWorker from './service.worker.ts?worker';
import type { Problem, Reply, Request, Service, Suggestion } from './service.worker.ts';

export interface BotLanguageOptions {
  /** The races `src` names, and the one its `ctx` is typed for. */
  races: (src: string) => { own: string | null; defs: Record<string, RaceDef> };
  /** The picture of a unit or building of the bot's race, by id. */
  art: (id: string) => HTMLElement | null;
  /** Problems in the code as it stands. */
  onProblems: (list: readonly Problem[]) => void;
  /** Show a definition outside the bot. */
  openFile: (name: string, text: string, at: Span) => void;
}

export interface BotLanguage {
  extension: Extension;
  /** Check again if a race the bot names has changed or loaded. */
  refresh: (view: EditorView) => void;
  format: (view: EditorView) => Promise<void>;
  nextProblem: (view: EditorView) => void;
}

// ------------------------------------------------------------------ the worker

let worker: Worker | null = null;
let count = 0;
const waiting = new Map<number, { resolve: (value: unknown) => void; reject: (e: Error) => void }>();
/** What the worker has: the text and races it was last sent. */
let sent = { text: '', races: '' };

const start = (): Worker => {
  const w = new LanguageWorker();
  w.onmessage = ({ data }: MessageEvent<Reply>) => {
    const p = waiting.get(data.id);
    waiting.delete(data.id);
    if ('error' in data) p?.reject(new Error(data.error));
    else p?.resolve(data.value);
  };
  w.onerror = (e) => {
    for (const p of waiting.values()) p.reject(new Error(e.message || 'The language worker did not load.'));
    waiting.clear();
    w.terminate();
    worker = null;
    sent = { text: '', races: '' };
  };
  return w;
};

function ask<K extends keyof Service>(method: K, ...args: Parameters<Service[K]>): Promise<ReturnType<Service[K]>> {
  worker ??= start();
  const id = ++count;
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve: resolve as (value: unknown) => void, reject });
    worker!.postMessage({ id, method, args } as Request);
  });
}

/** Tells the worker the text the next questions are about. */
function sync(text: string, racesIn: BotLanguageOptions['races']): void {
  const { own, json } = racesOf(text, racesIn);
  const races = JSON.stringify([own, json]);
  if (text === sent.text && races === sent.races) return;
  sent = { text, races };
  ask('sync', text, json, own).catch((e: Error) => console.error(e));
}

const racesOf = (text: string, racesIn: BotLanguageOptions['races']) => {
  const { own, defs } = racesIn(text);
  return { own, json: Object.fromEntries(Object.entries(defs).map(([id, def]) => [id, JSON.stringify(def, (k, v: unknown) => (LOOK.includes(k) ? undefined : v), 2)])) };
};

/** What is wrong with a bot's code, on screen or not. */
export function checkBot(text: string, races: BotLanguageOptions['races']): Promise<Problem[]> {
  sync(text, races);
  return ask('check');
}

// ------------------------------------------------------------------ marks in the text

const rangesField = (cls: string) => {
  const set = StateEffect.define<readonly Span[]>();
  const mark = Decoration.mark({ class: cls });
  const field = StateField.define<DecorationSet>({
    create: () => Decoration.none,
    update: (marks, tr) => tr.effects.reduce((m, e) => (e.is(set) ? Decoration.set(e.value.filter((s) => s.to > s.from).map((s) => mark.range(s.from, s.to)), true) : m), marks.map(tr.changes)),
    provide: (f) => EditorView.decorations.from(f),
  });
  return { set, field };
};
const unused = rangesField('cm-unused');
const occurrences = rangesField('cm-occurrence');

const setHint = StateEffect.define<Tooltip | null>();
const hint = StateField.define<Tooltip | null>({
  create: () => null,
  update: (now, tr) => tr.effects.reduce<Tooltip | null>((v, e) => (e.is(setHint) ? e.value : v), now && tr.docChanged ? { ...now, pos: tr.changes.mapPos(now.pos) } : now),
  provide: (f) => showTooltip.from(f),
});

/** A rename types over every use of the name at once, until Enter, Escape or a click. */
const setRenaming = StateEffect.define<boolean>();
const renaming = StateField.define<boolean>({
  create: () => false,
  update: (now, tr) => tr.effects.reduce((v, e) => (e.is(setRenaming) ? e.value : v), now && !tr.isUserEvent('select.pointer')),
});
const endRename = (view: EditorView): boolean => {
  if (!view.state.field(renaming)) return false;
  view.dispatch({ selection: { anchor: view.state.selection.main.head }, effects: setRenaming.of(false) });
  return true;
};

const KIND: Record<string, string> = {
  method: 'method', function: 'function', 'local function': 'function', property: 'property', getter: 'property',
  keyword: 'keyword', interface: 'interface', type: 'type', class: 'class', string: 'text',
};

const theme = EditorView.theme({
  '.cm-unused': { opacity: '0.5' },
  '.cm-occurrence': { backgroundColor: 'rgb(98 212 255 / 0.16)', borderRadius: '3px' },
  '.cm-codex': { maxWidth: '460px' },
  '.cm-codex code': { whiteSpace: 'pre-wrap', maxHeight: '9.5em', overflowY: 'auto' },
  '.cm-hint b': { color: 'var(--gold)' },
  '.cm-codex-do': { display: 'flex', gap: '6px', marginTop: '8px' },
  '.cm-suggest-art': { display: 'inline-flex', verticalAlign: 'middle', width: '24px', height: '22px', marginRight: '6px' },
  '.cm-completionIcon': { width: '1.1em', opacity: '1', color: 'var(--muted)' },
  '.cm-completionIcon-method, .cm-completionIcon-function': { color: '#d8a6ff' },
  '.cm-completionIcon-property, .cm-completionIcon-variable': { color: '#8fd6ff' },
  '.cm-completionIcon-property:after': { content: '"•"' },
  '.cm-completionIcon-keyword': { color: '#ffb678' },
  '.cm-completionIcon-text': { display: 'none' },
});

export function botLanguage(o: BotLanguageOptions): BotLanguage {
  /** Ask about the text as it is now; null when it can't say, or when the text changed before the answer came. */
  const query = async <K extends Exclude<keyof Service, 'sync'>>(view: EditorView, method: K, ...args: Parameters<Service[K]>): Promise<ReturnType<Service[K]> | null> => {
    const { doc } = view.state;
    sync(doc.toString(), o.races);
    try {
      const value = await ask(method, ...args);
      return view.state.doc === doc ? value : null;
    } catch (e) {
      console.error(e);
      return null;
    }
  };

  // ---------------------------------------------------------------- completion

  const option = (s: Suggestion, view: EditorView): Completion => ({
    label: s.name,
    type: KIND[s.kind] ?? 'variable',
    boost: 20 - s.rank,
    info: async () => {
      const d = await query(view, 'details', view.state.selection.main.head, s);
      return d?.code ? tip(d.code, d.doc) : null;
    },
    apply: !s.source
      ? s.insert
      : (_view, _c, from, to) =>
          void query(view, 'details', to, s).then((d) => view.dispatch(insertCompletionText(view.state, s.insert ?? s.name, from, to), { changes: d?.edits ?? [] })),
  });

  const complete = async (ctx: CompletionContext): Promise<CompletionResult | null> => {
    const { view } = ctx;
    if (!view || ctx.state.field(renaming)) return null;
    const word = ctx.matchBefore(/[\w$]+/);
    const last = ctx.state.sliceDoc(ctx.pos - 1, ctx.pos);
    const trigger = !word && (last === '.' || last === "'" || last === '"' || last === '`') ? last : undefined;
    if (!word && !trigger && !ctx.explicit) return null;
    sync(ctx.state.doc.toString(), o.races);
    const list = await ask('complete', ctx.pos, trigger).catch((e: Error) => (console.error(e), null));
    if (!list || ctx.aborted) return null;
    return { from: list.from ?? word?.from ?? ctx.pos, to: list.to, options: list.items.map((s) => option(s, view)), validFor: list.items.some((s) => s.kind === 'string') ? /^[\w$-]*$/ : /^[\w$]*$/ };
  };

  // ---------------------------------------------------------------- moving around and changing names

  const goTo = async (view: EditorView, pos: number): Promise<void> => {
    const d = await query(view, 'definition', pos);
    if (d?.file) o.openFile(d.file.name, d.file.text, d);
    else if (d) reveal(view, d);
  };

  const rename = async (view: EditorView, pos: number): Promise<void> => {
    const at = await query(view, 'rename', pos);
    if (!at?.length || view.state.readOnly) return;
    const changes = view.state.changes(at.flatMap((l) => [{ from: l.from, insert: l.prefix }, { from: l.to, insert: l.suffix }]));
    const ranges = at.map((l) => EditorSelection.range(changes.mapPos(l.from, 1), changes.mapPos(l.to, -1)));
    view.dispatch({ changes, selection: EditorSelection.create(ranges, Math.max(0, at.findIndex((l) => pos >= l.from && pos <= l.to))), effects: setRenaming.of(true) });
    view.focus();
  };

  const format = async (view: EditorView): Promise<void> => {
    const changes = await query(view, 'format');
    if (changes?.length && !view.state.readOnly) view.dispatch({ changes, userEvent: 'input.format' });
  };

  const hover = hoverTooltip(async (view, pos) => {
    const q = await query(view, 'hover', pos);
    if (!q?.code || q.code === 'any') return null;
    const [def, names] = await Promise.all([query(view, 'definition', pos), query(view, 'rename', pos)]);
    const dom = tip(q.code, q.doc);
    const button = (ic: 'link' | 'edit', label: string, run: () => void) => h('button', { type: 'button', class: 'chip-btn', 'data-tip': label, 'aria-label': label, onclick: run }, icon(ic, 14));
    const buttons = [
      def && (def.file || pos < def.from || pos > def.to) ? button('link', 'Definition (F12)', () => void goTo(view, pos)) : null,
      names?.length ? button('edit', 'Rename (F2)', () => void rename(view, pos)) : null,
    ].filter((b) => b !== null);
    if (buttons.length) dom.append(h('div', { class: 'cm-codex-do' }, ...buttons));
    return { pos: q.from, end: q.to, above: true, create: () => ({ dom }) };
  });

  // ---------------------------------------------------------------- argument hints

  const showHint = async (view: EditorView, reason: SignatureHelpTriggerReason): Promise<void> => {
    const s = await query(view, 'signature', view.state.selection.main.head, reason);
    if (!s && !view.state.field(hint)) return;
    const create = () => {
      const code = h('code', {}, ...colored(s!.before), h('b', {}, s!.arg), ...colored(s!.after));
      return { dom: h('div', { class: 'cm-codex cm-hint' }, code, s!.doc ? h('div', {}, s!.doc) : null) };
    };
    view.dispatch({ effects: setHint.of(s && { pos: s.at, above: true, create }) });
  };

  /** The argument list the cursor is directly in, not inside an object or function passed to it. */
  const inArguments = (view: EditorView): boolean => {
    let n = syntaxTree(view.state).resolveInner(view.state.selection.main.head, -1);
    while (n.parent && !/^(ArgList|ObjectExpression|ArrayExpression|ParamList|Block)$/.test(n.name)) n = n.parent;
    return n.name === 'ArgList';
  };

  const hints = EditorView.updateListener.of((u) => {
    if (!u.docChanged && !u.selectionSet) return;
    const { head } = u.state.selection.main;
    const last = u.state.sliceDoc(head - 1, head);
    if (u.transactions.some((t) => t.isUserEvent('input.type')) && (last === '(' || last === ',') && inArguments(u.view)) void showHint(u.view, { kind: 'characterTyped', triggerCharacter: last });
    else if (u.state.field(hint)) void showHint(u.view, { kind: 'retrigger' });
  });

  // ---------------------------------------------------------------- problems and uses

  const checkers = new WeakMap<EditorView, (ms: number) => void>();
  const checker = ViewPlugin.define((view) => {
    let timer = 0;
    let gone = false;
    const run = async () => {
      const list = await query(view, 'check');
      if (!list || gone) return;
      const { doc } = view.state;
      const problems = list.filter((p) => p.level !== 'unused');
      view.dispatch(
        setDiagnostics(view.state, problems.map((p) => ({
          from: p.from,
          to: p.to,
          severity: p.level === 'error' ? 'error' : 'warning',
          message: p.message,
          actions: p.fixes.map((f) => ({ name: f.name, apply: (v: EditorView) => { if (v.state.doc === doc) v.dispatch({ changes: f.edits }); } })),
        }))),
        { effects: unused.set.of(list.filter((p) => p.level === 'unused')) },
      );
      o.onProblems(problems);
    };
    const schedule = (ms: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void run(), ms);
    };
    checkers.set(view, schedule);
    schedule(0);
    return {
      update: (u) => {
        if (u.docChanged) schedule(400);
      },
      destroy: () => {
        gone = true;
        window.clearTimeout(timer);
      },
    };
  });

  const uses = ViewPlugin.define((view) => {
    let timer = 0;
    const run = async () => {
      const { selection } = view.state;
      const at = selection.ranges.length === 1 && selection.main.empty ? await query(view, 'occurrences', selection.main.head) : [];
      if (at && view.state.selection.eq(selection) && (at.length || view.state.field(occurrences.field).size)) view.dispatch({ effects: occurrences.set.of(at) });
    };
    return {
      update: (u) => {
        if (!u.docChanged && !u.selectionSet) return;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => void run(), 150);
      },
      destroy: () => window.clearTimeout(timer),
    };
  });

  const atCursor = (run: (view: EditorView, pos: number) => Promise<void>) => (view: EditorView) => {
    void run(view, view.state.selection.main.head);
    return true;
  };

  return {
    extension: [
      unused.field,
      occurrences.field,
      hint,
      renaming,
      theme,
      suggestions({ override: [complete], addToOptions: [{ position: 20, render: (c) => {
        const art = c.type === 'text' ? o.art(c.label) : null;
        return art && h('span', { class: 'cm-suggest-art' }, art);
      } }] }),
      hover,
      hints,
      checker,
      uses,
      EditorView.domEventHandlers({
        mousedown: (e, view) => {
          const pos = e.button === 0 && (e.metaKey || e.ctrlKey) ? view.posAtCoords({ x: e.clientX, y: e.clientY }) : null;
          if (pos === null) return false;
          e.preventDefault();
          void goTo(view, pos);
          return true;
        },
      }),
      Prec.highest(keymap.of([
        { key: 'Enter', run: endRename },
        { key: 'Escape', run: endRename },
      ])),
      Prec.high(keymap.of([
        { key: 'F12', run: atCursor(goTo) },
        { key: 'F2', run: atCursor(rename) },
        { key: 'Shift-Alt-f', run: atCursor(format) },
        { key: 'Mod-s', run: atCursor(format), preventDefault: true },
        { key: 'Mod-Shift-Space', run: (view) => (void showHint(view, { kind: 'invoked' }), true) },
        {
          key: 'Escape',
          run: (view) => {
            if (view.state.field(hint)) view.dispatch({ effects: setHint.of(null) });
            return false;
          },
        },
      ])),
    ],
    refresh: (view) => {
      const { own, json } = racesOf(view.state.doc.toString(), o.races);
      if (JSON.stringify([own, json]) !== sent.races) checkers.get(view)?.(0);
    },
    format,
    nextProblem: (view) => {
      nextDiagnostic(view);
      view.focus();
    },
  };
}
