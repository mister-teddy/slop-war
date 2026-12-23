// Ids of every unit, building and research of the Monsters race.
import { kit } from '@slopwar/api';

export type Units =
  | 'stowaway' | 'speed-bump' | 'hydrant'
  | 'rush-hour' | 'foghorn' | 'blackout' | 'landlady' | 'jet-lag'
  | 'downtown' | 'wrecking-ball'
  | 'kingstone' | 'faultline'
  | 'warm-clutch' | 'sticky-clutch' | 'spawnling';

export type Buildings =
  | 'beached-hull' | 'broken-quarter' | 'drowned-skyline'
  | 'container-stack' | 'cracked-tank' | 'dry-dock' | 'substation' | 'demolition-site' | 'sinkhole'
  | 'lighthouse' | 'parking-garage' | 'boiler-room';

export type Research = 'thick-skulls' | 'high-pressure' | 'tow-cables' | 'leaky-drums' | 'steel-frames';

export const b = kit<Units, Buildings, Research>();
