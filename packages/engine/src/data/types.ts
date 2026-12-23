// Engine-side definitions. These are built from Slop War race data (see adapter.ts); the
// simulation only ever reads these, never the authoring types directly.

import type {
  Ability, Aura, Bonus, BuildingRole, Effect, Fx, ProjectileLook, RaceFx, RaceDef as SlopRace, RaceMechanics, Sounds, Sprite, Status,
} from '@slopwar/api';

/** A race id (any registered race). */
export type RaceId = string;
export type Attr = 'light' | 'armored' | 'bio' | 'mech' | 'massive' | 'structure' | 'psionic';
export type TargetFilter = 'ground' | 'air' | 'both';
export type DefKind = 'unit' | 'building' | 'mineral' | 'geyser' | 'cub' | 'cocoon';

export interface Cost {
  m: number;
  g: number;
}

export interface SplashDef {
  /** radii in tiles, inner to outer */
  r: number[];
  /** damage fraction for each ring */
  pct: number[];
  /** also damages the attacker's own/allied units */
  friendly?: boolean;
}

export interface WeaponDef {
  name: string;
  dmg: number;
  /** hits per attack, armor applies to each (e.g. 8x2) */
  hits?: number;
  /** bonus damage against attributes */
  bonus?: Bonus;
  /** seconds between attacks */
  cd: number;
  /** tiles, edge-to-edge */
  range: number;
  minRange?: number;
  targets: TargetFilter;
  /** projectile visual; undefined = instant hit */
  proj?: ProjectileLook;
  /** projectile speed in tiles per second */
  projSpeed?: number;
  splash?: SplashDef;
  /** bounce to additional targets */
  bounce?: { n: number; falloff: number; range: number };
  melee?: boolean;
  slow?: { pct: number; dur: number };
  /** the attacker dies when it attacks */
  suicide?: boolean;
  /** can't attack structures */
  unitsOnly?: boolean;
  /** hits everything along a line of this half-width in tiles */
  line?: number;
  /** hits everything in a forward cone of `halfRad` radians */
  cone?: { halfRad: number; friendly?: boolean };
  /** status applied to primary target on each hit */
  onHit?: { status: Status; dur: number };
  /** can fire without stopping movement */
  fireWhileMoving?: boolean;
  /** minerals gained per attack that hits an enemy building */
  loot?: number;
  /** carrier: firing launches its docked drones at the target instead of dealing damage */
  launch?: boolean;
  fx: Fx;
}

