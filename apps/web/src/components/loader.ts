import { h } from '../app/ui.ts';

/** The one loading indicator: a spinning segmented ring, sized to the text around it. */
export const loader = (): HTMLElement => h('span', { class: 'loader', role: 'status', 'aria-label': 'Loading' });
