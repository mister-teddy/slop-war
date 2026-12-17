// Commander: the hardest built-in bot. Plays any race; see ./brain.ts.
import { defineBot } from '@slopwar/api';
import { commander, type Level } from './brain.ts';

export const params: Level = {
  think: 4,
  maxWorkers: 70,
  attackSupply: 60,
  firstAttack: 180,
  micro: true,
  scout: true,
  maxBases: 4,
  slow: 1,
  prodScale: 1,
  apm: 16,
  queue: 2,
  gasPer: 3,
  armyFirst: true,
  expandSupply: 0,
  defense: true,
  pull: true,
  cautious: true,
};

export default defineBot(commander(params, { id: 'commander', name: 'Commander', desc: 'Macro, tech, counter, push', avatar: 'bears:ursa-major' }));
