// Structural validation (SW1xxx). TypeScript catches most of this at compile time, but
// content is also loaded from untyped sources (JSON, an LLM's `any`, a stale build), so the
// checker re-validates everything at load time with messages that say exactly what to change.

import { ART_LIMITS, SOUND_LIMITS, UNIT_BOUNDS } from '@slopwar/api';
import type { Ability, Aura, Fx, FxMatter, HeroStep, ProjectileLook, RaceFx, BuildingDef, Clips, CurveSegment, Drawing, Facing, Keyframe, Mode, Picture, RaceDef, RaceMechanics, ResearchDef, Sounds, Status, ThreeQuarterSprite, Tone, TopSprite, Track, UnitDef, Weapon, ZoneLook } from '@slopwar/api';
import { Issues, suggest, type Path } from './issues.ts';

type Num = { t: 'number'; min?: number; max?: number; int?: boolean };
/** The race collections an id can point into. */
export type RefTo = 'units' | 'buildings' | 'research';
export const REF_NOUN: Record<RefTo, string> = { units: 'unit', buildings: 'building', research: 'research' };
/** `name` is the interface in @slopwar/api's types.ts that documents the fields. */
export type Obj = { t: 'object'; fields: Record<string, { spec: Spec; required?: boolean }>; name?: string };
export type Spec =
  | Num
  | { t: 'string'; nonEmpty?: boolean }
  /** The id of a unit, building or research of the same race. */
  | { t: 'ref'; to: RefTo }
  | { t: 'boolean' }
  | { t: 'enum'; values: readonly (string | number)[] }
  | { t: 'array'; of: Spec; min?: number; max?: number }
  | Obj
  | { t: 'record'; of: Spec }
  /** `default` is the variant of a value with no tag. */
  | { t: 'tagged'; tag: string; variants: Record<string, Obj>; name?: string; default?: string }
  | { t: 'tuple'; of: Spec[] }
  | { t: 'numOrPair'; min: number; max: number }
  | { t: 'paint' }
  | { t: 'color' }
  | { t: 'lazy'; get: () => Spec };

const num = (min?: number, max?: number, int = false): Num => ({ t: 'number', ...(min !== undefined && { min }), ...(max !== undefined && { max }), int });
const bound = (b: readonly [number, number]) => num(b[0], b[1]);
const str: Spec = { t: 'string', nonEmpty: true };
const bool: Spec = { t: 'boolean' };
const ref = (to: RefTo): Spec => ({ t: 'ref', to });
const en = (...values: (string | number)[]): Spec => ({ t: 'enum', values });
const arr = (of: Spec, min?: number, max?: number): Spec => ({ t: 'array', of, ...(min !== undefined && { min }), ...(max !== undefined && { max }) });
const obj = (fields: Record<string, Spec | [Spec, 'required']>): Obj => ({
  t: 'object',
  fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, Array.isArray(v) ? { spec: v[0], required: true } : { spec: v }])),
});
const req = (s: Spec): [Spec, 'required'] => [s, 'required'];
/** Every field of `T`, required ones wrapped in req(): the schema can't drift from types.ts without a compile error. */
type FieldsOf<T> = { [K in keyof T]-?: {} extends Pick<T, K> ? Spec : [Spec, 'required'] };
const shape = <T>(name: string, fields: FieldsOf<T>): Obj => ({ ...obj(fields as Record<string, Spec | [Spec, 'required']>), name });

