import { h } from '../app/ui.ts';

/** The game's own arrow, for a cursor the browser doesn't draw: an agent's, or a locked mouse's. */
export function cursor(cls: string, ...kids: Node[]): HTMLElement {
  const el = h('div', { class: `cursor ${cls}`, html: '<svg viewBox="0 0 24 24"><path d="M5 3l14 8-6.500 1.500L9 20z"/></svg>' });
  el.append(...kids);
  return el;
}
