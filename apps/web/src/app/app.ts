import { TEAM_COLORS } from '@slopwar/engine/constants.ts';
import { RACES, RACE_IDS, DEFS, unitDefsFor } from '@slopwar/engine/data/index.ts';
import type { EntityDef, RaceId } from '@slopwar/engine/data/types.ts';
import type { Game } from '@slopwar/engine/game.ts';
import { MAPS, loadMap } from '@slopwar/engine/map/maps.ts';
import type { PlayerSetup } from '@slopwar/engine/player.ts';
import { DRAFT_OWNER, botInfo, botName, defaultBotRef, houseBotRef, playableBots, startGame } from '../net/content.ts';
import { HOUSE_OWNER, parseRef } from '@slopwar/api';
import { LocalSession, type Session } from '../net/session.ts';
import { ArenaClient, resolveApiUrl } from '../net/arena-api.ts';
import { BUILD, openOnRecordingBuild, type ReplayOpenOptions } from '../net/builds.ts';
import { AudioEngine } from '../audio/audio.ts';
import { SpriteCache } from '../render/sprites.ts';
import { GameScreen, type GameResult } from './gamescreen.ts';
import { loadSettings, saveSettings, type Settings } from './settings.ts';
import { h } from './ui.ts';
import { icon } from '../components/icon.ts';
import { loader } from '../components/loader.ts';
import { openMultiplayer as openLiveLobby } from './lobby.ts';
import { modalHead } from '../components/modal.ts';
import { mapPicker } from '../components/map-picker.ts';
import { select } from '../components/select.ts';
import { dropdown, pickFace } from '../components/dropdown.ts';
import { botOption } from '../components/bot-avatar.ts';
import { pageHead, screenShell } from '../components/shell.ts';
import { racePicker, type RacePick } from '../components/race-picker.ts';
import { ReplaySession, makeReplay, parseReplay, type ReplayFile } from '../net/replay.ts';
import { createStartScreen } from './startscreen.ts';
import { createManualScreen } from './manual.ts';
import { createEditorScreen, type EditorStart } from './editor.ts';
import { editorAddress, pageOf, type Address } from './address.ts';
import { createArenaScreen, createReplayArchiveScreen, type ArenaTab } from './arena.ts';
import { replayButton } from '../components/match.ts';
import { emblemCanvas } from '../components/emblem.ts';
import { openAuthModal } from './auth.ts';
import { defaultServerUrl } from '../net/client.ts';

export const GAME_TITLE = 'Slop War';
const SKIRMISH_KEY = 'slop-war:skirmish';
export const VERSION = '0.1.0';

interface SlotCfg {
  name: string;
  race: RacePick;
  color: number;
  team: number;
  /** pinned bot ref (`owner/id@version`); null for you */
  bot: string | null;
}

/** What a history entry remembers: whether a page of ours comes before it, and whether it is a game. */
export type Entry = { inApp?: boolean; game?: boolean };

export class App {
  root: HTMLElement;
  settings: Settings;
  audio: AudioEngine;
  arena: ArenaClient;
  screen: HTMLElement | null = null;
  private screenDispose: (() => void) | null = null;
  /** the history entry being shown, to restore when Back only closed something */
  private entry: { state: Entry; url: string } = { state: {}, url: location.href };
  /** what to show once quitting a game has left its history entry */
  private afterGame: (() => void) | null = null;
  /** the screen a game was launched over, kept alive to return to (the Editor after a test replay) */
  private parked: { el: HTMLElement; address: Address; dispose: (() => void) | null } | null = null;
  /** open overlays, topmost last; Browser Back closes the topmost first */
  private layers: (() => void)[] = [];
  game: GameScreen | null = null;
  private icons = new SpriteCache(2, 1.5);
  skirmish = {
    map: MAPS[0].id,
    speed: 1,
    slots: [] as SlotCfg[],
  };

