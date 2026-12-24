// The Slop War content contract. Everything a race, unit or building can be is described
// here. Costs are never written by content authors: the checker prices every unit from
// its stats, abilities and tier (see @slopwar/check), so a "god unit" is legal but expensive.
//
// Units of measure (same everywhere):
//   distances / ranges / radii: tiles        speeds: tiles per second
//   times / cooldowns / durations: seconds   percentages: 0..1 (0.3 = 30 %)

/** Tech tier. Tier 1 is available from the start; tiers 2 and 3 are unlocked by the
 * race's tech-level buildings, whose cost and build time are fixed by the engine. */
export type Tier = 1 | 2 | 3;

export type Attribute = 'light' | 'armored' | 'bio' | 'mech' | 'massive' | 'psionic';
/** What bonus damage can key on: a unit attribute, any building, or any unit an ability or hangar summoned. */
export type BonusTag = Attribute | 'structure' | 'summoned';
export type Bonus = Partial<Record<BonusTag, number>>;
export type TargetFilter = 'ground' | 'air' | 'both';
/** Collision size. 'massive' is tier 3 only. */
export type Size = 'small' | 'medium' | 'large' | 'massive';
/** Footprint of a building, in tiles: small 2x2, medium 3x3, large 5x5. */
export type Footprint = 'small' | 'medium' | 'large';

// ---------------------------------------------------------------------------
// Race mechanics: engine-provided rules a race picks from (each pick changes how the
// engine runs that race). New options are added by the engine, never by content.
// ---------------------------------------------------------------------------

export interface RaceMechanics {
  /** How workers make buildings.
   *  'construct': the worker stays until the building is finished (can repair).
   *  'crew': like 'construct', but up to 3 workers share a site; each one after the first adds 40 % speed.
   *  'summon': the worker starts it and is free immediately; it builds itself.
   *  'morph': the worker is consumed and becomes the building.
   *  What the worker gives up (its mining time, or itself) comes off the building's price. */
  build: 'construct' | 'crew' | 'summon' | 'morph';
  /** How units are produced.
   *  'queue': buildings train units one after another from a queue.
   *  'eggs': the townhall lays eggs over time; any egg can hatch into any unlocked unit. */
  production: 'queue' | 'eggs';
  /** Where buildings may be placed.
   *  'anywhere': any buildable ground.
   *  'field': inside the field of a building with `field` set (power-pylon style).
   *  'ground': on the race's own spreading ground (created by buildings with `spread`). */
  placement: 'anywhere' | 'field' | 'ground';
  /** How the race recovers health.
   *  'repair': workers repair mechanical units and buildings.
   *  'shields': units and buildings may have regenerating shields.
   *  'regenerate': everything slowly heals over time. */
  sustain: 'repair' | 'shields' | 'regenerate';
  /** How many heroes may be out at once (always one of each).
   *  'tech' (default): one per tech level.
   *  'free': all of them. */
  heroes?: 'tech' | 'free';
}

// ---------------------------------------------------------------------------
// Combat
// ---------------------------------------------------------------------------

