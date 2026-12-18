// Arena API client (talks to services/api Lambda), public ledger reader (GitHub ledger
// branch), the house bots, and a local instant-match simulator for any published bots.

import { MATCH_MINUTES, TICK_RATE } from '@slopwar/engine/constants.ts';
import { RACES, RACE_IDS } from '@slopwar/engine/data/index.ts';
import type { RaceId } from '@slopwar/engine/data/types.ts';
import { MAPS, loadMap } from '@slopwar/engine/map/maps.ts';
import type { PlayerSetup } from '@slopwar/engine/player.ts';
import { BOT_COLORS, HOUSE_OWNER, catalogRef, formatRef, type BotCatalogEntry, type BotColor } from '@slopwar/api';
import { houseBots, setPublishedBots, startGame } from './content.ts';
import {
  TranscriptRecorder,
  makeReplay,
  parseReplay,
  type ReplayFile,
  type ReplayMilestone,
} from '@slopwar/engine/replay.ts';

const AUTH_KEY = 'slop-war:auth';
const LOCAL_MATCHES_KEY = 'slop-war:arena-matches';
const PENDING_KEY = 'slop-war:pending-takeover';

const DEFAULT_LEDGER = 'https://raw.githubusercontent.com/mister-teddy/slop-war/ledger';

export interface AuthSession {
  token: string;
  handle: string;
}

export interface AccountProfile {
  handle: string;
  email: string;
  email_verified: boolean;
  digest_pref: 'daily' | 'off';
  github_linked: boolean;
  has_password: boolean;
  created_at: string;
}

export interface ArenaBot {
  /** e.g. "bots/rush/v1" */
  entry: string;
  /** pinned `owner/id@version`, how a game loads it */
  ref: string;
  id: string;
  name: string;
  owner: string;
  /** null: plays any race */
  race: RaceId | null;
  /** one line (BOT_DESC_MAX) */
  desc: string;
  /** unit drawn as its face: a unit key of its race, or `race:unit` for a bot that plays any race */
  avatar?: string;
  color?: BotColor;
  elo: number;
  wins: number;
  losses: number;
  /** a house bot by @mister-teddy */
  builtin?: boolean;
  version?: number;
}

/** Rating every bot starts from. */
export const START_ELO = 1200;
const isBotColor = (c: unknown): c is BotColor => BOT_COLORS.includes(c as BotColor);

export interface ArenaMatch {
  id: string;
  date: string;
  map: string;
  durationSec: number;
  challenger: { handle: string; entry: string; name: string; race: RaceId };
  defender: { handle: string; entry: string; name: string; race: RaceId };
  /** 0 = challenger won, 1 = defender won, -1 = draw */
  winner: number;
  eloDelta?: number;
  summary: string;
  milestones: ReplayMilestone[];
  turningPointTick?: number;
  /** Public URL to replay JSON (GitHub Release asset) */
  replayUrl?: string;
  /** Inline replay for locally simulated instant matches */
  localReplay?: ReplayFile;
  /** 'official' (from ledger) or 'instant' (simulated locally) or 'queued' */
  source: 'official' | 'instant' | 'queued';
}

export interface PendingTakeover {
  replayRef: string;
  tick: number;
  seat?: number;
}

/** The house bots, as Arena entries (unrated until the ledger has their results). */
export function builtinArenaBots(): ArenaBot[] {
  return houseBots().map((b) => {
    return {
      id: b.id,
      entry: `bots/${b.id}/v${b.version}`,
      ref: catalogRef(HOUSE_OWNER, b),
      name: b.name,
      owner: HOUSE_OWNER,
      version: b.version,
      race: b.race && RACES[b.race] ? (b.race as RaceId) : null,
      desc: b.desc ?? '',
      ...(b.avatar ? { avatar: b.avatar } : {}),
      ...(b.color ? { color: b.color } : {}),
      elo: START_ELO,
      wins: 0,
      losses: 0,
      builtin: true,
    };
  });
}

// ------------------------------------------------------------------ auth storage

export function loadAuth(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (parsed.token && parsed.handle) return { token: parsed.token, handle: parsed.handle };
  } catch {
    // ignore storage errors
  }
  return null;
}

