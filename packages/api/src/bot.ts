// Typed Bot API contract (`@slopwar/api`).
//
// Key design choices:
//  - 100% tile coordinates everywhere (matching UnitDef / BuildingDef).
//  - Unit-narrowed autocomplete: in a race-typed bot (`defineBot<typeof bears>({...})`),
//    narrowing `if (u.type === 'crawler')` restricts `u.cast(...)` ONLY to the Crawler's own
//    abilities with exact target types (self vs point vs unit). Same for `b.train(...)`
//    and `b.research(...)` on buildings.
//  - Race-agnostic bots (`defineBot({ ... })`) can inspect any house or custom race
//    at runtime via `ctx.data`.
//  - Strict fog-of-war observation: bots see only what their own Vision reveals.
//  - Deterministic execution: no Math.random / Date / network; use `ctx.rng`, `ctx.tick`.
//  - Never crashes: invalid commands return structured SW8xxx rejections in `ctx.lastErrors`.

import type {
  Ability,
  AbilityTarget,
  Attribute,
  Bonus,
  BuildingDef,
  Effect,
  BuildingRole,
  RaceDef,
  RaceMechanics,
  ResearchDef,
  Size,
  TargetFilter,
  Tier,
  UnitDef,
} from './types.ts';

/** How many simulation ticks pass between bot `onStep` calls (20 Hz / 4 = 5 Hz). */
export const BOT_STEP_INTERVAL = 4;

/** Maximum SW7xxx sandbox faults before a bot forfeits the match. */
export const BOT_MAX_FAULTS = 50;

/** 2D position in tile coordinates (fractional tiles for units, integer tiles for building placement). */
export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

/** Reference to any entity with an id and tile position. */
export interface EntityRef extends Vec2 {
  readonly id: number;
}

// ---------------------------------------------------------------------------
// Type-level extraction from a RaceDef for strict per-unit / per-building autocomplete
// ---------------------------------------------------------------------------

type UnitMap<R> = R extends { readonly units: infer U } ? U : Record<string, UnitDef>;
type BuildingMap<R> = R extends { readonly buildings: infer B } ? B : Record<string, BuildingDef>;
type ResearchMap<R> = R extends { readonly research: infer Rs } ? Rs : Record<string, ResearchDef>;

export type BotUnitType<R> = Extract<keyof UnitMap<R>, string>;
export type BotBuildingType<R> = Extract<keyof BuildingMap<R>, string>;
export type BotResearchType<R> = Extract<keyof ResearchMap<R>, string>;

type AbilitiesOf<U> = U extends { readonly abilities?: infer A }
  ? NonNullable<A> extends Record<string, Ability<string, string>>
    ? NonNullable<A>
    : {}
  : {};

/** Spells of unit `K`. */
export type BotAbilityType<R, K extends BotUnitType<R>> = Extract<keyof AbilitiesOf<UnitMap<R>[K & keyof UnitMap<R>]>, string>;

type TargetArgFor<T extends AbilityTarget> =
  T extends 'self' ? [] :
  T extends 'point' ? [target: Vec2] :
  [target: number | EntityRef];

type CastFnFor<A extends Record<string, Ability<string, string>>> =
  [keyof A] extends [never]
    ? never
    : <K extends Extract<keyof A, string>>(
        ability: K,
        ...args: A[K] extends { readonly target: infer T extends AbilityTarget }
          ? TargetArgFor<T>
          : [target?: number | Vec2 | EntityRef]
      ) => void;

type GenericCastFn = (ability: string, target?: number | Vec2 | EntityRef, opts?: { queue?: boolean }) => void;

type TrainsOf<R, B> =
  R extends { readonly mechanics: { readonly production: 'eggs' }; readonly townhall: infer TH }
    ? B extends TH
      ? BotUnitType<R>
      : never
    : BuildingMap<R>[B & keyof BuildingMap<R>] extends { readonly trains?: readonly (infer U extends string)[] }
      ? U
      : never;

type ResearchesAt<R, B> = {
  [K in BotResearchType<R>]: ResearchMap<R>[K & keyof ResearchMap<R>] extends { readonly at: B } ? K : never;
}[BotResearchType<R>];

type UpgradesFrom<R, B> = {
  [K in BotBuildingType<R>]: BuildingMap<R>[K & keyof BuildingMap<R>] extends { readonly upgradeOf: B } ? K : never;
}[BotBuildingType<R>];

type MorphsFrom<R, U> = {
  [K in BotUnitType<R>]: UnitMap<R>[K & keyof UnitMap<R>] extends { readonly morphFrom: U } ? K
    : UnitMap<R>[K & keyof UnitMap<R>] extends { readonly mergeFrom: readonly (infer M)[] } ? (U extends M ? K : never)
    : never;
}[BotUnitType<R>];

