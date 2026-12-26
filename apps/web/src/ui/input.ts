// Pointer / keyboard / touch handling for the game view.
//
// Desktop: left-click select, drag box, right-click smart command, Shift queue,
//          Ctrl/double-click select type, wheel zoom, middle-drag/arrow/edge scroll.
// Touch:   the joypad moves, the map selects: tap = select, drag = box, double-tap = all of that type.
//          Tapping something the selection can act on (an enemy, minerals) orders it there.
//          Two fingers = pinch zoom & pan. The buttons under the right thumb live in the Hud.

import type { Entity } from '@slopwar/engine/entity.ts';
import type { Controller } from './controller.ts';
import type { Hud } from './hud.ts';
import { Pinch } from '../render/camera.ts';
import type { Minimap } from '../render/minimap.ts';

/** Pointer capture can throw (e.g. for pointers the browser considers inactive); never let it break input. */
export function capture(el: Element, id: number): void {
  try {
    el.setPointerCapture(id);
  } catch {
    // ignore
  }
}

interface TouchPt {
  id: number;
  x: number;
  y: number;
  sx: number;
  sy: number;
}

export class Input {
  canvas: HTMLCanvasElement;
  ctl: Controller;
  hud: Hud;
  minimap: Minimap;
  edgeScroll = true;
  scrollSpeed = 1;
  onMenu: (() => void) | null = null;
  onPause: (() => void) | null = null;
  private keys = new Set<string>();
  private mouse = { x: -1, y: -1, inside: false };
  private leftDown: { x: number; y: number; t: number } | null = null;
  private dragging = false;
  private midDrag: { x: number; y: number } | null = null;
  private lastClick = { t: 0, x: 0, y: 0 };
  private touches = new Map<number, TouchPt>();
  private touchState: 'none' | 'tap' | 'pan' | 'box' | 'pinch' | 'place' = 'none';
  private pinch: Pinch | null = null;
  private lastTap = { t: 0, x: 0, y: 0 };
  private mmFinger: number | null = null;
  private disposers: (() => void)[] = [];

  constructor(canvas: HTMLCanvasElement, ctl: Controller, hud: Hud, minimap: Minimap) {
    this.canvas = canvas;
    this.ctl = ctl;
    this.hud = hud;
    this.minimap = minimap;
    hud.onDragSquad = (i, e, drop) => this.dragSquad(i, e, drop);
    hud.onMinimap = (e) => this.onMinimap(e);
    const on = <K extends keyof HTMLElementEventMap>(t: HTMLElement | Window, ev: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions) => {
      t.addEventListener(ev, fn as EventListener, opts);
      this.disposers.push(() => t.removeEventListener(ev, fn as EventListener, opts));
    };
    on(canvas, 'pointerdown', (e) => this.down(e));
    on(window, 'pointermove', (e) => this.move(e));
    on(window, 'pointerup', (e) => this.up(e));
    on(window, 'pointercancel', (e) => this.up(e, true));
    on(canvas, 'wheel', (e) => this.ctl.r.cam.wheel(e), { passive: false });
    on(canvas, 'contextmenu', (e) => e.preventDefault());
    // edge scrolling: track whether the mouse is inside the window at all
    on(window, 'mouseout', (e) => {
      if (!(e as MouseEvent).relatedTarget) this.mouse.inside = false;
    });
    on(window, 'keydown', (e) => this.keydown(e));
    on(window, 'keyup', (e) => this.keys.delete(e.code));
    on(window, 'blur', () => this.keys.clear());
    const mm = minimap.canvas;
    on(mm, 'pointerdown', (e) => this.mmDownH(e));
    on(mm, 'pointermove', (e) => {
      if (e.pointerId === this.mmFinger) this.look(e);
    });
    const letGo = (e: PointerEvent): void => {
      if (e.pointerId === this.mmFinger) this.mmFinger = null;
    };
    on(mm, 'pointerup', letGo);
    on(mm, 'pointercancel', letGo);
    on(mm, 'contextmenu', (e) => e.preventDefault());
  }

  dispose(): void {
    for (const d of this.disposers) d();
    this.disposers = [];
  }

  private world(sx: number, sy: number): { x: number; y: number } {
    const cam = this.ctl.r.cam;
    return { x: cam.toWorldX(sx), y: cam.toWorldY(sy) };
  }

