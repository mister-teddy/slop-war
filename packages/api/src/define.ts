// Helpers content authors call. They return the definition unchanged, but:
//  - their type parameters tie ids together, so a typo in `from: 'barraks'` or
//    `summon('egg')` is a compile error in the file that has it;
//  - they record the call site, so `slop check` can point at the exact line of a
//    definition (and of the field inside it) when it reports a problem.

import type {
  Ability, BuildingDef, Effect, GradientPaint, PaintColor, ProjectileLook, RaceDef, ResearchDef, Status, UnitDef, ZoneLook,
} from './types.ts';

export interface SourceLocation {
  file: string;
  line: number;
  column: number;
}

/** Where a definition was written (set by the define helpers). */
export const SOURCE: unique symbol = Symbol.for('slopwar.source') as never;

function here(): SourceLocation | undefined {
  const stack = new Error().stack?.split('\n') ?? [];
  // Frame 0 is "Error", then here(), then the helper, then the caller.
  for (const frame of stack.slice(3)) {
    const m = /\(?((?:file:\/\/)?[^()\s]+):(\d+):(\d+)\)?\s*$/.exec(frame);
    if (!m || m[1]!.includes('/packages/api/')) continue;
    const file = m[1]!.startsWith('file://') ? decodeURIComponent(new URL(m[1]!).pathname) : m[1]!;
    return { file, line: Number(m[2]), column: Number(m[3]) };
  }
  return undefined;
}

function tag<T extends object>(value: T, kind: string, loc = here()): T {
  if (value && typeof value === 'object') {
    Object.defineProperty(value, SOURCE, { value: { ...loc, kind }, enumerable: false });
  }
  return value;
}

/** Location recorded for a definition, if it was made with a define helper. */
export function sourceOf(value: unknown): (SourceLocation & { kind: string }) | undefined {
  return value && typeof value === 'object' ? (value as Record<symbol, never>)[SOURCE] : undefined;
}

/**
 * The entry point for a race. Declare the race's ids once, then define every unit,
 * building and research with the returned helpers:
 *
 * ```ts
 * type Units = 'cub' | 'ranger';
 * type Buildings = 'den' | 'barracks' | 'lodge' | 'tower';
 * type Research = 'honey-rush';
 * export const b = kit<Units, Buildings, Research>();
 * export const ranger = b.unit({ ... from: 'barracks' ... });   // 'barracks' is checked
 * export default b.race({ units: { cub, ranger }, ... });       // every id must be present
 * ```
 */
export function kit<U extends string, B extends string, R extends string = never>() {
  return {
    unit: <const D extends UnitDef<U, B, R>>(def: D): D => tag(def, 'unit'),
    building: <const D extends BuildingDef<U, B, R>>(def: D): D => tag(def, 'building'),
    research: <const D extends ResearchDef<U, B>>(def: D): D => tag(def, 'research'),
    race: <const D extends RaceDef<U, B, R>>(def: D): D => tag(def, 'race'),
    /** Type-safe `summon` for this race's units. */
    summon: (unit: U, count: number, duration?: number): Effect<U> =>
      duration === undefined ? { kind: 'summon', unit, count } : { kind: 'summon', unit, count, duration },
    /** Type-safe `summon` that raises nearby bodies. */
    raise: (unit: U, count: number, duration?: number): Effect<U> =>
      ({ kind: 'summon', unit, count, uses: 'corpses', ...(duration === undefined ? {} : { duration }) }),
    ability: <const D extends Ability<U, R>>(def: D): D => def,
  };
}

// ---------------------------------------------------------------------------
// Effect blocks. Plain objects work too; these just read better.
// ---------------------------------------------------------------------------

export const damage = (amount: number, bonus?: Extract<Effect, { kind: 'damage' }>['bonus']): Effect =>
  bonus ? { kind: 'damage', amount, bonus } : { kind: 'damage', amount };
export const heal = (amount: number): Effect => ({ kind: 'heal', amount });
export const dispel = (): Effect => ({ kind: 'dispel' });
export const barrier = (amount: number, duration: number): Effect => ({ kind: 'barrier', amount, duration });
export const energy = (amount: number): Effect => ({ kind: 'energy', amount });
export const drain = (amount: number, damagePerEnergy?: number): Effect =>
  damagePerEnergy === undefined ? { kind: 'energy', amount: -amount } : { kind: 'energy', amount: -amount, damage: damagePerEnergy };
export const shields = (amount: number): Effect => ({ kind: 'shields', amount });
export const status = (s: Status, duration: number): Effect => ({ kind: 'status', status: s, duration });
export const area = <U extends string = never>(radius: number, affects: 'enemies' | 'allies' | 'all', effect: Effect<U>): Effect<U> =>
  ({ kind: 'area', radius, affects, effect });
export const cone = <U extends string = never>(radius: number, arc: number, affects: 'enemies' | 'allies' | 'all', effect: Effect<U>): Effect<U> =>
  ({ kind: 'cone', radius, arc, affects, effect });
export const line = <U extends string = never>(length: number, width: number, affects: 'enemies' | 'allies' | 'all', effect: Effect<U>): Effect<U> =>
  ({ kind: 'line', length, width, affects, effect });
export const zone = <U extends string = never>(radius: number, duration: number, affects: 'enemies' | 'allies' | 'all', effect: Effect<U>, every?: number, look?: ZoneLook): Effect<U> =>
  ({ kind: 'zone', radius, duration, affects, effect, ...(every === undefined ? {} : { every }), ...(look ? { look } : {}) });
export const wall = (radius: number, duration: number): Effect => ({ kind: 'wall', radius, duration });
export const delay = <U extends string = never>(seconds: number, effect: Effect<U>): Effect<U> => ({ kind: 'delay', seconds, effect });
export const projectile = <U extends string = never>(speed: number, look: ProjectileLook, effect: Effect<U>): Effect<U> =>
  ({ kind: 'projectile', speed, look, effect });
export const channel = <U extends string = never>(duration: number, every: number, effect: Effect<U>): Effect<U> =>
  ({ kind: 'channel', duration, every, effect });
export const sequence = <U extends string = never>(...effects: Effect<U>[]): Effect<U> => ({ kind: 'sequence', effects });
export const pull = (distance: number): Effect => ({ kind: 'pull', distance });
export const push = (distance: number): Effect => ({ kind: 'push', distance });
export const blink = (distance: number): Effect => ({ kind: 'blink', distance });
export const reveal = (radius: number, duration: number): Effect => ({ kind: 'reveal', radius, duration });
export const mode = (to: string): Effect => ({ kind: 'mode', to });

export const linearGradient = (from: [number, number], to: [number, number], stops: [PaintColor, PaintColor]): GradientPaint =>
  ({ kind: 'linear', from, to, stops });
export const radialGradient = (x: number, y: number, r: number, stops: [PaintColor, PaintColor]): GradientPaint =>
  ({ kind: 'radial', x, y, r, stops });
