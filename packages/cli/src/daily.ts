// The daily job (GitHub Actions): play every queued match into the ledger branch checkout, let the published
// bots fight on their own, then email each verified player a digest of their ranked matches.

import { randomInt, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { HOUSE_OWNER, START_ELO, byline, catalogRef, contentKey, formatRef, parseRef, type BotCatalogEntry, type Catalog, type Rating } from '@slopwar/api';
import { MAPS, TICK_RATE, castsOf, disposeDrivers, isForElo, matchSeed, matchWinner, playMatch, sidesOf, type BotSeats, type LedgerMatch, type LedgerSide, type QueuedMatch, type ReplayMilestone, type SeatDrivers } from '@slopwar/engine';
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
const sign = (n: number) => `${n >= 0 ? '+' : ''}${n}`;

/** Mail apps can't show SVG, so these are the game's own drawings saved as pictures. */
const PICTURES = new Set(readdirSync(join(import.meta.dirname, '../../../apps/web/public/mail')).map((f) => f.replace(/\.png$/, '')));
const RESULT = { win: 'Won', loss: 'Lost', draw: 'Draw' } as const;
/** Where two share a spot on a timeline, the later one here shows. */
const EVENT: Record<ReplayMilestone['kind'], [picture: string, label: string]> = {
  tech: ['tech', 'tech'],
  expand: ['expand', 'expand'],
  battle: ['battle', 'battle'],
  base_lost: ['base_lost', 'base lost'],
  gg: ['loss', 'defeated'],
};
const RANK = Object.keys(EVENT);
/** Columns of a timeline. */
const COLS = 20;
const COL = 100 / COLS;
/** Gmail cuts off emails above 102 KB, so a longer one goes without its timelines, which Gmail can't open anyway. */
const MAX_BYTES = 100_000;
const C = { bg: '#1a1646', plate: '#302e78', well: '#12102f', text: '#f4f2ff', muted: '#aeabdf', win: '#5bea78', loss: '#ff6a5e', draw: '#62d4ff', gold: '#ffc74d' };
const FONT = "font-family:'Chakra Petch','Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const TABLE = '<table width="100%" cellpadding="0" cellspacing="0"';
const HIDDEN = 'style="display:none"';

interface Fight {
  m: RatedMatch;
  side: 0 | 1;
  bot: Rating;
  foe: Rating;
  res: keyof typeof RESULT;
  elo: number;
}

/** A player's bots that fought, best first: their place, how many they climbed, what they gained and their matches. */
function squadOf(handle: string, { matches, ladder }: News) {
  const byKey = new Map(ladder.map((b) => [contentKey(b), b]));
  const fights = matches.flatMap((m) => {
    const [a, b] = m.players.map((p) => byKey.get(contentKey(parseRef(p.bot!)!))!) as [Rating, Rating];
    const fight = (side: 0 | 1): Fight => ({ m, side, bot: side ? b : a, foe: side ? a : b, res: m.winner === -1 ? 'draw' : m.winner === side ? 'win' : 'loss', elo: side ? -m.eloDelta : m.eloDelta });
    return [fight(0), fight(1)];
  });
  const of = (b: Rating) => fights.filter((f) => f.bot === b);
  const gained = new Map(ladder.map((b) => [b, of(b).reduce((sum, f) => sum + f.elo, 0)]));
  const was = (b: Rating) => b.elo - gained.get(b)!;
  return ladder.flatMap((bot, at) => {
    const own = bot.owner === handle ? of(bot) : [];
    // who was level before keeps today's order: a tie is no climb
    const above = ladder.filter((b, i) => was(b) > was(bot) || (was(b) === was(bot) && i < at));
    return own.length ? [{ bot, fights: own, elo: gained.get(bot)!, place: at + 1, climbed: above.length - at }] : [];
  });
}

const column = (sec: number, m: LedgerMatch) => Math.min(COLS - 1, Math.floor((sec / Math.max(1, m.durationSec)) * COLS));

/** What one side did over the match, as icons along a line. */
function lane(m: LedgerMatch, side: number): string {
  const at: ReplayMilestone[] = [];
  for (const ms of m.milestones) {
    const col = column(ms.time, m);
    if (ms.player === side && (!at[col] || RANK.indexOf(ms.kind) >= RANK.indexOf(at[col].kind))) at[col] = ms;
  }
  let next = 0;
  const icons = Object.entries(at).map(([k, ms]) => {
    const gap = Number(k) - next;
    next = Number(k) + 1;
    return `<i class="${EVENT[ms.kind][0]} g${gap}"></i>`;
  });
  return `<div class="lane">${icons.join('')}</div>`;
}

/**
 * One tab per bot where a mail app can (Apple Mail, Samsung, Thunderbird, Yahoo), and a tap on a match opens its timeline.
 * Gmail and Outlook drop the `:checked` rules, so there every bot's matches stand below each other.
 */
export function digest(handle: string, news: News, site: string, unsub: string): { subject: string; text: string; html: string } {
  const squad = squadOf(handle, news);
  const all = squad.flatMap((s) => s.fights);
  const count = (list: Fight[], res: Fight['res']) => list.filter((f) => f.res === res).length;
  const wins = count(all, 'win');
  const net = sign(all.reduce((sum, f) => sum + f.elo, 0));
  const best = squad[0]!;
  const matches = `${all.length} match${all.length > 1 ? 'es' : ''}`;
  const subject = `${squad.length > 1 ? 'Your bots' : best.bot.name} ${wins ? `won ${wins} of` : 'fought'} ${matches}`;
  const lead = `${best.bot.name} is #${best.place} on the ladder, ${net} Elo in total`;
  const move = (s: (typeof squad)[number]) => (s.climbed ? ` ${s.climbed > 0 ? '▲' : '▼'}${Math.abs(s.climbed)}` : '');
  const score = (s: (typeof squad)[number]) => {
    const [w, l, d] = [count(s.fights, 'win'), count(s.fights, 'loss'), count(s.fights, 'draw')];
    return `${w} won, ${l} lost${d ? `, ${d} drawn` : ''}`;
  };
  const watch = (f: Fight) => `${site}/?replay=${encodeURIComponent(f.m.id)}`;
  const text = [
    `${subject}\n${lead}\n${site}`,
    ...squad.map((s) => [
      `#${s.place}${move(s)} ${s.bot.name} ${s.bot.elo} (${sign(s.elo)}): ${score(s)}`,
      ...s.fights.map((f) => `${RESULT[f.res]} vs ${f.foe.name} ${byline('bots', f.foe)} ${clock(f.m.durationSec)} ${sign(f.elo)}\n  ${watch(f)}`),
    ].join('\n')),
    `Unsubscribe: ${unsub}`,
  ].join('\n\n');

  const url = (name: string) => `${site}/mail/${encodeURIComponent(name)}`;
  const pic = (name: string, px: number, alt = '') => `<img src="${url(name)}.png" width="${px}" height="${px}" alt="${alt}">`;
  /** Its avatar unit, else the one the site draws for its race. */
  const face = (b: Rating, f: Fight, px: number) => {
    const race = f.m.players[b === f.bot ? f.side : 1 - f.side]!.race;
    const avatar = `unit-${(b.avatar?.includes(':') ? b.avatar : `${race}:${b.avatar}`).replace(':', '-')}`;
    return pic([avatar, `unit-${race}`].find((n) => PICTURES.has(n)) ?? 'race-any', px);
  };
  const tint = (n: number) => (n < 0 ? 'loss' : 'win');
  const timeline = (f: Fight) =>
    `<div class="t" ${HIDDEN}>${esc(f.bot.name)}${lane(f.m, f.side)}<div class="bar b-${f.res}"><i class="g${column(f.m.turningPointTick / TICK_RATE, f.m)}"></i></div>${lane(f.m, 1 - f.side)}${esc(f.foe.name)}</div>`;
  const row = (f: Fight, id: string, timelines: boolean) =>
    `${timelines ? `<input type="checkbox" class="o" id="${id}" ${HIDDEN}>` : ''}<label for="${id}">${TABLE} class="r"><tr><td width="30">${pic(f.res, 18, RESULT[f.res])}</td><td width="46">${face(f.foe, f, 36)}</td><td><b>${esc(f.foe.name)}</b><br><small class="n">${esc(byline('bots', f.foe))}</small></td><td width="46" align="right"><small>${clock(f.m.durationSec)}</small></td><td width="42" align="right"><b class="${tint(f.elo)}">${sign(f.elo)}</b></td><td width="44" align="right"><a class="w" href="${watch(f)}" title="Watch">&#9654;&#xFE0E;</a></td></tr></table></label>${timelines ? timeline(f) : ''}`;
  const section = (s: (typeof squad)[number], i: number, timelines: boolean) => `<div class="s s${i}">
${TABLE} class="h" bgcolor="${C.well}" background="${url('sky.jpg')}"><tr><td width="190" height="160" align="center" valign="bottom" class="i" background="${url(`isle-${s.fights[0]!.m.map}.png`)}">${face(s.bot, s.fights[0]!, 92)}</td><td><b class="name">${esc(s.bot.name)}</b><br><b style="color:${C.gold}">#${s.place}${move(s)}</b> &nbsp;${s.bot.elo} Elo<br><b class="big ${tint(s.elo)}">${sign(s.elo)}</b><br><small>${score(s)}</small></td></tr></table>
${s.fights.map((f, k) => row(f, `m${i}-${k}`, timelines)).join('\n')}</div>`;

  const css = `a{text-decoration:none}img{vertical-align:middle;border:0}small{font-size:12px;color:${C.muted}}
.win{color:${C.win}}.loss{color:${C.loss}}
.s{background:${C.plate};border-radius:14px;margin:0 0 16px;overflow:hidden}
.h{background-size:cover;background-position:center;line-height:24px}
.i{background-size:180px auto;background-repeat:no-repeat;background-position:center bottom;padding:0 0 52px}
.name{font-size:20px}.big{font-size:28px;line-height:36px}
.r{border-top:1px solid #423f96}.r td{padding:7px 0;line-height:17px}.r td:first-child{padding-left:12px}.r td:last-child{padding-right:12px}
.w{display:inline-block;width:30px;line-height:30px;border-radius:9px;background:${C.gold};color:#3b1d02;font-size:13px;text-align:center}`;
  const tabs = `.s label{display:block;cursor:pointer}
.b:checked~.tabs,.b:checked~.key{display:block!important}
.b:checked~.s{display:none}${squad.map((_, i) => `#b${i}:checked~.s${i}{display:block}#b${i}:checked~.tabs .t${i}{background:${C.plate};border-color:${C.gold}}`).join('')}
.tabs label{display:inline-block;width:12.8%;margin:0 .7% 8px;padding:6px 0;box-sizing:border-box;border:2px solid transparent;border-radius:12px;font-size:13px;text-align:center;cursor:pointer}
.tabs img{display:block;margin:0 auto 2px}
.o+label .n:after{content:'\\A0\\25BE'}
.o:checked+label+.t{display:block!important;background:${C.well};padding:10px 14px;font-size:12px;color:${C.muted}}
.lane{height:24px}.lane i,.bar i{display:inline-block;width:${COL}%;height:24px;background:center/18px no-repeat}
${Object.values(EVENT).map(([p]) => `.lane .${p}{background-image:url(${url(p)}.png)}`).join('')}
${Array.from({ length: COLS - 1 }, (_, i) => `.g${i + 1}{margin-left:${(i + 1) * COL}%}`).join('')}
.bar{height:8px;border-radius:4px;overflow:hidden;font-size:0}.bar i{height:8px;background:${C.gold}}.b-win{background:${C.win}}.b-loss{background:${C.loss}}.b-draw{background:${C.draw}}
@media (prefers-reduced-motion:no-preference){
.i{animation:float 3s ease-in-out infinite alternate}.i img{animation:land .6s cubic-bezier(.3,1.6,.5,1) both}.o:checked+label+.t{animation:open .25s ease-out}.tabs img{transition:transform .3s cubic-bezier(.3,1.8,.5,1)}.tabs label:hover img{transform:scale(1.15)}
@keyframes float{to{transform:translateY(-6px)}}@keyframes land{from{transform:translateY(-70px) scale(.7);opacity:0}}@keyframes open{from{opacity:0;transform:translateY(-8px)}}}`;
  const page = (timelines: boolean) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark"><style>${css}</style><style>${tabs}</style></head><body style="margin:0;padding:0;background:${C.bg}">
<div ${HIDDEN}>${esc(lead)}</div>
${TABLE} bgcolor="${C.bg}" style="${FONT};color:${C.text};font-size:15px"><tr><td align="center" style="padding:0 12px 24px">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">
<tr><td><a href="${site}"><img src="${site}/share.jpg" width="600" alt="Slop War" style="display:block;width:100%"></a></td></tr>
<tr><td style="padding:16px 0">${TABLE}><tr><td style="font-size:22px;line-height:28px"><b>${esc(subject)}</b></td><td align="right" style="padding-left:12px"><a href="${site}" style="display:inline-block;padding:10px 20px;background:${C.gold};border-bottom:3px solid #c98a1e;border-radius:9px;color:#3b1d02;font-weight:700;text-decoration:none">Play</a></td></tr></table></td></tr>
<tr><td>${squad.map((_, i) => `<input type="radio" name="b" class="b" id="b${i}"${i ? '' : ' checked'} ${HIDDEN}>`).join('')}
${squad.length > 1 ? `<div class="tabs" ${HIDDEN}>${squad.map((s, i) => `<label class="t${i}" for="b${i}">${face(s.bot, s.fights[0]!, 44)}<b class="${tint(s.elo)}">${sign(s.elo)}</b></label>`).join('')}</div>` : ''}
${squad.map((s, i) => section(s, i, timelines)).join('\n')}
${timelines ? `<div class="key" ${HIDDEN} align="center"><small>${Object.values(EVENT).map(([p, label]) => `${pic(p, 18)}&nbsp;${label.replace(' ', '&nbsp;')}`).join(' &nbsp; ')} &nbsp; <span style="color:${C.gold}">■</span>&nbsp;turning&nbsp;point</small></div>` : ''}</td></tr>
<tr><td align="center" style="padding:16px 0 0;font-size:12px"><a href="${site}" style="color:${C.muted}">slop-war.com</a> &nbsp; <a href="${unsub}" style="color:${C.muted}">Unsubscribe</a></td></tr>
</table></td></tr></table></body></html>`;
  const full = page(true);
  return { subject, text, html: Buffer.byteLength(full) < MAX_BYTES ? full : page(false) };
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