type IsGenericRace<R> = string extends BotUnitType<R> ? true : false;

// ---------------------------------------------------------------------------
// Runtime read-only entity snapshots (100% tile coordinates)
// ---------------------------------------------------------------------------

export type OrderKind =
  | 'idle'
  | 'move'
  | 'amove'
  | 'attack'
  | 'patrol'
  | 'hold'
  | 'gather'
  | 'return'
  | 'build'
  | 'construct'
  | 'repair'
  | 'ability'
  | 'load'
  | 'pickup'
  | 'unload'
  | 'root'
  | 'fell';

export interface UnitOrderView {
  readonly kind: OrderKind;
  readonly x?: number;
  readonly y?: number;
  readonly targetId?: number;
  readonly ability?: string;
  readonly buildType?: string;
}

export interface UnitSnapshotBase extends EntityRef {
  readonly id: number;
  /** Short race-local key (e.g. 'slinger', 'crawler'). */
  readonly type: string;
  /** Fully-qualified engine def id (e.g. 'bears:slinger'). */
  readonly defId: string;
  readonly owner: number;
  readonly race: string;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  /** Where it looks, in radians (0 = right, a quarter turn = down). */
  readonly facing: number;
  readonly hp: number;
  readonly maxHp: number;
  readonly shields: number;
  readonly maxShields: number;
  readonly energy: number;
  readonly maxEnergy: number;
  readonly armor: number;
  readonly air: boolean;
  readonly worker: boolean;
  readonly detector: boolean;
  readonly cloaked: boolean;
  readonly speed: number;
  readonly attributes: readonly Attribute[];
  readonly kills: number;
  readonly cargo: readonly number[];
  readonly cargoMax: number;
  readonly mode?: string;
  readonly morphingTo?: string;
  readonly carrying?: 'minerals' | 'gas' | null;
  readonly idle: boolean;
  /** A person plays this unit alongside you: they took it over in a replay of the match. It ignores your orders,
   * so it does not count as `idle`, and it won't merge with your units or ride in your transports. */
  readonly variant?: boolean;
  readonly order: UnitOrderView;
  readonly ordersCount: number;
  readonly abilities: readonly string[];
  readonly cooldowns: Readonly<Record<string, number>>;
  readonly weaponCooldown: number;
  readonly stunned: boolean;
  readonly rooted: boolean;
  readonly autocast: boolean;
  /** Id of the refinery, transport or bunker this unit is inside (position is the container's), or 0.
   * Units inside can't take commands until they come out. */
  readonly inside: number;
  /** Heroes only: level 1 to 6 and the experience it holds (see `HERO.xp`). */
  readonly hero?: HeroView;
  /** A walking building: the building type it takes root as (`act.root`). */
  readonly rootsAs?: string;
}

export interface HeroView {
  readonly level: number;
  readonly xp: number;
}

/** Own egg at a townhall (production: 'eggs'). An egg that is hatching is a cocoon with `hatching` set. */
export interface EggView extends EntityRef {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  /** Townhall that laid it. */
  readonly hive: number;
  /** Unit type being hatched (cocoon), or undefined for an idle egg. */
  readonly hatching?: string;
  /** 0..1 hatch progress (0 for idle eggs). */
  readonly progress: number;
  readonly hp: number;
  readonly maxHp: number;
}

export interface BuildingSnapshotBase extends EntityRef {
  readonly id: number;
  readonly type: string;
  readonly defId: string;
  readonly owner: number;
  readonly race: string;
  /** Centre position in tiles. */
  readonly x: number;
  readonly y: number;
  /** Top-left tile coordinate. */
  readonly tx: number;
  readonly ty: number;
  readonly tw: number;
  readonly th: number;
  readonly hp: number;
  readonly maxHp: number;
  readonly shields: number;
  readonly maxShields: number;
  readonly energy: number;
  readonly maxEnergy: number;
  readonly built: boolean;
  /** 0..1 construction progress. */
  readonly progress: number;
  readonly powered: boolean;
  readonly role: BuildingRole;
  readonly queue: readonly { readonly kind: 'unit' | 'research' | 'morph' | 'uproot'; readonly id: string; readonly progress: number }[];
  readonly eggs: number;
  readonly cargo: readonly number[];
  readonly cargoMax: number;
  readonly rally?: { readonly x: number; readonly y: number; readonly targetId?: number };
  readonly abilities: readonly string[];
  readonly cooldowns: Readonly<Record<string, number>>;
  /** A person plays this building alongside you: it ignores your orders, and what it trains is theirs. It still counts
   * towards your tech and supply, and your workers can still bring resources to it. */
  readonly variant?: boolean;
}