export function saveAuth(s: AuthSession | null): void {
  try {
    if (s) localStorage.setItem(AUTH_KEY, JSON.stringify(s));
    else localStorage.removeItem(AUTH_KEY);
  } catch {
    // ignore
  }
}

export function savePendingTakeover(p: PendingTakeover | null): void {
  try {
    if (p) sessionStorage.setItem(PENDING_KEY, JSON.stringify(p));
    else sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // ignore
  }
}

export function consumePendingTakeover(): PendingTakeover | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(PENDING_KEY);
    return JSON.parse(raw) as PendingTakeover;
  } catch {
    return null;
  }
}

/**
 * Parse `#auth=<jwt>&handle=<h>` or `#auth_error=<msg>` returned by GitHub OAuth,
 * plus `?verified=1|0` from the email confirmation redirect. Cleans the URL cleanly.
 */
export function consumeUrlAuthCallbacks(): {
  signedIn?: AuthSession;
  authError?: string;
  verified?: boolean;
} {
  const out: { signedIn?: AuthSession; authError?: string; verified?: boolean } = {};
  if (location.hash.startsWith('#auth=') || location.hash.startsWith('#auth_error=')) {
    const params = new URLSearchParams(location.hash.slice(1));
    const token = params.get('auth');
    const handle = params.get('handle');
    const err = params.get('auth_error');
    if (token && handle) {
      out.signedIn = { token, handle };
      saveAuth(out.signedIn);
    } else if (err) {
      out.authError = err.replace(/\+/g, ' ');
    }
    history.replaceState(null, '', location.pathname + location.search);
  }
  const q = new URLSearchParams(location.search);
  if (q.has('verified')) {
    out.verified = q.get('verified') === '1';
    q.delete('verified');
    const next = q.toString();
    history.replaceState(null, '', location.pathname + (next ? `?${next}` : ''));
  }
  return out;
}

// ------------------------------------------------------------------ local match store

