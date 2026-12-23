// The race registry. Races are data: register any Slop War race (a `RaceDef` from
// @slopwar/api) and the engine derives units, buildings, research and abilities from it.
// Every client must register the same races in the same order (lockstep determinism).

import type { RaceDef as SlopRace, RaceFx, RaceMechanics, StandaloneUnitDef } from '@slopwar/api';
import type { AbilityDef, EntityDef, RaceDef, RaceId, ResearchDef } from './types.ts';
import { K } from '../../../check/src/pricing.ts';
import { NEUTRAL } from './neutral.ts';
import { CREEP_UNITS } from './creeps.ts';
import { adaptCreeps, adaptRace, raceFx } from './adapter.ts';

export * from './types.ts';

export const RACES: Record<RaceId, RaceDef> = {};
export const RACE_IDS: RaceId[] = [];
/** Races a player picks: everything but the `<baseRace>+<unitId>` races composed around a standalone unit. */
export const baseRaceIds = (): RaceId[] => RACE_IDS.filter((r) => !r.includes('+'));
export const DEFS: Record<string, EntityDef> = {};
export const RESEARCH_DEFS: Record<string, ResearchDef> = {};
export const ABILITY_DEFS: Record<string, AbilityDef> = {};
/** For each unit id, the building ids that can produce it. */
export const PRODUCERS: Record<string, string[]> = {};
/** For each research id, the building id that researches it. */
export const RESEARCHED_AT: Record<string, string> = {};
/** Largest unit radius and structure half-diagonal (px): spatial queries must look this far. */
export let MAX_UNIT_RADIUS = 8;
export let MAX_STRUCT_REACH = 0;

/** Generic commands shown on command cards. */
const GENERIC: Omit<AbilityDef, 'fx'>[] = [
  { id: 'gather', key: 'gather', name: 'Gather', target: 'unit', icon: 'gather', desc: 'Harvest minerals or gas.' },
  { id: 'return', key: 'return', name: 'Return Cargo', target: 'none', icon: 'return', desc: 'Return carried resources.' },
  { id: 'repair', key: 'repair', name: 'Repair', target: 'unit', icon: 'repair', desc: 'Repair a mechanical unit or structure. Costs resources.' },
  { id: 'build', key: 'build', name: 'Build', target: 'none', icon: 'build', desc: 'Basic structures.' },
  { id: 'build2', key: 'build2', name: 'Advanced Build', target: 'none', icon: 'build2', desc: 'Advanced structures.' },
];

function addDef(d: EntityDef): void {
  if (DEFS[d.id]) throw new Error(`duplicate def id ${d.id}`);
  DEFS[d.id] = d;
}
for (const d of NEUTRAL) addDef(d);
const creeps = adaptCreeps(CREEP_UNITS);
for (const d of creeps.defs) addDef(d);
const NEUTRAL_FX = raceFx(undefined);
for (const a of GENERIC) ABILITY_DEFS[a.id] = { ...a, fx: NEUTRAL_FX.cast };
for (const a of creeps.abilities) ABILITY_DEFS[a.id] = a;

function recomputeLimits(): void {
  MAX_UNIT_RADIUS = Math.max(8, ...Object.values(DEFS).map((d) => d.radius ?? 0));
  MAX_STRUCT_REACH = Math.max(0, ...Object.values(DEFS).map((d) => (d.size ? Math.sqrt(d.size[0] * d.size[0] + d.size[1] * d.size[1]) * 16 : 0)));
}

/**
 * Register a race. Returns the engine's view of it. Registering the same id twice is a no-op
 * (returns the existing registration), so modules can safely register built-in races.
 */
export function registerRace(data: SlopRace): RaceDef {
  const existing = RACES[data.id];
  if (existing) return existing;
  const a = adaptRace(data);
  for (const d of a.defs) addDef(d);
  for (const r of a.research) RESEARCH_DEFS[r.id] = r;
  for (const ab of a.abilities) ABILITY_DEFS[ab.id] = ab;
  for (const d of a.defs) {
    for (const u of d.produces ?? []) (PRODUCERS[u] ??= []).push(d.id);
    for (const r of d.researches ?? []) RESEARCHED_AT[r] ??= d.id;
  }
  RACES[a.race.id] = a.race;
  RACE_IDS.push(a.race.id);
  recomputeLimits();
  return a.race;
}