const ATTR = ['light', 'armored', 'bio', 'mech', 'massive', 'psionic'];
const ZONE_LOOKS = Object.keys({ field: 1, sparks: 1 } satisfies Record<ZoneLook, 1>) as ZoneLook[];
const LOOKS = Object.keys({ bullet: 1, shell: 1, spit: 1, feather: 1, bubble: 1, spike: 1, orb: 1, beam: 1, pea: 1, firepea: 1, axe: 1, stone: 1, icicle: 1, leaf: 1, firepot: 1, spirit: 1 } satisfies Record<ProjectileLook, 1>);
const MATTERS = Object.keys({ sparks: 1, splinters: 1, goo: 1, petals: 1, leaves: 1, feathers: 1, stars: 1, snow: 1, embers: 1, bones: 1, dust: 1, wax: 1, mist: 1, lightning: 1, pixels: 1 } satisfies Record<FxMatter, 1>);
const LEVEL = en(...Object.values({ 1: 1, 3: 3, 5: 5 } satisfies { [L in HeroStep]: L }));
const B = UNIT_BOUNDS;

const bonus: Spec = obj(Object.fromEntries([...ATTR, 'structure', 'summoned'].map((a) => [a, num(0, 200)])));

export const STATUS = shape<Status>('Status', {
  speed: num(-0.9, 1), attackSpeed: num(-0.9, 1), damage: num(-0.9, 1), armor: num(-5, 5),
  root: bool, stun: bool, blind: bool, cloak: bool, dot: num(0, 100), hot: num(0, 100), control: bool, taunt: bool,
  leech: num(0, 1), energy: num(0, 10),
});

export const FX: Obj = shape<Fx>('Fx', { matter: req(en(...MATTERS)), color: req({ t: 'color' }), glow: { t: 'color' } });

export const WEAPON: Obj = shape<Weapon>('Weapon', {
  name: req(str),
  damage: req(bound(B.weaponDamage)),
  hits: num(B.weaponHits[0], B.weaponHits[1], true),
  cooldown: req(bound(B.weaponCooldown)),
  range: req(bound(B.weaponRange)),
  minRange: num(0.5, 8),
  suicide: bool,
  targets: req(en('ground', 'air', 'both')),
  bonus,
  splash: obj({ radius: req(bound(B.splashRadius)), falloff: en('none', 'linear'), friendly: bool }),
  line: obj({ width: req(num(0.2, 2.5)) }),
  cone: obj({ arc: req(num(15, 180)), friendly: bool }),
  bounce: obj({ count: req(num(1, 5, true)), range: req(num(1, 6)), decay: num(0.2, 1) }),
  slow: obj({ amount: req(num(0.05, 0.75)), duration: req(num(0.1, 10)) }),
  onHit: obj({ status: req(STATUS), duration: req(num(0.1, 15)) }),
  fireWhileMoving: bool,
  loot: num(1, 20, true),
  projectile: obj({ speed: req(num(1, 40)), look: req(en(...LOOKS)) }),
  fx: FX,
});

