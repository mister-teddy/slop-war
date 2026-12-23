// Ids of every unit, building and research of the Polar race.
import { kit } from '@slopwar/api';

export type Units =
  | 'shoveller' | 'shieldwall' | 'long-shot'
  | 'lamp-ermine' | 'aurora-fox' | 'sled-mortar' | 'puffin-scout'
  | 'reindeer-lancer' | 'storm-albatross' | 'ice-breaker'
  | 'old-tusk' | 'borealis' | 'frostling';

export type Buildings =
  | 'hearth-hall' | 'great-hearth' | 'aurora-court'
  | 'warm-hut' | 'steam-well' | 'drill-yard' | 'sled-works' | 'hall-of-names'
  | 'harpoon-tower' | 'snow-fort' | 'wool-mill';

export type Research = 'thick-wool' | 'long-barrel' | 'snowball' | 'steel-runners' | 'keel-plates';

export const b = kit<Units, Buildings, Research>();
