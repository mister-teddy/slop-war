import type { ValueRow } from '@slopwar/sandbox/debug';
import { h } from '../app/ui.ts';

interface Leaf {
  el: HTMLElement;
  text: HTMLElement;
  kids: HTMLElement;
  path: string[];
}

/** A tree of named values that opens a level at a time. `look` reads the top level, then what is in each opened path. */
export function inspector(look: (open: string[][]) => ValueRow[][], opened: string[][]): { el: HTMLElement; refresh: (flash: boolean) => void } {
  const el = h('div', { class: 'inspector' });
  const open = new Map(opened.map((p) => [JSON.stringify(p), p]));
  const leaves = new Map<string, Leaf>();

  const leaf = (path: string[]): Leaf => {
    const key = JSON.stringify(path);
    const text = h('span', { class: 'inspector-value' });
    const name = h('button', { type: 'button', class: 'inspector-row', onclick: () => {
      if (!open.delete(key)) open.set(key, path);
      refresh(false);
    } }, h('b', {}, path.at(-1)!), text);
    const kids = h('div', { class: 'inspector-kids' });
    return { el: h('div', {}, name, kids), text, kids, path };
  };

  const refresh = (flash: boolean) => {
    const paths = [...open.values()];
    const [root = [], ...inside] = look(paths);
    const rows = new Map(paths.map((p, i) => [JSON.stringify(p), inside[i] ?? []]));
    const live = new Set<string>();
    const fill = (into: HTMLElement, list: ValueRow[], path: string[]) => {
      const now = list.map(([name, value, opens]) => {
        const at = [...path, name];
        const key = JSON.stringify(at);
        live.add(key);
        const known = leaves.get(key);
        const l = known ?? leaf(at);
        leaves.set(key, l);
        const isOpen = opens && open.has(key);
        l.el.className = opens ? (isOpen ? 'opens open' : 'opens') : '';
        if (l.text.textContent !== value) {
          l.text.textContent = value;
          if (known && flash) l.text.getAnimations().length || l.text.animate([{ color: 'var(--gold)' }, {}], 700);
        }
        fill(l.kids, isOpen ? rows.get(key)! : [], at);
        return l.el;
      });
      if (now.length !== into.children.length || now.some((n, i) => into.children[i] !== n)) into.replaceChildren(...now);
    };
    fill(el, root, []);
    for (const key of leaves.keys()) if (!live.has(key)) leaves.delete(key);
  };
  return { el, refresh };
}
