// The daily job (GitHub Actions): play every queued match into the ledger branch checkout, let the published
// bots fight on their own, then email each verified player a digest of their ranked matches.

import { randomInt, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { HOUSE_OWNER, START_ELO, byline, catalogRef, contentKey, formatRef, parseRef, type BotCatalogEntry, type Catalog, type Rating } from '@slopwar/api';
import { MAPS, TICK_RATE, authorOf, castsOf, disposeDrivers, isForElo, matchSeed, matchWinner, playMatch, sidesOf, type BotSeats, type LedgerMatch, type LedgerSide, type QueuedMatch, type ReplayMilestone, type SeatDrivers } from '@slopwar/engine';
import { isRated, nextPair, type RatedMatch } from './matchmaker.ts';

/** What the digests tell: the rated matches since the last ones, and the ladder after them. */
export interface News {
  matches: RatedMatch[];
  ladder: Rating[];
}

const K = 32;
const MAX_INDEX = 500;
/** Matches a run may add on its own; what is left waits for the next run. */
const MAX_AUTO = 60;
/** The job runs twice a day, a digest goes out once. */
const DIGEST_MS = 20 * 60 * 60 * 1000;

const readJson = <T>(file: string, fallback: T): T => (existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : fallback);
const writeJson = (file: string, v: unknown) => {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, `${JSON.stringify(v, null, 2)}\n`);
};

/**
 * Plays and removes every queued match (one that can't be played is dropped with its reason), then the ones the
 * bots in `catalogs`, by owner, need for their rating. Returns what is to be mailed.
 */
