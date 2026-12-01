// Ids of every unit, building and research of the Plants (PvZ-style defensive lawn) race.
import { kit } from '@slopwars/api';

export type Units =
  | 'sun-sprout' | 'peashooter' | 'snow-pea' | 'cherry-bomb' | 'chomper'
  | 'wall-nut' | 'fume-shroom' | 'hypno-shroom' | 'cattail' | 'plantern'
  | 'winter-melon' | 'gloom-shroom' | 'cob-cannon';

export type Buildings =
  | 'conservatory' | 'glasshouse' | 'botanical-dome'
  | 'sunflower' | 'sun-well'
  | 'seedbed' | 'nursery' | 'mycelium-lab' | 'lily-pond' | 'orchard'
  | 'gatling-pea' | 'tall-nut' | 'cactus-tower' | 'spikeweed' | 'torchwood';

export type Research = 'fertilizer' | 'deep-chill' | 'psychedelic-spores' | 'lily-turbo' | 'buttered-cobs';

export const b = kit<Units, Buildings, Research>();