export interface Weapon {
  name: string;
  /** Damage per hit, before armor. */
  damage: number;
  /** Hits per attack; armor applies to each hit. Default 1. */
  hits?: number;
  /** Seconds between attacks. */
  cooldown: number;
  /** Attack range in tiles. 1 or less is melee. */
  range: number;
  /** Can't hit targets closer than this (artillery). */
  minRange?: number;
  /** The attacker dies when it hits (suicide bomber). Priced as one burst, not damage over time. */
  suicide?: boolean;
  targets: TargetFilter;
  /** Extra damage per hit against an attribute, buildings or summoned units. */
  bonus?: Bonus;
  /** Damage also hits everything within `radius` of the target. */
  splash?: { radius: number; falloff?: 'none' | 'linear'; /** Also hurts own units. */ friendly?: boolean };
  /** Penetrates along a line from attacker to max `range`, hitting enemies within `width` tiles. */
  line?: { width: number };
  /** Cleaves or sprays a forward cone of `arc` degrees out to `range`. */
  cone?: { arc: number; /** Also hurts own units. */ friendly?: boolean };
  /** Chains to up to `count` additional enemies within `range` tiles; each jump multiplies damage by `decay` (default 0.7). */
  bounce?: { count: number; range: number; decay?: number };
  /** Each hit slows the target. */
  slow?: { amount: number; duration: number };
  /** Each hit applies a status effect to the primary target. */
  onHit?: { status: Status; duration: number };
  /** Fires while moving without stopping to turn and plant. */
  fireWhileMoving?: boolean;
  /** Minerals its owner gains for each attack that hits an enemy building. */
  loot?: number;
  /** Drawn projectile; omitted = instant hit (beam, bite, bullet). */
  projectile?: { speed: number; look: ProjectileLook };
  /** What its hits throw. Default: the race's `fx.hit`. */
  fx?: Fx;
}

/** `shell`, `spit`, `stone`, `axe` and `firepot` fly in an arc; the others fly straight. */
export type ProjectileLook =
  | 'bullet' | 'shell' | 'spit' | 'feather' | 'bubble' | 'spike' | 'orb' | 'beam' | 'pea' | 'firepea'
  | 'axe' | 'stone' | 'icicle' | 'leaf' | 'firepot' | 'spirit';

/** What an effect is made of: it decides the particles, how they move, and the mark they leave. */
export type FxMatter =
  | 'sparks' | 'splinters' | 'goo' | 'petals' | 'leaves' | 'feathers' | 'stars'
  | 'snow' | 'embers' | 'bones' | 'dust' | 'wax' | 'mist' | 'lightning' | 'pixels';
export interface Fx {
  matter: FxMatter;
  color: Color;
  /** Colour of its light. Default: `color`. */
  glow?: Color;
}
/** A race's effects. A weapon, ability or aura with its own `fx` wins over these. */
export interface RaceFx {
  hit?: Fx;
  cast?: Fx;
  death?: Fx;
  /** What its ground is made of (placement: 'ground'). */
  ground?: Fx;
}
/** How a zone looks: a glowing field on the ground, or balls of lightning circling its centre (best on a zone that follows a unit). */
export type ZoneLook = 'field' | 'sparks';

// ---------------------------------------------------------------------------
// Abilities: built from typed effect blocks. The checker prices each block, so
// abilities are part of the unit's cost. `U` = this race's unit ids (for summon).
// ---------------------------------------------------------------------------

export interface Status {
  /** Movement speed change, e.g. -0.5 = 50 % slower, 0.3 = 30 % faster. */
  speed?: number;
  /** Attack speed change, same convention. */
  attackSpeed?: number;
  /** Damage dealt change, same convention. */
  damage?: number;
  /** Flat armor change. */
  armor?: number;
  /** Cannot move. */
  root?: boolean;
  /** Cannot move, attack or cast. */
  stun?: boolean;
  /** Attack range becomes melee. */
  blind?: boolean;
  /** Hidden unless detected. */
  cloak?: boolean;
  /** Damage per second. */
  dot?: number;
  /** Healing per second. */
  hot?: number;
  /** The caster controls the target (channeled). Tier 3 only. */
  control?: boolean;
  /** Must attack the caster, ignoring orders. */
  taunt?: boolean;
  /** Heals for this share of the damage it deals. */
  leech?: number;
  /** Extra energy per second. */
  energy?: number;
}