const dur = bound(B.effectDuration);
export const EFFECT: Spec = {
  t: 'tagged',
  tag: 'kind',
  name: 'Effect',
  variants: {
    damage: obj({ kind: req(str), amount: req(num(0, 500)), bonus }),
    dispel: obj({ kind: req(str) }),
    heal: obj({ kind: req(str), amount: req(num(1, 500)) }),
    barrier: obj({ kind: req(str), amount: req(num(1, 500)), duration: req(dur) }),
    energy: obj({ kind: req(str), amount: req(num(-200, 200)), damage: num(0.1, 3) }),
    shields: obj({ kind: req(str), amount: req(num(-500, 500)) }),
    status: obj({ kind: req(str), status: req(STATUS), duration: req(dur) }),
    area: obj({ kind: req(str), radius: req(bound(B.effectRadius)), affects: req(en('enemies', 'allies', 'all')), effect: req({ t: 'lazy', get: () => EFFECT }) }),
    cone: obj({ kind: req(str), radius: req(num(1, 10)), arc: req(num(15, 180)), affects: req(en('enemies', 'allies', 'all')), effect: req({ t: 'lazy', get: () => EFFECT }) }),
    line: obj({ kind: req(str), length: req(num(1, 12)), width: req(num(0.2, 3)), affects: req(en('enemies', 'allies', 'all')), effect: req({ t: 'lazy', get: () => EFFECT }) }),
    zone: obj({ kind: req(str), radius: req(bound(B.effectRadius)), duration: req(num(0.5, 30)), every: num(0.2, 5), affects: req(en('enemies', 'allies', 'all')), effect: req({ t: 'lazy', get: () => EFFECT }), look: en(...ZONE_LOOKS) }),
    wall: obj({ kind: req(str), radius: req(num(0.5, 2.5)), duration: req(num(1, 20)) }),
    delay: obj({ kind: req(str), seconds: req(num(0.1, 10)), effect: req({ t: 'lazy', get: () => EFFECT }) }),
    projectile: obj({ kind: req(str), speed: req(num(1, 40)), look: req(en(...LOOKS)), effect: req({ t: 'lazy', get: () => EFFECT }) }),
    channel: obj({ kind: req(str), duration: req(dur), every: req(num(0.1, 5)), effect: req({ t: 'lazy', get: () => EFFECT }), leash: num(1, 16) }),
    sequence: obj({ kind: req(str), effects: req(arr({ t: 'lazy', get: () => EFFECT }, 1, 6)) }),
    summon: obj({ kind: req(str), unit: req(ref('units')), count: req(num(1, 8, true)), duration: dur, uses: en('corpses') }),
    pull: obj({ kind: req(str), distance: req(num(0.5, 12)) }),
    push: obj({ kind: req(str), distance: req(num(0.5, 12)) }),
    blink: obj({ kind: req(str), distance: req(num(0.5, 14)) }),
    reveal: obj({ kind: req(str), radius: req(num(1, 14)), duration: req(dur) }),
    mode: obj({ kind: req(str), to: req(str) }),
  },
};

const ONLY = obj({ air: bool, ground: bool, attributes: arr(en(...ATTR), 1, 4), units: bool });

export const AURA: Obj = shape<Aura>('Aura', {
  radius: req(num(1, 10)),
  affects: req(en('allies', 'enemies', 'all')),
  status: req(STATUS),
  only: ONLY,
  level: LEVEL,
  fx: FX,
});

export const ABILITY: Obj = shape<Ability>('Ability', {
  name: req(str), desc: req(str),
  target: req(en('self', 'point', 'unit', 'ally', 'enemy')),
  range: bound(B.abilityRange), energy: bound(B.abilityEnergy), cooldown: bound(B.abilityCooldown),
  hp: num(1, 200),
  only: ONLY,
  effect: req(EFFECT), research: ref('research'), level: LEVEL, autocast: bool, fx: FX,
});

