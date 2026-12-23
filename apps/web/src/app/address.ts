import type { PlaceId } from '../components/places.ts';
import type { EditorStart } from './editor.ts';

/** Every page, and the place on the star map it belongs to. */
const PAGES = {
  skirmish: 'skirmish',
  arena: 'arena',
  live: 'arena',
  join: 'arena',
  editor: 'editor',
  manual: 'manual',
  replays: 'replays',
  settings: 'settings',
  credits: 'settings',
} as const satisfies Record<string, PlaceId>;

/** A page's place in the address bar. A query works at any base path (older builds live at v/<hash>/) and on static hosting. */
export type Address = '' | `?${keyof typeof PAGES}${string}`;

/** The page an address belongs to; moving within it adds nothing to the browser's history. */
export const pageOf = (query: string): string => query.slice(1).split(/[=&]/)[0]!;

/** Where the space behind an address is seen from: a place, or the whole star map. */
export const placeOf = (address: Address): PlaceId | null => PAGES[pageOf(address) as keyof typeof PAGES] ?? null;

export const editorAddress = ({ race, unit, bot }: EditorStart = {}): Address =>
  `?editor${Object.entries({ race, unit, bot }).map(([k, v]) => (v ? `&${k}=${encodeURIComponent(v)}` : '')).join('')}`;
