// Plants research: all researched cleanly at the Potting Grove.
import { b } from './ids.ts';

export const research = {
  'rapid-volley': b.research({
    name: 'Rapid Volley', desc: 'Volley Sprouts unlock Rapid Volley (+40 % fire rate for 5s).', at: 'potting-grove', tier: 1, unit: 'tumblepea', unlocks: 'volley',
  }),
  'daze-spores': b.research({
    name: 'Daze Spores', desc: 'Dreamcaps learn Daze Mist, blinding and slowing enemies in an area.', at: 'potting-grove', requires: ['elder-sunbloom'], tier: 2, unit: 'dreamcap', unlocks: 'dazeMist',
  }),
  'lily-breeze': b.research({
    name: 'Lily Breeze', desc: 'Reedpaws glide faster on their floating lily pads.', at: 'potting-grove', requires: ['elder-sunbloom'], tier: 2, unit: 'reedpaw', stats: { speed: 0.8 },
  }),
  'hardened-rind': b.research({
    name: 'Hardened Rind', desc: 'Shellnut Rollers thicken their shells: +1 armor.', at: 'potting-grove', tier: 1, unit: 'shellnut', stats: { armor: 1 },
  }),
  'deep-roots': b.research({
    name: 'Thick Cap', desc: 'Duskcaps reinforce their caps: +1 armor.', at: 'potting-grove', requires: ['solstice-crown'], tier: 3, unit: 'duskcap', stats: { armor: 1 },
  }),
};
