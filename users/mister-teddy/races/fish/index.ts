// Fish: creatures of a cosmic ocean that swim between the stars. Few but strong units with
// regenerating shields; buildings grow by themselves inside the light of a Little Star.
import { b } from './ids.ts';
import { archer, crab, minnow, pearl, shrimp } from './units/tier1.ts';
import { eel, flyingfish, jelly, manta, octopus, puffer, siphonophore, torpedoRay } from './units/tier2.ts';
import { hammerhead, oarfish, oyster, turtle, whale } from './units/tier3.ts';
import {
  abyssForge, beacon, coralSpire, grotto, leviathanSanctum, nacreForge, skyreef, sonarPolyp, throne, tideArchive, vent,
} from './buildings.ts';
import { research } from './research.ts';
import { emblem } from './emblem.ts';
import { FX } from './art.ts';

export default b.race({
  id: 'fish',
  name: 'Fish',
  desc: 'Creatures of a cosmic ocean, swimming between the stars. Few, costly and shielded, they build in the light of Little Stars and command the strongest flyer in the sky.',
  theme: 'cosmic ocean, nebula skin, star dots, planet rings, comets, moons, crystal coral, floating rocks, a black hole',
  emblem,
  fx: { hit: FX.star, cast: FX.nebula, death: FX.nebula },
  mechanics: { build: 'summon', production: 'queue', placement: 'field', sustain: 'shields' },
  worker: 'shrimp',
  townhall: 'throne',
  units: {
    shrimp, crab, archer, minnow, puffer, eel, octopus, jelly, flyingfish, manta, hammerhead, whale, turtle,
    'torpedo-ray': torpedoRay, siphonophore, oyster, pearl, oarfish,
  },
  buildings: {
    throne, beacon, vent, grotto, skyreef,
    'abyss-forge': abyssForge,
    'tide-archive': tideArchive,
    'leviathan-sanctum': leviathanSanctum,
    'nacre-forge': nacreForge,
    'coral-spire': coralSpire,
    'sonar-polyp': sonarPolyp,
  },
  research,
});
