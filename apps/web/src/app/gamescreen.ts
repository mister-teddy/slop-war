import { TILE } from '@slopwar/engine/constants.ts';
import { DEFS, RACES, RESEARCH_DEFS } from '@slopwar/engine/data/index.ts';
import { mechanicsText } from './mechanics.ts';
import type { Entity } from '@slopwar/engine/entity.ts';
import type { Game } from '@slopwar/engine/game.ts';
import type { GameEvent } from '@slopwar/engine/types.ts';
import type { Session } from '../net/session.ts';
import { ReplaySession } from '../net/replay.ts';
import { Renderer, reachOf } from '../render/renderer.ts';
import { Minimap } from '../render/minimap.ts';
import { Controller, middle, nearest, type Feedback } from '../ui/controller.ts';
import { HeldMouse } from '../ui/held-mouse.ts';
import { Hud } from '../ui/hud.ts';
import { Input } from '../ui/input.ts';
import { timelineBadge } from '../components/match.ts';
import { botName } from '../net/content.ts';
import { fullscreen, h } from './ui.ts';
import type { AudioEngine } from '../audio/audio.ts';
import { saveSettings, type Settings } from './settings.ts';
import { supplyError } from '@slopwar/engine/systems/structures.ts';

export interface GameResult {
  won: boolean;
  draw: boolean;
  session: Session;
}

export interface GameScreenOptions {
  session: Session;
  settings: Settings;
  audio: AudioEngine;
  onMenu: (screen: GameScreen) => void;
  onEnd: (result: GameResult) => void;
  /** `units`: only these, next to their bot. */
  onTakeControl?: (screen: GameScreen, units?: number[]) => void;
  initialCamera?: { x: number; y: number; zoom: number };
}

/** How tall a name and its pointer are, px, and where they hang. */
const TAG_H = 48;
const topOf = (e: Entity): number => e.y - reachOf(e);

/** How much of its speed a match keeps in slow motion. */
const CRAWL = 0.12;

export class GameScreen {
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  session: Session;
  renderer: Renderer;
  minimap: Minimap;
  ctl: Controller;
  hud: Hud;
  input: Input;
  opts: GameScreenOptions;
  private mouse = new HeldMouse();
  private raf = 0;
  private last = 0;
  private mmTimer = 0;
  private ended = false;
  private endTimer = -1;
  private fpsAcc = 0;
  private fpsN = 0;
  fps = 60;
  /** Turning the phone keeps looking at the same spot. */
  private onResize = () => {
    const { cam } = this.renderer;
    const { centerX, centerY } = cam;
    this.resize();
    cam.centerOn(centerX, centerY);
  };
  /** A laptop with a touch screen has both, so the last pointer picks the layout. */
  private onPointer = (e: PointerEvent) => {
    const touch = e.pointerType === 'touch';
    if (touch === this.hud.touch) return;
    this.hud.setTouch(touch);
    this.resize();
  };
  private bgTimer = 0;
  private lastFrame = 0;
  private lastBg = 0;
  /**
   * Online games must keep simulating even when the browser stops delivering animation
   * frames (hidden or occluded tab, app switch on mobile), or every other player would
   * be paused waiting for us. A watchdog timer steps the session whenever frames stall.
   */
  private watchdog = () => {
    const now = performance.now();
    if (now - this.lastFrame < 300) {
      this.lastBg = now;
      return;
    }
    const dt = Math.min(1000, now - (this.lastBg || now));
    this.lastBg = now;
    this.session.update(dt);
    const evs = this.session.drainEvents();
    this.handleEvents(evs.filter((e) => e.k === 'gameover' || e.k === 'defeat'));
  };
  private onVisibility = () => {
    if (document.hidden) return;
    this.last = performance.now();
    this.resize();
    if (this.pendingCenter && window.innerWidth > 1) {
      this.renderer.cam.centerOn(this.pendingCenter.x, this.pendingCenter.y);
      this.pendingCenter = null;
    }
  };

