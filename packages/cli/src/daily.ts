// The daily job (GitHub Actions): play every queued challenge into the ledger branch checkout,
// then email each verified player a digest of today's matches.

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { HOUSE_OWNER } from '@slopwar/api';
import { TICK_RATE, runBotMatch, type BotMatchSeat, type PlayerStats, type ReplayMilestone } from '@slopwar/engine';

interface Challenge {
  id: string;
  challenger: string;
  defender: string;
  challenger_entry: string;
  defender_entry: string;
  map: string | null;
  created_at: string;
}

interface Side {
  handle: string;
  entry: string;
  bot: string;
  name: string;
  race: string;
}

export interface LedgerMatch {
  id: string;
  date: string;
  map: string;
  durationSec: number;
  challenger: Side;
  defender: Side;
  /** 0 = challenger won, 1 = defender won, -1 = draw */
  winner: 0 | 1 | -1;
  eloDelta: number;
  summary: string;
  milestones: ReplayMilestone[];
  turningPointTick: number;
  replayUrl: string;
}

interface RegistryBot {
  owner: string;
  id: string;
  version: number;
  entry: string;
  name: string;
  race: string;
  elo: number;
  wins: number;
  losses: number;
}

const START_ELO = 1200;
const K = 32;
const MAX_INDEX = 500;
const DEFAULT_MAP = 'twin-craters';

const readJson = <T>(file: string, fallback: T): T => (existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : fallback);
const writeJson = (file: string, v: unknown) => {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, `${JSON.stringify(v, null, 2)}\n`);
};

/** `bots/<id>` or `bots/<id>/v<n>` of `owner` as a seat spec: `owner/id[@n]`. */
function botSpec(owner: string, entry: string): string | null {
  const m = /^bots\/([a-z0-9-]+)(?:\/v(\d+))?$/.exec(entry);
  return m ? `${owner}/${m[1]}${m[2] ? `@${m[2]}` : ''}` : null;
}

function seedOf(id: string): number {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) % 0x7fffffff || 7;
}

/** A timeout goes to the bigger army and economy, as in the browser's Instant match. */
function onScore(stats: PlayerStats[]): 0 | 1 | -1 {
  const [a, b] = stats.map((s) => s.unitsKilled * 60 + s.buildingsKilled * 150 + s.mineralsGathered + s.gasGathered * 1.5) as [number, number];
  return a === b ? -1 : a > b ? 0 : 1;
}

