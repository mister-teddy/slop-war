// The frame every Bot Arena view shares (Ladder, History, Account): one header,
// one set of tabs and one content column, so switching tabs never moves anything.

import type { App } from './app.ts';
import type { ArenaTab } from './arena.ts';
import { h } from './ui.ts';
import { screenShell } from '../components/shell.ts';
import { openAuthModal } from './auth.ts';


export function mpScreen(app: App, active: ArenaTab | 'live', go: (to: ArenaTab) => void, ...body: (Node | null)[]): HTMLElement {
  const s = app.arena.session;
  const tab = (key: ArenaTab, label: string) =>
    h(
      'button',
      {
        type: 'button',
        class: active === key ? 'active' : '',
        onclick: () => {
          app.audio.ui('click');
          if (key === 'account' && !app.arena.session) openAuthModal(app, { onSuccess: () => go('account') });
          else if (key !== active) go(key);
        },
      },
      label,
    );
  return screenShell(
    app,
    'Bot Arena',
    [h('div', { class: 'seg-tabs' }, tab('bots', 'Ladder'), tab('history', 'History'), tab('account', s ? `@${s.handle}` : 'Account'))],
    h('div', { class: 'arena-wrap' }, ...body),
  );
}
