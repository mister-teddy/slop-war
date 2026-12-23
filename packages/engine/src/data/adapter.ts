// Builds the engine's definitions from a Slop War race (`RaceDef` from @slopwar/api).
// Costs come from the checker's point-buy pricing (units, defenses) and the engine-fixed
// tables in @slopwar/api (every other building role, tech levels, research). Nothing about
// a particular race is hard-coded here: mechanics are read from `race.mechanics`.

import { BUILDING_COST, RESEARCH_COST, TECH_COST } from '@slopwar/api';
import type {
  Ability, BuildingDef, Effect, Footprint, Fx, Mode, RaceFx, RaceDef as SlopRace, Size, Sprite, UnitDef, Weapon,
} from '@slopwar/api';
// Imported by path: the checker's index pulls in the TypeScript compiler, pricing doesn't.
import { K, priceDefense, priceRace, type Price } from '../../../check/src/pricing.ts';
import { PI } from '../math.ts';
import type { AbilityDef, Attr, EntityDef, RaceDef, ResearchDef, WeaponDef } from './types.ts';

/** What a building takes from its worker comes off the price: the mining it misses, or itself and the mining until the next one is trained. */
function workerShare(build: SlopRace['mechanics']['build'], time: number): number {
  if (build === 'summon') return 0;
  const morph = build === 'morph';
  return Math.round(((morph ? K.workerTime : time) * K.workerMining) / 5) * 5 + (morph ? K.workerValue : 0);
}

export interface AdaptedRace {
  race: RaceDef;
  defs: EntityDef[];
  research: ResearchDef[];
  abilities: AbilityDef[];
}

/** Collision radius in world px per unit size. */
export const SIZE_RADIUS: Record<Size, number> = { small: 7, medium: 11, large: 16, massive: 24 };
/** Cargo slots per unit size (massive units can't be carried). */
const SIZE_CARGO: Partial<Record<Size, number>> = { small: 1, medium: 2, large: 4 };
const FOOTPRINT: Record<Footprint, [number, number]> = { small: [2, 2], medium: [3, 3], large: [5, 5] };

const PALETTE = ['#c58a4e', '#8fd3ff', '#e3a92b', '#9be37a', '#d77bd1', '#e86b5a', '#7aa8e3', '#d9d36a'];

export const unitId = (race: string, key: string) => `${race}:${key}`;
export const modeId = (race: string, key: string, mode: string) => `${race}:${key}@${mode}`;
export const abilityId = (defId: string, key: string) => `${defId}#${key}`;

const FX: Required<RaceFx> = {
  hit: { matter: 'sparks', color: '#ffdc78', glow: '#ff9a3c' },
  cast: { matter: 'stars', color: '#bfe4ff', glow: '#6fb4ff' },
  death: { matter: 'dust', color: '#8a7a68' },
  ground: { matter: 'goo', color: '#a8731d', glow: '#e9b545' },
};
export const raceFx = (fx: RaceFx | undefined): Required<RaceFx> => ({ ...FX, ...fx });

function convertWeapon(w: Weapon, fx: Fx): WeaponDef {
  const melee = w.range <= 1 && !w.projectile;
  const out: WeaponDef = {
    name: w.name,
    dmg: w.damage,
    cd: w.cooldown,
    range: w.range,
    targets: w.targets,
    fx: w.fx ?? fx,
  };
  if (w.hits && w.hits > 1) out.hits = w.hits;
  if (w.bonus) out.bonus = { ...w.bonus } as Partial<Record<Attr, number>>;
  if (w.minRange) out.minRange = w.minRange;
  if (w.projectile) {
    out.proj = w.projectile.look;
    out.projSpeed = w.projectile.speed;
  }
  if (melee) out.melee = true;
  if (w.splash) {
    const R = w.splash.radius;
    out.splash = w.splash.falloff === 'linear' ? { r: [R / 3, (2 * R) / 3, R], pct: [1, 0.6, 0.3] } : { r: [R], pct: [1] };
    if (w.splash.friendly) out.splash.friendly = true;
  }
  if (w.slow) out.slow = { pct: w.slow.amount, dur: w.slow.duration };
  if (w.line) out.line = w.line.width / 2;
  if (w.cone) out.cone = { halfRad: ((w.cone.arc / 2) * PI) / 180, ...(w.cone.friendly ? { friendly: true } : {}) };
  if (w.bounce) out.bounce = { n: w.bounce.count, falloff: 1 / (w.bounce.decay ?? 0.7), range: w.bounce.range };
  if (w.onHit) out.onHit = { status: w.onHit.status, dur: w.onHit.duration };
  if (w.fireWhileMoving) out.fireWhileMoving = true;
  if (w.suicide) out.suicide = true;
  if (w.loot) out.loot = w.loot;
  return out;
}

