// Every modal's frame: a title row with the close button, then its body.

import type { App, ModalOptions } from '../app/app.ts';
import { h } from '../app/ui.ts';
import { icon } from './icon.ts';

type Kid = Node | string | null;

/** Opens a modal and returns its close; a click beside it closes it too. `head` sits next to the close button. */
export function openModal(app: App, cls: string, title: Kid[], body: Kid[], opts: ModalOptions & { head?: Kid[] } = {}): (handover?: boolean) => void {
  const el = h(
    'div',
    { class: 'screen overlay modal-backdrop', onclick: (e: Event) => { if (e.target === el) close(); } },
    h('div', { class: `modal-box ${cls}` }, h('div', { class: 'modal-head' }, h('h2', {}, ...title), ...(opts.head ?? []), h('button', { type: 'button', class: 'qbtn', 'aria-label': 'Close', onclick: () => close() }, icon('cancel', 14))), ...body),
  );
  const close = app.modal(el, opts);
  return close;
}
