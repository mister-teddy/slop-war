// Every browse screen (Replays, Ladder, History): a list on the left, the picked item in full on the right.

import { h } from '../app/ui.ts';

export const detailPanel = (): HTMLElement => h('section', { class: 'split-detail card' });

export const listDetail = (left: (Node | null)[], detail: HTMLElement): HTMLElement =>
  h('div', { class: 'split' }, h('section', { class: 'split-left card' }, ...left), detail);

/** One clickable row per item; a click marks it and calls `pick`, a double click calls `open`. */
export function pickRows<T>(items: T[], row: (t: T) => Node[], pick: (t: T) => void, open?: (t: T) => void): HTMLElement[] {
  const rows: HTMLElement[] = items.map((t) =>
    h(
      'button',
      {
        type: 'button',
        class: 'split-row',
        onclick: (e: Event) => {
          for (const r of rows) r.classList.toggle('on', r === e.currentTarget);
          pick(t);
        },
        ondblclick: open ? () => open(t) : undefined,
      },
      ...row(t),
    ),
  );
  return rows;
}
