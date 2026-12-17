// Cadet: the gentlest built-in bot. Plays any race; see ../commander/brain.ts.
import { defineBot } from '@slopwar/api';
import { commander, type Level } from '../commander/brain.ts';

export const params: Level = {
  think: 40,
  maxWorkers: 22,
  attackSupply: 24,
  firstAttack: 480,
  micro: false,
  scout: false,
  maxBases: 2,
  slow: 1.4,
  prodScale: 0.5,
  apm: 3,
  queue: 1,
  gasPer: 2,
  armyFirst: false,
  expandSupply: 36,
  defense: false,
  pull: false,
  cautious: false,
};

export default defineBot(commander(params, { id: 'cadet', name: 'Cadet', desc: 'Slow build, one big wave', avatar: 'bears:slinger' }));
