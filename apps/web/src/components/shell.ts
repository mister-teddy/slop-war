import type { App } from '../app/app.ts';
import { h } from '../app/ui.ts';
import { icon } from './icon.ts';

/** The header every menu screen shares: Back, the window onto its place in space, the title and the screen's own controls. */
export const pageHead = (app: App, title: string, back: () => void, ...controls: (Node | null)[]): HTMLElement =>
  h(
    'header',
    { class: 'page-head' },
    h('button', { type: 'button', class: 'qbtn', 'aria-label': 'Back', onclick: () => { app.audio.ui('click'); back(); } }, icon('back')),
    h('div', { class: 'page-art' }),
    h('h1', {}, title),
    ...controls,
  );

/** A full menu screen: the shared header over a body that scrolls. */
export const screenShell = (app: App, title: string, controls: (Node | null)[], ...body: (Node | null)[]): HTMLElement =>
  h('div', { class: 'screen' }, pageHead(app, title, () => app.leave(), ...controls), h('main', { class: 'page-body' }, ...body));

/** A titled card. */
export const card = (title: string, ...body: (Node | null)[]): HTMLElement => h('div', { class: 'card' }, h('h3', {}, title), ...body);

/** A menu screen of cards side by side. */
export const cardScreen = (app: App, title: string, back: () => void, ...cards: Node[]): HTMLElement =>
  h('div', { class: 'screen' }, pageHead(app, title, back), h('main', { class: 'page-body card-grid' }, ...cards));

/** Notes where a screen is scrolled to; what it returns scrolls the one drawn after it there. */
export function holdScroll(old: Element | null): (next: Element) => void {
  const at = old?.querySelector('.page-body')?.scrollTop ?? 0;
  return (next) => next.querySelector('.page-body')?.scrollTo(0, at);
}
