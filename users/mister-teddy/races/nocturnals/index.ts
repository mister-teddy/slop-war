// Nocturnals: the graveyard shift. Buildings rise by themselves out of grave mist, the fallen get
// up again, and all of it goes better after dark.
import { b } from './ids.ts';
import { quillPorcupine, scrapRaccoon, sexton } from './units/tier1.ts';
import { boneJackal, gargoyleBat, hearse, laceLoris, playingPossum, possumAgain, rattlebones } from './units/tier2.ts';
import { hyenaButcher, vesper } from './units/tier3.ts';
import { countFlitter, ladyWither } from './units/heroes.ts';
import {
  belfry, candleRow, fogWell, midnightCourt, moonMausoleum, mothParlour, nightSchool,
  oldCrypt, openGraves, velvetCasket, watchingStone,
} from './buildings.ts';
import { research } from './research.ts';
import { emblem } from './emblem.ts';
import { FX } from './art.ts';

export default b.race({
  id: 'nocturnals',
  name: 'Nocturnals',
  desc: 'The graveyard shift. They creep out at dusk, borrow the fallen from both sides, and win the fights that go on too long.',
  theme: 'midnight graveyard, candle wax, crooked headstones, velvet and old lace, shining eyes, creeping mist',
  emblem,
  fx: { hit: FX.bone, cast: FX.curse, death: FX.grave, ground: FX.grave },
  mechanics: { build: 'summon', production: 'queue', placement: 'ground', sustain: 'regenerate' },
  worker: 'sexton',
  townhall: 'old-crypt',
  units: {
    sexton, 'scrap-raccoon': scrapRaccoon, 'quill-porcupine': quillPorcupine,
    'bone-jackal': boneJackal, 'lace-loris': laceLoris, 'gargoyle-bat': gargoyleBat, hearse, 'playing-possum': playingPossum,
    'hyena-butcher': hyenaButcher, vesper,
    'count-flitter': countFlitter, 'lady-wither': ladyWither,
    rattlebones, 'possum-again': possumAgain,
  },
  buildings: {
    'old-crypt': oldCrypt, 'moon-mausoleum': moonMausoleum, 'midnight-court': midnightCourt,
    'candle-row': candleRow, 'fog-well': fogWell, 'open-graves': openGraves, 'moth-parlour': mothParlour, belfry, 'velvet-casket': velvetCasket,
    'watching-stone': watchingStone, 'night-school': nightSchool,
  },
  research,
});
