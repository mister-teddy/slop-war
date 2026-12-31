// Tiny DOM helpers for menu screens.

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, unknown> = {},
  ...children: (Node | string | null | undefined | false)[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = String(v);
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    else if (k === 'html') e.innerHTML = String(v);
    else if (k in e && typeof v !== 'string') (e as unknown as Record<string, unknown>)[k] = v;
    else e.setAttribute(k, String(v));
  }
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return e;
}

const filled = matchMedia('(display-mode: fullscreen)');
let entering = false;
/** By the game's own button or the browser's. */
export const fullscreen = (): boolean => entering || !!document.fullscreenElement || filled.matches;

/** Going fullscreen uses up the click, so `first` does what needs one too. */
export function toggleFullscreen(first?: () => void): void {
  if (document.fullscreenElement) {
    void document.exitFullscreen().catch(() => {});
    return;
  }
  entering = true;
  first?.();
  const { keyboard } = navigator as Navigator & { keyboard?: { lock(keys: string[]): Promise<void> } };
  document.documentElement
    .requestFullscreen({ navigationUI: 'hide' })
    // Esc cancels an order in a match, so leaving takes a long press
    .then(() => void keyboard?.lock(['Escape']).catch(() => {}), () => {})
    .finally(() => (entering = false));
  const so = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  so.lock?.('landscape').catch(() => {});
}

/** Plays an element's way in, once: what comes in later doesn't. */
export function enter(el: HTMLElement): void {
  el.inert = false;
  el.classList.remove('leaving');
  el.classList.add('arriving');
  setTimeout(() => el.classList.remove('arriving'), 1000);
}

/** Plays an element's way out, then removes it. */
export function exit(el: HTMLElement): void {
  el.inert = true;
  el.classList.add('leaving');
  void Promise.allSettled(el.getAnimations().map((a) => a.finished)).then(() => el.remove());
}
