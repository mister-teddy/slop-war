// The race picker every player slot uses: emblem, name and author, each race's tech tree a
// click away, and a way into the Editor to make your own. A list, so it grows with the races.

import { isHouse, parseRef } from '@slopwar/api';
import { RACES, baseRaceIds } from '@slopwar/engine/data/index.ts';
import type { RaceId } from '@slopwar/engine/data/types.ts';
import type { App } from '../app/app.ts';
import { h } from '../app/ui.ts';
import { dropNew, dropdown, pickFace } from './dropdown.ts';
import { emblemCanvas } from './emblem.ts';
import { icon } from './icon.ts';

export type RacePick = RaceId | 'random';

const author = (r: RaceId): string | undefined => {
  const p = parseRef(RACES[r]?.ref ?? '');
  return p && !isHouse(p.owner, 'races', p.id) ? p.owner : undefined;
};

interface PickerOpts {
  disabled?: boolean;
  /** Adds "Create race", which leads into the Editor. */
  create?: () => void;
  /** Each race's tech tree button (off where the tech tree is already showing). */
  techTree?: boolean;
  /** What the no-race choice reads as: Random in a lobby, All races in a filter. */
  anyLabel?: string;
  /** Its tooltip. */
  label?: string;
}

export function racePicker(app: App, cur: RacePick, pick: (r: RacePick) => void, opts?: PickerOpts & { random?: true }): HTMLElement;
export function racePicker(app: App, cur: RaceId, pick: (r: RaceId) => void, opts: PickerOpts & { random: false }): HTMLElement;
export function racePicker(app: App, cur: RacePick, pick: (r: RaceId) => void, opts: PickerOpts & { random?: boolean } = {}): HTMLElement {
  const keys: RacePick[] = [...baseRaceIds(), ...(opts.random === false ? [] : ['random' as const])];
  return dropdown(
    app,
    keys.map((r) => ({
      key: r,
      face: (px: number) => (r === 'random' ? pickFace(emblemCanvas(null, px), opts.anyLabel ?? 'Random') : pickFace(emblemCanvas(r, px), RACES[r].name, author(r) && `@${author(r)}`)),
      extra:
        r === 'random' || opts.techTree === false
          ? undefined
          : (close: () => void) =>
              h('button', { type: 'button', class: 'qbtn', 'data-tip': 'Tech tree', 'aria-label': `${RACES[r].name} tech tree`, onclick: () => { close(); app.manualScreen(true, () => {}, r); } }, icon('tree')),
    })),
    cur,
    pick as (r: RacePick) => void,
    { label: opts.label ?? 'Race this player plays', disabled: opts.disabled, footer: opts.create ? dropNew(app, 'Create race', opts.create) : undefined },
  );
}
