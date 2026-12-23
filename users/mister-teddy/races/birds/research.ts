// Birds research: small stat gains (within the engine's +20 % cap) and one unlocked spell.
import { b } from './ids.ts';

export const research = {
  'hollow-bones': b.research({
    name: 'Triple Somersault', desc: 'Tumblers fly faster.', at: 'roost', tier: 1, unit: 'flitterling', stats: { speed: 0.8 },
  }),
  'long-necks': b.research({
    name: 'Blindfold Practice', desc: 'Knife Throwers throw 1 tile further.', at: 'roost', tier: 1, unit: 'magpie', stats: { range: 1 },
  }),
  'night-eyes': b.research({
    name: 'Stand Still', desc: 'Hypnotists learn Stand Still, rooting enemies in an area.', at: 'owlery', tier: 2, unit: 'owl', unlocks: 'snare',
  }),
  updraft: b.research({
    name: 'Sugar Rush', desc: 'Candy Pelicans fly faster.', at: 'aerie', tier: 2, unit: 'pelican', stats: { speed: 0.8 },
  }),
  'iron-plumage': b.research({
    name: 'Brass Plating', desc: 'Calliopes get +1 armor.', at: 'stomping-ground', tier: 3, unit: 'ostrich', stats: { armor: 1 },
  }),
};
