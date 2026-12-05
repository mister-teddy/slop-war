// The built-in bots (bots/ in this repo). Import this module once to register them; the
// registration order is fixed so every client lists them identically.
import commander from '../../../bots/commander/index.ts';
import bearSiege from '../../../bots/bear-siege/index.ts';
import { registerBot, type AnyBotDef } from './bot-registry.ts';

export const BUILTIN_BOTS: AnyBotDef[] = [commander, bearSiege];
for (const b of BUILTIN_BOTS) registerBot(b);
