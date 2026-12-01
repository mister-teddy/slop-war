// Plants: a swarming, spreading botanical hive. Seedlings root into buildings on spreading
// moss, every unit sprouts from seed pods at the Heartroot, everything heals over time, and
// plants evolve into deadlier forms (Briarling -> Puffball, Dandelion -> Snapdragon).
import { b } from './ids.ts';
import { briarling, puffball, seedling, thornspitter } from './units/tier1.ts';
import { dandelion, ironbark, lotusPod, nightshade, sundew, watchspore } from './units/tier2.ts';
import { snapdragon, treant, worldbloom } from './units/tier3.ts';
import {
  ancientGrove, bloomGlade, bogPit, brambleBed, burrStalk, elderTree, greatRoot, heartroot, mossPod, sapTap, spineCactus, sporeMound, sunCrown, thornPatch, windCanopy,
} from './buildings.ts';
import { research } from './research.ts';

export default b.race({
  id: 'plants',
  name: 'Plants',
  desc: 'A swarming botanical grove that sprouts everything from seed pods at the Heartroot, roots buildings on spreading moss, heals over time and evolves its flora into deadlier forms.',
  theme: 'swarming, spreading, evolving, regenerating; thorny runners below and drifting blossoms above',
  mechanics: { build: 'morph', production: 'eggs', placement: 'ground', sustain: 'regenerate' },
  worker: 'seedling',
  townhall: 'heartroot',
  units: {
    seedling, briarling, puffball, thornspitter,
    ironbark, sundew, nightshade, dandelion, 'lotus-pod': lotusPod, watchspore,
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
