// Bugs research: classic Zerg-style metabolic upgrades and one unlocked spell.
import { b } from './ids.ts';

export const research = {
  'rapid-chitin': b.research({
    name: 'Metabolic Boost', desc: 'Scythe Mantids scuttle faster.', at: 'mantid-den', tier: 1, unit: 'mantid', stats: { speed: 0.8 },
  }),
  'grooved-fangs': b.research({
    name: 'Grooved Fangs', desc: 'Acid Termites spit 1 tile further.', at: 'termite-mound', tier: 1, unit: 'spitter', stats: { range: 1 },
  }),
  'parasitic-web': b.research({
    name: 'Parasitic Web', desc: 'Brood Cicadas learn Parasitic Web, rooting and damaging enemies in an area.', at: 'resin-chamber', tier: 2, unit: 'cicada', unlocks: 'web',
  }),
  'gale-wings': b.research({
    name: 'Gale Wings', desc: 'Balloon Beetles fly faster.', at: 'wasp-spire', tier: 2, unit: 'june-bug', stats: { speed: 0.8 },
  }),
  'plating-molt': b.research({
    name: 'Chitinous Plating', desc: 'Goliath Rhino Beetles thicken their armor: +1 armor.', at: 'beetle-cavern', tier: 3, unit: 'rhino', stats: { armor: 1 },
  }),
};
