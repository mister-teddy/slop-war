import { RACES, RACE_IDS } from '@slopwar/engine/data/index.ts';
import type { EntityDef, RaceId } from '@slopwar/engine/data/types.ts';
import type { Game } from '@slopwar/engine/game.ts';
import { MAPS, loadMap } from '@slopwar/engine/map/maps.ts';
import type { PlayerSetup } from '@slopwar/engine/player.ts';
import { DRAFT_OWNER, botInfo, botName, defaultBotRef, accountBotRef, playableBots, startGame } from '../net/content.ts';
import { HOUSE_OWNER, parseRef } from '@slopwar/api';
import { LocalSession, type Session } from '../net/session.ts';
import { ArenaClient, resolveApiUrl } from '../net/arena-api.ts';
import { IS_COPY, openOnRecordingBuild, type ReplayOpenOptions } from '../net/builds.ts';
import { AudioEngine } from '../audio/audio.ts';
import { SpriteCache } from '../render/sprites.ts';
import { GameScreen, type GameResult } from './gamescreen.ts';
import { loadSettings, saveSettings, type Settings } from './settings.ts';
import { enter, exit, h } from './ui.ts';
import { icon } from '../components/icon.ts';
import type { IconId } from '../ui/icons.ts';
import { openMultiplayer as openLiveLobby } from './lobby.ts';
import { battlefield, matchIsland } from '../components/battlefield.ts';
import { explainSeize } from '../components/seize.ts';
import { openModal } from '../components/modal.ts';
import { lobby, slotRow, speedPicker, swatch, teamSelect } from '../components/match-lobby.ts';
import { mapPicker } from '../components/map-picker.ts';
import { select } from '../components/select.ts';
import { dropdown, pickFace } from '../components/dropdown.ts';
import { botAvatar, botOption } from '../components/bot-avatar.ts';
import { card, cardScreen, holdScroll, screenShell } from '../components/shell.ts';
import { Space } from '../components/space.ts';
import { racePicker, type RacePick } from '../components/race-picker.ts';
import { ReplaySession, recordingOf, type ReplayFile } from '../net/replay.ts';
import { createStartScreen } from './startscreen.ts';
import { createManualScreen } from './manual.ts';
import { createEditorScreen, type EditorStart } from './editor.ts';
import { editorAddress, pageOf, placeOf, type Address } from './address.ts';
import { createArenaScreen, createReplayArchiveScreen, type ArenaTab } from './arena.ts';
import { fmtDur, replayButton, shareButton, timelineBadge } from '../components/match.ts';
import { emblemCanvas } from '../components/emblem.ts';
import { openAuthModal } from './auth.ts';
import { createCreditsScreen } from './credits.ts';
import { defaultServerUrl } from '../net/client.ts';

export const GAME_TITLE = 'Slop War';
const SKIRMISH_KEY = 'slop-war:skirmish';
export const VERSION = '0.1.0';

interface SlotCfg {
  race: RacePick;
  color: number;
  team: number;
  /** pinned bot ref (`owner/id@version`); null for you */
  bot: string | null;
}

/** What a history entry remembers: whether a page of ours comes before it, and whether it is a game. */
export type Entry = { inApp?: boolean; game?: boolean };

export interface ModalOptions {
  canClose?: () => boolean;
  onClose?: () => void;
}

export class App {
  root: HTMLElement;
  settings: Settings;
  audio: AudioEngine;
  arena: ArenaClient;
  space = new Space();
  screen: HTMLElement | null = null;
  /** the page `screen` is, so moving within it doesn't play its entrance again */
  private page: string | null = null;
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
  /** The Skirmish lobby's armies: one canvas, so a change of player or map doesn't start it over. */
  private field = battlefield(() => ({ map: this.skirmish.map, forces: this.skirmish.slots }));
  skirmish = {
    map: MAPS[0].id,
    speed: 1,
    slots: [] as SlotCfg[],
  };

