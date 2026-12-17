import type { App } from '../app/app.ts';
import { h } from '../app/ui.ts';
import { icon } from './icon.ts';

export interface MenuItem {
  icon: string;
  label: string;
  run: () => void;
  /** Asks for a second click first. */
  confirm?: boolean;
}

/** A small menu at (x, y); it closes on a pick, a click elsewhere or Escape. */
export function openMenu(app: App, x: number, y: number, items: readonly MenuItem[]): void {
  if (!items.length) return;
  document.querySelector('.ctx-menu')?.remove();
  const menu = h('div', { class: 'ctx-menu', role: 'menu' });
  const close = () => {
    menu.remove();
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('keydown', esc, true);
  };
  const outside = (e: Event) => !menu.contains(e.target as Node) && close();
  const esc = (e: KeyboardEvent) => e.key === 'Escape' && close();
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
  const r = menu.getBoundingClientRect();
  menu.style.left = `${Math.min(x, window.innerWidth - r.width - 8)}px`;
  menu.style.top = `${Math.min(y, window.innerHeight - r.height - 8)}px`;
  document.addEventListener('pointerdown', outside, true);
  document.addEventListener('keydown', esc, true);
}
