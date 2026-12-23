import { h } from '../app/ui.ts';

/** A link that opens another site in its own tab. */
export const externalLink = (href: string, props: { class: string; 'data-tip'?: string }, ...body: (Node | string)[]): HTMLElement =>
  h('a', { ...props, href, target: '_blank', rel: 'noopener' }, ...body);
