import { drawSprite } from '@slopwar/render';
import { canCarry, cargoUsed } from '@slopwar/engine/systems/cargo.ts';
import { DEFS, RACES, RESEARCH_DEFS, family } from '@slopwar/engine/data/index.ts';
import { HERO } from '@slopwar/api';
import type { EntityDef } from '@slopwar/engine/data/types.ts';
import type { Entity } from '@slopwar/engine/entity.ts';
import type { Game } from '@slopwar/engine/game.ts';
import type { ReplaySession } from '../net/replay.ts';
import { armorOf, maxHp, maxShields, weaponRangePx } from '@slopwar/engine/stats.ts';
import { HALF_DAY, TEAM_COLORS, TILE } from '@slopwar/engine/constants.ts';
import { these } from '../components/seize.ts';
import { joypad, type Push } from '../components/joypad.ts';
import { INK, picture } from '../components/picture.ts';
import { shade } from '../render/noise.ts';
import { fitRadius, teamHex, type SpriteCache } from '../render/sprites.ts';
import { GRID_CODES, buildCard, byReach, layout, watchGridLabels, type CmdButton } from './commandcard.ts';
import type { Controller } from './controller.ts';
import { iconSvg, researchIcon } from './icons.ts';
import { fmtDur } from '../components/match.ts';
import { pace, timeline } from '../components/replay-controls.ts';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', parent?: HTMLElement): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (parent) parent.appendChild(e);
  return e;
}

export interface ReplayHudInfo {
  /** Read as it plays: a match watched for the first time learns its milestones and its length on the way. */
  session: ReplaySession;
  seek(tick: number, focus?: { x?: number; y?: number }): void;
  onTakeControl(): void;
}

export interface HudCallbacks {
  onMenu(): void;
  /** spectator/replay speed control; undefined when not available */
  setSpeed?(speed: number): void;
  togglePause?(): boolean;
  /** online chat; undefined in offline games */
  chat?(text: string): void;
  replayInfo?: ReplayHudInfo;
  /** While watching: plays these units next to their bot */
  take?(ids: number[]): void;
  /** What kind of game this is, shown on top. */
  badge: HTMLElement | null;
}

interface Gestures {
  tap(): void;
  /** The press has lasted long enough to mean something else. */
  hold?(): void;
  /** Let go after such a press, without having dragged. */
  held(e: PointerEvent): void;
  /** The finger left with it, (x, y) px from where it went down. Returns false when there is nothing to drag. */
  drag?(e: PointerEvent, x: number, y: number): boolean;
  drop?(e: PointerEvent, x: number, y: number): void;
  /** The browser took the finger away mid-drag. */
  abort?(): void;
}

export class Hud {
  root: HTMLElement;
  /** Steers the selection, or the camera when nothing can walk. */
  push: Push;
  /** Whether fingers play. They get a joypad and thumb buttons, a mouse gets the command card. */
  touch = matchMedia('(pointer: coarse)').matches;
  onDragSquad: ((i: number, e: PointerEvent, drop: boolean) => void) | null = null;
  /** The place in the world under a finger that is on the minimap. */
  onMinimap: ((e: PointerEvent) => { x: number; y: number } | null) | null = null;
  g: Game;
  ctl: Controller;
  sprites: SpriteCache;
  cb: HudCallbacks;
  minimapCanvas: HTMLCanvasElement;
  buttons: (CmdButton | null)[] = [];
  private elMin: HTMLElement;
  private elGas: HTMLElement;
  private elSup: HTMLElement;
  private elSupWrap: HTMLElement;
  private elTime: HTMLElement;
  private elSky: HTMLElement | null = null;
  private elHeroes: HTMLElement;
  private heroKey = '';
  private elSel: HTMLElement;
  private takeBtn: HTMLButtonElement;
  private elCard: HTMLElement;
  private elMsgs: HTMLElement;
  private elStatus: HTMLElement;
  private elTip: HTMLElement;
  private elPlace: HTMLElement;
  private elHint: HTMLElement;
  private elGroups: HTMLElement;
  private elAlerts: HTMLElement;
  private elKnob: HTMLElement;
  private knobKey = '';
  private cardBtns: HTMLButtonElement[] = [];
  /** current innerHTML of each command button */
  private cardInner: string[] = [];
  private iconUrls = new Map<string, string>();
  private lastSelVer = -1;
  private lastCtlVer = -1;
  private cardTimer = 0;
  private selTimer = 0;
  private lastCardKey = '';
  private selKey = '';
  private groupBtns: HTMLButtonElement[] = [];
  private groupKeys: string[] = [];
  private idleBtn: HTMLButtonElement | null = null;
  private armyBtn: HTMLButtonElement | null = null;
  private chatBox: HTMLInputElement | null = null;
  private stopGridLabels: (() => void) | null = null;