// Raw coordinates may be large (art can be drawn big and shrunk with `scale`); the real
// limit, the extent after scale, is checked in rules.ts (SW4002).
const coord = num(-16, 16);
const point: Spec = { t: 'tuple', of: [coord, coord] };
const partBase = { part: str, fill: { t: 'paint' } as Spec, stroke: { t: 'paint' } as Spec, width: num(0.01, 5) };
const withName = (name: string, variants: Record<string, Obj>): Record<string, Obj> => Object.fromEntries(Object.entries(variants).map(([k, o]) => [k, { ...o, name }]));
const CURVE_SEG = shape<CurveSegment>('CurveSegment', { cp1: req(point), cp2: point, to: req(point) });
const SHAPE: Spec = {
  t: 'tagged',
  tag: 'shape',
  name: 'Shape',
  variants: withName('PartBase', {
    circle: obj({ shape: req(str), ...partBase, x: req(coord), y: req(coord), r: req(num(0.01, 16)) }),
    ellipse: obj({ shape: req(str), ...partBase, x: req(coord), y: req(coord), rx: req(num(0.01, 16)), ry: req(num(0.01, 16)), rotate: num(-360, 360) }),
    rect: obj({ shape: req(str), ...partBase, x: req(coord), y: req(coord), w: req(num(0.01, 32)), h: req(num(0.01, 32)), round: num(0, 1), rotate: num(-360, 360) }),
    poly: obj({ shape: req(str), ...partBase, points: req(arr(point, 3, 24)) }),
    line: obj({ shape: req(str), ...partBase, from: req(point), to: req(point) }),
    curve: obj({ shape: req(str), ...partBase, start: req(point), segments: req(arr(CURVE_SEG, 1, 16)), closed: bool }),
  }),
};
const TRACK = shape<Track>('Track', {
  part: req(str), period: req(num(0.1, 10)),
  keys: req(arr(shape<Keyframe>('Keyframe', { t: req(num(0, 1)), dx: num(-0.5, 0.5), dy: num(-0.5, 0.5), rotate: num(-360, 360), scale: num(0.05, 2.5), stretch: num(0.4, 2.5), alpha: num(0, 1) }), 2, ART_LIMITS.keysPerTrack)),
});
const clips = arr(TRACK, 0, ART_LIMITS.tracksPerAnim);
export const CLIPS = Object.keys({ idle: 1, move: 1, attack: 1, death: 1 } satisfies Record<keyof Clips, 1>) as (keyof Clips)[];
const drawing = { parts: req(arr(SHAPE, 1, ART_LIMITS.parts)), anim: shape<Clips>('Clips', { idle: clips, move: clips, attack: clips, death: clips }) };
const scale = num(0.1, ART_LIMITS.reach.massive);
export const DRAWING: Obj = shape<Drawing>('Drawing', drawing);
export const PICTURE: Obj = shape<Picture>('Picture', { ...drawing, scale });
export const FACINGS = Object.keys({ s: 1, se: 1, e: 1, ne: 1, n: 1 } satisfies Record<Facing, 1>) as Facing[];
export const SPRITE: Spec = {
  t: 'tagged',
  tag: 'view',
  name: 'Sprite',
  default: 'top',
  variants: {
    top: shape<TopSprite>('TopSprite', { view: str, ...drawing, scale }),
    '3/4': shape<ThreeQuarterSprite>('ThreeQuarterSprite', { view: req(str), facings: req(obj(Object.fromEntries(FACINGS.map((f) => [f, req(DRAWING)])))), scale }),
  },
};

export const MODE: Obj = shape<Mode>('Mode', {
  name: req(str), switchTime: req(num(0, 10)), speed: bound(B.speed), armor: bound(B.armor),
  weapons: arr(WEAPON, 0, 3), air: bool, hidden: bool, art: SPRITE,
});
const TONE = shape<Tone>('Tone', {
  wave: req(en('sine', 'square', 'saw', 'triangle', 'noise')),
  freq: { t: 'numOrPair', min: SOUND_LIMITS.freq[0], max: SOUND_LIMITS.freq[1] },
  duration: req(num(0.01, SOUND_LIMITS.duration)), delay: num(0, 1.5), attack: num(0, 1), gain: num(0, 1),
  filter: obj({ type: req(en('lowpass', 'highpass', 'bandpass')), freq: req(num(20, 12000)) }),
});
const SOUND = arr(TONE, 1, SOUND_LIMITS.tones);
export const SOUNDS: Obj = shape<Sounds>('Sounds', { attack: SOUND, death: SOUND, ready: SOUND, ability: { t: 'record', of: SOUND } });

export const UNIT: Obj = shape<UnitDef>('UnitDef', {
  name: req(str), desc: req(str), tier: req(num(1, 3, true)),
  from: ref('buildings'), morphFrom: ref('units'), mergeFrom: arr(ref('units'), 2, 4), requires: arr(ref('buildings')),
  supply: req(num(0, 8)), hp: req(bound(B.hp)), armor: req(bound(B.armor)), shields: bound(B.shields),
  energy: obj({ max: req(bound(B.energyMax)), start: req(num(0, 250)) }),
  speed: req(bound(B.speed)), sight: req(bound(B.sight)),
  size: req(en('small', 'medium', 'large', 'massive')), air: bool,
  attributes: req(arr(en(...ATTR), 0, 4)),
  weapons: arr(WEAPON, 0, 3),
  abilities: { t: 'record', of: ABILITY },
  modes: { t: 'record', of: MODE },
  onDeath: EFFECT,
  invulnerable: bool,
  aura: AURA,
  hero: bool, night: STATUS, openBack: num(0.25, 1),
  cargo: num(B.cargo[0], B.cargo[1], true), detector: bool, cloaked: bool, worker: bool,
  hangar: obj({ unit: req(ref('units')), max: req(num(1, 8, true)), build: req(num(1, 60)), range: req(num(3, 12)) }),
  gas: en('none', 'low', 'normal', 'high', 'only'), limit: num(B.limit[0], B.limit[1], true),
  art: req(SPRITE), sound: SOUNDS,
});