export type Effect<U extends string = never> =
  | { kind: 'damage'; amount: number; bonus?: Bonus }
  | { kind: 'heal'; amount: number }
  /** Removes the statuses and barrier the target's own side gave it (on an enemy), or that enemies put on it (on an ally). */
  | { kind: 'dispel' }
  | { kind: 'barrier'; amount: number; duration: number }
  /** Negative `amount` drains energy; `damage` then hurts the target per point actually drained (Feedback). */
  | { kind: 'energy'; amount: number; damage?: number }
  /** Positive `amount` restores shields; negative strips them without touching health (EMP). */
  | { kind: 'shields'; amount: number }
  | { kind: 'status'; status: Status; duration: number }
  | { kind: 'area'; radius: number; affects: 'enemies' | 'allies' | 'all'; effect: Effect<U> }
  | { kind: 'cone'; radius: number; arc: number; affects: 'enemies' | 'allies' | 'all'; effect: Effect<U> }
  | { kind: 'line'; length: number; width: number; affects: 'enemies' | 'allies' | 'all'; effect: Effect<U> }
  /** Persistent ground zone that pulses `effect` every `every` seconds (default 0.5) for `duration` seconds. */
  | { kind: 'zone'; radius: number; duration: number; every?: number; affects: 'enemies' | 'allies' | 'all'; effect: Effect<U>; look?: ZoneLook }
  /** Temporary impassable ground barrier (Force Field) of `radius` tiles for `duration` seconds. Tier 2+. */
  | { kind: 'wall'; radius: number; duration: number }
  | { kind: 'delay'; seconds: number; effect: Effect<U> }
  | { kind: 'projectile'; speed: number; look: ProjectileLook; effect: Effect<U> }
  | { kind: 'channel'; duration: number; every: number; effect: Effect<U>; /** Breaks if the target gets farther than this. */ leash?: number }
  | { kind: 'sequence'; effects: readonly Effect<U>[] }
  /** `uses: 'corpses'` raises fresh bodies within 4 tiles instead: one unit per body, up to `count`. */
  | { kind: 'summon'; unit: U; count: number; duration?: number; uses?: 'corpses' }
  | { kind: 'pull'; distance: number }
  | { kind: 'push'; distance: number }
  | { kind: 'blink'; distance: number }
  | { kind: 'reveal'; radius: number; duration: number }
  /** Switch to one of the unit's `modes`, or back to its normal stats with 'base'. */
  | { kind: 'mode'; to: string };

export type AbilityTarget = 'self' | 'point' | 'unit' | 'ally' | 'enemy';

/** The hero levels that open something new. Effects follow the tiers: level 1 like tier 1, 3 like tier 2, 5 like tier 3. */
export type HeroStep = 1 | 3 | 5;

export interface Ability<U extends string = never, R extends string = never> {
  name: string;
  desc: string;
  target: AbilityTarget;
  /** Cast range in tiles (not needed for 'self'). */
  range?: number;
  energy?: number;
  cooldown?: number;
  /** Health the caster pays per cast (e.g. a stim). */
  hp?: number;
  /** Restrict what it may target or affect (e.g. heal 'bio' only, a stun that only hits air). */
  only?: { air?: boolean; ground?: boolean; attributes?: readonly Attribute[]; units?: boolean };
  effect: Effect<U>;
  /** Research that unlocks this ability. */
  research?: R;
  /** Hero level that opens it (heroes only). Default 1. */
  level?: HeroStep;
  /** Cast automatically when useful (heals, auras). */
  autocast?: boolean;
  /** What its cast, zone and hits are made of. Default: the race's `fx.cast`. */
  fx?: Fx;
}

/** Continuous status aura emitted around a unit or defense/utility building. Several sources of the same aura count once. */
export interface Aura {
  /** Radius in tiles. */
  radius: number;
  affects: 'allies' | 'enemies' | 'all';
  status: Status;
  only?: Ability['only'];
  /** Hero level that opens it (heroes only). Default 1. */
  level?: HeroStep;
  /** What it is made of. Default: the race's `fx.cast`. */
  fx?: Fx;
}

/** An alternate stat block the unit switches to with a `mode` effect (siege, burrow, land...).
 * Only the fields given change; everything else stays. */
export interface Mode {
  name: string;
  /** Seconds to switch. */
  switchTime: number;
  speed?: number;
  armor?: number;
  weapons?: readonly Weapon[];
  air?: boolean;
  /** Hidden (burrowed / submerged). */
  hidden?: boolean;
  /** Optional sprite override while in this mode (e.g. deployed siege artillery or folded wings). */
  art?: Sprite;
}

