// The race picker and search above every browse list (Ladder, History, Replays).

import type { RaceId } from '@slopwar/engine/data/types.ts';
import type { App } from '../app/app.ts';
import { h } from '../app/ui.ts';
import { racePicker, type RacePick } from './race-picker.ts';
import { searchInput } from './search.ts';

export interface Filter {
  race: RacePick;
  q: string;
}

export const newFilter = (): Filter => ({ race: 'random', q: '' });

/** An item passes when one of its races is the picked one (a null race plays any) and its text holds the search. */
export function passes(f: Filter, races: (RaceId | null)[], text: string): boolean {
  const q = f.q.trim().toLowerCase();
  return (f.race === 'random' || races.some((r) => r === null || r === f.race)) && (!q || text.toLowerCase().includes(q));
}

export function filterBar(app: App, f: Filter, changed: () => void): HTMLElement {
  const picker = (): HTMLElement =>
    racePicker(app, f.race, (r) => {
      f.race = r;
      bar.firstElementChild!.replaceWith(picker());
      changed();
    }, { anyLabel: 'All races', label: 'Race to show games of' });
  const bar = h('div', { class: 'row split-bar' });
  bar.append(picker(), searchInput('Bot or @owner', f.q, (v) => { f.q = v; changed(); }));
  return bar;
}
