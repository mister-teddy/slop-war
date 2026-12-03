// Multiplayer Arena: browse & challenge community bots (and House Bots), view match history
// (sent / received), configure end-of-day battle digest emails, open replays without login,
// jump into login-gated Take Control, and copy match reports to improve bots.

import { DEFS, RACES, RACE_IDS, unitDefsFor } from '@slopwar/engine/data/index.ts';
import type { RaceId } from '@slopwar/engine/data/types.ts';
import { MAPS } from '@slopwar/engine/map/maps.ts';
import type { AIDifficulty } from '@slopwar/engine/player.ts';
import { formatBattleReport, parseReplay, type ReplayFile } from '@slopwar/engine/replay.ts';
import type { Game } from '@slopwar/engine/game.ts';
import {
  simulateInstantMatch,
  type ArenaBot,
  type ArenaMatch,
} from '../net/arena-api.ts';
import type { App } from './app.ts';
import { VERSION } from './app.ts';
import { openAuthModal } from './auth.ts';
import { openMultiplayer as openLiveLobby } from './lobby.ts';
import { h, mapPreview, select } from './ui.ts';

export type ArenaTab = 'bots' | 'history' | 'account';
type HistoryFilter = 'all' | 'sent' | 'received' | 'instant';

function fmtDur(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = String(Math.floor(sec % 60)).padStart(2, '0');
  return `${m}:${s}`;
}

function fmtDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso.slice(0, 10);
  }
}

