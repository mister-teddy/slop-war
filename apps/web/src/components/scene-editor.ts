// Sets up a scene: the units on each side and how many of each.

import type { App } from '../app/app.ts';
import { MAX_COUNT, type Army, type Scene } from '../app/scene.ts';
import { h } from '../app/ui.ts';
import { dropdown, type DropItem } from './dropdown.ts';
import { icon } from './icon.ts';
import { duel } from './match-lobby.ts';
import { openModal } from './modal.ts';

export interface SceneEditorProps {
  title: string;
  scene: Pick<Scene, 'mine' | 'enemies'>;
  /** Units to pick from: yours, then the enemies'. */
  items: readonly [readonly DropItem<string>[], readonly DropItem<string>[]];
  roll: () => Pick<Scene, 'mine' | 'enemies'>;
  save: (s: Scene) => void;
}

export function openSceneEditor(app: App, o: SceneEditorProps): void {
  let armies = [new Map(Object.entries(o.scene.mine)), new Map(Object.entries(o.scene.enemies))] as const;
  const body = h('div', { class: 'scene-edit' });
  const save = h('button', { type: 'button', class: 'mbtn primary compact', onclick: () => {
    app.audio.ui('click');
    close();
    const [mine, enemies] = armies.map((a): Army => Object.fromEntries(a)) as [Army, Army];
    o.save({ mine, enemies });
  } }, icon('check', 14), 'Save');

  const side = (i: 0 | 1): HTMLElement[] => {
    const army = armies[i];
    const items = o.items[i];
    const set = (id: string, n: number) => {
      if (n > 0) army.set(id, Math.min(MAX_COUNT, n));
      else army.delete(id);
      draw();
    };
    const button = (id: string, n: number, label: string, face: Node | string) =>
      h('button', { type: 'button', class: 'chip-btn', 'aria-label': label, onclick: () => { app.audio.ui('click'); set(id, n); } }, face);
    return [
      h('b', {}, i ? 'Enemies' : 'You'),
      ...[...army].flatMap(([id, n]) => {
        const it = items.find((x) => x.key === id);
        if (!it) return [];
        const count = h('input', { type: 'number', min: '1', max: String(MAX_COUNT), value: String(n), 'aria-label': `How many ${it.tip}` });
        count.onchange = () => set(id, Math.floor(Number(count.value)) || 0);
        return [
          h(
            'div',
            { class: 'scene-row' },
            h('span', { 'data-tip': it.tip }, ...it.face(40)),
            button(id, n - 1, n > 1 ? 'One less' : 'Remove', n > 1 ? '−' : icon('trash', 14)),
            count,
            button(id, n + 1, 'One more', icon('plus', 14)),
          ),
        ];
      }),
      dropdown(app, items, '', (id) => set(id, (army.get(id) ?? 0) + 1), { label: i ? 'Add an enemy' : 'Add a unit of yours', grid: true, face: () => [icon('plus', 18)] }),
    ];
  };
  const draw = () => {
    body.replaceChildren(duel(side(0), side(1)));
    save.disabled = armies.some((a) => !a.size);
  };
  draw();
  const close = openModal(
    app,
    'scene-box',
    [icon('army'), ` ${o.title}`],
    [
      body,
      h(
        'div',
        { class: 'create-foot' },
        h('button', { type: 'button', class: 'mbtn compact', onclick: () => {
          app.audio.ui('click');
          const s = o.roll();
          armies = [new Map(Object.entries(s.mine)), new Map(Object.entries(s.enemies))];
          draw();
        } }, icon('dice', 14), 'Random'),
        save,
      ),
    ],
  );
}
