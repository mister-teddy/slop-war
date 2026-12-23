import type { App } from '../app/app.ts';
import { h } from '../app/ui.ts';

/** One choice out of a few, side by side. A `pick` that returns false leaves the choice where it was. */
export function tabs<K extends string | number>(app: App, items: readonly (readonly [K, ...(Node | string)[]])[], cur: K, pick: (k: K) => unknown): HTMLElement {
  const row = h(
    'div',
    { class: 'seg-tabs' },
    ...items.map(([key, ...face]) => {
      const b = h('button', { type: 'button', class: key === cur ? 'on' : '', 'data-tab': key, onclick: () => {
        app.audio.ui('click');
        if (b.className || pick(key) === false) return;
        for (const x of row.children) x.className = x === b ? 'on' : '';
      } }, ...face);
      return b;
    }),
  );
  return row;
}