  private pick(sx: number, sy: number, touch: boolean): Entity | undefined {
    const w = this.world(sx, sy);
    const slack = (touch ? 18 : 6) / this.ctl.r.cam.zoom;
    return this.ctl.pickVisible(w.x, w.y, slack);
  }

  // ------------------------------------------------------------------ pointer

  private down(e: PointerEvent): void {
    if (e.pointerType === 'touch') {
      this.touchDown(e);
      return;
    }
    capture(this.canvas, e.pointerId);
    const ctl = this.ctl;
    if (e.button === 1) {
      this.midDrag = { x: e.clientX, y: e.clientY };
      e.preventDefault();
      return;
    }
    if (e.button === 2) {
      if (ctl.placing || ctl.targeting) {
        ctl.cancelModes();
        ctl.bump();
        return;
      }
      const w = this.world(e.clientX, e.clientY);
      ctl.smart(w.x, w.y, this.pick(e.clientX, e.clientY, false), e.shiftKey);
      return;
    }
    if (e.button !== 0) return;
    if (ctl.placing) {
      const w = this.world(e.clientX, e.clientY);
      ctl.updatePlacement(w.x, w.y);
      ctl.confirmPlacement(e.shiftKey);
      return;
    }
    if (ctl.targeting) {
      const w = this.world(e.clientX, e.clientY);
      ctl.targetAt(w.x, w.y, this.pick(e.clientX, e.clientY, false), e.shiftKey);
      return;
    }
    this.leftDown = { x: e.clientX, y: e.clientY, t: performance.now() };
    this.dragging = false;
  }

  private move(e: PointerEvent): void {
    if (e.pointerType === 'touch') {
      this.touchMove(e);
      return;
    }
    this.mouse.x = e.clientX;
    this.mouse.y = e.clientY;
    this.mouse.inside = true;
    const ctl = this.ctl;
    if (this.midDrag) {
      ctl.r.cam.pan(this.midDrag.x - e.clientX, this.midDrag.y - e.clientY);
      this.midDrag = { x: e.clientX, y: e.clientY };
      return;
    }
    const w = this.world(e.clientX, e.clientY);
    if (ctl.placing) ctl.updatePlacement(w.x, w.y);
    if (this.leftDown) {
      const dx = e.clientX - this.leftDown.x;
      const dy = e.clientY - this.leftDown.y;
      if (!this.dragging && dx * dx + dy * dy > 36) this.dragging = true;
      if (this.dragging) ctl.view.dragBox = { x0: this.leftDown.x, y0: this.leftDown.y, x1: e.clientX, y1: e.clientY };
    } else if (e.target === this.canvas) {
      ctl.view.hover = this.pick(e.clientX, e.clientY, false) ?? null;
    }
  }

  private up(e: PointerEvent, cancel = false): void {
    if (e.pointerType === 'touch') {
      this.touchUp(e, cancel);
      return;
    }
    if (e.button === 1) {
      this.midDrag = null;
      return;
    }
    const ctl = this.ctl;
    if (this.leftDown && e.button === 0 && !cancel) {
      if (this.dragging) {
        const a = this.world(this.leftDown.x, this.leftDown.y);
        const b = this.world(e.clientX, e.clientY);
        if (!ctl.boxSelect(a.x, a.y, b.x, b.y, e.shiftKey) && !e.shiftKey) ctl.clickSelect((a.x + b.x) / 2, (a.y + b.y) / 2, false, false, 12);
      } else {
        const now = performance.now();
        const dbl = now - this.lastClick.t < 320 && Math.abs(e.clientX - this.lastClick.x) < 8 && Math.abs(e.clientY - this.lastClick.y) < 8;
        this.lastClick = { t: now, x: e.clientX, y: e.clientY };
        const w = this.world(e.clientX, e.clientY);
        ctl.clickSelect(w.x, w.y, e.shiftKey, dbl || e.ctrlKey || e.metaKey, 6 / ctl.r.cam.zoom);
      }
    }
    this.leftDown = null;
    this.dragging = false;
    ctl.view.dragBox = null;
  }

  // ------------------------------------------------------------------ touch

