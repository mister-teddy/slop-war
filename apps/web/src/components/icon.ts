import { h } from '../app/ui.ts';
import { iconSvg, type IconId } from '../ui/icons.ts';

/** A line-art icon from the shared set, sized in px and coloured by the text. */
export const icon = (id: IconId, px = 16): HTMLElement => h('span', { class: 'ico', html: iconSvg(id, px) });
