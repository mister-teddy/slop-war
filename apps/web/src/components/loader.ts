import { h } from '../app/ui.ts';

/** The one loading indicator: a spinning segmented ring in the middle of the space it fills, or in line in a button or a line of text. */
export const loader = (): HTMLElement => h('span', { class: 'loader', role: 'status', 'aria-label': 'Loading' });