export async function playMatches(ledger: string, rawBase: string, catalogs: ReadonlyMap<string, Catalog>, prepare: (seats: BotSeats) => Promise<SeatDrivers>): Promise<News> {
  const queue = join(ledger, 'queue/matches');
  const indexFile = join(ledger, 'matches/index.json');
  const ratingsFile = join(ledger, 'registry.json');
  const start = new Date().toISOString();
  const index = readJson<{ mailed?: string; matches: LedgerMatch[] }>(indexFile, { matches: [] });
  const ladder = new Map(readJson<{ bots: Rating[] }>(ratingsFile, { bots: [] }).bots.map((b) => [contentKey(b), b]));
  const enter = (owner: string, b: BotCatalogEntry): Rating => {
    const key = contentKey({ owner, id: b.id });
    const { elo, wins, losses } = ladder.get(key) ?? { elo: START_ELO, wins: 0, losses: 0 };
    const r = { ...b, owner, elo, wins, losses };
    ladder.set(key, r);
    return r;
  };
  const published = [...catalogs].flatMap(([owner, c]) => c.bots.map((b) => enter(owner, b)));

  const rating = (s: LedgerSide): Rating => {
    const ref = parseRef(s.bot!)!;
    return ladder.get(contentKey(ref)) ?? enter(ref.owner, { id: ref.id, version: ref.version, name: s.name, desc: '' });
  };

  /** The Elo players[0] gains and players[1] loses. */
  const rate = (players: LedgerSide[], winner: number): number => {
    const rated = players.map(rating) as [Rating, Rating];
    const expected = 1 / (1 + 10 ** ((rated[1].elo - rated[0].elo) / 400));
    const delta = Math.round(K * ((winner === 0 ? 1 : winner === 1 ? 0 : 0.5) - expected));
    rated[0].elo += delta;
    rated[1].elo -= delta;
    if (winner >= 0) {
      rated[winner]!.wins++;
      rated[1 - winner]!.losses++;
    }
    return delta;
  };

  const play = async (id: string, q: QueuedMatch, auto = false): Promise<void> => {
    const r = playMatch({
      map: q.map,
      seed: q.kind === 'ranked' ? matchSeed(id) : q.seed,
      players: q.players,
      drivers: await Promise.all(castsOf(q).map(prepare)),
      matchId: id,
      ...(q.kind === 'ranked' ? {} : { log: q.log, maxTicks: q.ticks }),
      ...(q.kind === 'timeline' ? { takeovers: q.takeovers } : {}),
    });
    const winner = matchWinner(r.game);
    const players = sidesOf(q);
    writeJson(join(ledger, `replays/${id}.replay.json`), r.replay);
    index.matches.unshift({
      id,
      kind: q.kind,
      ...(auto ? { auto } : {}),
      date: new Date().toISOString(),
      map: q.map,
      durationSec: Math.floor(r.ticks / TICK_RATE),
      players,
      winner,
      ...(isForElo(q.kind, players) ? { eloDelta: rate(players, winner) } : {}),
      ...(q.kind === 'timeline' ? { takeoverSec: Math.floor(q.takeovers.at(-1)!.tick / TICK_RATE) } : {}),
      summary: r.replay.meta?.summary ?? '',
      milestones: r.replay.milestones ?? [],
      turningPointTick: r.replay.meta?.turningPointTick ?? 0,
      replayUrl: `${rawBase}/replays/${id}.replay.json`,
    });
    console.log(`played ${auto ? 'auto' : q.kind} ${id}: ${players.map((p) => p.bot ?? `@${p.handle}`).join(' vs ')} -> ${winner}`);
  };

  for (const f of existsSync(queue) ? readdirSync(queue).sort() : []) {
    const id = f.replace(/\.json$/, '');
    try {
      await play(id, readJson<QueuedMatch>(join(queue, f), null!));
    } catch (e) {
      console.error(`dropped ${id}: ${(e as Error).message}`);
    }
    rmSync(join(queue, f));
  }

  const pick = <T>(list: readonly T[]): T => list[randomInt(list.length)]!;
  /** The race it is made for, its owner's or the house's, else any. */
  const raceOf = (b: Rating): { race: string; raceRef: string } => {
    const races = [b.owner, HOUSE_OWNER].flatMap((o) => (catalogs.get(o)?.races ?? []).map((r) => ({ race: r.id, raceRef: catalogRef(o, r) })));
    const own = b.race ? races.find((r) => r.race === b.race) : pick(races);
    if (!own) throw new Error(`nobody published the race '${b.race}'`);
    return own;
  };
  let ready: Rating[] = [];
  for (const b of published) {
    try {
      disposeDrivers([await prepare([{ bot: formatRef(b), raceRef: raceOf(b).raceRef }])]);
      ready.push(b);
    } catch (e) {
      console.error(`${formatRef(b)} sits out: ${(e as Error).message}`);
    }
  }
  const duels = MAPS.filter((m) => m.players === 2);
  for (let i = 0; i < MAX_AUTO; i++) {
    const pair = nextPair(ready, index.matches);
    if (!pair) break;
    const [due] = pair;
    if (randomInt(2)) pair.reverse();
    const players = pair.map((b, team) => ({ name: b.name, ...raceOf(b), color: 1 - team, team, bot: formatRef(b) }));
    try {
      await play(randomUUID(), { kind: 'ranked', by: due.owner, map: pick(duels).id, players }, true);
    } catch (e) {
      console.error(`dropped ${players.map((p) => p.bot).join(' vs ')}: ${(e as Error).message}`);
      // a bot's own crash forfeits, so this one is on us: the others play on
      ready = ready.filter((b) => b !== due);
    }
  }

  index.matches.splice(MAX_INDEX);
  const news: News = { matches: [], ladder: [...ladder.values()].sort((a, b) => b.elo - a.elo) };
  const { mailed } = index;
  if (!mailed || Date.parse(start) - Date.parse(mailed) >= DIGEST_MS) {
    const fresh = index.matches.filter(isRated).filter((m) => m.date > (mailed ?? start));
    news.matches = fresh.map((m) => ({ ...m, players: m.players.map((s) => ({ ...s, name: rating(s).name })) }));
  }
  if (news.matches.length) index.mailed = new Date().toISOString();
  writeJson(indexFile, index);
  writeJson(ratingsFile, { bots: news.ladder });
  return news;
}

interface Recipient {
  handle: string;
  email: string;
  unsubUrl: string;
}

