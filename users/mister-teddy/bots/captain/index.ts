// Captain: the middle built-in bot. Plays any race; see ../commander/brain.ts.
import { defineBot } from '@slopwar/api';
import { commander, type Level } from '../commander/brain.ts';

export const params: Level = {
  think: 20,
  maxWorkers: 44,
  attackSupply: 44,
  firstAttack: 200,
  micro: true,
  scout: true,
  maxBases: 3,
  slow: 1.1,
  prodScale: 0.8,
  apm: 6,
  queue: 1,
  gasPer: 3,
  armyFirst: true,
  expandSupply: 0,
  defense: false,
  pull: false,
  cautious: true,
};

export default defineBot(commander(params, { id: 'captain', name: 'Captain', desc: 'Steady macro and timed pushes', avatar: 'bears:bruin' }));
