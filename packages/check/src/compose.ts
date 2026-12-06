// Browser-safe: no node imports, so the Editor composes races exactly like `slop check`.

import type { RaceDef, StandaloneUnitDef } from '@slopwar/api';

/** Unit, race and creation ids: 1-40 lowercase letters, digits or single hyphens. */
export const SLUG_RE = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,39}$/;

/** Splice a standalone custom unit into a copy of `baseRace`. */
export function composeRaceWithUnit(baseRace: RaceDef, def: StandaloneUnitDef): RaceDef {
  const units: Record<string, RaceDef['units'][string]> = { ...baseRace.units };
  const buildings: Record<string, RaceDef['buildings'][string]> = {};
  for (const [bid, b] of Object.entries(baseRace.buildings)) {
    const trains = b.trains ? [...b.trains] : undefined;
    if (trains && def.replaces) {
      const idx = trains.indexOf(def.replaces);
      if (idx >= 0) trains.splice(idx, 1);
    }
    if (trains && def.unit.from === bid && !trains.includes(def.id)) {
      trains.push(def.id);
    }
    buildings[bid] = trains ? { ...b, trains } : { ...b };
  }
  if (def.replaces && def.replaces !== def.id) {
    delete units[def.replaces];
  }
  units[def.id] = def.unit;
  const worker = def.replaces && baseRace.worker === def.replaces ? def.id : baseRace.worker;
  return {
    ...baseRace,
    id: `${baseRace.id}+${def.id}`,
    units,
    buildings,
    worker,
  };
}
