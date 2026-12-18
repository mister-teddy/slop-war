// The Editor's frame for every file it opens (unit, building, research, race, bot): the same
// tab bar and title, list rows and sections, and the same reset beside publish.

import { baseRaceIds, unitDefsFor } from '@slopwar/engine/data/index.ts';
import type { App } from './app.ts';
import type { BotColor } from '@slopwar/api';
import { botColor } from '../components/bot-avatar.ts';
import { h } from './ui.ts';
import { openMenu, type MenuItem } from '../components/context-menu.ts';
import type { DropItem } from '../components/dropdown.ts';
import { icon } from '../components/icon.ts';

export const edTabs = <T extends string>(app: App, tabs: readonly (readonly [T, string, string])[], cur: T, set: (t: T) => void): HTMLElement =>
  h('div', { class: 'seg-tabs' }, ...tabs.map(([t, ic, label]) => h('button', { type: 'button', class: cur === t ? 'active' : '', 'data-tab': t, onclick: () => { app.audio.ui('click'); set(t); } }, icon(ic, 14), label)));

/** Tabs, the title, then the open file's bar at the end. */
export const edHead = (tabs: HTMLElement | null, title: HTMLElement, bar: HTMLElement | null = null): HTMLElement => h('div', { class: 'ed-tabs' }, tabs, title, bar);

export const setTitle = (title: HTMLElement, name: string, badge: Node | null): void => title.replaceChildren(h('b', {}, name), badge ?? '');

export const edSection = (label: string, ic: string, rows: Node[], add: Node | null): HTMLElement =>
  h('div', { class: 'ed-units' }, h('div', { class: 'ed-sec' }, icon(ic, 14), label), ...rows, add);

export interface RowOpts {
  on: boolean;
  art: Node | null;
  name: string;
  badge?: Node | null;
  edited?: boolean;
  bad?: boolean;
  data?: Record<string, string>;
  pick: () => void;
  /** Reset or delete, on right click or the row's ⋯. */
  menu?: MenuItem[];
}

export const edRow = (app: App, o: RowOpts): HTMLElement => {
  const menu = o.menu?.length ? o.menu : null;
  const more = menu
    ? h('span', {
        class: 'ed-more',
        role: 'button',
        'aria-label': 'More',
        onclick: (e: MouseEvent) => {
          e.stopPropagation();
          const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
          openMenu(app, r.left, r.bottom + 4, menu);
        },
      }, icon('more', 14))
    : null;
  return h(
    'button',
    {
      type: 'button',
      class: 'ed-unit' + (o.on ? ' on' : ''),
      ...o.data,
      onclick: () => { app.audio.ui('click'); o.pick(); },
      oncontextmenu: (e: MouseEvent) => {
        if (!menu) return;
        e.preventDefault();
        openMenu(app, e.clientX, e.clientY, menu);
      },
    },
    o.badge ?? null,
    o.art,
    h('span', { class: 'ed-unit-name' }, o.name),
    o.edited ? h('span', { class: 'ed-dot edited', 'data-tip': 'Edited' }) : null,
    o.bad ? h('span', { class: 'ed-dot bad', 'data-tip': 'Problems' }) : null,
    more,
  );
};

/** Back to the version it came from, or gone when it is new. */
export const resetItems = (edited: boolean, isNew: boolean, run: () => void): MenuItem[] =>
  !edited ? [] : isNew ? [{ icon: 'trash', label: 'Delete', run, confirm: true }] : [{ icon: 'reset', label: 'Reset', run, confirm: true }];

export const tierBadge = (tier: number): HTMLElement => h('span', { class: `ed-tier t${tier}` }, `T${tier}`);

/** The preview panel beside every file: its body scrolls, its call to action stays docked at the foot. */
export const fillSide = (side: HTMLElement, body: (Node | null)[], foot: (Node | null)[], wide = false): void => {
  side.classList.toggle('wide', wide);
  side.replaceChildren(h('div', { class: 'ed-side-body' }, ...body), h('div', { class: 'ed-side-foot' }, ...foot));
};

/** Every house unit as `race:unit`, the ids a bot's avatar names. */
export const unitItems = (app: App, color: BotColor): DropItem<string>[] =>
  baseRaceIds().flatMap((r) => unitDefsFor(r).map((d) => ({ key: d.id, tip: d.name, face: (px: number) => [app.iconCanvas(d, botColor({ color }), px)] })));

/** `My Thing` as `my-thing`. */
export const slugOf = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'new';

/** `stem`, or `stem-2`, `stem-3`… whichever is free. */
export const freeId = (stem: string, taken: (id: string) => boolean): string => {
  let id = stem;
  for (let i = 2; taken(id); i++) id = `${stem}-${i}`;
  return id;
};

export interface FileSpec {
  /** Folder shown muted before the file name, with its trailing slash. */
  dir: string;
  name: string;
  /** Where its source is published, once known. */
  url?: Promise<string | null>;
  /** Renames the file; returns why not, or null. */
  rename?: (next: string) => string | null;
  text: () => string;
}

/** The bar over every code file: its path (a click renames it), its GitHub link once published, and copy. */
export const codeBar = (f: FileSpec, renamed: () => void): HTMLElement => {
  const bar = h('div', { class: 'ed-code-bar' });
  const path = (name: Node | string) => h('span', { class: 'ed-path' }, h('span', { class: 'muted' }, f.dir), typeof name === 'string' ? h('b', {}, name) : name, h('span', { class: 'muted' }, '.ts'));
  const rename = f.rename;
  const startRename = () => {
    if (!rename) return;
    const input = h('input', { class: 'ed-file-input', value: f.name, spellcheck: false, 'aria-label': 'File id', 'data-tip': 'Id of this file' }) as HTMLInputElement;
    input.size = Math.max(6, f.name.length + 1);
    const done = (commit: boolean) => {
      if (!input.isConnected) return;
      const why = commit ? rename(input.value.trim()) : null;
      if (why) {
        input.classList.add('bad');
        input.dataset.tip = why;
        return input.focus();
      }
      renamed();
    };
    input.oninput = () => {
      input.size = Math.max(6, input.value.length + 1);
      input.classList.remove('bad');
    };
    input.onkeydown = (e) => {
      if (e.key === 'Enter') done(true);
      if (e.key === 'Escape') done(false);
    };
    input.onblur = () => done(true);
    file.replaceWith(h('span', { class: 'chip-btn ed-file editing' }, icon('code', 14), path(input)));
    input.focus();
    input.select();
  };
  const file = rename
    ? h('button', { type: 'button', class: 'chip-btn ed-file', 'data-tip': 'Rename', onclick: startRename }, icon('code', 14), path(f.name))
    : h('span', { class: 'chip-btn ed-file' }, icon('code', 14), path(f.name));
  const copy = h('button', { type: 'button', class: 'chip-btn', 'data-tip': 'Copy', onclick: () => void navigator.clipboard?.writeText(f.text()).then(() => copy.replaceChildren(icon('check', 14))) }, icon('copy', 14));
  bar.append(file, copy);
  void f.url?.then((url) => url && bar.isConnected && copy.before(h('a', { class: 'chip-btn', href: url, target: '_blank', rel: 'noopener', 'data-tip': 'Open on GitHub' }, icon('link', 14))));
  return bar;
};