  constructor(parent: HTMLElement, opts: GameScreenOptions) {
    this.opts = opts;
    this.session = opts.session;
    const g = this.session.game;
    this.root = document.createElement('div');
    this.root.className = 'game-root';
    parent.appendChild(this.root);
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'world';
    this.root.appendChild(this.canvas);
    this.renderer = new Renderer(this.canvas);
    this.renderer.maxDpr = opts.settings.maxDpr;
    const seat = opts.session.localPlayer;
    this.renderer.setGame(g, g.players[seat]?.team);
    this.renderer.fx.lowFx = opts.settings.lowFx;
    this.renderer.shake = opts.settings.shake;
    if (this.renderer.terrain && (matchMedia('(pointer: coarse)').matches || opts.settings.lowFx)) this.renderer.terrain.budgetMs = 4;
    const audio = opts.audio;
    const fb: Feedback = {
      ack: (kind, e?: Entity) => {
        if (kind === 'click') audio.ui('click');
        else if (kind === 'error') audio.ui('error');
        else audio.ack(kind, e?.def.race, e?.def.sound?.ready);
      },
      message: (text, kind) => this.hud.message(text, kind === 'error' ? 'error' : 'info'),
    };
    this.ctl = new Controller(g, this.session, this.renderer, fb);
    this.ctl.view.showAllBars = opts.settings.allBars;
    const replaySession = this.session instanceof ReplaySession ? this.session : null;
    this.hud = new Hud(this.root, g, this.ctl, this.renderer.sprites, {
      onMenu: () => opts.onMenu(this),
      chat: 'chat' in this.session ? (text: string) => (this.session as unknown as { chat(t: string): void }).chat(text) : undefined,
      setSpeed: this.session.online ? undefined : (sp: number) => (this.session.speed = sp),
      togglePause: this.session.online ? undefined : () => (this.session.paused = !this.session.paused),
      replayInfo:
        replaySession && opts.onTakeControl
          ? {
              session: replaySession,
              seek: (tick, focus) => {
                void replaySession.seek(tick);
                if (focus?.x !== undefined && focus.y !== undefined) this.renderer.cam.centerOn(focus.x, focus.y);
              },
              onTakeControl: () => opts.onTakeControl!(this),
            }
          : undefined,
      take: replaySession && opts.onTakeControl ? (ids) => opts.onTakeControl!(this, ids) : undefined,
      badge: timelineBadge(this.session, 'hud-alt-badge panel'),
    });
    this.minimap = new Minimap(this.hud.minimapCanvas);
    this.minimap.setGame(g, seat);
    this.input = new Input(this.canvas, this.ctl, this.hud, this.minimap);
    this.input.edgeScroll = opts.settings.edgeScroll;
    this.input.onMenu = () => opts.onMenu(this);
    this.input.onPause = () => {
      if (!this.session.online) this.session.paused = !this.session.paused;
      this.hud.setStatus(this.session.paused ? 'Paused' : '');
    };
    this.input.scrollSpeed = opts.settings.scrollSpeed;
    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointerdown', this.onPointer, true);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.resize(true);
    const chatSink = this.session as { onChat?: ((from: string, text: string, sys: boolean) => void) | null };
    if ('onChat' in chatSink) chatSink.onChat = (from, text, sys) => this.hud.message(sys ? text : `${from}: ${text}`, 'info');
    if (opts.initialCamera) {
      this.renderer.cam.setZoom(opts.initialCamera.zoom);
      this.renderer.cam.centerOn(opts.initialCamera.x, opts.initialCamera.y);
      this.pendingCenter = null;
    } else {
      // start looking at our base
      const me = g.players[this.session.localPlayer];
      const base = me ? g.map.bases[me.startBase] : g.map.bases[0];
      if (base) {
        this.pendingCenter = { x: (base.tx + 2.5) * TILE, y: (base.ty + 2.5) * TILE };
        if (window.innerWidth > 1) {
          this.renderer.cam.centerOn(this.pendingCenter.x, this.pendingCenter.y);
          this.pendingCenter = null;
        }
      }
    }
    const me = g.players[this.session.localPlayer];
    if (me) {
      const hall = g.entities.find((e) => e.owner === me.index && e.def.townHall);
      if (hall) this.ctl.lastAlert = { x: hall.x, y: hall.y };
    }
  }

  /** Watch a rewound replay's new game in place of the old one. */
  private rebind(g: Game): void {
    this.ended = false;
    this.endTimer = -1;
    const me = this.session.localPlayer;
    this.renderer.setGame(g, g.players[me]?.team);
    this.minimap.setGame(g, me);
    this.ctl.g = g;
    this.ctl.sel.clear();
    this.ctl.bump();
    this.hud.g = g;
  }

