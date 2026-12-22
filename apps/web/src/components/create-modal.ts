// "New race / unit / building / research / bot": a name, a look, and a start, either a copy of
// something that exists or an empty one built on it. Nothing is made until Create.
// Without `from` it edits the name and look of one that exists.

import { BOT_COLORS, type BotColor } from '@slopwar/api';
import { TEAM_COLORS } from '@slopwar/engine/constants.ts';
import type { App } from '../app/app.ts';
import { h } from '../app/ui.ts';
import { dropdown, type DropItem } from './dropdown.ts';
import { icon } from './icon.ts';
import { agentStack } from './agent-logos.ts';
import { openModal } from './modal.ts';
import { openAuthModal } from '../app/auth.ts';

export interface Made<K> {
  name: string;
  from: K;
  empty: boolean;
  art: string;
  color: BotColor;
}

export interface CreateSpec<K extends string> {
  title: string;
  icon: string;
  name: string;
  /** A look to pick apart from the start (a race's emblem, a bot's avatar); with `color`, a colour row sits under its grid. */
  art?: { items: (color: BotColor) => DropItem<string>[]; cur: string; color?: BotColor };
  /** Where a new one starts; left out to edit an existing one. */
  from?: { items: DropItem<K>[]; cur: K };
  /** Empty still starts from `from` (its look and size). */
  emptyFrom?: boolean;
  /** Shown when a first try failed. */
  error?: string;
  /** Made only once signed in: signed out, Create reads "Login to Create". */
  login?: boolean;
  /** Makes it; returns why not (the modal opens again with it), or null. */
  create: (m: Made<K>) => string | null;
}

export function openCreate<K extends string>(app: App, spec: CreateSpec<K>): void {
  const noun = spec.title.replace(/^(New|Edit) /, '').toLowerCase();
  const from = spec.from;
  const signIn = !!spec.login && !app.arena.session;
  const st: Made<K> = { name: spec.name, from: from?.cur as K, empty: true, art: spec.art?.cur ?? '', color: spec.art?.color ?? 'red' };
  const body = h('div', { class: 'create' });
  const err = h('div', { class: 'create-err' }, ...(spec.error ? [icon('warn', 14), spec.error] : []));
  const input = h('input', { type: 'text', value: st.name, maxLength: 40, 'aria-label': 'Name', oninput: () => (st.name = input.value) }) as HTMLInputElement;
  const go = () => {
    const name = st.name.trim();
    if (!name) return err.replaceChildren(icon('warn', 14), 'Name it first');
    close();
    const make = () => {
      const why = spec.create({ ...st, name });
      if (why) openCreate(app, { ...spec, name, ...(from ? { from: { ...from, cur: st.from } } : {}), ...(spec.art ? { art: { ...spec.art, cur: st.art, color: st.color } } : {}), error: why });
    };
    if (signIn) openAuthModal(app, { onSuccess: make });
    else make();
  };
  input.addEventListener('keydown', (e) => e.key === 'Enter' && go());
  const render = () => {
    body.replaceChildren(
      h(
        'div',
        { class: 'create-row' },
        spec.art
          ? iconPicker(app, { ...spec.art, cur: st.art, color: spec.art.color && st.color }, `Icon of ${from ? 'the new' : 'your'} ${noun}`, (art, color) => {
              const moved = art !== st.art;
              st.art = art;
              st.color = color;
              if (moved) render();
            })
          : null,
        input,
      ),
      from
        ? h(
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
        st.empty && !spec.emptyFrom ? null : dropdown(app, from.items, st.from, (k) => { st.from = k; render(); }, { label: `What the new ${noun} starts from` }),
      )
        : null,
      err,
      h(
        'div',
        { class: 'create-foot' },
        h('span', { class: 'create-agent' }, agentStack(18), `Coding agent can ${from ? 'create' : 'edit'} a ${noun} for you`),
        h('button', { type: 'button', class: 'mbtn primary compact', onclick: go }, ...(signIn ? ['Login to Create'] : from ? [icon('plus', 14), 'Create'] : [icon('save', 14), 'Save'])),
      ),
    );
  };
  render();
  const close = openModal(app, 'create-box', [icon(spec.icon), ' ', spec.title], [body]);
  requestAnimationFrame(() => input.select());
}

/** An icon picked from a grid; with `color`, a colour row under the grid recolours it. */
function iconPicker(
  app: App,
  art: { items: (color: BotColor) => DropItem<string>[]; cur: string; color?: BotColor | undefined },
  label: string,
  pick: (art: string, color: BotColor) => void,
): HTMLElement {
  let color = art.color ?? 'red';
  const items = art.items(color);
  const colorRow = (_close: () => void, redraw: () => void) =>
    h(
      'div',
      { class: 'pick-colors' },
      ...BOT_COLORS.map((c, i) =>
        h('button', {
          type: 'button',
          class: 'pick-color' + (c === color ? ' on' : ''),
          'aria-label': TEAM_COLORS[i]!.name,
          style: { background: TEAM_COLORS[i]!.main },
          onclick: () => {
            color = c;
            items.splice(0, items.length, ...art.items(c));
            redraw();
            pick(art.cur, c);
          },
        }),
      ),
    );
  return dropdown(app, items, art.cur, (k) => pick(k, color), { label, grid: true, footer: art.color ? colorRow : undefined });
}
