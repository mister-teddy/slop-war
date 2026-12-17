import type { App } from '../app/app.ts';
import { h } from '../app/ui.ts';
import { icon } from './icon.ts';

/** The header every menu screen shares: Back, the title, and the screen's own controls on the right. */
export function pageHead(app: App, title: string, back: () => void, ...right: (Node | null)[]): HTMLElement {
  return h(
    'header',
    { class: 'page-head rts-bezel' },
    h(
      'div',
      { class: 'page-head-left' },
      h('button', { type: 'button', class: 'qbtn back-btn', onclick: () => { app.audio.ui('click'); back(); } }, icon('back'), 'Back'),
      h('h1', { class: 'page-title' }, title),
    ),
    h('div', { class: 'page-head-right' }, ...right),
  );
}

/** A full menu screen: the shared header over the screen's body. */
export function screenShell(app: App, title: string, back: () => void, right: (Node | null)[], ...body: (Node | null)[]): HTMLElement {
  return h('div', { class: 'screen arena-screen' }, pageHead(app, title, back, ...right), ...body);
}
