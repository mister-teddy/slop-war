// Publish for every Editor file: asks to log in first, then shows the new version or why it failed.

import type { App } from '../app/app.ts';
import { openAuthModal } from '../app/auth.ts';
import { h } from '../app/ui.ts';
import { icon } from './icon.ts';
import { loader } from './loader.ts';

/** `why` blocks publishing (signed in); `run` publishes and returns the new version. */
export function publishButton(app: App, why: string | null, run: () => Promise<number>, signedIn: () => void): HTMLButtonElement {
  const signed = !!app.arena.session;
  const btn = h(
    'button',
    {
      type: 'button',
      class: 'mbtn primary compact',
      disabled: signed && !!why,
      ...(why ? { 'data-tip': why } : {}),
      onclick: async () => {
        app.audio.ui('click');
        if (!app.arena.session) return openAuthModal(app, { onSuccess: signedIn });
        btn.disabled = true;
        btn.replaceChildren(loader());
        try {
          btn.replaceChildren(icon('check', 14), `v${await run()}`);
        } catch (e) {
          btn.replaceChildren(icon('warn', 14), 'Retry');
          btn.dataset.tip = (e as Error).message;
          btn.disabled = false;
        }
      },
    },
    ...(signed ? [icon('upload', 14), 'Publish'] : ['Login to publish']),
  );
  return btn;
}