  /** `route` opens the page the address bar names. */
  constructor(root: HTMLElement, route: () => void) {
    this.root = root;
    this.settings = loadSettings();
    this.audio = new AudioEngine(this.settings);
    this.arena = new ArenaClient(() => resolveApiUrl(this.settings.apiUrl));
    this.skirmish.slots = [
      { name: this.arena.session?.handle ?? this.settings.name, race: RACE_IDS[0] ?? 'random', color: 1, team: 0, bot: null },
      { name: 'Computer', race: 'random', color: 0, team: 1, bot: defaultBotRef() },
    ];
    try {
      const saved = JSON.parse(localStorage.getItem(SKIRMISH_KEY) ?? 'null');
      if (saved && Array.isArray(saved.slots) && saved.slots.length >= 2 && MAPS.some((m) => m.id === saved.map)) {
        this.skirmish.map = saved.map;
        this.skirmish.speed = Number(saved.speed) || 1;
        this.skirmish.slots = saved.slots;
        for (const [i, sl] of this.skirmish.slots.entries()) {
          if (sl.race !== 'random' && !RACES[sl.race]) sl.race = 'random';
          sl.bot = i === 0 ? null : parseRef(sl.bot ?? '') && parseRef(sl.bot ?? '')!.owner !== HOUSE_OWNER ? sl.bot : houseBotRef(botInfo(sl.bot)?.id ?? '') ?? defaultBotRef();
        }
        this.skirmish.slots[0].name = this.arena.session?.handle ?? this.settings.name;
      }
    } catch {
      // ignore unreadable saved config
    }
    window.addEventListener('popstate', () => {
      const next = this.afterGame;
      this.afterGame = null;
      if (next) next();
      else if (this.layers.length || this.game) {
        // Back closed an overlay or paused the game, so the page stays where it was
        history.pushState(this.entry.state, '', this.entry.url);
        this.closeTop();
      } else route();
    });
    const unlock = () => this.audio.unlock();
    window.addEventListener('pointerdown', unlock, { once: false, passive: true });
    window.addEventListener('keydown', unlock, { once: false });
  }

  /** A fresh canvas (safe to show in several places at once). */
  iconCanvas(def: EntityDef, color: number, px: number): HTMLCanvasElement {
    const src = this.icons.icon(def, color, px);
    const c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    c.getContext('2d')!.drawImage(src, 0, 0);
    return c;
  }

  private closeTop(): void {
    const top = this.layers.pop();
    if (top) top();
    else if (this.game) this.ingameMenu(this.game);
  }

  /** A page's own Back button: the page before it, or the star map when it was opened directly. */
  leave(): void {
    this.layers = [];
    if (this.entry.state.inApp) history.back();
    else this.mainMenu();
  }

  /** Name the page in the address bar, so a reload opens it again. */
  locate(address: Address): void {
    this.enter({ inApp: true }, address || location.pathname, pageOf(address) === pageOf(location.search));
  }

  private enter(state: Entry, url: string, replace: boolean): void {
    if (replace) history.replaceState({ inApp: (history.state as Entry | null)?.inApp }, '', url);
    else history.pushState(state, '', url);
    this.entry = { state: history.state as Entry, url };
  }

  /** Register something Browser Back should close first (popped before it runs); returns the unregister function. */
  pushLayer(close: () => void): () => void {
    this.layers.push(close);
    return () => {
      this.layers = this.layers.filter((x) => x !== close);
    };
  }

  /**
   * Show an overlay; Browser Back closes it like its ✕. Returns its close function;
   * `close(true)` hands over to another view (skips canClose and onClose).
   */
  modal(el: HTMLElement, opts: { canClose?: () => boolean; onClose?: () => void } = {}): (handover?: boolean) => void {
    const close = (handover = false): void => {
      if (!handover && opts.canClose && !opts.canClose()) return;
      off();
      el.remove();
      if (!handover) opts.onClose?.();
    };
    // Back pops this layer before running it; a modal that refuses to close stays on top.
    const layer = (): void => {
      close();
      if (el.isConnected) this.layers.push(layer);
    };
    const off = this.pushLayer(layer);
    this.root.appendChild(el);
    return close;
  }

  show(el: HTMLElement, address: Address, dispose?: () => void): void {
    this.locate(address);
    if (this.parked && this.parked.el !== el) this.parked.dispose?.();
    this.parked = null;
    this.screenDispose?.();
    this.screenDispose = dispose ?? null;
    this.screen?.remove();
    this.screen = el;
    this.root.appendChild(el);
  }

