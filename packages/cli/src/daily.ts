// The daily job (GitHub Actions): play every queued match into the ledger branch checkout,
// then email each verified player a digest of their ranked matches.

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { START_ELO, parseRef } from '@slopwar/api';
import { TICK_RATE, matchSeed, matchWinner, playMatch, type MatchKind, type PlayerSetup, type QueuedMatch, type ReplayMilestone, type SeatDrivers } from '@slopwar/engine';

interface Side {
  handle: string;
  /** null for a player */
  bot: string | null;
  name: string;
  race: string;
}

export interface LedgerMatch {
  id: string;
  kind: MatchKind;
  date: string;
  map: string;
  durationSec: number;
  players: Side[];
  /** index into players, -1 = draw */
  winner: number;
  /** ranked only: what players[0] gained and players[1] lost */
  eloDelta?: number;
  summary: string;
  milestones: ReplayMilestone[];
  turningPointTick: number;
  replayUrl: string;
}

interface Rating {
  owner: string;
  id: string;
  version: number;
  name: string;
  race: string;
  elo: number;
  wins: number;
  losses: number;
}

const K = 32;
const MAX_INDEX = 500;

const readJson = <T>(file: string, fallback: T): T => (existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : fallback);
const writeJson = (file: string, v: unknown) => {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, `${JSON.stringify(v, null, 2)}\n`);
};