/** Largest area radius and longest duration inside an effect tree (for UI and AI). */
export function effectExtent(e: Effect<string>, depth = 0): { radius: number; duration: number } {
  if (depth > 8) return { radius: 0, duration: 0 };
  const sub = (x: Effect<string>) => effectExtent(x, depth + 1);
  switch (e.kind) {
    case 'area':
    case 'cone': {
      const s = sub(e.effect);
      return { radius: Math.max(e.radius, s.radius), duration: s.duration };
    }
    case 'line': {
      const s = sub(e.effect);
      return { radius: Math.max(e.width / 2, s.radius), duration: s.duration };
    }
    case 'zone': {
      const s = sub(e.effect);
      return { radius: Math.max(e.radius, s.radius), duration: Math.max(e.duration, s.duration) };
    }
    case 'wall':
      return { radius: e.radius, duration: e.duration };
    case 'status':
    case 'barrier':
      return { radius: 0, duration: e.duration };
    case 'reveal':
      return { radius: e.radius, duration: e.duration };
    case 'delay': {
      const s = sub(e.effect);
      return { radius: s.radius, duration: s.duration + e.seconds };
    }
    case 'projectile':
      return sub(e.effect);
    case 'channel': {
      const s = sub(e.effect);
      return { radius: s.radius, duration: Math.max(e.duration, s.duration) };
    }
    case 'sequence': {
      let r = 0;
      let d = 0;
      for (const x of e.effects) {
        const s = sub(x);
        r = Math.max(r, s.radius);
        d = Math.max(d, s.duration);
      }
      return { radius: r, duration: d };
    }
    case 'summon':
      return { radius: 0, duration: e.duration ?? 0 };
    default:
      return { radius: 0, duration: 0 };
  }
}

/** Every unit id a race's abilities can summon, and whether any of them needs bodies. */
function summonTargets(race: SlopRace): { summoned: Set<string>; raises: boolean } {
  const out = new Set<string>();
  let raises = false;
  const walk = (e: Effect<string>, depth = 0): void => {
    if (depth > 8) return;
    switch (e.kind) {
      case 'summon':
        out.add(e.unit);
        if (e.uses === 'corpses') raises = true;
        break;
      case 'area':
      case 'cone':
      case 'line':
      case 'zone':
      case 'delay':
      case 'projectile':
      case 'channel':
        walk(e.effect, depth + 1);
        break;
      case 'sequence':
        for (const x of e.effects) walk(x, depth + 1);
        break;
    }
  };
  for (const u of Object.values(race.units) as UnitDef[]) {
    for (const a of Object.values(u.abilities ?? {})) walk(a.effect as Effect<string>);
    if (u.onDeath) walk(u.onDeath as Effect<string>);
  }
  return { summoned: out, raises };
}

const modeChanges = (m: Mode) =>
  m.speed !== undefined || m.armor !== undefined || m.weapons !== undefined || m.air !== undefined || !!m.hidden || !!m.art;

function colorFor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length]!;
}

function eggSprite(): Sprite {
  return {
    parts: [
      { shape: 'ellipse', x: 0, y: 0.1, rx: 0.8, ry: 1, fill: '#f4ecd8', stroke: '#8a7a5a', width: 0.08 },
      { shape: 'circle', x: -0.25, y: -0.2, r: 0.18, fill: 'team' },
      { shape: 'circle', x: 0.3, y: 0.35, r: 0.14, fill: 'team-dark' },
    ],
    anim: { idle: [{ part: 'egg', period: 1.5, keys: [{ t: 0, rotate: -4 }, { t: 0.5, rotate: 4 }, { t: 1, rotate: -4 }] }] },
  };
}

function cocoonSprite(): Sprite {
  return {
    parts: [
      { part: 'egg', shape: 'ellipse', x: 0, y: 0, rx: 1, ry: 1.2, fill: '#e8dcc0', stroke: 'team-dark', width: 0.1 },
      { part: 'egg', shape: 'line', from: [-0.6, -0.3], to: [0.6, 0.1], stroke: '#9a8a6a', width: 0.08 },
      { part: 'egg', shape: 'line', from: [-0.5, 0.4], to: [0.5, 0.6], stroke: '#9a8a6a', width: 0.08 },
      { shape: 'circle', x: 0, y: -0.2, r: 0.25, fill: 'team' },
    ],
    anim: { idle: [{ part: 'egg', period: 1.2, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.06 }, { t: 1, scale: 1 }] }] },
  };
}