export function createArenaScreen(app: App, initialTab: ArenaTab = 'bots'): HTMLElement {
  let tab: ArenaTab = initialTab;
  let bots: ArenaBot[] = [];
  let matches: ArenaMatch[] = [];
  let loading = true;
  let ledgerOnline = false;
  let raceFilter: RaceId | 'all' = 'all';
  let search = '';
  let historyFilter: HistoryFilter = 'all';
  let toastMsg: { text: string; kind: 'ok' | 'err' } | null = null;
  let expandedMatchId: string | null = null;

  const root = h('div', { class: 'screen arena-screen' });

  const posterIcon = (race: RaceId, color = 1) => {
    const r = RACES[race];
    const poster = unitDefsFor(race).find((d) => d.trainable && !d.worker && d.weapons) ?? DEFS[r.worker]!;
    return app.iconCanvas(poster, color, 88);
  };

  const showToast = (text: string, kind: 'ok' | 'err' = 'ok') => {
    toastMsg = { text, kind };
    render();
    window.setTimeout(() => {
      if (toastMsg?.text === text) {
        toastMsg = null;
        render();
      }
    }, 5500);
  };

  const refresh = async (force = false) => {
    loading = true;
    render();
    const [data] = await Promise.all([
      app.arena.fetchArena(force),
      app.arena.session ? app.arena.refreshProfile() : Promise.resolve(null),
    ]);
    bots = data.bots;
    matches = data.matches;
    ledgerOnline = data.ledgerOnline;
    loading = false;
    render();
  };

  // ------------------------------------------------------------------ challenge modal

  const openChallengeModal = (target: ArenaBot) => {
    const myHandle = app.arena.session?.handle;
    const myBots = myHandle ? bots.filter((b) => b.owner === myHandle) : [];
    let myEntry = myBots[0]?.entry ?? `races/${RACE_IDS[0]}`;
    let myRace: RaceId = myBots[0]?.race ?? (app.skirmish.slots[0]?.race !== 'random' ? (app.skirmish.slots[0]?.race as RaceId) : RACE_IDS[0]!);
    let myAi: AIDifficulty = 'hard';
    let mapId = MAPS[0]!.id;
    let busy = false;
    let simProgress = 0;
    let simSec = 0;
    let err = '';

    const overlay = h('div', { class: 'screen overlay modal-backdrop' });
    const close = () => {
      if (!busy) overlay.remove();
    };
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });

    const renderModal = () => {
      overlay.innerHTML = '';
      const info = MAPS.find((m) => m.id === mapId) ?? MAPS[0]!;
      const canAsync = !target.house;
      const loggedIn = !!app.arena.session;
      const verified = !!app.arena.profile?.email_verified;

      const sendAsync = async () => {
        if (!loggedIn) {
          overlay.remove();
          openAuthModal(app, {
            reason: `Sign in to send an official Arena challenge to @${target.owner}.`,
            onSuccess: () => {
              void refresh(true);
              openChallengeModal(target);
            },
          });
          return;
        }
        if (!app.arena.configured) {
          err = 'Arena API URL is not configured yet (set it in Settings). Use Instant Sim below to battle right now!';
          renderModal();
          return;
        }
        busy = true;
        err = '';
        renderModal();
        try {
          const entry = myBots.length ? myEntry : `races/${myRace}`;
          const res = await app.arena.sendChallenge({
            defender: target.owner,
            entry,
            defender_entry: target.entry,
            map: mapId,
          });
          app.audio.ui('complete');
          overlay.remove();
          showToast(
            `Challenge #${res.id.slice(-6)} queued vs @${target.owner}! They'll receive the battle report & replay link in their end-of-day email.`,
            'ok',
          );
          tab = 'history';
          void refresh(true);
        } catch (e) {
          busy = false;
          err = (e as Error).message;
          app.audio.ui('error');
          renderModal();
        }
      };

      const runInstant = async () => {
        busy = true;
        err = '';
        simProgress = 0.02;
        renderModal();
        try {
          const challengerHandle = myHandle ?? (app.settings.name || 'commander').toLowerCase().replace(/[^a-z0-9-]/g, '-');
          const challengerName = myBots.length
            ? (myBots.find((b) => b.entry === myEntry)?.name ?? `${challengerHandle}'s Bot`)
            : `${app.settings.name || 'Commander'} (${RACES[myRace].name})`;
          const match = await simulateInstantMatch({
            challenger: { handle: challengerHandle, name: challengerName, entry: `races/${myRace}`, race: myRace, ai: myAi },
            defender: { handle: target.owner, name: target.name, entry: target.entry, race: target.race, ai: target.ai },
            mapId,
            gameVersion: VERSION,
            onProgress: (f, sec) => {
              simProgress = f;
              simSec = sec;
              const bar = overlay.querySelector<HTMLElement>('.sim-bar-fill');
              const lbl = overlay.querySelector<HTMLElement>('.sim-bar-lbl');
              if (bar) bar.style.width = `${Math.round(f * 100)}%`;
              if (lbl) lbl.textContent = `Simulating battle… ${fmtDur(sec)} game time`;
            },
          });
          app.audio.ui('complete');
          overlay.remove();
          matches = [match, ...matches];
          tab = 'history';
          expandedMatchId = match.id;
          showToast(`Battle simulated (${fmtDur(match.durationSec)}): ${match.summary}`, 'ok');
          if (match.localReplay) {
            app.launchReplay(match.localReplay, match.id);
          }
        } catch (e) {
          busy = false;
          err = (e as Error).message;
          renderModal();
        }
      };

      const dialog = h(
        'div',
        { class: 'modal-box rts-bezel' },
        h(
          'div',
          { class: 'modal-head' },
          h('div', {}, h('div', { class: 'kicker' }, 'ISSUE CHALLENGE'), h('h2', {}, `vs ${target.name}`)),
          h('button', { type: 'button', class: 'qbtn', disabled: busy, onclick: close }, '✕'),
        ),
        h(
          'div',
          { class: 'vs-banner' },
          h(
            'div',
            { class: 'vs-side' },
            posterIcon(myRace, 1),
            h('div', {}, h('b', {}, myHandle ? `@${myHandle}` : app.settings.name || 'You'), h('div', { class: 'muted small' }, RACES[myRace].name)),
          ),
          h('div', { class: 'vs-mid' }, 'VS'),
          h(
            'div',
            { class: 'vs-side right' },
            h('div', {}, h('b', {}, target.name), h('div', { class: 'muted small' }, `@${target.owner} · ${RACES[target.race].name} · ${target.elo} Elo`)),
            posterIcon(target.race, 0),
          ),
        ),
        myBots.length
          ? h(
              'label',
              { class: 'field' },
              'Your Bot',
              select(
                myBots.map((b) => ({ value: b.entry, label: `${b.name} (${RACES[b.race].name})` })),
                myEntry,
                (v) => {
                  myEntry = v;
                  const found = myBots.find((b) => b.entry === v);
                  if (found) myRace = found.race;
                  renderModal();
                },
              ),
            )
          : h(
              'div',
              { class: 'row' },
              h(
                'label',
                { class: 'field' },
                'Your Race',
                select(
                  RACE_IDS.map((rid) => ({ value: rid, label: RACES[rid].name })),
                  myRace,
                  (v) => {
                    myRace = v as RaceId;
                    renderModal();
                  },
                ),
              ),
              h(
                'label',
                { class: 'field' },
                'Bot AI Preset',
                select(
                  [
                    { value: 'normal', label: 'Normal' },
                    { value: 'hard', label: 'Hard' },
                    { value: 'brutal', label: 'Brutal' },
                  ],
                  myAi,
                  (v) => (myAi = v as AIDifficulty),
                ),
              ),
            ),
        h(
          'div',
          { class: 'map-row' },
          mapPreview(mapId, 112),
          h(
            'div',
            { style: { flex: '1', display: 'flex', flexDirection: 'column', gap: '6px' } },
            h(
              'label',
              { class: 'field' },
              'Map',
              select(
                MAPS.map((m) => ({ value: m.id, label: m.name })),
                mapId,
                (v) => {
                  mapId = v;
                  renderModal();
                },
              ),
            ),
            h('div', { class: 'muted small' }, info.desc),
          ),
        ),
        busy && simProgress > 0
          ? h(
              'div',
              { class: 'sim-progress' },
              h('div', { class: 'sim-bar-lbl small' }, `Simulating battle… ${fmtDur(simSec)}`),
              h('div', { class: 'sim-bar' }, h('i', { class: 'sim-bar-fill', style: { width: `${Math.round(simProgress * 100)}%` } })),
            )
          : null,
        err ? h('div', { class: 'notice err' }, err) : null,
        canAsync
          ? h(
              'div',
              { class: 'notice info small' },
              loggedIn && !verified
                ? 'Verify your email first to queue ranked async challenges (instant sim works anytime).'
                : `Ranked challenges run in the next Arena batch and email @${target.owner} a daily battle report + replay link.`,
            )
          : h(
              'div',
              { class: 'notice info small' },
              'House Champion bot — simulate a live deterministic match right now, watch the replay, or take control mid-battle.',
            ),
        h(
          'div',
          { class: 'row', style: { marginTop: '4px' } },
          canAsync
            ? h(
                'button',
                { type: 'button', class: 'mbtn primary', disabled: busy, onclick: () => void sendAsync() },
                '⚔ Send Challenge',
              )
            : null,
          h(
            'button',
            { type: 'button', class: canAsync ? 'mbtn' : 'mbtn primary', disabled: busy, onclick: () => void runInstant() },
            busy ? 'Simulating…' : '▶ Simulate & Watch',
          ),
        ),
      );
      overlay.appendChild(dialog);
    };

    renderModal();
    app.root.appendChild(overlay);
  };

  // ------------------------------------------------------------------ watch & takeover helpers

  const openMatchReplay = async (m: ArenaMatch, takeoverAtTurningPoint = false) => {
    try {
      let rep: ReplayFile;
      if (m.localReplay) rep = m.localReplay;
      else if (m.replayUrl) rep = await app.arena.fetchReplay(m.replayUrl);
      else rep = await app.arena.fetchReplay(m.id);

      const ref = m.replayUrl ?? m.id;
      const tick = takeoverAtTurningPoint ? (m.turningPointTick ?? rep.meta?.turningPointTick ?? Math.floor(rep.ticks * 0.5)) : 0;
      app.launchReplay(rep, ref, { seekTick: tick, promptTakeover: takeoverAtTurningPoint });
    } catch (e) {
      showToast(`Could not load replay: ${(e as Error).message}`, 'err');
    }
  };

  // ------------------------------------------------------------------ tab renderers

  const renderBotsTab = (): HTMLElement => {
    const q = search.trim().toLowerCase();
    const filtered = bots.filter((b) => {
      if (raceFilter !== 'all' && b.race !== raceFilter) return false;
      if (q && !`${b.name} ${b.owner} ${b.tag} ${RACES[b.race].name}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const searchIn = h('input', {
      type: 'text',
      placeholder: 'Search bots or @commanders…',
      value: search,
      oninput: (e: Event) => {
        search = (e.target as HTMLInputElement).value;
        render();
      },
    }) as HTMLInputElement;

    const raceBar = h(
      'div',
      { class: 'arena-filters' },
      h(
        'button',
        { type: 'button', class: 'chip-btn' + (raceFilter === 'all' ? ' active' : ''), onclick: () => { raceFilter = 'all'; render(); } },
        'All Races',
      ),
      ...RACE_IDS.map((rid) =>
        h(
          'button',
          {
            type: 'button',
            class: 'chip-btn' + (raceFilter === rid ? ' active' : ''),
            onclick: () => {
              raceFilter = rid;
              render();
            },
          },
          RACES[rid].name,
        ),
      ),
    );

    const grid = h('div', { class: 'bot-grid' });
    if (loading) {
      grid.appendChild(h('div', { class: 'muted small' }, 'Scanning Arena ladder…'));
    } else if (!filtered.length) {
      grid.appendChild(h('div', { class: 'card muted small' }, 'No bots match that filter.'));
    } else {
      filtered.forEach((b, idx) => {
        const total = b.wins + b.losses;
        const wr = total ? Math.round((b.wins / total) * 100) : 0;
        const isMine = app.arena.session?.handle === b.owner;
        grid.appendChild(
          h(
            'article',
            { class: 'bot-card rts-bezel' + (isMine ? ' mine' : '') },
            h(
              'div',
              { class: 'bot-card-top' },
              h('div', { class: 'bot-rank' }, `#${idx + 1}`),
              h('div', { class: 'bot-avatar' }, posterIcon(b.race, idx % 6)),
              h(
                'div',
                { class: 'bot-meta' },
                h('div', { class: 'bot-name-row' }, h('b', {}, b.name), b.house ? h('span', { class: 'mchip accent' }, 'HOUSE') : null),
                h('div', { class: 'muted small' }, `@${b.owner} · ${RACES[b.race].name}`),
                h('div', { class: 'bot-tag' }, b.tag),
              ),
              h(
                'div',
                { class: 'bot-elo' },
                h('b', {}, String(b.elo)),
                h('small', { class: 'muted' }, `${b.wins}W-${b.losses}L (${wr}%)`),
              ),
            ),
            h(
              'div',
              { class: 'bot-actions' },
              h(
                'button',
                {
                  type: 'button',
                  class: 'mbtn primary compact',
                  onclick: () => {
                    app.audio.ui('click');
                    openChallengeModal(b);
                  },
                },
                isMine ? '▶ Spar Own Bot' : '⚔ Challenge',
              ),
              h(
                'button',
                {
                  type: 'button',
                  class: 'mbtn compact',
                  onclick: () => {
                    app.audio.ui('click');
                    app.manualScreen(false, undefined, b.race);
                  },
                },
                'Scout Race',
              ),
            ),
          ),
        );
      });
    }

    return h(
      'div',
      { class: 'arena-section' },
      h(
        'div',
        { class: 'arena-banner rts-bezel' },
        h(
          'div',
          {},
          h('div', { class: 'kicker' }, ledgerOnline ? 'ARENA LADDER ONLINE' : 'ARENA READY · HOUSE CHAMPIONS ACTIVE'),
          h('b', {}, 'Challenge any bot — watch replays directly without signing in'),
          h('div', { class: 'muted small' }, 'Defenders receive an end-of-day battle digest email with match outcomes, turning points & 1-click replay links.'),
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'mbtn compact',
            onclick: () => {
              app.audio.ui('click');
              openImproveBotModal(app);
            },
          },
          '🔧 Improve Bots (Soon)',
        ),
      ),
      h('div', { class: 'arena-bar' }, raceBar, h('div', { class: 'arena-search' }, searchIn)),
      grid,
    );
  };

  const renderHistoryTab = (): HTMLElement => {
    const me = app.arena.session?.handle;
    const filtered = matches.filter((m) => {
      if (historyFilter === 'sent') return me ? m.challenger.handle === me : m.source === 'instant';
      if (historyFilter === 'received') return me ? m.defender.handle === me : false;
      if (historyFilter === 'instant') return m.source === 'instant';
      return true;
    });

    const filterRow = h(
      'div',
      { class: 'arena-filters' },
      ...(
        [
          ['all', `All (${matches.length})`],
          ['sent', 'Challenged'],
          ['received', 'Challenged Me'],
          ['instant', 'Local Sims'],
        ] as [HistoryFilter, string][]
      ).map(([k, lbl]) =>
        h(
          'button',
          { type: 'button', class: 'chip-btn' + (historyFilter === k ? ' active' : ''), onclick: () => { historyFilter = k; render(); } },
          lbl,
        ),
      ),
    );

    const list = h('div', { class: 'match-list' });
    if (!filtered.length) {
      list.appendChild(
        h(
          'div',
          { class: 'card empty-box' },
          h('b', {}, 'No battles recorded here yet'),
          h('p', { class: 'muted small' }, 'Pick any bot on the Bots & Ladder tab to launch a challenge or run an instant match.'),
          h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => { tab = 'bots'; render(); } }, 'Browse Bots'),
        ),
      );
    } else {
      for (const m of filtered) {
        const isDef = me && m.defender.handle === me;
        const isChal = me && m.challenger.handle === me;
        const myWon = (isChal && m.winner === 0) || (isDef && m.winner === 1);
        const myLost = (isChal && m.winner === 1) || (isDef && m.winner === 0);
        const badgeText = myWon ? 'VICTORY' : myLost ? 'DEFEAT' : m.winner === 0 ? `${m.challenger.name} WON` : m.winner === 1 ? `${m.defender.name} WON` : 'DRAW';
        const badgeCls = myWon ? 'good' : myLost ? 'bad' : 'accent';
        const expanded = expandedMatchId === m.id;
        const mapName = MAPS.find((x) => x.id === m.map)?.name ?? m.map;
        const shareUrl = `${location.origin}${location.pathname}?replay=${encodeURIComponent(m.replayUrl ?? m.id)}`;

        list.appendChild(
          h(
            'article',
            { class: 'match-card rts-bezel' },
            h(
              'div',
              { class: 'match-head' },
              h('span', { class: `mchip ${badgeCls}` }, badgeText),
              h(
                'div',
                { class: 'match-pair' },
                h('b', {}, m.challenger.name),
                h('span', { class: 'muted small' }, `(${RACES[m.challenger.race]?.name ?? m.challenger.race})`),
                h('span', { class: 'vs-sep' }, 'vs'),
                h('b', {}, m.defender.name),
                h('span', { class: 'muted small' }, `(${RACES[m.defender.race]?.name ?? m.defender.race})`),
              ),
              h(
                'div',
                { class: 'match-info muted small' },
                `${mapName} · ${fmtDur(m.durationSec)} · ${fmtDate(m.date)}`,
                m.eloDelta !== undefined ? h('span', { class: 'elo-delta' }, ` ${m.eloDelta >= 0 ? '+' : ''}${m.eloDelta} Elo`) : null,
              ),
            ),
            h('div', { class: 'match-summary' }, m.summary),
            m.milestones.length
              ? h(
                  'div',
                  { class: 'match-transcript' },
                  ...(expanded ? m.milestones : m.milestones.slice(0, 3)).map((ms) =>
                    h(
                      'span',
                      { class: `ms-pill ${ms.kind}` },
                      h('code', {}, fmtDur(ms.time)),
                      ' ',
                      ms.text,
                    ),
                  ),
                  m.milestones.length > 3
                    ? h(
                        'button',
                        {
                          type: 'button',
                          class: 'chip-btn',
                          onclick: () => {
                            expandedMatchId = expanded ? null : m.id;
                            render();
                          },
                        },
                        expanded ? 'Less' : `+${m.milestones.length - 3} events`,
                      )
                    : null,
                )
              : null,
            h(
              'div',
              { class: 'match-actions' },
              h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => void openMatchReplay(m, false) }, '▶ Watch Replay'),
              h('button', { type: 'button', class: 'mbtn compact', onclick: () => void openMatchReplay(m, true) }, '⚔ Take Control'),
              h('button', { type: 'button', class: 'mbtn compact', onclick: () => openImproveBotModal(app, m) }, '🔧 Improve Bot'),
              m.source === 'official'
                ? h(
                    'button',
                    {
                      type: 'button',
                      class: 'mbtn compact',
                      onclick: () => {
                        void navigator.clipboard?.writeText(shareUrl);
                        showToast('Direct replay link copied (anyone can watch without login).', 'ok');
                      },
                    },
                    '🔗 Copy Link',
                  )
                : null,
            ),
          ),
        );
      }
    }

    return h('div', { class: 'arena-section' }, filterRow, list);
  };

  const renderAccountTab = (): HTMLElement => {
    const s = app.arena.session;
    const p = app.arena.profile;

    if (!s) {
      return h(
        'div',
        { class: 'arena-section' },
        h(
          'div',
          { class: 'card account-hero' },
          h('div', { class: 'kicker' }, 'COMMANDER ACCOUNT'),
          h('h2', { style: { margin: '4px 0 6px' } }, 'Sign in to challenge players & take control mid-replay'),
          h(
            'div',
            { class: 'man-chips', style: { marginBottom: '14px' } },
            h('span', { class: 'mchip good' }, '✓ Watch replays without login'),
            h('span', { class: 'mchip accent' }, '✉ Daily Resend battle digest emails'),
            h('span', { class: 'mchip warn' }, '⚔ Take Control mid-replay'),
          ),
          h(
            'div',
            { class: 'row' },
            h(
              'button',
              {
                type: 'button',
                class: 'mbtn primary',
                onclick: () => openAuthModal(app, { initialTab: 'login', onSuccess: () => void refresh(true) }),
              },
              'Sign In',
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'mbtn',
                onclick: () => openAuthModal(app, { initialTab: 'register', onSuccess: () => void refresh(true) }),
              },
              'Create Account',
            ),
          ),
        ),
        workshopPreviewCard(app),
      );
    }

    const digestOn = (p?.digest_pref ?? 'daily') === 'daily';
    const toggleDigest = async () => {
      try {
        const next = digestOn ? 'off' : 'daily';
        await app.arena.setDigestPref(next);
        showToast(next === 'daily' ? 'End-of-day battle digest emails enabled.' : 'Battle digest emails paused.', 'ok');
      } catch (e) {
        showToast((e as Error).message, 'err');
      }
    };

    const myBots = bots.filter((b) => b.owner === s.handle);

    return h(
      'div',
      { class: 'arena-section' },
      h(
        'div',
        { class: 'card' },
        h(
          'div',
          { class: 'row', style: { justifyContent: 'space-between', alignItems: 'flex-start' } },
          h(
            'div',
            {},
            h('div', { class: 'kicker' }, 'SIGNED IN COMMANDER'),
            h('h2', { style: { margin: '4px 0' } }, `@${s.handle}`),
            p
              ? h(
                  'div',
                  { class: 'man-chips' },
                  h('span', { class: 'mchip' }, p.email),
                  h('span', { class: `mchip ${p.email_verified ? 'good' : 'warn'}` }, p.email_verified ? '✓ Email Verified' : '⚠ Verify Email to Challenge'),
                  p.github_linked ? h('span', { class: 'mchip accent' }, 'GitHub Linked') : null,
                )
              : h('div', { class: 'muted small' }, app.arena.configured ? 'Loading profile…' : 'Set Arena API URL in Settings to sync profile.'),
          ),
          h(
            'button',
            {
              type: 'button',
              class: 'mbtn danger compact',
              onclick: () => {
                app.arena.logout();
                render();
              },
            },
            'Sign Out',
          ),
        ),
      ),
      h(
        'div',
        { class: 'card' },
        h('h3', {}, 'End-of-Day Battle Digest Email'),
        h(
          'div',
          { class: 'row', style: { alignItems: 'center' } },
          h(
            'div',
            { style: { flex: '1' } },
            h('b', {}, digestOn ? 'Daily Digest: ON' : 'Daily Digest: OFF'),
            h('div', { class: 'muted small' }, 'Sent once per day via Resend when players challenge your bots — includes win/loss summary, turning points, and direct no-login replay links.'),
          ),
          h(
            'button',
            { type: 'button', class: digestOn ? 'mbtn compact' : 'mbtn primary compact', disabled: !app.arena.configured, onclick: () => void toggleDigest() },
            digestOn ? 'Pause Emails' : 'Enable Daily Digest',
          ),
        ),
      ),
      h(
        'div',
        { class: 'card' },
        h('h3', {}, `My Published Bots (${myBots.length})`),
        myBots.length
          ? h(
              'div',
              { class: 'man-chips' },
              ...myBots.map((b) => h('span', { class: 'mchip accent' }, `${b.name} (${RACES[b.race].name}) · ${b.elo} Elo`)),
            )
          : h('div', { class: 'muted small' }, 'No custom bots published yet. Bot / Unit / Race Editor & MCP publish tools are up next.'),
      ),
      workshopPreviewCard(app),
    );
  };

  // ------------------------------------------------------------------ main render

  const render = () => {
    root.innerHTML = '';
    const s = app.arena.session;

    const header = h(
      'header',
      { class: 'page-head rts-bezel' },
      h(
        'div',
        { class: 'page-head-left' },
        h('button', { type: 'button', class: 'qbtn back-btn', onclick: () => { app.audio.ui('click'); app.mainMenu(); } }, '← Star Map'),
        h('div', {}, h('div', { class: 'kicker' }, 'ASYNC BOT ARENA'), h('h1', { class: 'page-title' }, 'Multiplayer')),
      ),
      h(
        'div',
        { class: 'page-head-right' },
        h(
          'div',
          { class: 'seg-tabs' },
          h('button', { type: 'button', class: tab === 'bots' ? 'active' : '', onclick: () => { app.audio.ui('click'); tab = 'bots'; render(); } }, 'Bots & Ladder'),
          h('button', { type: 'button', class: tab === 'history' ? 'active' : '', onclick: () => { app.audio.ui('click'); tab = 'history'; render(); } }, `Match History`),
          h('button', { type: 'button', class: tab === 'account' ? 'active' : '', onclick: () => { app.audio.ui('click'); tab = 'account'; render(); } }, s ? `@${s.handle}` : 'Account'),
          h('button', { type: 'button', onclick: () => { app.audio.ui('click'); openLiveLobby(app); } }, 'Live Room'),
        ),
      ),
    );

    const wrap = h(
      'div',
      { class: 'arena-wrap' },
      toastMsg ? h('div', { class: `notice ${toastMsg.kind === 'ok' ? 'ok' : 'err'}` }, toastMsg.text) : null,
      tab === 'bots' ? renderBotsTab() : tab === 'history' ? renderHistoryTab() : renderAccountTab(),
    );

    root.appendChild(header);
    root.appendChild(wrap);
  };

  render();
  void refresh(false);
  return root;
}

