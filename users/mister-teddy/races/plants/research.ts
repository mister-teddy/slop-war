// Plants research: all of it done at the Potting Shed.
import { b } from './ids.ts';

export const research = {
  'rapid-volley': b.research({
    name: 'Bad Temper', desc: 'Pipsqueaks learn to spit 40 % faster for 5 seconds.', at: 'potting-grove', tier: 1, unit: 'tumblepea', unlocks: 'volley',
  }),
  'daze-spores': b.research({
    name: 'Lullaby', desc: 'Poppies learn to slow and blind an area.', at: 'potting-grove', requires: ['elder-sunbloom'], tier: 2, unit: 'dreamcap', unlocks: 'dazeMist',
  }),
  'lily-breeze': b.research({
    name: 'Good Breeze', desc: 'Wishflowers float faster.', at: 'potting-grove', requires: ['elder-sunbloom'], tier: 2, unit: 'reedpaw', stats: { speed: 0.8 },
  }),
  'hardened-rind': b.research({
    name: 'More Layers', desc: 'Tearjerkers get +1 armor.', at: 'potting-grove', tier: 1, unit: 'shellnut', stats: { armor: 1 },
  }),
  'deep-roots': b.research({
    name: 'Deep Roots', desc: 'Great Turnips dig in: +1 armor.', at: 'potting-grove', requires: ['solstice-crown'], tier: 3, unit: 'duskcap', stats: { armor: 1 },
  }),
};