  private touchDown(e: PointerEvent): void {
    capture(this.canvas, e.pointerId);
    this.touches.set(e.pointerId, { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
    if (this.touches.size === 2) {
      // switch to pinch
      this.ctl.view.dragBox = null;
      this.touchState = 'pinch';
      const [a, b] = [...this.touches.values()];
      this.pinch = new Pinch(this.ctl.r.cam, a, b);
      return;
    }
    if (this.touches.size > 2) return;
    if (this.ctl.placing) {
      this.touchState = 'place';
      const w = this.world(e.clientX, e.clientY);
      this.ctl.updatePlacement(w.x, w.y);
      return;
    }
    this.touchState = 'tap';
  }

  private touchMove(e: PointerEvent): void {
    const t = this.touches.get(e.pointerId);
    if (!t) return;
    const px = t.x;
    const py = t.y;
    t.x = e.clientX;
    t.y = e.clientY;
    const ctl = this.ctl;
    const cam = ctl.r.cam;
    if (this.touchState === 'pinch' && this.touches.size >= 2) {
      const [a, b] = [...this.touches.values()];
      this.pinch?.move(a, b);
      return;
    }
    // whoever only watches has nothing to select
    if (this.touchState === 'tap' && Math.hypot(t.x - t.sx, t.y - t.sy) > 12) this.touchState = ctl.player < 0 ? 'pan' : 'box';
    if (this.touchState === 'pan') {
      cam.pan(px - t.x, py - t.y);
    } else if (this.touchState === 'box') {
      ctl.view.dragBox = { x0: t.sx, y0: t.sy, x1: t.x, y1: t.y };
    } else if (this.touchState === 'place') {
      const w = this.world(t.x, t.y);
      ctl.updatePlacement(w.x, w.y);
    }
  }

  private touchUp(e: PointerEvent, cancel: boolean): void {
    const t = this.touches.get(e.pointerId);
    this.touches.delete(e.pointerId);
    if (!t) return;
    const ctl = this.ctl;
    if (this.touchState === 'pinch') {
      if (this.touches.size === 0) this.touchState = 'none';
      else {
        // remaining finger continues as a pan
        this.touchState = 'pan';
        for (const r of this.touches.values()) {
          r.sx = r.x;
          r.sy = r.y;
        }
      }
      return;
    }
    if (cancel) {
      this.touchState = 'none';
      ctl.view.dragBox = null;
      return;
    }
    if (this.touchState === 'box') {
      const a = this.world(t.sx, t.sy);
      const b = this.world(t.x, t.y);
      ctl.boxSelect(a.x, a.y, b.x, b.y, false);
      ctl.view.dragBox = null;
      this.touchState = 'none';
      return;
    }
    if (this.touchState === 'tap') this.tap(t.x, t.y);
    this.touchState = 'none';
  }

  private tap(sx: number, sy: number): void {
    const ctl = this.ctl;
    const w = this.world(sx, sy);
    const ent = this.pick(sx, sy, true);
    if (ctl.targeting) {
      ctl.targetAt(w.x, w.y, ent, false);
      return;
    }
    const now = performance.now();
    const dbl = now - this.lastTap.t < 350 && Math.hypot(sx - this.lastTap.x, sy - this.lastTap.y) < 30;
    this.lastTap = { t: now, x: sx, y: sy };
    if (dbl && ent && ctl.pickable(ent) && ctl.sel.has(ent.id)) ctl.select(ctl.onScreenLike(ent));
    else if (ctl.canAct(w.x, w.y, ent)) ctl.smart(w.x, w.y, ent, false);
    else if (ent) ctl.select([ent]);
    else if (!ctl.steering) {
      // a stray right thumb must not take the army off the joypad
      ctl.sel.clear();
      ctl.bump();
    }
  }

  // ------------------------------------------------------------------ minimap

  private mmDownH(e: PointerEvent): void {
    e.preventDefault();
    const ctl = this.ctl;
    const w = this.far(e);
    if (e.button === 2) {
      ctl.smart(w.x, w.y, undefined, e.shiftKey);
      return;
    }
    if (ctl.targeting) {
      ctl.targetAt(w.x, w.y, undefined, e.shiftKey);
      return;
    }
    this.mmFinger = e.pointerId;
    capture(this.minimap.canvas, e.pointerId);
    this.look(e);
  }

  /** The place in the world under a finger on the small map. */
  private far(e: PointerEvent): { x: number; y: number } {
    const r = this.minimap.canvas.getBoundingClientRect();
    return this.minimap.toWorld(e.clientX - r.left, e.clientY - r.top);
  }

  private onMinimap(e: PointerEvent): { x: number; y: number } | null {
    return document.elementFromPoint(e.clientX, e.clientY) === this.minimap.canvas ? this.far(e) : null;
  }

  private look(e: PointerEvent): void {
    const w = this.far(e);
    this.ctl.r.cam.centerOn(w.x, w.y);
  }

  /** A control group's button dragged out sends the squad to where the finger lets go. Back on the buttons, it calls it off. */
  private dragSquad(i: number, e: PointerEvent, drop: boolean): void {
    const { ctl, minimap } = this;
    const near = document.elementFromPoint(e.clientX, e.clientY) === this.canvas;
    const to = near ? this.world(e.clientX, e.clientY) : this.onMinimap(e);
    ctl.aimGroup(i, drop ? null : to);
    if (!drop || !to) return;
    ctl.send(i, to.x, to.y, near ? this.pick(e.clientX, e.clientY, true) : undefined);
    minimap.pings.push({ ...to, t: 1.5, color: '#50ff70' });
  }

  // ------------------------------------------------------------------ keyboard

  private keydown(e: KeyboardEvent): void {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.querySelector('.overlay')) return;
    const ctl = this.ctl;
    this.keys.add(e.code);
    const k = e.key;
    if (k === 'Escape') {
      ctl.escape();
      e.preventDefault();
      return;
    }
    if (k === 'Enter') {
      this.hud.openChat();
      e.preventDefault();
      return;
    }
    if (/^Digit[0-9]$/.test(e.code)) {
      const i = Number(e.code.slice(5));
      if (e.ctrlKey || e.metaKey) ctl.groupSet(i);
      else if (e.shiftKey) ctl.groupAdd(i);
      else {
        const now = performance.now();
        const again = (this as unknown as { _lg?: { i: number; t: number } })._lg;
        if (ctl.groupSelect(i) && again && again.i === i && now - again.t < 350) ctl.centerOnSelection();
        (this as unknown as { _lg?: { i: number; t: number } })._lg = { i, t: now };
      }
      e.preventDefault();
      return;
    }
    switch (e.code) {
      case 'F10':
        this.onMenu?.();
        e.preventDefault();
        return;
      case 'Pause':
        this.onPause?.();
        e.preventDefault();
        return;
      case 'F1':
        ctl.selectIdleWorker(e.ctrlKey);
        e.preventDefault();
        return;
      case 'F2':
        ctl.selectArmy();
        e.preventDefault();
        return;
      case 'Space':
        ctl.jumpToAlert();
        e.preventDefault();
        return;
      case 'Backspace':
        ctl.cycleBase();
        e.preventDefault();
        return;
      case 'Tab':
        ctl.sel.cycle(ctl.g);
        ctl.bump();
        e.preventDefault();
        return;
      case 'Equal':
      case 'NumpadAdd':
        ctl.r.cam.setZoom(ctl.r.cam.zoom * 1.15);
        return;
      case 'Minus':
      case 'NumpadSubtract':
        ctl.r.cam.setZoom(ctl.r.cam.zoom / 1.15);
        return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Match the key's position, not the character it prints, so the grid
    // stays in the same place on every keyboard layout.
    if (this.hud.pressHotkey(e.code)) e.preventDefault();
  }

  /** Per-frame movement: the joypad, arrow keys and edge scrolling. */
  update(dt: number): void {
    this.ctl.steer(this.hud.push, dt);
    this.ctl.trackAim();
    const cam = this.ctl.r.cam;
    const speed = 900 * this.scrollSpeed * dt;
    let dx = 0;
    let dy = 0;
    if (this.keys.has('ArrowLeft')) dx -= speed;
    if (this.keys.has('ArrowRight')) dx += speed;
    if (this.keys.has('ArrowUp')) dy -= speed;
    if (this.keys.has('ArrowDown')) dy += speed;
    if (this.edgeScroll && !this.hud.touch && this.mouse.inside && this.mouse.x >= 0 && document.hasFocus()) {
      const m = 6;
      if (this.mouse.x <= m) dx -= speed;
      if (this.mouse.x >= window.innerWidth - m) dx += speed;
      if (this.mouse.y <= m) dy -= speed;
      if (this.mouse.y >= window.innerHeight - m) dy += speed;
    }
    if (dx || dy) cam.pan(dx, dy);
    this.canvas.classList.toggle('targeting', !!this.ctl.targeting || !!this.ctl.placing);
    this.minimap.canvas.classList.toggle('targeting', !!this.ctl.targeting);
  }

  get shift(): boolean {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }
}