  constructor(parent: HTMLElement, g: Game, ctl: Controller, sprites: SpriteCache, cb: HudCallbacks) {
    this.g = g;
    this.ctl = ctl;
    this.sprites = sprites;
    this.cb = cb;
    const root = (this.root = el('div', 'hud idle', parent));
    const sustain = RACES[g.players[ctl.player]?.race ?? '']?.mechanics.sustain;
    root.dataset.skin = sustain ?? 'repair';
    // keep keyboard focus off HUD buttons so hotkeys (and Space) always reach the game
    root.addEventListener('mousedown', (e) => {
      if ((e.target as HTMLElement).closest('button')) e.preventDefault();
    });

    if (cb.badge) root.append(cb.badge);
    const topWrap = el('div', 'hud-top-wrap', root);
    const top = el('div', 'hud-top panel', topWrap);
    const res = (cls: string, label: string) => {
      const w = el('div', 'res ' + cls, top);
      w.dataset.tip = label;
      el('span', 'ico ' + cls, w);
      return { wrap: w, val: el('b', '', w) };
    };
    this.elMin = res('min', 'Minerals').val;
    this.elGas = res('gas', 'Gas').val;
    const sup = res('sup', 'Supply');
    this.elSup = sup.val;
    this.elSupWrap = sup.wrap;

    const menu = el('button', 'mbtn compact hud-menu', topWrap);
    menu.innerHTML = iconSvg('menu', 16) + '<span>F10</span>';
    menu.dataset.tip = 'Menu (F10)';
    menu.addEventListener('click', () => cb.onMenu());

    if (ctl.player < 0) {
      top.style.display = 'none';
      this.buildSpectatorBar(root);
    }
    this.elHeroes = el('div', 'hud-heroes', root);
    this.elMsgs = el('div', 'hud-msgs', root);
    this.elStatus = el('div', 'hud-status panel', root);
    this.elTip = el('div', 'hud-tip panel', root);
    this.elHint = el('div', 'hud-hint panel', root);

    this.elPlace = el('div', 'hud-place', root);
    const ok = el('button', 'mbtn primary', this.elPlace);
    ok.innerHTML = `${iconSvg('check', 14)}Build`;
    ok.addEventListener('click', () => {
      if (this.ctl.confirmPlacement(false)) this.refreshCard(true);
    });
    const no = el('button', 'mbtn', this.elPlace);
    no.innerHTML = `${iconSvg('cancel', 14)}Cancel`;
    no.addEventListener('click', () => {
      this.ctl.cancelModes();
      this.ctl.bump();
    });

    const bottom = el('div', 'hud-bottom', root);

    const leftWing = el('div', 'rts-left', bottom);
    this.elAlerts = el('div', 'rts-alerts', leftWing);
    const mm = el('div', 'hud-minimap panel', leftWing);
    const mmHead = el('div', 'rts-mm-head', mm);
    if (g.map.nights) this.elSky = el('div', 'sky-dial', mmHead);
    this.elTime = el('div', 'clock', mmHead);
    this.minimapCanvas = el('canvas', '', mm);

    const center = el('div', 'rts-center', bottom);
    this.elGroups = el('div', 'hud-groups', center);
    if (ctl.player >= 0) this.buildGroups();
    const deck = el('div', 'rts-deck panel', center);
    deck.append(picture('portrait', (c, w, h, t) => this.drawPortrait(c, w, h, t)));
    this.elSel = el('div', 'hud-sel', deck);
    this.takeBtn = el('button', 'mbtn compact take', deck);
    this.takeBtn.innerHTML = `${iconSvg('seize', 20)}Seize`;
    this.takeBtn.addEventListener('click', () => this.cb.take?.(this.ctl.takeable().map((e) => e.id)));

    this.elCard = el('div', 'hud-card panel none', bottom);
    for (let i = 0; i < 12; i++) {
      const b = el('button', 'cbtn empty', this.elCard);
      b.style.setProperty('--i', String(i));
      this.attachButton(b, i);
      this.cardBtns.push(b);
    }
    this.stopGridLabels = watchGridLabels(() => this.refreshCard(true));

    this.elKnob = el('span');
    const pad = joypad(this.elKnob);
    root.append(pad.el);
    this.push = pad.push;
    this.setTouch(this.touch);
  }

  setTouch(on: boolean): void {
    this.touch = on;
    this.root.classList.toggle('thumbs', this.thumbs);
    this.hideTip();
    this.refreshCard(true);
  }

  /** Watching takes no joypad. */
  private get thumbs(): boolean {
    return this.touch && this.ctl.player >= 0;
  }

  // ------------------------------------------------------------------ spectator

  private specRows: HTMLElement[] = [];
  private pace?: ReturnType<typeof pace>;
  private pauseBtn?: HTMLButtonElement;
  private timeline?: ReturnType<typeof timeline>;

  private buildSpectatorBar(root: HTMLElement): void {
    const bar = el('div', 'hud-spec panel', root);
    const ctrl = el('div', 'spec-ctrl', bar);
    if (this.cb.togglePause) {
      const pb = (this.pauseBtn = el('button', 'qbtn', ctrl));
      pb.dataset.tip = 'Pause / Resume';
      pb.addEventListener('click', () => this.cb.togglePause!());
    }
    if (this.cb.setSpeed) {
      this.pace = pace(this.cb.setSpeed);
      ctrl.append(...this.pace.el);
    }
    const rep = this.cb.replayInfo;
    if (rep) {
      const tc = el('button', 'mbtn compact primary', ctrl);
      tc.innerHTML = iconSvg('attack', 14) + 'Take control';
      tc.dataset.tip = 'Jump in and command an army live from this exact tick (sign in required)';
      tc.addEventListener('click', () => rep.onTakeControl());
    }

    if (rep) {
      this.timeline = timeline(rep.seek);
      bar.append(this.timeline.el, this.timeline.clock);
    }

    for (const p of this.g.seats) {
      const row = el('button', 'spec-row', bar);
      row.dataset.tip = 'See this team\'s vision (click again to see everything)';
      row.innerHTML = `<span class="swatch" style="background:${TEAM_COLORS[p.color].main}"></span><b></b>${['min', 'gas', 'sup'].map((r) => `<i class="ico ${r}"></i><span class="${r}-n"></span>`).join('')}`;
      (row.querySelector('b') as HTMLElement).textContent = p.name;
      row.addEventListener('click', () => {
        const team = this.ctl.view.team === p.team ? -1 : p.team;
        this.ctl.view.team = team;
        this.specRows.forEach((r, i) => r.classList.toggle('on', this.g.players[i].team === team));
      });
      this.specRows.push(row);
    }
  }

