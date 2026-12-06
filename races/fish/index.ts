// The Sea: ancient, elegant, high-tech sea life. Few but strong units with regenerating
// shields; buildings grow themselves from a pearl inside a Pearl Beacon's field.
import { b } from './ids.ts';
import { archer, crab, minnow, shrimp } from './units/tier1.ts';
import { eel, flyingfish, jelly, manta, octopus, puffer, siphonophore, torpedoRay } from './units/tier2.ts';
import { bubble, hammerhead, oarfish, pistolShrimp, turtle, whale } from './units/tier3.ts';
import {
  abyssForge, beacon, coralSpire, grotto, nacreForge, sanctum, skyreef, sonarPolyp, throne, tideArchive, vent,
} from './buildings.ts';
import { research } from './research.ts';
import { emblem } from './emblem.ts';

export default b.race({
  id: 'fish',
  name: 'Fish',
  desc: 'An ancient civilisation of the deep. Few, costly, long-lived creatures shielded by shimmering nacre; their reef-buildings grow themselves inside the light of pearl beacons.',
  theme: 'ancient, elegant, high-tech sea life; shields, power fields, few but strong units',
  emblem,
  mechanics: { build: 'summon', production: 'queue', placement: 'field', sustain: 'shields' },
  worker: 'shrimp',
  townhall: 'throne',
  units: {
    shrimp, crab, archer, minnow, puffer, eel, octopus, jelly, flyingfish, manta, hammerhead, whale, turtle,
    'torpedo-ray': torpedoRay, siphonophore, 'pistol-shrimp': pistolShrimp, bubble, oarfish,
  },
  buildings: {
    throne, beacon, vent, grotto, skyreef,
    'abyss-forge': abyssForge,
    'tide-archive': tideArchive,
    'leviathan-sanctum': sanctum,
    'nacre-forge': nacreForge,
    'coral-spire': coralSpire,
    'sonar-polyp': sonarPolyp,
  },
  research,
});
