// Plants: a special living turret-garden race! Almost every building is an expressive,
// rooted garden plant that attacks or fortifies (Podspitter, Frostpod, Snapmaw, Ironnut
// Bastion, Thornbed, Needle Cactus, Puffcap, Frostmelon Catapult, Emberstump), planted on
// lush turf spread by Sunbulbs—paired with a tight mobile potted army to finish the fight.
import { b } from './ids.ts';
import { blastberry, shellnut, sproutling, tumblepea } from './units/tier1.ts';
import { cinderpod, dreamcap, glowgourd, reedpaw } from './units/tier2.ts';
import { duskcap, maizeMortar } from './units/tier3.ts';
import {
  elderSunbloom, emberstump, frostmelon, frostpod, ironnut, nectarWell, needleCactus,
  podspitter, pottingGrove, puffcap, snapmaw, solsticeCrown, sunbloomHeart, sunbulb, thornbed,
} from './buildings.ts';
import { research } from './research.ts';
import { emblem } from './emblem.ts';

export default b.race({
  id: 'plants',
  name: 'Plants',
  desc: 'A living turret-garden! Sunbulbs spread green turf across the map so you can root attacking plants everywhere—Podspitters, Frostpods, Snapmaws, Puffcaps, Frostmelons, Ironnut Bastions and Emberstumps—backed by a punchy mobile potted army.',
  theme: 'turret-garden defenders, spreading sunbulb turf, flaming aura, garrison bastions, mobile potted finishers',
  emblem,
  mechanics: { build: 'summon', production: 'queue', placement: 'ground', sustain: 'regenerate' },
  worker: 'sproutling',
  townhall: 'sunbloom-heart',
  units: {
    sproutling, tumblepea, blastberry, shellnut,
    reedpaw, cinderpod, dreamcap, glowgourd,
    duskcap, 'maize-mortar': maizeMortar,
  },
  buildings: {
    'sunbloom-heart': sunbloomHeart, 'elder-sunbloom': elderSunbloom, 'solstice-crown': solsticeCrown,
    sunbulb, 'nectar-well': nectarWell, 'potting-grove': pottingGrove,
    podspitter, frostpod, snapmaw, ironnut, thornbed, 'needle-cactus': needleCactus,
    puffcap, frostmelon, emberstump,
  },
  research,
});
