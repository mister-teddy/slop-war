// The race picker every player slot uses: emblem, name and author, and a way into the Editor to
// make your own. A list, so it grows with the races.

import { byline } from '@slopwar/api';
import type { RaceId } from '@slopwar/engine/data/types.ts';
import type { App } from '../app/app.ts';
import { publishedRaces, showRaces } from '../net/content.ts';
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
  let last = cur;
  const el = dropdown<RacePick>(
    app,
    [
      ...publishedRaces().map((r) => ({ key: r.key, face: (px: number) => pickFace(emblemCanvas(r.key, px), r.name, byline('races', r)) })),
      ...(opts.random === false ? [] : [{ key: 'random', face: (px: number) => pickFace(emblemCanvas(null, px), opts.anyLabel ?? 'Random') }]),
    ],
    cur,
    (r) => {
      last = r;
      showRaces([r]).then(
        () => last === r && pick(r),
        (e: Error) => {
          app.audio.ui('error');
          el.replaceWith(racePicker(app, cur, pick, { ...opts, label: e.message } as PickerOpts & { random: false }));
        },
      );
    },
    { label: opts.label ?? 'Race this player plays', disabled: opts.disabled, footer: opts.create ? dropNew(app, 'Create race', opts.create) : undefined },
  );
  return el;
}
