// Birds: a travelling sky circus. Every act flies, the Rigger worker included, except the tier 3
// Calliope. Riggers start tents anywhere on the map and fly off, the tents train acts in queues,
// and everybody heals over time.
import { b } from './ids.ts';
import { blastdove, flitterling, gleaner, magpie } from './units/tier1.ts';
import { crow, hawk, heron, owl, pelican, woodpecker } from './units/tier2.ts';
import { eagle, ostrich, roc } from './units/tier3.ts';
import {
  aerie, dovecote, elderNest, greatNest, nest, owlery, perch, quillSpire, roost, sapWell, skyThrone, stompingGround, thornbriar,
} from './buildings.ts';
import { research } from './research.ts';
import { emblem } from './emblem.ts';
import { FX } from './art.ts';

export default b.race({
  id: 'birds',
  name: 'Birds',
  desc: 'A travelling sky circus. Every act flies except the Calliope, tents go up anywhere, everybody heals over time, and the trapeze strikes faster than anything else in the sky.',
  theme: 'travelling sky circus, striped canvas, bunting, brass and spotlights, all flying acts, one steam organ on foot',
  emblem,
  fx: { hit: FX.feather, cast: FX.limelight, death: FX.feather },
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
