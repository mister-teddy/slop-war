// Ids of every unit, building and research of the Plants (living turret-garden) race.
import { kit } from '@slopwars/api';

export type Units =
  | 'sproutling' | 'tumblepea' | 'blastberry' | 'shellnut'
  | 'reedpaw' | 'cinderpod' | 'dreamcap' | 'glowgourd'
  | 'duskcap' | 'maize-mortar';

export type Buildings =
  | 'sunbloom-heart' | 'elder-sunbloom' | 'solstice-crown'
  | 'sunbulb' | 'nectar-well' | 'potting-grove'
  | 'podspitter' | 'frostpod' | 'snapmaw' | 'ironnut' | 'thornbed' | 'needle-cactus'
  | 'puffcap' | 'frostmelon' | 'emberstump';

export type Research = 'rapid-volley' | 'daze-spores' | 'lily-breeze' | 'hardened-rind' | 'deep-roots';

export const b = kit<Units, Buildings, Research>();
