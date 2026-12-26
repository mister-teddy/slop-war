// How a match reads everywhere: each side as emblem, bot name and author, and a meta line of map, length and date.

import { authorOf, isForElo, type LedgerSide, type MatchKind, type ReplayFile } from '@slopwar/engine/replay.ts';
import { TICK_RATE } from '@slopwar/engine/constants.ts';
import { MAPS } from '@slopwar/engine/map/maps.ts';
import type { MatchReport } from '@slopwar/mcp/protocol.ts';
import { h } from '../app/ui.ts';
import type { ArenaMatch } from '../net/arena-api.ts';
import { replayLink } from '../net/builds.ts';
import { downloadText } from '../net/replay.ts';
import type { Session } from '../net/session.ts';
import { emblemCanvas } from './emblem.ts';
import { icon } from './icon.ts';
import { loader } from './loader.ts';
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

/** A name with who it is by under it. */
export const nameTag = (name: string, by: string): HTMLElement => h('span', { class: 'match-side-name' }, h('b', { 'data-name': name, style: `--n: ${name.length}` }, name), h('small', {}, by));

/** One side of a match: race emblem, its name, and the person or the bot's author. `end` is how it ended for them. */
const matchSide = (s: LedgerSide, end: 'won' | 'lost' | ''): HTMLElement => h('span', { class: `match-side ${end}` }, emblemCanvas(s.race, 22), nameTag(s.name, authorOf(s)));

const KIND: Record<MatchKind | 'auto', string> = { ranked: 'Ranked', auto: 'Matchmaking', skirmish: 'Skirmish', timeline: 'Alternative timeline' };

const takeoverTip = (who: string, seat: string, sec: number, shared: boolean, live = false): string =>
  `${who} ${shared ? 'played variants of' : 'took over'} ${seat} ${shared ? 'from' : 'at'} ${fmtDur(sec)}${shared ? ' on' : ''}. ${live ? 'This creates a new match with its own result in the replay history. ' : ''}The original result and Elo stay as they were.`;

/** Marks a game the player took over, null for any other. */
export const timelineBadge = ({ timeline, game }: Session, cls: string): HTMLElement | null => {
  const last = timeline?.takeovers.at(-1);
  if (!last) return null;
  const seat = game.players[last.seat]!.name;
  return h('span', { class: cls, 'data-tip': takeoverTip('You', seat, last.tick / TICK_RATE, !!last.shared, true) }, icon('tree', 14), KIND.timeline);
};

const RESULT: Record<MatchReport['result'], [icon: IconId, label: string]> = { win: ['crown', 'Win'], loss: ['cancel', 'Loss'], draw: ['swap', 'Draw'] };

/** How a practice match ended for your bot. */
export const matchResult = (r: MatchReport['result']): HTMLElement => h('span', { class: `ed-result ${r}` }, icon(RESULT[r][0], 16), RESULT[r][1]);

/** When the daily job starts, in minutes of the UTC day (services/api/infra.yaml). */
const DAILY_RUNS = [7 * 60 + 23, 18 * 60 + 23];

/** How long until the first run after `date`, in words. */
function untilRun(date: string): string {
  const day = new Date(date).setUTCHours(0, 0, 0, 0);
  const run = [0, 1].flatMap((d) => DAILY_RUNS.map((m) => day + (d * 24 * 60 + m) * 60_000)).find((t) => t > Date.parse(date))!;
  const min = Math.ceil((run - Date.now()) / 60_000);
  if (min <= 0) return 'any minute now';
  const [n, unit] = min < 90 ? [min, 'minute'] : [Math.round(min / 60), 'hour'];
  return `in about ${n} ${unit}${n === 1 ? '' : 's'}`;
}

/** What a match was, blue until the daily job makes it official. */
const matchKind = (m: ArenaMatch): HTMLElement => {
  const waiting = m.winner === undefined;
  const person = m.players.find((p) => p.with || !p.bot);
  const tip = waiting
    ? `${isForElo(m.kind, m.players) ? 'Counts toward Elo' : 'Becomes official'} ${untilRun(m.date)}`
    : m.takeoverSec !== undefined && person
      ? takeoverTip(`@${person.with ?? person.handle}`, person.name, m.takeoverSec, !!person.with)
      : m.auto
        ? 'Paired by the server'
        : null;
  return h('span', { class: `vs match-kind${waiting ? ' waiting' : ''}`, ...(tip ? { 'data-tip': tip } : {}) }, KIND[m.auto ? 'auto' : m.kind]);
};

const matchMeta = (m: ArenaMatch): HTMLElement =>
  h(
    'span',
    { class: 'match-meta' },
    h('span', {}, icon('map', 11), MAPS.find((x) => x.id === m.map)?.name ?? m.map),
    m.durationSec === undefined ? null : h('span', {}, icon('clock', 11), fmtDur(m.durationSec)),
    h('span', {}, fmtDate(m.date)),
  );

/** Every side of a match around what, where and when it was. */
export function matchRow(m: ArenaMatch): Node[] {
  const { players, winner = -1 } = m;
  // the ledger knows one winner, who may have had allies in a bigger match
  const sides: Node[] = players.map((p, i) => matchSide(p, winner === i ? 'won' : winner >= 0 && players.length === 2 ? 'lost' : ''));
  return sides.toSpliced(Math.ceil(sides.length / 2), 0, h('span', { class: players.length === 2 ? 'match-mid duel' : 'match-mid' }, matchKind(m), matchMeta(m)));
}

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

/** Shares the link that plays a match, once `save` gives its id: in the share sheet on touch screens, else copied. */
export function shareButton(save: () => string | Promise<string>, compact = false): HTMLButtonElement {
  let url = '';
  const btn = h('button', { type: 'button', class: compact ? 'mbtn compact' : 'mbtn', onclick: () => void attempt(url ? share : load) }) as HTMLButtonElement;
  const show = (mark: HTMLElement, label: string, tip: string) => {
    btn.dataset.tip = tip;
    btn.replaceChildren(mark, label);
  };
  const ready = () => show(icon('link', 14), 'Share', 'Anyone with the link can watch');
  const load = async () => {
    show(loader(), 'Share', 'Saving');
    url = replayLink(await save());
    ready();
  };
  const share = async () => {
    if (matchMedia('(pointer: coarse)').matches && navigator.share) {
      await navigator.share({ url }).catch((e: Error) => {
        if (e.name !== 'AbortError') throw e;
      });
      return ready();
    }
    await navigator.clipboard.writeText(url);
    show(icon('check', 14), 'Copied', 'Copied');
    window.setTimeout(ready, 1200);
  };
  const attempt = async (step: () => Promise<void>) => {
    btn.disabled = true;
    try {
      await step();
    } catch (e) {
      show(icon('warn', 14), 'Retry', (e as Error).message);
    }
    btn.disabled = false;
  };
  void attempt(load);
  return btn;
}
