import type { Effect, Fx, ZoneLook } from '@slopwar/api';
import type { AbilityDef, WeaponDef } from './data/types.ts';

/** Player commands. These are what travels over the network in lockstep. */
export type Command =
  | { c: 'move'; ids: number[]; x: number; y: number; q?: boolean }
  | { c: 'smart'; ids: number[]; x: number; y: number; t?: number; q?: boolean }
  | { c: 'amove'; ids: number[]; x: number; y: number; q?: boolean }
  | { c: 'attack'; ids: number[]; t: number; q?: boolean }
  | { c: 'patrol'; ids: number[]; x: number; y: number; q?: boolean }
  | { c: 'stop'; ids: number[] }
  | { c: 'hold'; ids: number[] }
  | { c: 'gather'; ids: number[]; t: number; q?: boolean }
  | { c: 'return'; ids: number[]; q?: boolean }
  | { c: 'build'; ids: number[]; d: string; tx: number; ty: number; q?: boolean }
  /** buildings that can: pull up their roots and walk */
  | { c: 'uproot'; ids: number[] }
  /** walking building: stand up again with its top-left tile here */
  | { c: 'root'; id: number; tx: number; ty: number; q?: boolean }
  /** knock down the tree on a tile */
  | { c: 'fell'; ids: number[]; tx: number; ty: number; q?: boolean }
  | { c: 'repair'; ids: number[]; t: number; q?: boolean }
  | { c: 'train'; ids: number[]; d: string }
  | { c: 'research'; ids: number[]; r: string }
  | { c: 'morph'; ids: number[]; d: string }
  | { c: 'cancel'; id: number; slot: number }
  | { c: 'rally'; ids: number[]; x: number; y: number; t?: number }
  | { c: 'ability'; ids: number[]; a: string; x?: number; y?: number; t?: number; q?: boolean }
  | { c: 'autocast'; ids: number[]; on: boolean }
  /** board transport/bunker t, or (transports selected) pick up unit t */
  | { c: 'load'; ids: number[]; t: number; q?: boolean }
  /** unload everything at (x,y) (in place if omitted), or only unit u right here */
  | { c: 'unload'; ids: number[]; x?: number; y?: number; u?: number; q?: boolean }
  /** a person next to the seat's bot: these units and buildings become variants, theirs alone to command, as they do on that person's first order */
  | { c: 'take'; ids: number[] }
  | { c: 'surrender' }
  | { c: 'leave' };

export interface TickCommand {
  p: number;
  c: Command;
}

export type GameEvent =
  | { k: 'fire'; id: number; tid: number; w: WeaponDef; x: number; y: number; tx: number; ty: number; owner: number; air: boolean }
  /** `id` hit `tid` with a weapon (`w`) or an ability */
  | { k: 'hit'; id: number; w?: WeaponDef; fx: Fx; dmg: number; x: number; y: number; tid: number; shield: boolean; back?: boolean }
  | { k: 'splash'; w: WeaponDef; x: number; y: number; r: number }
  /** a straight ability: a line, or one pulse of a channel; `r` is half its width */
  | { k: 'beam'; id: number; fx: Fx; x: number; y: number; tx: number; ty: number; r: number; air: boolean }
  | { k: 'death'; id: number; def: string; owner: number; x: number; y: number; air: boolean; building: boolean; r: number; by?: { def: string; owner: number } }
  | { k: 'built'; id: number; owner: number; def: string; x: number; y: number }
  | { k: 'placed'; id: number; owner: number; def: string; x: number; y: number }
  | { k: 'trained'; id: number; owner: number; def: string; x: number; y: number }
  | { k: 'researched'; owner: number; id: string; level: number }
  | { k: 'error'; owner: number; msg: string }
  | { k: 'alert'; owner: number; kind: 'attack' | 'supply' | 'base'; x: number; y: number }
  | { k: 'ability'; owner: number; ab: string; x: number; y: number; id: number; tx: number; ty: number }
  /** an ability effect resolved somewhere (area burst, status, summon...) for visuals and sound; a cone also has its heading and half arc */
  | { k: 'effect'; kind: Effect<string>['kind']; owner: number; fx: Fx; x: number; y: number; r: number; harm: boolean; tid: number; cone?: { ang: number; half: number } }
  | { k: 'blink'; id: number; x0: number; y0: number; x1: number; y1: number; owner: number }
  | { k: 'heal'; id: number; tid: number; x: number; y: number; tx: number; ty: number }
  | { k: 'spark'; x: number; y: number; id: number }
  | { k: 'level'; id: number; owner: number; level: number; x: number; y: number }
  /** minerals from plunder or a creep's bounty */
  | { k: 'loot'; owner: number; amount: number; x: number; y: number }
  /** a building got up to walk, or rooted again */
  | { k: 'root'; id: number; owner: number; up: boolean; x: number; y: number; r: number }
  /** a seat took the map's `i`th beacon */
  | { k: 'beacon'; i: number; owner: number; x: number; y: number }
  /** a tree fell on this tile */
  | { k: 'tree'; tx: number; ty: number }
  | { k: 'cargo'; id: number; carrier: number; owner: number; x: number; y: number; load: boolean }
  | { k: 'defeat'; player: number }
  | { k: 'revealed'; player: number }
  | { k: 'gameover'; winners: number[] };

