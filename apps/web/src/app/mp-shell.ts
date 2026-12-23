// The frame every Bot Arena view shares (Ladder, History, Account): one header,
// one set of tabs and one content column, so switching tabs never moves anything.

import type { App } from './app.ts';
import type { ArenaTab } from './arena.ts';
import { screenShell } from '../components/shell.ts';
import { tabs } from '../components/tabs.ts';
import { openAuthModal } from './auth.ts';

export function mpScreen(app: App, active: ArenaTab | 'live', go: (to: ArenaTab) => void, ...body: (Node | null)[]): HTMLElement {
  const s = app.arena.session;
  return screenShell(
    app,
    'Bot Arena',
    [
      tabs<ArenaTab | 'live'>(app, [['bots', 'Ladder'], ['history', 'History'], ['account', s ? `@${s.handle}` : 'Account']], active, (key) => {
        if (key === 'account' && !s) {
          openAuthModal(app, { onSuccess: () => go('account') });
          return false;
        }
        return go(key as ArenaTab);
      }),
    ],
    ...body,
  );
}
