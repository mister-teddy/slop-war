// Sign-in / Register modal for Slop War Arena & Take Control mid-replay.
// Talks to services/api (email + password or GitHub OAuth).

import type { App } from './app.ts';
import { saveSettings } from './settings.ts';
import { h } from './ui.ts';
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
  let busy = false;

  const overlay = h('div', { class: 'screen overlay modal-backdrop' });
  const close = (cancelled = true) => {
    overlay.remove();
    if (cancelled) opts.onCancel?.();
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay && !busy) close(true);
  });

  const render = () => {
    overlay.innerHTML = '';
    const configured = app.arena.configured;

    const apiIn = h('input', {
      type: 'url',
      placeholder: 'https://<id>.lambda-url.<region>.on.aws',
      value: app.settings.apiUrl,
      spellcheck: false,
    }) as HTMLInputElement;

    const handleIn = h('input', {
      type: 'text',
      placeholder: 'e.g. star-commander',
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

    const passIn = h('input', {
      type: 'password',
      placeholder: tab === 'register' ? '8+ characters' : 'Password',
      autocomplete: tab === 'register' ? 'new-password' : 'current-password',
    }) as HTMLInputElement;

    const saveApiUrl = () => {
      app.settings.apiUrl = apiIn.value.trim().replace(/\/+$/, '');
      saveSettings(app.settings);
      error = '';
      render();
    };

    const submit = async (ev?: Event) => {
      ev?.preventDefault();
      if (busy) return;
      if (!app.arena.configured && apiIn.value.trim()) {
        app.settings.apiUrl = apiIn.value.trim().replace(/\/+$/, '');
        saveSettings(app.settings);
      }
      if (!app.arena.configured) {
        error = 'Enter your Arena API URL first to connect.';
        render();
        return;
      }
      busy = true;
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
        close(false);
        opts.onSuccess?.();
      } catch (e) {
        busy = false;
        error = (e as Error).message;
        app.audio.ui('error');
        render();
      }
    };

    const startGithub = () => {
      if (!app.arena.configured && apiIn.value.trim()) {
        app.settings.apiUrl = apiIn.value.trim().replace(/\/+$/, '');
        saveSettings(app.settings);
      }
      const url = app.arena.githubAuthUrl();
      if (!url) {
        error = 'Enter your Arena API URL first to use GitHub sign-in.';
        render();
        return;
      }
      if (opts.pendingTakeover) savePendingTakeover(opts.pendingTakeover);
      location.href = url;
    };

    const form = h(
      'form',
      { class: 'auth-form', onsubmit: submit },
      tab === 'register'
        ? h('label', { class: 'field' }, 'Commander Handle', handleIn)
        : h('label', { class: 'field' }, 'Handle or Email', loginIn),
      tab === 'register' ? h('label', { class: 'field' }, 'Email (for daily battle digests)', emailIn) : null,
      h('label', { class: 'field' }, 'Password', passIn),
      h(
        'button',
        { class: 'mbtn primary', type: 'submit', disabled: busy },
        busy ? 'Connecting…' : tab === 'login' ? 'Sign In' : 'Create Account',
      ),
    );

    const dialog = h(
      'div',
      { class: 'modal-box rts-bezel' },
      h(
        'div',
        { class: 'modal-head' },
        h('div', {}, h('div', { class: 'kicker' }, 'COMMAND ACCESS'), h('h2', {}, tab === 'login' ? 'Sign In' : 'Register Commander')),
        h('button', { class: 'qbtn', type: 'button', title: 'Close', onclick: () => close(true) }, '✕'),
      ),
      opts.reason ? h('div', { class: 'notice info' }, opts.reason) : null,
      !configured
        ? h(
            'div',
            { class: 'notice warn' },
            h('div', {}, 'Arena API endpoint is not set in this build yet. Paste your Lambda Function URL:'),
            h('div', { class: 'row', style: { marginTop: '8px' } }, apiIn, h('button', { class: 'mbtn compact', type: 'button', onclick: saveApiUrl }, 'Save URL')),
          )
        : null,
      h(
        'div',
        { class: 'seg-tabs' },
        h('button', { type: 'button', class: tab === 'login' ? 'active' : '', onclick: () => { tab = 'login'; error = ''; render(); } }, 'Sign In'),
        h('button', { type: 'button', class: tab === 'register' ? 'active' : '', onclick: () => { tab = 'register'; error = ''; render(); } }, 'Register'),
      ),
      h(
        'button',
        { class: 'mbtn gh-btn', type: 'button', disabled: busy, onclick: startGithub },
        'Continue with GitHub',
      ),
      h('div', { class: 'divider-or' }, h('span', {}, 'or with password')),
      error ? h('div', { class: 'notice err' }, error) : null,
      form,
      tab === 'register'
        ? h('p', { class: 'muted small', style: { margin: '8px 0 0' } }, 'Challenged bots trigger one end-of-day digest email with battle transcripts & replay links. Opt out anytime.')
        : null,
    );

    overlay.appendChild(dialog);
  };

  render();
  app.root.appendChild(overlay);
}