export interface EnemyView extends EntityRef {
  readonly id: number;
  readonly type: string;
  readonly defId: string;
  readonly owner: number;
  readonly race: string;
  readonly isBuilding: boolean;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly hp: number;
  readonly maxHp: number;
  readonly shields: number;
  readonly maxShields: number;
  readonly energy: number;
  readonly air: boolean;
  readonly worker: boolean;
  readonly cloaked: boolean;
  readonly built: boolean;
  readonly attributes: readonly Attribute[];
  /** Hero level (absent: not a hero). */
  readonly level?: number;
}

export interface ResourceView extends EntityRef {
  readonly id: number;
  readonly kind: 'mineral' | 'geyser' | 'refinery';
  readonly x: number;
  readonly y: number;
  readonly tx: number;
  readonly ty: number;
  /** Footprint in tiles. */
  readonly tw: number;
  readonly th: number;
  readonly amount: number;
  readonly owner: number;
  readonly hasRefinery: boolean;
}

export interface EffectView extends Vec2 {
  readonly id: number;
  readonly kind: 'reveal' | 'marker' | 'area' | 'zone' | 'wall';
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly owner: number;
  readonly harmful: boolean;
  readonly remainingSec: number;
  readonly ability?: string;
}

// ---------------------------------------------------------------------------
// Ergonomic unit/building views with narrow per-type action methods
// ---------------------------------------------------------------------------

export interface UnitCommonActions<R> {
  move(pos: Vec2, opts?: { queue?: boolean }): void;
  amove(pos: Vec2, opts?: { queue?: boolean }): void;
  /** Attack any unit or building, your own included (to break out of your own wall). */
  attack(target: number | EntityRef, opts?: { queue?: boolean }): void;
  patrol(pos: Vec2, opts?: { queue?: boolean }): void;
  stop(): void;
  hold(): void;
  gather(resource: number | EntityRef, opts?: { queue?: boolean }): void;
  returnCargo(opts?: { queue?: boolean }): void;
  repair(target: number | EntityRef, opts?: { queue?: boolean }): void;
  build(
    building: IsGenericRace<R> extends true ? string : BotBuildingType<R>,
    tile: Vec2,
    opts?: { queue?: boolean },
  ): void;
  load(carrierOrPassenger: number | EntityRef, opts?: { queue?: boolean }): void;
  unload(pos?: Vec2, opts?: { queue?: boolean }): void;
  setAutocast(on: boolean): void;
  /** A walking building settles with its top-left corner on `tile`. */
  root(tile: Vec2, opts?: { queue?: boolean }): void;
  /** Cut down the tree on `tile` (ground weapon). */
  fell(tile: Vec2, opts?: { queue?: boolean }): void;
}

type SpecificOwnedUnit<R, K extends BotUnitType<R>> = Omit<UnitSnapshotBase, 'type'> &
  UnitCommonActions<R> & {
    readonly type: K;
    readonly morph: [MorphsFrom<R, K>] extends [never]
      ? never
      : (to: MorphsFrom<R, K>) => void;
    readonly cast: CastFnFor<AbilitiesOf<UnitMap<R>[K & keyof UnitMap<R>]>>;
  };

export type OwnedUnit<R = RaceDef> = IsGenericRace<R> extends true
  ? UnitSnapshotBase &
      UnitCommonActions<R> & {
        morph(to: string): void;
        cast: GenericCastFn;
      }
  : { [K in BotUnitType<R>]: SpecificOwnedUnit<R, K> }[BotUnitType<R>];

export interface BuildingCommonActions {
  rally(pos: Vec2, target?: number | EntityRef): void;
  cancel(slot?: number): void;
  unload(): void;
  /** Get up and walk (buildings whose data has `uproot`). */
  uproot(): void;
  stop(): void;
}

type SpecificOwnedBuilding<R, B extends BotBuildingType<R>> = Omit<BuildingSnapshotBase, 'type'> &
  BuildingCommonActions & {
    readonly type: B;
    readonly train: [TrainsOf<R, B>] extends [never] ? never : (unit: TrainsOf<R, B>) => void;
    readonly research: [ResearchesAt<R, B>] extends [never] ? never : (id: ResearchesAt<R, B>) => void;
    readonly morph: [UpgradesFrom<R, B>] extends [never] ? never : (to: UpgradesFrom<R, B>) => void;
    readonly cast: GenericCastFn;
  };

