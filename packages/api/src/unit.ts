// Standalone unit authoring contract: lets a player vibe-code a single custom unit
// that attaches to either a built-in base race (e.g. 'bears') or a custom race,
// optionally replacing an existing unit in that race.

import type { RaceDef, UnitDef } from './types.ts';

/**
 * A standalone unit creation (`units/<id>/v<n>.ts`).
 * Checked against `baseRace`'s mechanics, buildings and pricing by `@slopwar/check`,
 * and spliced into the race at match time via `composeRaceWithUnit`.
 */
export interface StandaloneUnitDef<
  U extends string = string,
  B extends string = string,
  R extends string = string,
> {
  /** Slug id for this unit (1-40 lowercase letters, digits or single hyphens). */
  id: string;
  /** Race this unit attaches to (e.g. 'bears', 'fish', 'birds', 'bugs', 'plants', or a custom race id). */
  baseRace: string;
  /** Optional existing unit id in `baseRace` to replace. Omit to add alongside existing units. */
  replaces?: U;
  /** Full unit definition (no manual cost; priced automatically by @slopwar/check). */
  unit: UnitDef<U | string, B, R>;
}

/** Extract the unit/building/research id unions from a RaceDef for strict autocomplete. */
export type RaceUnitId<Race extends RaceDef> = Extract<keyof Race['units'], string>;
export type RaceBuildingId<Race extends RaceDef> = Extract<keyof Race['buildings'], string>;
export type RaceResearchId<Race extends RaceDef> = Extract<keyof Race['research'], string>;

/**
 * Define a standalone custom unit with full type-checking against a base race (or untyped for
 * custom races). Example:
 *
 * ```ts
 * import { defineUnit } from '@slopwar/api';
 * import type bears from '../../races/bears/index.ts';
 *
 * export default defineUnit<typeof bears>({
 *   id: 'frost-kodiak',
 *   baseRace: 'bears',
 *   replaces: 'kodiak',
 *   unit: { ... from: 'steamworks' ... },
 * });
 * ```
 */
export function defineUnit<Race extends RaceDef = RaceDef>(
  def: StandaloneUnitDef<RaceUnitId<Race>, RaceBuildingId<Race>, RaceResearchId<Race>>,
): StandaloneUnitDef<RaceUnitId<Race>, RaceBuildingId<Race>, RaceResearchId<Race>> {
  return def;
}