// ---------------------------------------------------------------------------
// Art & sound: data, drawn and synthesized by the engine (SVG-like conventions).
// Coordinates are normalized: for a unit, its collision circle is radius 1 and it faces +x (seen from above),
// or toward each of its 5 facings (view: '3/4');
// for a building, its footprint spans -1..1 in x and y and the art must stay inside it. A unit must stay within
// ART_LIMITS.reach for its size (after `scale`). y points down, like SVG/canvas.
// ---------------------------------------------------------------------------

export type Color = `#${string}`;
/** A literal colour, or one derived from the owning player's team colour. */
export type PaintColor = Color | 'team' | 'team-dark' | 'team-light';
/** Two or more colours, spread evenly from start to end. */
type Stops = readonly [PaintColor, PaintColor, ...PaintColor[]];
/** Linear or radial gradient in sprite space. */
export type GradientPaint =
  | { kind: 'linear'; from: readonly [number, number]; to: readonly [number, number]; stops: Stops }
  | { kind: 'radial'; x: number; y: number; r: number; stops: Stops };
export type Paint = PaintColor | GradientPaint;

interface PartBase {
  /** Name, so animations can move it. */
  part?: string;
  fill?: Paint;
  stroke?: Paint;
  /** Stroke width in unit space. */
  width?: number;
}
/** A quadratic (`cp1`, `to`) or cubic (`cp1`, `cp2`, `to`) Bezier curve segment. */
export interface CurveSegment {
  cp1: readonly [number, number];
  cp2?: readonly [number, number];
  to: readonly [number, number];
}
export type Shape =
  | (PartBase & { shape: 'circle'; x: number; y: number; r: number })
  | (PartBase & { shape: 'ellipse'; x: number; y: number; rx: number; ry: number; rotate?: number })
  /** x, y = top-left corner (like SVG); `rotate` turns it around its centre. */
  | (PartBase & { shape: 'rect'; x: number; y: number; w: number; h: number; round?: number; rotate?: number })
  | (PartBase & { shape: 'poly'; points: readonly (readonly [number, number])[] })
  | (PartBase & { shape: 'line'; from: readonly [number, number]; to: readonly [number, number] })
  | (PartBase & { shape: 'curve'; start: readonly [number, number]; segments: readonly CurveSegment[]; closed?: boolean });

export interface Keyframe {
  /** 0..1 position within the loop (or over the one-shot 'death' clip). */
  t: number;
  dx?: number;
  dy?: number;
  /** Degrees. */
  rotate?: number;
  scale?: number;
  /** Squash and stretch: 1.2 is taller and thinner, 0.8 is flat and wide. */
  stretch?: number;
  /** Opacity multiplier 0..1. */
  alpha?: number;
}
/** Motion eases smoothly through its keys; two keys alone move at an even pace. */
export interface Track {
  part: string;
  /** Seconds per loop (for 'death', total duration of this track). */
  period: number;
  keys: readonly Keyframe[];
}
export interface Clips {
  idle?: readonly Track[];
  move?: readonly Track[];
  attack?: readonly Track[];
  death?: readonly Track[];
}
/** Shapes and how they move. */
export interface Drawing {
  parts: readonly Shape[];
  /** Tracks per clip: idle, move, attack, and death (played once). */
  anim?: Clips;
}
interface Fit {
  /** Multiplies every coordinate and size (default 1): draw at any size, then fit it. */
  scale?: number;
}
/** Art that keeps one pose: a building or an emblem. */
export interface Picture extends Drawing, Fit {}
export interface TopSprite extends Picture {
  /** Quick look: 1 drawing seen from above, facing +x, which the game rotates to any heading. */
  view?: 'top';
}
/** Where a 3/4 drawing faces: s is toward the camera, n away from it. */
export type Facing = 's' | 'se' | 'e' | 'ne' | 'n';
/** One drawing per facing, each with the ground below and light from the top left. */
export type Facings = Readonly<Record<Facing, Drawing>>;
export interface ThreeQuarterSprite extends Fit {
  /** High-quality look: the classic RTS 3/4 view: 5 drawings (front, back, side and diagonals), mirrored to 8 facings. */
  view: '3/4';
  /** Mirrored to face sw, w and nw. Use the same part names in each so they move alike. */
  facings: Facings;
}
export type Sprite = TopSprite | ThreeQuarterSprite;

