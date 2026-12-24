// Plants: a cheerful garden with a mind of its own. Moss spreads from its Glow Bulbs, turrets take root in it and the rest gets up and walks.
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
import { FX } from './art.ts';

export default b.race({
  id: 'plants',
  name: 'Plants',
  desc: 'A cheerful garden that has had enough. Glow Bulbs spread moss, turrets take root in it, and the rest gets up and walks.',
  theme: 'bright cartoon garden in its natural colours, shiny bead eyes, big leaves, fat petals, springy steps, turrets that hold ground, a prize pumpkin on the march',
  emblem,
  fx: { hit: FX.leaf, cast: FX.petal, death: FX.leaf, ground: FX.meadow },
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
