import { h } from '../app/ui.ts';
import type { IconId } from '../ui/icons.ts';
import { icon } from './icon.ts';

export function searchInput(placeholder: string, value: string, onInput: (v: string) => void, ic: IconId = 'search'): HTMLElement {
  return h(
    'label',
    { class: 'search' },
    icon(ic, 15),
    h('input', { type: 'search', placeholder, value, spellcheck: false, oninput: (e: Event) => onInput((e.target as HTMLInputElement).value) }),
  );
}
