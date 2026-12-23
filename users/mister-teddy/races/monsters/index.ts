// Monsters: something woke up under the harbour. They wade ashore, wear the city, and go home with the bank.
import { b } from './ids.ts';
import { hydrant, speedBump, stowaway } from './units/tier1.ts';
import { blackout, foghorn, jetLag, landlady, rushHour, stickyClutch, warmClutch } from './units/tier2.ts';
import { downtown, wreckingBall } from './units/tier3.ts';
import { faultline, kingstone, spawnling } from './units/heroes.ts';
import {
  beachedHull, boilerRoom, brokenQuarter, containerStack, crackedTank, demolitionSite,
  drownedSkyline, dryDock, lighthouseTower, parkingGarage, sinkhole, substation,
} from './buildings.ts';
import { research } from './research.ts';
import { emblem } from './emblem.ts';
import { FX } from './art.ts';

export default b.race({
  id: 'monsters',
  name: 'Monsters',
  desc: 'Something woke up under the harbour. They wade ashore, wear the city, and go home with the bank.',
  theme: 'giant sea beasts, glowing coral, barnacles, and a broken harbour city worn as armour and swung as clubs',
  emblem,
  fx: { hit: FX.brick, cast: FX.coral, death: FX.rubble },
  mechanics: { build: 'construct', production: 'queue', placement: 'anywhere', sustain: 'repair' },
  worker: 'stowaway',
  townhall: 'beached-hull',
  units: {
    stowaway, 'speed-bump': speedBump, hydrant,
    'rush-hour': rushHour, foghorn, blackout, landlady, 'jet-lag': jetLag,
    downtown, 'wrecking-ball': wreckingBall,
    kingstone, faultline,
    'warm-clutch': warmClutch, 'sticky-clutch': stickyClutch, spawnling,
  },
  buildings: {
    'beached-hull': beachedHull, 'broken-quarter': brokenQuarter, 'drowned-skyline': drownedSkyline,
    'container-stack': containerStack, 'cracked-tank': crackedTank, 'dry-dock': dryDock, substation, 'demolition-site': demolitionSite, sinkhole,
    lighthouse: lighthouseTower, 'parking-garage': parkingGarage, 'boiler-room': boilerRoom,
  },
  research,
});
