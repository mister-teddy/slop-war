import { TEAM_COLORS } from '@slopwar/engine/constants.ts';
import { RACES, RACE_IDS, DEFS, unitDefsFor } from '@slopwar/engine/data/index.ts';
import type { EntityDef, RaceId } from '@slopwar/engine/data/types.ts';
import { Game } from '@slopwar/engine/game.ts';
import { MAPS, loadMap } from '@slopwar/engine/map/maps.ts';
import type { AIDifficulty, PlayerSetup } from '@slopwar/engine/player.ts';
import { LocalSession, type Session } from '../net/session.ts';
import { ArenaClient, resolveApiUrl } from '../net/arena-api.ts';
import { AudioEngine } from '../audio/audio.ts';
import { SpriteCache } from '../render/sprites.ts';
import { GameScreen, type GameResult } from './gamescreen.ts';
import { loadSettings, saveSettings, type Settings } from './settings.ts';
import { h, mapPreview, select } from './ui.ts';
import { ReplaySession, downloadText, makeReplay, parseReplay, type ReplayFile } from '../net/replay.ts';
import { createStartScreen } from './startscreen.ts';
import { createManualScreen } from './manual.ts';
import { createArenaScreen, createReplayArchiveScreen, openImproveBotModal, type ArenaTab } from './arena.ts';
import { openAuthModal } from './auth.ts';

export const GAME_TITLE = 'Slop War';
const SKIRMISH_KEY = 'slop-war:skirmish';
export const VERSION = '0.1.0';

type RacePick = RaceId | 'random';

interface SlotCfg {
  name: string;
  race: RacePick;
  color: number;
  team: number;
  ai: AIDifficulty | null;
}

export class App {
  root: HTMLElement;
  settings: Settings;
  audio: AudioEngine;
  arena: ArenaClient;
  screen: HTMLElement | null = null;
  private screenDispose: (() => void) | null = null;
  game: GameScreen | null = null;
  private icons = new SpriteCache(2, 1.5);
  skirmish = {
    map: MAPS[0].id,
    speed: 1,
    slots: [] as SlotCfg[],
  };

  constructor(root: HTMLElement) {
    this.root = root;
    this.settings = loadSettings();
    this.audio = new AudioEngine(this.settings);
    this.arena = new ArenaClient(() => resolveApiUrl(this.settings.apiUrl));
    this.skirmish.slots = [
      { name: this.arena.session?.handle ?? this.settings.name, race: RACE_IDS[0] ?? 'random', color: 1, team: 0, ai: null },
      { name: 'Computer', race: 'random', color: 0, team: 1, ai: 'normal' },
    ];
    try {
      const saved = JSON.parse(localStorage.getItem(SKIRMISH_KEY) ?? 'null');
      if (saved && Array.isArray(saved.slots) && saved.slots.length >= 2 && MAPS.some((m) => m.id === saved.map)) {
        this.skirmish.map = saved.map;
        this.skirmish.speed = Number(saved.speed) || 1;
        this.skirmish.slots = saved.slots;
        for (const sl of this.skirmish.slots) if (sl.race !== 'random' && !RACES[sl.race]) sl.race = 'random';
        this.skirmish.slots[0].name = this.arena.session?.handle ?? this.settings.name;
      }
    } catch {
      // ignore unreadable saved config
    }
    const unlock = () => this.audio.unlock();
    window.addEventListener('pointerdown', unlock, { once: false, passive: true });
    window.addEventListener('keydown', unlock, { once: false });
  }

  iconCanvas(def: EntityDef, color: number, px: number): HTMLCanvasElement {
    return this.icons.icon(def, color, px);
  }

  show(el: HTMLElement, dispose?: () => void): void {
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
    this.show(view.el, view.dispose);
  }

  // ------------------------------------------------------------------ multiplayer arena & replay archive

  multiplayerMenu(tab: ArenaTab = 'bots'): void {
    this.show(createArenaScreen(this, tab));
  }