export interface EntityDef {
  /** engine id, unique across races: `${race}:${key}` (modes: `${race}:${key}@${mode}`) */
  id: string;
  /** id inside its race (unit / building id in the race data) */
  key: string;
  name: string;
  race: RaceId | 'neutral';
  kind: DefKind;
  desc: string;
  cost: Cost;
  /** build / train time in seconds */
  time: number;
  supply?: number;
  provides?: number;
  hp: number;
  shields?: number;
  armor: number;
  energy?: number;
  startEnergy?: number;
  /** tiles per second */
  speed?: number;
  /** collision radius in world px (units) */
  radius?: number;
  /** footprint in tiles (buildings & resources) */
  size?: [number, number];
  air?: boolean;
  /** sight range in tiles */
  sight: number;
  attrs: Attr[];
  weapons?: WeaponDef[];
  /** engine ability ids (see ABILITY_DEFS) */
  abilities?: string[];
  /** units this building trains (for egg layers: units its eggs can hatch into) */
  produces?: string[];
  researches?: string[];
  /** building upgrades available (townhall -> tech townhall) */
  morphs?: string[];
  /** unit evolutions available */
  unitMorphs?: string[];
  /** tech requirements: building ids that must exist (completed) */
  requires?: string[];
  /** counts as these building ids for requirements (an upgraded building counts as what it came from) */
  counts?: string[];
  worker?: boolean;
  depot?: boolean;
  refinery?: boolean;
  townHall?: boolean;
  /** detection radius in tiles */
  detector?: number;
  cloaked?: boolean;
  powerRadius?: number;
  needsPower?: boolean;
  combRadius?: number;
  needsComb?: boolean;
  spawnsCubs?: boolean;
  /** units created per production */
  count?: number;
  /** hp regenerated per second (in addition to race regen) */
  regen?: number;
  /** transports & bunkers: cargo capacity in slots */
  cargo?: number;
  /** carrier: drone unit id, how many it holds, seconds to grow one, leash in tiles */
  hangar?: { unit: string; max: number; build: number; range: number };
  /** cargo slots this unit takes up (unset: can't be carried) */
  cargoSize?: number;
  /** only biological units may enter (bunker) */
  cargoBio?: boolean;
  /** research needed before this unit can carry cargo */
  cargoReq?: string;
  /** units inside fire out of this structure with this much bonus range (tiles) */
  bunker?: number;
  /** evolution source */
  morphFrom?: string;
  /** units that merge into this one */
  mergeFrom?: string[];
  /** can't be targeted, damaged or affected */
  invulnerable?: boolean;
  /** alternate mode of this unit id */
  base?: string;
  /** mode name (for modes) */
  modeName?: string;
  /** other units walk over it */
  burrowed?: boolean;
  /** only the turret layer aims */
  turret?: boolean;
  /** timed life in seconds */
  lifetime?: number;
  /** energy per second while in this mode, back to `base` at 0 */
  drain?: number;
  /** target priority for auto-acquire (higher = preferred) */
  priority?: number;
  /** cannot be selected/attacked directly (internal) */
  hidden?: boolean;
  /** build menu page: 1 = basic, 2 = advanced */
  buildPage?: 1 | 2;
  /** sort order within menus */
  order?: number;
  /** tech tier (units, research gates) */
  tier?: number;
  /** building role (buildings) */
  role?: BuildingRole;
  /** tech level unlocked (tech buildings) */
  techLevel?: number;
  /** max alive at once */
  limit?: number;
  /** gains levels; at most one per tech level */
  hero?: boolean;
  /** status it has at night */
  night?: Status;
  /** extra share of damage from weapons that hit it from behind */
  openBack?: number;
  /** building: the unit it walks as */
  uproot?: string;
  /** can be trained/hatched (false: summon-only or evolution-only) */
  trainable?: boolean;
  /** art & sound data */
  sprite?: Sprite;
  sound?: Sounds;
  /** effect triggered when this unit dies */
  onDeath?: Effect<string>;
  /** continuous status aura around this entity */
  aura?: Aura & { fx: Fx };
}

export interface ResearchDef {
  id: string;
  key: string;
  name: string;
  race: RaceId;
  desc: string;
  /** one entry per level */
  costs: Cost[];
  times: number[];
  /** extra building requirements per level */
  reqs?: string[][];
  tier: number;
  /** unit def id it improves (its modes are improved too) */
  unit: string;
  stats?: { hp?: number; armor?: number; shields?: number; speed?: number; sight?: number; range?: number };
  /** engine ability id it unlocks */
  unlocks?: string;
  icon: string;
}

export type AbilityTarget = 'none' | 'point' | 'unit' | 'ally' | 'own-building' | 'enemy';

export interface AbilityDef {
  /** engine id: `${unitDefId}#${key}` (generic commands use plain ids) */
  id: string;
  key: string;
  name: string;
  desc: string;
  target: AbilityTarget;
  energy?: number;
  hpCost?: number;
  cooldown?: number; // seconds
  range?: number; // tiles (cast range)
  /** largest area radius in the effect (tiles), for targeting UI and AI */
  radius?: number;
  duration?: number; // seconds
  requires?: string; // research id
  /** hero level that opens it */
  level?: number;
  /** building tech requirements */
  needs?: string[];
  autocast?: boolean;
  icon: string;
  /** passive abilities are listed for info only */
  passive?: boolean;
  /** switch to def `to` over `time` seconds */
  mode?: { to: string; time: number };
  /** the effect this ability runs (data-driven abilities) */
  effect?: Effect<string>;
  only?: Ability['only'];
  /** race id that owns it */
  race?: RaceId;
  fx: Fx;
}

/** A registered race: the Slop War data plus what the engine derived from it. */
export interface RaceDef {
  id: RaceId;
  name: string;
  desc: string;
  mechanics: RaceMechanics;
  fx: Required<RaceFx>;
  worker: string;
  townHall: string;
  /** supply building def id */
  supplyUnit: string;
  refinery: string;
  /** egg / cocoon def ids (production: 'eggs') */
  egg?: string;
  cocoon?: string;
  color: string;
  /** has an ability that uses up bodies */
  raises: boolean;
  /** the source data */
  data: SlopRace;
  /** `owner/id@version` when it came from a user branch */
  ref?: string;
}