  // ------------------------------------------------------------------ StarCraft-style start screen

  mainMenu(notice?: { text: string; kind: 'ok' | 'err' }): void {
    this.audio.startMusic();
    const view = createStartScreen(this, notice);
    this.show(view.el, '', view.dispose);
  }

  // ------------------------------------------------------------------ multiplayer arena & replay archive

  multiplayerMenu(tab: ArenaTab = 'bots'): void {
    const view = createArenaScreen(this, tab);
    this.show(view.el, `?arena=${tab}`, view.dispose);
  }

  editorScreen(start?: EditorStart): void {
    const view = createEditorScreen(this, start);
    this.show(view.el, editorAddress(start), view.dispose);
  }

  replayArchiveScreen(): void {
    const view = createReplayArchiveScreen(this);
    this.show(view.el, '?replays', view.dispose);
  }

  // ------------------------------------------------------------------ skirmish

  /** Published bots load once, the first time Skirmish opens. */
  private botsFetched = false;

  skirmishMenu(): void {
    const sk = this.skirmish;
    const info = MAPS.find((m) => m.id === sk.map) ?? MAPS[0];
    sk.slots = sk.slots.slice(0, info.players);
    const rerender = () => this.skirmishMenu();
    const teams = Array.from({ length: info.players }, (_, t) => ({ value: String(t), label: `Team ${t + 1}` }));
    const createRace = () => this.editorScreen({ newRace: true });
    const slots = sk.slots.map((s, i) =>
      h(
        'div',
        { class: 'slot' },
        h('span', { class: 'swatch', style: { background: TEAM_COLORS[s.color].main } }),
        i === 0
          ? dropdown(this, [{ key: 'you', face: (px: number) => pickFace(icon('user', px * 0.7), this.arena.session?.handle ?? 'You') }], 'you', () => {}, { label: 'You', disabled: true })
          : select(this, playableBots().map((b) => botOption(this, b, b.ref, s.color)), s.bot ?? '', (v) => {
              s.bot = v;
              const race = botInfo(v)?.race;
              if (race && RACES[race]) s.race = race as RaceId;
              rerender();
            }, 'Bot that controls this player'),
        racePicker(this, s.race, (r) => { s.race = r; rerender(); }, { disabled: i > 0 && !!botInfo(s.bot)?.race, create: createRace }),
        select(this, teams, String(s.team), (v) => (s.team = Number(v)), 'Team this player fights on'),
        i === 0
          ? h('span', {})
          : h('button', { type: 'button', class: 'qbtn', 'aria-label': 'Remove', onclick: () => { sk.slots.splice(i, 1); rerender(); } }, icon('cancel', 14)),
      ),
    );
    const addPlayer = () => {
      const used = new Set(sk.slots.map((s) => s.color));
      const color = [0, 2, 3, 4, 5, 6, 7, 1].find((c) => !used.has(c)) ?? 0;
      sk.slots.push({ name: 'Computer', race: 'random', color, team: sk.slots.length, bot: defaultBotRef() });
      rerender();
    };

    if (!this.botsFetched) {
      this.botsFetched = true;
      void this.arena.fetchArena().then(() => document.querySelector('.lobby') && rerender());
    }
    this.show(
      screenShell(
        this,
        'Skirmish',
        [],
        h(
          'div',
          { class: 'lobby' },
          h(
            'section',
            { class: 'card lobby-players' },
            h('h3', {}, 'Players'),
            ...slots,
            sk.slots.length < info.players ? h('button', { type: 'button', class: 'mbtn compact', onclick: addPlayer }, icon('plus', 14), 'Add computer') : null,
          ),
          h(
            'section',
            { class: 'card lobby-map' },
            h('h3', {}, 'Map'),
            mapPicker(sk.map, (id) => { sk.map = id; rerender(); }),
            h('label', { class: 'field' }, 'Game speed', select(this, [
              { value: '0.75', label: 'Slower' },
              { value: '1', label: 'Normal' },
              { value: '1.4', label: 'Faster' },
            ], String(sk.speed), (v) => (sk.speed = Number(v)), null)),
            h('button', { type: 'button', class: 'mbtn primary lobby-start', onclick: () => void this.startSkirmish() }, icon('attack', 16), 'Start'),
          ),
        ),
      ),
      '?skirmish',
    );
  }

