// Bugs: a swarming insect hive. Worker Grubs morph into hive buildings on spreading
// brood ground, every bug hatches from eggs at the Hive Heart, everything regenerates,
// and bugs evolve into deadlier forms (Mantid -> Bombardier, Wasp -> Dragonfly).
import { b } from './ids.ts';
import { bombardier, grub, mantid, spitter } from './units/tier1.ts';
import { antlion, cicada, cricket, firefly, juneBug, locust, scarab, wasp } from './units/tier2.ts';
import { dragonfly, mothQueen, rhino } from './units/tier3.ts';
import {
  acidNest, beetleCavern, broodLair, hiveHeart, larvaPod, mantidDen, nectarVat, queenHive,
  resinChamber, royalCocoon, sandPit, spikeStalk, termiteMound, venomChimney, waspSpire,
} from './buildings.ts';
import { research } from './research.ts';
import { emblem } from './emblem.ts';

export default b.race({
  id: 'bugs',
  name: 'Bugs',
  desc: 'A relentless insect swarm that hatches from eggs at the Hive Heart, morphs Grubs into structures on spreading brood ground, regenerates, and evolves deadlier forms.',
  theme: 'swarming chitinous hive, eggs, burrowing antlions, bouncing wasps, horned colossi, mind parasites',
  emblem,
  mechanics: { build: 'morph', production: 'eggs', placement: 'ground', sustain: 'regenerate' },
  worker: 'grub',
  townhall: 'hive-heart',
  units: {
    grub, mantid, bombardier, spitter,
    scarab, antlion, cicada, wasp, 'june-bug': juneBug, firefly,
    dragonfly, rhino, 'moth-queen': mothQueen,
    cricket, locust,
  },
  buildings: {
    'hive-heart': hiveHeart, 'brood-lair': broodLair, 'queen-hive': queenHive, 'larva-pod': larvaPod, 'nectar-vat': nectarVat,
    'mantid-den': mantidDen, 'acid-nest': acidNest, 'termite-mound': termiteMound, 'sand-pit': sandPit,
    'resin-chamber': resinChamber, 'wasp-spire': waspSpire, 'beetle-cavern': beetleCavern, 'royal-cocoon': royalCocoon,
    'spike-stalk': spikeStalk, 'venom-chimney': venomChimney,
  },
  research,
});
