// Multiplayer: the bot ladder, ranked matches (queued for the daily job and played here right
// away), match history with no-login replays and Take Control, the account, and the replay archive.

import { RACES, RACE_IDS } from '@slopwar/engine/data/index.ts';
import type { RaceId } from '@slopwar/engine/data/types.ts';
import { MAPS } from '@slopwar/engine/map/maps.ts';
import { parseReplay, type QueuedMatch } from '@slopwar/engine/replay.ts';
import { START_ELO, byline, contentKey, isHouse, type RaceCatalogEntry } from '@slopwar/api';
import { queuedReplay, type ArenaBot, type ArenaMatch, type AuthSession } from '../net/arena-api.ts';
import { pinRaces, userCatalog } from '../net/content.ts';
import { battlefield, emptyField } from '../components/battlefield.ts';
import { botAvatar, botTip } from '../components/bot-avatar.ts';
import { botDesk } from '../components/bot-desk.ts';
import type { App } from './app.ts';
import type { EditorStart } from './editor.ts';
import { openAuthModal } from './auth.ts';
import { dropdown, pickFace } from '../components/dropdown.ts';
import { emblemCanvas } from '../components/emblem.ts';
import { mpScreen } from './mp-shell.ts';
import { h } from './ui.ts';
import { tabs } from '../components/tabs.ts';
import { icon } from '../components/icon.ts';
import { openModal } from '../components/modal.ts';
import { mapPicker } from '../components/map-picker.ts';
import { nameTag } from '../components/match.ts';
import { duel } from '../components/match-lobby.ts';
import { holdScroll, screenShell } from '../components/shell.ts';
import { matchReplay, replayBrowser } from '../components/replay-browser.ts';
import { replayPreview } from '../components/replay-preview.ts';
import { detailPanel, listDetail, pickRows } from '../components/list-detail.ts';
import { racePicker } from '../components/race-picker.ts';
import { filterBar, newFilter, passes } from '../components/filter-bar.ts';
import { loader } from '../components/loader.ts';

export const ARENA_TABS = ['bots', 'history', 'account'] as const;
export type ArenaTab = (typeof ARENA_TABS)[number];
type HistoryFilter = 'all' | 'sent' | 'received';

/** Race emblem with its name (or "Any race"). */
function raceTag(race?: RaceId): HTMLElement {
  return h('span', { class: 'race-tag' }, emblemCanvas(race ?? null, 16), race ? RACES[race].name : 'Any race');
}

/** Elo with a tooltip explaining it and the record. */
function eloBadge(b: { elo: number; wins: number; losses: number }): HTMLElement {
  const games = b.wins + b.losses;
  const pct = games ? `${Math.round((b.wins / games) * 100)}%` : '–%';
  const tip = `Elo rating: skill from ranked results. Everyone starts at ${START_ELO}; beating stronger bots gains more. Bots also fight on their own.\n${b.wins}W-${b.losses}L · ${pct}`;
  return h('div', { class: 'bot-elo', 'data-tip': tip, tabindex: 0 }, h('b', {}, String(b.elo)), h('small', {}, 'ELO'));
}

