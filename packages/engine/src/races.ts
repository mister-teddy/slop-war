// The built-in races (races/ in this repo). Import this module once to register them; the
// registration order is fixed so every client builds identical definitions. Every other race
// (the house Plants and Birds included) is a user race, loaded from its owner's branch.
import bears from '../../../races/bears/index.ts';
import fish from '../../../races/fish/index.ts';
import bugs from '../../../races/bugs/index.ts';
import { registerRace } from './data/index.ts';
import type { RaceDef } from '@slopwar/api';

export const BUILTIN_RACES: RaceDef[] = [bears as RaceDef, fish as RaceDef, bugs as RaceDef];
for (const r of BUILTIN_RACES) registerRace(r);
