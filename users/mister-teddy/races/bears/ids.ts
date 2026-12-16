// Ids of every Bears unit, building and research. `b` ties references together, so a
// typo in `from:` or `requires:` is a compile error where it's written.
import { kit } from '@slopwar/api';

export type Units =
  | 'hardhat' | 'ranger' | 'lumberjack' | 'honey-medic' | 'beekeeper' | 'mossback' | 'blaze-rider'
  | 'grizzly' | 'sapper' | 'kodiak' | 'tracker' | 'barnstormer' | 'bearloon'
  | 'hoverbear' | 'iron-mama'
  | 'spirit-bear' | 'thunderpaw';

export type Buildings =
  | 'grand-lodge' | 'larder' | 'refinery' | 'bunkhouse' | 'steamworks' | 'airfield'
  | 'workshop' | 'armory' | 'science-lab' | 'gun-tower' | 'flak-turret';

export type Research = 'honey-rush' | 'long-scopes' | 'thick-fur' | 'steam-plating' | 'grand-cannon';

export const b = kit<Units, Buildings, Research>();
