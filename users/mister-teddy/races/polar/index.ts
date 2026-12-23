// Polar: a kingdom of ice and wool. Slow to anger, warm inside, and at its best standing shoulder to shoulder.
import { b } from './ids.ts';
import { longShot, shieldwall, shoveller } from './units/tier1.ts';
import { auroraFox, lampErmine, puffinScout, sledMortar } from './units/tier2.ts';
import { iceBreaker, reindeerLancer, stormAlbatross } from './units/tier3.ts';
import { borealis, frostling, oldTusk } from './units/heroes.ts';
import {
  auroraCourt, drillYard, greatHearth, hallOfNames, harpoonTower, hearthHall,
  sledWorks, snowFort, steamWell, warmHut, woolMill,
} from './buildings.ts';
import { research } from './research.ts';
import { emblem } from './emblem.ts';
import { FX } from './art.ts';

export default b.race({
  id: 'polar',
  name: 'Polar',
  desc: 'A kingdom of ice and wool. One penguin is a joke. Forty behind a wall of ice, with a lantern lit, are not.',
  theme: 'carved ice, knitted wool, whalebone and brass lanterns, waddling lines that heal and shield each other, heroes with long memories',
  emblem,
  fx: { hit: FX.snow, cast: FX.lamp, death: FX.snow },
  mechanics: { build: 'crew', production: 'queue', placement: 'anywhere', sustain: 'repair' },
  worker: 'shoveller',
  townhall: 'hearth-hall',
  units: {
    shoveller, shieldwall, 'long-shot': longShot,
    'lamp-ermine': lampErmine, 'aurora-fox': auroraFox, 'sled-mortar': sledMortar, 'puffin-scout': puffinScout,
    'reindeer-lancer': reindeerLancer, 'storm-albatross': stormAlbatross, 'ice-breaker': iceBreaker,
    'old-tusk': oldTusk, borealis, frostling,
  },
  buildings: {
    'hearth-hall': hearthHall, 'great-hearth': greatHearth, 'aurora-court': auroraCourt,
    'warm-hut': warmHut, 'steam-well': steamWell, 'drill-yard': drillYard, 'sled-works': sledWorks, 'hall-of-names': hallOfNames,
    'harpoon-tower': harpoonTower, 'snow-fort': snowFort, 'wool-mill': woolMill,
  },
  research,
});