/** Turn unit data into engine defs and abilities. `trainable`: can a building make this one? */
function adaptUnits(R: string, units: Record<string, UnitDef>, prices: Map<string, Price>, fx: Required<RaceFx>, shields: boolean, trainable: (k: string, u: UnitDef) => boolean): { defs: EntityDef[]; abilities: AbilityDef[] } {
  const defs: EntityDef[] = [];
  const abilities: AbilityDef[] = [];
  const uid = (k: string) => unitId(R, k);
  const weapon = (w: Weapon) => convertWeapon(w, fx.hit);
  const uDefs = new Map<string, EntityDef>();
  Object.entries(units).forEach(([k, u], idx) => {
    const price = prices.get(k);
    const id = uid(k);
    const canTrain = trainable(k, u);
    const summonOnly = !canTrain && !u.morphFrom && !u.mergeFrom;
    const d: EntityDef = {
      id, key: k, name: u.name, race: R, kind: 'unit', desc: u.desc,
      cost: { m: price?.minerals ?? 50, g: price?.gas ?? 0 },
      time: price?.time ?? 20,
      supply: summonOnly ? 0 : u.supply,
      hp: u.hp, armor: u.armor, speed: u.speed, radius: SIZE_RADIUS[u.size] ?? 10,
      sight: u.sight, attrs: [...u.attributes] as Attr[],
      tier: u.tier, trainable: canTrain, order: idx,
      sprite: u.art,
    };
    if (u.sound) d.sound = u.sound;
    if (u.air) d.air = true;
    if (u.shields && shields) d.shields = u.shields;
    if (u.energy) {
      d.energy = u.energy.max;
      d.startEnergy = u.energy.start;
    }
    if (u.weapons?.length) {
      d.weapons = u.weapons.map(weapon);
      if (d.weapons.some((w) => w.fireWhileMoving)) d.turret = true;
    }
    if (u.onDeath) d.onDeath = u.onDeath as Effect<string>;
    if (u.aura) d.aura = { fx: fx.cast, ...u.aura };
    if (u.requires?.length) d.requires = u.requires.map(uid);
    if (u.worker) d.worker = true;
    if (u.detector) d.detector = u.sight;
    if (u.cloaked) d.cloaked = true;
    if (u.limit) d.limit = u.limit;
    if (u.hero) d.hero = true;
    if (u.night) d.night = u.night;
    if (u.openBack) d.openBack = u.openBack;
    if (u.cargo && u.air) d.cargo = u.cargo;
    if (!u.air && SIZE_CARGO[u.size]) d.cargoSize = SIZE_CARGO[u.size];
    if (u.morphFrom) d.morphFrom = uid(u.morphFrom);
    if (u.mergeFrom) d.mergeFrom = u.mergeFrom.map(uid);
    if (u.invulnerable) d.invulnerable = true;
    const drone = u.hangar && units[u.hangar.unit];
    if (u.hangar && drone?.weapons?.length) {
      d.hangar = { unit: uid(u.hangar.unit), max: u.hangar.max, build: u.hangar.build, range: u.hangar.range };
      const reach = new Set(drone.weapons.map((w) => w.targets));
      const targets = reach.has('both') || (reach.has('air') && reach.has('ground')) ? 'both' : reach.has('air') ? 'air' : 'ground';
      d.weapons = [{ ...weapon(drone.weapons[0]!), range: u.hangar.range, targets, cd: 0.5, launch: true }];
    }
    uDefs.set(k, d);
  });
  // evolutions
  for (const [k, u] of Object.entries(units)) {
    for (const from of new Set(u.mergeFrom ?? (u.morphFrom ? [u.morphFrom] : []))) {
      const src = uDefs.get(from);
      if (src) (src.unitMorphs ??= []).push(uid(k));
    }
  }
  // abilities and modes
  for (const [k, u] of Object.entries(units)) {
    const base = uDefs.get(k)!;
    const modeDefs = new Map<string, EntityDef>();
    for (const [mk, m] of Object.entries(u.modes ?? {})) {
      if (!modeChanges(m)) continue; // a mode that changes nothing is the base form
      const md: EntityDef = {
        ...base,
        id: modeId(R, k, mk), name: `${u.name} (${m.name})`, base: base.id, modeName: m.name,
        speed: m.speed ?? base.speed, armor: m.armor ?? base.armor,
        trainable: false, order: (base.order ?? 0) + 0.5,
      };
      delete md.unitMorphs;
      if (m.air !== undefined) md.air = m.air;
      if (m.art) md.sprite = m.art;
      if (m.weapons) {
        md.weapons = m.weapons.map(weapon);
        if (md.weapons.some((w) => w.fireWhileMoving)) md.turret = true;
      }
      if (m.hidden) {
        md.cloaked = true;
        if (!md.air) md.burrowed = true;
      }
      if (md.air) delete md.cargoSize;
      modeDefs.set(mk, md);
    }
    const abIds: string[] = [];
    for (const [ak, a] of Object.entries(u.abilities ?? {}) as [string, Ability<string, string>][]) {
      const eff = a.effect as Effect<string>;
      const ext = effectExtent(eff);
      const ab: AbilityDef = {
        id: abilityId(base.id, ak), key: ak, name: a.name, desc: a.desc,
        target: a.target === 'self' ? 'none' : a.target,
        icon: ak, effect: eff, race: R, fx: a.fx ?? fx.cast,
      };
      if (a.energy) ab.energy = a.energy;
      if (a.cooldown) ab.cooldown = a.cooldown;
      if (a.hp) ab.hpCost = a.hp;
      if (a.range !== undefined) ab.range = a.range;
      if (ext.radius) ab.radius = ext.radius;
      if (ext.duration) ab.duration = ext.duration;
      if (a.research) ab.requires = unitId(R, a.research);
      if (a.level) ab.level = a.level;
      if (a.autocast) ab.autocast = true;
      if (a.only) ab.only = a.only;
      if (eff.kind === 'mode') {
        const target = eff.to === 'base' ? undefined : modeDefs.get(eff.to);
        const m = eff.to === 'base' ? undefined : u.modes?.[eff.to];
        const longest = Math.max(1, ...Object.values(u.modes ?? {}).map((x) => x.switchTime));
        ab.mode = { to: target ? target.id : base.id, time: m?.switchTime ?? longest };
      }
      abilities.push(ab);
      abIds.push(ab.id);
    }
    if (abIds.length) {
      base.abilities = abIds;
      for (const md of modeDefs.values()) md.abilities = abIds;
    }
    defs.push(base);
    for (const md of modeDefs.values()) defs.push(md);
  }
  return { defs, abilities };
}

