// The frame every Bot Arena view shares (Ladder, History, Account, Live Room): one header,
// one set of tabs and one content column, so switching tabs never moves anything.

import type { App } from './app.ts';
import { h } from './ui.ts';
import { screenShell } from '../components/shell.ts';
import { openAuthModal } from './auth.ts';

export type MpTab = 'bots' | 'history' | 'account' | 'live';
/** Where a Multiplayer view is asked to go: another tab, or back to the star map. */
export type MpNav = MpTab | 'home';

export function mpScreen(app: App, active: MpTab, go: (to: MpNav) => void, ...body: (Node | null)[]): HTMLElement {
  const s = app.arena.session;
  const tab = (key: MpTab, label: string) =>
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
    () => go('home'),
    [h('div', { class: 'seg-tabs' }, tab('bots', 'Ladder'), tab('history', 'History'), tab('account', s ? `@${s.handle}` : 'Account'), tab('live', 'Live Room'))],
    h('div', { class: 'arena-wrap' }, ...body),
  );
}
