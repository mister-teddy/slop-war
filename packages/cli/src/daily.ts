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

export function digest(handle: string, matches: LedgerMatch[], site: string, unsub: string): { subject: string; text: string; html: string } {
  const rows = matches.map((m) => {
    const me = m.challenger.handle === handle ? 0 : 1;
    const [mine, theirs] = me === 0 ? [m.challenger, m.defender] : [m.defender, m.challenger];
    const mark = m.winner === -1 ? '🤝' : m.winner === me ? '🏆' : '💀';
    const elo = (me === 0 ? m.eloDelta : -m.eloDelta) || 0;
    const watch = `${site}/?replay=${encodeURIComponent(m.id)}`;
    const take = `${watch}&tick=${m.turningPointTick}&takeover`;
    return { mark, mine, theirs, elo, watch, take, len: clock(m.durationSec), summary: m.summary };
  });
  const wins = rows.filter((r) => r.mark === '🏆').length;
  const subject = `⚔ ${wins}/${rows.length} wins today`;
  const text = [
    ...rows.map((r) => `${r.mark} ${r.mine.name} vs ${r.theirs.name} (@${r.theirs.handle}) ${r.len} ${r.elo >= 0 ? '+' : ''}${r.elo}\n  ▶ ${r.watch}\n  🎮 ${r.take}`),
    '',
    `Unsubscribe: ${unsub}`,
  ].join('\n');
  const html = `<div style="font-family:system-ui,sans-serif">${rows
    .map(
      (r) => `<p style="margin:0 0 14px"><b>${r.mark} ${esc(r.mine.name)}</b> vs ${esc(r.theirs.name)} <span style="color:#888">@${esc(r.theirs.handle)} · ${r.len} · ${r.elo >= 0 ? '+' : ''}${r.elo}</span><br>
<span style="color:#666">${esc(r.summary)}</span><br>
<a href="${r.watch}">▶ Watch</a> &nbsp; <a href="${r.take}">🎮 Take Control</a></p>`,
    )
    .join('')}<p style="color:#999;font-size:12px"><a href="${unsub}" style="color:#999">Unsubscribe</a></p></div>`;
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