  async startSkirmish(): Promise<void> {
    const sk = this.skirmish;
    try {
      localStorage.setItem(SKIRMISH_KEY, JSON.stringify(sk));
    } catch {
      // storage unavailable
    }
    const seed = (Math.random() * 2 ** 31) | 0;
    const rnd = (r: RacePick): RaceId => (r === 'random' ? RACE_IDS[Math.floor(Math.random() * RACE_IDS.length)] : r);
    const players: PlayerSetup[] = sk.slots.map((s, i) => ({
      name: i === 0 ? this.arena.session?.handle || this.settings.name || 'Commander' : botName(s.bot),
      race: rnd(s.race),
      color: s.color,
      team: s.team,
      bot: i === 0 ? null : s.bot,
    }));
    if (players.some((p, i) => i > 0 && !p.bot)) {
      this.mainMenu({ text: 'Bots are offline: connect once to download them', kind: 'err' });
      return;
    }
    if (new Set(players.map((p) => p.team)).size < 2 && players.length > 1) players.forEach((p, i) => (p.team = i));
    let game: Game;
    try {
      game = await startGame({ map: loadMap(sk.map), players, seed });
    } catch (e) {
      this.mainMenu({ text: (e as Error).message, kind: 'err' });
      return;
    }
    const session = new LocalSession(game, 0);
    session.speed = sk.speed;
    this.launch(session);
  }

  launch(session: Session, opts?: { initialCamera?: { x: number; y: number; zoom: number }; park?: boolean }): void {
    if (opts?.park && this.screen) this.parked = { el: this.screen, address: location.search as Address, dispose: this.screenDispose };
    else this.screenDispose?.();
    this.screenDispose = null;
    this.screen?.remove();
    this.screen = null;
    // A game is its own history entry, so Back pauses it. A replay with an address can be reloaded; other games return to the page they began on.
    const ref = session instanceof ReplaySession ? session.sourceRef : undefined;
    if (!(history.state as Entry | null)?.game) this.enter({ inApp: true, game: true }, ref ? `?replay=${encodeURIComponent(ref)}` : location.search || location.pathname, false);
    this.game?.dispose();
    this.audio.stopMusic();
    this.audio.startMusic();
    const gs = new GameScreen(this.root, {
      session,
      settings: this.settings,
      audio: this.audio,
      onMenu: (s) => this.ingameMenu(s),
      onEnd: (r) => this.endScreen(r),
      onTakeControl: (s) => this.requestTakeControl(s),
      initialCamera: opts?.initialCamera,
    });
    this.game = gs;
    gs.start();
  }

  /** Launch a replay directly (no login required). Optionally seek & prompt Take Control. */
  async launchReplay(
    replay: ReplayFile,
    sourceRef?: string,
    opts?: ReplayOpenOptions & { returnHere?: boolean },
  ): Promise<void> {
    if (await openOnRecordingBuild(replay, sourceRef, opts)) return;
    const rs = await ReplaySession.open(replay, sourceRef);
    this.launch(rs, { park: !!opts?.returnHere });
    rs.paused = !!opts?.promptTakeover;
    const arrived = !opts?.seekTick || (await rs.seek(opts.seekTick));
    if (opts?.promptTakeover && arrived && this.game?.session === rs) {
      if (opts.autoSeat !== undefined && this.arena.session) {
        await this.executeTakeControl(this.game, rs, opts.autoSeat);
      } else {
        this.requestTakeControl(this.game);
      }
    }
  }

  // ------------------------------------------------------------------ mid-replay Take Control (login required)

