// Multiplayer: the bot ladder, challenges (simulated locally right away, or sent ranked
// challenges), match history with no-login replays and Take Control, the account, and the
// replay archive.

import { DEFS, RACES, RACE_IDS, unitDefsFor } from '@slopwar/engine/data/index.ts';
import type { EntityDef, RaceId } from '@slopwar/engine/data/types.ts';
import { MAPS } from '@slopwar/engine/map/maps.ts';
import { formatBattleReport, parseReplay, type ReplayFile } from '@slopwar/engine/replay.ts';
import type { Game } from '@slopwar/engine/game.ts';
import type { RaceCatalogEntry } from '@slopwar/api';
import { START_ELO, simulateInstantMatch, type ArenaBot, type ArenaMatch } from '../net/arena-api.ts';
import { userCatalog } from '../net/content.ts';
import type { App } from './app.ts';
import { BUILD } from '../net/builds.ts';
import { openAuthModal } from './auth.ts';
import { emblemCanvas } from './emblem.ts';
import { openMultiplayer as openLiveLobby } from './lobby.ts';
import { mpScreen, type MpNav } from './mp-shell.ts';
import { h, mapPicker } from './ui.ts';

export type ArenaTab = 'bots' | 'history' | 'account';
type HistoryFilter = 'all' | 'sent' | 'received' | 'instant';

function fmtDur(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = String(Math.floor(sec % 60)).padStart(2, '0');
  return `${m}:${s}`;
}

function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso.slice(0, 10);
  }
}

/** The unit a bot shows as its face: its chosen avatar, else its race's first fighter. */
function avatarDef(race: RaceId, avatar?: string): EntityDef {
  const chosen = avatar ? DEFS[`${race}:${avatar}`] : undefined;
  return chosen ?? unitDefsFor(race).find((d) => d.trainable && !d.worker && d.weapons) ?? DEFS[RACES[race].worker]!;
}

/** Race emblem with its name (or "Any race"). */
function raceTag(race: RaceId | null, px = 16): HTMLElement {
  return h('span', { class: 'race-tag' }, emblemCanvas(race, px), race ? RACES[race].name : 'Any race');
}

/** Elo with a tooltip explaining it and the record. */
function eloBadge(b: { elo: number; wins: number; losses: number }): HTMLElement {
  const games = b.wins + b.losses;
  const pct = games ? `${Math.round((b.wins / games) * 100)}%` : '–%';
  const tip = `Elo rating: skill from ranked results. Everyone starts at ${START_ELO}; beating stronger bots gains more.\n${b.wins}W-${b.losses}L · ${pct}`;
  return h('div', { class: 'bot-elo', 'data-tip': tip, tabindex: 0 }, h('b', {}, String(b.elo)), h('small', {}, 'ELO'));
}

/** The text a coding agent needs to improve a bot after a match. */
export function battleReport(src: { match?: ArenaMatch; replay?: ReplayFile; game?: Game }): string {
  if (src.replay && src.game) return formatBattleReport(src.replay, src.game);
  const m = src.match;
  if (!m) return '';
  const lines = [
    `# Slop War Match Report (${m.id})`,
    `- **Matchup:** ${m.challenger.name} (${m.challenger.race}) vs ${m.defender.name} (${m.defender.race})`,
    `- **Map:** ${m.map} | **Duration:** ${fmtDur(m.durationSec)}`,
    `- **Outcome:** ${m.summary}`,
  ];
  if (m.milestones.length) {
    lines.push('', '## Turning Points');
    for (const ms of m.milestones) lines.push(`- \`${fmtDur(ms.time)}\` ${ms.text}`);
  }
  return lines.join('\n');
}

/** Copies the battle report for a coding agent. */
export function reportButton(report: () => string, compact = false): HTMLButtonElement {
  const btn = h(
    'button',
    {
      type: 'button',
      class: compact ? 'mbtn compact' : 'mbtn',
      title: 'Copy the battle report for your coding agent',
      onclick: () => {
        void navigator.clipboard?.writeText(report());
        btn.textContent = '✓ Copied';
        window.setTimeout(() => (btn.textContent = '📋 Report'), 1800);
      },
    },
    '📋 Report',
  ) as HTMLButtonElement;
  return btn;
}

