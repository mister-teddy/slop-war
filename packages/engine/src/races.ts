// The built-in races (races/ in this repo). Import this module once to register them; the
// registration order is fixed so every client builds identical definitions.
import bears from '../../../races/bears/index.ts';
import fish from '../../../races/fish/index.ts';
import bugs from '../../../races/bugs/index.ts';
import birds from '../../../races/birds/index.ts';
import plants from '../../../races/plants/index.ts';
import { registerRace } from './data/index.ts';
import type { RaceDef } from '@slopwars/api';

export const BUILTIN_RACES: RaceDef[] = [
  bears as RaceDef, fish as RaceDef, bugs as RaceDef, birds as RaceDef, plants as RaceDef,
];
for (const r of BUILTIN_RACES) registerRace(r);
