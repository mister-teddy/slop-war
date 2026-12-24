// Whom the daily job lets fight while nobody challenges anybody, so every rating settles.

import { formatRef, type Rating } from '@slopwar/api';
import type { LedgerMatch } from '@slopwar/engine';

/** Rated matches a version plays to find its place, and how many it then plays in any week to keep it. */
const PLACEMENT = 10;
const WEEKLY = 3;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
/** How much further away in Elo an opponent may be for each time the two have met. */
const REMATCH = 60;

export type RatedMatch = LedgerMatch & { eloDelta: number };
export const isRated = (m: LedgerMatch): m is RatedMatch => m.eloDelta !== undefined;

/** The version that needs a match the most and its closest opponent, or null once all have had enough. */
export function nextPair(bots: readonly Rating[], matches: readonly LedgerMatch[]): [Rating, Rating] | null {
  const of = (b: Rating, list: readonly LedgerMatch[]) => list.filter((m) => m.players.some((p) => p.bot === formatRef(b)));
  const rated = matches.filter(isRated);
  const recent = rated.filter((m) => Date.now() - Date.parse(m.date) < WEEK_MS);
  const [due] = bots
    .map((bot) => ({ bot, need: Math.max(PLACEMENT - of(bot, rated).length, WEEKLY - of(bot, recent).length) }))
    .sort((x, y) => y.need - x.need);
  if (!due || due.need <= 0) return null;
  const a = due.bot;
  const met = of(a, rated);
  const distance = (b: Rating) => Math.abs(a.elo - b.elo) + REMATCH * of(b, met).length;
  // your own bots would only hand each other Elo
  const [b] = bots.filter((x) => x.owner !== a.owner).sort((x, y) => distance(x) - distance(y));
  return b ? [a, b] : null;
}