export const BUILDING: Obj = shape<BuildingDef>('BuildingDef', {
  name: req(str), desc: req(str),
  role: req(en('townhall', 'supply', 'gas', 'production', 'tech', 'research', 'defense', 'utility')),
  footprint: req(en('small', 'medium', 'large')),
  techLevel: num(2, 3, true), upgradeOf: ref('buildings'), requires: arr(ref('buildings')), trains: arr(ref('units')),
  hp: req(num(1, 3000)), armor: req(bound(B.armor)), shields: bound(B.shields),
  weapons: arr(WEAPON, 0, 2), aura: AURA, detector: bool, cargo: num(1, 8, true), field: num(2, 10), spread: num(2, 14), uproot: ref('units'),
  gas: en('none', 'low', 'normal', 'high', 'only'),
  art: req(PICTURE), sound: SOUNDS,
});

export const RESEARCH: Obj = shape<ResearchDef>('ResearchDef', {
  name: req(str), desc: req(str), at: req(ref('buildings')), tier: req(num(1, 3, true)), requires: arr(ref('buildings')), unit: req(ref('units')),
  stats: obj({ hp: num(1, 300), armor: num(1, 3), shields: num(1, 200), speed: num(0.1, 2), sight: num(1, 4), range: num(0.5, 3) }),
  unlocks: str,
});

export const RACE: Obj = shape<RaceDef>('RaceDef', {
  id: req(str), name: req(str), desc: req(str), theme: req(str), emblem: req(PICTURE),
  fx: shape<RaceFx>('RaceFx', { hit: FX, cast: FX, death: FX, ground: FX }),
  mechanics: req(shape<RaceMechanics>('RaceMechanics', {
    build: req(en('construct', 'crew', 'summon', 'morph')),
    production: req(en('queue', 'eggs')),
    placement: req(en('anywhere', 'field', 'ground')),
    sustain: req(en('repair', 'shields', 'regenerate')),
    heroes: en('tech', 'free'),
  })),
  worker: req(ref('units')), townhall: req(ref('buildings')),
  // Members are validated individually (each has its own source location).
  units: req({ t: 'record', of: { t: 'lazy', get: () => ({ t: 'boolean' }) } }),
  buildings: req({ t: 'record', of: { t: 'lazy', get: () => ({ t: 'boolean' }) } }),
  research: req({ t: 'record', of: { t: 'lazy', get: () => ({ t: 'boolean' }) } }),
});

