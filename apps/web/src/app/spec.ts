// The Editor's Spec: every field a unit, building, research or race accepts,
// generated from the checker's schema and the JSDoc of @slopwar/api (the same codex the Editor
// and the MCP describe_api tool read), so it always matches the game.

import { CODEX, fieldsOf, parseDocs, resolve, variantDoc, type FieldInfo } from '@slopwar/check/codex.ts';
import typesSource from '../../../../packages/api/src/types.ts?raw';
import type { App } from './app.ts';
import { h } from './ui.ts';
import { dropdown, pickFace } from '../components/dropdown.ts';

const DOCS = parseDocs(typesSource);

type Title = (typeof CODEX)[number]['title'];
const anchor = (t: string) => `spec-${t.toLowerCase()}`;

/** The Spec's cards, and its jump list for the modal head. */
export function renderSpec(app: App): { nav: HTMLElement; el: HTMLElement } {
  const titles = new Set<string>(CODEX.map((c) => c.title));
  const jump = (t: string) => document.getElementById(anchor(t))?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  /** `Weapon[] (max 3)` with `Weapon` as a link to its card. */
  const typeEl = (type: string): HTMLElement =>
    h('code', { class: 'codex-type' }, ...type.split(/\b/).map((p) => (titles.has(p) ? h('button', { type: 'button', class: 'codex-link', onclick: () => jump(p) }, p) : p)));

  const row = (f: FieldInfo) =>
    h(
      'div',
      { class: 'codex-row' },
      h('b', { class: 'codex-key' }, f.key, f.required ? h('i', { class: 'req-dot', 'data-tip': 'Required' }) : null),
      typeEl(f.type),
      f.doc ? h('span', { class: 'codex-doc' }, f.doc) : h('span'),
    );

  const card = (title: Title) => {
    const s = resolve(CODEX.find((c) => c.title === title)!.spec);
    const body: HTMLElement[] = [];
    if (s.t === 'tagged') {
      for (const [v, o] of Object.entries(s.variants)) {
        const doc = variantDoc(s, v, DOCS);
        body.push(
          h(
            'div',
            { class: 'codex-variant' },
            h('div', { class: 'codex-variant-head' }, h('code', {}, `${s.tag}: '${v}'`), doc ? h('span', { class: 'codex-doc' }, doc) : null),
            ...fieldsOf(o, DOCS).filter((f) => f.key !== s.tag).map(row),
          ),
        );
      }
    } else body.push(...fieldsOf(s, DOCS).map(row));
    return h('section', { class: 'codex-card rts-bezel', id: anchor(title) }, h('h2', {}, title), ...body);
  };

  let at: string = CODEX[0].title;
  const nav = h('div', { class: 'codex-nav' });
  const renderNav = (): void => {
    nav.replaceChildren(dropdown(app, CODEX.map((c) => ({ key: c.title as string, face: () => pickFace(null, c.title) })), at, (t) => { at = t; renderNav(); jump(t); }, { label: 'Section to jump to' }));
  };
  renderNav();
  return { nav, el: h('div', { class: 'man-content spec' }, ...CODEX.map((c) => card(c.title))) };
}
