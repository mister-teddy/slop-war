// The race picker every player slot uses: emblem, name and author, and a way into the Editor to
// make your own. A list, so it grows with the races.

import { byline, parseRef } from '@slopwar/api';
import { RACES, baseRaceIds } from '@slopwar/engine/data/index.ts';
import type { RaceId } from '@slopwar/engine/data/types.ts';
import type { App } from '../app/app.ts';
import { dropNew, dropdown, pickFace } from './dropdown.ts';
import { emblemCanvas } from './emblem.ts';

export type RacePick = RaceId | 'random';

interface PickerOpts {
  disabled?: boolean;
  /** Adds "Create race", which leads into the Editor. */
  create?: () => void;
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
    keys.map((r) => {
      const race = r === 'random' ? null : RACES[r];
      const ref = parseRef(race?.ref ?? '');
      return { key: r, face: (px: number) => pickFace(emblemCanvas(race && r, px), race?.name ?? opts.anyLabel ?? 'Random', ref ? byline('races', ref) : undefined) };
    }),
    cur,
    pick as (r: RacePick) => void,
    { label: opts.label ?? 'Race this player plays', disabled: opts.disabled, footer: opts.create ? dropNew(app, 'Create race', opts.create) : undefined },
  );
}