  private showTips(): void {
    const { touch } = this.hud;
    const race = RACES[this.session.game.players[this.session.localPlayer]?.race ?? ''];
    const raceTip = race ? `${race.name}: ${mechanicsText(race.mechanics)} Build ${DEFS[race.supplyUnit]?.name ?? 'supply'}s for supply.` : '';
    const tips = touch
      ? [
          'The map picks: tap a unit or draw a box. The joypad moves them.',
          'Tap an enemy to attack, minerals to mine. Two fingers look around.',
          'Pull a skill off its button to aim. Drag a squad onto the map to send it.',
          raceTip,
        ]
      : [
          'Left-click to select, drag to box-select, right-click to move, attack or mine.',
          'Select your main building and train workers (hotkeys are shown on the buttons).',
          'Ctrl+1–9 sets control groups, F2 selects your army, A attack-moves.',
          raceTip,
        ];
    tips.forEach((t, i) => window.setTimeout(() => this.hud.message(t, 'info'), 1500 + i * 4500));
    this.opts.settings.tips = false;
    saveSettings(this.opts.settings);
  }

  start(): void {
    if (this.opts.settings.tips && this.session.localPlayer >= 0 && !this.session.online && !this.ctl.shared) this.showTips();
    this.last = performance.now();
    this.lastFrame = this.last;
    if (this.session.online) this.bgTimer = window.setInterval(this.watchdog, 100);
    const loop = (t: number) => {
      this.raf = requestAnimationFrame(loop);
      this.frame(t);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
  }

  dispose(): void {
    this.stop();
    this.input.dispose();
    this.mouse.dispose();
    this.hud.dispose();
    this.session.dispose();
    window.clearInterval(this.bgTimer);
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointerdown', this.onPointer, true);
    this.root.remove();
  }

  private pendingCenter: { x: number; y: number } | null = null;

  /** What is said about `spot`, while the match crawls on behind it. */
  private slowed: HTMLElement | null = null;
  private spot = { units: new Set<Entity>(), depth: 0 };
  /** Who plays what: names that hang over them meanwhile. */
  private tags: { el: HTMLElement; over: Entity }[] = [];

  /** Slows the match down around these units, in the view left above `dialog`, until the returned function is called. */
  slowDown(units: Entity[], dialog: HTMLElement): () => void {
    this.slowed = dialog;
    this.spot.units = new Set(units);
    this.resize();
    this.root.classList.add('slowed');
    this.tag(units);
    this.opts.audio.ui('slow');
    return () => {
      this.slowed = null;
      this.root.classList.remove('slowed');
      for (const { el } of this.tags.splice(0)) el.remove();
      this.resize();
      this.ctl.centerOnSelection();
    };
  }

  /** `Yours` over the units, and their bot's name over its hall and army where they are in view, else over what it has nearest. */
  private tag(units: Entity[]): void {
    const { game: g, timeline } = this.session;
    const { cam } = this.renderer;
    const mid = middle(units);
    const { owner } = units[0]!;
    const { name, bot } = g.players[owner]!;
    // a stand-in plays where a person played the original
    const player = timeline?.takeovers.at(-1)?.standIns[owner] ? botName(bot) : name;
    const free = cam.h - cam.insetBottom;
    const around = g.entities.filter((e) => {
      const y = free / 2 + (topOf(e) - mid.y) * cam.zoom;
      return e.alive && e.owner === owner && !e.variant && !e.inside && !units.includes(e) && Math.abs(e.x - mid.x) < cam.viewW * 0.42 && y > TAG_H && y < free;
    });
    const army = around.filter((e) => e.isUnit && e.def.weapons && !e.def.worker);
    /** Where it does not run into another one. */
    const hang = (cls: string, text: string, over: Entity) => {
      const el = h('span', { class: `spot-tag ${cls}` }, text);
      this.root.append(el);
      const clear = this.tags.every((o) => Math.abs(o.over.x - over.x) * cam.zoom > (o.el.offsetWidth + el.offsetWidth) / 2 + 14 || Math.abs(topOf(o.over) - topOf(over)) * cam.zoom > TAG_H + 14);
      if (clear) this.tags.push({ el, over });
      else el.remove();
    };
    hang('yours', 'Yours', nearest(units, mid)!);
    for (const e of [...around.filter((x) => x.def.townHall), army.length ? nearest(army, middle(army)) : undefined, ...around]) {
      if (this.tags.length > 2) break;
      if (e) hang('', player, e);
    }
  }

  private lookAtSpot(dt: number): void {
    const { cam } = this.renderer;
    const units = [...this.spot.units].filter((e) => e.alive);
    if (units.length) {
      const { x, y } = middle(units);
      const ease = Math.min(1, dt * 5);
      cam.centerOn(cam.centerX + (x - cam.centerX) * ease, cam.centerY + (y - cam.centerY) * ease);
    }
    for (const { el, over: e } of this.tags) {
      el.style.translate = `calc(${(e.x - cam.x) * cam.zoom}px - 50%) calc(${Math.max(TAG_H, (topOf(e) - cam.y) * cam.zoom)}px - 100%)`;
    }
  }

  resize(first = false): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cam = this.renderer.cam;
    // a hidden tab can report a 0x0 window; wait until we are visible
    if (w < 2 || h < 2) return;
    const firstReal = cam.w < 2 || first;
    this.renderer.resize(w, h);
    const { touch } = this.hud;
    // phones: ~22 tiles across in landscape, ~11 in portrait; desktop: ~30 tiles
    const base = touch ? Math.min(Math.max(w, h) / (TILE * 22), Math.min(w, h) / (TILE * 11)) : Math.max(w, h) / (TILE * 30);
    cam.minZoom = base * 0.5;
    cam.maxZoom = base * 2.4;
    if (firstReal || !(cam.zoom > 0)) cam.zoom = base;
    else cam.setZoom(cam.zoom);
    const mmSize = Math.min(w, h) < 520 || w < 760 ? 96 : 168;
    this.minimap.resize(mmSize);
    this.root.style.setProperty('--map', `${mmSize}px`);
    const box = (part: string): HTMLElement => this.root.querySelector<HTMLElement>(part)!;
    const pad = box('.joypad');
    const map = box('.hud-minimap');
    const thumbs = pad.offsetHeight > 0;
    cam.insetTop = thumbs ? map.offsetTop + map.offsetHeight : 0;
    cam.insetBottom = this.slowed ? h - this.slowed.offsetTop : thumbs ? h - pad.offsetTop : Math.min(h * 0.4, box('.hud-bottom').getBoundingClientRect().height);
    cam.clamp();
  }

