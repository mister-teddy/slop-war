// Keeps the mouse inside a fullscreen match, so scrolling up doesn't pull the browser's title bar over the map.
// A locked mouse has no cursor, and the browser sends its events to the page at the spot where it was locked.
// So this draws a cursor and sends every event again to what is under it: the map, HUD and tooltips can't tell.
// `:hover` and `:active` can't be sent. vite.config.ts makes those styles follow [data-hover] and [data-active] too.

import { cursor } from '../components/cursor.ts';
import { h } from '../app/ui.ts';

const PAGE = document.documentElement;
const EVENTS = ['pointermove', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'contextmenu', 'wheel'] as const;
/** From a slider's end to the middle of its knob there, px. */
const KNOB = 10.5;

let captured: Element | null = null;

/** Sends the pointer's events to `el` until it is let go. */
export function capture(el: Element, id: number): void {
  if (document.pointerLockElement) {
    captured = el;
    return;
  }
  try {
    el.setPointerCapture(id);
  } catch {
    // pointers the browser considers inactive can't be captured
  }
}

const upFrom = (el: Element | null): Element[] => (el ? [el, ...upFrom(el.parentElement)] : []);

export class HeldMouse {
  private x = innerWidth / 2;
  private y = innerHeight / 2;
  private wanted = false;
  /** What the cursor is on, and what it was pressed on: the innermost element first. */
  private over: Element[] = [];
  private pressed: Element[] = [];
  private art = cursor('mouse-cursor', h('i'));
  private off = new AbortController();

  constructor() {
    const { signal } = this.off;
    for (const type of EVENTS) window.addEventListener(type, (e) => this.on(e), { signal, capture: true, passive: false });
    document.addEventListener('pointerlockchange', () => (document.pointerLockElement ? this.draw() : this.letGo()), { signal });
  }

  /** Locks the mouse for as long as it is wanted. Read every frame. */
  hold(wanted: boolean): void {
    if (wanted === this.wanted) return;
    this.wanted = wanted;
    if (wanted) void this.lock();
    else document.exitPointerLock();
  }

  dispose(): void {
    this.hold(false);
    this.letGo();
    this.off.abort();
  }

  /** The browser wants a click first, unless the game itself was the last to let go. */
  private async lock(): Promise<void> {
    try {
      await PAGE.requestPointerLock();
      if (!this.wanted) document.exitPointerLock();
    } catch {
      // the next click tries again
    }
  }

  private letGo(): void {
    this.art.remove();
    captured = null;
    this.light(false);
    this.enter([]);
  }

  private on(e: MouseEvent): void {
    if (!e.isTrusted || (e instanceof PointerEvent && e.pointerType === 'touch')) return;
    if (!document.pointerLockElement) {
      this.x = e.clientX;
      this.y = e.clientY;
      if (e.type !== 'pointerdown' || !this.wanted) return;
      this.pressed = upFrom(e.target as Element);
      void this.lock();
      return;
    }
    e.stopImmediatePropagation();
    if (e.type === 'pointermove') {
      this.x = Math.min(innerWidth - 1, Math.max(0, this.x + e.movementX));
      this.y = Math.min(innerHeight - 1, Math.max(0, this.y + e.movementY));
      this.draw();
    }
    this.enter(upFrom(captured ?? document.elementFromPoint(this.x, this.y)));
    if (e.type === 'pointerdown') {
      this.pressed = this.over;
      this.light(true);
    }
    const to = e.type === 'click' ? this.over.find((el) => this.pressed.includes(el)) : this.over[0];
    if (e.type === 'contextmenu' || !this.send(e, to)) e.preventDefault();
    if (to) this.operate(e.type, to);
    if (e.type === 'pointerup') {
      captured = null;
      this.light(false);
    }
  }

  private draw(): void {
    if (!this.art.isConnected) document.body.append(this.art);
    this.art.style.translate = `${this.x}px ${this.y}px`;
  }

  /** False when a listener prevented it. */
  private send(e: MouseEvent, to: Element | undefined): boolean {
    if (!to || (e.type === 'click' && to.closest(':disabled'))) return true;
    const Kind = e.constructor as typeof MouseEvent;
    // everything about the event but where it was
    const { x, y } = this;
    return to.dispatchEvent(new Kind(e.type, new Proxy(e, { get: (_, k) => (k === 'clientX' ? x : k === 'clientY' ? y : Reflect.get(e, k)) })));
  }

  private enter(over: Element[]): void {
    const left = this.over;
    if (over[0] === left[0]) return;
    this.over = over;
    const cross = (type: string, els: Element[], on: boolean) => {
      for (const el of els) {
        el.toggleAttribute('data-hover', on);
        el.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse' }));
      }
    };
    cross('pointerleave', left.filter((el) => !over.includes(el)), false);
    cross('pointerenter', over.filter((el) => !left.includes(el)), true);
    (over[0] ?? PAGE).dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
  }

  private light(on: boolean): void {
    for (const el of this.pressed) el.toggleAttribute('data-active', on);
  }

  /** A list and a slider only obey the browser's own mouse: here a click picks the list's next option. */
  private operate(type: string, el: Element): void {
    if (el instanceof HTMLSelectElement && type === 'click') {
      el.selectedIndex = (el.selectedIndex + 1) % el.length;
      el.dispatchEvent(new Event('change'));
    }
    if (!(el instanceof HTMLInputElement) || el.type !== 'range') return;
    if (type === 'pointerdown') captured = el;
    if (captured !== el) return;
    const { left, width } = el.getBoundingClientRect();
    const share = Math.min(1, Math.max(0, (this.x - left - KNOB) / (width - 2 * KNOB)));
    el.value = String(Number(el.min) + share * (Number(el.max) - Number(el.min)));
    if (type === 'pointerup') el.dispatchEvent(new Event('change'));
  }
}
