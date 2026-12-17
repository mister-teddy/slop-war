import { h } from '../app/ui.ts';
import { icon } from './icon.ts';

export function searchInput(placeholder: string, value: string, onInput: (v: string) => void): HTMLElement {
  return h(
    'label',
    { class: 'search' },
    icon('search', 15),
    h('input', { type: 'search', placeholder, value, spellcheck: false, oninput: (e: Event) => onInput((e.target as HTMLInputElement).value) }),
  );
}