  private frame(t: number): void {
    const dtMs = Math.min(100, t - this.last);
    this.last = t;
    this.lastFrame = performance.now();
    this.lastBg = this.lastFrame;
    const dt = dtMs / 1000;
    this.fpsAcc += dtMs;
    this.fpsN++;
    if (this.fpsAcc > 1000) {
      this.fps = (this.fpsN * 1000) / this.fpsAcc;
      this.fpsAcc = 0;
      this.fpsN = 0;
      this.adaptQuality();
    }
    const s = this.session;
    const g = s.game;
    if (g !== this.hud.g) this.rebind(g);
    const { spot } = this;
    spot.depth += ((this.slowed ? 1 : 0) - spot.depth) * Math.min(1, dt * 7);
    if (!this.slowed && spot.depth < 0.02) spot.depth = 0;
    this.ctl.view.spot = spot.depth ? spot : undefined;
    // however fast the match was playing
    const alpha = s.update(dtMs * (1 + (CRAWL / s.speed - 1) * spot.depth));
    const events = s.drainEvents();
    if (events.length) {
      this.renderer.fx.onEvents(events, g);
      this.opts.audio.onEvents(events, g, s.localPlayer, this.renderer.cam);
      this.handleEvents(events);
    }
    this.holdMouse();
    if (this.slowed) this.lookAtSpot(dt);
    else this.input.update(dt);
    const ctl = this.ctl;
    ctl.view.selection = ctl.selected();
    if (ctl.placing) {
      // keep validity fresh while the world changes
      ctl.view.placement = { def: ctl.placing, tx: ctl.placeTx, ty: ctl.placeTy, ...ctl.placementMask(ctl.placing, ctl.placeTx, ctl.placeTy) };
    }
    this.renderer.draw(g, alpha, ctl.view, dt * (1 + (CRAWL - 1) * spot.depth));
    this.mmTimer -= dt;
    if (this.mmTimer <= 0) {
      this.mmTimer = 0.1;
      this.minimap.draw(g, ctl.view.team, s.localPlayer, this.renderer.cam, 0.1);
    }
    this.hud.update(dt);
    this.hud.setStatus(s.status || (s.paused && !s.online && s.localPlayer >= 0 ? 'Paused, press Pause to resume' : ''));
    if (g.over && !this.ended) {
      if (this.endTimer < 0) this.endTimer = 2.5;
      this.endTimer -= dt;
      if (this.endTimer <= 0) {
        this.ended = true;
        const me = g.players[s.localPlayer];
        const won = !!me && g.winners.includes(me.index);
        this.opts.onEnd({ won, draw: g.winners.length === 0, session: s });
      }
    }
  }

