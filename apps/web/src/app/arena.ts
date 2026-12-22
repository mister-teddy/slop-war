// Multiplayer: the bot ladder, ranked matches (queued for the daily job and played here right
// away), match history with no-login replays and Take Control, the account, and the replay archive.

import { RACES, RACE_IDS } from '@slopwar/engine/data/index.ts';
import type { RaceId } from '@slopwar/engine/data/types.ts';
import { MAPS } from '@slopwar/engine/map/maps.ts';
import { parseReplay } from '@slopwar/engine/replay.ts';
import { START_ELO, isHouse, type RaceCatalogEntry } from '@slopwar/api';
import { playRanked, type ArenaBot, type ArenaMatch, type AuthSession } from '../net/arena-api.ts';
import { pinRaces, userCatalog } from '../net/content.ts';
import { botAvatar, botTip } from '../components/bot-avatar.ts';
import type { App } from './app.ts';
import { BUILD } from '../net/builds.ts';
import { openAuthModal } from './auth.ts';
import { emblemCanvas } from '../components/emblem.ts';
import { openMultiplayer as openLiveLobby } from './lobby.ts';
import { mpScreen, type MpNav } from './mp-shell.ts';
import { h } from './ui.ts';
import { icon } from '../components/icon.ts';
import { modalHead } from '../components/modal.ts';
import { mapPicker } from '../components/map-picker.ts';
import { screenShell } from '../components/shell.ts';
import { matchReplay, replayBrowser } from '../components/replay-browser.ts';
import { replayPreview } from '../components/replay-preview.ts';
import { detailPanel, listDetail, pickRows } from '../components/list-detail.ts';
import { racePicker } from '../components/race-picker.ts';
import { filterBar, newFilter, passes } from '../components/filter-bar.ts';
import { versus } from '../components/versus.ts';
import { loader } from '../components/loader.ts';

export type ArenaTab = 'bots' | 'history' | 'account';
type HistoryFilter = 'all' | 'sent' | 'received';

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

