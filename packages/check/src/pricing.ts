// Layer 1 of balance: price every unit from what it can do. Authors never write costs.
//
// Combat value follows Lanchester's square law: an army's fighting strength grows with
// (count^2 x hp x dps), so for equal-cost armies to be even, a unit's cost must grow with
// sqrt(effective hp x effective dps). Range, mobility, splash and abilities are multipliers
// or additions on top. Constants are provisional: layer 2 (measured prices from headless
// battles) will calibrate them against real fights.

import { HERO, TIER_LIMITS, heroGrowth } from '@slopwar/api';
import type { Aura, Effect, Mode, RaceDef, Status, UnitDef, Weapon, BuildingDef } from '@slopwar/api';

export const K = {
  combat: 1.7,
  /** Value per supply a unit may carry before SW3007 (scaled up by the tier premium). */
  valuePerSupply: 115,
  gasWeight: 1.5,
  fightSeconds: 30,
  /** Share of the casts a fight has room for that really happen and hit (from bot games). */
  castShare: 0.35,
  energyRegen: 0.7875,
  /** Share of the hits on a unit that land on its back. */
  backShare: 0.15,
  workerValue: 50,
  /** Seconds to train a worker. */
  workerTime: 12,
  /** Minerals a second a worker brings in, less what being able to repair is worth. */
  workerMining: 0.6,
} as const;