  private updateSpectator(dt: number): void {
    this.pace?.step(this.g, dt);
    if (this.pauseBtn) {
      const glyph = this.ctl.session.paused ? 'play' : 'pause';
      if (this.pauseBtn.dataset.glyph !== glyph) {
        this.pauseBtn.dataset.glyph = glyph;
        this.pauseBtn.innerHTML = iconSvg(glyph, 16);
      }
    }
    if (this.cb.replayInfo) this.timeline?.draw(this.cb.replayInfo.session);
    this.g.seats.forEach((p, i) => {
      const row = this.specRows[i];
      if (!row) return;
      row.classList.toggle('dead', p.defeated);
      setText(row.querySelector('.min-n') as HTMLElement, String(Math.floor(p.minerals)));
      setText(row.querySelector('.gas-n') as HTMLElement, String(Math.floor(p.gas)));
      setText(row.querySelector('.sup-n') as HTMLElement, `${Math.ceil(p.supplyUsed)}/${p.supplyMax}`);
    });
  }

  // ------------------------------------------------------------------ quick buttons

  private buildGroups(): void {
    const idle = el('button', 'qbtn rts-alert-btn', this.elAlerts);
    this.idleBtn = idle;
    idle.innerHTML = `<span class="hk">F1</span>${iconSvg('worker', 16)}<span class="n"></span>`;
    idle.dataset.tip = 'Idle worker (F1). Long-press: all idle workers';
    this.gestures(idle, { tap: () => this.ctl.selectIdleWorker(false), held: () => this.ctl.selectIdleWorker(true) });

    const army = el('button', 'qbtn rts-alert-btn', this.elAlerts);
    this.armyBtn = army;
    army.innerHTML = `<span class="hk">F2</span>${iconSvg('army', 16)}<span class="n"></span>`;
    army.dataset.tip = 'Select all army (F2)';
    army.addEventListener('click', () => this.ctl.selectArmy());

    if (this.cb.chat) {
      const cbtn = el('button', 'qbtn rts-alert-btn', this.elAlerts);
      cbtn.innerHTML = iconSvg('chat', 18);
      cbtn.dataset.tip = 'Chat (Enter)';
      cbtn.addEventListener('click', () => this.openChat());
    }
    for (let i = 1; i <= 9; i++) {
      const b = el('button', 'qbtn cg-tab empty', this.elGroups);
      b.style.setProperty('--i', String(i));
      b.innerHTML = `<span class="hk">${i}</span><span class="cg-ico"></span><span class="n"></span>`;
      b.dataset.tip = `Control group ${i}: click to select (double-click to jump), hold to assign. Keys: ${i} / Ctrl+${i}`;
      let lastTap = 0;
      const dragged = (e: PointerEvent, drop: boolean): boolean => {
        const full = this.ctl.sel.groups[i]!.length > 0;
        if (full) this.onDragSquad?.(i, e, drop);
        return full;
      };
      this.gestures(b, {
        tap: () => {
          const now = performance.now();
          if (this.ctl.groupSelect(i) && now - lastTap < 350) this.ctl.centerOnSelection();
          lastTap = now;
        },
        hold: () => navigator.vibrate?.(20),
        held: () => this.ctl.groupSet(i),
        drag: (e) => dragged(e, false),
        drop: (e) => dragged(e, true),
        abort: () => this.ctl.aimGroup(i, null),
      });
      this.groupBtns.push(b);
      this.groupKeys.push('');
    }
  }