  requestTakeControl(gs: GameScreen): void {
    if (!(gs.session instanceof ReplaySession)) return;
    const rs = gs.session;
    const wasPaused = rs.paused;
    rs.paused = true;
    if (rs.seeking) void rs.seek(rs.game.tick);

    if (!this.arena.session) {
      openAuthModal(this, {
        reason: 'Login to take control',
        pendingTakeover: rs.sourceRef ? { replayRef: rs.sourceRef, tick: rs.game.tick } : undefined,
        onSuccess: () => this.openSeatPicker(gs, rs),
        onCancel: () => {
          rs.paused = wasPaused;
        },
      });
      return;
    }
    this.openSeatPicker(gs, rs);
  }

  private openSeatPicker(gs: GameScreen, rs: ReplaySession): void {
    const g = rs.game;
    const meHandle = this.arena.session?.handle.toLowerCase();
    const overlay = h('div', { class: 'screen overlay modal-backdrop' });
    const cancel = this.modal(overlay, { onClose: () => (rs.paused = false) });
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) cancel();
    });

    const seats = g.seats.map((p) => {
      const race = RACES[p.race];
      const poster = unitDefsFor(p.race).find((d) => d.trainable && !d.worker && d.weapons) ?? DEFS[race.worker]!;
      const isMe =
        !!meHandle &&
        (p.name.toLowerCase() === meHandle || parseRef(p.bot ?? '')?.owner === meHandle);
      return h(
        'button',
        {
          type: 'button',
          class: 'seat-pick rts-bezel' + (isMe ? ' mine' : ''),
          disabled: p.defeated,
          onclick: () => {
            cancel(true);
            this.executeTakeControl(gs, rs, p.index).catch((e: Error) => alert(`Could not take control: ${e.message}`));
          },
        },
        this.iconCanvas(poster, p.color, 64),
        h(
          'div',
          { class: 'seat-info' },
          h('div', {}, h('b', {}, p.name), isMe ? h('span', { class: 'mchip good', style: { marginLeft: '6px' } }, 'YOU') : null),
          h('div', { class: 'muted small seat-stats' }, emblemCanvas(p.race, 16), ` ◆ ${Math.floor(p.minerals)} · ⌂ ${Math.ceil(p.supplyUsed)}/${p.supplyMax}`),
        ),
        h('span', { class: 'seat-cta' }, p.defeated ? 'Defeated' : 'Command'),
      );
    });

    const mins = Math.floor(g.time / 60);
    const secs = String(Math.floor(g.time % 60)).padStart(2, '0');
    overlay.appendChild(
      h(
        'div',
        { class: 'modal-box rts-bezel' },
        modalHead([icon('clock'), ` ${mins}:${secs} Take Control`], () => cancel()),
        h('div', { class: 'seat-list' }, ...seats),
      ),
    );
  }

  private async executeTakeControl(gs: GameScreen, rs: ReplaySession, seat: number): Promise<void> {
    const cam = gs.renderer.cam;
    const savedCam = { x: cam.centerX, y: cam.centerY, zoom: cam.zoom };
    const live = await rs.takeControl(seat);
    this.launch(live, { initialCamera: savedCam });
    this.game?.hud.message(`Controlling ${live.game.players[seat]?.name ?? 'forces'}`, 'info');
    this.audio.ui('complete');
  }

  // ------------------------------------------------------------------ in-game menu

  ingameMenu(gs: GameScreen, wasPaused = gs.session.paused): void {
    const s = gs.session;
    if (!s.online) s.paused = true;
    let close: (handover?: boolean) => void = () => {};
    const isReplay = s instanceof ReplaySession;
    const overlay = h(
      'div',
      { class: 'screen overlay' },
      h(
        'div',
        { class: 'menu', style: { maxWidth: '420px' } },
        h('div', { class: 'title' }, h('h1', { style: { fontSize: '28px' } }, s.online ? 'Menu' : isReplay ? 'Replay Paused' : 'Paused')),
        isReplay
          ? h('button', { class: 'mbtn primary', onclick: () => { close(true); this.requestTakeControl(gs); } }, icon('attack', 14), 'Take Control')
          : null,
        s.localPlayer >= 0 && !s.online && s.log.length >= 0
          ? replayButton(`slop-war-${s.game.tick}.json`, () => makeReplay(s.game, s.game.setups, s.log, BUILD))
          : null,
        h('button', { class: isReplay ? 'mbtn' : 'mbtn primary', onclick: () => close() }, 'Resume'),
        document.fullscreenEnabled ? h('button', { class: 'mbtn', onclick: () => toggleFullscreen() }, document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen') : null,
        h('button', { class: 'mbtn', onclick: () => { close(true); this.settingsScreen(() => this.ingameMenu(gs, wasPaused)); } }, 'Settings'),
        h('button', { class: 'mbtn', onclick: () => { close(true); this.wikiOverlay(undefined, () => this.ingameMenu(gs, wasPaused)); } }, 'Wiki'),
        s.localPlayer >= 0 ? h('button', { class: 'mbtn danger', onclick: () => { s.issue({ c: 'surrender' }); close(); } }, 'Surrender') : null,
        h('button', { class: 'mbtn danger', onclick: () => { if (s.online) s.issue({ c: 'leave' }); close(true); this.quitGame(); } }, this.parked ? 'Back' : 'Quit to Star Map'),
      ),
    );
    close = this.modal(overlay, { onClose: () => { if (!s.online) s.paused = wasPaused; } });
  }

  /** Ends the game and goes back past its history entry, then shows `next`. */
  quitGame(next?: () => void): void {
    this.game?.dispose();
    this.game = null;
    const p = this.parked;
    this.afterGame = next ?? (p ? () => this.show(p.el, p.address, p.dispose ?? undefined) : () => this.mainMenu());
    history.back();
  }

  // ------------------------------------------------------------------ end screen

  /** Sends a finished Skirmish to History, where it shows once the daily job has re-run it. Drafts can't be re-run. */
  private recordSkirmish(s: LocalSession): HTMLElement | null {
    const handle = this.arena.session?.handle;
    const g = s.game;
    const published = (ref: string | null | undefined) => !!ref && parseRef(ref)?.owner !== DRAFT_OWNER;
    if (!handle || !g.setups.every((p) => published(p.raceRef) && (!p.bot || published(p.bot)))) return null;
    const el = h('div', { class: 'end-saved' }, loader());
    this.arena.submitMatch({ kind: 'skirmish', by: handle, map: g.map.id, players: g.setups, seed: g.seed, log: s.log, ticks: g.tick }).then(
      () => el.replaceChildren(h('span', { 'data-tip': 'In History after the next daily run' }, icon('upload', 18))),
      (e: Error) => el.replaceChildren(h('span', { class: 'err', 'data-tip': e.message }, icon('warn', 18))),
    );
    return el;
  }

  endScreen(r: GameResult): void {
    const g = r.session.game;
    const isReplay = r.session instanceof ReplaySession;
    const alt = r.session.alternateTimeline;
    const rows = g.seats.map((p) =>
      h(
        'tr',
        {},
        h('td', {}, h('span', { class: 'swatch', style: { background: TEAM_COLORS[p.color].main, marginRight: '6px' } }), `${p.name} (${RACES[p.race].name})`),
        h('td', {}, String(p.stats.mineralsGathered + p.stats.gasGathered)),
        h('td', {}, String(p.stats.unitsProduced)),
        h('td', {}, String(p.stats.unitsKilled + p.stats.buildingsKilled)),
        h('td', {}, String(p.stats.unitsLost + p.stats.buildingsLost)),
        h('td', {}, g.winners.includes(p.index) ? icon('crown', 14) : '-'),
      ),
    );
    const spectator = r.session.localPlayer < 0;
    const mins = Math.floor(g.time / 60);
    const secs = Math.floor(g.time % 60).toString().padStart(2, '0');
    const bannerLabel = spectator ? 'REPLAY COMPLETE' : r.draw ? 'DRAW' : r.won ? 'VICTORY' : 'DEFEAT';

    const replayRef = isReplay ? (r.session as ReplaySession) : null;
    const milestones = replayRef?.milestones ?? [];

    let close: (handover?: boolean) => void = () => {};
    const overlay = h(
      'div',
      { class: 'screen overlay' },
      h(
        'div',
        { class: 'menu' },
        alt ? h('div', { class: 'kicker', style: { textAlign: 'center' } }, `⑂ ${alt.seatName}`) : null,
        h('div', { class: 'banner ' + (spectator ? 'win' : r.won ? 'win' : 'lose') }, bannerLabel),
        r.session instanceof LocalSession && !alt ? this.recordSkirmish(r.session) : null,
        h('p', { class: 'muted', style: { textAlign: 'center', margin: '0' } }, `⏱ ${mins}:${secs}${replayRef?.replay.meta?.summary ? ` · ${replayRef.replay.meta.summary}` : ''}`),
        h(
          'div',
          { class: 'card' },
          h('table', { class: 'stats-table' },
            h('tr', {}, h('th', {}, 'Player'), h('th', {}, 'Resources'), h('th', {}, 'Units'), h('th', {}, 'Kills'), h('th', {}, 'Losses'), h('th', {}, '')),
            ...rows,
          ),
        ),
        milestones.length
          ? h(
              'div',
              { class: 'card' },
              h('h3', {}, 'Turning Points'),
              h(
                'div',
                { class: 'match-transcript' },
                ...milestones.slice(0, 8).map((ms) =>
                  h('span', { class: `ms-pill ${ms.kind}` }, h('code', {}, `${Math.floor(ms.time / 60)}:${String(ms.time % 60).padStart(2, '0')}`), ' ', ms.text),
                ),
              ),
            )
          : null,
        replayRef
          ? h(
              'div',
              { class: 'row' },
              h(
                'button',
                {
                  class: 'mbtn primary',
                  onclick: () => {
                    close(true);
                    this.launchReplay(replayRef.replay, replayRef.sourceRef, {
                      seekTick: replayRef.turningPointTick,
                      promptTakeover: true,
                    }).catch((e: Error) => alert(`Could not open replay: ${e.message}`));
                  },
                },
                '⚔ Take Control',
              ),
              replayButton(`slop-war-${g.tick}.json`, () => replayRef.replay),
            )
          : null,
        !spectator
          ? h(
              'div',
              { class: 'row' },
              replayButton(`slop-war-${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}.json`, () =>
                makeReplay(g, g.setups, r.session.log, BUILD, alt ? { meta: { forkedFrom: alt.fromMatch, forkedAtTick: alt.startedAtTick } } : undefined),
              ),
            )
          : null,
        h('div', { class: 'row' },
          h('button', { class: 'mbtn', onclick: () => close() }, 'Keep watching'),
          h('button', { class: 'mbtn', onclick: () => { close(true); this.quitGame(() => this.multiplayerMenu('history')); } }, 'Bot Arena'),
          h('button', { class: 'mbtn primary', onclick: () => { close(true); this.quitGame(); } }, this.parked ? 'Back' : 'Star Map'),
        ),
      ),
    );
    close = this.modal(overlay);
    if (!spectator) this.audio.say(r.won ? 'Victory' : 'Defeat');
  }

  // ------------------------------------------------------------------ settings

  settingsScreen(overlayClosed?: () => void): void {
    const s = this.settings;
    const save = () => {
      saveSettings(s);
      this.audio.applySettings();
      if (this.game) {
        this.game.input.edgeScroll = s.edgeScroll;
        this.game.input.scrollSpeed = s.scrollSpeed;
        this.game.ctl.view.showAllBars = s.allBars;
        this.game.renderer.fx.lowFx = s.lowFx;
        this.game.renderer.shake = s.shake;
        this.game.renderer.maxDpr = s.maxDpr;
        this.game.resize();
      }
    };
    const range = (label: string, key: 'master' | 'sfx' | 'music' | 'scrollSpeed', min: number, max: number, step: number) =>
      h('label', { class: 'field' }, label, h('input', { type: 'range', min, max, step, value: String(s[key]), oninput: (e: Event) => { s[key] = Number((e.target as HTMLInputElement).value); save(); } }));
    const toggle = (label: string, key: 'voice' | 'edgeScroll' | 'allBars' | 'lowFx' | 'shake' | 'tips') =>
      h('label', { class: 'toggle' }, label, h('input', { type: 'checkbox', checked: s[key], onchange: (e: Event) => { s[key] = (e.target as HTMLInputElement).checked; save(); } }));

    let done = () => this.leave();

    const room = h('button', { type: 'button', class: 'mbtn compact', disabled: !s.server, onclick: () => { this.audio.ui('click'); openLiveLobby(this); } }, icon('chat', 14), 'Open Live Room');
    const el = h(
      'div',
      { class: 'screen arena-screen' + (overlayClosed ? ' overlay' : '') },
      pageHead(this, 'Settings', () => done()),
      h(
        'div',
        { class: 'arena-wrap card-grid' },
        h('div', { class: 'card' }, h('h3', {}, 'Audio'), range('Master volume', 'master', 0, 1, 0.05), range('Effects', 'sfx', 0, 1, 0.05), range('Music', 'music', 0, 1, 0.05), toggle('Spoken announcements', 'voice')),
        h('div', { class: 'card' }, h('h3', {}, 'Controls'), range('Scroll speed', 'scrollSpeed', 0.4, 2.5, 0.1), toggle('Edge scrolling (mouse)', 'edgeScroll'), toggle('Show tips at the start of a game', 'tips')),
        h('div', { class: 'card' },
          h('h3', {}, 'Graphics'),
          toggle('Always show health bars', 'allBars'),
          toggle('Reduced effects (faster on old phones)', 'lowFx'),
          toggle('Camera shake on heavy hits', 'shake'),
          h('label', { class: 'field' }, 'Resolution', select(this, [
            { value: '1', label: 'Standard (fastest)' },
            { value: '1.5', label: 'High' },
            { value: '2', label: 'Retina' },
            { value: '3', label: 'Maximum' },
          ], String(s.maxDpr), (v) => { s.maxDpr = Number(v); save(); }, null)),
        ),
        h('div', { class: 'card' },
          h('h3', {}, 'Multiplayer'),
          h('label', { class: 'field' }, 'Name', h('input', { type: 'text', value: s.name, maxLength: 20, oninput: (e: Event) => { s.name = (e.target as HTMLInputElement).value.slice(0, 20); if (this.skirmish.slots[0]) this.skirmish.slots[0].name = s.name; save(); } })),
          h('label', { class: 'field' }, 'Live Room server', h('input', { type: 'url', value: s.server, placeholder: defaultServerUrl(), spellcheck: false, oninput: (e: Event) => { const v = (e.target as HTMLInputElement).value.trim(); s.server = v === defaultServerUrl() ? '' : v; room.disabled = !s.server; save(); } })),
          overlayClosed ? null : room,
        ),
      ),
    );
    if (overlayClosed) done = this.modal(el, { onClose: overlayClosed });
    else this.show(el, '?settings');
  }

  // ------------------------------------------------------------------ unified Field Manual & Credits

  /** The Wiki at a tab or a race. */
  manualScreen(at = ''): void {
    const view = createManualScreen(this, { at, onClose: () => this.leave() });
    this.show(view.el, `?manual=${at}`, view.dispose);
  }

  /** The Wiki over the current screen. */
  wikiOverlay(race?: RaceId, onClose?: () => void): void {
    const view = createManualScreen(this, { overlay: true, at: race, onClose: () => close() });
    const close = this.modal(view.el, {
      onClose: () => {
        view.dispose();
        onClose?.();
      },
    });
  }

  aboutScreen(): void {
    this.show(screenShell(this, 'Credits', [], h('div', { class: 'arena-wrap card-grid help' }, ...ABOUT.map(([title, html]) => h('div', { class: 'card' }, h('h3', {}, title), h('p', { html }))))), '?credits');
  }
}

const ABOUT: [string, string][] = [
  ['Game', `<b>${GAME_TITLE}</b> is a real-time strategy game whose races, units, buildings and bots are typed data, verified and auto-priced by <code>slop check</code>.`],
  ['Engine', 'The deterministic lockstep engine, canvas renderer, RTS HUD and procedural WebAudio are ported from <b>Bear War</b> (MIT). Unit and structure art and sounds are pure race data drawn by <code>@slopwar/render</code>.'],
  ['License', 'Released under the <b>MIT License</b>. Not affiliated with or endorsed by any commercial game publisher.'],
];

export function toggleFullscreen(): void {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  else {
    void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    const so = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    so.lock?.('landscape').catch(() => {});
  }
}