export interface Price {
  /** Value in mineral-equivalents, after the tier premium. For morphs: the cost of the morph only. */
  value: number;
  /** Full strength including what it morphed from (used for the supply budget). */
  full: number;
  minerals: number;
  gas: number;
  time: number;
  /** Breakdown for explanations: label -> value contribution (before premium). */
  parts: Record<string, number>;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const round5 = (v: number) => Math.max(0, Math.round(v / 5) * 5);

export function weaponDps(w: Weapon): number {
  if (w.suicide) return 0; // priced as a one-off burst instead
  const hits = w.hits ?? 1;
  const base = (w.damage * hits) / w.cooldown;
  const bonus = Object.values(w.bonus ?? {}).reduce((a, b) => a + (b ?? 0), 0);
  // Bonus damage only applies to some targets: count about a third of it.
  let dps = base + ((bonus * hits) / w.cooldown) * 0.35;
  dps *= aoeFactor(w);
  if (w.bounce) {
    const decay = w.bounce.decay ?? 0.7;
    let mult = 1;
    let cur = 1;
    for (let i = 0; i < w.bounce.count; i++) {
      cur *= decay;
      mult += cur * 0.65;
    }
    dps *= mult;
  }
  if (w.minRange) dps *= 0.85;
  if (w.slow) dps *= 1 + w.slow.amount * 0.5;
  if (w.onHit) dps += (statusValue(w.onHit.status, Math.min(w.onHit.duration, w.cooldown * 1.5)) / w.cooldown) * 0.6;
  if (w.fireWhileMoving) dps *= 1.2;
  if (w.targets === 'both') dps *= 1.25;
  if (w.targets === 'air') dps *= 0.85;
  return dps;
}

function aoeFactor(w: Weapon): number {
  if (w.splash) return 1 + 0.9 * w.splash.radius * (w.splash.falloff === 'linear' ? 0.6 : 1) * (w.splash.friendly ? 0.6 : 1);
  if (w.line) return 1 + 0.35 * Math.min(w.range, 8) * Math.max(0.4, w.line.width);
  if (w.cone) return 1 + 0.75 * (w.cone.arc / 90) * Math.min(2, Math.max(0.5, w.range / 3)) * (w.cone.friendly ? 0.65 : 1);
  return 1;
}

/** A suicide weapon's one hit, as a lump of value. */
function burstValue(w: Weapon): number {
  const bonus = Object.values(w.bonus ?? {}).reduce((a, b) => a + (b ?? 0), 0);
  return (w.damage + bonus * 0.35) * (w.hits ?? 1) * aoeFactor(w) * 0.6;
}

function rangeFactor(weapons: Weapon[]): number {
  if (!weapons.length) return 1;
  const r = Math.max(...weapons.map((w) => w.range));
  // bot games: melee arrives late and trades about half of what range 5 does, siege range even more
  return 0.75 + 0.195 * (clamp(r, 1, 3) - 1) + 0.07 * Math.max(0, r - 3) + 0.05 * Math.max(0, r - 6);
}

function mobility(speed: number, air: boolean): number {
  if (speed <= 0) return 0.7;
  return clamp(1 + 0.08 * (speed - 3), 0.75, 1.3) * (air ? 1.1 : 1);
}

/** `buffScale`: offensive buffs (damage / attack speed) are worth more on stronger units. */
function statusValue(s: Status, duration: number, buffScale = 1): number {
  const buff = (x: number | undefined) => ((x ?? 0) > 0 ? buffScale : 1) * Math.abs(x ?? 0);
  const perSec =
    Math.abs(s.speed ?? 0) * 6 + buff(s.attackSpeed) * 8 + buff(s.damage) * 8 +
    Math.abs(s.armor ?? 0) * 1.5 + (s.root ? 4 : 0) + (s.stun ? 9 : 0) + (s.blind ? 5 : 0) +
    (s.cloak ? 3 : 0) + (s.dot ?? 0) * 1 + (s.hot ?? 0) * 0.8 + (s.control ? 25 : 0) + (s.taunt ? 3 : 0) +
    buff(s.leech) * 8 + (s.energy ?? 0) * 1.5;
  return perSec * duration;
}

/** Value of one cast of an effect, in mineral-equivalents. `burstOf` is the part of a unit's
 * price that comes from its `onDeath`, which a timed summon always delivers. */
export function effectValue(e: Effect<string>, priceOf: (unit: string) => number, depth = 0, buffScale = 1, burstOf: (unit: string) => number = () => 0): number {
  if (depth > 8) return 0;
  const inner = (x: Effect<string>) => effectValue(x, priceOf, depth + 1, buffScale, burstOf);
  switch (e.kind) {
    case 'damage': {
      const bonus = Object.values(e.bonus ?? {}).reduce((a, b) => a + (b ?? 0), 0);
      return (e.amount + bonus * 0.35) * 0.9;
    }
    case 'heal': return e.amount * 0.7;
    case 'dispel': return 30;
    case 'barrier': return e.amount * 0.5;
    // Drained energy is often less than asked (half on average); Feedback damage scales with it.
    case 'energy': return Math.abs(e.amount) * 0.6 + (e.amount < 0 ? -e.amount * 0.5 * (e.damage ?? 0) * 0.9 : 0);
    case 'shields': return Math.abs(e.amount) * 0.5;
    case 'status': return statusValue(e.status, e.duration, buffScale);
    case 'area': return inner(e.effect) * (1 + e.radius * e.radius * 0.9) * (e.affects === 'all' ? 0.8 : 1);
    case 'cone': return inner(e.effect) * (1 + e.radius * e.radius * (e.arc / 360) * 1.4) * (e.affects === 'all' ? 0.8 : 1);
    case 'line': return inner(e.effect) * (1 + e.length * e.width * 0.45) * (e.affects === 'all' ? 0.8 : 1);
    case 'zone': {
      const pulses = Math.max(1, e.duration / (e.every ?? 0.5));
      return inner(e.effect) * Math.min(pulses, 12) * 0.55 * (1 + e.radius * e.radius * 0.7) * (e.affects === 'all' ? 0.8 : 1);
    }
    case 'wall': return e.radius * e.duration * 4.5;
    case 'delay': return inner(e.effect) * 0.85;
    case 'projectile': return inner(e.effect) * 0.95;
    case 'channel': return inner(e.effect) * Math.max(1, e.duration / e.every);
    case 'sequence': return e.effects.reduce((a, x) => a + inner(x), 0);
    case 'summon': {
      const each = priceOf(e.unit);
      const burst = e.duration ? Math.min(each, burstOf(e.unit)) : 0;
      return e.count * (burst + (each - burst) * (e.duration ? clamp(e.duration / 30, 0.15, 1) : 1)) * (e.uses === 'corpses' ? 0.6 : 1);
    }
    case 'pull':
    case 'push': return e.distance * 4;
    case 'blink': return e.distance * 3;
    case 'reveal': return e.radius * e.duration * 0.04;
    case 'mode': return 0; // the modes themselves are priced on the unit
  }
}

interface Stats {
  hp: number;
  armor: number;
  shields: number;
  speed: number;
  air: boolean;
  weapons: readonly Weapon[];
  openBack?: number;
}

function combatValue(s: Stats): number {
  const ehp = (s.hp + s.shields * 1.15) * (1 + 0.1 * s.armor) * (s.air ? 1.1 : 1) / (1 + K.backShare * (s.openBack ?? 0));
  const dps = s.weapons.reduce((a, w) => a + weaponDps(w), 0);
  const burst = s.weapons.reduce((a, w) => a + (w.suicide ? burstValue(w) : 0), 0);
  // A unit with no attack still has value as a meat shield / spell platform.
  const fight = (dps > 0 ? K.combat * Math.sqrt(ehp * dps) : ehp * 0.08) + burst;
  return fight * rangeFactor(s.weapons.filter((w) => !w.suicide)) * mobility(s.speed, s.air);
}

function withMode(base: Stats, m: Mode): Stats {
  return {
    ...base,
    speed: m.speed ?? base.speed,
    armor: m.armor ?? base.armor,
    air: m.air ?? base.air,
    weapons: m.weapons ?? base.weapons,
  };
}

function auraValue(a: Aura, buffScale = 1): number {
  return statusValue(a.status, K.fightSeconds * 0.45, buffScale) * (1 + a.radius * 0.35) * (a.only ? 0.75 : 1) * 0.5;
}

/** A status a unit only has at night, on maps that have one: half of what it would be worth all the time. */
function nightValue({ cloak, ...rest }: Status, combat: number, buffScale: number): number {
  return ((cloak ? cloakValue(combat) : 0) + statusValue(rest, K.fightSeconds * 0.2, buffScale)) * 0.5;
}
const cloakValue = (combat: number) => combat * 0.4 + 20;

/** A hero as the plain unit it is worth at `level`. */
function atLevel(u: UnitDef, level: number): UnitDef {
  const grow = heroGrowth(level);
  const open = (x: { level?: number }) => (x.level ?? 1) <= level;
  const stronger = (ws: readonly Weapon[]) => ws.map((w) => ({ ...w, damage: w.damage * grow }));
  return {
    ...u,
    hero: undefined,
    hp: u.hp * grow,
    weapons: stronger(u.weapons ?? []),
    modes: Object.fromEntries(Object.entries(u.modes ?? {}).map(([k, m]) => [k, m.weapons ? { ...m, weapons: stronger(m.weapons) } : m])),
    abilities: Object.fromEntries(Object.entries(u.abilities ?? {}).filter(([, a]) => open(a))),
    aura: u.aura && open(u.aura) ? u.aura : undefined,
  };
}

/** Price a unit. `priceOf` prices other units of the race (for summons and morphs). */
export function priceUnit(u: UnitDef, priceOf: (unit: string) => number, fullOf: (unit: string) => number = priceOf, burstOf?: (unit: string) => number): Price {
  if (u.worker) {
    return { value: K.workerValue, full: K.workerValue, minerals: K.workerValue, gas: 0, time: K.workerTime, parts: { worker: K.workerValue } };
  }
  if (u.hero) {
    const at = HERO.pricedAt.map((level) => priceUnit(atLevel(u, level), priceOf, fullOf, burstOf));
    const mean = (of: (p: Price) => number) => at.reduce((a, p) => a + of(p), 0) / at.length;
    const value = mean((p) => p.value);
    const price = split(value, u.gas ?? 'normal', u.tier);
    return { value, full: value, ...price, time: Math.min(price.time, HERO.trainTime), parts: Object.fromEntries(at.flatMap((p) => Object.keys(p.parts)).map((k) => [k, mean((p) => p.parts[k] ?? 0)])) };
  }
  const parts: Record<string, number> = {};
  const base: Stats = {
    hp: u.hp, armor: u.armor, shields: u.shields ?? 0, speed: u.speed, air: !!u.air, weapons: u.weapons ?? [], openBack: u.openBack,
  };
  // The best mode sets the combat price; switching between modes adds a little on top.
  const modes = Object.values(u.modes ?? {});
  const combat = Math.max(combatValue(base), ...modes.map((m) => combatValue(withMode(base, m))));
  parts.combat = combat;
  if (modes.length) parts.modes = 10 * modes.length + (modes.some((m) => m.hidden) ? combat * 0.15 : 0);

  // Offensive self/ally buffs scale with how hard the caster hits (a +40 % damage buff on a
  // gunship is worth more than on a scout).
  const buffScale = Math.max(1, combat / 60);
  for (const [id, a] of Object.entries(u.abilities ?? {})) {
    if (a.effect.kind === 'mode') continue; // switching modes is priced with the modes
    const cadence = Math.max(a.cooldown ?? 0, (a.energy ?? 0) / K.energyRegen, 1);
    const startUses = a.energy && u.energy ? Math.floor(u.energy.start / a.energy) : 0;
    const uses = clamp(K.fightSeconds / cadence + startUses, 0.5, 6);
    let v = effectValue(a.effect as Effect<string>, priceOf, 0, a.target === 'self' || a.target === 'ally' ? buffScale : 1, burstOf);
    if (a.only) v *= 0.75;
    v = Math.max(v * 0.25, v - (a.hp ?? 0) * 0.5);
    parts[`ability ${id}`] = v * uses * K.castShare;
  }
  if (u.onDeath) parts.onDeath = effectValue(u.onDeath as Effect<string>, priceOf, 0, 1, burstOf) * 0.75;
  if (u.aura) parts.aura = auraValue(u.aura, u.aura.affects !== 'enemies' ? buffScale : 1);
  if (u.detector) parts.detector = 25;
  if (u.cloaked) parts.cloak = cloakValue(combat);
  if (u.night) parts.night = nightValue(u.night, combat, buffScale);
  const loot = Math.max(0, ...(u.weapons ?? []).map((w) => (w.loot ?? 0) / w.cooldown));
  if (loot) parts.loot = loot * 10;
  if (u.invulnerable) parts.invulnerable = 15;
  if (u.cargo) parts.cargo = u.cargo * 10;
  // Drones soak fire while their carrier stays out of reach, and regrow for free: fast regrowth is worth a lot.
  if (u.hangar) parts.hangar = u.hangar.max * priceOf(u.hangar.unit) * (0.8 + 0.05 * u.hangar.range) * (1 + 4 / u.hangar.build);
  if (u.sight > 8) parts.sight = (u.sight - 8) * 3;
  if (u.energy) parts.energy = u.energy.max * 0.1;
  if (u.limit) parts.flagship = 0; // limited units may be strong; price is still the price

  const raw = Object.values(parts).reduce((a, b) => a + b, 0);
  const premium = TIER_LIMITS[u.tier]?.premium ?? 0;
  const full = Math.max(20, raw / (1 + premium));
  let value = full;
  const sources = u.mergeFrom ?? (u.morphFrom ? [u.morphFrom] : []);
  if (sources.length) {
    // Evolutions and merges pay the difference to what they grow from (at least 10).
    const from = sources.reduce((a, s) => a + fullOf(s), 0);
    parts[`${u.mergeFrom ? 'merge' : 'morph'} from ${sources.join(' + ')}`] = -from * (1 + premium);
    value = Math.max(10, full - from);
  }
  return { value, full, ...split(value, u.gas ?? 'normal', u.tier), parts };
}

export function priceDefense(b: BuildingDef): Price {
  const combat = combatValue({ hp: b.hp, armor: b.armor, shields: b.shields ?? 0, speed: 0, air: false, weapons: b.weapons ?? [] });
  const parts: Record<string, number> = { combat };
  if (b.aura) parts.aura = auraValue(b.aura, 1);
  if (b.detector) parts.detector = 25;
  if (b.cargo) parts.garrison = b.cargo * 12;
  const value = Math.max(75, Object.values(parts).reduce((a, x) => a + x, 0));
  return { value, full: value, ...split(value, b.gas ?? 'none', 1), parts };
}

function split(value: number, gas: NonNullable<UnitDef['gas']>, tier: number): Omit<Price, 'value' | 'full' | 'parts'> {
  const share = { none: 0, low: 0.15, normal: [0, 0.3, 0.35, 0.4][tier] ?? 0.3, high: 0.55, only: 1 }[gas];
  const minerals = round5(value * (1 - share));
  const gasAmt = round5((value * share) / K.gasWeight);
  return { minerals, gas: gasAmt, time: Math.round(clamp(value / 7 + 10, 12, 90)) };
}

/** Price every unit of a race, resolving summons and morphs (cycles price as 0). */
export function priceRace(race: Pick<RaceDef, 'units'>): Map<string, Price> {
  const prices = new Map<string, Price>();
  const visiting = new Set<string>();
  const get = (id: string): Price | undefined => {
    const known = prices.get(id);
    if (known) return known;
    const u = race.units[id];
    if (!u || visiting.has(id)) return undefined;
    visiting.add(id);
    const burst = (x: string) => {
      const q = get(x);
      const raw = q ? Object.values(q.parts).reduce((a, b) => a + Math.max(0, b), 0) : 0;
      return q && raw > 0 ? (q.full * Math.max(0, q.parts.onDeath ?? 0)) / raw : 0;
    };
    const p = priceUnit(u, (x) => get(x)?.full ?? 0, (x) => get(x)?.full ?? 0, burst);
    visiting.delete(id);
    prices.set(id, p);
    return p;
  };
  for (const id of Object.keys(race.units)) get(id);
  return prices;
}
