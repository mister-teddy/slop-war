// Built-in bots: every computer opponent is a bot on the public Bot API. Register them once
// (import './bots.ts'); lockstep clients and replays resolve a seat's bot by id.

import type { BotDef } from '@slopwar/api';

/** The commander who owns every built-in bot. */
export const BUILTIN_BOT_OWNER = 'mister-teddy';
/** The bot that steps in when a seat needs a computer player and none was chosen. */
export const DEFAULT_BOT = 'commander';

/** A bot of any race, as the registry stores it. */
export type AnyBotDef = Omit<BotDef, 'onStart' | 'onStep' | 'avatar'> & {
  avatar?: string;
  onStart?: (ctx: never) => void;
  onStep: (ctx: never) => void;
};

export const BOTS: Record<string, AnyBotDef> = {};
export const BOT_IDS: string[] = [];

export function registerBot(def: AnyBotDef): void {
  if (!BOTS[def.id]) BOT_IDS.push(def.id);
  BOTS[def.id] = def;
}

/** Bots that can play `race` (race-typed ones only their own). */
export function botsForRace(race: string): AnyBotDef[] {
  return BOT_IDS.map((id) => BOTS[id]!).filter((b) => !b.race || b.race === race);
}