export function loadLocalMatches(): ArenaMatch[] {
  try {
    const raw = localStorage.getItem(LOCAL_MATCHES_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? (arr as ArenaMatch[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalMatch(m: ArenaMatch): void {
  const list = loadLocalMatches().filter((x) => x.id !== m.id);
  list.unshift(m);
  // keep local storage compact (at most 10 full replays)
  const trimmed = list.slice(0, 10);
  try {
    localStorage.setItem(LOCAL_MATCHES_KEY, JSON.stringify(trimmed));
  } catch {
    // if storage quota is tight, keep only the latest 3
    try {
      localStorage.setItem(LOCAL_MATCHES_KEY, JSON.stringify(trimmed.slice(0, 3)));
    } catch {
      // ignore
    }
  }
}

// ------------------------------------------------------------------ API client

export function resolveApiUrl(settingsApiUrl?: string): string {
  const envUrl = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_URL ?? '';
  return (settingsApiUrl || envUrl || '').trim().replace(/\/+$/, '');
}

export function resolveLedgerUrl(): string {
  const envUrl = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_LEDGER_URL ?? '';
  return (envUrl || DEFAULT_LEDGER).trim().replace(/\/+$/, '');
}

export class ArenaClient {
  private getApiUrl: () => string;
  session: AuthSession | null;
  profile: AccountProfile | null = null;
  private ledgerCache: { at: number; bots: ArenaBot[]; matches: ArenaMatch[] } | null = null;

  constructor(getApiUrl: () => string) {
    this.getApiUrl = getApiUrl;
    this.session = loadAuth();
  }

  get apiUrl(): string {
    return this.getApiUrl();
  }

  get configured(): boolean {
    return this.apiUrl.length > 0;
  }

  setSession(s: AuthSession | null): void {
    this.session = s;
    if (!s) this.profile = null;
    saveAuth(s);
  }

  logout(): void {
    this.setSession(null);
  }

  private async gql<T>(
    query: string,
    variables: Record<string, unknown> = {},
    auth = false,
  ): Promise<T> {
    const base = this.apiUrl;
    if (!base) throw new Error('No Arena server in this build (set VITE_API_URL or open with ?api=).');
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (auth) {
      if (!this.session) throw new Error('Please sign in first.');
      headers['Authorization'] = `Bearer ${this.session.token}`;
    }
    const res = await fetch(`${base}/graphql`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query, variables }),
    });
    const text = await res.text();
    let payload: { data?: T; errors?: { message: string; extensions?: { code?: string } }[] } = {};
    try {
      payload = text ? (JSON.parse(text) as typeof payload) : {};
    } catch {
      throw new Error(text || `GraphQL request failed (${res.status})`);
    }
    if (!res.ok) {
      if (res.status === 401 && auth) this.logout();
      throw new Error(payload.errors?.[0]?.message || `Request failed (${res.status})`);
    }
    if (payload.errors?.length) {
      const err = payload.errors[0]!;
      if (err.extensions?.code === 'UNAUTHORIZED' && auth) this.logout();
      throw new Error(err.message);
    }
    if (!payload.data) throw new Error('Empty GraphQL response');
    return payload.data;
  }

  private mapProfile(raw: {
    handle: string;
    email: string;
    emailVerified: boolean;
    digestPref: 'DAILY' | 'OFF';
    githubLinked: boolean;
    hasPassword: boolean;
    createdAt: string;
  }): AccountProfile {
    return {
      handle: raw.handle,
      email: raw.email,
      email_verified: raw.emailVerified,
      digest_pref: raw.digestPref === 'OFF' ? 'off' : 'daily',
      github_linked: raw.githubLinked,
      has_password: raw.hasPassword,
      created_at: raw.createdAt,
    };
  }

  async register(handle: string, email: string, password: string): Promise<AuthSession> {
    const data = await this.gql<{ register: AuthSession }>(
      `mutation Register($handle: String!, $email: String!, $password: String!) {
        register(handle: $handle, email: $email, password: $password) { token handle }
      }`,
      { handle, email, password },
    );
    this.setSession(data.register);
    await this.refreshProfile().catch(() => {});
    return data.register;
  }

  async login(login: string, password: string): Promise<AuthSession> {
    const data = await this.gql<{ login: AuthSession }>(
      `mutation Login($login: String!, $password: String!) {
        login(login: $login, password: $password) { token handle }
      }`,
      { login, password },
    );
    this.setSession(data.login);
    await this.refreshProfile().catch(() => {});
    return data.login;
  }

  githubAuthUrl(): string | null {
    return this.apiUrl ? `${this.apiUrl}/auth/github` : null;
  }

  async refreshProfile(): Promise<AccountProfile | null> {
    if (!this.session || !this.configured) return null;
    try {
      const data = await this.gql<{
        me: {
          handle: string;
          email: string;
          emailVerified: boolean;
          digestPref: 'DAILY' | 'OFF';
          githubLinked: boolean;
          hasPassword: boolean;
          createdAt: string;
        };
      }>(
        `query Me {
          me { handle email emailVerified digestPref githubLinked hasPassword createdAt }
        }`,
        {},
        true,
      );
      this.profile = this.mapProfile(data.me);
      return this.profile;
    } catch {
      return this.profile;
    }
  }

  async setDigestPref(pref: 'daily' | 'off'): Promise<AccountProfile> {
    const data = await this.gql<{
      updateMe: {
        handle: string;
        email: string;
        emailVerified: boolean;
        digestPref: 'DAILY' | 'OFF';
        githubLinked: boolean;
        hasPassword: boolean;
        createdAt: string;
      };
    }>(
      `mutation UpdateMe($digestPref: DigestPref!) {
        updateMe(digestPref: $digestPref) { handle email emailVerified digestPref githubLinked hasPassword createdAt }
      }`,
      { digestPref: pref === 'off' ? 'OFF' : 'DAILY' },
      true,
    );
    this.profile = this.mapProfile(data.updateMe);
    return this.profile;
  }

  async publishCreation(req: {
    kind: 'race' | 'unit' | 'bot';
    id: string;
    content: string;
    format?: 'ts' | 'json';
    /** A bot's catalog strings; a race's name comes from its content. */
    entry?: Omit<BotCatalogEntry, 'id' | 'version'>;
  }): Promise<{ kind: string; id: string; version: number; branch: string; path: string; url: string }> {
    const data = await this.gql<{
      publishCreation: { kind: string; id: string; version: number; branch: string; path: string; url: string };
    }>(
      `mutation PublishCreation($kind: CreationKind!, $id: String!, $content: String!, $format: ContentFormat!, $entry: JSON) {
        publishCreation(kind: $kind, id: $id, content: $content, format: $format, entry: $entry) {
          kind id version branch path url
        }
      }`,
      {
        kind: req.kind.toUpperCase(),
        id: req.id,
        content: req.content,
        format: (req.format ?? 'ts').toUpperCase(),
        entry: req.entry ?? null,
      },
      true,
    );
    return data.publishCreation;
  }

  async sendChallenge(req: {
    defender: string;
    entry: string;
    defender_entry: string;
    map?: string;
  }): Promise<{ id: string; created_at: string }> {
    const data = await this.gql<{ createChallenge: { id: string; createdAt: string } }>(
      `mutation CreateChallenge($defender: String!, $entry: String!, $defenderEntry: String!, $map: String) {
        createChallenge(defender: $defender, entry: $entry, defenderEntry: $defenderEntry, map: $map) {
          id createdAt
        }
      }`,
      {
        defender: req.defender,
        entry: req.entry,
        defenderEntry: req.defender_entry,
        map: req.map ?? null,
      },
      true,
    );
    return { id: data.createChallenge.id, created_at: data.createChallenge.createdAt };
  }

  /** Fetch public registry + match history from GitHub ledger, merged with built-in bots & local sims. */
  async fetchArena(force = false): Promise<{ bots: ArenaBot[]; matches: ArenaMatch[]; ledgerOnline: boolean }> {
    let remoteBots: ArenaBot[] = [];
    let remoteMatches: ArenaMatch[] = [];
    let ledgerOnline = false;

    if (!force && this.ledgerCache && Date.now() - this.ledgerCache.at < 60_000) {
      remoteBots = this.ledgerCache.bots;
      remoteMatches = this.ledgerCache.matches;
      ledgerOnline = remoteBots.length > 0 || remoteMatches.length > 0;
    } else {
      const base = resolveLedgerUrl();
      const [regRes, matchRes] = await Promise.allSettled([
        fetch(`${base}/registry.json`, { cache: 'no-cache' }),
        fetch(`${base}/matches/index.json`, { cache: 'no-cache' }),
      ]);
      if (regRes.status === 'fulfilled' && regRes.value.ok) {
        try {
          const json = (await regRes.value.json()) as { bots?: unknown[] } | unknown[];
          const rawList = Array.isArray(json) ? json : Array.isArray(json.bots) ? json.bots : [];
          remoteBots = rawList
            .map(normalizeRemoteBot)
            .filter((b): b is ArenaBot => !!b);
          ledgerOnline = true;
        } catch {
          // ignore malformed registry
        }
      }
      if (matchRes.status === 'fulfilled' && matchRes.value.ok) {
        try {
          const json = (await matchRes.value.json()) as { matches?: unknown[] } | unknown[];
          const rawList = Array.isArray(json) ? json : Array.isArray(json.matches) ? json.matches : [];
          remoteMatches = rawList
            .map(normalizeRemoteMatch)
            .filter((m): m is ArenaMatch => !!m);
          ledgerOnline = true;
        } catch {
          // ignore malformed match index
        }
      }
      this.ledgerCache = { at: Date.now(), bots: remoteBots, matches: remoteMatches };
    }

    // Ledger bots, plus built-in bots (ledger results win, the built-in flag stays)
    const bots = remoteBots.map((b) => {
      const local = b.owner === HOUSE_OWNER ? builtinArenaBots().find((x) => x.id === b.id) : undefined;
      return local ? { ...local, elo: b.elo, wins: b.wins, losses: b.losses } : b;
    });
    for (const bb of builtinArenaBots()) if (!bots.some((b) => b.builtin && b.id === bb.id)) bots.push(bb);
    bots.sort((a, b) => b.elo - a.elo || a.name.localeCompare(b.name));
    setPublishedBots(bots.map((b) => ({ id: b.id, version: b.version ?? 1, name: b.name, desc: b.desc, ref: b.ref, owner: b.owner, ...(b.race ? { race: b.race } : {}), ...(b.avatar ? { avatar: b.avatar } : {}), ...(b.color ? { color: b.color } : {}) })));

    // Merge official remote matches + locally simulated instant matches
    const local = loadLocalMatches();
    const matchMap = new Map<string, ArenaMatch>();
    for (const m of remoteMatches) matchMap.set(m.id, m);
    for (const m of local) if (!matchMap.has(m.id)) matchMap.set(m.id, m);
    const matches = [...matchMap.values()].sort((a, b) => b.date.localeCompare(a.date));

    return { bots, matches, ledgerOnline };
  }

  /** Load a replay by direct URL, ledger match ID, or local match ID — works without login. */
  async fetchReplay(ref: string): Promise<ReplayFile> {
    const trimmed = ref.trim();
    // 1. Direct URL (e.g. GitHub Release asset link from daily Resend email)
    if (/^https?:\/\//i.test(trimmed)) {
      const res = await fetch(trimmed);
      if (!res.ok) throw new Error(`Could not fetch replay (${res.status})`);
      return parseReplay(await res.text());
    }
    // 2. Check local saved matches first
    const local = loadLocalMatches().find((m) => m.id === trimmed);
    if (local?.localReplay) return local.localReplay;
    if (local?.replayUrl) return this.fetchReplay(local.replayUrl);

    // 3. Look up in public ledger match index
    const { matches } = await this.fetchArena(true);
    const hit = matches.find((m) => m.id === trimmed);
    if (hit?.replayUrl) return this.fetchReplay(hit.replayUrl);

    // 4. Fallback: try ledger path directly
    const base = resolveLedgerUrl();
    const res = await fetch(`${base}/replays/${encodeURIComponent(trimmed)}.replay.json`);
    if (res.ok) return parseReplay(await res.text());
    throw new Error(`Replay "${trimmed}" was not found.`);
  }
}

function normalizeRemoteBot(raw: unknown): ArenaBot | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const owner = String(r.owner ?? r.handle ?? '').trim();
  const id = String(r.id ?? '').trim();
  const race = r.race ? (String(r.race) as RaceId) : null;
  if (!owner || !id || (race && !RACES[race])) return null;
  const version = typeof r.version === 'number' ? r.version : 1;
  const entry = String(r.entry ?? `bots/${id}/v${version}`);
  return {
    id,
    entry,
    ref: formatRef({ owner, id, version }),
    name: String(r.name ?? id),
    owner,
    race,
    desc: String(r.desc ?? ''),
    ...(typeof r.avatar === 'string' ? { avatar: r.avatar } : {}),
    ...(isBotColor(r.color) ? { color: r.color } : {}),
    elo: Number(r.elo ?? START_ELO),
    wins: Number(r.wins ?? 0),
    losses: Number(r.losses ?? 0),
    version,
  };
}

/** Seat name without the " (Race)" that ladder matches before Dec 2026 baked into it. */
const seatName = (v: unknown, fallback: string): string => String(v ?? fallback).replace(/ \([^)]*\)$/, '');