/**
 * Register a race, replacing an earlier registration of the same id (a user race can change
 * version between games). Keeps the race's place in RACE_IDS.
 */
export function installRace(data: SlopRace): RaceDef {
  const id = data.id;
  if (RACES[id]) {
    const at = RACE_IDS.indexOf(id);
    for (const k of Object.keys(DEFS)) if (DEFS[k]!.race === id) delete DEFS[k];
    for (const k of Object.keys(RESEARCH_DEFS)) if (RESEARCH_DEFS[k]!.race === id) delete RESEARCH_DEFS[k];
    for (const k of Object.keys(ABILITY_DEFS)) if (ABILITY_DEFS[k]!.race === id) delete ABILITY_DEFS[k];
    for (const k of Object.keys(PRODUCERS)) {
      if (!DEFS[k]) delete PRODUCERS[k];
      else PRODUCERS[k] = PRODUCERS[k]!.filter((b) => !!DEFS[b]);
    }
    for (const k of Object.keys(RESEARCHED_AT)) if (!RESEARCH_DEFS[k]) delete RESEARCHED_AT[k];
    delete RACES[id];
    RACE_IDS.splice(at, 1);
    const race = registerRace(data);
    RACE_IDS.splice(RACE_IDS.indexOf(id), 1);
    RACE_IDS.splice(at, 0, id);
    return race;
  }
  return registerRace(data);
}

/**
 * Splice a standalone custom unit into an already-registered base (or custom) race and register
 * the resulting composed race (`<baseRace>+<unitId>`). Idempotent if registered twice.
 */
