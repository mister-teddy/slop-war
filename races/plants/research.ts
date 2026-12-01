// Plants research: small stat gains (within the engine's +20 % cap) and one unlocked spell.
import { b } from './ids.ts';

export const research = {
  'creeping-vines': b.research({
    name: 'Creeping Vines', desc: 'Flytrap Snaplings scamper faster.', at: 'bramble-bed', tier: 1, unit: 'snapling', stats: { speed: 0.8 },
  }),
  'barbed-needles': b.research({
    name: 'Barbed Needles', desc: 'Needler Cacti launch needles 1 tile further.', at: 'thorn-patch', tier: 1, unit: 'cactus', stats: { range: 1 },
  }),
  'shriek-bloom': b.research({
    name: 'Shriek Bloom', desc: 'Screaming Mandrakes learn Mandrake Wail, blasting a cone of sonic agony.', at: 'bloom-glade', tier: 2, unit: 'mandrake', unlocks: 'wail',
  }),
  'updraft-spores': b.research({
    name: 'Updraft Spores', desc: 'Lotus Airships ride thermals: faster ferrying.', at: 'wind-canopy', tier: 2, unit: 'lotus-pod', stats: { speed: 0.8 },
  }),
  heartwood: b.research({
    name: 'Heartwood', desc: 'Ironoak Colossi harden their bark: +1 armour.', at: 'ancient-grove', tier: 3, unit: 'treant', stats: { armor: 1 },
  }),
};
