// Bugs: a primitive alien brood. Grubs grow into buildings on spreading living ground, the whole
// brood hatches from eggs at the hive, everything regenerates, and some grow into deadlier
// forms (Scythe -> Bile Bag, Stinger -> Razorwing).
import { b } from './ids.ts';
import { bombardier, grub, locust, mantid, spitter } from './units/tier1.ts';
import { antlion, cicada, cricket, firefly, juneBug, scarab, wasp } from './units/tier2.ts';
import { dragonfly, mothQueen, rhino } from './units/tier3.ts';
import {
  acidNest, beetleCavern, broodLair, hiveHeart, larvaPod, mantidDen, nectarVat, queenHive,
  resinChamber, royalCocoon, sandPit, spikeStalk, termiteMound, venomChimney, waspSpire,
} from './buildings.ts';
import { research } from './research.ts';
import { emblem } from './emblem.ts';
import { FX } from './art.ts';

export default b.race({
  id: 'bugs',
  name: 'Bugs',
  desc: 'A primitive alien brood of bone, bile and teeth. It hatches from eggs, grows its Grubs into buildings, regenerates, and fields the strongest brawler on the ground.',
  theme: 'primitive aliens, ribbed chitin, bone blades, lidless eyes, slime, egg sacs, living buildings with teeth',
  emblem,
  fx: { hit: FX.bone, cast: FX.bile, death: FX.bile, ground: FX.flesh },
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