  /** One finger on a button can tap it, hold it, or drag something off it. */
  private gestures(b: HTMLElement, on: Gestures): void {
    let timer = 0;
    let from: { id: number; x: number; y: number } | null = null;
    let state: 'press' | 'hold' | 'drag' | 'off' = 'press';
    b.addEventListener('pointerdown', (ev) => {
      if (from) return;
      from = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
      state = 'press';
      timer = window.setTimeout(() => {
        state = 'hold';
        b.classList.add('held');
        on.hold?.();
      }, 420);
    });
    b.addEventListener('pointermove', (ev) => {
      if (ev.pointerId !== from?.id || ev.pointerType === 'mouse' || state === 'off') return;
      const x = ev.clientX - from.x;
      const y = ev.clientY - from.y;
      if (state !== 'drag' && Math.hypot(x, y) < 12) return;
      window.clearTimeout(timer);
      b.classList.remove('held');
      state = on.drag?.(ev, x, y) ? 'drag' : 'off';
    });
    const end = (ev: PointerEvent): void => {
      if (ev.pointerId !== from?.id) return;
      window.clearTimeout(timer);
      b.classList.remove('held');
      if (state === 'hold' && ev.type === 'pointerup') on.held(ev);
      else if (state === 'drag' && ev.type === 'pointerup') on.drop?.(ev, ev.clientX - from.x, ev.clientY - from.y);
      else if (state !== 'press') on.abort?.();
      from = null;
    };
    for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) b.addEventListener(type, end);
    b.addEventListener('click', (ev) => {
      ev.preventDefault();
      if (state === 'press') on.tap();
      state = 'press';
    });
    b.addEventListener('contextmenu', (ev) => ev.preventDefault());
  }

  // ------------------------------------------------------------------ chat

  openChat(): void {
    if (!this.cb.chat || this.chatBox) return;
    const input = el('input', 'hud-chat panel', this.root);
    input.type = 'text';
    input.maxLength = 200;
    input.placeholder = 'Message all players, Enter to send, Esc to cancel';
    this.chatBox = input;
    const close = () => {
      input.remove();
      this.chatBox = null;
    };
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        if (input.value.trim()) this.cb.chat!(input.value);
        close();
      } else if (e.key === 'Escape') close();
    });
    input.addEventListener('blur', () => window.setTimeout(close, 150));
    window.setTimeout(() => input.focus(), 0);
  }

  get chatOpen(): boolean {
    return !!this.chatBox;
  }

  // ------------------------------------------------------------------ command card

  private attachButton(b: HTMLButtonElement, i: number): void {
    const { ctl } = this;
    const tip = (): void => {
      const cb = this.buttons[i];
      if (cb) this.showTip(cb, b);
    };
    this.gestures(b, {
      tap: () => this.press(i),
      hold: tip,
      // hovering already shows a mouse the tip
      held: (ev) => (ev.pointerType === 'mouse' ? this.press(i) : this.hideTip()),
      drag: (ev, x, y) => {
        this.hideTip();
        const cb = this.buttons[i];
        if (!cb?.enabled || cb.action.kind !== 'target') return false;
        ctl.aim(cb.action.mode, x, y, this.onMinimap?.(ev) ?? null);
        return true;
      },
      drop: (_, x, y) => {
        // back on the button: changed their mind
        if (Math.hypot(x, y) > 24) ctl.fire();
        ctl.cancelModes();
        ctl.bump();
      },
      abort: () => {
        this.hideTip();
        ctl.cancelModes();
        ctl.bump();
      },
    });
    b.addEventListener('pointerenter', (ev) => {
      if (ev.pointerType === 'mouse') tip();
    });
    b.addEventListener('pointerleave', () => this.hideTip());
  }

  press(i: number): void {
    const cb = this.buttons[i];
    if (!cb || this.ctl.player < 0) return;
    if (!cb.enabled) {
      if (cb.why) this.message(cb.why, 'error');
      this.ctl.fb.ack('error');
      return;
    }
    if (this.thumbs && cb.action.kind === 'target') {
      if (cb.key === this.armedKey) this.ctl.escape();
      else this.ctl.auto(cb.action.mode);
    } else this.ctl.doAction(cb.action);
    this.refreshCard(true);
  }

  /** The button that waits for a spot on the map. */
  private get armedKey(): string {
    const { targeting: t, placing } = this.ctl;
    if (t) return t.t === 'ability' ? 'ab:' + t.ab : t.t === 'amove' ? 'attack' : t.t;
    return placing ? 'build:' + placing.id : '';
  }

  /** Press the command-card button for a physical key (`KeyboardEvent.code`). */
  pressHotkey(code: string): boolean {
    const slot = GRID_CODES.indexOf(code);
    const i = this.buttons.findIndex((b) => b?.slot === slot);
    if (i < 0) return false;
    this.press(i);
    return true;
  }

  private iconUrl(def: EntityDef, color: number, px: number): string {
    const key = `${def.id}|${color}|${px}`;
    let u = this.iconUrls.get(key);
    if (!u) {
      u = this.sprites.icon(def, color, px).toDataURL();
      this.iconUrls.set(key, u);
    }
    return u;
  }

  private myColor(): number {
    return this.g.players[this.ctl.player]?.color ?? 0;
  }

  refreshCard(force = false): void {
    const ctl = this.ctl;
    const g = this.g;
    // whoever watches can look at any card, a player only at those they can use
    const usable = (es: Entity[]) => (ctl.player < 0 ? es : es.filter((e) => ctl.heeds(e)));
    const all = usable(ctl.selected());
    const active = usable(ctl.sel.activeEntities(g));
    const owner = ctl.player < 0 ? (active[0]?.owner ?? -1) : ctl.player;
    // thumbs have no Tab key: every type in the selection brings its skills
    const kinds = this.thumbs ? [...new Set(all.map((e) => family(e.def)))].map((f) => all.filter((e) => family(e.def) === f)) : [active];
    const btns = kinds.flatMap((es) => buildCard(g, owner, all, es, ctl.page)).filter((b, i, l) => l.findIndex((o) => o.key === b.key) === i);
    this.buttons = layout(btns);
    if (this.thumbs) this.buttons = byReach(btns);
    this.elCard.classList.toggle('none', btns.length === 0);
    const arc = this.thumbs && btns.some((b) => b.key === 'stop');
    this.elCard.classList.toggle('arc', arc);
    const p = g.players[owner];
    const key = this.buttons.map((b) => (b ? `${b.key}|${b.enabled}|${b.label}|${b.hotkey ?? ''}|${b.badge ?? ''}` : '-')).join(',') + ctl.page + JSON.stringify(ctl.targeting);
    const keyFull = key + (p ? `|${Math.floor(p.minerals / 25)}|${Math.floor(p.gas / 25)}` : '');
    if (!force && keyFull === this.lastCardKey) return;
    this.lastCardKey = keyFull;
    const { armedKey } = this;
    // Only touch the DOM where something changed: replacing a button's contents between
    // pointerdown and pointerup makes the browser drop the click.
    this.cardBtns.forEach((elb, i) => {
      const b = this.buttons[i];
      if (!b) {
        if (elb.className !== 'cbtn empty') elb.className = 'cbtn empty';
        if (this.cardInner[i]) {
          this.cardInner[i] = '';
          elb.innerHTML = '';
        }
        return;
      }
      const poor = !!(b.cost && p && (p.minerals < b.cost.m || p.gas < b.cost.g));
      const cls = 'cbtn' + (b.enabled ? '' : ' disabled') + (poor ? ' poor' : '') + (b.key === armedKey ? ' on' : '') + (arc && !i ? ' primary' : '');
      if (elb.className !== cls) elb.className = cls;
      let inner = '';
      if (b.def) inner = `<img src="${this.iconUrl(b.def, this.myColor(), 64)}" alt="">`;
      else inner = iconSvg(b.svg ?? 'move', 26);
      if (b.hotkey) inner += `<span class="hk">${b.hotkey}</span>`;
      if (b.badge) inner += `<span class="badge">${b.badge}</span>`;
      if (this.cardInner[i] !== inner) {
        this.cardInner[i] = inner;
        elb.innerHTML = inner;
        elb.setAttribute('aria-label', b.label);
      }
    });
  }

  // ------------------------------------------------------------------ tooltip

  private showTip(b: CmdButton, anchor: HTMLElement): void {
    const p = this.g.players[this.ctl.player];
    let html = `<b>${b.label}</b>`;
    if (b.hotkey && !this.touch) html += ` <span class="muted">(${b.hotkey})</span>`;
    if (b.cost || b.energy || b.supply) {
      html += '<div class="cost">';
      if (b.cost) {
        html += `<span style="color:${p && p.minerals < b.cost.m ? 'var(--bad)' : ''}"><i class="ico min"></i>${b.cost.m}</span>`;
        if (b.cost.g) html += `<span style="color:${p && p.gas < b.cost.g ? 'var(--bad)' : ''}"><i class="ico gas"></i>${b.cost.g}</span>`;
      }
      if (b.supply) html += `<span><i class="ico sup"></i>${b.supply}</span>`;
      if (b.energy) html += `<span style="color:var(--agent)">${iconSvg('staticburst')}${b.energy}</span>`;
      if (b.time) html += `<span class="muted">${iconSvg('clock')}${b.time}s</span>`;
      html += '</div>';
    }
    if (!b.enabled && b.why) html += `<div class="why">${b.why}</div>`;
    html += `<p>${b.desc}</p>`;
    this.elTip.innerHTML = html;
    this.elTip.classList.add('show');
    const cr = this.elCard.getBoundingClientRect();
    // its springing in would shrink a bounding box
    const { offsetWidth: width, offsetHeight: height } = this.elTip;
    let x: number;
    let y: number;
    if (!this.touch && window.innerWidth > 760) {
      // Tooltip anchored cleanly above the command card
      x = Math.max(6, Math.min(window.innerWidth - width - 8, cr.right - width));
      y = Math.max(6, cr.top - height - 10);
    } else {
      const r = anchor.getBoundingClientRect();
      x = r.left + r.width / 2 - width / 2;
      x = Math.max(6, Math.min(window.innerWidth - width - 6, x));
      y = r.top - height - 8;
      if (y < 6) y = r.bottom + 8;
    }
    this.elTip.style.left = x + 'px';
    this.elTip.style.top = y + 'px';
  }

  hideTip(): void {
    this.elTip.classList.remove('show');
  }

  // ------------------------------------------------------------------ messages & status

  message(text: string, kind: 'error' | 'info' | 'alert' = 'info'): void {
    const m = el('div', 'msg ' + kind, this.elMsgs);
    m.textContent = text;
    while (this.elMsgs.children.length > 3) this.elMsgs.firstChild!.remove();
    window.setTimeout(() => m.remove(), 3000);
  }

  setStatus(text: string): void {
    this.elStatus.textContent = text;
    this.elStatus.classList.toggle('show', !!text);
  }

  // ------------------------------------------------------------------ per-frame update

  update(dt: number): void {
    const g = this.g;
    const ctl = this.ctl;
    const p = g.players[ctl.player];
    if (p) {
      setText(this.elMin, String(Math.floor(p.minerals)));
      setText(this.elGas, String(Math.floor(p.gas)));
      setText(this.elSup, `${fmtSupply(p.supplyUsed)}/${p.supplyMax}`);
      this.elSupWrap.classList.toggle('blocked', p.supplyUsed >= p.supplyMax && p.supplyMax < 200);
    }
    setText(this.elTime, fmtDur(g.time));
    this.elSky?.style.setProperty('--turn', `${((g.tick % (2 * HALF_DAY)) / (2 * HALF_DAY)) * 360 - 90}deg`);
    this.updateHeroes();
    if (ctl.player < 0) this.updateSpectator(dt);
    else if (this.touch) this.updateKnob();
    // placement controls (touch)
    const placing = !!ctl.placing && this.touch;
    this.elPlace.classList.toggle('show', placing);
    let hint = '';
    if (ctl.targeting && !ctl.view.aim) {
      const t = ctl.targeting;
      hint = t.t === 'ability' ? 'Choose a target' : t.t === 'amove' ? 'Attack: tap a target or location' : t.t === 'rally' ? 'Set rally point' : t.t === 'gather' ? 'Tap minerals or a refinery' : t.t === 'repair' ? 'Tap something to repair' : t.t === 'load' ? 'Tap a unit to pick up' : t.t === 'unload' ? 'Tap where to unload' : 'Tap a destination';
    } else if (ctl.placing) hint = this.touch ? 'Drag to position, then ✓ Build' : 'Click to place (Shift: keep placing)';
    setText(this.elHint, hint);
    this.elHint.classList.toggle('show', !!hint && !placing);

    this.cardTimer -= dt;
    if (ctl.version !== this.lastCtlVer || this.cardTimer <= 0) {
      this.lastCtlVer = ctl.version;
      this.cardTimer = 0.25;
      this.refreshCard();
    }
    this.selTimer -= dt;
    if (ctl.sel.version !== this.lastSelVer || this.selTimer <= 0) {
      this.lastSelVer = ctl.sel.version;
      this.selTimer = 0.2;
      this.refreshSelection();
    }
    // idle workers & army count (F1 / F2 alerts)
    if (this.idleBtn || this.armyBtn) {
      let idle = 0;
      let army = 0;
      for (const e of g.entities) {
        if (!e.alive || !ctl.mine(e) || e.inside) continue;
        if (e.def.worker && e.orders.length === 0) idle++;
        else if (e.isUnit && !e.def.worker && e.def.kind === 'unit' && (e.def.weapons || e.def.energy || e.def.cargo)) army++;
      }
      if (this.idleBtn) {
        setText(this.idleBtn.querySelector('.n') as HTMLElement, idle ? String(idle) : '');
        this.idleBtn.classList.toggle('alert', idle > 0);
        this.idleBtn.classList.toggle('empty', idle === 0);
      }
      if (this.armyBtn) {
        setText(this.armyBtn.querySelector('.n') as HTMLElement, army ? String(army) : '');
        this.armyBtn.classList.toggle('empty', army === 0);
      }
    }
    // control group tabs: unit icon + count
    this.groupBtns.forEach((b, i) => {
      const alive = ctl.sel.groups[i + 1].map((id) => g.get(id)).filter((e): e is Entity => !!e);
      const n = alive.length;
      b.classList.toggle('empty', n === 0);
      setText(b.querySelector('.n') as HTMLElement, n ? String(n) : '');
      const lead = alive[0];
      const icoKey = lead ? `${lead.def.id}|${g.players[lead.owner]?.color ?? 0}` : '';
      if (this.groupKeys[i] !== icoKey) {
        this.groupKeys[i] = icoKey;
        const ico = b.querySelector('.cg-ico') as HTMLElement;
        ico.innerHTML = lead ? `<img src="${this.iconUrl(lead.def, g.players[lead.owner]?.color ?? 0, 36)}" alt="">` : '';
      }
    });
  }

  /** The joypad's knob wears the face of whoever it steers, or an eye when it moves the camera. */
  private updateKnob(): void {
    const { ctl } = this;
    const def = ctl.steers?.def;
    const key = def ? `${def.id}|${this.myColor()}` : 'eye';
    if (key === this.knobKey) return;
    this.knobKey = key;
    this.elKnob.innerHTML = def ? `<img src="${this.iconUrl(def, this.myColor(), 96)}" alt="">` : iconSvg('eye', 30);
  }

  /** One portrait per living hero: click to select it, again to go there. */
  private updateHeroes(): void {
    const { g, ctl } = this;
    const heroes = g.entities.filter((e) => e.alive && e.level > 0 && e.owner === ctl.player);
    const key = heroes.map((e) => `${e.id}|${e.def.id}`).join(',');
    if (key !== this.heroKey) {
      this.heroKey = key;
      this.elHeroes.innerHTML = '';
      for (const e of heroes) {
        const b = el('button', 'hero-face panel', this.elHeroes);
        b.dataset.tip = e.def.name;
        b.innerHTML = `<img src="${this.iconUrl(e.def, this.myColor(), 96)}" alt=""><span class="lv"></span><i class="hp"></i><i class="en"></i><i class="xp"></i>`;
        b.addEventListener('click', () => {
          const now = g.get(e.id);
          if (!now) return;
          if (ctl.sel.has(e.id) && ctl.selected().length === 1) ctl.centerOnSelection();
          else ctl.select([now]);
        });
      }
    }
    heroes.forEach((e, i) => {
      const b = this.elHeroes.children[i] as HTMLElement;
      setText(b.querySelector('.lv') as HTMLElement, String(e.level));
      b.style.setProperty('--hp', String(e.hp / maxHp(e, g.players[e.owner])));
      b.style.setProperty('--en', String(e.def.energy ? e.energy / e.def.energy : 0));
      b.style.setProperty('--xp', String(xpShare(e)));
      b.classList.toggle('hurt', e.hp < maxHp(e, g.players[e.owner]) * 0.3);
    });
  }

  /** What is selected, alive on a patch of ground under its team's sky. */
  private drawPortrait(c: CanvasRenderingContext2D, w: number, h: number, time: number): void {
    const e = this.ctl.sel.activeEntities(this.g)[0] ?? this.ctl.selected()[0];
    if (!e) return;
    const { sprite, air } = e.def;
    const color = this.g.players[e.owner]?.color ?? -1;
    const team = color < 0 ? '#8d8aa8' : teamHex(color);
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, shade(team, -0.45));
    sky.addColorStop(0.75, shade(team, 0.3));
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#5d8f45';
    c.strokeStyle = INK;
    c.lineWidth = 2.5;
    c.beginPath();
    c.ellipse(w / 2, h * 1.12, w * 0.85, h * 0.42, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#0b091855';
    c.beginPath();
    c.ellipse(w / 2, h * 0.84, w * 0.3, h * 0.08, 0, 0, Math.PI * 2);
    c.fill();
    const y = h * (air ? 0.44 : 0.5);
    if (sprite) {
      const anim = this.g.tick - e.lastAttackTick < 14 ? 'attack' : e.wantMove ? 'move' : 'idle';
      drawSprite(c, sprite, { x: w / 2, y, radius: fitRadius(sprite, w * 0.92), facing: e.isBuilding || sprite.view === '3/4' ? undefined : -0.35, team, anim, time });
    } else c.drawImage(this.sprites.icon(e.def, color, 96), w * 0.08, y - w * 0.42, w * 0.84, w * 0.84);
  }

  private refreshSelection(): void {
    const g = this.g;
    const ctl = this.ctl;
    const es = ctl.selected();
    const box = this.elSel;
    const takeable = this.cb.take ? ctl.takeable() : [];
    this.takeBtn.hidden = !takeable.length;
    this.takeBtn.dataset.tip = `Control ${these(takeable)} instead of taking control of the whole army. You will create ${takeable.length > 1 ? '"variants"' : 'a "variant"'} in an alternative timeline.`;
    this.root.classList.toggle('idle', !es.length);
    if (!es.length) {
      box.innerHTML = '';
      this.selKey = '';
      return;
    }
    if (es.length === 1) {
      this.renderSingle(es[0]);
      return;
    }
    // multi: grid of icons
    const key = 'multi:' + es.map((e) => e.id).join(',') + '|' + ctl.sel.active;
    if (key !== this.selKey) {
      this.selKey = key;
      box.innerHTML = '';
      const grid = el('div', 'sel-grid', box);
      for (const e of es.slice(0, 48)) {
        const c = el('div', 'cell' + (e.def.id === ctl.sel.active ? ' on' : ''), grid);
        c.dataset.id = String(e.id);
        const img = el('img', '', c);
        img.src = this.iconUrl(e.def, g.players[e.owner]?.color ?? -1, 48);
        el('div', 'hp', c);
        c.addEventListener('click', (ev) => {
          const ent = g.get(e.id);
          if (!ent) return;
          if (ev.shiftKey) {
            ctl.sel.remove(g, [ent]);
            ctl.bump();
          } else if (ev.ctrlKey || ev.metaKey) {
            ctl.select(ctl.selected().filter((x) => x.def.id === ent.def.id));
          } else if (ctl.sel.active !== ent.def.id) {
            ctl.sel.active = ent.def.id;
            ctl.sel.version++;
            ctl.bump();
          } else ctl.select([ent]);
        });
      }
      if (es.length > 48) {
        const more = el('div', 'muted small', grid);
        more.textContent = `+${es.length - 48}`;
      }
    }
    const cells = box.querySelectorAll<HTMLElement>('.cell');
    cells.forEach((c) => {
      const e = g.get(Number(c.dataset.id));
      const hp = c.querySelector<HTMLElement>('.hp')!;
      if (!e) {
        c.style.opacity = '0.3';
        return;
      }
      const f = e.hp / maxHp(e, g.players[e.owner]);
      hp.style.width = `calc(${Math.max(0, f) * 100}% - 4px)`;
      hp.style.background = f > 0.6 ? 'var(--good)' : f > 0.3 ? 'var(--warn)' : 'var(--bad)';
    });
  }

  private renderSingle(e: Entity): void {
    const g = this.g;
    const ctl = this.ctl;
    const box = this.elSel;
    const key = 'single:' + e.id + '|' + e.def.id + '|' + e.queue.map((q) => q.id).join(',') + '|' + e.built + '|' + (e.morphTo ?? '') + '|' + e.cargo.join(',');
    const p = g.players[e.owner];
    if (key !== this.selKey) {
      this.selKey = key;
      box.innerHTML = '';
      const info = el('div', 'sel-info', box);
      const name = el('div', 'sel-name', info);
      name.innerHTML = `${e.def.name}${p ? `<small>${escapeHtml(p.name)}</small>` : ''}`;
      const bars = el('div', 'bars', info);
      if (!e.isResource) {
        if (e.def.shields) el('div', 'bar sh', bars).innerHTML = '<i></i><span></span>';
        el('div', 'bar hp', bars).innerHTML = '<i></i><span></span>';
        if (e.def.energy) el('div', 'bar en', bars).innerHTML = '<i></i><span></span>';
        if (e.level) el('div', 'bar xp', bars).innerHTML = '<i></i><span></span>';
        if ((e.isBuilding && !e.built) || e.morphTo) el('div', 'bar pr', bars).innerHTML = '<i></i><span></span>';
      }
      el('div', 'sel-badges', info);
      el('div', 'sel-stats', info);
      if (e.def.cargo && ctl.heeds(e) && e.cargo.length) {
        // passengers: click one to let it out
        const row = el('div', 'cargo', info);
        for (const id of e.cargo) {
          const u = g.get(id);
          if (!u) continue;
          const s = el('div', 'qslot', row);
          s.dataset.tip = `${u.def.name}: click to unload`;
          el('img', '', s).src = this.iconUrl(u.def, p?.color ?? 0, 48);
          s.addEventListener('click', () => ctl.issue({ c: 'unload', ids: [e.id], u: id }));
        }
      }
      if (e.isBuilding && ctl.mine(e) && (e.def.produces || e.def.researches || e.def.morphs) && e.built) {
        const q = el('div', 'queue', info);
        for (let i = 0; i < 5; i++) {
          const s = el('div', 'qslot', q);
          s.dataset.slot = String(i);
          s.dataset.tip = 'Click to cancel';
          s.addEventListener('click', () => {
            const ent = g.get(e.id);
            if (ent && ent.queue[i]) ctl.issue({ c: 'cancel', id: ent.id, slot: i });
          });
        }
      }
    }
    // dynamic parts
    const mh = maxHp(e, p);
    const set = (sel: string, frac: number, text: string) => {
      const b = box.querySelector<HTMLElement>(sel);
      if (!b) return;
      (b.firstChild as HTMLElement).style.width = `${Math.max(0, Math.min(1, frac)) * 100}%`;
      setText(b.lastChild as HTMLElement, text);
    };
    if (!e.isResource) {
      set('.bar.hp', e.hp / mh, `${Math.ceil(e.hp)} / ${mh}`);
      if (e.def.shields) {
        const ms = maxShields(e, p);
        set('.bar.sh', e.shields / ms, `${Math.ceil(e.shields)} / ${ms}`);
      }
      if (e.def.energy) set('.bar.en', e.energy / e.def.energy, `${Math.floor(e.energy)} / ${e.def.energy}`);
      if (e.level) set('.bar.xp', xpShare(e), `★ ${e.level}`);
      if (e.isBuilding && !e.built) set('.bar.pr', e.progress, `Building ${Math.floor(e.progress * 100)}%`);
      else if (e.morphTo) set('.bar.pr', e.morphT / Math.max(1, e.morphTotal), `${DEFS[e.morphTo].name} ${Math.floor((e.morphT / Math.max(1, e.morphTotal)) * 100)}%`);
    }
    const badges = box.querySelector<HTMLElement>('.sel-badges');
    if (badges && !e.isResource) {
      const items: string[] = [];
      items.push(`<span class="sbadge arm" data-tip="Armor">${iconSvg('up_armor', 14)} ${armorOf(e, p)}</span>`);
      for (const w of e.def.weapons ?? []) {
        const dmgVal = Math.round(w.dmg * e.mDmg);
        const hits = w.hits && w.hits > 1 ? `×${w.hits}` : '';
        items.push(`<span class="sbadge wpn" data-tip="${escapeHtml(w.name)}">${iconSvg('up_weapon', 14)} ${dmgVal}${hits} <em>R${(weaponRangePx(e, w, p) / TILE).toFixed(0)}</em></span>`);
      }
      if (e.kills) {
        items.push(`<span class="sbadge kls" data-tip="Kills">${iconSvg('star', 14)} ${e.kills}</span>`);
      }
      const bHtml = items.join('');
      if (badges.dataset.h !== bHtml) {
        badges.dataset.h = bHtml;
        badges.innerHTML = bHtml;
      }
    }
    const stats = box.querySelector<HTMLElement>('.sel-stats');
    if (stats) {
      const parts: string[] = [];
      if (e.isResource) parts.push(`Remaining: ${e.amount}`);
      else {
        if (e.def.spawnsCubs) parts.push(`Eggs ${e.cubs.length}`);
        if (e.def.refinery) {
          const gey = g.get(e.link);
          parts.push(`Gas left: ${gey ? Math.floor(gey.amount) : 0}`);
        }
        if (e.carry) parts.push(`Carrying ${e.carry} ${e.carryKind === 1 ? 'minerals' : 'gas'}`);
        if (e.def.cargo && e.owner === ctl.player && canCarry(g, e)) parts.push(`Cargo ${cargoUsed(g, e)}/${e.def.cargo}`);
        if (e.stunned) parts.push('STUNNED');
        else if (e.rooted) parts.push('ROOTED');
        if (e.lifeT > 0) parts.push(`Timed ${Math.ceil(e.lifeT / 20)}s`);
        if (e.isBuilding && e.def.needsPower && !e.powered) parts.push('Unpowered');
      }
      setText(stats, parts.join(' · '));
    }
    const slots = box.querySelectorAll<HTMLElement>('.queue .qslot');
    slots.forEach((s, i) => {
      const it = e.queue[i];
      const want = it ? it.kind + it.id + it.level : '';
      if (s.dataset.want !== want) {
        s.dataset.want = want;
        if (!it) s.innerHTML = '';
        else if (it.kind === 'research') s.innerHTML = iconSvg(researchIcon(RESEARCH_DEFS[it.id]!), 22) + '<div class="prog"></div>';
        else s.innerHTML = `<img src="${this.iconUrl(DEFS[it.id]!, p?.color ?? 0, 48)}" alt=""><div class="prog"></div>`;
      }
      const prog = s.querySelector<HTMLElement>('.prog');
      if (prog && it) prog.style.width = `${(it.progress / it.total) * 100}%`;
    });
  }

  dispose(): void {
    this.stopGridLabels?.();
    this.root.remove();
  }
}

function setText(e: HTMLElement, t: string): void {
  if (e.textContent !== t) e.textContent = t;
}

/** How far a hero is towards its next level, 0 to 1. */
function xpShare(e: Entity): number {
  const from = HERO.xp[e.level - 1]!;
  const to = HERO.xp[e.level];
  return to === undefined ? 1 : (e.xp - from) / (to - from);
}

function fmtSupply(v: number): string {
  return String(Math.ceil(v));
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