  replayArchiveScreen(): void {
    this.show(createReplayArchiveScreen(this));
  }

  // ------------------------------------------------------------------ skirmish

  private raceOptions(): { value: string; label: string }[] {
    return [...RACE_IDS.map((r) => ({ value: r, label: RACES[r].name })), { value: 'random', label: 'Random' }];
  }

  skirmishMenu(): void {
    const sk = this.skirmish;
    const info = MAPS.find((m) => m.id === sk.map) ?? MAPS[0];
    const maxPlayers = info.players;
    sk.slots = sk.slots.slice(0, maxPlayers);
    const rerender = () => this.skirmishMenu();
    const slotsEl = h('div', {});
    sk.slots.forEach((s, i) => {
      const row = h(
        'div',
        { class: 'slot' },
        h('div', { class: 'who' }, i === 0 ? (this.arena.session?.handle ?? s.name) : 'Computer'),
        select(this.raceOptions(), s.race, (v) => (s.race = v as RacePick)),
        i === 0
          ? h('span', { class: 'muted small' }, 'You')
          : select(
              [
                { value: 'easy', label: 'Easy' },
                { value: 'normal', label: 'Normal' },
                { value: 'hard', label: 'Hard' },
                { value: 'brutal', label: 'Brutal' },
              ],
              s.ai ?? 'normal',
              (v) => (s.ai = v as AIDifficulty),
            ),
        select(
          Array.from({ length: maxPlayers }, (_, t) => ({ value: String(t), label: `Team ${t + 1}` })),
          String(s.team),
          (v) => (s.team = Number(v)),
        ),
        i === 0
          ? h('span', { class: 'swatch', style: { background: TEAM_COLORS[s.color].main } })
          : h('button', { class: 'qbtn', title: 'Remove', onclick: () => { sk.slots.splice(i, 1); rerender(); } }, '✕'),
      );
      slotsEl.appendChild(row);
    });
    const canAdd = sk.slots.length < maxPlayers;

    const header = h(
      'header',
      { class: 'page-head rts-bezel' },
      h(
        'div',
        { class: 'page-head-left' },
        h('button', { type: 'button', class: 'qbtn back-btn', onclick: () => { this.audio.ui('click'); this.mainMenu(); } }, '← Star Map'),
        h('div', {}, h('div', { class: 'kicker' }, 'OFFLINE COMBAT'), h('h1', { class: 'page-title' }, 'Skirmish vs AI')),
      ),
      h(
        'div',
        { class: 'page-head-right' },
        h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => this.startSkirmish() }, 'Launch Battle ▶'),
      ),
    );

    const m = h(
      'div',
      { class: 'menu' },
      h('div', { class: 'card' }, h('h3', {}, 'Choose your race'), this.raceCards(sk.slots[0].race, (r) => { sk.slots[0].race = r; rerender(); })),
      h(
        'div',
        { class: 'card' },
        h('h3', {}, 'Battlefield'),
        h(
          'div',
          { class: 'row' },
          h('label', { class: 'field' }, 'Map', select(MAPS.map((m) => ({ value: m.id, label: `${m.name} (${m.players}p)` })), sk.map, (v) => { sk.map = v; rerender(); })),
          h('label', { class: 'field' }, 'Game speed', select([
            { value: '0.75', label: 'Slower' },
            { value: '1', label: 'Normal' },
            { value: '1.4', label: 'Faster' },
          ], String(sk.speed), (v) => (sk.speed = Number(v)))),
        ),
        h('div', { class: 'map-row' }, mapPreview(sk.map, 150), h('p', { class: 'muted small' }, info.desc)),
      ),
      h(
        'div',
        { class: 'card' },
        h('h3', {}, 'Players'),
        slotsEl,
        canAdd
          ? h('button', { class: 'mbtn compact', onclick: () => {
              const used = new Set(sk.slots.map((s) => s.color));
              const color = [0, 2, 3, 4, 5, 6, 7, 1].find((c) => !used.has(c)) ?? 0;
              sk.slots.push({ name: 'Computer', race: 'random', color, team: sk.slots.length, ai: 'normal' });
              rerender();
            } }, '+ Add computer player')
          : null,
      ),
      h('div', { class: 'row' },
        h('button', { class: 'mbtn', onclick: () => this.mainMenu() }, '← Star Map'),
        h('button', { class: 'mbtn primary', onclick: () => this.startSkirmish() }, 'Start Battle ▶'),
      ),
    );
    this.show(h('div', { class: 'screen arena-screen' }, header, m));
  }

  private raceCards(cur: RacePick, pick: (r: RacePick) => void): HTMLElement {
    const wrap = h('div', { class: 'races' });
    for (const r of RACE_IDS) {
      const race = RACES[r];
      const poster = unitDefsFor(r).find((d) => d.trainable && !d.worker && d.weapons) ?? DEFS[race.worker];
      const icon = this.icons.icon(poster, 1, 128);
      const tags = [race.mechanics.build, race.mechanics.production, race.mechanics.sustain].join(' · ');
      const c = h('div', { class: 'race' + (cur === r ? ' sel' : ''), onclick: () => { this.audio.ui('click'); pick(r); } }, icon, h('b', {}, race.name), h('small', {}, tags));
      wrap.appendChild(c);
    }
    const rnd = h('div', { class: 'race' + (cur === 'random' ? ' sel' : ''), onclick: () => { this.audio.ui('click'); pick('random'); }, style: { gridColumn: '1 / -1' } }, h('b', {}, '🎲 Random Race'));
    wrap.appendChild(rnd);
    return wrap;
  }

  startSkirmish(): void {
    const sk = this.skirmish;
    try {
      localStorage.setItem(SKIRMISH_KEY, JSON.stringify(sk));
    } catch {
      // storage unavailable
    }
    const seed = (Math.random() * 2 ** 31) | 0;
    const rnd = (r: RacePick): RaceId => (r === 'random' ? RACE_IDS[Math.floor(Math.random() * RACE_IDS.length)] : r);
    const players: PlayerSetup[] = sk.slots.map((s, i) => ({
      name: i === 0 ? this.arena.session?.handle || this.settings.name || 'Commander' : `${(s.ai ?? 'normal')[0].toUpperCase()}${(s.ai ?? 'normal').slice(1)} AI`,
      race: rnd(s.race),
      color: s.color,
      team: s.team,
      ai: i === 0 ? null : s.ai ?? 'normal',
    }));
    if (new Set(players.map((p) => p.team)).size < 2 && players.length > 1) players.forEach((p, i) => (p.team = i));
    const game = new Game({ map: loadMap(sk.map), players, seed });
    const session = new LocalSession(game, 0);
    session.speed = sk.speed;
    this.launch(session);
  }

  launch(session: Session, opts?: { initialCamera?: { x: number; y: number; zoom: number } }): void {
    this.screenDispose?.();
    this.screenDispose = null;
    this.screen?.remove();
    this.screen = null;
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
  launchReplay(
    replay: ReplayFile,
    sourceRef?: string,
    opts?: { seekTick?: number; promptTakeover?: boolean; autoSeat?: number },
  ): void {
    const rs = new ReplaySession(replay, sourceRef);
    if (opts?.seekTick && opts.seekTick > 0) rs.seek(opts.seekTick);
    this.launch(rs);
    if (opts?.promptTakeover && this.game) {
      rs.paused = true;
      if (opts.autoSeat !== undefined && this.arena.session) {
        this.executeTakeControl(this.game, rs, opts.autoSeat);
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

    if (!this.arena.session) {
      openAuthModal(this, {
        reason: 'Sign in to take live control of an army from this exact moment in the replay.',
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
    const cancel = () => {
      overlay.remove();
      rs.paused = false;
    };
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) cancel();
    });

    const seats = g.players.map((p) => {
      const race = RACES[p.race];
      const poster = unitDefsFor(p.race).find((d) => d.trainable && !d.worker && d.weapons) ?? DEFS[race.worker]!;
      const isMe =
        !!meHandle &&
        (p.name.toLowerCase() === meHandle ||
          (p.index === 0 && rs.replay.meta?.challengerHandle?.toLowerCase() === meHandle) ||
          (p.index === 1 && rs.replay.meta?.defenderHandle?.toLowerCase() === meHandle));
      return h(
        'button',
        {
          type: 'button',
          class: 'seat-pick rts-bezel' + (isMe ? ' mine' : ''),
          disabled: p.defeated,
          onclick: () => {
            overlay.remove();
            this.executeTakeControl(gs, rs, p.index);
          },
        },
        this.icons.icon(poster, p.color, 64),
        h(
          'div',
          { class: 'seat-info' },
          h('div', {}, h('b', {}, p.name), isMe ? h('span', { class: 'mchip good', style: { marginLeft: '6px' } }, 'YOUR BOT') : null),
          h('div', { class: 'muted small' }, `${race.name} · ◆ ${Math.floor(p.minerals)} · ⌂ ${Math.ceil(p.supplyUsed)}/${p.supplyMax}`),
        ),
        h('span', { class: 'seat-cta' }, p.defeated ? 'Defeated' : 'Command ▶'),
      );
    });

    const mins = Math.floor(g.time / 60);
    const secs = String(Math.floor(g.time % 60)).padStart(2, '0');
    overlay.appendChild(
      h(
        'div',
        { class: 'modal-box rts-bezel' },
        h(
          'div',
          { class: 'modal-head' },
          h('div', {}, h('div', { class: 'kicker' }, `TAKE CONTROL AT ${mins}:${secs}`), h('h2', {}, 'Choose Command Seat')),
          h('button', { type: 'button', class: 'qbtn', onclick: cancel }, '✕'),
        ),
        h('p', { class: 'muted small', style: { marginTop: '0' } }, 'The opponent switches to live AI and reacts to your every move. Official bot rankings remain unchanged.'),
        h('div', { class: 'seat-list' }, ...seats),
      ),
    );
    this.root.appendChild(overlay);
  }

  private executeTakeControl(gs: GameScreen, rs: ReplaySession, seat: number): void {
    const cam = gs.renderer.cam;
    const savedCam = { x: cam.centerX, y: cam.centerY, zoom: cam.zoom };
    const live = rs.takeControl(seat);
    this.launch(live, { initialCamera: savedCam });
    this.game?.hud.message(`Command online — controlling ${live.game.players[seat]?.name ?? 'forces'} (Alternate Timeline)`, 'info');
    this.audio.ui('complete');
  }

  // ------------------------------------------------------------------ in-game menu

  ingameMenu(gs: GameScreen): void {
    const s = gs.session;
    const wasPaused = s.paused;
    if (!s.online) s.paused = true;
    const close = () => {
      if (!s.online) s.paused = wasPaused;
      overlay.remove();
    };
    const isReplay = s instanceof ReplaySession;
    const overlay = h(
      'div',
      { class: 'screen overlay' },
      h(
        'div',
        { class: 'menu', style: { maxWidth: '420px' } },
        h('div', { class: 'title' }, h('h1', { style: { fontSize: '28px' } }, s.online ? 'Menu' : isReplay ? 'Replay Paused' : 'Paused')),
        isReplay
          ? h('button', { class: 'mbtn primary', onclick: () => { overlay.remove(); this.requestTakeControl(gs); } }, '⚔ Take Control From Here')
          : null,
        s.localPlayer >= 0 && !s.online && s.log.length >= 0
          ? h('button', { class: 'mbtn', onclick: () => {
              const g = s.game;
              downloadText(`slop-war-${g.tick}.json`, JSON.stringify(makeReplay(g, g.setups, s.log, VERSION)));
            } }, '💾 Save replay so far')
          : null,
        h('button', { class: isReplay ? 'mbtn' : 'mbtn primary', onclick: close }, 'Resume'),
        document.fullscreenEnabled ? h('button', { class: 'mbtn', onclick: () => toggleFullscreen() }, document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen') : null,
        h('button', { class: 'mbtn', onclick: () => { overlay.remove(); this.settingsScreen(() => this.root.appendChild(overlay), true); } }, 'Settings'),
        h('button', { class: 'mbtn', onclick: () => { overlay.remove(); this.manualScreen(true, () => this.root.appendChild(overlay)); } }, 'Field Manual'),
        s.localPlayer >= 0 ? h('button', { class: 'mbtn danger', onclick: () => { s.issue({ c: 'surrender' }); close(); } }, 'Surrender') : null,
        h('button', { class: 'mbtn danger', onclick: () => { if (s.online) s.issue({ c: 'leave' }); overlay.remove(); this.quitGame(); } }, 'Quit to Star Map'),
      ),
    );
    this.root.appendChild(overlay);
  }

  openReplay(): void {
    const input = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' } }) as HTMLInputElement;
    input.addEventListener('change', async () => {
      const f = input.files?.[0];
      input.remove();
      if (!f) return;
      try {
        const rep = parseReplay(await f.text());
        this.launchReplay(rep);
      } catch (e) {
        alert(`Could not open replay: ${(e as Error).message}`);
      }
    });
    document.body.appendChild(input);
    input.click();
  }

  quitGame(): void {
    this.game?.dispose();
    this.game = null;
    this.mainMenu();
  }

  // ------------------------------------------------------------------ end screen

  endScreen(r: GameResult): void {
    const g = r.session.game;
    const isReplay = r.session instanceof ReplaySession;
    const alt = r.session.alternateTimeline;
    const rows = g.players.map((p) =>
      h(
        'tr',
        {},
        h('td', {}, h('span', { class: 'swatch', style: { background: TEAM_COLORS[p.color].main, marginRight: '6px' } }), `${p.name} (${RACES[p.race].name})`),
        h('td', {}, String(p.stats.mineralsGathered + p.stats.gasGathered)),
        h('td', {}, String(p.stats.unitsProduced)),
        h('td', {}, String(p.stats.unitsKilled + p.stats.buildingsKilled)),
        h('td', {}, String(p.stats.unitsLost + p.stats.buildingsLost)),
        h('td', {}, g.winners.includes(p.index) ? '🏆' : '-'),
      ),
    );
    const spectator = r.session.localPlayer < 0;
    const mins = Math.floor(g.time / 60);
    const secs = Math.floor(g.time % 60).toString().padStart(2, '0');
    const bannerLabel = spectator ? 'REPLAY COMPLETE' : r.draw ? 'DRAW' : r.won ? 'VICTORY' : 'DEFEAT';

    const replayRef = isReplay ? (r.session as ReplaySession) : null;
    const milestones = replayRef?.milestones ?? [];

    const overlay = h(
      'div',
      { class: 'screen overlay' },
      h(
        'div',
        { class: 'menu' },
        alt ? h('div', { class: 'kicker', style: { textAlign: 'center' } }, `ALTERNATE TIMELINE · ${alt.seatName}`) : null,
        h('div', { class: 'banner ' + (spectator ? 'win' : r.won ? 'win' : 'lose') }, bannerLabel),
        h('p', { class: 'muted', style: { textAlign: 'center', margin: '0' } }, `Game time ${mins}:${secs}${replayRef?.replay.meta?.summary ? ` · ${replayRef.replay.meta.summary}` : ''}`),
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
              h('h3', {}, 'Key Turning Points'),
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
                    overlay.remove();
                    this.launchReplay(replayRef.replay, replayRef.sourceRef, {
                      seekTick: replayRef.turningPointTick,
                      promptTakeover: true,
                    });
                  },
                },
                '⚔ Take Control from Turning Point',
              ),
              h(
                'button',
                {
                  class: 'mbtn',
                  onclick: () => openImproveBotModal(this, undefined, replayRef.replay, g),
                },
                '🔧 Improve Bot',
              ),
            )
          : null,
        !spectator
          ? h(
              'div',
              { class: 'row' },
              h('button', { class: 'mbtn', onclick: () => {
                const rep = makeReplay(g, g.setups, r.session.log, VERSION, alt ? { meta: { forkedFrom: alt.fromMatch, forkedAtTick: alt.startedAtTick } } : undefined);
                const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
                downloadText(`slop-war-${stamp}.json`, JSON.stringify(rep));
              } }, alt ? '💾 Save Forked Replay' : '💾 Save Replay'),
              alt ? h('button', { class: 'mbtn', onclick: () => openImproveBotModal(this, undefined, makeReplay(g, g.setups, r.session.log, VERSION), g) }, '🔧 Improve Bot') : null,
            )
          : null,
        h('div', { class: 'row' },
          h('button', { class: 'mbtn', onclick: () => overlay.remove() }, 'Keep watching'),
          h('button', { class: 'mbtn', onclick: () => { overlay.remove(); this.game?.dispose(); this.game = null; this.multiplayerMenu('history'); } }, 'Multiplayer Arena'),
          h('button', { class: 'mbtn primary', onclick: () => { overlay.remove(); this.quitGame(); } }, 'Star Map'),
        ),
      ),
    );
    this.root.appendChild(overlay);
    if (!spectator) this.audio.say(r.won ? 'Victory' : 'Defeat');
  }

  // ------------------------------------------------------------------ settings

  settingsScreen(back: () => void, overlay = false): void {
    const s = this.settings;
    const save = () => {
      saveSettings(s);
      this.audio.applySettings();
      if (this.game) {
        this.game.input.edgeScroll = s.edgeScroll;
        this.game.input.scrollSpeed = s.scrollSpeed;
        this.game.ctl.view.showAllBars = s.allBars;
        this.game.renderer.fx.lowFx = s.lowFx;
        this.game.renderer.maxDpr = s.maxDpr;
        this.game.resize();
      }
    };
    const range = (label: string, key: 'master' | 'sfx' | 'music' | 'scrollSpeed', min: number, max: number, step: number) =>
      h('label', { class: 'field' }, label, h('input', { type: 'range', min, max, step, value: String(s[key]), oninput: (e: Event) => { s[key] = Number((e.target as HTMLInputElement).value); save(); } }));
    const toggle = (label: string, key: 'voice' | 'edgeScroll' | 'allBars' | 'lowFx' | 'tips') =>
      h('label', { class: 'toggle' }, label, h('input', { type: 'checkbox', checked: s[key], onchange: (e: Event) => { s[key] = (e.target as HTMLInputElement).checked; save(); } }));

    const done = () => {
      el.remove();
      back();
    };

    const header = !overlay
      ? h(
          'header',
          { class: 'page-head rts-bezel' },
          h(
            'div',
            { class: 'page-head-left' },
            h('button', { type: 'button', class: 'qbtn back-btn', onclick: done }, '← Back'),
            h('div', {}, h('div', { class: 'kicker' }, 'SYSTEM CONFIG'), h('h1', { class: 'page-title' }, 'Settings')),
          ),
        )
      : null;

    const el = h(
      'div',
      { class: 'screen arena-screen' + (overlay ? ' overlay' : '') },
      header,
      h(
        'div',
        { class: 'menu', style: { maxWidth: '560px' } },
        overlay ? h('div', { class: 'title' }, h('h1', { style: { fontSize: '28px' } }, 'Settings')) : null,
        h('div', { class: 'card' },
          h('h3', {}, 'Commander & Arena'),
          h('label', { class: 'field' }, 'Player name', h('input', { type: 'text', value: s.name, maxLength: 20, oninput: (e: Event) => { s.name = (e.target as HTMLInputElement).value.slice(0, 20); if (this.skirmish.slots[0]) this.skirmish.slots[0].name = s.name; save(); } })),
          h('div', { style: { height: '10px' } }),
          h('label', { class: 'field' }, 'Arena API URL (Lambda Function URL)', h('input', { type: 'url', placeholder: 'https://<id>.lambda-url.<region>.on.aws', value: s.apiUrl, spellcheck: false, oninput: (e: Event) => { s.apiUrl = (e.target as HTMLInputElement).value.trim(); save(); } })),
        ),
        h('div', { class: 'card' }, h('h3', {}, 'Audio'), range('Master volume', 'master', 0, 1, 0.05), range('Effects', 'sfx', 0, 1, 0.05), range('Music', 'music', 0, 1, 0.05), toggle('Spoken announcements', 'voice')),
        h('div', { class: 'card' }, h('h3', {}, 'Controls'), range('Scroll speed', 'scrollSpeed', 0.4, 2.5, 0.1), toggle('Edge scrolling (mouse)', 'edgeScroll'), toggle('Show tips at the start of a game', 'tips')),
        h('div', { class: 'card' },
          h('h3', {}, 'Graphics'),
          toggle('Always show health bars', 'allBars'),
          toggle('Reduced effects (faster on old phones)', 'lowFx'),
          h('label', { class: 'field' }, 'Resolution', select([
            { value: '1', label: 'Standard (fastest)' },
            { value: '1.5', label: 'High' },
            { value: '2', label: 'Retina' },
            { value: '3', label: 'Maximum' },
          ], String(s.maxDpr), (v) => { s.maxDpr = Number(v); save(); })),
        ),
        h('button', { class: 'mbtn primary', onclick: done }, 'Done'),
      ),
    );
    if (overlay) this.root.appendChild(el);
    else this.show(el);
  }

  // ------------------------------------------------------------------ unified Field Manual & Credits

  manualScreen(overlay = false, back?: () => void, initialRace?: RaceId): void {
    const view = createManualScreen(this, {
      overlay,
      initialRace,
      onClose: () => {
        view.dispose();
        view.el.remove();
        if (back) back();
        else this.mainMenu();
      },
    });
    if (overlay) this.root.appendChild(view.el);
    else this.show(view.el, view.dispose);
  }

  /** Alias kept for compatibility */
  helpScreen(overlay = false, back?: () => void): void {
    this.manualScreen(overlay, back);
  }

  aboutScreen(): void {
    const header = h(
      'header',
      { class: 'page-head rts-bezel' },
      h(
        'div',
        { class: 'page-head-left' },
        h('button', { type: 'button', class: 'qbtn back-btn', onclick: () => this.mainMenu() }, '← Star Map'),
        h('div', {}, h('div', { class: 'kicker' }, 'OPEN SOURCE · MIT'), h('h1', { class: 'page-title' }, 'Credits & Licenses')),
      ),
    );
    this.show(
      h(
        'div',
        { class: 'screen arena-screen' },
        header,
        h(
          'div',
          { class: 'menu help' },
          h('div', { class: 'card', html: ABOUT_HTML }),
          h('button', { class: 'mbtn primary', onclick: () => this.mainMenu() }, '← Back to Star Map'),
        ),
      ),
    );
  }
}

const ABOUT_HTML = `
<p><b>${GAME_TITLE}</b> is a real-time strategy game whose races, units, buildings and bots are typed data, verified and auto-priced by <code>slop check</code>.</p>
<p>The deterministic lockstep engine, canvas renderer, RTS HUD and procedural WebAudio are ported from <b>Bear War</b> (MIT). Unit and structure art and sounds are pure race data drawn by <code>@slopwar/render</code>.</p>
<p>Released under the <b>MIT License</b>. Not affiliated with or endorsed by any commercial game publisher.</p>`;

export function boot(root: HTMLElement): App {
  const app = new App(root);
  app.mainMenu();
  return app;
}

export function toggleFullscreen(): void {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  else {
    void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    const so = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    so.lock?.('landscape').catch(() => {});
  }
}

export function colorName(i: number): string {
  return TEAM_COLORS[i]?.name ?? '?';
}