/** Creeps: units no race owns and nothing trains. */
export function adaptCreeps(units: Record<string, UnitDef>): { defs: EntityDef[]; abilities: AbilityDef[] } {
  return adaptUnits('neutral', units, priceRace({ units }), raceFx(undefined), false, () => false);
}

export function adaptRace(data: SlopRace): AdaptedRace {
  const R = data.id;
  const mech = data.mechanics;
  const eggs = mech.production === 'eggs';
  const prices = priceRace(data);
  const units = data.units as Record<string, UnitDef>;
  const buildings = data.buildings as Record<string, BuildingDef>;
  const research = data.research as Record<string, NonNullable<SlopRace['research'][string]>>;
  const { summoned, raises } = summonTargets(data);
  const uid = (k: string) => unitId(R, k);
  const fx = raceFx(data.fx);
  const weapon = (w: Weapon) => convertWeapon(w, fx.hit);
  const defs: EntityDef[] = [];
  const researchDefs: ResearchDef[] = [];

  // ------------------------------------------------------------------ buildings
  const bKeys = Object.keys(buildings);
  // tech tier of a building = highest tech level in its requirement chain
  const tierMemo = new Map<string, number>();
  const bTier = (k: string, seen = new Set<string>()): number => {
    const known = tierMemo.get(k);
    if (known !== undefined) return known;
    const b = buildings[k];
    if (!b || seen.has(k)) return 1;
    seen.add(k);
    let t = b.techLevel ?? 1;
    for (const r of b.requires ?? []) t = Math.max(t, bTier(r, seen));
    if (b.upgradeOf) t = Math.max(t, bTier(b.upgradeOf, seen));
    tierMemo.set(k, t);
    return t;
  };
  const ancestors = (k: string): string[] => {
    const out: string[] = [];
    let cur = buildings[k]?.upgradeOf;
    while (cur && !out.includes(cur) && buildings[cur]) {
      out.push(cur);
      cur = buildings[cur]!.upgradeOf;
    }
    return out;
  };
  const trainable = (k: string, u: UnitDef): boolean => {
    if (u.morphFrom || u.mergeFrom) return false;
    if (u.worker) return true;
    if (eggs) return !!u.from || !summoned.has(k);
    return !!u.from && !!buildings[u.from];
  };
  const townhallKey = data.townhall as string;
  const uKeys = Object.keys(units);
  const producesOf = (k: string): string[] => {
    const b = buildings[k]!;
    if (eggs) {
      if (b.role !== 'townhall' && k !== townhallKey) return [];
      return uKeys.filter((u) => trainable(u, units[u]!)).map(uid);
    }
    const set = new Set<string>();
    for (const u of b.trains ?? []) if (units[u] && trainable(u, units[u]!) && (units[u]!.from === k || units[u]!.worker)) set.add(u);
    for (const u of uKeys) if (units[u]!.from === k && trainable(u, units[u]!)) set.add(u);
    return [...set].map(uid);
  };

  // process ancestors first so upgrades can inherit
  const order = [...bKeys].sort((a, b) => ancestors(a).length - ancestors(b).length);
  const bDefs = new Map<string, EntityDef>();
  for (const k of order) {
    const b = buildings[k]!;
    let cost: { m: number; g: number };
    let time: number;
    if (b.role === 'defense') {
      const p = priceDefense(b);
      cost = { m: p.minerals, g: p.gas };
      time = p.time;
    } else if (b.role === 'tech') {
      const c = TECH_COST[(b.techLevel ?? 2) as 2 | 3] ?? TECH_COST[2];
      cost = { m: c.minerals, g: c.gas };
      time = c.time;
    } else {
      const c = BUILDING_COST[b.role];
      cost = { m: c.minerals, g: c.gas };
      time = c.time;
    }
    if (!b.upgradeOf) cost.m = Math.max(0, cost.m - workerShare(mech.build, time));
    const isGas = b.role === 'gas';
    const isHall = b.role === 'townhall';
    const attrs: Attr[] = ['armored', 'structure'];
    attrs.push(mech.sustain === 'repair' ? 'mech' : 'bio');
    const d: EntityDef = {
      id: uid(k), key: k, name: b.name, race: R, kind: 'building', desc: b.desc,
      cost, time, size: isGas ? [3, 3] : [...FOOTPRINT[b.footprint]] as [number, number],
      hp: b.hp, armor: b.armor, attrs,
      sight: isHall ? 12 : b.role === 'defense' ? 11 : 9,
      role: b.role,
      order: bKeys.indexOf(k),
      buildPage: bTier(k) <= 1 ? 1 : 2,
      sprite: b.art,
    };
    if (b.sound) d.sound = b.sound;
    if (b.shields && mech.sustain === 'shields') d.shields = b.shields;
    if (b.weapons?.length) d.weapons = b.weapons.map(weapon);
    if (b.aura) d.aura = { fx: fx.cast, ...b.aura };
    if (b.detector) d.detector = 11;
    if (b.cargo) {
      d.cargo = b.cargo;
      d.bunker = 1;
    }
    if (b.techLevel) d.techLevel = b.techLevel;
    if (isHall) {
      d.townHall = true;
      d.depot = true;
      d.provides = BUILDING_COST.townhall.supply ?? 15;
      if (eggs) d.spawnsCubs = true;
    }
    if (b.role === 'supply') d.provides = BUILDING_COST.supply.supply ?? 8;
    if (isGas) d.refinery = true;
    if (b.requires?.length) d.requires = b.requires.map(uid);
    if (b.uproot) d.uproot = uid(b.uproot);
    const prod = producesOf(k);
    if (prod.length) d.produces = prod;
    if (mech.placement === 'field' && b.field) d.powerRadius = b.field;
    if (mech.placement === 'ground' && b.spread) d.combRadius = b.spread;
    if (mech.placement === 'field' && !isHall && !isGas && b.role !== 'supply' && !b.upgradeOf) d.needsPower = true;
    if (mech.placement === 'ground' && !isHall && !isGas && !b.upgradeOf) d.needsComb = true;
    if (b.upgradeOf && bDefs.get(b.upgradeOf)) {
      // an upgrade keeps everything the old building did, plus its own role
      const old = bDefs.get(b.upgradeOf)!;
      d.counts = ancestors(k).map(uid);
      d.produces = [...new Set([...(old.produces ?? []), ...(d.produces ?? [])])];
      if (!d.produces.length) delete d.produces;
      for (const f of ['townHall', 'depot', 'spawnsCubs', 'refinery'] as const) if (old[f]) d[f] = true;
      d.provides = Math.max(old.provides ?? 0, d.provides ?? 0) || undefined;
      if (old.combRadius) d.combRadius = Math.max(old.combRadius, d.combRadius ?? 0);
      if (old.powerRadius) d.powerRadius = Math.max(old.powerRadius, d.powerRadius ?? 0);
      if (old.detector && !d.detector) d.detector = old.detector;
      if (old.weapons && !d.weapons) d.weapons = old.weapons;
      if (old.aura && !d.aura) d.aura = old.aura;
      if (old.uproot && !d.uproot) d.uproot = old.uproot;
      if (old.cargo && !d.cargo) {
        d.cargo = old.cargo;
        d.bunker = old.bunker;
      }
      if (old.townHall) d.sight = Math.max(d.sight, old.sight);
      old.morphs = [...(old.morphs ?? []), d.id];
      delete d.buildPage; // built by upgrading, never placed
    }
    if (d.provides === undefined) delete d.provides;
    bDefs.set(k, d);
  }
  // research lists (an upgraded building keeps its ancestors' research)
  for (const [rk, r] of Object.entries(research)) {
    const at = bDefs.get(r.at as string);
    if (at) (at.researches ??= []).push(unitId(R, rk));
  }
  for (const k of order) {
    const d = bDefs.get(k)!;
    for (const a of ancestors(k)) {
      const old = bDefs.get(a);
      if (old?.researches) d.researches = [...new Set([...(old.researches ?? []), ...(d.researches ?? [])])];
    }
  }
  for (const k of bKeys) defs.push(bDefs.get(k)!);

  const u = adaptUnits(R, units, prices, fx, mech.sustain === 'shields', trainable);
  defs.push(...u.defs);

  // ------------------------------------------------------------------ research
  for (const [rk, r] of Object.entries(research)) {
    const c = RESEARCH_COST[r.tier] ?? RESEARCH_COST[1];
    const rd: ResearchDef = {
      id: unitId(R, rk), key: rk, name: r.name, race: R, desc: r.desc,
      costs: [{ m: c.minerals, g: c.gas }], times: [c.time], tier: r.tier,
      unit: uid(r.unit as string), icon: 'research',
    };
    if (r.requires?.length) rd.reqs = [r.requires.map((x) => uid(x as string))];
    if (r.stats) rd.stats = { ...r.stats };
    if (r.unlocks) rd.unlocks = abilityId(uid(r.unit as string), r.unlocks);
    researchDefs.push(rd);
  }

  // ------------------------------------------------------------------ eggs
  let egg: string | undefined;
  let cocoon: string | undefined;
  if (eggs) {
    egg = uid('$egg');
    cocoon = uid('$cocoon');
    defs.push({
      id: egg, key: '$egg', name: 'Egg', race: R, kind: 'cub', desc: 'Laid by the townhall. Can hatch into any unlocked unit.',
      cost: { m: 0, g: 0 }, time: 0, supply: 0, hp: 25, armor: 10, speed: 0.6, radius: 4, sight: 5, attrs: ['light', 'bio'],
      priority: 2, sprite: eggSprite(),
    });
    defs.push({
      id: cocoon, key: '$cocoon', name: 'Hatching Egg', race: R, kind: 'cocoon', desc: 'An egg hatching into a new unit.',
      cost: { m: 0, g: 0 }, time: 0, supply: 0, hp: 200, armor: 10, speed: 0, radius: 8, sight: 5, attrs: ['bio'],
      priority: 3, sprite: cocoonSprite(),
    });
  }

  const supply = bKeys.find((k) => buildings[k]!.role === 'supply' && (mech.placement !== 'field' || buildings[k]!.field)) ??
    bKeys.find((k) => buildings[k]!.role === 'supply');
  const gas = bKeys.find((k) => buildings[k]!.role === 'gas');
  const race: RaceDef = {
    id: R, name: data.name, desc: data.desc, mechanics: { ...mech }, fx,
    worker: uid(data.worker as string), townHall: uid(townhallKey),
    supplyUnit: supply ? uid(supply) : '', refinery: gas ? uid(gas) : '',
    color: colorFor(R), raises, data,
  };
  if (egg) race.egg = egg;
  if (cocoon) race.cocoon = cocoon;
  return { race, defs, research: researchDefs, abilities: u.abilities };
}