function normalizeRemoteMatch(raw: unknown): ArenaMatch | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = String(r.id ?? '').trim();
  if (!id) return null;
  const c = (r.challenger ?? {}) as Record<string, unknown>;
  const d = (r.defender ?? {}) as Record<string, unknown>;
  const cRace = (RACES[String(c.race)] ? String(c.race) : RACE_IDS[0]) as RaceId;
  const dRace = (RACES[String(d.race)] ? String(d.race) : RACE_IDS[1] ?? RACE_IDS[0]) as RaceId;
  return {
    id,
    date: String(r.date ?? r.created_at ?? new Date().toISOString()),
    map: String(r.map ?? MAPS[0].id),
    durationSec: Number(r.duration_sec ?? r.durationSec ?? 0),
    challenger: {
      handle: String(c.handle ?? r.challenger_handle ?? 'challenger'),
      entry: String(c.entry ?? r.challenger_entry ?? 'bots/default'),
      name: seatName(c.name ?? c.handle, 'Challenger'),
      race: cRace,
    },
    defender: {
      handle: String(d.handle ?? r.defender_handle ?? 'defender'),
      entry: String(d.entry ?? r.defender_entry ?? 'bots/default'),
      name: seatName(d.name ?? d.handle, 'Defender'),
      race: dRace,
    },
    winner: typeof r.winner === 'number' ? r.winner : -1,
    eloDelta: typeof r.elo_delta === 'number' ? r.elo_delta : typeof r.eloDelta === 'number' ? r.eloDelta : undefined,
    summary: String(r.summary ?? 'Arena match completed.'),
    milestones: Array.isArray(r.milestones) ? (r.milestones as ReplayMilestone[]) : [],
    turningPointTick: typeof r.turning_point_tick === 'number' ? r.turning_point_tick : typeof r.turningPointTick === 'number' ? r.turningPointTick : undefined,
    replayUrl: typeof r.replay_url === 'string' ? r.replay_url : typeof r.replayUrl === 'string' ? r.replayUrl : undefined,
    source: 'official',
  };
}