export type OwnedBuilding<R = RaceDef> = IsGenericRace<R> extends true
  ? BuildingSnapshotBase &
      BuildingCommonActions & {
        train(unit: string): void;
        research(id: string): void;
        morph(to: string): void;
        cast: GenericCastFn;
      }
  : { [B in BotBuildingType<R>]: SpecificOwnedBuilding<R, B> }[BotBuildingType<R>];

// ---------------------------------------------------------------------------
// Runtime game-data introspection (for race-agnostic bots facing custom races!)
// ---------------------------------------------------------------------------

export interface WeaponDataView {
  readonly name: string;
  readonly damage: number;
  readonly hits: number;
  readonly cooldown: number;
  readonly dps: number;
  readonly range: number;
  readonly minRange: number;
  readonly targets: TargetFilter;
  readonly splashRadius: number;
  readonly suicide: boolean;
  /** Minerals its owner gets for each attack on an enemy building. */
  readonly loot: number;
  /** Extra damage per hit against an attribute (or against buildings). */
  readonly bonus: Readonly<Bonus>;
}

/** An alternate stat block of a unit (siege, burrow, land...). Only modes that change something are listed. */
export interface ModeDataView {
  /** Mode key, as named by `AbilityDataView.mode`. */
  readonly key: string;
  readonly name: string;
  readonly speed: number;
  readonly armor: number;
  readonly air: boolean;
  /** Hidden (burrowed / submerged) while in this mode. */
  readonly hidden: boolean;
  readonly weapons: readonly WeaponDataView[];
}

export interface UnitDataView {
  readonly type: string;
  readonly defId: string;
  readonly race: string;
  readonly name: string;
  readonly tier: Tier;
  readonly minerals: number;
  readonly gas: number;
  readonly time: number;
  readonly supply: number;
  readonly hp: number;
  readonly shields: number;
  readonly armor: number;
  readonly speed: number;
  readonly sight: number;
  readonly radius: number;
  readonly size: Size;
  readonly air: boolean;
  readonly worker: boolean;
  readonly detector: boolean;
  readonly cloaked: boolean;
  readonly attributes: readonly Attribute[];
  readonly from: readonly string[];
  readonly requires: readonly string[];
  readonly morphFrom?: string;
  /** Units that merge into this one; `morph` on one of them pulls in the others from within 4 tiles. */
  readonly mergeFrom?: readonly string[];
  /** Can't be targeted or damaged (e.g. a steerable blast). */
  readonly invulnerable?: boolean;
  /** Area its death effect covers, if it has one. */
  readonly onDeath?: { readonly radius: number; readonly affects: 'enemies' | 'allies' | 'all' };
  /** Can be trained or hatched (false: summon-only or evolution-only). */
  readonly trainable: boolean;
  /** Ability keys whose `summon` effect creates this unit. */
  readonly summonedBy: readonly string[];
  /** Maximum alive at once (flagships). */
  readonly limit?: number;
  /** One of each alive, one more hero per tech level (`mechanics.heroes: 'free'` lifts that), and it grows with kills. */
  readonly hero: boolean;
  /** Gets a bonus at night. */
  readonly nocturnal: boolean;
  /** Extra share of damage it takes from weapons that hit it from behind; 0 for most units. */
  readonly openBack: number;
  readonly weapons: readonly WeaponDataView[];
  /** Alternate modes; their weapons replace `weapons` while the unit is in that mode. */
  readonly modes: readonly ModeDataView[];
  readonly abilities: readonly string[];
}

export interface BuildingDataView {
  readonly type: string;
  readonly defId: string;
  readonly race: string;
  readonly name: string;
  readonly role: BuildingRole;
  readonly minerals: number;
  readonly gas: number;
  readonly time: number;
  readonly hp: number;
  readonly shields: number;
  readonly armor: number;
  readonly size: readonly [number, number];
  readonly providesSupply: number;
  readonly requires: readonly string[];
  readonly trains: readonly string[];
  readonly researches: readonly string[];
  readonly morphs: readonly string[];
  readonly needsPower: boolean;
  readonly powerRadius: number;
  readonly spreadRadius: number;
  readonly refinery: boolean;
  readonly townhall: boolean;
  /** Tech level this building unlocks (role 'tech'). */
  readonly techLevel?: 2 | 3;
  /** Built by morphing this building in place. */
  readonly upgradeOf?: string;
  /** Must stand on the race's own spreading ground (placement: 'ground'). */
  readonly needsGround: boolean;
  readonly detector: boolean;
  /** Defense weapons; `targets` tells whether it hits air, ground or both. */
  readonly weapons: readonly WeaponDataView[];
  /** Garrison slots (bunker). */
  readonly cargo: number;
  /** Unit type it walks as. */
  readonly uproot?: string;
}

