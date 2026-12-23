// How a match reads everywhere: each side as emblem, bot name and author, and a meta line of map, length and date.

import { HOUSE_OWNER } from '@slopwar/api';
import type { MatchKind, ReplayFile } from '@slopwar/engine/replay.ts';
import type { RaceId } from '@slopwar/engine/data/types.ts';
import { MAPS } from '@slopwar/engine/map/maps.ts';
import { h } from '../app/ui.ts';
import { downloadText } from '../net/replay.ts';
import { emblemCanvas } from './emblem.ts';
import { icon } from './icon.ts';
import type { IconId } from '../ui/icons.ts';

export function fmtDur(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = String(Math.floor(sec % 60)).padStart(2, '0');
  return `${m}:${s}`;
}

export function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso.slice(0, 10);
  }
}

/** One side of a match: race emblem, bot name, and the author unless it is a house bot. */
export const matchSide = (s: { handle: string; name: string; race: RaceId }, won = false, px = 22): HTMLElement =>
  h(
    'span',
    { class: 'match-side' + (won ? ' won' : '') },
    emblemCanvas(s.race, px),
    h('span', { class: 'match-side-name' }, h('b', {}, s.name), s.handle !== HOUSE_OWNER ? h('small', {}, `@${s.handle}`) : null),
    won ? icon('crown', 14) : null,
  );

const KIND: Record<MatchKind, [icon: IconId, tip: string]> = { ranked: ['star', 'Ranked'], skirmish: ['user', 'Skirmish'] };

/** What a match was: a ranked bot fight or a player's Skirmish. */
export const matchKind = (kind: MatchKind): HTMLElement => h('span', { class: 'match-kind', 'data-tip': KIND[kind][1] }, icon(KIND[kind][0], 14));

export const matchMeta = (m: { map: string; durationSec: number; date: string }): HTMLElement =>
  h(
    'span',
    { class: 'match-meta' },
    h('span', {}, icon('map', 13), MAPS.find((x) => x.id === m.map)?.name ?? m.map),
    h('span', {}, icon('clock', 13), fmtDur(m.durationSec)),
    h('span', {}, fmtDate(m.date)),
  );

/** Downloads a replay file. */
export function replayButton(name: string, load: () => ReplayFile | Promise<ReplayFile>, compact = false): HTMLButtonElement {
  const btn = h(
    'button',
    {
      type: 'button',
      class: compact ? 'mbtn compact' : 'mbtn',
      'data-tip': 'Download the replay file',
      onclick: async () => {
        try {
          downloadText(name, JSON.stringify(await load()));
        } catch (e) {
          btn.dataset.tip = (e as Error).message;
          btn.replaceChildren(icon('warn', 14), 'Retry');
        }
      },
    },
    icon('download', 14),
    'Download',
  ) as HTMLButtonElement;
  return btn;
}
