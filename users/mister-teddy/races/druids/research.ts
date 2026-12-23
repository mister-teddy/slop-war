// Druids research, read aloud at the Story Stump.
import { b } from './ids.ts';

const at = 'story-stump' as const;

export const research = {
  'longer-bows': b.research({ name: 'Longer Bows', desc: 'Hare Archers reach 1 tile further.', at, tier: 1, unit: 'hare-archer', stats: { range: 1 } }),
  'winter-coat': b.research({ name: 'Winter Coat', desc: 'Leaf Martens get +25 health.', at, tier: 1, unit: 'leaf-marten', stats: { hp: 25 } }),
  'old-growth': b.research({ name: 'Old Growth', desc: 'Stag Druids get +35 health.', at, requires: ['moon-hollow'], tier: 2, unit: 'stag-druid', stats: { hp: 35 } }),
  'heavier-stones': b.research({ name: 'Longer Arm', desc: 'Trebuchet Oaks reach 1 tile further.', at, requires: ['moon-hollow'], tier: 2, unit: 'trebuchet-oak', stats: { range: 1 } }),
  'moss-coat': b.research({ name: 'Moss Coat', desc: 'Menhirs get +1 armor.', at, requires: ['star-hollow'], tier: 3, unit: 'menhir', stats: { armor: 1 } }),
  'deep-roots': b.research({ name: 'Deeper Roots', desc: 'Skyroots get +80 health.', at, requires: ['star-hollow'], tier: 3, unit: 'skyroot', stats: { hp: 80 } }),
};