/** Kind of an ability effect block (see `Effect`). */
export type EffectKind = Effect['kind'];

export interface AbilityDataView {
  readonly id: string;
  readonly key: string;
  readonly name: string;
  readonly target: AbilityTarget;
  readonly range: number;
  readonly energy: number;
  readonly cooldown: number;
  /** Research key that unlocks it. */
  readonly requires?: string;
  /** Kind of the outermost effect block (undefined for built-in commands like gather or build). */
  readonly effect?: EffectKind;
  /** Every effect kind it contains, outermost first (e.g. ['area', 'damage']). */
  readonly effects: readonly EffectKind[];
  /** Who the outermost area / cone / line / zone affects. */
  readonly affects?: 'enemies' | 'allies' | 'all';
  /** Largest area radius in tiles (0 if none). */
  readonly radius: number;
  /** Longest duration in seconds (0 if instant). */
  readonly duration: number;
  /** Mode key it switches to ('base' = back to normal stats); see `UnitDataView.modes`. */
  readonly mode?: string;
  /** Unit type it summons. */
  readonly summons?: string;
  /** Needs fresh bodies within 4 tiles (see `ctx.corpses`). */
  readonly usesCorpses: boolean;
  /** Hero level that opens it (1: from the start). */
  readonly level: number;
  /** What it may target or affect. */
  readonly only?: { readonly air?: boolean; readonly ground?: boolean; readonly attributes?: readonly Attribute[]; readonly units?: boolean };
  readonly autocast: boolean;
}

export interface ResearchDataView {
  readonly id: string;
  readonly key: string;
  readonly name: string;
  readonly race: string;
  readonly at: string;
  readonly minerals: number;
  readonly gas: number;
  readonly time: number;
  readonly requires: readonly string[];
  readonly tier: Tier;
  /** Unit type it improves. */
  readonly unit: string;
  /** Ability key it unlocks. */
  readonly unlocks?: string;
  readonly stats: Readonly<{ hp?: number; armor?: number; shields?: number; speed?: number; sight?: number; range?: number }>;
}

export interface RaceDataView {
  readonly id: string;
  readonly name: string;
  readonly worker: string;
  readonly townhall: string;
  readonly supplyBuilding?: string;
  readonly refineryBuilding?: string;
  readonly mechanics: RaceMechanics;
  readonly units: readonly string[];
  readonly buildings: readonly string[];
  readonly research: readonly string[];
}

export interface DataCatalog {
  race(raceId?: string): RaceDataView | undefined;
  unit(typeOrDefId: string, raceId?: string): UnitDataView | undefined;
  building(typeOrDefId: string, raceId?: string): BuildingDataView | undefined;
  ability(idOrKey: string): AbilityDataView | undefined;
  research(idOrKey: string, raceId?: string): ResearchDataView | undefined;
  allUnits(raceId?: string): readonly UnitDataView[];
  allBuildings(raceId?: string): readonly BuildingDataView[];
}

// ---------------------------------------------------------------------------
// Map, events, errors, batch actions & BotContext
// ---------------------------------------------------------------------------

export interface BaseLocation extends Vec2 {
  /** Top-left townhall placement tile. */
  readonly tx: number;
  readonly ty: number;
  /** Centre in tiles. */
  readonly x: number;
  readonly y: number;
  readonly isStart: boolean;
  readonly minerals: number;
  readonly geysers: number;
}

/** A connected patch of ramp tiles between two elevations: the map's chokepoints. */
export interface RampView extends Vec2 {
  /** Centre in tiles. */
  readonly x: number;
  readonly y: number;
  readonly tiles: number;
  /** Elevations it connects. */
  readonly low: number;
  readonly high: number;
  /** Walkable point just above / below the ramp. */
  readonly top: Vec2;
  readonly bottom: Vec2;
}

/** A creep camp. Its guards are in `ctx.wild` while you see them. */
export interface CampView extends Vec2 {
  readonly x: number;
  readonly y: number;
  readonly size: 'small' | 'medium' | 'large';
  /** You saw the spot with no guard left. */
  readonly cleared: boolean;
}

/** A beacon: stand within 3.5 tiles with no enemy near for 8 seconds to take it. It pays its holder 60 minerals a minute and shows what is around it. */
export interface BeaconView extends Vec2 {
  readonly x: number;
  readonly y: number;
  /** Who holds it. Everyone can see that. */
  readonly holder: 'me' | 'ally' | 'enemy' | null;
}