/** Common names from other games / LLM habits, mapped to ours (for "did you mean"). */
const ALIASES: Record<string, string> = {
  hitpoints: 'hp', health: 'hp', life: 'hp', maxhp: 'hp', hit_points: 'hp',
  shield: 'shields', mana: 'energy', movespeed: 'speed', movementspeed: 'speed', move_speed: 'speed',
  vision: 'sight', sightrange: 'sight', los: 'sight', defense: 'armor', armour: 'armor',
  food: 'supply', pop: 'supply', population: 'supply', weapon: 'weapons', attack: 'weapons', attacks: 'weapons',
  skills: 'abilities', spells: 'abilities', ability: 'abilities', spell: 'abilities', description: 'desc',
  producedby: 'from', trainedat: 'from', builtfrom: 'from', requirements: 'requires', prerequisites: 'requires',
  sprite: 'art', graphics: 'art', sounds: 'sound', sfx: 'sound', dmg: 'damage', attackrange: 'range',
  cd: 'cooldown', attackspeed: 'cooldown', target: 'targets', aoe: 'splash', radius: 'r', color: 'fill', colour: 'fill',
};
/** Fields LLMs often try to set that the engine computes. */
const COMPUTED: Record<string, string> = {
  cost: 'costs are computed from the unit\'s stats, weapons, abilities and tier (that is how balance works).',
  minerals: 'the mineral cost is computed from the unit\'s strength.',
  gas: 'is the gas share ("none" | "low" | "normal" | "high"), not an amount.',
  price: 'prices are computed from the unit\'s strength.',
  buildtime: 'build time is computed from the unit\'s price.',
  buildTime: 'build time is computed from the unit\'s price.',
  time: 'build time is computed from the unit\'s price.',
};

/** A choice as it is written in code. */
export const literal = (v: string | number): string => (typeof v === 'string' ? `'${v}'` : String(v));
const show = (v: unknown): string => {
  if (typeof v === 'string') return `'${v}'`;
  if (Array.isArray(v)) return 'an array';
  if (v === null) return 'null';
  return typeof v === 'object' ? 'an object' : `${typeof v} ${String(v)}`;
};
const expected = (s: Spec): string => {
  switch (s.t) {
    case 'number': return 'a number';
    case 'string': return 'a string';
    case 'ref': return `the id of a ${REF_NOUN[s.to]}`;
    case 'boolean': return 'true or false';
    case 'enum': return `one of ${s.values.map(literal).join(', ')}`;
    case 'array': case 'tuple': return 'an array';
    case 'numOrPair': return 'a number or [start, end]';
    case 'color': return "a colour like '#a0522d'";
    case 'paint': return "a colour like '#a0522d' or 'team' / 'team-dark' / 'team-light'";
    case 'lazy': return expected(s.get());
    case 'object': case 'record': case 'tagged': return 'an object';
    default: return s satisfies never;
  }
};

/**
 * Validate `value` against `spec`. `owner` is the definition object (for locations), `path`
 * is relative to it, `label` names the thing for messages ("unit 'chonk'").
 * Record members whose spec is the placeholder above are skipped (checked elsewhere).
 */
/** The variant `value` picks by its tag, or the default one when it has none. */
export function variantOf(spec: Extract<Spec, { t: 'tagged' }>, value: unknown): Obj | undefined {
  const tag = (value && typeof value === 'object' ? (value as Record<string, unknown>)[spec.tag] : undefined) ?? spec.default;
  return typeof tag === 'string' && Object.hasOwn(spec.variants, tag) ? spec.variants[tag] : undefined;
}

