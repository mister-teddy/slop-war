// Bears: timber-country bears with steam machines, garrisons, siege and a storm-calling shaman.
// Names and flavour adapted from Bear War's Ironpaw clan (MIT, same author).
import { b } from './ids.ts';
import { bruin, hardhat, prowler, shadeAgent, shaman, slinger, timberjack } from './units/den.ts';
import { crawler, firecart, harpooner, ironKodiak, snaptrap } from './units/foundry.ts';
import { ambulloon, flapjack, lookout, nightglider, stingerBox, ursaMajor } from './units/aerie.ts';
import {
  aerie, armory, cellar, den, fortress, foundry, hiveTower, lodge, observatory, sapTap, stockade, workshop,
} from './buildings.ts';
import { emblem } from './emblem.ts';
import { FX } from './art.ts';

export default b.race({
  id: 'bears',
  name: 'Bears',
  desc: 'Industrious timber-country bears. Hardhats build and repair; slingers, hatchet throwers and wild bears hold the line, steam machines siege, balloons heal and carry, a shaman calls lightning and a cloaked agent calls down the stars.',
  theme: 'industrious, mechanical, defensive; siege, drops and repair',
  emblem,
  fx: { hit: FX.steel, cast: FX.honey, death: FX.fur },
  mechanics: { build: 'construct', production: 'queue', placement: 'anywhere', sustain: 'repair' },
  worker: 'hardhat',
  townhall: 'lodge',
  units: {
    hardhat, slinger, timberjack, prowler, bruin, shaman, shade: shadeAgent,
    firecart, snaptrap, crawler, harpooner, 'iron-kodiak': ironKodiak,
    ambulloon, flapjack, nightglider, lookout, 'stinger-box': stingerBox, 'ursa-major': ursaMajor,
  },
  buildings: {
    lodge, fortress, cellar, 'sap-tap': sapTap, den, foundry, aerie,
    workshop, armory, observatory, stockade, 'hive-tower': hiveTower,
  },
  research: {
    'honey-rush': b.research({
      name: 'Honey Rush', desc: 'Slingers can gulp honey for a burst of speed and fire rate.',
      at: 'workshop', tier: 1, unit: 'slinger', unlocks: 'honey-rush',
    }),
    'thick-hide': b.research({
      name: 'Thick Hide', desc: 'Slingers get +10 hp.',
      at: 'workshop', tier: 1, unit: 'slinger', stats: { hp: 10 },
    }),
    'shadow-silk': b.research({
      name: 'Shadow Silk', desc: 'Nightgliders can Vanish.',
      at: 'aerie', tier: 2, unit: 'nightglider', unlocks: 'vanish',
    }),
    'steel-plating': b.research({
      name: 'Steel Plating', desc: 'Siege Crawlers get +1 armor.',
      at: 'armory', tier: 2, unit: 'crawler', stats: { armor: 1 },
    }),
    'big-dipper': b.research({
      name: 'Big Dipper', desc: 'Ursa Major can fire the Big Dipper.',
      at: 'observatory', tier: 3, unit: 'ursa-major', unlocks: 'big-dipper',
    }),
  },
});
