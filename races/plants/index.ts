// Plants: a wild, carnivorous botanical swarm. Acorn Seedlings root into buildings on
// spreading moss, everything sprouts from pods at the Heartroot, heals naturally, and
// evolves into deadlier flora (Snapling -> Puffball, Thistlewing -> Dire Snapdragon).
import { b } from './ids.ts';
import { cactus, puffball, seedling, snapling } from './units/tier1.ts';
import { glowcap, lotusPod, mandrake, pitcher, strangler, thistlewing } from './units/tier2.ts';
import { snapdragon, treant, worldbloom } from './units/tier3.ts';
import {
  ancientGrove, bloomGlade, bogPit, brambleBed, burrStalk, elderTree, greatRoot, heartroot, mossPod, sapTap, spineCactus, sporeMound, sunCrown, thornPatch, windCanopy,
} from './buildings.ts';
import { research } from './research.ts';

export default b.race({
  id: 'plants',
  name: 'Plants',
  desc: 'A wild botanical swarm that sprouts from pods at the Heartroot, roots buildings on spreading moss, heals over time, and fields snapping flytraps, acid pitchers, bramble walls, bouncing maple-seed gliders, and mind-controlling spores.',
  theme: 'carnivorous flora, acid zones, thorn walls, ricochet gliders, death-spawning colossi, mind spores',
  mechanics: { build: 'morph', production: 'eggs', placement: 'ground', sustain: 'regenerate' },
  worker: 'seedling',
  townhall: 'heartroot',
  units: {
    seedling, snapling, puffball, cactus,
    pitcher, strangler, mandrake, thistlewing, 'lotus-pod': lotusPod, glowcap,
    snapdragon, treant, worldbloom,
  },
  buildings: {
    heartroot, 'great-root': greatRoot, 'elder-tree': elderTree, 'moss-pod': mossPod, 'sap-tap': sapTap,
    'bramble-bed': brambleBed, 'spore-mound': sporeMound, 'thorn-patch': thornPatch, 'bog-pit': bogPit,
    'bloom-glade': bloomGlade, 'wind-canopy': windCanopy, 'ancient-grove': ancientGrove, 'sun-crown': sunCrown,
    'spine-cactus': spineCactus, 'burr-stalk': burrStalk,
  },
  research,
});
