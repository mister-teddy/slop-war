import { agentStack } from '../components/agent-logos.ts';
import { externalLink } from '../components/external-link.ts';
import { icon } from '../components/icon.ts';
import { card, cardScreen } from '../components/shell.ts';
import { GAME_TITLE, type App } from './app.ts';
import { openAuthModal } from './auth.ts';
import { REPO, contributors } from './source-link.ts';
import { h } from './ui.ts';

export function createCreditsScreen(app: App): HTMLElement {
  const step = (mark: string, text: string) => h('div', { class: 'ed-step' }, h('span', { class: 'ed-step-n' }, mark), h('p', {}, text));
  const edit = () => {
    app.audio.ui('click');
    if (app.arena.session) app.editorScreen();
    else openAuthModal(app, { onSuccess: () => app.editorScreen() });
  };

  const links = h(
    'div',
    { class: 'row' },
    externalLink('https://ko-fi.com/misterteddy', { class: 'mbtn primary' }, icon('coffee'), 'Buy me a coffee'),
    externalLink(REPO, { class: 'mbtn' }, icon('star'), 'Star us on GitHub'),
  );
  void contributors().then(
    (all) =>
      links.before(
        h('h3', {}, 'Contributors'),
        h('div', { class: 'man-chips' }, ...all.map((c) => externalLink(c.html_url, { class: 'contributor', 'data-tip': c.login }, h('img', { src: `${c.avatar_url}&s=88`, alt: c.login })))),
      ),
    () => {},
  );

  return cardScreen(
    app,
    'Credits',
    () => app.leave(),
    card(
      'Game',
      h('p', {}, h('b', {}, GAME_TITLE), " is an async multiplayer strategy game where players vibe-code bots, units and races and challenge each other's bots."),
      h('p', {}, 'Free and open source under the GNU GPL v3. Not affiliated with any commercial game publisher.'),
      links,
    ),
    card(
      'DIY',
      step('1', 'Open the Editor'),
      step('2', 'Connect your coding agent'),
      step('3', 'Ask for a bot, unit or race'),
      step('4', 'Publish and challenge'),
      step('5', 'Take over any replay'),
      h('button', { type: 'button', class: 'mbtn primary', onclick: edit }, agentStack(18), app.arena.session ? 'Open Editor' : 'Sign in'),
    ),
  );
}
