// Every modal's frame: a title row with the close button, then its body.

import type { App } from '../app/app.ts';
import { h } from '../app/ui.ts';
import { icon } from './icon.ts';

type Kid = Node | string | null;

export const modalHead = (title: Kid[], close: () => void, ...extra: Kid[]): HTMLElement =>
  h('div', { class: 'modal-head' }, h('h2', {}, ...title), h('div', { class: 'row' }, ...extra, h('button', { type: 'button', class: 'qbtn', 'aria-label': 'Close', onclick: () => close() }, icon('cancel', 14))));

export const modalBox = (cls: string, head: HTMLElement, ...body: Kid[]): HTMLElement => h('div', { class: `modal-box rts-bezel ${cls}` }, head, ...body);

export const backdrop = (...kids: Kid[]): HTMLElement => h('div', { class: 'screen overlay modal-backdrop' }, ...kids);

/** Opens a modal and returns its close. */
export function openModal(app: App, cls: string, title: Kid[], body: Kid[], opts: { onClose?: () => void; head?: Kid[] } = {}): (handover?: boolean) => void {
  const close = app.modal(backdrop(modalBox(cls, modalHead(title, () => close(), ...(opts.head ?? [])), ...body)), opts);
  return close;
}
