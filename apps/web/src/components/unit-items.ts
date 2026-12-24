import type { BotColor } from '@slopwar/api';
import { baseRaceIds, unitDefsFor } from '@slopwar/engine/data/index.ts';
import type { EntityDef, RaceId } from '@slopwar/engine/data/types.ts';
import type { App } from '../app/app.ts';
import { botColor } from './bot-avatar.ts';
import type { DropItem } from './dropdown.ts';
import { emblemCanvas } from './emblem.ts';

type UnitItem = DropItem<string> & { tip: string };

/** Units of one race as `race:unit`, on rows of their own. */
export const raceUnitItems = (app: App, race: RaceId, units: readonly EntityDef[], color: number): UnitItem[] =>
  units.map((d, i) => ({ key: `${race}:${d.key}`, tip: d.name, face: (px) => [app.iconCanvas(d, color, px)], ...(i ? {} : { row: () => emblemCanvas(race, 24) }) }));

/** Every unit of the game's own races. */
export const unitItems = (app: App, color: BotColor, keep: (d: EntityDef) => boolean = () => true): UnitItem[] =>
  baseRaceIds().flatMap((r) => raceUnitItems(app, r, unitDefsFor(r).filter(keep), botColor({ color })));