export function registerStandaloneUnit(def: StandaloneUnitDef): RaceDef {
  const base = RACES[def.baseRace];
  if (!base) throw new Error(`Unknown baseRace '${def.baseRace}': register it first`);
  const composedId = `${base.id}+${def.id}`;
  if (RACES[composedId]) return RACES[composedId]!;
  const baseData = base.data;
  const units: Record<string, SlopRace['units'][string]> = { ...baseData.units };
  const buildings: Record<string, SlopRace['buildings'][string]> = {};
  for (const [bid, b] of Object.entries(baseData.buildings)) {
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
  if (def.replaces && def.replaces !== def.id) delete units[def.replaces];
  units[def.id] = def.unit;
  const worker = def.replaces && baseData.worker === def.replaces ? def.id : baseData.worker;
  return registerRace({
    ...baseData,
    id: composedId,
    name: `${baseData.name} (${def.unit.name})`,
    units,
    buildings,
    worker,
  });
}

export const raceFxOf = (race: RaceId | 'neutral' | undefined): Required<RaceFx> => (race && RACES[race]?.fx) || NEUTRAL_FX;

/** Mechanics of a race (or of a def's race). Neutral things have none. */
export function mechanicsOf(race: RaceId | 'neutral' | undefined): RaceMechanics | undefined {
  return race && race !== 'neutral' ? RACES[race]?.mechanics : undefined;
}

/** Unit modes and evolved structures share selection groups with what they came from. */
export function family(d: EntityDef): string {
  return d.base ?? d.counts?.[0] ?? d.id;
}

/** Is e switching modes (as opposed to growing into something else)? */
export function switchingMode(morphTo: string | null, d: EntityDef): boolean {
  return !!morphTo && family(DEFS[morphTo]!) === family(d);
}

/** Minerals plus weighted gas a unit or building took, with everything it grew from. */
export function worthOf(d: EntityDef): number {
  const from = d.mergeFrom ?? (d.morphFrom ? [d.morphFrom] : []);
  return d.cost.m + d.cost.g * K.gasWeight + from.reduce((a, id) => a + worthOf(DEFS[id]!), 0);
}

/** Do this race's workers have to stay at a building until it stands? */
export function staysToBuild(race: RaceId | 'neutral'): boolean {
  const build = mechanicsOf(race)?.build;
  return build === 'construct' || build === 'crew';
}

/** ids a building satisfies for tech requirements (itself + `counts`). */
export function satisfies(def: EntityDef): string[] {
  return def.counts ? [def.id, ...def.counts] : [def.id];
}

export function buildablesFor(race: RaceId, page: 1 | 2): EntityDef[] {
  return Object.values(DEFS)
    .filter((d) => d.race === race && d.kind === 'building' && d.buildPage === page)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function unitDefsFor(race: RaceId): EntityDef[] {
  return Object.values(DEFS)
    .filter((d) => d.race === race && d.kind === 'unit' && !d.base)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/** Throws if any cross-reference in the data is broken. Run in tests. */
export function validateData(): void {
  const errors: string[] = [];
  const has = (id: string) => !!DEFS[id];
  for (const d of Object.values(DEFS)) {
    for (const r of d.requires ?? []) if (!has(r)) errors.push(`${d.id}.requires -> ${r}`);
    for (const r of d.counts ?? []) if (!has(r)) errors.push(`${d.id}.counts -> ${r}`);
    for (const u of d.produces ?? []) if (!has(u)) errors.push(`${d.id}.produces -> ${u}`);
    for (const u of d.morphs ?? []) if (!has(u)) errors.push(`${d.id}.morphs -> ${u}`);
    for (const u of d.unitMorphs ?? []) if (!has(u)) errors.push(`${d.id}.unitMorphs -> ${u}`);
    for (const r of d.researches ?? []) if (!RESEARCH_DEFS[r]) errors.push(`${d.id}.researches -> ${r}`);
    for (const a of d.abilities ?? []) if (!ABILITY_DEFS[a]) errors.push(`${d.id}.abilities -> ${a}`);
    if (d.morphFrom && !has(d.morphFrom)) errors.push(`${d.id}.morphFrom -> ${d.morphFrom}`);
    for (const m of d.mergeFrom ?? []) if (!has(m)) errors.push(`${d.id}.mergeFrom -> ${m}`);
    if (d.base && !has(d.base)) errors.push(`${d.id}.base -> ${d.base}`);
    if (d.uproot && !has(d.uproot)) errors.push(`${d.id}.uproot -> ${d.uproot}`);
    if ((d.kind === 'unit' || d.kind === 'cub' || d.kind === 'cocoon') && !d.radius) errors.push(`${d.id} missing radius`);
    if ((d.kind === 'building' || d.kind === 'mineral' || d.kind === 'geyser') && !d.size) errors.push(`${d.id} missing size`);
    if (d.cargoReq && !RESEARCH_DEFS[d.cargoReq]) errors.push(`${d.id}.cargoReq -> ${d.cargoReq}`);
    if (d.cargoSize && (d.air || d.kind !== 'unit')) errors.push(`${d.id} has cargoSize but can't be carried`);
    if (d.cargo && d.kind === 'unit' && !d.air) errors.push(`${d.id}: ground transports are not supported`);
  }
  for (const r of Object.values(RESEARCH_DEFS)) {
    if (!RESEARCHED_AT[r.id]) errors.push(`research ${r.id} not available anywhere`);
    if (r.costs.length !== r.times.length) errors.push(`research ${r.id} costs/times mismatch`);
    if (!has(r.unit)) errors.push(`research ${r.id} unit -> ${r.unit}`);
    if (r.unlocks && !ABILITY_DEFS[r.unlocks]) errors.push(`research ${r.id} unlocks -> ${r.unlocks}`);
    for (const lvl of r.reqs ?? []) for (const b of lvl) if (!has(b)) errors.push(`research ${r.id} req -> ${b}`);
  }
  for (const a of Object.values(ABILITY_DEFS)) {
    if (a.requires && !RESEARCH_DEFS[a.requires]) errors.push(`ability ${a.id} requires -> ${a.requires}`);
    if (a.mode && !has(a.mode.to)) errors.push(`ability ${a.id} mode -> ${a.mode.to}`);
  }
  for (const race of Object.values(RACES)) {
    for (const k of ['worker', 'townHall', 'supplyUnit', 'refinery'] as const) {
      if (!has(race[k])) errors.push(`race ${race.id}.${k} -> ${race[k]}`);
    }
    if (!PRODUCERS[race.worker]?.length) errors.push(`race ${race.id}: nothing trains the worker`);
  }
  if (errors.length) throw new Error('Data validation failed:\n' + errors.join('\n'));
}
