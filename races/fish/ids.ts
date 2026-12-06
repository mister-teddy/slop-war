// Ids of every unit, building and research of the Fish race, tied together by kit().
import { kit } from '@slopwar/api';

export type Units =
  | 'shrimp' | 'crab' | 'archer' | 'minnow'
  | 'puffer' | 'eel' | 'octopus' | 'jelly' | 'flyingfish' | 'manta'
  | 'hammerhead' | 'whale' | 'turtle'
  | 'torpedo-ray' | 'siphonophore' | 'pistol-shrimp' | 'bubble' | 'oarfish';

export type Buildings =
  | 'throne' | 'beacon' | 'vent'
  | 'grotto' | 'skyreef' | 'abyss-forge'
  | 'tide-archive' | 'leviathan-sanctum' | 'nacre-forge'
  | 'coral-spire' | 'sonar-polyp';

export type Research = 'riptide-leap' | 'chitin-plating' | 'barbed-spines' | 'gale-fins' | 'deep-sonar';

export const b = kit<Units, Buildings, Research>();

export {
  area, barrier, blink, damage, delay, heal, projectile, pull, push, reveal, sequence, status, channel,
} from '@slopwar/api';
export type { Sound, Sprite, Track, Shape } from '@slopwar/api';
