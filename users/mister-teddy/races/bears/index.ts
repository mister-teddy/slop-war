// Bears: hard-working timber-country bears with steam machines, garrisons and siege.
// Names and flavour adapted from Bear War's Ironpaw clan (MIT, same author).
import { b } from './ids.ts';
import { blazeRider, kodiak, sapper, thunderpaw, tracker } from './units/vehicles.ts';
import { beekeeper, grizzly, hardhat, honeyMedic, lumberjack, mossback, ranger, spiritBear } from './units/infantry.ts';
import { barnstormer, bearloon, hoverbear, ironMama } from './units/air.ts';
import {
  airfield, armory, bunkhouse, flakTurret, grandLodge, gunTower, larder, refinery, scienceLab, steamworks, workshop,
} from './buildings.ts';
import { emblem } from './emblem.ts';

export default b.race({
  id: 'bears',
  name: 'Bears',
  desc: 'Industrious timber-country bears. Hardhats stay to construct and repair; riflemen, axe-swinging lumberjacks, beekeepers, steam machines, braced artillery, landing biplanes and armored airships.',
  theme: 'industrious, mechanical, defensive; siege and repair',
  emblem,
  mechanics: { build: 'construct', production: 'queue', placement: 'anywhere', sustain: 'repair' },
  worker: 'hardhat',
  townhall: 'grand-lodge',
  units: {
    hardhat, ranger, lumberjack, 'honey-medic': honeyMedic, beekeeper, mossback, 'blaze-rider': blazeRider,
    grizzly, sapper, kodiak, tracker, barnstormer, bearloon,
    hoverbear, 'iron-mama': ironMama,
    'spirit-bear': spiritBear, thunderpaw,
  },
  buildings: {
    'grand-lodge': grandLodge, larder, refinery, bunkhouse, steamworks, airfield,
    workshop, armory, 'science-lab': scienceLab, 'gun-tower': gunTower, 'flak-turret': flakTurret,
  },
  research: {
    'honey-rush': b.research({
      name: 'Honey Rush', desc: 'Rangers can gulp honey for a burst of speed and fire rate.',
      at: 'workshop', tier: 1, unit: 'ranger', unlocks: 'honey-rush',
    }),
    'long-scopes': b.research({
      name: 'Long Scopes', desc: 'Rangers get +1 range.',
      at: 'workshop', tier: 1, unit: 'ranger', stats: { range: 1 },
    }),
    'thick-fur': b.research({
      name: 'Thick Fur', desc: 'Grizzlies get +20 hp.',
      at: 'workshop', tier: 2, unit: 'grizzly', stats: { hp: 20 },
    }),
    'steam-plating': b.research({
      name: 'Steam Plating', desc: 'Kodiaks get +1 armor.',
      at: 'armory', tier: 2, unit: 'kodiak', stats: { armor: 1 },
    }),
    'grand-cannon': b.research({
      name: 'Grand Cannon', desc: 'The Iron Mama can fire its Grand Cannon.',
      at: 'science-lab', tier: 3, unit: 'iron-mama', unlocks: 'grand-cannon',
    }),
  },
});
