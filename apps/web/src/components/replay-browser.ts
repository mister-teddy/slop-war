// Matches on the left; the picked one plays itself on the right. Replays and the Bot Arena history.

import type { ReplayFile } from '@slopwar/engine/replay.ts';
import type { App } from '../app/app.ts';
import { h } from '../app/ui.ts';
import type { ArenaMatch } from '../net/arena-api.ts';
import { emptyField, matchField } from './battlefield.ts';
import { filterBar, newFilter, passes, type Filter } from './filter-bar.ts';
import { icon } from './icon.ts';
import { detailPanel, listDetail, pickRows } from './list-detail.ts';
import { loader } from './loader.ts';
import { matchKind, matchMeta, matchSide, replayButton } from './match.ts';
import { replayPreview } from './replay-preview.ts';
import { versus } from './versus.ts';

const replays = new Map<string, Promise<ReplayFile>>();

export function matchReplay(app: App, m: ArenaMatch): Promise<ReplayFile> {
  let p = replays.get(m.id);
  if (!p) replays.set(m.id, (p = app.arena.fetchReplay(m.replayUrl)));
  return p;
}

/** Every side of a match, `vs` between them, the winner crowned. */
const sides = (m: ArenaMatch, px?: number): Node[] => m.players.flatMap((p, i) => [...(i ? [versus()] : []), matchSide(p, m.winner === i, px)]);

export interface ReplayBrowser {
  el: HTMLElement;
  set: (matches: ArenaMatch[]) => void;
  fail: (msg: string) => void;
  dispose: () => void;
}

/** `group` labels a leading column, shown once where the label changes (a bot's version). */
export function replayBrowser(app: App, opts: { top?: (Node | null)[]; empty?: () => Node; filter?: Filter | false; group?: (m: ArenaMatch) => string } = {}): ReplayBrowser {
  const filter = opts.filter || newFilter();
  let matches: ArenaMatch[] = [];
  let current: ArenaMatch | null = null;
  let preview: { el: HTMLElement; dispose: () => void } | null = null;
  const notice = h('div', {});
  const list = h('div', { class: 'split-list' }, loader());
  const detail = detailPanel();

  const fail = (msg: string) => notice.replaceChildren(h('div', { class: 'notice err' }, msg));
  const watch = async (m: ArenaMatch) => {
    app.audio.ui('click');
    try {
      await app.launchReplay(matchReplay(app, m), m.id);
    } catch (e) {
      fail((e as Error).message);
    }
  };
  const share = (m: ArenaMatch) => {
    const btn = h(
      'button',
      {
        type: 'button',
        class: 'mbtn compact',
        onclick: () => {
          void navigator.clipboard?.writeText(`${location.origin}${location.pathname}?replay=${encodeURIComponent(m.id)}`);
          btn.replaceChildren(icon('check', 14), 'Copied');
        },
      },
      icon('link', 14),
      'Link',
    );
    return btn;
  };

  const show = (m: ArenaMatch) => {
    if (current === m) return;
    current = m;
    preview?.dispose();
    // A replay that will not load (its bot or race is gone) leaves the list.
    preview = replayPreview(matchField(m), () => matchReplay(app, m), () => {
      matches = matches.filter((x) => x !== m);
      current = null;
      render();
    });
    detail.replaceChildren(
      preview.el,
      h('div', { class: 'match-pair' }, ...sides(m, 30)),
      h('div', { class: 'muted small' }, matchMeta(m)),
      h(
        'div',
        { class: 'split-actions' },
        replayButton(`slop-war-${m.id}.json`, () => matchReplay(app, m), true),
        share(m),
        h('button', { type: 'button', class: 'mbtn primary', onclick: () => void watch(m) }, icon('play', 14), 'Watch'),
      ),
    );
  };

  const render = () => {
    const shown = matches.filter((m) => passes(filter, m.players.map((p) => p.race), m.players.map((p) => `${p.name} @${p.handle}`).join(' ')));
    const group = opts.group;
    const lead = (m: ArenaMatch): Node[] => {
      if (!group) return [];
      const g = group(m);
      const prev = shown[shown.indexOf(m) - 1];
      return [h('span', { class: 'split-group' }, prev && group(prev) === g ? '' : g)];
    };
    const rows = pickRows(shown, (m) => [...lead(m), matchKind(m.kind), ...sides(m)], show, (m) => void watch(m));
    list.replaceChildren(...rows);
    if (!shown.length) {
      preview?.dispose();
      preview = null;
      current = null;
      list.replaceChildren(emptyField(matches.length ? icon('search', 28) : (opts.empty?.() ?? icon('play', 28))));
      detail.replaceChildren();
      return;
    }
    const i = current ? shown.indexOf(current) : -1;
    rows[Math.max(0, i)]!.click();
  };

  return {
    el: listDetail([...(opts.top ?? []), opts.filter === false ? null : filterBar(app, filter, render), notice, list], detail),
    set: (next) => {
      matches = next;
      render();
    },
    fail,
    dispose: () => preview?.dispose(),
  };
}