export function createArenaScreen(app: App, initialTab: ArenaTab = 'bots'): { el: HTMLElement; dispose: () => void } {
  let tab: ArenaTab = initialTab;
  let bots: ArenaBot[] = [];
  let matches: ArenaMatch[] = [];
  let loading = true;
  const filter = newFilter();
  let historyFilter: HistoryFilter = 'all';
  let toastMsg: { text: string; kind: 'ok' | 'err' } | null = null;
  let shownBot = '';
  let view: { dispose: () => void } | null = null;

  const root = h('div', { class: 'screen arena-screen' });

  const avatar = (b: ArenaBot, color: number, px: number): HTMLElement => botAvatar(app, b, px, color);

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

  /** Your own published bots: the ones you can field. */
  const myBots = (): ArenaBot[] => bots.filter((b) => b.owner === app.arena.session?.handle);

  /** Fight `target` with a bot of yours; with none yet, make your first one. Your own bots are not targets. */
  const sendButton = (target: ArenaBot): HTMLElement | null =>
    target.owner === app.arena.session?.handle
      ? null
      : myBots().length
        ? h('button', { type: 'button', class: 'mbtn primary', onclick: () => { app.audio.ui('click'); openChallengeModal(target); } }, icon('attack', 14), 'Send your bot')
        : h('button', { type: 'button', class: 'mbtn primary', onclick: () => { app.audio.ui('click'); app.editorScreen({ newBot: true }); } }, icon('bot', 14), 'Create your bot');

  const openChallengeModal = (target: ArenaBot) => {
    const options = myBots();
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

      /** Queues the ranked match and plays it here meanwhile: the daily job gets the same result. */
      const fight = async () => {
        busy = true;
        err = '';
        simProgress = 0.02;
        renderModal();
        try {
          const players = pinRaces([
            { name: myBot.name, race: myRace, color: 1, team: 0, bot: myBot.ref },
            { name: target.name, race: theirRace, color: 0, team: 1, bot: target.ref },
          ]);
          const id = await app.arena.submitMatch({ kind: 'ranked', by: myBot.owner, map: mapId, players });
          const replay = await playRanked(id, mapId, players, BUILD, (f) => {
            simProgress = f;
            const bar = overlay.querySelector<HTMLElement>('.sim-bar-fill');
            if (bar) bar.style.width = `${Math.round(f * 100)}%`;
          });
          app.audio.ui('complete');
          busy = false;
          close(true);
          await app.launchReplay(replay);
        } catch (e) {
          busy = false;
          err = (e as Error).message;
          app.audio.ui('error');
          renderModal();
        }
      };

      const raceRow = (cur: RaceId, fixed: boolean, set: (r: RaceId) => void) =>
        racePicker(app, cur, (r) => { set(r); renderModal(); }, { random: false, label: 'Race your bot plays', disabled: fixed || busy });

      const botRow = h(
        'div',
        { class: 'duel-bots' },
        ...options.map((b) =>
          h(
            'button',
            {
              type: 'button',
              class: 'duel-bot' + (b === myBot ? ' on' : ''),
              'data-tip': botTip(b),
              disabled: busy,
              onclick: () => {
                app.audio.ui('click');
                myBot = b;
                myRace = pickRace(myBot, myRace);
                renderModal();
              },
            },
            avatar(b, 1, 22),
            h('span', {}, b.name),
          ),
        ),
      );

      const side = (b: ArenaBot, race: RaceId, color: number, right: boolean, setRace: (r: RaceId) => void) =>
        h(
          'div',
          { class: 'duel-side' + (right ? ' right' : '') },
          avatar(b, color, 64),
          h('div', { class: 'duel-name' }, h('b', {}, b.name), h('span', { class: 'muted small' }, `@${b.owner}`)),
          raceRow(race, !!b.race, setRace),
        );

      overlay.appendChild(
        h(
          'div',
          { class: 'modal-box rts-bezel challenge-box' },
          modalHead([icon('attack'), ' Send your bot'], () => !busy && close()),
          options.length > 1 ? botRow : null,
          h(
            'div',
            { class: 'vs-banner duel' },
            side(myBot, myRace, 1, false, (r) => (myRace = r)),
            versus(),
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
            h(
              'button',
              { type: 'button', class: 'mbtn primary', disabled: busy || !app.arena.profile?.email_verified, 'data-tip': app.arena.profile?.email_verified ? 'Ranked' : 'Verify your email first', onclick: () => void fight() },
              ...(busy ? [loader()] : [icon('attack', 14), 'Fight']),
            ),
          ),
        ),
      );
    };

    renderModal();
  };

  // ------------------------------------------------------------------ ladder

  type View = { el: HTMLElement; dispose: () => void };

  const renderBotsTab = (): View => {
    const list = h('div', { class: 'split-list' });
    const detail = detailPanel();
    let preview: { el: HTMLElement; dispose: () => void } | null = null;

    const show = (b: ArenaBot) => {
      if (shownBot === b.ref && detail.childElementCount) return;
      shownBot = b.ref;
      preview?.dispose();
      const portrait = h('div', { class: 'bot-portrait' }, avatar(b, 1, 120));
      const last = matches.find((m) => m.players.some((x) => x.bot === b.ref));
      preview = last ? replayPreview(() => matchReplay(app, last), () => preview?.el.replaceWith(portrait)) : null;
      detail.replaceChildren(
        preview?.el ?? portrait,
        h(
          'div',
          { class: 'bot-head' },
          h('div', { class: 'bot-avatar' }, avatar(b, 1, 48)),
          h('span', { class: 'match-side-name' }, h('b', {}, b.name), h('small', {}, `@${b.owner}`)),
          raceTag(b.race),
          eloBadge(b),
        ),
        h('p', { class: 'bot-desc' }, b.desc),
        h(
          'div',
          { class: 'split-actions' },
          sendButton(b),
        ),
      );
    };

    const renderList = () => {
      const shown = bots.filter((b) => passes(filter, [b.race], `${b.name} @${b.owner} ${b.desc}`));
      if (loading) return list.replaceChildren(loader());
      const rows = pickRows(
        shown,
        (b) => [
          h('span', { class: 'bot-rank' }, `#${bots.indexOf(b) + 1}`),
          h('span', { class: 'match-side' }, h('span', { class: 'bot-avatar' }, avatar(b, 1, 30)), h('span', { class: 'match-side-name' }, h('b', {}, b.name), h('small', {}, `@${b.owner}`))),
          h(
            'span',
            {
              class: 'bot-tree',
              role: 'button',
              'data-tip': 'Tech tree',
              onclick: (e: Event) => {
                e.stopPropagation();
                app.audio.ui('click');
                app.manualScreen(true, () => {}, b.race ?? undefined);
              },
            },
            emblemCanvas(b.race, 20),
          ),
          h('b', { class: 'bot-elo' }, String(b.elo)),
        ],
        show,
        (b) => b.owner !== app.arena.session?.handle && (myBots().length ? openChallengeModal(b) : app.editorScreen({ newBot: true })),
      );
      list.replaceChildren(...rows);
      if (!rows.length) {
        list.replaceChildren(h('div', { class: 'card empty-box' }, icon('search', 28)));
        return;
      }
      const i = shown.findIndex((b) => b.ref === shownBot);
      (rows[i] ?? rows[0])!.click();
    };
    renderList();

    return {
      el: listDetail(
        [
          filterBar(app, filter, renderList),
          list,
        ],
        detail,
      ),
      dispose: () => preview?.dispose(),
    };
  };

  // ------------------------------------------------------------------ history

  const renderHistoryTab = (): View => {
    const me = app.arena.session?.handle;
    const groups: [HistoryFilter, (Node | string)[], ArenaMatch[]][] = [
      ['all', ['All'], matches],
      ['sent', [icon('attack', 13), 'Sent'], me ? matches.filter((m) => m.players[0]!.handle === me) : []],
      ['received', [icon('hold', 13), 'Received'], me ? matches.filter((m) => m.players.slice(1).some((p) => p.handle === me)) : []],
    ];
    const shown = groups.filter(([k, , ms]) => k === 'all' || ms.length);
    if (!shown.some(([k]) => k === historyFilter)) historyFilter = 'all';
    const browser = replayBrowser(app, {
      top: [
        shown.length > 1
          ? h(
              'div',
              { class: 'seg-tabs' },
              ...shown.map(([k, label, ms]) =>
                h('button', { type: 'button', class: historyFilter === k ? 'active' : '', onclick: () => { app.audio.ui('click'); historyFilter = k; render(); } }, ...label, h('small', {}, String(ms.length))),
              ),
            )
          : null,
      ],
      empty: () => h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => go('bots') }, 'Ladder'),
      filter,
    });
    if (!loading) browser.set(groups.find(([k]) => k === historyFilter)![2]);
    return browser;
  };

  // ------------------------------------------------------------------ account

  const renderAccountTab = (s: AuthSession): HTMLElement => {
    const p = app.arena.profile;

    const digestOn = (p?.digest_pref ?? 'daily') === 'daily';
    const toggleDigest = async () => {
      try {
        await app.arena.setDigestPref(digestOn ? 'off' : 'daily');
        render();
      } catch (e) {
        showToast((e as Error).message, 'err');
      }
    };
    const myBots = bots.filter((b) => b.owner === s.handle && !isHouse(b.owner, 'bots', b.id));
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
                h('span', { class: 'mchip' }, icon('mail', 14), p.email),
                h('span', { class: `mchip ${p.email_verified ? 'good' : 'warn'}` }, icon(p.email_verified ? 'check' : 'warn', 14), p.email_verified ? 'Verified' : 'Unverified'),
                p.github_linked ? h('span', { class: 'mchip accent' }, 'GitHub') : null,
              )
            : null,
        ),
        h('button', { type: 'button', class: 'mbtn danger compact', onclick: () => { app.arena.logout(); render(); } }, 'Sign Out'),
      ),
      h(
        'label',
        { class: 'card setting-row', 'data-tip': 'One email a day when your bots were challenged' },
        h('h3', {}, icon('mail', 14), ' Daily battle digest'),
        h('input', { type: 'checkbox', class: 'switch', role: 'switch', checked: digestOn, disabled: !app.arena.configured, onchange: () => void toggleDigest() }),
      ),
      h(
        'div',
        { class: 'card' },
        h(
          'div',
          { class: 'card-head' },
          h('h3', {}, icon('edit', 14), ' Creations'),
          h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => openEditor() }, icon('edit', 14), 'Editor'),
        ),
        h(
          'div',
          { class: 'creation-row' },
          h('span', { class: 'creation-kind', 'data-tip': 'Bots' }, icon('bot'), h('b', {}, String(myBots.length))),
          myBots.length
            ? h('div', { class: 'my-bots' }, ...myBots.map((b) => h('span', { class: 'mchip accent my-bot' }, avatar(b, 1, 24), `${b.name} · ${b.elo}`)))
            : h('span', { class: 'muted small' }, '∅'),
        ),
        h(
          'div',
          { class: 'creation-row' },
          h('span', { class: 'creation-kind', 'data-tip': 'Races' }, icon('race'), h('b', {}, myRaces ? String(myRaces.length) : '…')),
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
            : h('span', { class: 'muted small' }, myRaces ? '∅' : loader()),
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
      .then((c) => (myRaces = c.races.filter((r) => !isHouse(handle, 'races', r.id))))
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
    view?.dispose();
    const s = app.arena.session;
    if (tab === 'account' && !s) tab = 'bots';
    const body: View = tab === 'bots' ? renderBotsTab() : tab === 'history' ? renderHistoryTab() : { el: s ? renderAccountTab(s) : h('div', {}), dispose: () => {} };
    view = body;
    const next = mpScreen(app, tab, go, toastMsg ? h('div', { class: `notice ${toastMsg.kind === 'ok' ? 'ok' : 'err'}` }, toastMsg.text) : null, body.el);
    root.replaceChildren(...next.childNodes);
  };

  render();
  void refresh(false);
  return { el: root, dispose: () => view?.dispose() };
}