  /** `route` opens the page the address bar names. */
  constructor(root: HTMLElement, route: () => void) {
    this.root = root;
    root.append(this.space.el);
    this.settings = loadSettings();
    this.space.lowFx = this.settings.lowFx;
    this.audio = new AudioEngine(this.settings);
    this.arena = new ArenaClient(() => resolveApiUrl(this.settings.apiUrl));
    this.skirmish.slots = [
      { race: RACE_IDS[0] ?? 'random', color: 1, team: 0, bot: null },
      { race: 'random', color: 0, team: 1, bot: defaultBotRef() },
    ];
    try {
      const saved = JSON.parse(localStorage.getItem(SKIRMISH_KEY) ?? 'null');
      if (saved && Array.isArray(saved.slots) && saved.slots.length >= 2 && MAPS.some((m) => m.id === saved.map)) {
        this.skirmish.map = saved.map;
        this.skirmish.speed = Number(saved.speed) || 1;
        this.skirmish.slots = saved.slots;
        for (const [i, sl] of this.skirmish.slots.entries()) {
          if (sl.race !== 'random' && !RACES[sl.race]) sl.race = 'random';
          sl.bot = i === 0 ? null : parseRef(sl.bot ?? '') && parseRef(sl.bot ?? '')!.owner !== HOUSE_OWNER ? sl.bot : accountBotRef(botInfo(sl.bot)?.id ?? '') ?? defaultBotRef();
        }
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
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !this.layers.length) return;
      e.stopImmediatePropagation();
      this.closeTop();
    }, true);
    const unlock = () => this.audio.unlock();
    window.addEventListener('pointerdown', unlock, { once: false, passive: true });
    window.addEventListener('keydown', unlock, { once: false });
  }

  /** A fresh canvas (safe to show in several places at once). */
  iconCanvas(def: EntityDef, color: number, px: number): HTMLCanvasElement {
    const src = this.icons.icon(def, color, px * 2);
    const c = h('canvas', { width: src.width, height: src.height, style: { width: `${px}px`, height: `${px}px` } });
    c.getContext('2d')!.drawImage(src, 0, 0);
    return c;
  }

  private closeTop(): void {
    const top = this.layers.at(-1);
    if (top) top();
    else if (this.game) this.ingameMenu(this.game);
  }

  /** A page's own Back button: what is open over it closes first, then the page before it, or the star map when it was opened directly. */
  leave(): void {
    if (this.layers.length) this.closeTop();
    else if (this.entry.state.inApp) history.back();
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

  /** Register something Back or Escape should close first; `close` calls the unregister function this returns. */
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
  modal(el: HTMLElement, opts: ModalOptions = {}): (handover?: boolean) => void {
    const close = (handover = false): void => {
      if (!handover && opts.canClose?.() === false) return;
      off();
      exit(el);
      if (!handover) opts.onClose?.();
    };
    const off = this.pushLayer(close);
    el.classList.add('overlay');
    this.root.appendChild(el);
    enter(el);
    return close;
  }

  show(el: HTMLElement, address: Address, dispose?: () => void): void {
    this.locate(address);
    if (this.parked && this.parked.el !== el) this.parked.dispose?.();
    this.parked = null;
    this.screenDispose?.();
    this.screenDispose = dispose ?? null;
    const old = this.screen;
    const scroll = holdScroll(old);
    this.screen = el;
    this.root.appendChild(el);
    if (this.page === pageOf(address)) {
      old?.remove();
      scroll(el);
      return;
    }
    this.page = pageOf(address);
    if (old) exit(old);
    enter(el);
    this.space.visit(placeOf(address), el);
  }

  // ------------------------------------------------------------------ star map

  mainMenu(notice?: { text: string; kind: 'ok' | 'err' }): void {
    this.audio.startMusic();
    const view = createStartScreen(this, notice);
    this.show(view.el, '', view.dispose);
  }

  // ------------------------------------------------------------------ multiplayer arena & replay archive

  /** `challenge`: the `owner/id` of a bot to fight, from a digest email. */
  multiplayerMenu(tab: ArenaTab = 'bots', challenge?: string | null): void {
    const view = createArenaScreen(this, tab, challenge);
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
    const createRace = () => this.editorScreen({ newRace: true });
    const slots = sk.slots.map((s, i) =>
      slotRow(
        swatch(s.color),
        i === 0
          ? dropdown(this, [{ key: 'you', face: (px: number) => pickFace(icon('user', px * 0.7), this.arena.session?.handle ?? 'You') }], 'you', () => {}, { label: 'You', disabled: true })
          : select(this, playableBots().map((b) => botOption(this, b, b.ref, s.color)), s.bot ?? '', (v) => {
              s.bot = v;
              const race = botInfo(v)?.race;
              if (race && RACES[race]) s.race = race as RaceId;
              rerender();
            }, 'Bot that controls this player'),
        racePicker(this, s.race, (r) => { s.race = r; rerender(); }, { disabled: i > 0 && !!botInfo(s.bot)?.race, create: createRace }),
        teamSelect(this, info.players, s.team, (t) => (s.team = t)),
        i === 0
          ? null
          : h('button', { type: 'button', class: 'qbtn', 'aria-label': 'Remove', onclick: () => { sk.slots.splice(i, 1); rerender(); } }, icon('cancel', 14)),
      ),
    );
    const addPlayer = () => {
      const used = new Set(sk.slots.map((s) => s.color));
      const color = [0, 2, 3, 4, 5, 6, 7, 1].find((c) => !used.has(c)) ?? 0;
      sk.slots.push({ race: 'random', color, team: sk.slots.length, bot: defaultBotRef() });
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
        lobby(
          this.field,
          [
            h(
              'section',
              { class: 'card' },
              h('h3', {}, 'Players'),
              ...slots,
              sk.slots.length < info.players ? h('button', { type: 'button', class: 'mbtn compact', onclick: addPlayer }, icon('plus', 14), 'Add computer') : null,
            ),
          ],
          [
            mapPicker(sk.map, (id) => { sk.map = id; rerender(); }),
            speedPicker(this, sk.speed, (v) => (sk.speed = v)),
            h('button', { type: 'button', class: 'mbtn primary lobby-start', onclick: () => void this.startSkirmish() }, icon('attack', 16), 'Start'),
          ],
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
      game = await this.opening(this.field, startGame({ map: loadMap(sk.map), players, seed }));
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
    if (this.screen) exit(this.screen);
    this.screen = this.page = null;
    this.space.sleep();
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
      onTakeControl: (s, units) => this.requestTakeControl(s, units),
      initialCamera: opts?.initialCamera,
    });
    this.game = gs;
    gs.start();
  }

  /** The match's field floats alone in space until its game is ready. */
  private async opening<T>(field: HTMLElement, ready: Promise<T>): Promise<T> {
    const island = matchIsland(field);
    this.root.append(island);
    this.space.clear(true);
    try {
      return await ready;
    } finally {
      this.space.clear(false);
      exit(island);
    }
  }

  /** Launch a replay directly (no login required). Optionally seek & prompt Take Control. */
  async launchReplay(
    source: ReplayFile | Promise<ReplayFile>,
    sourceRef?: string,
    opts?: ReplayOpenOptions & { returnHere?: boolean },
  ): Promise<void> {
    let match: ReplayFile | null = null;
    const open = async () => {
      match = await source;
      return (await openOnRecordingBuild(match, sourceRef, opts)) ? null : ReplaySession.open(match, sourceRef);
    };
    const rs = await this.opening(battlefield(() => match && { map: match.map, forces: match.players }), open());
    if (!rs) return;
    this.launch(rs, { park: !!opts?.returnHere });
    rs.paused = !!opts?.promptTakeover;
    const arrived = !opts?.seekTick || (await rs.seek(opts.seekTick));
    if (opts?.promptTakeover && arrived && this.game?.session === rs) this.requestTakeControl(this.game, opts.units);
  }

  // ------------------------------------------------------------------ mid-replay Take Control (login required)

  /** Without `units` the watcher picks a seat to play alone; with them, they play those next to the bot. */
  requestTakeControl(gs: GameScreen, units?: number[]): void {
    if (!(gs.session instanceof ReplaySession)) return;
    const rs = gs.session;
    const wasPaused = rs.paused;
    rs.paused = true;
    if (rs.heading !== null) void rs.seek(rs.game.tick);
    const go = () => {
      const lead = units && rs.game.get(units[0]!);
      if (lead) void this.executeTakeControl(gs, rs, lead.owner, units);
      else this.openSeatPicker(gs, rs);
    };

    if (!this.arena.session) {
      openAuthModal(this, {
        reason: 'Login to take control',
        pendingTakeover: rs.sourceRef ? { replayRef: rs.sourceRef, tick: rs.game.tick, units } : undefined,
        onSuccess: go,
        onCancel: () => {
          rs.paused = wasPaused;
        },
      });
      return;
    }
    go();
  }

  private openSeatPicker(gs: GameScreen, rs: ReplaySession): void {
    const g = rs.game;
    const meHandle = this.arena.session?.handle.toLowerCase();
    const seats = g.seats.map((p) => {
      const isMe =
        !!meHandle &&
        (p.name.toLowerCase() === meHandle || parseRef(p.bot ?? '')?.owner === meHandle);
      return h(
        'button',
        {
          type: 'button',
          class: 'seat-pick' + (isMe ? ' on' : ''),
          disabled: p.defeated,
          onclick: () => {
            cancel(true);
            void this.executeTakeControl(gs, rs, p.index);
          },
        },
        botAvatar(this, { race: p.race }, 64, p.color),
        h(
          'div',
          {},
          h('div', { class: 'seat-name' }, h('b', {}, p.name), isMe ? h('span', { class: 'mchip good' }, 'You') : null),
          h('div', { class: 'man-cost-row' }, emblemCanvas(p.race, 20), h('span', {}, h('i', { class: 'ico min' }), String(Math.floor(p.minerals))), h('span', {}, h('i', { class: 'ico sup' }), `${Math.ceil(p.supplyUsed)}/${p.supplyMax}`)),
        ),
        icon(p.defeated ? 'cancel' : 'play', 20),
      );
    });

    const mins = Math.floor(g.time / 60);
    const secs = String(Math.floor(g.time % 60)).padStart(2, '0');
    const cancel = openModal(this, '', [icon('clock'), ` ${mins}:${secs} Take control`], [h('div', { class: 'modal-body' }, ...seats)], { onClose: () => (rs.paused = false) });
  }

  /** A stand-in bot may take a moment to load, and the button is still there to be pressed again. */
  private handingOver = false;
  private async executeTakeControl(gs: GameScreen, rs: ReplaySession, seat: number, units?: number[]): Promise<void> {
    if (this.handingOver) return;
    this.handingOver = true;
    const cam = gs.renderer.cam;
    const savedCam = { x: cam.centerX, y: cam.centerY, zoom: cam.zoom };
    try {
      const live = await rs.takeControl(seat, units);
      this.launch(live, { initialCamera: savedCam });
      const game = this.game!;
      const seized = units?.flatMap((id) => live.game.get(id) ?? []);
      if (seized) {
        game.ctl.select(seized);
        game.ctl.centerOnSelection();
        explainSeize(this, game, seized);
      } else {
        game.hud.message(`Controlling ${live.game.players[seat]!.name}`, 'info');
        this.audio.ui('complete');
      }
    } catch (e) {
      gs.hud.message((e as Error).message, 'error');
    } finally {
      this.handingOver = false;
    }
  }

  // ------------------------------------------------------------------ in-game menu

  ingameMenu(gs: GameScreen, wasPaused = gs.session.paused): void {
    const s = gs.session;
    if (!s.online) s.paused = true;
    const isReplay = s instanceof ReplaySession;
    const item = (label: string, ic: IconId, run: () => void, cls = '', handover = true) =>
      h('button', { type: 'button', class: `mbtn ${cls}`, onclick: () => { close(handover); run(); } }, icon(ic, 16), label);
    const again = () => this.ingameMenu(gs, wasPaused);
    const close = openModal(
      this,
      '',
      [s.online ? 'Menu' : 'Paused'],
      [
        h(
          'div',
          { class: 'modal-body' },
          item('Resume', 'play', () => {}, 'primary', false),
          isReplay ? item('Take control', 'attack', () => this.requestTakeControl(gs)) : null,
          s.localPlayer >= 0 && !s.online ? replayButton(`slop-war-${s.game.tick}.json`, () => recordingOf(s)) : null,
          document.fullscreenEnabled ? item('Fullscreen', 'fullscreen', toggleFullscreen, '', false) : null,
          item('Settings', 'settings', () => this.settingsScreen(again)),
          item('Wiki', 'book', () => this.wikiOverlay(undefined, again)),
          s.localPlayer >= 0 ? item('Surrender', 'rally', () => s.issue({ c: 'surrender' }), 'danger', false) : null,
          item(this.parked ? 'Back' : 'Star map', 'back', () => { if (s.online) s.issue({ c: 'leave' }); this.quitGame(); }),
        ),
      ],
      { onClose: () => { if (!s.online) s.paused = wasPaused; } },
    );
  }

  /** Ends the game and goes back past its history entry. */
  quitGame(): void {
    this.game?.dispose();
    this.game = null;
    const p = this.parked;
    this.afterGame = p ? () => this.show(p.el, p.address, p.dispose ?? undefined) : () => this.mainMenu();
    history.back();
  }

  // ------------------------------------------------------------------ end screen

  /** Sends a match the player finished to History, where it waits for the daily job to re-run it, and gives its id. Drafts can't be re-run, nor can the simulation of an older build. */
  private recordMatch(s: LocalSession): (() => Promise<string>) | null {
    const handle = this.arena.session?.handle;
    const g = s.game;
    const published = (ref: string | null | undefined) => !!ref && parseRef(ref)?.owner !== DRAFT_OWNER;
    if (!handle || IS_COPY || !g.setups.every((p) => published(p.raceRef) && (!p.bot || published(p.bot)))) return null;
    const played = { by: handle, map: g.map.id, players: g.setups, seed: g.seed, log: s.log, ticks: g.tick };
    return () => this.arena.submitMatch(s.timeline ? { kind: 'timeline', ...played, takeovers: s.timeline.takeovers } : { kind: 'skirmish', ...played });
  }

  endScreen(r: GameResult): void {
    const { session } = r;
    const g = session.game;
    const replay = session instanceof ReplaySession ? session : null;
    const spectator = session.localPlayer < 0;
    const shown = performance.now();
    const ref = replay?.ref;
    const save = ref ? () => ref : session instanceof LocalSession ? this.recordMatch(session) : null;
    const count = (tip: string, face: Node, of: (s: Game['players'][number]['stats']) => number) =>
      ({ head: h('th', { 'data-tip': tip }, face), of });
    const columns = [
      count('Gathered', h('i', { class: 'ico min' }), (s) => s.mineralsGathered + s.gasGathered),
      count('Units trained', icon('unit', 16), (s) => s.unitsProduced),
      count('Kills', icon('attack', 16), (s) => s.unitsKilled + s.buildingsKilled),
      count('Losses', icon('cancel', 16), (s) => s.unitsLost + s.buildingsLost),
    ];
    const close = openModal(
      this,
      'modal-mid result' + (r.won || spectator ? '' : ' lost'),
      [spectator ? 'Replay over' : r.draw ? 'Draw' : r.won ? 'Victory' : 'Defeat'],
      [
        h(
          'div',
          { class: 'modal-body' },
          battlefield(() => ({ map: g.map.id, forces: g.seats.map((p) => ({ race: p.race, color: p.color, team: p.team, ...(g.winners.length ? { won: g.winners.includes(p.index) } : {}) })) })),
          replay?.replay.meta?.summary ? h('p', { class: 'muted' }, replay.replay.meta.summary) : null,
          h(
            'table',
            { class: 'stats-table' },
            h('tr', {}, h('th', {}, icon('clock', 14), ` ${fmtDur(g.time)}`), ...columns.map((c) => c.head)),
            ...g.seats.map((p) =>
              h(
                'tr',
                {},
                h('td', {}, swatch(p.color), emblemCanvas(p.race, 22), h('b', {}, p.name), g.winners.includes(p.index) ? icon('crown', 16) : null),
                ...columns.map((c) => h('td', {}, String(c.of(p.stats)))),
              ),
            ),
          ),
          replay?.milestones.length
            ? h('div', { class: 'match-transcript' }, ...replay.milestones.slice(0, 8).map((ms) => h('span', { class: `ms-pill ${ms.kind}` }, h('b', {}, fmtDur(ms.time)), ` ${ms.text}`)))
            : null,
        ),
        h(
          'div',
          { class: 'row' },
          replay
            ? h('button', { type: 'button', class: 'mbtn', onclick: () => {
                close(true);
                this.launchReplay(replay.replay, replay.sourceRef, { seekTick: replay.turningPointTick, promptTakeover: true }).catch((e: Error) => this.game?.hud.message(e.message, 'error'));
              } }, icon('attack', 14), 'Take control')
            : null,
          replayButton(`slop-war-${g.map.id}-${g.tick}.json`, () => replay?.replay ?? recordingOf(session)),
          save ? shareButton(save) : null,
          h('button', { type: 'button', class: 'mbtn primary', onclick: () => { close(true); this.quitGame(); } }, this.parked ? 'Back' : 'Star map'),
        ),
      ],
      {
        head: [timelineBadge(session, 'mchip accent')],
        // the click that ended the match must not also close its result
        canClose: () => performance.now() - shown > 900,
      },
    );
    if (!spectator) this.audio.say(r.won ? 'Victory' : 'Defeat');
  }

  // ------------------------------------------------------------------ settings

  settingsScreen(overlayClosed?: () => void): void {
    const s = this.settings;
    const save = () => {
      saveSettings(s);
      this.audio.applySettings();
      this.space.lowFx = s.lowFx;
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

    const room = h('button', { type: 'button', class: 'mbtn compact', disabled: !s.server, onclick: () => { this.audio.ui('click'); openLiveLobby(this); } }, icon('chat', 14), 'Open Live Room');
    const el = cardScreen(
      this,
      'Settings',
      card('Audio', range('Master volume', 'master', 0, 1, 0.05), range('Effects', 'sfx', 0, 1, 0.05), range('Music', 'music', 0, 1, 0.05), toggle('Spoken announcements', 'voice')),
      card('Controls', range('Scroll speed', 'scrollSpeed', 0.4, 2.5, 0.1), toggle('Edge scrolling (mouse)', 'edgeScroll'), toggle('Show tips at the start of a game', 'tips')),
      card('Graphics',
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
      card('Multiplayer',
        h('label', { class: 'field' }, 'Name', h('input', { type: 'text', value: s.name, maxLength: 20, oninput: (e: Event) => { s.name = (e.target as HTMLInputElement).value.slice(0, 20); save(); } })),
        h('label', { class: 'field' }, 'Live Room server', h('input', { type: 'url', value: s.server, placeholder: defaultServerUrl(), spellcheck: false, oninput: (e: Event) => { const v = (e.target as HTMLInputElement).value.trim(); s.server = v === defaultServerUrl() ? '' : v; room.disabled = !s.server; save(); } })),
        overlayClosed ? null : room,
      ),
    );
    if (overlayClosed) this.modal(el, { onClose: overlayClosed });
    else this.show(el, '?settings');
  }

  // ------------------------------------------------------------------ unified Field Manual & Credits

  /** The Wiki at a tab or a race. */
  manualScreen(at = ''): void {
    const view = createManualScreen(this, { at });
    this.show(view.el, `?manual=${at}`, view.dispose);
  }

  /** The Wiki over the current screen. */
  wikiOverlay(race?: RaceId, onClose?: () => void): void {
    const view = createManualScreen(this, { overlay: true, at: race });
    this.modal(view.el, {
      onClose: () => {
        view.dispose();
        onClose?.();
      },
    });
  }

  aboutScreen(): void {
    this.show(createCreditsScreen(this), '?credits');
  }
}

export function toggleFullscreen(): void {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  else {
    void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    const so = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    so.lock?.('landscape').catch(() => {});
  }
}