export interface Tone {
  wave: 'sine' | 'square' | 'saw' | 'triangle' | 'noise';
  /** Hz, or [start, end] for a sweep. Ignored for noise. */
  freq?: number | readonly [number, number];
  /** Seconds. */
  duration: number;
  delay?: number;
  attack?: number;
  /** 0..1 */
  gain?: number;
  filter?: { type: 'lowpass' | 'highpass' | 'bandpass'; freq: number };
}
/** One sound = up to 6 tones played together. */
export type Sound = readonly Tone[];

export interface Sounds {
  attack?: Sound;
  death?: Sound;
  /** Played when the unit is created or selected. */
  ready?: Sound;
  /** Per ability id. */
  ability?: Readonly<Record<string, Sound>>;
}

// ---------------------------------------------------------------------------
// Units, buildings, research, race. Type parameters tie references together:
//   U = unit ids, B = building ids, R = research ids of the same race.
// ---------------------------------------------------------------------------

export type GasShare = 'none' | 'low' | 'normal' | 'high' | 'only';

export interface UnitDef<U extends string = string, B extends string = string, R extends string = string> {
  name: string;
  desc: string;
  tier: Tier;
  /** Building that trains it. Eggs races omit it (every unit hatches at the townhall and is
   * unlocked by `requires`). Summon-only units omit it too: they cost no supply and are paid
   * for by the ability that summons them. */
  from?: B;
  /** Grows from another unit of the race instead of being trained (costs the difference). */
  morphFrom?: U;
  /** Grows from 2 to 4 units (any mix, repeats allowed) merging within 4 tiles of each other; pays the difference. */
  mergeFrom?: readonly U[];
  /** Buildings that must exist first. */
  requires?: readonly B[];
  supply: number;
  hp: number;
  armor: number;
  /** Only for races with `sustain: 'shields'`. */
  shields?: number;
  energy?: { max: number; start: number };
  speed: number;
  /** Vision radius in tiles. */
  sight: number;
  size: Size;
  air?: boolean;
  attributes: readonly Attribute[];
  weapons?: readonly Weapon[];
  abilities?: Readonly<Record<string, Ability<U, R>>>;
  modes?: Readonly<Record<string, Mode>>;
  /** Effect triggered at the unit's position when it dies. */
  onDeath?: Effect<U>;
  /** Can't be targeted, damaged or affected. Either a summon with a `duration` (e.g. a steerable blast whose `onDeath` fires when its
   * time runs out), or a flyer that only watches: no weapons, abilities, modes, aura, hangar or cargo. */
  invulnerable?: boolean;
  /** Continuous status aura around this unit. */
  aura?: Aura;
  /** Gains levels 1 to 6 from enemies that die near it: +10 % health and damage a level, and what `level` opens.
   * One of each at a time, 1 hero per tech level (see `RaceMechanics.heroes`). A fallen hero is trained again for 60 % of the price and keeps its level.
   * Heroes slowly heal by themselves. */
  hero?: boolean;
  /** Status it has while it is night (maps with a day and night cycle). Priced at half. */
  night?: Status;
  /** Its back is open: weapons that hit it from the rear third deal this much more (0.5 = +50 %). Lowers its price. */
  openBack?: number;
  /** Transport capacity in slots (small 1, medium 2, large 4). */
  cargo?: number;
  /** Carrier: grows up to `max` drones of the summon-only air unit `unit`, one every `build` seconds, for free.
   * The carrier itself can't attack (no weapons): its drones launch at enemies within `range` tiles, circle and
   * shoot them (drones with a melee weapon slash through them in passes instead), then fly back to dock. Lost drones regrow. Tier 2+. */
  hangar?: { unit: U; max: number; build: number; range: number };
  detector?: boolean;
  /** Permanently cloaked. */
  cloaked?: boolean;
  /** Gathers resources and builds. Exactly one worker per race. */
  worker?: boolean;
  /** Share of the price paid in gas. Default 'normal'. */
  gas?: GasShare;
  /** Maximum number alive at once (flagships). */
  limit?: number;
  art: Sprite;
  sound?: Sounds;
}