export function createArenaScreen(app: App, initialTab: ArenaTab = 'bots'): HTMLElement {
  let tab: ArenaTab = initialTab;
  let bots: ArenaBot[] = [];
  let matches: ArenaMatch[] = [];
  let loading = true;
  let raceFilter: RaceId | 'all' = 'all';
  let search = '';
  let historyFilter: HistoryFilter = 'all';
  let toastMsg: { text: string; kind: 'ok' | 'err' } | null = null;
  let expandedMatchId: string | null = null;

  const root = h('div', { class: 'screen arena-screen' });

  const avatar = (b: ArenaBot, race: RaceId | null, color: number, px: number): HTMLElement =>
    race ? app.iconCanvas(avatarDef(race, b.avatar), color, px) : emblemCanvas(null, px * 0.8);

  const showToast = (text: string, kind: 'ok' | 'err' = 'ok') => {
    toastMsg = { text, kind };
    render();
    window.setTimeout(() => {
      if (toastMsg?.text === text) {
        toastMsg = null;
        render();
      }
    }, 5000);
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
    loading = false;
    render();
  };

  // ------------------------------------------------------------------ challenge modal

  const openChallengeModal = (target: ArenaBot) => {
    const myHandle = app.arena.session?.handle;
    // you field one of your published bots (ranked) or a house bot (simulated right away)
    const mine = bots.filter((b) => myHandle && b.owner === myHandle && !b.builtin);
    const builtins = bots.filter((b) => b.builtin);
    const options = [...mine, ...builtins];
    let myBot = options[0]!;
    const pickRace = (b: ArenaBot, fallback: RaceId): RaceId => b.race ?? fallback;
    const lastRace = app.skirmish.slots[0]?.race;
    let myRace: RaceId = pickRace(myBot, lastRace && lastRace !== 'random' ? lastRace : RACE_IDS[0]!);
    let theirRace: RaceId = pickRace(target, RACE_IDS[1] ?? RACE_IDS[0]!);
    let mapId = MAPS[0]!.id;
    let busy = false;
    let simProgress = 0;
    let err = '';

    const overlay = h('div', { class: 'screen overlay modal-backdrop' });
    const close = app.modal(overlay, { canClose: () => !busy });
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });

    const renderModal = () => {
      overlay.innerHTML = '';
      const loggedIn = !!app.arena.session;
      const canSend = target.owner !== myHandle;

      const sendRanked = async () => {
        if (!loggedIn) {
          close(true);
          openAuthModal(app, {
            onSuccess: () => {
              void refresh(true);
              openChallengeModal(target);
            },
          });
          return;
        }
        busy = true;
        err = '';
        renderModal();
        try {
          const res = await app.arena.sendChallenge({ defender: target.owner, entry: myBot.entry, defender_entry: target.entry, map: mapId });
          app.audio.ui('complete');
          busy = false;
          close(true);
          tab = 'history';
          showToast(`⚔ Challenge #${res.id.slice(-6)} sent to @${target.owner}`, 'ok');
          void refresh(true);
        } catch (e) {
          busy = false;
          err = (e as Error).message;
          app.audio.ui('error');
          renderModal();
        }
      };

      const simulate = async () => {
        busy = true;
        err = '';
        simProgress = 0.02;
        renderModal();
        try {
          const handle = myHandle ?? (app.settings.name || 'commander').toLowerCase().replace(/[^a-z0-9-]/g, '-');
          const match = await simulateInstantMatch({
            challenger: { handle, name: myBot.name, entry: myBot.entry, race: myRace, bot: myBot.ref },
            defender: { handle: target.owner, name: target.name, entry: target.entry, race: theirRace, bot: target.ref },
            mapId,
            gameVersion: BUILD,
            onProgress: (f) => {
              simProgress = f;
              const bar = overlay.querySelector<HTMLElement>('.sim-bar-fill');
              if (bar) bar.style.width = `${Math.round(f * 100)}%`;
            },
          });
          app.audio.ui('complete');
          busy = false;
          close(true);
          matches = [match, ...matches];
          tab = 'history';
          expandedMatchId = match.id;
          if (match.localReplay) await app.launchReplay(match.localReplay, match.id);
        } catch (e) {
          busy = false;
          err = (e as Error).message;
          renderModal();
        }
      };

      // ranked challenges are fought by your own published bot
      const rankedButton = () => {
        if (!canSend) return null;
        const cls = 'mbtn';
        if (!loggedIn) return h('button', { type: 'button', class: cls, disabled: busy, onclick: () => void sendRanked() }, '🔑 Sign in for ranked');
        const ready = !myBot.builtin && !!app.arena.profile?.email_verified;
        const why = myBot.builtin ? 'Pick one of your published bots' : ready ? 'Ranked: runs in the next Arena batch' : 'Verify your email first';
        return h('button', { type: 'button', class: cls, disabled: busy || !ready, title: why, onclick: () => void sendRanked() }, '⚔ Send ranked');
      };

      const raceRow = (cur: RaceId, fixed: boolean, set: (r: RaceId) => void) =>
        h(
          'div',
          { class: 'duel-races' },
          ...(fixed ? [cur] : RACE_IDS).map((r) =>
            h(
              'button',
              {
                type: 'button',
                class: 'duel-race' + (r === cur ? ' on' : ''),
                title: RACES[r].name,
                'aria-label': RACES[r].name,
                disabled: fixed || busy,
                onclick: () => {
                  app.audio.ui('click');
                  set(r);
                  renderModal();
                },
              },
              emblemCanvas(r, 26),
            ),
          ),
        );

      const botRow = h(
        'div',
        { class: 'duel-bots' },
        ...options.map((b) =>
          h(
            'button',
            {
              type: 'button',
              class: 'duel-bot' + (b === myBot ? ' on' : ''),
              title: `${b.name} @${b.owner}`,
              disabled: busy,
              onclick: () => {
                app.audio.ui('click');
                myBot = b;
                myRace = pickRace(myBot, myRace);
                renderModal();
              },
            },
            avatar(b, b.race ?? myRace, 1, 22),
            h('span', {}, b.name),
          ),
        ),
      );

      const side = (b: ArenaBot, race: RaceId, color: number, right: boolean, setRace: (r: RaceId) => void) =>
        h(
          'div',
          { class: 'duel-side' + (right ? ' right' : '') },
          avatar(b, race, color, 64),
          h('div', { class: 'duel-name' }, h('b', {}, b.name), h('span', { class: 'muted small' }, `@${b.owner}`)),
          raceRow(race, !!b.race, setRace),
        );

      overlay.appendChild(
        h(
          'div',
          { class: 'modal-box rts-bezel challenge-box' },
          h(
            'div',
            { class: 'modal-head' },
            h('h2', {}, '⚔ Challenge'),
            h('button', { type: 'button', class: 'qbtn', disabled: busy, onclick: () => close() }, '✕'),
          ),
          options.length > 1 ? botRow : null,
          h(
            'div',
            { class: 'vs-banner duel' },
            side(myBot, myRace, 1, false, (r) => (myRace = r)),
            h('div', { class: 'vs-mid' }, 'VS'),
            side(target, theirRace, 0, true, (r) => (theirRace = r)),
          ),
          mapPicker(mapId, (id) => {
            app.audio.ui('click');
            mapId = id;
            renderModal();
          }, { disabled: busy }),
          busy && simProgress > 0
            ? h('div', { class: 'sim-bar' }, h('i', { class: 'sim-bar-fill', style: { width: `${Math.round(simProgress * 100)}%` } }))
            : null,
          err ? h('div', { class: 'notice err' }, err) : null,
          h(
            'div',
            { class: 'row' },
            h('button', { type: 'button', class: 'mbtn primary', disabled: busy, title: 'Simulate now and watch the replay', onclick: () => void simulate() }, busy ? '⏳' : '⚔ Challenge'),
            rankedButton(),
          ),
        ),
      );
    };

    renderModal();
  };

  // ------------------------------------------------------------------ replays

  const openMatchReplay = async (m: ArenaMatch, takeover = false) => {
    try {
      const rep = m.localReplay ?? (await app.arena.fetchReplay(m.replayUrl ?? m.id));
      const ref = m.replayUrl ?? m.id;
      const tick = takeover ? (m.turningPointTick ?? rep.meta?.turningPointTick ?? Math.floor(rep.ticks * 0.5)) : 0;
      await app.launchReplay(rep, ref, { seekTick: tick, promptTakeover: takeover });
    } catch (e) {
      showToast(`Replay unavailable: ${(e as Error).message}`, 'err');
    }
  };

  // ------------------------------------------------------------------ ladder

  const renderBotsTab = (): HTMLElement => {
    const filtered = bots.filter((b) => raceFilter === 'all' || b.race === raceFilter || b.race === null);

    const chip = (key: RaceId | 'all', ...label: (Node | string)[]) =>
      h('button', { type: 'button', class: 'chip-btn race-chip' + (raceFilter === key ? ' active' : ''), onclick: () => { raceFilter = key; render(); } }, ...label);

    const raceBar = h(
      'div',
      { class: 'arena-filters' },
      chip('all', 'All'),
      ...RACE_IDS.map((rid) => chip(rid, emblemCanvas(rid, 20), RACES[rid].name)),
    );

    const searchIn = h('input', {
      type: 'search',
      placeholder: '🔍 Bot or @owner',
      value: search,
      oninput: (e: Event) => {
        search = (e.target as HTMLInputElement).value;
        renderGrid();
      },
    }) as HTMLInputElement;

    const grid = h('div', { class: 'bot-grid' });
    const renderGrid = () => {
      grid.innerHTML = '';
      const qq = search.trim().toLowerCase();
      const list = qq ? filtered.filter((b) => `${b.name} @${b.owner} ${b.desc} ${b.race ? RACES[b.race].name : ''}`.toLowerCase().includes(qq)) : filtered;
      if (loading) grid.appendChild(h('div', { class: 'muted small' }, '⏳'));
      else if (!list.length) grid.appendChild(h('div', { class: 'card empty-box muted' }, '∅'));
      list.forEach((b, idx) => {
        const isMine = app.arena.session?.handle === b.owner;
        grid.appendChild(
          h(
            'article',
            { class: 'bot-card rts-bezel' + (isMine ? ' mine' : '') },
            h(
              'div',
              { class: 'bot-card-top' },
              h('div', { class: 'bot-rank' }, `#${idx + 1}`),
              h('div', { class: 'bot-avatar' }, avatar(b, b.race, 1, 56)),
              h(
                'div',
                { class: 'bot-meta' },
                h('b', { class: 'bot-name' }, b.name),
                h('div', { class: 'bot-sub' }, h('span', { class: 'muted' }, `@${b.owner}`), raceTag(b.race)),
              ),
              eloBadge(b),
            ),
            b.desc ? h('div', { class: 'bot-desc' }, b.desc) : null,
            h(
              'div',
              { class: 'bot-actions' },
              h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => { app.audio.ui('click'); openChallengeModal(b); } }, '⚔ Challenge'),
              b.race
                ? h('button', { type: 'button', class: 'mbtn compact', onclick: () => { app.audio.ui('click'); app.manualScreen(false, () => app.multiplayerMenu('bots'), b.race!); } }, 'Scout Race')
                : null,
            ),
          ),
        );
      });
    };
    renderGrid();

    return h('div', { class: 'arena-section' }, h('div', { class: 'arena-bar' }, raceBar, h('div', { class: 'arena-search' }, searchIn)), grid);
  };

  // ------------------------------------------------------------------ history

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
          ['all', `All ${matches.length}`],
          ['sent', '↗ Sent'],
          ['received', '↙ Received'],
          ['instant', '▶ Instant'],
        ] as [HistoryFilter, string][]
      ).map(([k, lbl]) =>
        h('button', { type: 'button', class: 'chip-btn race-chip' + (historyFilter === k ? ' active' : ''), onclick: () => { historyFilter = k; render(); } }, lbl),
      ),
    );

    const list = h('div', { class: 'match-list' });
    if (!filtered.length) {
      list.appendChild(
        h(
          'div',
          { class: 'card empty-box' },
          h('div', { class: 'empty-icon' }, '⚔'),
          h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => { tab = 'bots'; render(); } }, 'Ladder'),
        ),
      );
    }
    for (const m of filtered) {
      const isDef = me && m.defender.handle === me;
      const isChal = me && m.challenger.handle === me;
      const myWon = (isChal && m.winner === 0) || (isDef && m.winner === 1);
      const myLost = (isChal && m.winner === 1) || (isDef && m.winner === 0);
      const expanded = expandedMatchId === m.id;
      const mapName = MAPS.find((x) => x.id === m.map)?.name ?? m.map;
      const shareUrl = `${location.origin}${location.pathname}?replay=${encodeURIComponent(m.replayUrl ?? m.id)}`;
      const sideEl = (s: ArenaMatch['challenger'], won: boolean) =>
        h('span', { class: 'match-side' + (won ? ' won' : '') }, emblemCanvas(s.race, 18), h('b', {}, s.name), won ? ' 🏆' : '');

      list.appendChild(
        h(
          'article',
          { class: 'match-card rts-bezel' },
          h(
            'div',
            { class: 'match-head' },
            myWon || myLost ? h('span', { class: `mchip ${myWon ? 'good' : 'bad'}` }, myWon ? 'VICTORY' : 'DEFEAT') : null,
            h('div', { class: 'match-pair' }, sideEl(m.challenger, m.winner === 0), h('span', { class: 'vs-sep' }, 'vs'), sideEl(m.defender, m.winner === 1)),
            h(
              'div',
              { class: 'match-info muted small' },
              `🗺 ${mapName} · ⏱ ${fmtDur(m.durationSec)} · ${fmtDate(m.date)}`,
              m.eloDelta !== undefined ? h('span', { class: 'elo-delta' }, ` ${m.eloDelta >= 0 ? '+' : ''}${m.eloDelta}`) : null,
            ),
          ),
          m.milestones.length
            ? h(
                'div',
                { class: 'match-transcript' },
                ...(expanded ? m.milestones : m.milestones.slice(0, 3)).map((ms) => h('span', { class: `ms-pill ${ms.kind}` }, h('code', {}, fmtDur(ms.time)), ' ', ms.text)),
                m.milestones.length > 3
                  ? h('button', { type: 'button', class: 'chip-btn', onclick: () => { expandedMatchId = expanded ? null : m.id; render(); } }, expanded ? '−' : `+${m.milestones.length - 3}`)
                  : null,
              )
            : null,
          h(
            'div',
            { class: 'match-actions' },
            h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => void openMatchReplay(m, false) }, '▶ Watch'),
            h('button', { type: 'button', class: 'mbtn compact', onclick: () => void openMatchReplay(m, true) }, '⚔ Take Control'),
            reportButton(() => battleReport({ match: m }), true),
            m.source === 'official'
              ? h('button', { type: 'button', class: 'mbtn compact', onclick: () => { void navigator.clipboard?.writeText(shareUrl); showToast('🔗 Copied', 'ok'); } }, '🔗 Link')
              : null,
          ),
        ),
      );
    }
    return h('div', { class: 'arena-section' }, h('div', { class: 'arena-bar' }, filterRow), list);
  };

  // ------------------------------------------------------------------ account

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
          h('h2', {}, 'Sign in to vibe code your bots, units and races'),
          h(
            'div',
            { class: 'bot-actions' },
            h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => openAuthModal(app, { initialTab: 'login', onSuccess: () => void refresh(true) }) }, 'Sign In'),
            h('button', { type: 'button', class: 'mbtn compact', onclick: () => openAuthModal(app, { initialTab: 'register', onSuccess: () => void refresh(true) }) }, 'Create Account'),
          ),
        ),
      );
    }

    const digestOn = (p?.digest_pref ?? 'daily') === 'daily';
    const toggleDigest = async () => {
      try {
        await app.arena.setDigestPref(digestOn ? 'off' : 'daily');
        render();
      } catch (e) {
        showToast((e as Error).message, 'err');
      }
    };
    const myBots = bots.filter((b) => b.owner === s.handle);
    loadMyRaces(s.handle);

    return h(
      'div',
      { class: 'arena-section' },
      h(
        'div',
        { class: 'card account-head' },
        h(
          'div',
          {},
          h('h2', {}, `@${s.handle}`),
          p
            ? h(
                'div',
                { class: 'man-chips' },
                h('span', { class: 'mchip' }, `✉ ${p.email}`),
                h('span', { class: `mchip ${p.email_verified ? 'good' : 'warn'}` }, p.email_verified ? '✓ Verified' : '⚠ Unverified'),
                p.github_linked ? h('span', { class: 'mchip accent' }, 'GitHub') : null,
              )
            : null,
        ),
        h('button', { type: 'button', class: 'mbtn danger compact', onclick: () => { app.arena.logout(); render(); } }, 'Sign Out'),
      ),
      h(
        'label',
        { class: 'card setting-row', 'data-tip': 'One email a day when your bots were challenged' },
        h('h3', {}, '✉ Daily battle digest'),
        h('input', { type: 'checkbox', class: 'switch', role: 'switch', checked: digestOn, disabled: !app.arena.configured, onchange: () => void toggleDigest() }),
      ),
      h(
        'div',
        { class: 'card' },
        h(
          'div',
          { class: 'card-head' },
          h('h3', {}, '✎ Creations'),
          h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => openEditor() }, '✎ Editor'),
        ),
        h(
          'div',
          { class: 'creation-row' },
          h('span', { class: 'creation-kind', title: 'Bots' }, '🤖', h('b', {}, String(myBots.length))),
          myBots.length
            ? h('div', { class: 'my-bots' }, ...myBots.map((b) => h('span', { class: 'mchip accent my-bot' }, avatar(b, b.race, 1, 24), `${b.name} · ${b.elo}`)))
            : h('span', { class: 'muted small' }, '∅'),
        ),
        h(
          'div',
          { class: 'creation-row' },
          h('span', { class: 'creation-kind', title: 'Races' }, '🧬', h('b', {}, myRaces ? String(myRaces.length) : '…')),
          myRaces?.length
            ? h(
                'div',
                { class: 'my-bots' },
                ...myRaces.map((r) =>
                  h(
                    'button',
                    { type: 'button', class: 'mchip accent my-bot', title: 'Edit', onclick: () => openEditor(r.id) },
                    RACES[r.id] ? emblemCanvas(r.id as RaceId, 22) : null,
                    `${r.name} · v${r.version}`,
                  ),
                ),
              )
            : h('span', { class: 'muted small' }, myRaces ? '∅' : '⏳'),
        ),
      ),
    );
  };

  const openEditor = (race?: string) => {
    app.audio.ui('click');
    app.editorScreen(race ? { race } : undefined, () => app.multiplayerMenu('account'));
  };

  let myRaces: RaceCatalogEntry[] | null = null;
  let racesOf = '';
  const loadMyRaces = (handle: string) => {
    if (racesOf === handle) return;
    racesOf = handle;
    myRaces = null;
    userCatalog(handle)
      .then((c) => (myRaces = c.races))
      .catch(() => (myRaces = []))
      .finally(() => {
        if (racesOf === handle && tab === 'account') render();
      });
  };

  // ------------------------------------------------------------------ main render

  const go = (to: MpNav) => {
    if (to === 'home') app.mainMenu();
    else if (to === 'live') openLiveLobby(app);
    else {
      tab = to;
      render();
    }
  };

  const render = () => {
    const next = mpScreen(
      app,
      tab,
      go,
      toastMsg ? h('div', { class: `notice ${toastMsg.kind === 'ok' ? 'ok' : 'err'}` }, toastMsg.text) : null,
      tab === 'bots' ? renderBotsTab() : tab === 'history' ? renderHistoryTab() : renderAccountTab(),
    );
    root.replaceChildren(...next.childNodes);
  };

  render();
  void refresh(false);
  return root;
}