async function recipients(api: string, secret: string, handles: string[]): Promise<Recipient[]> {
  const res = await fetch(`${api}/graphql`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-worker-secret': secret },
    body: JSON.stringify({ query: 'query($h:[String!]!){ workerRecipients(handles:$h){ handle email unsubUrl } }', variables: { h: handles } }),
  });
  const body = (await res.json()) as { data?: { workerRecipients: Recipient[] }; errors?: { message: string }[] };
  if (!body.data) throw new Error(`workerRecipients: ${body.errors?.map((e) => e.message).join('; ') ?? res.status}`);
  return body.data.workerRecipients;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Mail apps can't show SVG, so these are the game's own drawings saved as pictures. */
const PICTURES = join(import.meta.dirname, '../../../apps/web/public/mail');
/** A picture, and the emoji to read where mail apps block pictures. */
const EVENT: Record<ReplayMilestone['kind'], [picture: string, emoji: string, label: string]> = {
  expand: ['expand', '🏠', 'expand'],
  tech: ['tech', '🔬', 'tech'],
  battle: ['battle', '⚔️', 'battle'],
  base_lost: ['base_lost', '🔥', 'base lost'],
  gg: ['loss', '💀', 'defeated'],
};
const RANK: Record<ReplayMilestone['kind'], number> = { tech: 1, expand: 2, battle: 3, base_lost: 4, gg: 5 };
/** Columns of a lane, which is mostly empty cells and stays small. */
const COLS = 20;
const COL = 100 / COLS;
/** Gmail cuts off emails above 100 KB. */
const MAX_CARDS = 10;
const C = { bg: '#1a1646', plate: '#302e78', well: '#12102f', text: '#f4f2ff', muted: '#aeabdf', win: '#5bea78', loss: '#ff6a5e', draw: '#62d4ff', gold: '#ffc74d' };
const FONT = "font-family:'Chakra Petch','Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const PLATE = `background:${C.plate};border-bottom:4px solid #232160;border-radius:14px`;
const TABLE = '<table width="100%" cellpadding="0" cellspacing="0"';
const button = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;padding:7px 14px;background:${C.gold};border-bottom:3px solid #c98a1e;border-radius:9px;color:#3b1d02;font-weight:700;font-size:14px;text-decoration:none">${label}</a>`;

const column = (sec: number, m: LedgerMatch) => Math.min(COLS - 1, Math.floor((sec / Math.max(1, m.durationSec)) * COLS));

type Pic = (name: string, px: number, alt?: string) => string;

/** What one side did over the match, as icons along a line. */
function lane(m: LedgerMatch, side: number, pic: Pic): string {
  const at: ReplayMilestone[] = [];
  for (const ms of m.milestones) {
    const col = column(ms.time, m);
    if (ms.player === side && (!at[col] || RANK[ms.kind] >= RANK[at[col].kind])) at[col] = ms;
  }
  let next = 0;
  const cells = Object.entries(at).map(([k, ms]) => {
    const gap = Number(k) - next;
    next = Number(k) + 1;
    const [picture, emoji] = EVENT[ms.kind];
    return `${gap ? `<td width="${gap * COL}%"></td>` : ''}<td width="${COL}%" align="center">${pic(picture, 18, emoji)}</td>`;
  });
  return `${TABLE} style="font-size:13px;line-height:26px"><tr>${cells.join('')}<td>&nbsp;</td></tr></table>`;
}

/** The best of a player's bots that fought: its place, how many it climbed, who is next above it and who is below. */
function standing(handle: string, { matches, ladder }: News) {
  const gained = new Map<string, number>();
  for (const m of matches) {
    for (const [i, p] of m.players.entries()) {
      const key = contentKey(parseRef(p.bot!)!);
      gained.set(key, (gained.get(key) ?? 0) + (i ? -m.eloDelta : m.eloDelta));
    }
  }
  const at = ladder.findIndex((b) => b.owner === handle && gained.has(contentKey(b)));
  const me = ladder[at]!;
  const was = (b: Rating) => b.elo - (gained.get(contentKey(b)) ?? 0);
  const place = (b: Rating) => ladder.indexOf(b) + 1;
  const rival = ladder.slice(0, at).findLast((b) => b.owner !== handle);
  // who was level before keeps today's order: a tie is no climb
  const above = ladder.filter((b, i) => was(b) > was(me) || (was(b) === was(me) && i < at));
  return { me, place, climbed: above.length - at, rival, near: [rival, me, ladder[at + 1]].filter((b) => !!b) };
}