export interface MapView {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly bases: readonly BaseLocation[];
  readonly startLocations: readonly BaseLocation[];
  readonly enemyStarts: readonly BaseLocation[];
  readonly ramps: readonly RampView[];
  readonly camps: readonly CampView[];
  readonly beacons: readonly BeaconView[];
  /** It has day and night, 4 minutes each. */
  readonly nights: boolean;
  /** Trees block it until they are cut down (known fallen trees count as open). */
  walkable(tx: number, ty: number): boolean;
  /** A standing tree, as far as you know. */
  tree(tx: number, ty: number): boolean;
  isRamp(tx: number, ty: number): boolean;
  buildable(tx: number, ty: number): boolean;
  elevation(tx: number, ty: number): number;
  visible(tx: number, ty: number): boolean;
  explored(tx: number, ty: number): boolean;
  hasPower(x: number, y: number): boolean;
  hasGround(tx: number, ty: number): boolean;
  /** Check if a building of `buildingType` can be placed at top-left tile `(tx, ty)`, with the engine's
   * rules applied to what you know: explored tiles only, structures you have seen (fogged enemy
   * structures are remembered where last seen), resource gap for townhalls, spreading ground, power,
   * and visible enemy ground units, own cocoons and morphing units in the way. */
  canPlace(buildingType: string, tx: number, ty: number): boolean;
  /** Find a valid top-left placement tile near `near` (tile coords) for `buildingType`. It skips spots that
   * would wall off an area so units can't get stuck, and any spot `accept` turns down. It keeps `gap` tiles
   * free on every side: 2, or 1 when a small base has no room for that. */
  findPlacement(buildingType: string, near?: Vec2, maxRadius?: number, accept?: (spot: Vec2) => boolean, gap?: 1 | 2): Vec2 | null;
  /** Walking distance in tiles over the static terrain (4-way steps, structures ignored), or null if unreachable. */
  pathDistance(from: Vec2, to: Vec2): number | null;
}

export type BotEvent =
  | { readonly kind: 'unitCreated'; readonly tick: number; readonly id: number; readonly type: string; readonly x: number; readonly y: number }
  | { readonly kind: 'buildingComplete'; readonly tick: number; readonly id: number; readonly type: string; readonly x: number; readonly y: number }
  | { readonly kind: 'unitLost'; readonly tick: number; readonly id: number; readonly type: string; readonly isBuilding: boolean; readonly x: number; readonly y: number }
  | { readonly kind: 'enemySpotted'; readonly tick: number; readonly id: number; readonly type: string; readonly isBuilding: boolean; readonly x: number; readonly y: number }
  /** An enemy you could see (or saw last step) died. */
  | { readonly kind: 'enemyKilled'; readonly tick: number; readonly id: number; readonly type: string; readonly owner: number; readonly isBuilding: boolean; readonly x: number; readonly y: number }
  | { readonly kind: 'underAttack'; readonly tick: number; readonly x: number; readonly y: number }
  | { readonly kind: 'researchComplete'; readonly tick: number; readonly id: string };

/** SW8xxx runtime command rejection delivered back to the bot in `ctx.lastErrors`. */
export interface BotCommandError {
  readonly code: string;
  readonly tick: number;
  readonly command: string;
  readonly message: string;
  readonly hint?: string;
  readonly nearestValid?: Vec2;
}

/** SW7xxx runtime sandbox fault (counts toward BOT_MAX_FAULTS forfeit). */
export interface BotFault {
  readonly code: string;
  readonly tick: number;
  readonly message: string;
  readonly stack?: string;
  readonly faultsUsed: number;
  readonly faultsMax: number;
}

/** Deterministic PRNG exposed to bots (replaces forbidden Math.random). */
export interface BotRng {
  /** Uniform float in [0, 1). */
  next(): number;
  /** Integer in [min, max] inclusive. */
  int(min: number, max: number): number;
  /** Pick a deterministic element from a non-empty array. */
  pick<T>(items: readonly T[]): T | undefined;
}

/** Deterministic math utilities exposed to bots. */
export interface BotMath {
  dist(a: Vec2, b: Vec2): number;
  distSq(a: Vec2, b: Vec2): number;
  angle(from: Vec2, to: Vec2): number;
  clamp(v: number, lo: number, hi: number): number;
  lerp(a: number, b: number, t: number): number;
  nearest<T extends Vec2>(from: Vec2, items: readonly T[]): T | undefined;
  inRange<T extends Vec2>(from: Vec2, items: readonly T[], radius: number): T[];
  centroid(items: readonly Vec2[]): Vec2 | null;
}

