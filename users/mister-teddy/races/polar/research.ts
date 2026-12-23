// Polar research, all knitted or bolted together at the Wool Mill.
import { b } from './ids.ts';

export const research = {
  'thick-wool': b.research({ name: 'Thick Wool', desc: 'Shieldwalls get +25 health.', at: 'wool-mill', tier: 1, unit: 'shieldwall', stats: { hp: 25 } }),
  'long-barrel': b.research({ name: 'Longer Barrel', desc: 'Long Shots reach 1 tile further.', at: 'wool-mill', tier: 1, unit: 'long-shot', stats: { range: 1 } }),
  snowball: b.research({ name: 'Snowball', desc: 'Aurora Foxes learn to roll an enemy up in snow.', at: 'wool-mill', requires: ['great-hearth'], tier: 2, unit: 'aurora-fox', unlocks: 'snowball' }),
  'steel-runners': b.research({ name: 'Steel Runners', desc: 'Sled Mortars slide faster.', at: 'wool-mill', requires: ['great-hearth'], tier: 2, unit: 'sled-mortar', stats: { speed: 0.6 } }),
  'keel-plates': b.research({ name: 'Keel Plates', desc: 'Ice Breakers get +1 armor.', at: 'wool-mill', requires: ['aurora-court'], tier: 3, unit: 'ice-breaker', stats: { armor: 1 } }),
};