/** Building roles. Costs and build times of every role except 'defense' are fixed by the
 * engine so every race has the same economy; defenses are priced like units. */
export type BuildingRole = 'townhall' | 'supply' | 'gas' | 'production' | 'tech' | 'research' | 'defense' | 'utility';

export interface BuildingDef<U extends string = string, B extends string = string, R extends string = string> {
  name: string;
  desc: string;
  role: BuildingRole;
  footprint: Footprint;
  /** Tech level this building unlocks (role 'tech' only). Every race has exactly one
   * level-2 and one level-3 tech building; their cost and build time are fixed. */
  techLevel?: 2 | 3;
  /** Built by upgrading another building in place (e.g. townhall -> tech townhall). The upgraded
   * building keeps everything the old one did (a townhall upgrade still trains workers, lays
   * eggs and spreads ground), plus its own role. */
  upgradeOf?: B;
  requires?: readonly B[];
  /** For production: 'queue' races train units here; listed for documentation and checks. */
  trains?: readonly U[];
  hp: number;
  armor: number;
  shields?: number;
  weapons?: readonly Weapon[];
  /** Continuous status aura around this building ('defense' or 'utility' roles only). */
  aura?: Aura;
  detector?: boolean;
  /** Garrison slots (bunker): ground units inside shoot out with +1 range and can't be hit. */
  cargo?: number;
  /** Radius of the power field (placement: 'field'). */
  field?: number;
  /** Radius of the race's ground this building spreads (placement: 'ground'). */
  spread?: number;
  /** The unit it becomes when it pulls up its roots, to walk and root again anywhere it fits. That unit has no
   * `from`, uses 0 supply and may be worth at most 1.25 times the building's cost. */
  uproot?: U;
  /** Share of a defense building's price paid in gas (role 'defense' only). Default 'none'. */
  gas?: GasShare;
  art: Picture;
  sound?: Sounds;
}

export interface ResearchDef<U extends string = string, B extends string = string> {
  name: string;
  desc: string;
  /** Building that researches it. */
  at: B;
  /** Must match its tech gate: the highest tech level needed by `at`, `requires` and the unit.
   * Cost and time are fixed per tier (see RESEARCH_COST). */
  tier: Tier;
  requires?: readonly B[];
  /** What it improves. Stat gains are limited to 20 % of the unit's price. */
  unit: U;
  stats?: Partial<Pick<UnitDef, 'hp' | 'armor' | 'shields' | 'speed' | 'sight'>> & { range?: number };
  /** Makes an ability available (the ability must name this research in `research`). */
  unlocks?: string;
}

export interface RaceDef<U extends string = string, B extends string = string, R extends string = string> {
  id: string;
  name: string;
  desc: string;
  /** Inspiration, for docs (e.g. "industrious, mechanical, defensive"). */
  theme: string;
  /** The race's flag, drawn wherever the race is named (radius-1 space, centred). */
  emblem: Picture;
  /** Default look of its hits, casts, deaths and ground. */
  fx?: RaceFx;
  mechanics: RaceMechanics;
  worker: U;
  townhall: B;
  units: Readonly<Record<U, UnitDef<U, B, R>>>;
  buildings: Readonly<Record<B, BuildingDef<U, B, R>>>;
  research: Readonly<Record<R, ResearchDef<U, B>>>;
}