export interface PlayerInfo {
  readonly index: number;
  readonly team: number;
  readonly race: string;
  readonly minerals: number;
  readonly gas: number;
  readonly supplyUsed: number;
  readonly supplyMax: number;
  readonly mechanics: RaceMechanics;
  /** Counts of completed tech structures by short key (e.g. `{ lodge: 1, den: 2 }`). */
  readonly tech: Readonly<Record<string, number>>;
  /** Completed research ids (short keys). */
  readonly upgrades: readonly string[];
  /** Highest tech level unlocked by completed tech buildings (1 at start). */
  readonly techLevel: Tier;
  /** Your fallen heroes and their level: training one again costs 60% and it keeps the level. */
  readonly fallen: Readonly<Record<string, number>>;
  readonly startPos: Vec2;
}

/** Batch command issuer (in addition to methods on individual units/buildings). */
export interface BatchActions<R = RaceDef> {
  move(units: readonly (number | EntityRef)[], pos: Vec2, opts?: { queue?: boolean }): void;
  amove(units: readonly (number | EntityRef)[], pos: Vec2, opts?: { queue?: boolean }): void;
  attack(units: readonly (number | EntityRef)[], target: number | EntityRef, opts?: { queue?: boolean }): void;
  patrol(units: readonly (number | EntityRef)[], pos: Vec2, opts?: { queue?: boolean }): void;
  stop(units: readonly (number | EntityRef)[]): void;
  hold(units: readonly (number | EntityRef)[]): void;
  gather(workers: readonly (number | EntityRef)[], resource: number | EntityRef, opts?: { queue?: boolean }): void;
  returnCargo(workers: readonly (number | EntityRef)[], opts?: { queue?: boolean }): void;
  repair(workers: readonly (number | EntityRef)[], target: number | EntityRef, opts?: { queue?: boolean }): void;
  build(
    worker: number | EntityRef,
    building: IsGenericRace<R> extends true ? string : BotBuildingType<R>,
    tile: Vec2,
    opts?: { queue?: boolean },
  ): void;
  train(
    building: number | EntityRef,
    unit: IsGenericRace<R> extends true ? string : BotUnitType<R>,
  ): void;
  research(
    building: number | EntityRef,
    research: IsGenericRace<R> extends true ? string : BotResearchType<R>,
  ): void;
  morph(
    entity: number | EntityRef,
    to: IsGenericRace<R> extends true ? string : BotUnitType<R> | BotBuildingType<R>,
  ): void;
  cancel(building: number | EntityRef, slot?: number): void;
  rally(building: number | EntityRef, pos: Vec2, target?: number | EntityRef): void;
  cast(
    casters: number | EntityRef | readonly (number | EntityRef)[],
    ability: string,
    target?: number | Vec2 | EntityRef,
    opts?: { queue?: boolean },
  ): void;
  load(units: readonly (number | EntityRef)[], carrier: number | EntityRef, opts?: { queue?: boolean }): void;
  unload(carrier: number | EntityRef, pos?: Vec2, opts?: { queue?: boolean }): void;
  setAutocast(units: readonly (number | EntityRef)[], on: boolean): void;
  uproot(buildings: readonly (number | EntityRef)[]): void;
  root(walker: number | EntityRef, tile: Vec2, opts?: { queue?: boolean }): void;
  fell(units: readonly (number | EntityRef)[], tile: Vec2, opts?: { queue?: boolean }): void;
  surrender(): void;
}

/** Wire format of tile-space commands returned from the sandbox each step. */
export type BotWireCommand =
  | { c: 'move'; ids: number[]; x: number; y: number; q?: boolean }
  | { c: 'amove'; ids: number[]; x: number; y: number; q?: boolean }
  | { c: 'attack'; ids: number[]; t: number; q?: boolean }
  | { c: 'patrol'; ids: number[]; x: number; y: number; q?: boolean }
  | { c: 'stop'; ids: number[] }
  | { c: 'hold'; ids: number[] }
  | { c: 'gather'; ids: number[]; t: number; q?: boolean }
  | { c: 'return'; ids: number[]; q?: boolean }
  | { c: 'repair'; ids: number[]; t: number; q?: boolean }
  | { c: 'build'; ids: number[]; d: string; tx: number; ty: number; q?: boolean }
  | { c: 'train'; ids: number[]; d: string }
  | { c: 'research'; ids: number[]; r: string }
  | { c: 'morph'; ids: number[]; d: string }
  | { c: 'cancel'; id: number; slot: number }
  | { c: 'rally'; ids: number[]; x: number; y: number; t?: number }
  | { c: 'ability'; ids: number[]; a: string; x?: number; y?: number; t?: number; q?: boolean }
  | { c: 'autocast'; ids: number[]; on: boolean }
  | { c: 'load'; ids: number[]; t: number; q?: boolean }
  | { c: 'unload'; ids: number[]; x?: number; y?: number; q?: boolean }
  | { c: 'uproot'; ids: number[] }
  | { c: 'root'; id: number; tx: number; ty: number; q?: boolean }
  | { c: 'fell'; ids: number[]; tx: number; ty: number; q?: boolean }
  | { c: 'surrender' };

