// Derived unit statistics: research bonuses and status effects modify the base data.

import { HERO, heroGrowth, type Bonus, type Tier } from '@slopwar/api';
import type { Entity } from './entity.ts';
import type { Player } from './player.ts';
import type { Cost, EntityDef, WeaponDef } from './data/types.ts';
import { DEFS, family } from './data/index.ts';
import { TICK_RATE, TILE } from './constants.ts';

const NO_BONUS = { hp: 0, armor: 0, shields: 0, speed: 0, sight: 0, range: 0 };

/** Research bonuses of player p for a def (a unit's modes share its bonuses). */
export function bonusOf(p: Player | undefined, d: EntityDef): typeof NO_BONUS {
  return (p && p.bonus[family(d)]) || NO_BONUS;
}

export function maxHp(e: Entity, p: Player | undefined): number {
  return (e.def.hp + bonusOf(p, e.def).hp) * heroGrowth(e.level);
}

/** What unit `d` costs player p now: a fallen hero comes back cheaper and faster. */
export function priceFor(p: Player | undefined, d: EntityDef): { cost: Cost; time: number } {
  if (!p?.fallen[d.id]) return d;
  const k = HERO.revive;
  return { cost: { m: Math.round(d.cost.m * k), g: Math.round(d.cost.g * k) }, time: d.time * k };
}

/** Highest tech level p has standing (1 to 3). */
export function techLevelOf(p: Player): Tier {
  let level: Tier = 1;
  for (const id in p.tech) {
    const l = p.tech[id]! > 0 ? DEFS[id]?.techLevel : undefined;
    if (l === 3 || (l === 2 && level === 1)) level = l;
  }
  return level;
}

export function maxShields(e: Entity, p?: Player): number {
  if (!e.def.shields) return 0;
  return e.def.shields + bonusOf(p, e.def).shields;
}

export function armorOf(e: Entity, p: Player | undefined): number {
  return e.def.armor + bonusOf(p, e.def).armor + e.mArmor;
}

export function shieldArmorOf(_e: Entity, _p: Player | undefined): number {
  return 0;
}

export function sightOf(e: Entity, p: Player | undefined): number {
  return e.def.sight + bonusOf(p, e.def).sight;
}

/** Hidden right now (permanently cloaked, a hidden mode, or a cloak status)? */
export function isCloaked(e: Entity): boolean {
  return !!e.def.cloaked || e.cloakT > 0;
}

/** Movement speed in world px per tick (without terrain bonuses). */
export function baseSpeed(e: Entity, p: Player | undefined): number {
  if (e.rooted || e.stunned) return 0;
  let s = e.def.speed ?? 0;
  if (s <= 0) return 0;
  s += bonusOf(p, e.def).speed;
  s *= e.mSpeed;
  if (e.slowT > 0) s *= 1 - e.slowPct;
  return Math.max(0, (s * TILE) / TICK_RATE);
}

export function weaponRangePx(e: Entity, w: WeaponDef, p: Player | undefined): number {
  let r = w.range;
  if (!w.melee) r += bonusOf(p, e.def).range;
  if (e.blindT > 0 && !w.melee) r = Math.min(r, 1);
  return r * TILE;
}

/** Extra damage a bonus table adds against t: its attributes, plus 'summoned' for summons. */
export function bonusVs(bonus: Bonus | undefined, t: Entity): number {
  if (!bonus) return 0;
  let add = t.summoned ? (bonus.summoned ?? 0) : 0;
  for (const a of t.def.attrs) add += bonus[a] ?? 0;
  return add;
}

/** Damage per hit of weapon `w` (owned by player p) against target t. */
export function weaponDamage(_p: Player | undefined, w: WeaponDef, t: Entity): number {
  return w.dmg + bonusVs(w.bonus, t);
}

export function cooldownTicks(e: Entity, w: WeaponDef): number {
  const cd = (w.cd * TICK_RATE) / Math.max(0.2, e.mAtk);
  return Math.max(1, Math.round(cd));
}

export function canTarget(w: WeaponDef, t: Entity): boolean {
  if (t.def.invulnerable || (w.unitsOnly && t.isBuilding)) return false;
  if (w.targets === 'both') return true;
  return w.targets === 'air' ? t.air : !t.air;
}

/** Edge-to-edge distance between two entities (buildings use their footprint). */
export function edgeDist(a: Entity, b: Entity): number {
  if (b.isBuilding || b.isResource) {
    const dx = a.x < b.x0 ? b.x0 - a.x : a.x > b.x1 ? a.x - b.x1 : 0;
    const dy = a.y < b.y0 ? b.y0 - a.y : a.y > b.y1 ? a.y - b.y1 : 0;
    return Math.sqrt(dx * dx + dy * dy) - a.r;
  }
  if (a.isBuilding) {
    const dx = b.x < a.x0 ? a.x0 - b.x : b.x > a.x1 ? b.x - a.x1 : 0;
    const dy = b.y < a.y0 ? a.y0 - b.y : b.y > a.y1 ? b.y - a.y1 : 0;
    return Math.sqrt(dx * dx + dy * dy) - b.r;
  }
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy) - a.r - b.r;
}