  /** A fullscreen match keeps the mouse, except for its menus. */
  holdMouse(): void {
    this.mouse.hold(fullscreen() && !this.hud.touch && !document.querySelector('.overlay:not(.leaving)'));
  }

  private slowSeconds = 0;

  /** Automatically trade resolution/effects for frame rate on slow devices. */
  private adaptQuality(): void {
    if (document.hidden) return;
    this.slowSeconds = this.fps < 38 ? this.slowSeconds + 1 : Math.max(0, this.slowSeconds - 1);
    if (this.slowSeconds < 4) return;
    this.slowSeconds = 0;
    const r = this.renderer;
    if (!r.fx.lowFx) {
      r.fx.lowFx = true;
      if (r.terrain) r.terrain.budgetMs = 3;
      return;
    }
    if (r.maxDpr > 1) {
      r.maxDpr = Math.max(1, r.maxDpr - 0.25);
      this.resize();
    }
  }

  private handleEvents(events: GameEvent[]): void {
    const g = this.session.game;
    const me = this.session.localPlayer;
    const audio = this.opts.audio;
    for (const ev of events) {
      // building, research and supply are up to the bot that shares the side
      if (this.ctl.shared && (ev.k === 'built' || ev.k === 'researched' || (ev.k === 'alert' && ev.kind === 'supply'))) continue;
      switch (ev.k) {
        case 'error':
          if (ev.owner === me) {
            this.hud.message(ev.msg, 'error');
            audio.ui('error');
          }
          break;
        case 'alert':
          if (ev.owner !== me) break;
          if (ev.kind === 'supply') {
            this.hud.message(supplyError(g, g.players[me]), 'error');
            audio.say('Not enough supply');
          } else {
            const txt = ev.kind === 'base' ? 'Your base is under attack' : 'Your forces are under attack';
            this.hud.message(txt, 'alert');
            audio.say(txt);
            audio.ui('alert');
            this.minimap.pings.push({ x: ev.x, y: ev.y, t: 2.5, color: '#ff4a3c' });
            this.ctl.lastAlert = { x: ev.x, y: ev.y };
          }
          break;
        case 'built':
          if (ev.owner === me) {
            const d = DEFS[ev.def];
            this.hud.message(`${d.name} complete`, 'info');
            audio.ui('complete');
            this.ctl.lastAlert = { x: ev.x, y: ev.y };
          }
          break;
        case 'researched':
          if (ev.owner === me) {
            const r = RESEARCH_DEFS[ev.id];
            const name = r.costs.length > 1 ? `${r.name} level ${ev.level}` : r.name;
            this.hud.message(`Research complete: ${name}`, 'info');
            audio.ui('research');
            audio.say('Research complete');
          }
          break;
        case 'revealed': {
          const p = g.players[ev.player];
          if (p.index === me) this.hud.message('You have no main base, your structures are revealed!', 'alert');
          else this.hud.message(`${p.name} has been revealed`, 'info');
          break;
        }
        case 'defeat': {
          const p = g.players[ev.player];
          this.hud.message(p.index === me ? 'You have been defeated' : `${p.name} has been ${p.left ? 'disconnected' : 'defeated'}`, p.index === me ? 'alert' : 'info');
          break;
        }
      }
    }
  }
}
