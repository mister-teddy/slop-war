// Find and replace over a code file, in one row.

import { SearchQuery, closeSearchPanel, findNext, findPrevious, getSearchQuery, replaceAll, replaceNext, setSearchQuery } from '@codemirror/search';
import { runScopeHandlers, type EditorView, type Panel } from '@codemirror/view';
import { h } from '../app/ui.ts';
import type { IconId } from '../ui/icons.ts';
import { icon } from './icon.ts';
import { searchInput } from './search.ts';

export function findPanel(view: EditorView): Panel {
  const now = getSearchQuery(view.state);
  const set = () => view.dispatch({ effects: setSearchQuery.of(new SearchQuery({ search: find.value, replace: swap.value, literal: true })) });
  const field = (label: string, value: string, ic: IconId) => {
    const el = searchInput(label, value, set, ic);
    return { el, input: el.querySelector('input')! };
  };
  const { el: findEl, input: find } = field('Find', now.search, 'search');
  const { el: swapEl, input: swap } = field('Replace', now.replace, 'swap');
  find.setAttribute('main-field', 'true');
  const button = (label: string, run: (view: EditorView) => boolean, ...face: (Node | string)[]) => h('button', { type: 'button', class: 'chip-btn', 'data-tip': label, 'aria-label': label, onclick: () => run(view) }, ...face);
  const canReplace = !view.state.readOnly;
  const dom = h(
    'div',
    {
      class: 'find-panel',
      onkeydown: (e: KeyboardEvent) => {
        const enter = e.key === 'Enter' ? (e.target === find ? (e.shiftKey ? findPrevious : findNext) : e.target === swap ? replaceNext : null) : null;
        if (enter ? enter(view) : runScopeHandlers(view, e, 'search-panel')) e.preventDefault();
      },
    },
    findEl,
    button('Previous (Shift+Enter)', findPrevious, icon('back', 14)),
    button('Next (Enter)', findNext, icon('move', 14)),
    ...(canReplace ? [swapEl, button('Replace', replaceNext, icon('check', 14)), button('Replace all', replaceAll, icon('check', 14), 'All')] : []),
    button('Close (Esc)', closeSearchPanel, icon('cancel', 14)),
  );
  return {
    dom,
    top: true,
    mount: () => find.select(),
    update: (u) => {
      for (const e of u.transactions.flatMap((t) => t.effects)) {
        if (!e.is(setSearchQuery)) continue;
        if (e.value.search !== find.value) find.value = e.value.search;
        if (e.value.replace !== swap.value) swap.value = e.value.replace;
      }
    },
  };
}
