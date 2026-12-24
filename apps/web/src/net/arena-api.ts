// Arena API client (talks to services/api Lambda), public ledger reader (GitHub ledger
// branch), the house bots, and the browser run of a ranked match the daily job will play.

import { MATCH_MINUTES, TICK_RATE } from '@slopwar/engine/constants.ts';
import { RACES } from '@slopwar/engine/data/index.ts';
import { START_ELO, contentKey, formatRef, type BotCatalogEntry, type Rating } from '@slopwar/api';
import { BUILD } from './builds.ts';
import { accountBots, botInfo, branchNow, ownContent, setPublishedBots, type PlayableBot } from './content.ts';
import { REPLAY_VERSION, matchSeed, parseReplay, sidesOf, type LedgerMatch, type QueuedMatch, type ReplayFile } from '@slopwar/engine/replay.ts';

const AUTH_KEY = 'slop-war:auth';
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

export interface ArenaBot extends PlayableBot, Rating {}

/** A match in History. Without a `winner` it waits for the daily job. */
export type ArenaMatch = Pick<LedgerMatch, 'id' | 'kind' | 'date' | 'map' | 'players'> & Partial<LedgerMatch>;

interface Arena {
  at: number;
  bots: ArenaBot[];
  matches: ArenaMatch[];
}

/** Waiting matches History lists: each is a file to read. */
const MAX_WAITING = 20;

