// Ids of every Bears unit, building and research. `b` ties references together, so a
// typo in `from:` or `requires:` is a compile error where it's written.
import { kit } from '@slopwar/api';

export type Units =
  | 'hardhat' | 'slinger' | 'timberjack' | 'prowler' | 'bruin' | 'shaman' | 'shade'
  | 'firecart' | 'snaptrap' | 'crawler' | 'harpooner' | 'iron-kodiak'
  | 'ambulloon' | 'flapjack' | 'nightglider' | 'lookout' | 'stinger-box' | 'ursa-major';

export type Buildings =
  | 'lodge' | 'fortress' | 'cellar' | 'sap-tap' | 'den' | 'foundry' | 'aerie'
  | 'workshop' | 'armory' | 'observatory' | 'stockade' | 'hive-tower';

export type Research = 'honey-rush' | 'thick-hide' | 'shadow-silk' | 'steel-plating' | 'big-dipper';

export const b = kit<Units, Buildings, Research>();