/** A house bot is entered as `bots/<id>/v<n>` under the player's own handle. */
async function seatOrHouse(seat: (spec: string, idx: number) => Promise<BotMatchSeat>, spec: string, idx: number): Promise<BotMatchSeat> {
  try {
    return await seat(spec, idx);
  } catch (e) {
    const house = spec.replace(/^[^/]+\//, `${HOUSE_OWNER}/`);
    if (house === spec) throw e;
    return seat(house, idx);
  }
}

export async function playQueue(
  ledger: string,
  rawBase: string,
  seat: (spec: string, idx: number) => Promise<BotMatchSeat>,
): Promise<LedgerMatch[]> {
  const qdir = join(ledger, 'queue/challenges');
  const files = existsSync(qdir) ? readdirSync(qdir).filter((f) => f.endsWith('.json')).sort() : [];
  const indexFile = join(ledger, 'matches/index.json');
  const regFile = join(ledger, 'registry.json');
  const index = readJson<{ matches: LedgerMatch[] }>(indexFile, { matches: [] });
  const registry = readJson<{ bots: RegistryBot[] }>(regFile, { bots: [] });
  const played: LedgerMatch[] = [];

  for (const f of files) {
    const c = readJson<Challenge>(join(qdir, f), null as unknown as Challenge);
    const specs = [botSpec(c.challenger, c.challenger_entry), botSpec(c.defender, c.defender_entry)];
    // TODO: unit and race entries need a house bot flying the composed race, and replays that can rebuild it.
    if (!specs[0] || !specs[1]) {
      console.log(`waiting ${c.id}: ${c.challenger_entry} vs ${c.defender_entry}`);
      continue;
    }
    try {
      const seats = [await seatOrHouse(seat, specs[0], 0), await seatOrHouse(seat, specs[1], 1)];
      const map = c.map ?? DEFAULT_MAP;
      const r = runBotMatch({ mapId: map, seed: seedOf(c.id), seats, matchId: c.id });
      const winner = r.winners.length === 1 ? (r.winners[0] as 0 | 1) : onScore(r.game.players.map((p) => p.stats));
      const side = (i: 0 | 1): Side => ({
        handle: i === 0 ? c.challenger : c.defender,
        entry: i === 0 ? c.challenger_entry : c.defender_entry,
        bot: seats[i]!.bot,
        name: seats[i]!.name,
        race: seats[i]!.race,
      });
      const sides = [side(0), side(1)] as const;
      const rated = sides.map((s) => {
        const [owner, rest] = s.bot.split('/') as [string, string];
        const [id, v] = rest.split('@') as [string, string];
        let b = registry.bots.find((x) => x.owner === owner && x.id === id);
        if (!b) registry.bots.push((b = { owner, id, version: 1, entry: '', name: '', race: s.race, elo: START_ELO, wins: 0, losses: 0 }));
        Object.assign(b, { version: Number(v), entry: `bots/${id}/v${v}`, name: s.name.replace(/ \(.*\)$/, ''), race: s.race });
        return b;
      });
      const expected = 1 / (1 + 10 ** ((rated[1]!.elo - rated[0]!.elo) / 400));
      const delta = Math.round(K * ((winner === 0 ? 1 : winner === 1 ? 0 : 0.5) - expected));
      rated[0]!.elo += delta;
      rated[1]!.elo -= delta;
      if (winner >= 0) {
        rated[winner]!.wins++;
        rated[1 - winner]!.losses++;
      }
      writeJson(join(ledger, `replays/${c.id}.replay.json`), r.replay);
      const m: LedgerMatch = {
        id: c.id,
        date: new Date().toISOString(),
        map,
        durationSec: Math.floor(r.ticks / TICK_RATE),
        challenger: sides[0],
        defender: sides[1],
        winner,
        eloDelta: delta,
        summary: r.replay.meta?.summary ?? '',
        milestones: r.replay.milestones ?? [],
        turningPointTick: r.replay.meta?.turningPointTick ?? 0,
        replayUrl: `${rawBase}/replays/${c.id}.replay.json`,
      };
      played.push(m);
      index.matches.unshift(m);
      console.log(`played ${c.id}: ${sides[0].bot} vs ${sides[1].bot} -> ${winner}`);
    } catch (e) {
      console.error(`skipped ${c.id}: ${(e as Error).message}`);
    }
    rmSync(join(qdir, f));
  }

  index.matches = index.matches.slice(0, MAX_INDEX);
  registry.bots.sort((a, b) => b.elo - a.elo);
  writeJson(indexFile, index);
  writeJson(regFile, registry);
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

const RACE_ICON: Record<string, string> = { bears: '🐻', fish: '🐟', bugs: '🐞', birds: '🐦', plants: '🌱' };
const EVENT_ICON: Record<ReplayMilestone['kind'], string> = { expand: '🏠', tech: '🔬', battle: '⚔️', base_lost: '🔥', gg: '💀' };
const RANK: Record<ReplayMilestone['kind'], number> = { tech: 1, expand: 2, battle: 3, base_lost: 4, gg: 5 };
const COLS = 24;
const C = { bg: '#04070d', panel: '#0d1522', edge: '#1d3350', text: '#dbe7f3', muted: '#7f93a8', win: '#3ddc84', loss: '#ff5c5c', draw: '#9aa7b8', gold: '#f0b84a', you: '#4fa3ff' };
const FONT = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MONO = "font-family:'JetBrains Mono',Menlo,Consolas,monospace";

/** Two lanes of event icons over the match, the decisive moment highlighted. */
function timeline(m: LedgerMatch, me: 0 | 1): string {
  const total = Math.max(1, m.durationSec);
  const lanes: (ReplayMilestone | undefined)[][] = [Array(COLS), Array(COLS)];
  for (const ms of m.milestones) {
    if (ms.player !== 0 && ms.player !== 1) continue;
    const lane = lanes[ms.player === me ? 0 : 1]!;
    const col = Math.min(COLS - 1, Math.floor((ms.time / total) * COLS));
    if (!lane[col] || RANK[ms.kind] >= RANK[lane[col]!.kind]) lane[col] = ms;
  }
  const tp = Math.min(COLS - 1, Math.floor((m.turningPointTick / TICK_RATE / total) * COLS));
  const cell = (ms: ReplayMilestone | undefined, i: number) =>
    `<td width="${Math.floor(100 / COLS)}%" align="center" style="height:20px;font-size:12px;line-height:20px;${i === tp ? `background:${C.gold}22;` : ''}border-right:1px solid ${C.edge}55">${ms ? EVENT_ICON[ms.kind] : ''}</td>`;
  const at = clock(Math.round(m.turningPointTick / TICK_RATE));
  const lane = (row: (ReplayMilestone | undefined)[], color: string) => `<tr><td width="4" style="background:${color}"></td>${Array.from({ length: COLS }, (_, i) => cell(row[i], i)).join('')}</tr>`;
  return `<table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${C.edge};border-radius:4px;background:${C.bg};margin:10px 0 4px">${lane(lanes[0]!, C.you)}${lane(lanes[1]!, C.loss)}</table>
<table width="100%" cellpadding="0" cellspacing="0" style="${MONO};font-size:10px;color:${C.muted}"><tr>${tp > COLS - 4 ? `<td align="right" style="color:${C.gold};white-space:nowrap">⚡ ${at}</td>` : `<td width="${Math.round((tp / COLS) * 100)}%"></td><td style="color:${C.gold};white-space:nowrap">⚡ ${at}</td>`}</tr></table>`;
}

export function digest(handle: string, matches: LedgerMatch[], site: string, unsub: string): { subject: string; text: string; html: string } {
  const rows = matches.map((m) => {
    const me = (m.challenger.handle === handle ? 0 : 1) as 0 | 1;
    const [mine, theirs] = me === 0 ? [m.challenger, m.defender] : [m.defender, m.challenger];
    const res = m.winner === -1 ? 'draw' : m.winner === me ? 'win' : 'loss';
    const elo = (me === 0 ? m.eloDelta : -m.eloDelta) || 0;
    return { m, me, mine, theirs, res, elo, watch: `${site}/?replay=${encodeURIComponent(m.id)}` } as const;
  });
  const count = (r: string) => rows.filter((x) => x.res === r).length;
  const [w, l, d] = [count('win'), count('loss'), count('draw')];
  const net = rows.reduce((a, r) => a + r.elo, 0);
  const sign = (n: number) => `${n >= 0 ? '+' : ''}${n}`;
  const bot = (s: Side) => s.name.replace(/ \(.*\)$/, '');
  const subject = `⚔️ ${w}W ${l}L${d ? ` ${d}D` : ''} · ${sign(net)} Elo`;
  const text = [
    `${w} wins, ${l} losses, ${d} draws (${sign(net)} Elo)`,
    '',
    ...rows.map((r) => `${r.res === 'win' ? '🏆' : r.res === 'loss' ? '💀' : '🤝'} ${bot(r.mine)} vs ${bot(r.theirs)} @${r.theirs.handle} ${clock(r.m.durationSec)} ${sign(r.elo)}\n  ▶ ${r.watch}`),
    '',
    `Unsubscribe: ${unsub}`,
  ].join('\n');

  const tile = (n: number | string, label: string, color: string) =>
    `<td align="center" style="padding:10px 4px;background:${C.panel};border:1px solid ${C.edge};border-top:3px solid ${color}"><div style="${MONO};font-size:28px;font-weight:700;color:${color}">${n}</div><div style="font-size:10px;letter-spacing:2px;color:${C.muted}">${label}</div></td>`;
  const banner = { win: ['VICTORY', C.win, '🏆'], loss: ['DEFEAT', C.loss, '💀'], draw: ['DRAW', C.draw, '🤝'] } as const;
  const card = (r: (typeof rows)[number]) => {
    const [label, color, icon] = banner[r.res];
    return `<tr><td style="padding:0 0 12px">
<table width="100%" cellpadding="0" cellspacing="0" style="background:${C.panel};border:1px solid ${C.edge};border-left:4px solid ${color};border-radius:4px"><tr><td style="padding:12px 14px">
<table width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="font-size:11px;font-weight:700;letter-spacing:3px;color:${color}">${icon} ${label}</td>
<td align="right" style="${MONO};font-size:12px;color:${C.muted}">⏱️ ${clock(r.m.durationSec)} &nbsp; <span style="color:${r.elo >= 0 ? C.win : C.loss};font-weight:700">${sign(r.elo)}</span></td>
</tr></table>
<div style="margin-top:8px;font-size:16px;color:${C.text}"><span style="font-size:20px">${RACE_ICON[r.mine.race] ?? '⚔️'}</span> <b>${esc(bot(r.mine))}</b> <span style="color:${C.muted};font-size:12px">&nbsp;vs&nbsp;</span> <span style="font-size:20px">${RACE_ICON[r.theirs.race] ?? '⚔️'}</span> <b>${esc(bot(r.theirs))}</b> <span style="color:${C.muted};font-size:12px">@${esc(r.theirs.handle)}</span></div>
${timeline(r.m, r.me)}
<a href="${r.watch}" style="display:inline-block;margin-top:8px;padding:7px 16px;background:${C.gold};color:#1a1204;font-weight:700;font-size:12px;letter-spacing:2px;text-decoration:none;border-radius:3px">▶ WATCH</a>
</td></tr></table>
</td></tr>`;
  };
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:${C.bg}">
<table width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg};${FONT};color:${C.text}"><tr><td align="center" style="padding:24px 12px">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">
<tr><td style="padding:0 0 16px"><table width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="font-size:22px;font-weight:800;letter-spacing:4px;color:${C.text}">⚔️ SLOP WAR</td>
<td align="right" style="font-size:11px;letter-spacing:3px;color:${C.muted}">BATTLE REPORT</td>
</tr></table></td></tr>
<tr><td style="padding:0 0 16px"><table width="100%" cellpadding="0" cellspacing="6"><tr>${tile(w, 'WINS', C.win)}${tile(l, 'LOSSES', C.loss)}${tile(d, 'DRAWS', C.draw)}${tile(sign(net), 'ELO', net >= 0 ? C.gold : C.loss)}</tr></table></td></tr>
${rows.map(card).join('\n')}
<tr><td style="padding:4px 0 0;font-size:11px;color:${C.muted}"><span style="color:${C.you}">▍</span>you &nbsp; <span style="color:${C.loss}">▍</span>them &nbsp; 🏠 expand &nbsp; 🔬 tech &nbsp; ⚔️ battle &nbsp; 🔥 base lost &nbsp; 💀 defeated &nbsp; <span style="color:${C.gold}">⚡</span> decisive</td></tr>
<tr><td align="center" style="padding:20px 0 0;font-size:11px"><a href="${site}" style="color:${C.muted};text-decoration:none">slop-war.com</a> &nbsp;·&nbsp; <a href="${unsub}" style="color:${C.muted}">Unsubscribe</a></td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}

export async function sendDigests(matches: LedgerMatch[], env: { api: string; secret: string; resendKey: string; from: string; site: string }): Promise<void> {
  const by = new Map<string, LedgerMatch[]>();
  for (const m of matches) for (const h of new Set([m.challenger.handle, m.defender.handle])) by.set(h, [...(by.get(h) ?? []), m]);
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