export interface PendingTakeover {
  replayRef: string;
  tick: number;
  units?: number[];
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

// ------------------------------------------------------------------ API client

export function resolveApiUrl(settingsApiUrl?: string): string {
  const envUrl = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_URL ?? '';
  return (settingsApiUrl || envUrl || '').trim().replace(/\/+$/, '');
}

export function resolveLedgerUrl(): string {
  const envUrl = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_LEDGER_URL ?? '';
  return (envUrl || DEFAULT_LEDGER).trim().replace(/\/+$/, '');
}

async function readLedger<T>(file: string): Promise<T | null> {
  try {
    const res = await fetch(`${resolveLedgerUrl()}/${file}`, { cache: 'no-cache' });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}
const readQueued = (id: string): Promise<QueuedMatch | null> => readLedger(`queue/matches/${encodeURIComponent(id)}.json`);

const QUEUE_KEY = 'slopwar.queue';
const lastQueue = (): string[] => JSON.parse(sessionStorage.getItem(QUEUE_KEY) ?? '[]') as string[];
const keepQueue = (ids: string[]): void => sessionStorage.setItem(QUEUE_KEY, JSON.stringify(ids));

/** Ids of the matches the daily job has yet to play. Once GitHub has answered its 60 times this hour, the last list it gave has to do. */
async function readQueue(): Promise<string[]> {
  const res = await branchNow('ledger', 'queue/matches').catch(() => null);
  if (res?.ok) keepQueue(((await res.json()) as { name: string }[]).map((f) => f.name.replace('.json', '')));
  // git keeps no empty folder
  else if (res?.status === 404) keepQueue([]);
  return lastQueue();
}

/** When a match was queued: its id is a ULID, which starts with the time. */
const queuedAt = (id: string): string => new Date([...id.slice(0, 10)].reduce((t, c) => t * 32 + '0123456789ABCDEFGHJKMNPQRSTVWXYZ'.indexOf(c), 0)).toISOString();

/** Seats under the name their bot has today: a match keeps the one it was played under. */
const nameBots = <T extends { bot?: string | null; name: string }>(seats: T[]): T[] => seats.map((s) => ({ ...s, name: botInfo(s.bot)?.name ?? s.name }));

export class ArenaClient {
  private getApiUrl: () => string;
  session: AuthSession | null;
  profile: AccountProfile | null = null;
  /** Until what it shows changes: signing in, publishing or queueing a match clears it. */
  private arena: Arena | null = null;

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
    this.arena = null;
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
    this.arena = null;
    return data.publishCreation;
  }

  /** Queues a match for the daily job; History lists it from now on. Returns its id. */
  async submitMatch(game: QueuedMatch): Promise<string> {
    const { kind, by: _, ...rest } = game;
    const data = await this.gql<{ submitMatch: string }>(
      `mutation SubmitMatch($kind: MatchKind!, $game: JSON!) { submitMatch(kind: $kind, game: $game) }`,
      { kind: kind.toUpperCase(), game: rest },
      true,
    );
    this.arena = null;
    keepQueue([...lastQueue(), data.submitMatch]);
    return data.submitMatch;
  }

  /** The ladder and the match history, from the ledger: with your bots before the job rates them, and the matches it has yet to play. */
  async fetchArena(force = false): Promise<Arena> {
    if (!force && this.arena && Date.now() - this.arena.at < 60_000) return this.arena;
    const me = this.session?.handle;
    const [registry, index, queue, own] = await Promise.all([
      readLedger<{ bots: Rating[] }>('registry.json'),
      readLedger<{ matches: LedgerMatch[] }>('matches/index.json'),
      readQueue(),
      me ? ownContent(me).then((c) => c.bots.map((b) => ({ ...b, owner: me })), () => []) : [],
    ]);
    const ladder = new Map((registry?.bots ?? []).map((b) => [contentKey(b), b]));
    for (const b of [...accountBots(), ...own]) {
      const { elo = START_ELO, wins = 0, losses = 0 } = ladder.get(contentKey(b)) ?? {};
      ladder.set(contentKey(b), { ...b, elo, wins, losses });
    }
    const bots = [...ladder.values()].filter((b) => !b.race || RACES[b.race]).map((b) => ({ ...b, ref: formatRef(b) }));
    bots.sort((a, b) => b.elo - a.elo || a.name.localeCompare(b.name));
    setPublishedBots(bots);
    const played = index?.matches ?? [];
    const waiting = queue.filter((id) => !played.some((m) => m.id === id)).slice(-MAX_WAITING).reverse().map(async (id): Promise<ArenaMatch | null> => {
      const q = await readQueued(id);
      return q && { id, kind: q.kind, date: queuedAt(id), map: q.map, players: sidesOf(q) };
    });
    const matches = [...(await Promise.all(waiting)).filter((m) => !!m), ...played].map((m) => ({ ...m, players: nameBots(m.players) }));
    this.arena = { at: Date.now(), bots, matches };
    return this.arena;
  }

  /** Load a replay by direct URL or ledger match ID, played or waiting; works without login. */
  async fetchReplay(ref: string): Promise<ReplayFile> {
    const id = ref.trim();
    const url = /^https?:\/\//i.test(id) ? id : `${resolveLedgerUrl()}/replays/${encodeURIComponent(id)}.replay.json`;
    const res = await fetch(url);
    const waiting = res.ok || url === id ? null : await readQueued(id);
    if (!res.ok && !waiting) throw new Error(`Replay "${ref}" was not found (${res.status})`);
    const replay = waiting ? queuedReplay(id, waiting) : parseReplay(await res.text());
    return { ...replay, players: nameBots(replay.players) };
  }
}

/** A match the daily job has yet to play. A ranked one is seeded from its id, so watching it shows the result it will have. */
export const queuedReplay = (id: string, q: QueuedMatch): ReplayFile => ({
  format: 'slop-wars-replay',
  version: REPLAY_VERSION,
  gameVersion: BUILD,
  date: queuedAt(id),
  map: q.map,
  players: q.players,
  ...(q.kind === 'ranked' ? { seed: matchSeed(id), log: [], ticks: MATCH_MINUTES * 60 * TICK_RATE } : { seed: q.seed, log: q.log, ticks: q.ticks }),
  ...(q.kind === 'timeline' ? { takeovers: q.takeovers } : {}),
  winners: [],
  meta: { matchId: id },
});
