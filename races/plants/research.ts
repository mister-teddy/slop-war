// Plants research: small stat gains (within the engine's +20 % cap) and one unlocked spell.
import { b } from './ids.ts';

export const research = {
  'creeping-vines': b.research({
    name: 'Creeping Vines', desc: 'Briarlings scurry faster.', at: 'bramble-bed', tier: 1, unit: 'briarling', stats: { speed: 0.8 },
  }),
  'barbed-thorns': b.research({
    name: 'Barbed Thorns', desc: 'Thornspitters launch spines 1 tile further.', at: 'thorn-patch', tier: 1, unit: 'thornspitter', stats: { range: 1 },
  }),
  entangle: b.research({
    name: 'Entangling Vines', desc: 'Nightshade Blooms learn Entangling Vines, rooting enemies in an area.', at: 'bloom-glade', tier: 2, unit: 'nightshade', unlocks: 'vines',
  }),
  'updraft-spores': b.research({
    name: 'Updraft Spores', desc: 'Lotus Ferries ride thermals: faster ferrying.', at: 'wind-canopy', tier: 2, unit: 'lotus-pod', stats: { speed: 0.8 },
  }),
  heartwood: b.research({
    name: 'Heartwood', desc: 'Ancient Treants harden their bark: +1 armour.', at: 'ancient-grove', tier: 3, unit: 'treant', stats: { armor: 1 },
  }),
};
