// Bugs research: swarm speed, range, armor upgrades, and one unlocked spell.
import { b } from './ids.ts';

export const research = {
  'rapid-chitin': b.research({
    name: 'Second Knee', desc: 'Scythes move faster.', at: 'mantid-den', tier: 1, unit: 'mantid', stats: { speed: 0.8 },
  }),
  'grooved-fangs': b.research({
    name: 'Longer Throats', desc: 'Spitters spit 1 tile further.', at: 'termite-mound', tier: 1, unit: 'spitter', stats: { range: 1 },
  }),
  'parasitic-web': b.research({
    name: 'Sticky Web', desc: 'Shriekers learn Sticky Web, rooting and hurting enemies in an area.', at: 'resin-chamber', tier: 2, unit: 'cicada', unlocks: 'web',
  }),
  'gale-wings': b.research({
    name: 'Wider Wings', desc: 'Hollow Husks fly faster.', at: 'wasp-spire', tier: 2, unit: 'june-bug', stats: { speed: 0.8 },
  }),
  'plating-molt': b.research({
    name: 'Thicker Plates', desc: 'Horned Colossi get +1 armor.', at: 'beetle-cavern', tier: 3, unit: 'rhino', stats: { armor: 1 },
  }),
};
