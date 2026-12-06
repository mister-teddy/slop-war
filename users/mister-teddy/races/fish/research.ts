// Research: stat upgrades at the Nacre Forge and Tide Archive, plus the Riptide Leap unlock.
import { b } from './ids.ts';

export const research = {
  'riptide-leap': b.research({
    name: 'Riptide Leap', desc: 'Archerfish Lancers learn to ride currents (unlocks Riptide Leap).',
    at: 'tide-archive', tier: 2, unit: 'archer', unlocks: 'leap',
  }),
  'chitin-plating': b.research({
    name: 'Chitin Plating', desc: 'Reefguard Crabs grow thicker carapaces: +1 armor.',
    at: 'nacre-forge', tier: 1, unit: 'crab', stats: { armor: 1 },
  }),
  'barbed-spines': b.research({
    name: 'Barbed Spines', desc: 'Spinepuffers throw their volleys 1 tile further.',
    at: 'nacre-forge', tier: 2, unit: 'puffer', stats: { range: 1 },
  }),
  'gale-fins': b.research({
    name: 'Gale Fins', desc: 'Gale Flyingfish glide faster: +0.75 speed.',
    at: 'nacre-forge', tier: 2, unit: 'flyingfish', stats: { speed: 0.75 },
  }),
  'deep-sonar': b.research({
    name: 'Deep Sonar', desc: 'Ghostglass Jellies sense further: +3 sight.',
    at: 'tide-archive', tier: 2, unit: 'jelly', stats: { sight: 3 },
  }),
};
