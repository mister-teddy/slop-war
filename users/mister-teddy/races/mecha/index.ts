// Mecha: ten rodents, ten robots, no army. Every one of them is a hero, and all of them may come.
import { b } from './ids.ts';
import { oddJob, toolbox } from './units/drones.ts';
import { bigCheese, nutcracker, sawmill } from './units/line.ts';
import { longDivision, nightShift, tailwind, wheelhouse } from './units/tube.ts';
import { secondOpinion, slowSunday, spareParts } from './units/shop.ts';
import {
  assemblyLine, bodyShop, chargingMat, dripBottle, launchTube, machineHall,
  missionControl, mouseHole, pelletGun, treadmill, windTunnel,
} from './buildings.ts';
import { research } from './research.ts';
import { emblem } from './emblem.ts';
import { FX } from './art.ts';

export default b.race({
  id: 'mecha',
  name: 'Mecha',
  desc: 'Ten rodents, ten robots, no army. Every one of them is a hero, and all of them may come.',
  theme: 'giant enamel robots with a small rodent under a glass dome, and a base built like a hamster cage',
  emblem,
  fx: { hit: FX.spark, cast: FX.volt, death: FX.jet },
  mechanics: { build: 'summon', production: 'queue', placement: 'anywhere', sustain: 'repair', heroes: 'free' },
  worker: 'toolbox',
  townhall: 'mouse-hole',
  units: {
    toolbox, 'odd-job': oddJob,
    'big-cheese': bigCheese, nutcracker, sawmill,
    wheelhouse, 'night-shift': nightShift, 'long-division': longDivision, tailwind,
    'slow-sunday': slowSunday, 'spare-parts': spareParts, 'second-opinion': secondOpinion,
  },
  buildings: {
    'mouse-hole': mouseHole, 'machine-hall': machineHall, 'mission-control': missionControl,
    treadmill, 'drip-bottle': dripBottle, 'assembly-line': assemblyLine, 'launch-tube': launchTube, 'body-shop': bodyShop,
    'pellet-gun': pelletGun, 'charging-mat': chargingMat, 'wind-tunnel': windTunnel,
  },
  research,
});
