// Sign-in / Register modal for Slop War Arena & Take Control mid-replay.
// Talks to services/api (email + password or GitHub OAuth).

import type { App } from './app.ts';
import { saveSettings } from './settings.ts';
import { h } from './ui.ts';
import { tabs } from '../components/tabs.ts';
import { icon } from '../components/icon.ts';
import { loader } from '../components/loader.ts';
import { openModal } from '../components/modal.ts';
import { savePendingTakeover, type PendingTakeover } from '../net/arena-api.ts';

export interface AuthModalOptions {
  reason?: string;
  initialTab?: 'login' | 'register';
  pendingTakeover?: PendingTakeover;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function openAuthModal(app: App, opts: AuthModalOptions = {}): void {
  let tab: 'login' | 'register' = opts.initialTab ?? 'login';
  let error = '';
  let busy: 'form' | 'github' | null = null;

  const body = h('div', { class: 'modal-body' });
  const close = openModal(app, '', [icon('user'), ' Sign In'], [body], { canClose: () => !busy, onClose: () => opts.onCancel?.() });

  // Made once, so what is typed outlives every render.
  const handleIn = h('input', {
    type: 'text',
    placeholder: 'star-commander',
    autocomplete: 'username',
    maxLength: 32,
  }) as HTMLInputElement;

  const loginIn = h('input', {
    type: 'text',
    placeholder: 'handle or email',
    autocomplete: 'username',
  }) as HTMLInputElement;

  const emailIn = h('input', {
    type: 'email',
    placeholder: 'you@example.com',
    autocomplete: 'email',
  }) as HTMLInputElement;

  const passIn = h('input', { type: 'password' }) as HTMLInputElement;

  const render = () => {
    passIn.placeholder = tab === 'register' ? '8+ characters' : 'Password';
    passIn.autocomplete = tab === 'register' ? 'new-password' : 'current-password';

    const submit = async (ev?: Event) => {
      ev?.preventDefault();
      if (busy) return;
      if (!app.arena.configured) {
        error = 'No Arena server in this build.';
        render();
        return;
      }
      busy = 'form';
      error = '';
      render();
      try {
        if (tab === 'login') {
          await app.arena.login(loginIn.value.trim(), passIn.value);
        } else {
          await app.arena.register(handleIn.value.trim().toLowerCase(), emailIn.value.trim(), passIn.value);
        }
        if (app.arena.session) {
          app.settings.name = app.arena.session.handle;
          saveSettings(app.settings);
        }
        app.audio.ui('complete');
        close(true);
        opts.onSuccess?.();
      } catch (e) {
        busy = null;
        error = (e as Error).message;
        app.audio.ui('error');
        render();
      }
    };

    const startGithub = () => {
      const url = app.arena.githubAuthUrl();
      if (!url) {
        error = 'No Arena server in this build.';
        render();
        return;
      }
      if (opts.pendingTakeover) savePendingTakeover(opts.pendingTakeover);
      busy = 'github';
      render();
      // Back from GitHub, the browser may restore this page as it was left: still busy.
      addEventListener('pageshow', () => { busy = null; render(); }, { once: true });
      location.href = url;
    };

    const form = h(
      'form',
      { class: 'auth-form', onsubmit: submit },
      tab === 'register'
        ? h('label', { class: 'field' }, 'Handle', handleIn)
        : h('label', { class: 'field' }, 'Handle or Email', loginIn),
      tab === 'register' ? h('label', { class: 'field' }, 'Email', emailIn) : null,
      h('label', { class: 'field' }, 'Password', passIn),
      h(
        'button',
        { class: 'mbtn primary', type: 'submit', disabled: !!busy },
        busy === 'form' ? loader() : tab === 'login' ? 'Sign In' : 'Create Account',
      ),
    );

    body.replaceChildren(
      ...(opts.reason ? [h('div', { class: 'notice info' }, opts.reason)] : []),
      tabs(app, [['login', 'Sign In'], ['register', 'Create Account']], tab, (t) => { tab = t; error = ''; passIn.value = ''; render(); }),
      h(
        'button',
        { class: 'mbtn', type: 'button', disabled: !!busy, onclick: startGithub },
        busy === 'github' ? loader() : 'Continue with GitHub',
      ),
      h('div', { class: 'divider-or' }, h('span', {}, 'or')),
      ...(error ? [h('div', { class: 'notice err' }, error)] : []),
      form,
    );
  };

  render();
}
