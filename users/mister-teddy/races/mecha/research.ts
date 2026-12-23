// Mecha research: tech levels bring no new robots, only better ones.
import { b } from './ids.ts';

const at = 'wind-tunnel' as const;

export const research = {
  'extra-mature': b.research({ name: 'Extra Rind', desc: 'Big Cheese gets +70 health.', at, tier: 1, unit: 'big-cheese', stats: { hp: 70 } }),
  'longer-ruler': b.research({ name: 'Longer Ruler', desc: 'Long Division reaches 1 tile further.', at, tier: 1, unit: 'long-division', stats: { range: 1 } }),
  'thicker-shell': b.research({ name: 'Thicker Shell', desc: 'Nutcracker gets +70 health.', at, requires: ['machine-hall'], tier: 2, unit: 'nutcracker', stats: { hp: 70 } }),
  'kiln-dried': b.research({ name: 'Kiln Dried', desc: 'Sawmill gets +1 armor.', at, requires: ['machine-hall'], tier: 2, unit: 'sawmill', stats: { armor: 1 } }),
  'snow-tires': b.research({ name: 'Snow Tires', desc: 'Wheelhouse gets +50 health.', at, requires: ['machine-hall'], tier: 2, unit: 'wheelhouse', stats: { hp: 50 } }),
  'strong-tea': b.research({ name: 'Strong Tea', desc: 'Night Shift gets +45 health.', at, requires: ['machine-hall'], tier: 2, unit: 'night-shift', stats: { hp: 45 } }),
  'bigger-tail': b.research({ name: 'Bigger Tail', desc: 'Tailwind gets +50 health.', at, requires: ['machine-hall'], tier: 2, unit: 'tailwind', stats: { hp: 50 } }),
  'deeper-tub': b.research({ name: 'Deeper Tub', desc: 'Slow Sunday gets +90 health.', at, requires: ['mission-control'], tier: 3, unit: 'slow-sunday', stats: { hp: 90 } }),
  'third-opinion': b.research({ name: 'Better Handwriting', desc: 'Second Opinion reaches 1 tile further.', at, requires: ['mission-control'], tier: 3, unit: 'second-opinion', stats: { range: 1 } }),
  'double-tape': b.research({ name: 'Double Tape', desc: 'Spare Parts gets +50 health.', at, requires: ['mission-control'], tier: 3, unit: 'spare-parts', stats: { hp: 50 } }),
};