export function validate(value: unknown, spec: Spec, issues: Issues, owner: object, path: Path, label: string): void {
  const field = path.length ? path.map((p) => (typeof p === 'number' ? `[${p}]` : p)).join('.').replace(/\.\[/g, '[') : label;
  const at = `'${field}' in ${label}`;
  switch (spec.t) {
    case 'lazy':
      return validate(value, spec.get(), issues, owner, path, label);
    case 'number': {
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        return issues.error('SW1002', owner, path, `${at} must be a number, got ${show(value)}.`,
          typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value)) ? `Write ${Number(value)} without quotes.` : `Use a number${spec.min !== undefined ? ` between ${spec.min} and ${spec.max}` : ''}.`);
      }
      if (spec.int && !Number.isInteger(value)) return issues.error('SW1003', owner, path, `${at} must be a whole number, got ${value}.`, `Use ${Math.round(value)}.`);
      if ((spec.min !== undefined && value < spec.min) || (spec.max !== undefined && value > spec.max)) {
        const lim = value < (spec.min ?? -Infinity) ? spec.min! : spec.max!;
        return issues.error('SW1003', owner, path, `${at} is ${value}; allowed range is ${spec.min} to ${spec.max}.`, `Use ${lim} (the ${value < lim ? 'minimum' : 'maximum'}) or a value in range.`);
      }
      return;
    }
    case 'string':
    case 'ref':
      if (typeof value !== 'string') return issues.error('SW1002', owner, path, `${at} must be a string, got ${show(value)}.`, `Write it in quotes.`);
      if ((spec.t === 'ref' || spec.nonEmpty) && !value.trim()) return issues.error('SW1006', owner, path, `${at} must not be empty.`, `Write a short ${path.at(-1) === 'desc' ? 'description' : 'value'}.`);
      return;
    case 'boolean':
      if (typeof value !== 'boolean') return issues.error('SW1002', owner, path, `${at} must be true or false, got ${show(value)}.`);
      return;
    case 'enum':
      if (!spec.values.some((v) => v === value)) {
        return issues.error('SW1005', owner, path, `${at} is ${show(value)}, which isn't allowed.`, typeof value === 'string' ? suggest(value, spec.values.map(String), 'Allowed values') : `Use ${expected(spec)}.`);
      }
      return;
    case 'paint': {
      const isColor = (c: unknown) =>
        typeof c === 'string' && (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(c) || ['team', 'team-dark', 'team-light'].includes(c));
      if (isColor(value)) return;
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        const g = value as Record<string, unknown>;
        const checkStops = () => {
          if (!Array.isArray(g.stops) || g.stops.length !== 2) {
            issues.error('SW1002', owner, [...path, 'stops'], `'stops' in ${label} must be [startColour, endColour].`);
            return;
          }
          g.stops.forEach((s, i) => {
            if (!isColor(s)) issues.error('SW4003', owner, [...path, 'stops', i], `Gradient stop ${i} in ${label} is ${show(s)}, not a colour.`, `Use ${expected(spec)}.`);
          });
        };
        if (g.kind === 'linear') {
          validate(value, obj({ kind: req(str), from: req(point), to: req(point), stops: req(arr(str, 2, 2)) }), issues, owner, path, label);
          checkStops();
          return;
        }
        if (g.kind === 'radial') {
          validate(value, obj({ kind: req(str), x: req(coord), y: req(coord), r: req(num(0.01, 16)), stops: req(arr(str, 2, 2)) }), issues, owner, path, label);
          checkStops();
          return;
        }
      }
      return issues.error('SW4003', owner, path, `${at} is ${show(value)}, not a colour or gradient.`, `Use ${expected(spec)}, or linearGradient / radialGradient.`);
    }
    case 'color':
      if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) return;
      return issues.error('SW4003', owner, path, `${at} is ${show(value)}, not a colour.`, `Use ${expected(spec)}.`);
    case 'numOrPair':
      if (typeof value === 'number') return validate(value, num(spec.min, spec.max), issues, owner, path, label);
      if (Array.isArray(value) && value.length === 2) {
        value.forEach((v, i) => validate(v, num(spec.min, spec.max), issues, owner, [...path, i], label));
        return;
      }
      return issues.error('SW1002', owner, path, `${at} must be ${expected(spec)}, got ${show(value)}.`);
    case 'tuple':
      if (!Array.isArray(value) || value.length !== spec.of.length) {
        return issues.error('SW1002', owner, path, `${at} must be an array of ${spec.of.length} values, got ${show(value)}.`, `Write it as [x, y].`);
      }
      spec.of.forEach((s, i) => validate(value[i], s, issues, owner, [...path, i], label));
      return;
    case 'array':
      if (!Array.isArray(value)) return issues.error('SW1002', owner, path, `${at} must be an array, got ${show(value)}.`, `Wrap it in [ ].`);
      if (spec.min !== undefined && value.length < spec.min) return issues.error('SW1007', owner, path, `${at} needs at least ${spec.min} item${spec.min === 1 ? '' : 's'}, has ${value.length}.`);
      if (spec.max !== undefined && value.length > spec.max) return issues.error('SW1007', owner, path, `${at} has ${value.length} items; the maximum is ${spec.max}.`, `Remove ${value.length - spec.max}.`);
      value.forEach((v, i) => validate(v, spec.of, issues, owner, [...path, i], label));
      return;
    case 'record':
      if (!value || typeof value !== 'object' || Array.isArray(value)) return issues.error('SW1002', owner, path, `${at} must be an object, got ${show(value)}.`);
      for (const [k, v] of Object.entries(value)) {
        if (spec.of.t === 'lazy' && spec.of.get().t === 'boolean') continue;
        validate(v, spec.of, issues, owner, [...path, k], label);
      }
      return;
    case 'tagged': {
      if (!value || typeof value !== 'object') return issues.error('SW1002', owner, path, `${at} must be an object with '${spec.tag}', got ${show(value)}.`);
      const tagValue = (value as Record<string, unknown>)[spec.tag];
      const variant = variantOf(spec, value);
      if (!variant) {
        return issues.error('SW1005', owner, [...path, spec.tag], `${at} has ${spec.tag} ${show(tagValue)}, which isn't allowed.`,
          suggest(String(tagValue), Object.keys(spec.variants), `Allowed ${spec.tag} values`));
      }
      return validate(value, variant, issues, owner, path, label);
    }
    case 'object': {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return issues.error('SW1002', owner, path, `${at} must be an object, got ${show(value)}.`, `Write it as { ... }.`);
      const v = value as Record<string, unknown>;
      for (const [k, f] of Object.entries(spec.fields)) {
        if (v[k] === undefined) {
          if (f.required) issues.error('SW1001', owner, path, `${path.length ? at : label} is missing required field '${k}'.`, `Add ${k}: <${expected(f.spec)}>.`);
          continue;
        }
        validate(v[k], f.spec, issues, owner, [...path, k], label);
      }
      for (const k of Object.keys(v)) {
        if (k in spec.fields) continue;
        const where = `${path.length ? `'${field}' of ` : ''}${label}`;
        if (COMPUTED[k] && 'tier' in spec.fields) {
          issues.error('SW1008', owner, [...path, k], `'${k}' can't be set on ${where}: ${COMPUTED[k]}`, `Remove '${k}'. Run 'slop check --prices' to see the computed value.`);
          continue;
        }
        const alias = ALIASES[k.toLowerCase()];
        const fix = alias && alias in spec.fields ? `Did you mean '${alias}'?` : suggest(k, Object.keys(spec.fields), 'Known fields');
        issues.error('SW1004', owner, [...path, k], `Unknown field '${k}' in ${where}.`, fix);
      }
      return;
    }
  }
}

export interface RefAt {
  to: RefTo;
  id: unknown;
  path: Path;
}

/** Every id `value` points to, found from `spec`: what the checker resolves and the editor completes. */
export function refsIn(value: unknown, spec: Spec, path: Path = []): RefAt[] {
  if (value === undefined || value === null) return [];
  switch (spec.t) {
    case 'lazy':
      return refsIn(value, spec.get(), path);
    case 'ref':
      return [{ to: spec.to, id: value, path }];
    case 'array':
      return Array.isArray(value) ? value.flatMap((v, i) => refsIn(v, spec.of, [...path, i])) : [];
    case 'tuple':
      return Array.isArray(value) ? spec.of.flatMap((s, i) => refsIn(value[i], s, [...path, i])) : [];
    case 'object':
      return typeof value === 'object' ? Object.entries(spec.fields).flatMap(([k, f]) => refsIn((value as Record<string, unknown>)[k], f.spec, [...path, k])) : [];
    case 'record':
      return typeof value === 'object' ? Object.entries(value as object).flatMap(([k, v]) => refsIn(v, spec.of, [...path, k])) : [];
    case 'tagged': {
      const v = variantOf(spec, value);
      return v ? refsIn(value, v, path) : [];
    }
    default:
      return [];
  }
}
