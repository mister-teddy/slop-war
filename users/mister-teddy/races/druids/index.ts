// Druids: an old autumn wood that has decided to come to you. Sprites become buildings, and the buildings walk.
import { b } from './ids.ts';
import { acornSprite, hareArcher, leafMarten } from './units/tier1.ts';
import { fawnWarden, jayDruid, stagDruid, trebuchetOak, treeling } from './units/tier2.ts';
import { menhir, skyroot } from './units/tier3.ts';
import { silverLynx, theAntlered } from './units/heroes.ts';
import { stridingBirch, stridingBough, stridingHollow } from './units/striders.ts';
import {
  amberTap, lanternStone, moonAltar, moonHollow, moonWell, oldHollow,
  rootCradle, runeRing, starHollow, storyStump, watchingBirch, whisperBough,
} from './buildings.ts';
import { research } from './research.ts';
import { emblem } from './emblem.ts';
import { FX } from './art.ts';

export default b.race({
  id: 'druids',
  name: 'Druids',
  desc: 'An old autumn wood that has decided to come to you. Sprites become buildings, and some of the buildings walk.',
  theme: 'late autumn forest, birch bark and rune stones, crimson and gold leaves, antlers, moonlit water, tall slow swaying steps',
  emblem,
  fx: { hit: FX.splinters, cast: FX.rain, death: FX.leaves },
  mechanics: { build: 'morph', production: 'queue', placement: 'anywhere', sustain: 'regenerate' },
  worker: 'acorn-sprite',
  townhall: 'old-hollow',
  units: {
    'acorn-sprite': acornSprite, 'hare-archer': hareArcher, 'leaf-marten': leafMarten,
    'stag-druid': stagDruid, 'jay-druid': jayDruid, 'fawn-warden': fawnWarden, 'trebuchet-oak': trebuchetOak,
    menhir, skyroot,
    'the-antlered': theAntlered, 'silver-lynx': silverLynx,
    treeling, 'striding-hollow': stridingHollow, 'striding-bough': stridingBough, 'striding-birch': stridingBirch,
  },
  buildings: {
    'old-hollow': oldHollow, 'moon-hollow': moonHollow, 'star-hollow': starHollow,
    'moon-well': moonWell, 'amber-tap': amberTap, 'whisper-bough': whisperBough, 'rune-ring': runeRing, 'root-cradle': rootCradle, 'moon-altar': moonAltar,
    'watching-birch': watchingBirch, 'lantern-stone': lanternStone, 'story-stump': storyStump,
  },
  research,
});
