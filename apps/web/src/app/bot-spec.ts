// The bot Spec: every interface, method and event a bot programs against, with its JSDoc,
// read from @slopwar/api's bot.ts source so it always matches the API.

import { parseApi, type ApiDecl, type ApiMember } from '@slopwar/check/api-docs.ts';
import brainSource from '../../../../packages/ai/src/v1.ts?raw';
import botSource from '../../../../packages/api/src/bot.ts?raw';
import type { App } from './app.ts';
import { h } from './ui.ts';
import { dropdown, pickFace } from '../components/dropdown.ts';

const DECLS = new Map([...parseApi(brainSource), ...parseApi(botSource)]);

const GROUPS = [
  { title: 'Bot', cards: ['defineBot', 'BotDef', 'BotContext', 'PlayerInfo'] },
  { title: 'Brain', cards: ['Brain', 'Controlled'] },
  { title: 'Events', cards: ['BotEvent', 'BotCommandError', 'BotFault'] },
  { title: 'Units', cards: ['OwnedUnit', 'UnitSnapshotBase', 'UnitCommonActions', 'UnitOrderView', 'OrderKind', 'EggView'] },
  { title: 'Buildings', cards: ['OwnedBuilding', 'BuildingSnapshotBase', 'BuildingCommonActions'] },
  { title: 'Commands', cards: ['BatchActions'] },
  { title: 'World', cards: ['EnemyView', 'ResourceView', 'EffectView', 'MapView', 'BaseLocation', 'RampView', 'EntityRef', 'Vec2'] },
  { title: 'Data', cards: ['DataCatalog', 'RaceDataView', 'UnitDataView', 'ModeDataView', 'WeaponDataView', 'BuildingDataView', 'AbilityDataView', 'EffectKind', 'ResearchDataView'] },
  { title: 'Helpers', cards: ['BotRng', 'BotMath'] },
] as const;

type Group = (typeof GROUPS)[number]['title'];
const anchor = (t: string) => `bot-spec-${t.toLowerCase()}`;
const groupAnchor = (g: Group) => `bot-spec-group-${g.toLowerCase()}`;

/** The bot Spec's cards, and its jump list for the modal head. */
export function renderBotSpec(app: App): { nav: HTMLElement; el: HTMLElement } {
  const titles = new Set<string>(GROUPS.flatMap((g) => g.cards));
  const jump = (t: string) => document.getElementById(anchor(t))?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const typeEl = (type: string): HTMLElement => {
    const local = DECLS.get(type);
    const shown = !titles.has(type) && local?.alias ? local.alias : type;
    return h('code', { class: 'codex-type' }, ...shown.split(/\b/).map((p) => (titles.has(p) ? h('button', { type: 'button', class: 'codex-link', onclick: () => jump(p) }, p) : p)));
  };

  const row = (m: ApiMember) => h('div', { class: 'codex-row' }, h('b', { class: 'codex-key' }, m.optional ? `${m.key}?` : m.key), typeEl(m.type), m.doc ? h('span', { class: 'codex-doc' }, m.doc) : h('span'));

  /** Its own members plus those of unlisted helper types it is built from (BotDef = BotRace & BotBody). */
  const flatten = (d: ApiDecl): { links: string[]; members: ApiMember[] } => {
    const links: string[] = [];
    const members: ApiMember[] = [];
    for (const b of d.bases) {
      const base = DECLS.get(b);
      if (titles.has(b) || !base) links.push(b);
      else {
        const inner = flatten(base);
        links.push(...inner.links);
        members.push(...inner.members);
      }
    }
    return { links, members: [...members, ...d.members] };
  };

  const card = (name: string) => {
    const d = DECLS.get(name);
    if (!d) return null;
    const { links, members } = flatten(d);
    return h(
      'section',
      { class: 'codex-card panel', id: anchor(name) },
      h('h2', {}, name, links.length ? typeEl(`extends ${links.join(', ')}`) : null),
      d.doc ? h('span', { class: 'codex-doc' }, d.doc) : null,
      d.alias ? typeEl(d.alias) : null,
      ...members.map(row),
      ...d.variants.map((v) => {
        const [tag, ...rest] = v.members;
        return h(
          'div',
          { class: 'codex-variant' },
          h('div', { class: 'codex-variant-head' }, h('code', {}, tag ? `${tag.key}: ${tag.type}` : ''), v.doc ? h('span', { class: 'codex-doc' }, v.doc) : null),
          ...rest.map(row),
        );
      }),
    );
  };

  let at: Group = GROUPS[0].title;
  const nav = h('div', { class: 'codex-nav' });
  const renderNav = (): void => {
    nav.replaceChildren(dropdown(app, GROUPS.map((g) => ({ key: g.title as Group, face: () => pickFace(null, g.title) })), at, (t) => { at = t; renderNav(); document.getElementById(groupAnchor(t))?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, { label: 'Section to jump to' }));
  };
  renderNav();
  return {
    nav,
    el: h('div', { class: 'man-content spec' }, ...GROUPS.map((g) => h('div', { class: 'codex-group', id: groupAnchor(g.title) }, h('h3', {}, g.title), ...g.cards.map(card)))),
  };
}
