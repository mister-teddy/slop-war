// Ids of every unit, building and research of the Plants race, tied together by kit().
import { kit } from '@slopwars/api';

export type Units =
  | 'seedling' | 'briarling' | 'puffball' | 'thornspitter'
  | 'ironbark' | 'sundew' | 'nightshade' | 'dandelion' | 'lotus-pod' | 'watchspore'
  | 'snapdragon' | 'treant' | 'worldbloom';

export type Buildings =
  | 'heartroot' | 'great-root' | 'elder-tree'
  | 'moss-pod' | 'sap-tap'
  | 'bramble-bed' | 'spore-mound' | 'thorn-patch' | 'bog-pit' | 'bloom-glade' | 'wind-canopy' | 'ancient-grove' | 'sun-crown'
  | 'spine-cactus' | 'burr-stalk';

export type Research = 'creeping-vines' | 'barbed-thorns' | 'entangle' | 'updraft-spores' | 'heartwood';

export const b = kit<Units, Buildings, Research>();
