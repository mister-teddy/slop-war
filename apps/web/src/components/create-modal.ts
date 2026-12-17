// "New race / unit / building / research / bot": a name, a look, and a start, either a copy of
// something that exists or an empty one built on it. Nothing is made until Create.

import type { App } from '../app/app.ts';
import { h } from '../app/ui.ts';
import { dropdown, type DropItem } from './dropdown.ts';
import { icon } from './icon.ts';
import { agentStack } from './agent-logos.ts';
import { openModal } from './modal.ts';

export interface Made<K> {
  name: string;
  from: K;
  empty: boolean;
  art: string;
}

export interface CreateSpec<K extends string> {
  title: string;
  icon: string;
  name: string;
  /** A look to pick apart from the start (a race's emblem, a bot's avatar). */
  art?: { items: DropItem<string>[]; cur: string };
  from: { items: DropItem<K>[]; cur: K };
  /** Empty still starts from `from` (its look and size). */
  emptyFrom?: boolean;
  /** Shown when a first try failed. */
  error?: string;
  /** Makes it; returns why not (the modal opens again with it), or null. */
  create: (m: Made<K>) => string | null;
}

export function openCreate<K extends string>(app: App, spec: CreateSpec<K>): void {
  const noun = spec.title.replace(/^New /, '').toLowerCase();
  const st: Made<K> = { name: spec.name, from: spec.from.cur, empty: true, art: spec.art?.cur ?? '' };
  const body = h('div', { class: 'create' });
  const err = h('div', { class: 'create-err' }, ...(spec.error ? [icon('warn', 14), spec.error] : []));
  const input = h('input', { type: 'text', value: st.name, maxLength: 40, 'aria-label': 'Name', oninput: () => (st.name = input.value) }) as HTMLInputElement;
  const go = () => {
    const name = st.name.trim();
    if (!name) return err.replaceChildren(icon('warn', 14), 'Name it first');
    close();
    const why = spec.create({ ...st, name });
    if (why) openCreate(app, { ...spec, name, from: { ...spec.from, cur: st.from }, ...(spec.art ? { art: { ...spec.art, cur: st.art } } : {}), error: why });
  };
  input.addEventListener('keydown', (e) => e.key === 'Enter' && go());
  const render = () =>
    body.replaceChildren(
      h('div', { class: 'create-row' }, spec.art ? dropdown(app, spec.art.items, st.art, (k) => { st.art = k; render(); }, { label: `Icon of the new ${noun}`, grid: true }) : null, input),
      h(
        'div',
        { class: 'create-row' },
        h(
          'div',
          { class: 'seg-tabs' },
          ...([
            [true, 'plus', 'Empty'],
            [false, 'tree', 'Fork'],
          ] as const).map(([empty, ic, label]) =>
            h('button', { type: 'button', class: st.empty === empty ? 'active' : '', onclick: () => { app.audio.ui('click'); st.empty = empty; render(); } }, icon(ic, 14), label),
          ),
        ),
        st.empty && !spec.emptyFrom ? null : dropdown(app, spec.from.items, st.from, (k) => { st.from = k; render(); }, { label: `What the new ${noun} starts from` }),
      ),
      err,
      h(
        'div',
        { class: 'create-foot' },
        h('span', { class: 'create-agent' }, agentStack(18), `Coding agent can create a ${noun} for you`),
        h('button', { type: 'button', class: 'mbtn primary compact', onclick: go }, icon('plus', 14), 'Create'),
      ),
    );
  render();
  const close = openModal(app, 'create-box', [icon(spec.icon), ' ', spec.title], [body]);
  requestAnimationFrame(() => input.select());
}
