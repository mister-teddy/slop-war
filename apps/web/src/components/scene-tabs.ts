// The preview's tabs, like a browser's: the match, then a tab for each scene.

import type { App } from '../app/app.ts';
import type { Army, Scene } from '../app/scene.ts';
import { h } from '../app/ui.ts';
import type { IconId } from '../ui/icons.ts';
import { openMenu, type MenuItem } from './context-menu.ts';
import { icon } from './icon.ts';

export interface SceneTabsProps {
  /** Who meets in the match. */
  match: string;
  scenes: readonly Scene[];
  /** The open one; null is the match. */
  cur: Scene | null;
  /** A unit's picture and name, by `race:unit`. */
  unit: (id: string, side: number, px: number) => { art: Node; name: string };
  pick: (s: Scene | null) => void;
  menu: (s: Scene) => MenuItem[];
  add: () => void;
  roll: () => void;
}

/** Kinds of unit shown on each side of a tab. */
const KINDS = 2;

export function sceneTabs(app: App, o: SceneTabsProps): HTMLElement {
  const tap = (run: () => void) => () => {
    app.audio.ui('click');
    run();
  };
  const tool = (ic: IconId, tip: string, run: () => void) => h('button', { type: 'button', class: 'chip-btn', 'data-tip': tip, 'aria-label': tip, onclick: tap(run) }, icon(ic, 14));
  const army = (a: Army, side: number) =>
    Object.entries(a)
      .slice(0, KINDS)
      .map(([id, n]) => h('span', { class: 'scene-unit' }, o.unit(id, side, 24).art, h('small', {}, String(n))));
  const names = (a: Army) => Object.entries(a).map(([id, n]) => `${n} ${o.unit(id, 0, 1).name}`).join(', ');
  const tab = (s: Scene | null, face: (Node | string)[], tip: string) => {
    const on = s === o.cur;
    const items = s ? o.menu(s) : [];
    return h(
      'div',
      {
        class: 'scene-tab' + (on ? ' on' : ''),
        oncontextmenu: (e: MouseEvent) => {
          if (!items.length) return;
          e.preventDefault();
          openMenu(app, e.clientX, e.clientY, items);
        },
      },
      h('button', { type: 'button', 'aria-pressed': String(on), 'aria-label': tip, 'data-tip': tip, onclick: tap(() => on || o.pick(s)) }, ...face),
      on && s
        ? h('button', { type: 'button', class: 'scene-more', 'aria-label': 'More', onclick: (e: MouseEvent) => {
            const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
            openMenu(app, r.left, r.bottom + 4, items);
          } }, icon('more', 14))
        : null,
    );
  };
  const row = h(
    'div',
    { class: 'scene-tabs' },
    tab(null, [icon('attack', 14), 'Match'], o.match),
    ...o.scenes.map((s) => tab(s, [...army(s.mine, 0), h('i', {}, 'vs'), ...army(s.enemies, 1)], `${names(s.mine)} vs ${names(s.enemies)}`)),
  );
  // scrollIntoView would move the whole panel too
  requestAnimationFrame(() => (row.scrollLeft += row.querySelector('.on')!.getBoundingClientRect().left - row.getBoundingClientRect().left));
  return h('div', { class: 'scene-bar' }, row, tool('plus', 'New scene', o.add), tool('dice', 'Random scene', o.roll));
}
