// The Spec tab of the Field Manual: every field a unit, building, research or race accepts,
// generated from the checker's schema and the JSDoc of @slopwar/api (the same codex the Editor
// and the MCP describe_api tool read), so it always matches the game.

import { CODEX, fieldsOf, parseDocs, resolve, variantDoc, type FieldInfo } from '@slopwar/check/codex.ts';
import typesSource from '../../../../packages/api/src/types.ts?raw';
import { h } from './ui.ts';

const DOCS = parseDocs(typesSource);

type Title = (typeof CODEX)[number]['title'];
const ICON: Record<string, string> = {
  Unit: '🐾',
  Weapon: '⚔',
  Ability: '✨',
  Effect: '💥',
  Status: '🌀',
  Aura: '◎',
  Mode: '🔁',
  Sprite: '🎨',
  Sounds: '🔊',
  Building: '🏛',
  Research: '📜',
  Race: '🧬',
};
const anchor = (t: Title) => `spec-${t.toLowerCase()}`;

export function renderSpecTab(): HTMLElement {
  const titles = new Set<string>(CODEX.map((c) => c.title));
  const jump = (t: string) => document.getElementById(anchor(t))?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  /** `Weapon[] (max 3)` with `Weapon` as a link to its card. */
  const typeEl = (type: string): HTMLElement => {
    const parts = type.split(/\b/);
    return h(
      'code',
      { class: 'codex-type' },
      ...parts.map((p) => (titles.has(p) ? h('button', { type: 'button', class: 'codex-link', onclick: () => jump(p) }, `${ICON[p] ?? ''} ${p}`) : p)),
    );
  };

  const row = (f: FieldInfo) =>
    h(
      'div',
      { class: 'codex-row' + (f.required ? ' req' : '') },
      h('b', { class: 'codex-key', 'data-tip': f.required ? 'Required' : 'Optional' }, f.key),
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
    return h('section', { class: 'codex-card rts-bezel', id: anchor(title) }, h('h2', {}, h('span', { class: 'codex-ico' }, ICON[title] ?? '•'), title), ...body);
  };

  const nav = h('nav', { class: 'codex-nav' }, ...CODEX.map((c) => h('button', { type: 'button', class: 'chip-btn', onclick: () => jump(c.title) }, ICON[c.title] ?? '•', ' ', c.title)));
  // the page header is sticky too: pin the jump bar right under it
  requestAnimationFrame(() => {
    const head = nav.closest('.screen')?.querySelector('header');
    if (head) nav.style.top = `${head.getBoundingClientRect().height}px`;
  });
  return h(
    'div',
    { class: 'man-content spec' },
    nav,
    h('div', { class: 'codex-legend muted' }, h('b', { class: 'codex-key req-dot' }, 'key'), ' required · tiles, tiles/s, seconds, 0..1 · costs are computed'),
    ...CODEX.map((c) => card(c.title)),
  );
}