export function createArenaScreen(app: App, initialTab: ArenaTab = 'bots', rival?: string | null): { el: HTMLElement; dispose: () => void } {
  let tab: ArenaTab = initialTab;
  let bots: ArenaBot[] = [];
  let matches: ArenaMatch[] = [];
  let loading = true;
  const filter = newFilter();
  let historyFilter: HistoryFilter = 'all';
  let toastMsg: { text: string; kind: 'ok' | 'err' } | null = null;
  let shownBot = '';
  let view: { dispose: () => void } | null = null;

  const root = h('div', { class: 'screen' });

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

  const openEditor = (start?: EditorStart) => {
    app.audio.ui('click');
    app.editorScreen(start);
  };

  /** Fights `target` with a bot of yours, after signing in and making your first bot if needed. */
  const challenge = (target: ArenaBot): void => {
    if (!app.arena.session) openAuthModal(app, { onSuccess: () => void refresh(false).then(() => challenge(target)) });
    else if (myBots().length) openChallengeModal(target);
    else openEditor({ newBot: true });
  };

  const openChallengeModal = (target: ArenaBot) => {
    // the match playing behind it may use older races
    view?.dispose();
    view = null;
    const options = myBots();
    let myBot = options[0]!;
    const lastRace = app.skirmish.slots[0]?.race;
    let myRace: RaceId = myBot.race ?? (lastRace && lastRace !== 'random' ? lastRace : RACE_IDS[0]!);
    let theirRace: RaceId = target.race ?? RACE_IDS[1] ?? RACE_IDS[0]!;
    let mapId = MAPS[0]!.id;
    let busy = false;
    let err = '';

    const field = battlefield(() => ({ map: mapId, forces: [{ race: myRace, color: 1, team: 0 }, { race: theirRace, color: 0, team: 1 }] }));
    const body = h('div', { class: 'modal-body' });
    const close = openModal(app, 'modal-mid', [icon('attack'), ` Challenge ${target.name}`], [body], { canClose: () => !busy, onClose: () => render() });

    const renderModal = () => {
      /** Queues the ranked match and shows it here: the daily job gets the same result. */
      const fight = async () => {
        busy = true;
        err = '';
        renderModal();
        try {
          const players = pinRaces([
            { name: myBot.name, race: myRace, color: 1, team: 0, bot: myBot.ref },
            { name: target.name, race: theirRace, color: 0, team: 1, bot: target.ref },
          ]);
          const match: QueuedMatch = { kind: 'ranked', by: myBot.owner, map: mapId, players };
          const id = await app.arena.submitMatch(match);
          await app.launchReplay(queuedReplay(id, match));
          close(true);
        } catch (e) {
          busy = false;
          err = (e as Error).message;
          app.audio.ui('error');
          renderModal();
        }
      };

      const raceRow = (bot: ArenaBot, cur: RaceId, set: (r: RaceId) => void) =>
        racePicker(app, cur, (r) => { set(r); renderModal(); }, { random: false, label: bot.race ? botTip(bot) : undefined, disabled: !!bot.race || busy });

      const botPicker = (list: ArenaBot[], cur: ArenaBot, color: number, set: (b: ArenaBot) => void) =>
        dropdown(
          app,
          list.map((b) => ({ key: b, face: (px: number) => pickFace(botAvatar(app, b, px, color), b.name, `${byline('bots', b)} · ${b.elo} Elo`) })),
          cur,
          (b) => { set(b); renderModal(); },
          { label: botTip(cur), disabled: list.length < 2 || busy },
        );

      body.replaceChildren(
        field,
        duel(
          [botPicker(options, myBot, 1, (b) => { myBot = b; myRace = b.race ?? myRace; }), raceRow(myBot, myRace, (r) => (myRace = r))],
          [botPicker([target], target, 0, () => {}), raceRow(target, theirRace, (r) => (theirRace = r))],
        ),
        mapPicker(mapId, (id) => {
          app.audio.ui('click');
          mapId = id;
          renderModal();
        }, { disabled: busy }),
        ...(err ? [h('div', { class: 'notice err' }, err)] : []),
        h(
          'button',
          { type: 'button', class: 'mbtn primary', disabled: busy || !app.arena.profile?.email_verified, 'data-tip': app.arena.profile?.email_verified ? (target.owner === myBot.owner ? 'No Elo at stake' : 'Ranked') : 'Verify your email first', onclick: () => void fight() },
          ...(busy ? [loader()] : [icon('attack', 14), 'Fight']),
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
      const desk = botDesk(() => b);
      const last = matches.find((m) => m.players.some((x) => x.bot === b.ref));
      preview = last ? replayPreview(desk, () => matchReplay(app, last)) : null;
      detail.replaceChildren(
        preview?.el ?? h('div', { class: 'replay-preview' }, desk),
        h(
          'div',
          { class: 'bot-head' },
          botAvatar(app, b, 48),
          nameTag(b.name, byline('bots', b)),
          raceTag(b.race),
          eloBadge(b),
        ),
        h('p', { class: 'bot-desc' }, b.desc),
        h(
          'div',
          { class: 'split-actions' },
          b.owner === app.arena.session?.handle ? h('button', { type: 'button', class: 'mbtn compact', onclick: () => openEditor({ bot: b.id }) }, icon('edit', 14), 'Edit') : null,
          h('button', { type: 'button', class: 'mbtn primary', onclick: () => { app.audio.ui('click'); challenge(b); } }, icon('attack', 14), 'Challenge'),
        ),
      );
    };

    const renderList = () => {
      const shown = bots.filter((b) => passes(filter, [b.race ?? null], `${b.name} ${byline('bots', b)} ${b.desc}`));
      if (loading) return list.replaceChildren(loader());
      const rows = pickRows(
        shown,
        (b) => [
          h('span', { class: 'bot-rank', 'data-rank': bots.indexOf(b) + 1 }, String(bots.indexOf(b) + 1)),
          h('span', { class: 'match-side' }, botAvatar(app, b, 36), nameTag(b.name, byline('bots', b))),
          h(
            'span',
            {
              class: 'bot-tree',
              role: 'button',
              'data-tip': 'Tech tree',
              onclick: (e: Event) => {
                e.stopPropagation();
                app.audio.ui('click');
                app.wikiOverlay(b.race);
              },
            },
            emblemCanvas(b.race ?? null, 20),
          ),
          h('b', { class: 'bot-elo' }, String(b.elo)),
        ],
        show,
        challenge,
      );
      list.replaceChildren(...rows);
      if (!rows.length) {
        list.replaceChildren(emptyField(icon('search', 28)));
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
    const sender = (m: ArenaMatch) => m.players.find((p) => !p.bot) ?? (m.auto ? undefined : m.players[0]);
    const groups: [HistoryFilter, (Node | string)[], ArenaMatch[]][] = [
      ['all', ['All'], matches],
      ['sent', [icon('attack', 13), 'Sent'], me ? matches.filter((m) => sender(m)?.handle === me) : []],
      ['received', [icon('hold', 13), 'Received'], me ? matches.filter((m) => m.players.some((p) => p !== sender(m) && p.handle === me)) : []],
    ];
    const shown = groups.filter(([k, , ms]) => k === 'all' || ms.length);
    if (!shown.some(([k]) => k === historyFilter)) historyFilter = 'all';
    const browser = replayBrowser(app, {
      top: [
        shown.length > 1 ? tabs(app, shown.map(([k, label, ms]) => [k, ...label, h('small', {}, String(ms.length))] as const), historyFilter, (k) => { historyFilter = k; render(); }) : null,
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
        { class: 'card setting-row', 'data-tip': 'An email with the results after your bots fought' },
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
            ? h('div', { class: 'my-bots' }, ...myBots.map((b) => h('span', { class: 'mchip accent my-bot' }, botAvatar(app, b, 24), `${b.name} · ${b.elo}`)))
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
                    { type: 'button', class: 'mchip accent my-bot', title: 'Edit', onclick: () => openEditor({ race: r.id }) },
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

  const go = (to: ArenaTab) => {
    tab = to;
    app.locate(`?arena=${to}`);
    render();
  };

  const render = () => {
    view?.dispose();
    const s = app.arena.session;
    if (tab === 'account' && !s) tab = 'bots';
    const body: View = tab === 'bots' ? renderBotsTab() : tab === 'history' ? renderHistoryTab() : { el: s ? renderAccountTab(s) : h('div', {}), dispose: () => {} };
    view = body;
    const next = mpScreen(app, tab, go, toastMsg ? h('div', { class: `notice ${toastMsg.kind === 'ok' ? 'ok' : 'err'}` }, toastMsg.text) : null, body.el);
    const scroll = holdScroll(root);
    root.replaceChildren(...next.childNodes);
    scroll(root);
  };

  render();
  void refresh(false).then(() => {
    const target = bots.find((b) => contentKey(b) === rival);
    if (target && root.isConnected) challenge(target);
  });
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
      await app.launchReplay(app.arena.fetchReplay(ref), ref);
    } catch (e) {
      browser.fail((e as Error).message);
    }
  };
  const browser = replayBrowser(app, {
    top: [h('div', { class: 'row' }, urlIn, h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => void watchRef() }, icon('play', 14), 'Watch'))],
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
    el: screenShell(app, 'Replays', [h('button', { type: 'button', class: 'mbtn compact', onclick: openLocalFile }, icon('folder', 14), 'Open file')], browser.el),
    dispose: browser.dispose,
  };
}