// ------------------------------------------------------------------ instant browser match sim

export interface InstantMatchOptions {
  challenger: { handle: string; name: string; entry: string; race: RaceId; bot: string };
  defender: { handle: string; name: string; entry: string; race: RaceId; bot: string };
  mapId: string;
  gameVersion: string;
  maxMinutes?: number;
  onProgress?: (fraction: number, elapsedSec: number) => void;
}

/**
 * Runs a real deterministic match between two published bots (loaded from their owners' branches)
 * in chunks so the UI remains responsive, returning an ArenaMatch complete with ReplayFile,
 * turning points, and transcript.
 */
export async function simulateInstantMatch(opts: InstantMatchOptions): Promise<ArenaMatch> {
  const seed = ((Math.random() * 0x7fffffff) | 0) || 42;
  const maxTicks = Math.floor((opts.maxMinutes ?? MATCH_MINUTES) * 60 * TICK_RATE);
  const setups: PlayerSetup[] = [
    { name: opts.challenger.name, race: opts.challenger.race, color: 1, team: 0, bot: opts.challenger.bot },
    { name: opts.defender.name, race: opts.defender.race, color: 0, team: 1, bot: opts.defender.bot },
  ];
  const g = await startGame({ map: loadMap(opts.mapId), players: setups, seed });
  const rec = new TranscriptRecorder();
  const chunk = 240;

  while (g.tick < maxTicks && !g.over) {
    const end = Math.min(maxTicks, g.tick + chunk);
    while (g.tick < end && !g.over) {
      g.step([]);
      rec.observe(g);
    }
    opts.onProgress?.(g.over ? 1 : g.tick / maxTicks, Math.floor(g.time));
    await new Promise<void>((r) => setTimeout(r, 0));
  }

  // If max time reached without knockout, decide winner by score (army kills + resources)
  let winner = g.winners.length === 1 ? g.winners[0]! : -1;
  if (winner < 0 && g.players.length === 2) {
    const score = (idx: number) => {
      const p = g.players[idx]!;
      return p.stats.unitsKilled * 60 + p.stats.buildingsKilled * 150 + p.stats.mineralsGathered + p.stats.gasGathered * 1.5;
    };
    const s0 = score(0);
    const s1 = score(1);
    if (s0 !== s1) winner = s0 > s1 ? 0 : 1;
  }

  const id = `sim-${Date.now().toString(36)}-${(seed & 0xffff).toString(36)}`;
  const tp = rec.turningPointTick(g.tick);
  const summary = rec.summary(g);
  for (const b of g.bots) b.driver.dispose();
  const replay = makeReplay(g, g.setups, [], opts.gameVersion, {
    meta: {
      matchId: id,
      challengerHandle: opts.challenger.handle,
      defenderHandle: opts.defender.handle,
      challengerEntry: opts.challenger.entry,
      defenderEntry: opts.defender.entry,
      turningPointTick: tp,
      summary,
    },
    milestones: rec.milestones,
  });

  const match: ArenaMatch = {
    id,
    date: replay.date,
    map: opts.mapId,
    durationSec: Math.floor(g.time),
    challenger: {
      handle: opts.challenger.handle,
      entry: opts.challenger.entry,
      name: opts.challenger.name,
      race: opts.challenger.race,
    },
    defender: {
      handle: opts.defender.handle,
      entry: opts.defender.entry,
      name: opts.defender.name,
      race: opts.defender.race,
    },
    winner,
    summary,
    milestones: rec.milestones,
    turningPointTick: tp,
    localReplay: replay,
    source: 'instant',
  };
  saveLocalMatch(match);
  return match;
}