// ------------------------------------------------------------------ Replay archive (no login needed)

export function createReplayArchiveScreen(app: App): { el: HTMLElement; dispose: () => void } {
  const urlIn = h('input', { type: 'text', placeholder: 'Replay link or match ID', spellcheck: false }) as HTMLInputElement;
  const watchRef = async () => {
    const ref = urlIn.value.trim();
    if (!ref) return;
    app.audio.ui('click');
    try {
      await app.launchReplay(await app.arena.fetchReplay(ref), ref);
    } catch (e) {
      browser.fail((e as Error).message);
    }
  };
  const browser = replayBrowser(app, {
    top: [h('div', { class: 'row replay-link' }, urlIn, h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => void watchRef() }, icon('play', 14), 'Watch'))],
    empty: () => h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => app.multiplayerMenu('bots') }, 'Bot Arena'),
  });

  const openLocalFile = () => {
    const input = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' } }) as HTMLInputElement;
    input.addEventListener('change', async () => {
      const f = input.files?.[0];
      input.remove();
      if (!f) return;
      try {
        await app.launchReplay(parseReplay(await f.text()));
      } catch (e) {
        browser.fail((e as Error).message);
      }
    });
    document.body.appendChild(input);
    input.click();
  };

  void app.arena.fetchArena(false).then((d) => browser.set(d.matches), (e) => browser.fail((e as Error).message));
  return {
    el: screenShell(app, 'Replays', () => app.mainMenu(), [h('button', { type: 'button', class: 'mbtn compact', onclick: openLocalFile }, icon('folder', 14), 'Open file')], h('div', { class: 'arena-wrap' }, browser.el)),
    dispose: browser.dispose,
  };
}
