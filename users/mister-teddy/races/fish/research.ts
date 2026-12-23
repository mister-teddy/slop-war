// Research: stat upgrades at the Stardust Clam and the Spiral Archive, plus the Slingshot unlock.
import { b } from './ids.ts';

export const research = {
  'riptide-leap': b.research({
    name: 'Slingshot', desc: 'Comet Archers learn Slingshot.',
    at: 'tide-archive', tier: 2, unit: 'archer', unlocks: 'leap',
  }),
  'chitin-plating': b.research({
    name: 'Iron Core', desc: 'Meteor Crabs get +1 armor.',
    at: 'nacre-forge', tier: 1, unit: 'crab', stats: { armor: 1 },
  }),
  'barbed-spines': b.research({
    name: 'Longer Flares', desc: 'Nova Puffers throw their flares 1 tile further.',
    at: 'nacre-forge', tier: 2, unit: 'puffer', stats: { range: 1 },
  }),
  'gale-fins': b.research({
    name: 'Solar Wind', desc: 'Meteor Skimmers fly faster: +0.75 speed.',
    at: 'nacre-forge', tier: 2, unit: 'flyingfish', stats: { speed: 0.75 },
  }),
  'deep-sonar': b.research({
    name: 'Full Moon', desc: 'Moon Jellies see further: +3 sight.',
    at: 'tide-archive', tier: 2, unit: 'jelly', stats: { sight: 3 },
  }),
};