export interface BotContext<R = RaceDef> {
  readonly tick: number;
  /** Elapsed match time in seconds (`tick / 20`). */
  readonly time: number;
  /** Simulation ticks between `onStep` calls (default 4). */
  readonly stepInterval: number;
  readonly me: PlayerInfo;
  readonly units: readonly OwnedUnit<R>[];
  readonly buildings: readonly OwnedBuilding<R>[];
  /** Own eggs and cocoons (production: 'eggs'; empty otherwise). */
  readonly eggs: readonly EggView[];
  /** Currently visible enemy units and structures (strictly fog-of-war filtered), without the invulnerable ones. */
  readonly enemies: readonly EnemyView[];
  /** Visible creeps: wild camp guards. They pay minerals and experience, and sleep at night. */
  readonly wild: readonly EnemyView[];
  /** Fresh bodies you can see (only in matches where a race can raise them). */
  readonly corpses: readonly Vec2[];
  /** It is night: everyone sees 30% less far. */
  readonly night: boolean;
  /** Visible/explored mineral patches, geysers, and friendly refineries. */
  readonly resources: readonly ResourceView[];
  /** Active battlefield zones, delayed spell markers, reveals, and force-field walls. */
  readonly effects: readonly EffectView[];
  readonly map: MapView;
  readonly data: DataCatalog;
  /** Events that happened since the previous step. */
  readonly events: readonly BotEvent[];
  /** Structured SW8xxx rejections for any invalid commands from the previous step. */
  readonly lastErrors: readonly BotCommandError[];
  readonly act: BatchActions<R>;
  readonly rng: BotRng;
  readonly math: BotMath;
  /** Persistent per-match state object kept across `onStep` calls. */
  readonly memory: Record<string, unknown>;
}

/** The team colours a bot's avatar can wear. */
export const BOT_COLORS = ['red', 'blue', 'teal', 'purple', 'yellow', 'orange', 'green', 'pink'] as const;
export type BotColor = (typeof BOT_COLORS)[number];

/** Longest bot `desc` (characters): it must fit on one line of an Arena card. */
export const BOT_DESC_MAX = 48;

/** Arena rating every bot starts from. */
export const START_ELO = 1200;

/** A race-typed bot (`defineBot<typeof plants>`) must name that race; a race-agnostic one may omit it. */
type BotRace<R> = IsGenericRace<R> extends true
  ? {
      /** Target race id (e.g. 'bears'). Omit for a race-agnostic bot that plays any race. */
      race?: string;
      /** The unit drawn as its Arena avatar, as `race:unit` (e.g. 'bears:bruin'), SW6010. */
      avatar: `${string}:${string}`;
    }
  : {
      /** The race this bot plays: the id of the race in `defineBot<typeof race>`. */
      race: R extends { id: infer I extends string } ? I : string;
      /** A unit of the bot's race drawn as its Arena avatar (default: its first fighter), SW6010. */
      avatar?: BotUnitType<R>;
    };

export type BotDef<R = RaceDef> = BotRace<R> & BotBody<R>;

interface BotBody<R> {
  /** Slug id (1-40 lowercase letters, digits or single hyphens). */
  id: string;
  name: string;
  /** One-line pitch, at most `BOT_DESC_MAX` characters (checked by `slop check`, SW6009). */
  desc?: string;
  /** The team colour its avatar wears in the Arena (default: red). */
  color?: BotColor;
  /** Called once at match start (tick 0) before the first `onStep`. */
  onStart?: (ctx: BotContext<R>) => void;
  /** Called every `BOT_STEP_INTERVAL` ticks (5 Hz) to issue commands. */
  onStep: (ctx: BotContext<R>) => void;
}

/**
 * Define a Slop War bot. Pass `typeof myRace` as the type parameter for compile-time
 * per-unit ability and per-building train/research autocomplete, or omit it for a
 * race-agnostic bot that works with any race via `ctx.data`.
 */
export function defineBot<R = RaceDef>(def: BotDef<R>): BotDef<R> {
  return def;
}
