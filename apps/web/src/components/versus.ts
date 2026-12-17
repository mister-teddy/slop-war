import { h } from '../app/ui.ts';

/** The one "vs" between two sides, anywhere in the game. */
export const versus = (): HTMLElement => h('span', { class: 'vs' }, 'vs');