export interface Projectile {
  id: number;
  x: number;
  y: number;
  px: number;
  py: number;
  tx: number;
  ty: number;
  target: number;
  speed: number;
  owner: number;
  src: number;
  w: WeaponDef;
  /** damage multiplier (bounces) */
  mult: number;
  bounces: number;
  hit: number[];
  air: boolean;
  alive: boolean;
  age: number;
  /** ability projectile: runs this effect on arrival instead of a weapon hit */
  eff?: { effect: Effect<string>; cast: Cast; point: boolean };
}

/** Who cast an ability effect, and from where (for pull/push and area filters). */
export interface Cast {
  /** caster entity id (may be dead by the time a delayed effect lands) */
  src: number;
  owner: number;
  team: number;
  ab: AbilityDef;
  /** origin of pulls and pushes */
  ox: number;
  oy: number;
}

/** A delayed effect waiting to land. */
export interface PendingEffect {
  t: number;
  effect: Effect<string>;
  cast: Cast;
  target: number;
  x: number;
  y: number;
  point: boolean;
}

/** A channel: the caster applies an effect to a target every few ticks. */
export interface Channel {
  id: number;
  cast: Cast;
  effect: Effect<string>;
  target: number;
  x: number;
  y: number;
  point: boolean;
  every: number;
  next: number;
  left: number;
  /** px */
  leash: number;
}

/** A body on the ground that can still be raised. */
export interface Corpse {
  x: number;
  y: number;
  /** tick it is gone */
  until: number;
  /** collision radius of who it was (px) */
  r: number;
}

/** A creep camp in play. */
export interface Camp {
  /** px */
  x: number;
  y: number;
  /** tick until which its guards stay awake */
  awake: number;
  /** entity its guards are fighting */
  target: number;
}

/** A beacon in play. Everyone can see who holds it. */
export interface Beacon {
  /** px */
  x: number;
  y: number;
  /** seat that holds it, or -1 */
  owner: number;
  /** seat taking it over, or -1, and for how many ticks already */
  taker: number;
  taken: number;
}

/** Persistent visible effects: reveals, markers, pulsing zones, and temporary force-field walls. */
export type EffectKind = 'reveal' | 'marker' | 'area' | 'zone' | 'wall';

export interface AreaEffect {
  id: number;
  kind: EffectKind;
  x: number;
  y: number;
  /** radius in px */
  r: number;
  owner: number;
  team: number;
  t: number;
  total: number;
  src: number;
  target: number;
  /** moving effects: waypoints still to visit, flat [x0,y0,x1,y1,...] */
  path?: number[];
  /** harmful (red) or helpful (green) for the renderer */
  harm?: boolean;
  /** ability id that made it */
  ab?: string;
  fx: Fx;
  /** for 'zone': pulse cadence & inner effect; for 'wall': blocked grid cell indices */
  zone?: { every: number; next: number; affects: 'enemies' | 'allies' | 'all'; effect: Effect<string>; cast: Cast; look?: ZoneLook };
  wallCells?: number[];
}
