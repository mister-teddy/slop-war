// The game's one dropdown: a face in a button, a list of faces under it. The race picker, the
// Editor's race, unit and bot pickers and the Spec jump list all use it.

import type { App } from '../app/app.ts';
import { h } from '../app/ui.ts';
import { newButton } from './new-button.ts';
import { icon } from './icon.ts';

export interface DropItem<K> {
  key: K;
  face: (px: number) => Node[];
  /** The name for faces that are art alone, else what the face doesn't show. */
  tip?: string;
  /** Heads a new row of the grid. */
  row?: () => Node;
}

/** An art node then a name, with an optional second line. */
export const pickFace = (art: Node | null, name: string, sub?: string): Node[] => [
  ...(art ? [art] : []),
  h('span', { class: 'pick-name' }, h('b', {}, name), sub ? h('small', {}, sub) : null),
];

export function dropdown<K>(
  app: App,
  items: readonly DropItem<K>[],
  cur: K,
  pick: (k: K) => void,
  /** `label` is its tooltip, saying what the choice does; null only when a visible label sits beside it. */
  opts: {
    label: string | null;
    disabled?: boolean;
    /** Under the list; `redraw` paints the faces again and keeps the menu open. */
    footer?: (close: () => void, redraw: () => void) => Node | null;
    /** Picked from a grid that shows the art alone. */
    grid?: boolean;
    /** On the button instead of the pick, for a list that adds things. */
    face?: () => Node[];
  },
): HTMLElement {
  const wrap = h('div', { class: 'pick' });
  let menu: HTMLElement | null = null;
  let offLayer = (): void => {};
  const outside = (e: Event): void => {
    if (!wrap.contains(e.target as Node)) close();
  };
  // The menu is fixed to the viewport so scrolling panels and modals don't clip it; a scroll elsewhere closes it.
  const scrolled = (e: Event): void => {
    if (!menu?.contains(e.target as Node)) close();
  };
  const close = (): void => {
    if (!menu) return;
    menu.remove();
    menu = null;
    offLayer();
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('scroll', scrolled, true);
  };
  const open = (): void => {
    app.audio.ui('click');
    menu = h(
      'div',
      { class: 'pick-menu' + (opts.grid ? ' pick-grid' : ''), role: 'listbox' },
      ...items.flatMap((it) => [
        it.row ? h('span', { class: 'pick-row' }, it.row()) : null,
        h(
          'button',
          {
            type: 'button',
            class: 'pick-opt-btn' + (it.key === cur ? ' on' : ''),
            role: 'option',
            'aria-selected': String(it.key === cur),
            ...(it.tip ? { 'data-tip': it.tip, ...(opts.grid ? { 'aria-label': it.tip } : {}) } : {}),
            onclick: () => {
              app.audio.ui('click');
              close();
              if (it.key === cur) return;
              cur = it.key;
              paint();
              pick(it.key);
            },
          },
          ...it.face(opts.grid ? 40 : 30),
        ),
      ]),
      opts.footer?.(close, redraw) ?? null,
    );
    const r = wrap.getBoundingClientRect();
    const below = window.innerHeight - r.bottom;
    const down = below >= 200 || below >= r.top;
    Object.assign(menu.style, {
      left: `${r.left}px`,
      minWidth: `${r.width}px`,
      maxHeight: `${Math.max(120, Math.min(360, (down ? below : r.top) - 16))}px`,
      ...(down ? { top: `${r.bottom + 4}px` } : { bottom: `${window.innerHeight - r.top + 4}px` }),
    });
    wrap.appendChild(menu);
    const on = menu.querySelector<HTMLElement>('.pick-opt-btn.on');
    if (on) menu.scrollTop = on.offsetTop - menu.clientHeight / 2;
    offLayer = app.pushLayer(close);
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('scroll', scrolled, true);
  };
  const redraw = (): void => {
    const top = menu?.scrollTop ?? 0;
    close();
    open();
    paint();
    if (menu) menu.scrollTop = top;
  };
  const btn = h('button', { type: 'button', class: 'pick-btn', disabled: !!opts.disabled, 'aria-haspopup': 'listbox', onclick: () => (menu ? close() : open()) });
  // Shows the pick at once, for callers that don't render again.
  const paint = (): void => {
    const shown = items.find((it) => it.key === cur) ?? items[0];
    const tip = opts.label ?? shown?.tip;
    if (tip) btn.dataset.tip = tip;
    if (opts.label) btn.setAttribute('aria-label', opts.label);
    btn.replaceChildren(...(opts.face?.() ?? shown?.face(opts.grid ? 30 : 26) ?? []), ...(opts.disabled ? [] : [icon('chevron', 14)]));
  };
  paint();
  wrap.appendChild(btn);
  return wrap;
}

/** The "+ New ..." row at the end of a dropdown. */
export const dropNew = (app: App, label: string, run: () => void) => (close: () => void) =>
  newButton(app, label, () => { close(); run(); });