/** Plays and removes every queued match: one that can't be played is dropped with its reason. */
export async function playQueue(ledger: string, rawBase: string, prepare: (players: PlayerSetup[]) => Promise<SeatDrivers>): Promise<LedgerMatch[]> {
  const queue = join(ledger, 'queue/matches');
  const indexFile = join(ledger, 'matches/index.json');
  const ratingsFile = join(ledger, 'registry.json');
  const index = readJson<{ matches: LedgerMatch[] }>(indexFile, { matches: [] });
  const ratings = readJson<{ bots: Rating[] }>(ratingsFile, { bots: [] });

  const rating = (s: Side): Rating => {
    const { owner, id, version } = parseRef(s.bot!)!;
    let r = ratings.bots.find((b) => b.owner === owner && b.id === id);
    if (!r) ratings.bots.push((r = { owner, id, version, name: s.name, race: s.race, elo: START_ELO, wins: 0, losses: 0 }));
    return Object.assign(r, { version, name: s.name, race: s.race });
  };

  /** The Elo players[0] gains and players[1] loses. */
  const rate = (players: Side[], winner: number): number => {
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

  const play = async (id: string, q: QueuedMatch): Promise<LedgerMatch> => {
    const r = playMatch({
      map: q.map,
      seed: q.kind === 'ranked' ? matchSeed(id) : q.seed,
      players: q.players,
      drivers: await prepare(q.players),
      matchId: id,
      ...(q.kind === 'skirmish' ? { log: q.log, maxTicks: q.ticks } : {}),
    });
    const winner = matchWinner(r.game);
    const players = q.players.map((p): Side => ({ handle: p.bot ? parseRef(p.bot)!.owner : q.by, bot: p.bot ?? null, name: p.name, race: p.race }));
    writeJson(join(ledger, `replays/${id}.replay.json`), r.replay);
    return {
      id,
      kind: q.kind,
      date: new Date().toISOString(),
      map: q.map,
      durationSec: Math.floor(r.ticks / TICK_RATE),
      players,
      winner,
      // your bots would only hand each other Elo
      ...(q.kind === 'ranked' && players[0]!.handle !== players[1]!.handle ? { eloDelta: rate(players, winner) } : {}),
      summary: r.replay.meta?.summary ?? '',
      milestones: r.replay.milestones ?? [],
      turningPointTick: r.replay.meta?.turningPointTick ?? 0,
      replayUrl: `${rawBase}/replays/${id}.replay.json`,
    };
  };

  const played: LedgerMatch[] = [];
  for (const f of existsSync(queue) ? readdirSync(queue).sort() : []) {
    const id = f.replace(/\.json$/, '');
    try {
      const m = await play(id, readJson<QueuedMatch>(join(queue, f), null!));
      played.push(m);
      console.log(`played ${m.kind} ${id}: ${m.players.map((p) => p.bot ?? `@${p.handle}`).join(' vs ')} -> ${m.winner}`);
    } catch (e) {
      console.error(`dropped ${id}: ${(e as Error).message}`);
    }
    rmSync(join(queue, f));
  }

  index.matches = [...played].reverse().concat(index.matches).slice(0, MAX_INDEX);
  ratings.bots.sort((a, b) => b.elo - a.elo);
  writeJson(indexFile, index);
  writeJson(ratingsFile, ratings);
  return played;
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

const RACE_ICON: Record<string, string> = { bears: '🐻', fish: '🐟', bugs: '🐞', birds: '🐦', plants: '🌱', polar: '🐧', nocturnals: '🦇', monsters: '🦖', mecha: '🤖', druids: '🦌', glitches: '👾' };
const EVENT_ICON: Record<ReplayMilestone['kind'], string> = { expand: '🏠', tech: '🔬', battle: '⚔️', base_lost: '🔥', gg: '💀' };
const RANK: Record<ReplayMilestone['kind'], number> = { tech: 1, expand: 2, battle: 3, base_lost: 4, gg: 5 };
/** Columns of 4%, so that a lane is mostly empty cells and stays small. */
const COLS = 25;
/** Gmail cuts off emails above 100 KB. */
const MAX_CARDS = 10;
const INK = '#0b0918';
const C = { bg: '#1a1646', plate: '#302e78', well: '#12102f', text: '#f4f2ff', muted: '#aeabdf', win: '#5bea78', loss: '#ff6a5e', draw: '#62d4ff', gold: '#ffc74d' };
const FONT = "font-family:'Chakra Petch','Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const PLATE = `background:${C.plate};border:3px solid ${INK};border-bottom-width:7px;border-radius:14px`;
const TABLE = '<table width="100%" cellpadding="0" cellspacing="0"';
const button = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;padding:8px 20px;background:${C.gold};border:3px solid ${INK};border-bottom-width:6px;border-radius:11px;color:#3b1d02;font-weight:700;font-size:14px;text-decoration:none">${label}</a>`;

const column = (sec: number, m: LedgerMatch) => Math.min(COLS - 1, Math.floor((sec / Math.max(1, m.durationSec)) * COLS));

/** What one side did over the match, as icons along a line. */
function lane(m: LedgerMatch, side: number): string {
  const at: ReplayMilestone[] = [];
  for (const ms of m.milestones) {
    const col = column(ms.time, m);
    if (ms.player === side && (!at[col] || RANK[ms.kind] >= RANK[at[col].kind])) at[col] = ms;
  }
  let next = 0;
  const cells = Object.entries(at).map(([k, ms]) => {
    const gap = Number(k) - next;
    next = Number(k) + 1;
    return `${gap ? `<td width="${gap * 4}%"></td>` : ''}<td width="4%" align="center">${EVENT_ICON[ms.kind]}</td>`;
  });
  return `${TABLE} style="font-size:13px;line-height:22px"><tr>${cells.join('')}<td>&nbsp;</td></tr></table>`;
}

export function digest(handle: string, matches: LedgerMatch[], site: string, unsub: string): { subject: string; text: string; html: string } {
  const rows = matches.map((m) => {
    const me = (m.players[0]!.handle === handle ? 0 : 1) as 0 | 1;
    const [mine, theirs] = [m.players[me]!, m.players[1 - me]!];
    const res = m.winner === -1 ? 'draw' : m.winner === me ? 'win' : 'loss';
    const elo = (me === 0 ? 1 : -1) * (m.eloDelta ?? 0);
    return { m, me, mine, theirs, res, elo, watch: `${site}/?replay=${encodeURIComponent(m.id)}` } as const;
  });
  const count = (r: string) => rows.filter((x) => x.res === r).length;
  const [w, l, d] = [count('win'), count('loss'), count('draw')];
  const net = rows.reduce((a, r) => a + r.elo, 0);
  const sign = (n: number) => `${n >= 0 ? '+' : ''}${n}`;
  const subject = `⚔️ ${w}W ${l}L${d ? ` ${d}D` : ''} · ${sign(net)} Elo`;
  const text = [
    `${w} wins, ${l} losses, ${d} draws (${sign(net)} Elo)`,
    '',
    ...rows.map((r) => `${r.res === 'win' ? '🏆' : r.res === 'loss' ? '💀' : '🤝'} ${r.mine.name} vs ${r.theirs.name} @${r.theirs.handle} ${clock(r.m.durationSec)} ${sign(r.elo)}\n  ▶ ${r.watch}`),
    '',
    `Unsubscribe: ${unsub}`,
  ].join('\n');

  const tile = (n: number | string, label: string, color: string) =>
    `<td width="25%" align="center" style="${PLATE};padding:10px 4px"><div style="font-size:28px;font-weight:700;color:${color}">${n}</div><div style="font-size:12px;color:${C.muted}">${label}</div></td>`;
  const banner = { win: ['🏆 Victory', C.win], loss: ['💀 Defeat', C.loss], draw: ['🤝 Draw', C.draw] } as const;
  const name = (s: Side) => `<span style="font-size:20px">${RACE_ICON[s.race] ?? '⚔️'}</span> <b>${esc(s.name)}</b> <span style="color:${C.muted};font-size:12px">@${esc(s.handle)}</span>`;
  const card = (r: (typeof rows)[number]) => {
    const [label, color] = banner[r.res];
    const turn = column(r.m.turningPointTick / TICK_RATE, r.m) * 4;
    return `<tr><td style="padding:0 0 14px">${TABLE} style="${PLATE}"><tr><td style="padding:12px 14px">
${TABLE}><tr><td style="font-size:18px;font-weight:700;color:${color}">${label}</td><td align="right" style="font-size:13px;color:${C.muted}">${clock(r.m.durationSec)} &nbsp; <b style="color:${r.elo >= 0 ? C.win : C.loss}">${sign(r.elo)}</b></td></tr></table>
<div style="margin:8px 0 10px;padding:8px 10px;background:${C.well};border:3px solid ${INK};border-radius:11px;font-size:15px">${name(r.mine)}
${lane(r.m, r.me)}
${TABLE} style="font-size:0;line-height:8px"><tr><td width="${turn}%" height="8" style="background:${C.plate}"></td><td width="4%" style="background:${C.gold}"></td><td style="background:${color}"></td></tr></table>
${lane(r.m, 1 - r.me)}
${name(r.theirs)}</div>
${button(r.watch, '▶ Watch')}
</td></tr></table></td></tr>`;
  };
  const more = rows.length - MAX_CARDS;
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:${C.bg}">
${TABLE} style="background:${C.bg};${FONT};color:${C.text}"><tr><td align="center" style="padding:24px 12px">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">
<tr><td style="padding:0 0 14px;font-size:24px;font-weight:700"><img src="${site}/icon-192.png" width="44" height="44" alt="" style="vertical-align:middle;border-radius:10px"> &nbsp;Slop War</td></tr>
<tr><td style="padding:0 0 14px">${TABLE}><tr>${[tile(w, 'Wins', C.win), tile(l, 'Losses', C.loss), tile(d, 'Draws', C.draw), tile(sign(net), 'Elo', C.gold)].join('<td width="8"></td>')}</tr></table></td></tr>
${rows.slice(0, MAX_CARDS).map(card).join('\n')}
${more > 0 ? `<tr><td align="center" style="padding:4px 0 18px">${button(`${site}/?replays`, `${more} more`)}</td></tr>` : ''}
<tr><td align="center" style="font-size:12px;color:${C.muted}">🏠 expand &nbsp; 🔬 tech &nbsp; ⚔️ battle &nbsp; 🔥 base lost &nbsp; 💀 defeated &nbsp; <span style="color:${C.gold}">■</span> turning point</td></tr>
<tr><td align="center" style="padding:16px 0 0;font-size:12px"><a href="${site}" style="color:${C.muted}">slop-war.com</a> &nbsp; <a href="${unsub}" style="color:${C.muted}">Unsubscribe</a></td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}

export async function sendDigests(matches: LedgerMatch[], env: { api: string; secret: string; resendKey: string; from: string; site: string }): Promise<void> {
  const by = new Map<string, LedgerMatch[]>();
  for (const m of matches.filter((x) => x.kind === 'ranked')) for (const h of new Set(m.players.map((p) => p.handle))) by.set(h, [...(by.get(h) ?? []), m]);
  if (!by.size) return;
  for (const r of await recipients(env.api, env.secret, [...by.keys()])) {
    const d = digest(r.handle, by.get(r.handle)!, env.site, r.unsubUrl);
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
