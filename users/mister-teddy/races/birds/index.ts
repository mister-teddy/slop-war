// Birds: a sky-born flock unlike any classic RTS faction. Every single unit flies—including
// the Gleaner worker—except their lone tier-3 ground juggernaut, the Ostrich. Gleaners start
// nests anywhere on the map and fly away, roosts and aeries train units in queues, and the
// flock heals naturally over time.
import { b } from './ids.ts';
import { blastdove, flitterling, gleaner, magpie } from './units/tier1.ts';
import { crow, hawk, heron, owl, pelican, woodpecker } from './units/tier2.ts';
import { eagle, ostrich, roc } from './units/tier3.ts';
import {
  aerie, dovecote, elderNest, greatNest, nest, owlery, perch, quillSpire, roost, sapWell, skyThrone, stompingGround, thornbriar,
} from './buildings.ts';
import { research } from './research.ts';
import { emblem } from './emblem.ts';

export default b.race({
  id: 'birds',
  name: 'Birds',
  desc: 'A sky-born flock where every unit flies—except the massive tier-3 Ostrich on the ground. Gleaners weave nests anywhere on the wing, and the whole flock heals over time.',
  theme: 'all-flying sky flock, nimble, regenerating; ground Ostrich juggernaut at tier 3',
  emblem,
  mechanics: { build: 'summon', production: 'queue', placement: 'anywhere', sustain: 'regenerate' },
  worker: 'gleaner',
  townhall: 'nest',
  units: { gleaner, flitterling, blastdove, magpie, woodpecker, heron, owl, hawk, pelican, crow, eagle, ostrich, roc },
  buildings: {
    nest, 'great-nest': greatNest, 'elder-nest': elderNest, perch, 'sap-well': sapWell,
    roost, dovecote, owlery, aerie, 'stomping-ground': stompingGround, 'sky-throne': skyThrone,
    thornbriar, 'quill-spire': quillSpire,
  },
  research,
});