// ------------------------------------------------------------------ Replay archive (no login needed)

export function createReplayArchiveScreen(app: App): HTMLElement {
  const root = h('div', { class: 'screen arena-screen' });
  let matches: ArenaMatch[] = [];
  let loading = true;
  let err = '';

  const urlIn = h('input', { type: 'text', placeholder: '🔗 Replay link or match ID', spellcheck: false }) as HTMLInputElement;

  const open = async (ref: string, m?: ArenaMatch, takeover = false) => {
    err = '';
    try {
      const rep = m?.localReplay ?? (await app.arena.fetchReplay(ref));
      const tick = takeover ? (m?.turningPointTick ?? rep.meta?.turningPointTick ?? Math.floor(rep.ticks * 0.5)) : 0;
      await app.launchReplay(rep, ref, { seekTick: tick, promptTakeover: takeover });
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
        await app.launchReplay(parseReplay(await f.text()));
      } catch (e) {
        err = (e as Error).message;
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
          h('h1', { class: 'page-title' }, 'Replays'),
        ),
        h('div', { class: 'page-head-right' }, h('button', { type: 'button', class: 'mbtn compact', onclick: openLocalFile }, '📂 Open file')),
      ),
    );

    const list = h('div', { class: 'match-list' });
    if (loading) list.appendChild(h('div', { class: 'muted small' }, '⏳'));
    else if (!matches.length) {
      list.appendChild(
        h(
          'div',
          { class: 'card empty-box' },
          h('div', { class: 'empty-icon' }, '🎞'),
          h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => app.multiplayerMenu('bots') }, 'Multiplayer'),
        ),
      );
    }
    for (const m of matches) {
      const mapName = MAPS.find((x) => x.id === m.map)?.name ?? m.map;
      const ref = m.replayUrl ?? m.id;
      list.appendChild(
        h(
          'article',
          { class: 'match-card rts-bezel' },
          h(
            'div',
            { class: 'match-head' },
            h(
              'div',
              { class: 'match-pair' },
              h('span', { class: 'match-side' }, emblemCanvas(m.challenger.race, 18), h('b', {}, m.challenger.name)),
              h('span', { class: 'vs-sep' }, 'vs'),
              h('span', { class: 'match-side' }, emblemCanvas(m.defender.race, 18), h('b', {}, m.defender.name)),
            ),
            h('div', { class: 'match-info muted small' }, `🗺 ${mapName} · ⏱ ${fmtDur(m.durationSec)} · ${fmtDate(m.date)}`),
          ),
          h(
            'div',
            { class: 'match-actions' },
            h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => void open(ref, m) }, '▶ Watch'),
            h('button', { type: 'button', class: 'mbtn compact', onclick: () => void open(ref, m, true) }, '⚔ Take Control'),
          ),
        ),
      );
    }

    root.appendChild(
      h(
        'div',
        { class: 'arena-wrap' },
        h(
          'div',
          { class: 'row replay-link' },
          urlIn,
          h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => { if (urlIn.value.trim()) void open(urlIn.value.trim()); } }, '▶ Watch'),
        ),
        err ? h('div', { class: 'notice err' }, err) : null,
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
