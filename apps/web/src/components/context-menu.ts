import type { App } from '../app/app.ts';
import { h } from '../app/ui.ts';
import { icon } from './icon.ts';
import type { IconId } from '../ui/icons.ts';

export interface MenuItem {
  icon: IconId;
  label: string;
  run: () => void;
  /** Asks for a second click first. */
  confirm?: boolean;
}

let closeOpen = (): void => {};

/** A small menu at (x, y); it closes on a pick, a click elsewhere, Back or Escape. */
export function openMenu(app: App, x: number, y: number, items: readonly MenuItem[]): void {
  if (!items.length) return;
  closeOpen();
  const menu = h('div', { class: 'ctx-menu', role: 'menu' });
  const close = () => {
    off();
    menu.remove();
    document.removeEventListener('pointerdown', outside, true);
  };
  const off = app.pushLayer(close);
  closeOpen = close;
  const outside = (e: Event) => !menu.contains(e.target as Node) && close();
  menu.append(
    ...items.map((it) => {
      const btn = h('button', { type: 'button', role: 'menuitem', class: it.confirm ? 'danger' : '' }, icon(it.icon, 14), it.label);
      btn.onclick = () => {
        app.audio.ui('click');
        if (it.confirm && !btn.classList.contains('armed')) {
          btn.classList.add('armed');
          btn.replaceChildren(icon(it.icon, 14), `${it.label}?`);
          return;
        }
        close();
        it.run();
      };
      return btn;
    }),
  );
  document.body.append(menu);
  menu.style.left = `${Math.min(x, window.innerWidth - menu.offsetWidth - 8)}px`;
  menu.style.top = `${Math.min(y, window.innerHeight - menu.offsetHeight - 8)}px`;
  document.addEventListener('pointerdown', outside, true);
}
