// The star map: a button over every place of the space behind it.

import type { App } from './app.ts';
import { GAME_TITLE, VERSION, toggleFullscreen } from './app.ts';
import { openAuthModal } from './auth.ts';
import { h } from './ui.ts';
import { icon } from '../components/icon.ts';
import { PLACES, type PlaceId } from '../components/places.ts';
import { PLACE_IDS, starMap } from '../components/space.ts';

export function createStartScreen(app: App, notice?: { text: string; kind: 'ok' | 'err' }): { el: HTMLElement; dispose: () => void } {
  const ways: Record<PlaceId, { label: string; tip: string; go: () => void }> = {
    skirmish: { label: 'Skirmish', tip: 'Offline battle against any bot', go: () => app.skirmishMenu() },
    arena: { label: 'Bot Arena', tip: "Challenge other players' bots, or take control and fight them yourself", go: () => app.multiplayerMenu() },
    editor: { label: 'Editor', tip: 'Create and edit units, races and bots, or connect Claude, Codex or Antigravity over MCP', go: () => app.editorScreen() },
    manual: { label: 'Wiki', tip: 'Learn how every race and unit works', go: () => app.manualScreen() },
    replays: { label: 'Replays', tip: 'Watch any battle, take control anytime', go: () => app.replayArchiveScreen() },
    settings: { label: 'Settings', tip: 'Sound, controls and graphics', go: () => app.settingsScreen() },
  };
  const click = (go: () => void) => () => {
    app.audio.ui('click');
    go();
  };
  const nodes = PLACE_IDS.map((id) => {
    const wake = () => {
      app.audio.ui('hover');
      app.space.wake(id);
    };
    const rest = () => app.space.wake(null);
    const { label, tip, go } = ways[id];
    return { id, el: h('button', { type: 'button', class: 'star-node', 'data-tip': tip, onclick: click(go), onmouseenter: wake, onmouseleave: rest, onfocus: wake, onblur: rest }, h('span', {}, label)) };
  });
  const lay = () => {
    const spots = starMap(innerWidth, innerHeight);
    for (const { id, el } of nodes) {
      const { x, y, r } = spots[id];
      const tall = r * PLACES[id].tall;
      Object.assign(el.style, { left: `${x - r * 1.1}px`, top: `${y - tall}px`, width: `${r * 2.2}px`, height: `${tall * 2}px`, fontSize: `${Math.max(13, Math.min(24, 10 + r * 0.09))}px` });
    }
  };
  lay();
  addEventListener('resize', lay);

  const session = app.arena.session;
  const muted = () => app.settings.master <= 0.01;
  const mute = h('button', { type: 'button', class: 'qbtn', 'aria-label': 'Sound', onclick: () => {
    app.settings.master = muted() ? 0.8 : 0;
    app.audio.applySettings();
    mute.replaceChildren(icon(muted() ? 'mute' : 'sound'));
  } }, icon(muted() ? 'mute' : 'sound'));
  const toast = notice && h('div', { class: `star-toast notice ${notice.kind}` }, notice.text, h('button', { type: 'button', class: 'qbtn', 'aria-label': 'Close', onclick: () => toast?.remove() }, icon('cancel', 14)));

  const el = h(
    'div',
    { class: 'screen star-screen' },
    ...nodes.map((n) => n.el),
    h(
      'header',
      { class: 'star-top' },
      h('h1', {}, GAME_TITLE),
      h('button', { type: 'button', class: 'mbtn compact' + (session ? ' online' : ''), onclick: click(() => (app.arena.session ? app.multiplayerMenu('account') : openAuthModal(app, { onSuccess: () => app.mainMenu() }))) }, icon('user', 14), session ? `@${session.handle}` : 'Sign In'),
      mute,
      document.fullscreenEnabled ? h('button', { type: 'button', class: 'qbtn', 'aria-label': 'Fullscreen', onclick: () => toggleFullscreen() }, icon('fullscreen')) : null,
    ),
    h('footer', { class: 'star-bottom' }, h('button', { type: 'button', class: 'star-link', onclick: click(() => app.aboutScreen()) }, 'Credits'), h('span', {}, `v${VERSION}`)),
    toast ?? null,
  );
  return { el, dispose: () => removeEventListener('resize', lay) };
}