export function digest(handle: string, news: News, site: string, unsub: string): { subject: string; text: string; html: string } {
  const rows = news.matches.filter((m) => m.players.some((p) => p.handle === handle)).map((m) => {
    const me = (m.players[0]!.handle === handle ? 0 : 1) as 0 | 1;
    const [mine, theirs] = [m.players[me]!, m.players[1 - me]!];
    const res = m.winner === -1 ? 'draw' : m.winner === me ? 'win' : 'loss';
    const elo = me ? -m.eloDelta : m.eloDelta;
    return { m, me, mine, theirs, res, elo, watch: `${site}/?replay=${encodeURIComponent(m.id)}` } as const;
  });
  const count = (r: string) => rows.filter((x) => x.res === r).length;
  const [w, l, d] = [count('win'), count('loss'), count('draw')];
  const net = rows.reduce((a, r) => a + r.elo, 0);
  const sign = (n: number) => `${n >= 0 ? '+' : ''}${n}`;
  const { me: best, place, climbed, rival, near } = standing(handle, news);
  const move = !climbed ? '' : climbed > 0 ? ` ▲${climbed}` : ` ▼${-climbed}`;
  const challenge = (b: Rating) => `${site}/?arena=bots&challenge=${encodeURIComponent(contentKey(b))}`;
  const subject = `⚔️ ${best.name} #${place(best)}${move} · ${w}W ${l}L${d ? ` ${d}D` : ''}`;
  const text = [
    ...near.map((b) => `#${place(b)} ${b.name} ${byline('bots', b)} ${b.elo}${b === best ? move : b === rival ? `\n  ⚔️ ${challenge(b)}` : ''}`),
    '',
    `${w} wins, ${l} losses, ${d} draws (${sign(net)} Elo)`,
    '',
    ...rows.map((r) => `${r.res === 'win' ? '🏆' : r.res === 'loss' ? '💀' : '🤝'} ${r.mine.name} vs ${r.theirs.name} ${authorOf(r.theirs)} ${clock(r.m.durationSec)} ${sign(r.elo)}\n  ▶ ${r.watch}`),
    '',
    `Unsubscribe: ${unsub}`,
  ].join('\n');

  const pic: Pic = (name, px, alt = '') => `<img src="${site}/mail/${name}.png" width="${px}" height="${px}" alt="${alt}" style="vertical-align:middle">`;
  const tile = (n: number | string, label: string, color: string) =>
    `<td width="25%" align="center" style="${PLATE};padding:10px 4px"><div style="font-size:28px;font-weight:700;color:${color}">${n}</div><div style="font-size:12px;color:${C.muted}">${label}</div></td>`;
  const banner = { win: ['Victory', C.win], loss: ['Defeat', C.loss], draw: ['Draw', C.draw] } as const;
  const flag = (race?: string) => pic(`race-${existsSync(join(PICTURES, `race-${race}.png`)) ? race : 'any'}`, 32);
  const name = (s: LedgerSide) => `${flag(s.race)} &nbsp;<b>${esc(s.name)}</b> <span style="color:${C.muted};font-size:12px">${esc(authorOf(s))}</span>`;
  const ladderRow = (b: Rating) => {
    const mine = b === best;
    const end = mine ? `<b style="color:${climbed < 0 ? C.loss : C.win}">${move}</b>` : b === rival ? button(challenge(b), 'Challenge') : '';
    return `<tr${mine ? ` style="background:${C.well}"` : ''}><td width="36" align="center" style="border-radius:10px 0 0 10px;font-size:18px;font-weight:700;color:${mine ? C.gold : C.muted}">${place(b)}</td><td width="42">${flag(b.race)}</td><td style="padding:7px 0;font-size:15px;line-height:18px"><b>${esc(b.name)}</b><br><span style="color:${C.muted};font-size:12px">${esc(byline('bots', b))}</span></td><td width="40" align="right" style="font-size:15px;font-weight:700">${b.elo}</td><td width="106" align="right" style="padding-right:8px;border-radius:0 10px 10px 0;white-space:nowrap">${end}</td></tr>`;
  };
  const card = (r: (typeof rows)[number]) => {
    const [label, color] = banner[r.res];
    const turn = column(r.m.turningPointTick / TICK_RATE, r.m) * COL;
    return `<tr><td style="padding:0 0 14px">${TABLE} style="${PLATE}"><tr><td style="padding:14px">
${TABLE}><tr><td style="font-size:18px;font-weight:700;color:${color}">${pic(r.res, 24)} &nbsp;${label}</td><td align="right" style="font-size:13px;color:${C.muted};white-space:nowrap">${clock(r.m.durationSec)} &nbsp; <b style="color:${r.elo >= 0 ? C.win : C.loss}">${sign(r.elo)}</b> &nbsp; ${button(r.watch, '▶ Watch')}</td></tr></table>
<div style="margin:12px 0 0;padding:12px;background:${C.well};border-radius:10px;font-size:15px">${name(r.mine)}
${lane(r.m, r.me, pic)}
${TABLE} style="font-size:0;line-height:8px"><tr><td width="${turn}%" height="8" style="background:${C.plate}"></td><td width="${COL}%" style="background:${C.gold}"></td><td style="background:${color}"></td></tr></table>
${lane(r.m, 1 - r.me, pic)}
${name(r.theirs)}</div>
</td></tr></table></td></tr>`;
  };
  const more = rows.length - MAX_CARDS;
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark"></head><body style="margin:0;padding:0;background:${C.bg}">
${TABLE} style="background:${C.bg};${FONT};color:${C.text}"><tr><td align="center" style="padding:0 12px 24px">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">
<tr><td align="center" style="padding:0 0 14px;font-size:24px;font-weight:700"><img src="${site}/share.jpg" width="600" alt="Slop War" style="display:block;width:100%"></td></tr>
<tr><td style="padding:0 0 14px">${TABLE} style="${PLATE}"><tr><td style="padding:8px">${TABLE}>${near.map(ladderRow).join('\n')}</table></td></tr></table></td></tr>
<tr><td style="padding:0 0 14px">${TABLE}><tr>${[tile(w, 'Wins', C.win), tile(l, 'Losses', C.loss), tile(d, 'Draws', C.draw), tile(sign(net), 'Elo', C.gold)].join('<td style="padding:0 4px"></td>')}</tr></table></td></tr>
${rows.slice(0, MAX_CARDS).map(card).join('\n')}
${more > 0 ? `<tr><td align="center" style="padding:4px 0 18px">${button(`${site}/?replays`, `${more} more`)}</td></tr>` : ''}
<tr><td align="center" style="font-size:12px;color:${C.muted}">${Object.values(EVENT).map(([p, emoji, label]) => `<span style="white-space:nowrap">${pic(p, 18, emoji)} ${label}</span>`).join(' &nbsp; ')} &nbsp; <span style="white-space:nowrap"><span style="color:${C.gold}">■</span> turning point</span></td></tr>
<tr><td align="center" style="padding:16px 0 0;font-size:12px"><a href="${site}" style="color:${C.muted}">slop-war.com</a> &nbsp; <a href="${unsub}" style="color:${C.muted}">Unsubscribe</a></td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}

export async function sendDigests(news: News, env: { api: string; secret: string; resendKey: string; from: string; site: string }): Promise<void> {
  const handles = new Set(news.matches.flatMap((m) => m.players.map((p) => p.handle)));
  if (!handles.size) return;
  for (const r of await recipients(env.api, env.secret, [...handles])) {
    const d = digest(r.handle, news, env.site, r.unsubUrl);
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.resendKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: env.from,
        to: [r.email],
        subject: d.subject,
        text: d.text,
        html: d.html,
        headers: { 'List-Unsubscribe': `<${r.unsubUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      }),
    });
    console.log(`digest @${r.handle}: ${res.status}`);
  }
}