function workshopPreviewCard(app: App): HTMLElement {
  return h(
    'div',
    { class: 'card workshop-card' },
    h('div', { class: 'kicker' }, 'NEXT MILESTONE · WORKSHOP & MCP'),
    h('h3', { style: { marginTop: '4px' } }, 'Bot · Unit · Race Editor & Coding Agent MCP'),
    h('p', { class: 'muted small', style: { margin: '0 0 10px' } }, 'Connect Claude / coding agents via MCP to vibe-code custom bots, units, and races, validate pricing locally, and publish directly to your Arena account.'),
    h(
      'div',
      { class: 'row' },
      h('button', { type: 'button', class: 'mbtn compact', onclick: () => app.manualScreen() }, 'Explore Races in Field Manual'),
    ),
  );
}

// ------------------------------------------------------------------ Improve Bot modal (usable from History & Replay End Screen)

export function openImproveBotModal(app: App, match?: ArenaMatch, replay?: ReplayFile, game?: Game): void {
  const overlay = h('div', { class: 'screen overlay modal-backdrop' });
  const close = () => overlay.remove();
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  let report = '';
  if (replay && game) {
    report = formatBattleReport(replay, game);
  } else if (match) {
    const lines = [
      `# Slop War Match Report (${match.id})`,
      `- **Matchup:** ${match.challenger.name} (${match.challenger.race}) vs ${match.defender.name} (${match.defender.race})`,
      `- **Map:** ${match.map} | **Duration:** ${fmtDur(match.durationSec)}`,
      `- **Outcome:** ${match.summary}`,
    ];
    if (match.milestones.length) {
      lines.push('', '## Turning Points');
      for (const ms of match.milestones) lines.push(`- \`${fmtDur(ms.time)}\` ${ms.text}`);
    }
    report = lines.join('\n');
  }

  const copyBtn = h(
    'button',
    {
      type: 'button',
      class: 'mbtn primary compact',
      onclick: () => {
        void navigator.clipboard?.writeText(report);
        copyBtn.textContent = '✓ Copied for Coding Agent';
        app.audio.ui('complete');
      },
    },
    '📋 Copy Battle Report for AI Agent',
  );

  overlay.appendChild(
    h(
      'div',
      { class: 'modal-box rts-bezel' },
      h(
        'div',
        { class: 'modal-head' },
        h('div', {}, h('div', { class: 'kicker' }, 'BOT IMPROVEMENT'), h('h2', {}, 'Improve Your Bot')),
        h('button', { type: 'button', class: 'qbtn', onclick: close }, '✕'),
      ),
      report
        ? h(
            'div',
            {},
            h('p', { class: 'muted small', style: { marginTop: '0' } }, 'Paste this battle diagnosis into Claude / your coding agent to iterate on build order, counters, or unit composition:'),
            h('pre', { class: 'report-pre' }, report),
            h('div', { class: 'row', style: { marginTop: '10px' } }, copyBtn),
          )
        : null,
      h(
        'div',
        { class: 'notice info small', style: { marginTop: '12px' } },
        'The in-browser Bot / Unit / Race Editor and one-command MCP publisher are coming next. For now, use this battle report and test live tactics via Take Control!',
      ),
    ),
  );
  app.root.appendChild(overlay);
}

