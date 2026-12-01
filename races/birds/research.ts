// Birds research: small stat gains (within the engine's +20 % cap) and one unlocked spell.
import { b } from './ids.ts';

export const research = {
  'hollow-bones': b.research({
    name: 'Hollow Bones', desc: 'Flitterlings fly faster.', at: 'roost', tier: 1, unit: 'flitterling', stats: { speed: 0.8 },
  }),
  'long-necks': b.research({
    name: 'Keen Eyes', desc: 'Glint Magpies flick shards 1 tile further.', at: 'roost', tier: 1, unit: 'magpie', stats: { range: 1 },
  }),
  'night-eyes': b.research({
    name: 'Night Eyes', desc: 'Hushwing Owls learn Night Snare, rooting enemies in an area.', at: 'owlery', tier: 2, unit: 'owl', unlocks: 'snare',
  }),
  updraft: b.research({
    name: 'Updraft', desc: 'Pouchbill Pelicans ride thermals for faster flight.', at: 'aerie', tier: 2, unit: 'pelican', stats: { speed: 0.8 },
  }),
  'iron-plumage': b.research({
    name: 'Iron Plumage', desc: 'Ostriches grow thick armored quills: +1 armour.', at: 'stomping-ground', tier: 3, unit: 'ostrich', stats: { armor: 1 },
  }),
};
