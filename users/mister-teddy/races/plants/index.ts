// Plants: a living turret-garden race. Rooted defenders (Podspitter, Frostpod, Ironnut Bastion,
// Frostmelon Catapult, Emberstump) planted on turf spread by Sunbulbs, plus a mobile potted army.
import { b } from './ids.ts';
import { blastberry, shellnut, sproutling, tumblepea } from './units/tier1.ts';
import { cinderpod, dreamcap, glowgourd, puffseed, reedpaw, snapmaw } from './units/tier2.ts';
import { duskcap, maizeMortar } from './units/tier3.ts';
import {
  elderSunbloom, emberstump, frostmelon, frostpod, ironnut, nectarWell,
  podspitter, pottingGrove, solsticeCrown, sunbloomHeart, sunbulb,
} from './buildings.ts';
import { research } from './research.ts';
import { emblem } from './emblem.ts';

export default b.race({
  id: 'plants',
  name: 'Plants',
  desc: 'A living turret-garden: Sunbulbs spread turf where Podspitters, Frostpods, Ironnut Bastions, Frostmelons and Emberstumps take root, backed by a mobile potted army.',
  theme: 'turret-garden defenders, spreading sunbulb turf, flaming aura, garrison bastions, mobile potted finishers',
  emblem,
  mechanics: { build: 'summon', production: 'queue', placement: 'ground', sustain: 'regenerate' },
  worker: 'sproutling',
  townhall: 'sunbloom-heart',
  units: {
    sproutling, tumblepea, blastberry, shellnut,
    reedpaw, puffseed, cinderpod, dreamcap, glowgourd, snapmaw,
    duskcap, 'maize-mortar': maizeMortar,
  },
  buildings: {
    'sunbloom-heart': sunbloomHeart, 'elder-sunbloom': elderSunbloom, 'solstice-crown': solsticeCrown,
    sunbulb, 'nectar-well': nectarWell, 'potting-grove': pottingGrove,
    podspitter, frostpod, ironnut, frostmelon, emberstump,
  },
  research,
});