// ------------------------------------------------------------------ Replay Archive Screen (no login required!)

export function createReplayArchiveScreen(app: App): HTMLElement {
  const root = h('div', { class: 'screen arena-screen' });
  let matches: ArenaMatch[] = [];
  let loading = true;
  let err = '';

  const urlIn = h('input', {
    type: 'text',
    placeholder: 'Paste a replay URL or match ID (from email or friend)…',
    spellcheck: false,
  }) as HTMLInputElement;

  const openUrl = async () => {
    const val = urlIn.value.trim();
    if (!val) return;
    err = '';
    render();
    try {
      const rep = await app.arena.fetchReplay(val);
      app.launchReplay(rep, val);
    } catch (e) {
      err = (e as Error).message;
      render();
    }
  };

  const openLocalFile = () => {
    const input = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' } }) as HTMLInputElement;
    input.addEventListener('change', async () => {
      const f = input.files?.[0];
      input.remove();
      if (!f) return;
      try {
        const rep = parseReplay(await f.text());
        app.launchReplay(rep);
      } catch (e) {
        err = `Could not open replay: ${(e as Error).message}`;
        render();
      }
    });
    document.body.appendChild(input);
    input.click();
  };

  const render = () => {
    root.innerHTML = '';
    root.appendChild(
      h(
        'header',
        { class: 'page-head rts-bezel' },
        h(
          'div',
          { class: 'page-head-left' },
          h('button', { type: 'button', class: 'qbtn back-btn', onclick: () => { app.audio.ui('click'); app.mainMenu(); } }, '← Star Map'),
          h('div', {}, h('div', { class: 'kicker' }, 'NO SIGN-IN REQUIRED TO WATCH'), h('h1', { class: 'page-title' }, 'Replay Archive')),
        ),
        h(
          'div',
          { class: 'page-head-right' },
          h('button', { type: 'button', class: 'mbtn compact', onclick: openLocalFile }, '📂 Load .json File'),
        ),
      ),
    );

    const list = h('div', { class: 'match-list' });
    if (loading) {
      list.appendChild(h('div', { class: 'muted small' }, 'Loading recent battle replays…'));
    } else if (!matches.length) {
      list.appendChild(
        h(
          'div',
          { class: 'card empty-box' },
          h('b', {}, 'No replays in your archive yet'),
          h('p', { class: 'muted small' }, 'Run a bot battle in Multiplayer Arena or load a .json replay file.'),
          h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => app.multiplayerMenu('bots') }, 'Open Multiplayer Arena'),
        ),
      );
    } else {
      for (const m of matches) {
        const mapName = MAPS.find((x) => x.id === m.map)?.name ?? m.map;
        list.appendChild(
          h(
            'article',
            { class: 'match-card rts-bezel' },
            h(
              'div',
              { class: 'match-head' },
              h('div', { class: 'match-pair' }, h('b', {}, m.challenger.name), h('span', { class: 'vs-sep' }, 'vs'), h('b', {}, m.defender.name)),
              h('div', { class: 'muted small' }, `${mapName} · ${fmtDur(m.durationSec)} · ${fmtDate(m.date)}`),
            ),
            h('div', { class: 'match-summary' }, m.summary),
            h(
              'div',
              { class: 'match-actions' },
              h(
                'button',
                {
                  type: 'button',
                  class: 'mbtn primary compact',
                  onclick: async () => {
                    try {
                      const rep = m.localReplay ?? (await app.arena.fetchReplay(m.replayUrl ?? m.id));
                      app.launchReplay(rep, m.replayUrl ?? m.id);
                    } catch (e) {
                      err = (e as Error).message;
                      render();
                    }
                  },
                },
                '▶ Watch Replay',
              ),
              h(
                'button',
                {
                  type: 'button',
                  class: 'mbtn compact',
                  onclick: async () => {
                    try {
                      const rep = m.localReplay ?? (await app.arena.fetchReplay(m.replayUrl ?? m.id));
                      const tick = m.turningPointTick ?? rep.meta?.turningPointTick ?? Math.floor(rep.ticks * 0.5);
                      app.launchReplay(rep, m.replayUrl ?? m.id, { seekTick: tick, promptTakeover: true });
                    } catch (e) {
                      err = (e as Error).message;
                      render();
                    }
                  },
                },
                '⚔ Take Control',
              ),
            ),
          ),
        );
      }
    }

    root.appendChild(
      h(
        'div',
        { class: 'arena-wrap' },
        h(
          'div',
          { class: 'card' },
          h('h3', {}, 'Open Direct Replay Link'),
          h('div', { class: 'row' }, urlIn, h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => void openUrl() }, 'Watch')),
          err ? h('div', { class: 'notice err', style: { marginTop: '8px' } }, err) : null,
        ),
        h('div', { class: 'kicker', style: { marginTop: '8px' } }, 'RECENT ARENA REPLAYS'),
        list,
      ),
    );
  };

  render();
  void app.arena.fetchArena(false).then((d) => {
    matches = d.matches;
    loading = false;
    render();
  });
  return root;
}
