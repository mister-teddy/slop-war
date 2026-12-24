// Abilities: a deterministic executor for Slop War effect blocks (damage, heal, barrier,
// energy, status, area, delay, projectile, channel, sequence, summon, pull, push, blink,
// reveal, mode). Nothing here knows any particular ability: everything comes from data.

import { heroGrowth, type Effect, type Status } from '@slopwar/api';
import { TICK_RATE, TILE } from '../constants.ts';
import { ABILITY_DEFS, DEFS, raceFxOf } from '../data/index.ts';
import type { AbilityDef, Attr } from '../data/types.ts';
import type { Entity, StatusInst } from '../entity.ts';
import type { Game } from '../game.ts';
import { clearanceFor } from '../grid.ts';
import { PI, datan2, dcos, dist, dsin, wrapAngle } from '../math.ts';
import { bonusVs, maxHp, maxShields } from '../stats.ts';
import type { AreaEffect, Cast, Corpse, Projectile } from '../types.ts';
import { dealDamage } from './combat.ts';
import { finishMorph } from './structures.ts';

/** Where an effect lands: on an entity, or on a point of the ground. */
export interface Target {
  e?: Entity;
  x: number;
  y: number;
  /** aimed at the ground (no entity) */
  point: boolean;
}

/** Tiles around a raising spell from which bodies get up. */
const RAISE_REACH = 4;

const ticks = (s: number | undefined) => Math.max(1, Math.round((s ?? 0) * TICK_RATE));

// ------------------------------------------------------------------ queries

/** Does an effect tree contain a block of this kind? */
export function hasKind(e: Effect<string>, kind: Effect<string>['kind'], depth = 0): boolean {
  if (depth > 8) return false;
  if (e.kind === kind) return true;
  switch (e.kind) {
    case 'area':
    case 'cone':
    case 'line':
    case 'zone':
    case 'delay':
    case 'projectile':
    case 'channel':
      return hasKind(e.effect, kind, depth + 1);
    case 'sequence':
      return e.effects.some((x) => hasKind(x, kind, depth + 1));
    default:
      return false;
  }
}

/** Does this effect hurt whoever it lands on? */
export function isHarmful(e: Effect<string>, depth = 0): boolean {
  if (depth > 8) return false;
  switch (e.kind) {
    case 'damage':
    case 'pull':
    case 'push':
      return true;
    case 'energy':
    case 'shields':
      return e.amount < 0;
    case 'status': {
      const s = e.status;
      return (s.speed ?? 0) < 0 || (s.attackSpeed ?? 0) < 0 || (s.damage ?? 0) < 0 || (s.armor ?? 0) < 0 ||
        !!s.root || !!s.stun || !!s.blind || !!s.dot || !!s.control || !!s.taunt;
    }
    case 'area':
    case 'cone':
    case 'line':
    case 'zone':
      return e.affects !== 'allies' && isHarmful(e.effect, depth + 1);
    case 'wall':
      return false;
    case 'delay':
    case 'projectile':
    case 'channel':
      return isHarmful(e.effect, depth + 1);
    case 'sequence':
      return e.effects.some((x) => isHarmful(x, depth + 1));
    default:
      return false;
  }
}

/** Damage an effect deals to whoever stands in it, for trees. */
function directDamage(e: Effect<string>): number {
  if (e.kind === 'damage') return e.amount;
  return e.kind === 'sequence' ? e.effects.reduce((a, x) => a + directDamage(x), 0) : 0;
}

/** Bodies a raising spell at (x, y) can use, nearest first. */
function corpsesNear(g: Game, x: number, y: number): Corpse[] {
  const d = (c: Corpse) => dist(c.x, c.y, x, y);
  return g.corpses.filter((c) => d(c) <= RAISE_REACH * TILE).sort((a, b) => d(a) - d(b) || a.x - b.x || a.y - b.y);
}

/** Would ability ab do nothing at (x, y) for want of bodies? */
export const lacksCorpses = (g: Game, ab: AbilityDef, x: number, y: number): boolean =>
  ab.effect?.kind === 'summon' && ab.effect.uses === 'corpses' && !corpsesNear(g, x, y).length;

/** Does an entity pass an ability's `only` filter? */
export function passesOnly(ab: AbilityDef, v: Entity): boolean {
  const o = ab.only;
  if (!o) return true;
  if (o.units && !v.isUnit) return false;
  if (o.air !== undefined || o.ground !== undefined) {
    if (v.air ? !o.air : !o.ground) return false;
  }
  if (o.attributes?.length && !o.attributes.some((a) => v.def.attrs.includes(a as Attr))) return false;
  return true;
}

/** Why caster e can't use ability ab right now (null: it can). */
export function abilityError(g: Game, e: Entity, ab: AbilityDef): string | null {
  const p = g.players[e.owner];
  if (!p) return 'No owner';
  if (ab.requires && !p.has(ab.requires)) return `Requires research`;
  if (ab.level && e.level < ab.level) return `Opens at level ${ab.level}`;
  if (!g.techMet(p, ab.needs)) return `Requires ${g.missingTech(p, ab.needs)}`;
  if (e.stunned) return 'Stunned';
  if (ab.energy && e.energy < ab.energy) return 'Not enough energy';
  if ((e.cooldowns[ab.id] ?? 0) > 0) return 'Ability is cooling down';
  if (ab.hpCost && e.hp <= ab.hpCost) return 'Not enough health';
  return null;
}

/** Can ability ab target entity t? */
export function targetError(g: Game, e: Entity, ab: AbilityDef, t: Entity | undefined): string | null {
  switch (ab.target) {
    case 'unit':
      if (!t || !t.isUnit || t.def.kind !== 'unit') return 'Must target a unit';
      break;
    case 'ally':
      if (!t || !t.isUnit || t.def.kind !== 'unit' || !g.isAlly(e.owner, t.owner)) return 'Must target a friendly unit';
      break;
    case 'enemy':
      if (!t || t.isResource || !g.isEnemy(e.owner, t.owner)) return 'Must target an enemy';
      break;
    case 'own-building':
      if (!t || !t.isBuilding || t.owner !== e.owner) return 'Must target one of your structures';
      break;
    default:
      return null;
  }
  if (t && !passesOnly(ab, t)) return "Can't target that";
  return null;
}

// ------------------------------------------------------------------ casting

function announce(g: Game, e: Entity, ab: string, tx = e.x, ty = e.y): void {
  g.events.push({ k: 'ability', owner: e.owner, ab, x: e.x, y: e.y, id: e.id, tx, ty });
}

/** Begin switching e to def `to` (a mode of the same unit); instant switches happen now. */
export function startMode(g: Game, e: Entity, to: string, time: number): void {
  if (e.morphTo || e.def.id === to || !DEFS[to]) return;
  e.morphTo = to;
  e.morphCost = null;
  e.orders = [];
  e.path = null;
  e.target = 0;
  if (time > 0) {
    e.morphT = 0;
    e.morphTotal = Math.round(time * TICK_RATE);
  } else finishMorph(g, e, g.players[e.owner]);
}

/** Abilities without a target (self casts and mode switches). Returns an error or null. */
export function useInstant(g: Game, e: Entity, abId: string): string | null {
  const ab = ABILITY_DEFS[abId];
  if (!ab) return null;
  if (ab.mode) {
    if (e.morphTo || e.def.id === ab.mode.to) return null;
    const err = abilityError(g, e, ab);
    if (err) return err;
    pay(g, e, ab);
    startMode(g, e, ab.mode.to, ab.mode.time);
    announce(g, e, ab.id);
    return null;
  }
  return castAbility(g, e, ab, e.x, e.y, e, true);
}

function pay(g: Game, e: Entity, ab: AbilityDef): void {
  if (ab.energy) e.energy -= ab.energy;
  if (ab.hpCost) e.hp -= ab.hpCost;
  if (ab.cooldown) e.cooldowns[ab.id] = ticks(ab.cooldown);
  void g;
}

/**
 * Cast ability ab from e at (tx,ty) / entity t. The caster must already be in range.
 * Returns an error message (also reported to the player unless `quiet`), or null on success.
 */
export function castAbility(g: Game, e: Entity, ab: AbilityDef, tx: number, ty: number, t: Entity | undefined, quiet = false): string | null {
  const err = abilityError(g, e, ab) ?? (ab.target === 'none' ? null : targetError(g, e, ab, t)) ?? (lacksCorpses(g, ab, tx, ty) ? 'No bodies nearby' : null);
  if (err) {
    if (!quiet) g.warn(e, err);
    return err;
  }
  pay(g, e, ab);
  if (ab.mode) {
    startMode(g, e, ab.mode.to, ab.mode.time);
    announce(g, e, ab.id, tx, ty);
    return null;
  }
  if (!ab.effect) return null;
  const cast: Cast = { src: e.id, owner: e.owner, team: g.players[e.owner]!.team, ab, ox: e.x, oy: e.y };
  let tgt: Target;
  if (ab.target === 'none') tgt = { e, x: e.x, y: e.y, point: false };
  else if (ab.target === 'point') tgt = { x: tx, y: ty, point: true };
  else tgt = { e: t, x: t!.x, y: t!.y, point: false };
  runEffect(g, cast, ab.effect, tgt, 0);
  announce(g, e, ab.id, tgt.x, tgt.y);
  return null;
}

// ------------------------------------------------------------------ effects

function emit(g: Game, cast: Cast, kind: Effect<string>['kind'], x: number, y: number, r: number, harm: boolean, tid = 0): void {
  g.events.push({ k: 'effect', kind, owner: cast.owner, fx: cast.ab.fx, x, y, r, harm, tid });
}

function addArea(g: Game, cast: Cast, kind: AreaEffect['kind'], x: number, y: number, r: number, t: number, harm: boolean, target = 0): AreaEffect {
  const a: AreaEffect = {
    id: g.nextFxId++, kind, x, y, r, owner: cast.owner, team: cast.team, t, total: t, src: cast.src, target, harm, ab: cast.ab.id, fx: cast.ab.fx,
  };
  g.effects.push(a);
  return a;
}

/** Run one effect block on a target. Deterministic: only uses game state and fixed math. */
export function runEffect(g: Game, cast: Cast, eff: Effect<string>, tgt: Target, depth: number): void {
  if (depth > 12) return;
  const caster = g.get(cast.src);
  const t = tgt.e && tgt.e.alive ? tgt.e : undefined;
  if (t?.def.invulnerable) return;
  switch (eff.kind) {
    case 'damage': {
      if (!t || t.isResource || t.inside) return;
      let amt = eff.amount + bonusVs(eff.bonus, t);
      if (caster) amt *= caster.mDmg;
      dealDamage(g, t, amt, 1, caster, cast.owner, false);
      g.events.push({ k: 'hit', id: cast.src, fx: cast.ab.fx, dmg: amt, x: t.x, y: t.y, tid: t.id, shield: t.shields > 0 });
      return;
    }
    case 'heal': {
      if (!t || t.isResource || (t.isBuilding && !t.built)) return;
      const mh = maxHp(t, g.players[t.owner]);
      if (t.hp >= mh) return;
      t.hp = Math.min(mh, t.hp + eff.amount);
      g.events.push({ k: 'heal', id: cast.src, tid: t.id, x: caster?.x ?? t.x, y: caster?.y ?? t.y, tx: t.x, ty: t.y });
      return;
    }
    case 'dispel': {
      if (!t || !t.isUnit || t.inside) return;
      const foe = g.isEnemy(cast.owner, t.owner);
      t.st = t.st.filter((x) => g.isEnemy(x.owner, t.owner) === foe);
      if (foe) t.bubble = 0;
      releaseControl(g, t);
      refreshStatus(t);
      emit(g, cast, 'dispel', t.x, t.y, t.r, foe, t.id);
      return;
    }
    case 'barrier':
      if (!t || t.isResource) return;
      t.bubble = Math.max(t.bubble, eff.amount);
      t.bubbleT = Math.max(t.bubbleT, ticks(eff.duration));
      emit(g, cast, 'barrier', t.x, t.y, t.r, false, t.id);
      return;
    case 'energy': {
      if (!t || !t.def.energy) return;
      const before = t.energy;
      t.energy = Math.max(0, Math.min(t.def.energy, t.energy + eff.amount));
      if (eff.damage && before > t.energy) dealDamage(g, t, (before - t.energy) * eff.damage, 1, caster, cast.owner, false);
      return;
    }
    case 'shields': {
      if (!t || t.isResource) return;
      t.shields = Math.max(0, Math.min(maxShields(t, g.players[t.owner]), t.shields + eff.amount));
      return;
    }
    case 'status':
      if (!t || !t.isUnit || t.inside) return;
      applyStatus(g, t, eff.status, ticks(eff.duration), cast);
      emit(g, cast, 'status', t.x, t.y, t.r, isHarmful(eff), t.id);
      return;
    case 'area': {
      const cx = t ? t.x : tgt.x;
      const cy = t ? t.y : tgt.y;
      const r = eff.radius * TILE;
      const harm = eff.affects !== 'allies' && isHarmful(eff.effect);
      emit(g, cast, 'area', cx, cy, r, harm);
      addArea(g, cast, 'area', cx, cy, r, 8, harm);
      const victims: Entity[] = [];
      for (const v of g.unitsNear(cx, cy, r, [])) victims.push(v);
      if (eff.affects !== 'allies' && hasKind(eff.effect, 'damage')) for (const v of g.structuresNear(cx, cy, r, [])) victims.push(v);
      const sub: Cast = { ...cast, ox: cx, oy: cy };
      for (const v of victims) {
        if (!v.alive || v.inside || v.isResource || v.owner < 0) continue;
        if (eff.affects === 'enemies' && !g.isEnemy(cast.owner, v.owner)) continue;
        if (eff.affects === 'allies' && !g.isAlly(cast.owner, v.owner)) continue;
        if (!passesOnly(cast.ab, v)) continue;
        runEffect(g, sub, eff.effect, { e: v, x: v.x, y: v.y, point: false }, depth + 1);
      }
      g.hurtTrees(cx, cy, r, directDamage(eff.effect));
      return;
    }
    case 'cone': {
      const ox = caster ? caster.x : cast.ox;
      const oy = caster ? caster.y : cast.oy;
      const ang = (tgt.x !== ox || tgt.y !== oy) ? datan2(tgt.y - oy, tgt.x - ox) : (caster?.angle ?? 0);
      const halfRad = ((eff.arc / 2) * PI) / 180;
      const r = eff.radius * TILE;
      const harm = eff.affects !== 'allies' && isHarmful(eff.effect);
      g.events.push({ k: 'effect', kind: 'cone', owner: cast.owner, fx: cast.ab.fx, x: ox, y: oy, r, harm, tid: 0, cone: { ang, half: halfRad } });
      const victims: Entity[] = [];
      for (const v of g.unitsNear(ox, oy, r, [])) victims.push(v);
      if (eff.affects !== 'allies' && hasKind(eff.effect, 'damage')) for (const v of g.structuresNear(ox, oy, r, [])) victims.push(v);
      const sub: Cast = { ...cast, ox, oy };
      for (const v of victims) {
        if (!v.alive || v.inside || v.isResource || v.owner < 0 || v.id === cast.src) continue;
        if (eff.affects === 'enemies' && !g.isEnemy(cast.owner, v.owner)) continue;
        if (eff.affects === 'allies' && !g.isAlly(cast.owner, v.owner)) continue;
        if (!passesOnly(cast.ab, v)) continue;
        const d = Math.max(8, dist(ox, oy, v.x, v.y));
        const slack = datan2(v.r, d);
        if (Math.abs(wrapAngle(datan2(v.y - oy, v.x - ox) - ang)) > halfRad + slack) continue;
        runEffect(g, sub, eff.effect, { e: v, x: v.x, y: v.y, point: false }, depth + 1);
      }
      return;
    }
    case 'line': {
      const ox = caster ? caster.x : cast.ox;
      const oy = caster ? caster.y : cast.oy;
      const ang = (tgt.x !== ox || tgt.y !== oy) ? datan2(tgt.y - oy, tgt.x - ox) : (caster?.angle ?? 0);
      const len = eff.length * TILE;
      const hw = (eff.width / 2) * TILE;
      const dx = dcos(ang);
      const dy = dsin(ang);
      const ex = ox + dx * len;
      const ey = oy + dy * len;
      g.events.push({ k: 'beam', id: cast.src, fx: cast.ab.fx, x: ox, y: oy, tx: ex, ty: ey, r: hw, air: false });
      const mx = (ox + ex) / 2;
      const my = (oy + ey) / 2;
      const victims: Entity[] = [];
      for (const v of g.unitsNear(mx, my, len / 2 + hw, [])) victims.push(v);
      if (eff.affects !== 'allies' && hasKind(eff.effect, 'damage')) for (const v of g.structuresNear(mx, my, len / 2 + hw, [])) victims.push(v);
      const sub: Cast = { ...cast, ox, oy };
      for (const v of victims) {
        if (!v.alive || v.inside || v.isResource || v.owner < 0 || v.id === cast.src) continue;
        if (eff.affects === 'enemies' && !g.isEnemy(cast.owner, v.owner)) continue;
        if (eff.affects === 'allies' && !g.isAlly(cast.owner, v.owner)) continue;
        if (!passesOnly(cast.ab, v)) continue;
        const along = Math.max(0, Math.min(len, (v.x - ox) * dx + (v.y - oy) * dy));
        const off = dist(ox + dx * along, oy + dy * along, v.x, v.y) - (v.isBuilding ? Math.min(v.tw, v.th) * TILE * 0.5 : v.r);
        if (off > hw) continue;
        runEffect(g, sub, eff.effect, { e: v, x: v.x, y: v.y, point: false }, depth + 1);
      }
      return;
    }
    case 'zone': {
      const cx = t ? t.x : tgt.x;
      const cy = t ? t.y : tgt.y;
      const r = eff.radius * TILE;
      const dur = ticks(eff.duration);
      const every = ticks(eff.every ?? 0.5);
      const harm = eff.affects !== 'allies' && isHarmful(eff.effect);
      const sub: Cast = { ...cast, ox: cx, oy: cy };
      const fx = addArea(g, cast, 'zone', cx, cy, r, dur, harm, t && !tgt.point ? t.id : 0);
      fx.zone = { every, next: 1, affects: eff.affects, effect: eff.effect, cast: sub, ...(eff.look ? { look: eff.look } : {}) };
      emit(g, cast, 'zone', cx, cy, r, harm);
      pulseZone(g, fx);
      return;
    }
    case 'wall': {
      const cx = t ? t.x : tgt.x;
      const cy = t ? t.y : tgt.y;
      const r = eff.radius * TILE;
      const dur = ticks(eff.duration);
      const cells = g.grid.setCircle(cx, cy, r, true);
      const fx = addArea(g, cast, 'wall', cx, cy, r, dur, false);
      fx.wallCells = cells;
      // Push ground units standing inside the barrier out to its edge so nobody gets trapped.
      for (const u of g.unitsNear(cx, cy, r + 4, [])) {
        if (!u.alive || u.air || u.inside || u.isBuilding || u.isResource) continue;
        const d = dist(cx, cy, u.x, u.y);
        if (d < r + u.r) displace(g, u, cx, cy, r + u.r - d + 4, false);
      }
      emit(g, cast, 'wall', cx, cy, r, false);
      return;
    }
    case 'delay': {
      g.pending.push({
        t: ticks(eff.seconds), effect: eff.effect, cast, target: t ? t.id : 0, x: t ? t.x : tgt.x, y: t ? t.y : tgt.y, point: !t,
      });
      const ext = hasKind(eff.effect, 'area') ? 1.5 * TILE : t ? t.r : TILE;
      addArea(g, cast, 'marker', t ? t.x : tgt.x, t ? t.y : tgt.y, ext, ticks(eff.seconds), isHarmful(eff.effect), t ? t.id : 0);
      return;
    }
    case 'projectile': {
      const sx = caster ? caster.x : cast.ox;
      const sy = caster ? caster.y : cast.oy;
      const tx = t ? t.x : tgt.x;
      const ty = t ? t.y : tgt.y;
      const pr: Projectile = {
        id: g.nextFxId++, x: sx, y: sy, px: sx, py: sy, tx, ty, target: t ? t.id : 0,
        speed: (eff.speed * TILE) / TICK_RATE, owner: cast.owner, src: cast.src,
        w: { name: cast.ab.name, dmg: 0, cd: 1, range: 0, targets: 'both', proj: eff.look, projSpeed: eff.speed, fx: cast.ab.fx },
        mult: 1, bounces: 0, hit: [], air: t ? t.air : false, alive: true, age: 0,
        eff: { effect: eff.effect, cast, point: !t },
      };
      g.projectiles.push(pr);
      g.events.push({ k: 'fire', id: cast.src, tid: t ? t.id : 0, w: pr.w, x: sx, y: sy, tx, ty, owner: cast.owner, air: pr.air });
      return;
    }
    case 'channel': {
      const every = ticks(eff.every);
      const leash = (eff.leash ?? Math.max(4, (cast.ab.range ?? 3) * 2)) * TILE;
      g.channels.push({
        id: g.nextFxId++, cast, effect: eff.effect, target: t ? t.id : 0, x: t ? t.x : tgt.x, y: t ? t.y : tgt.y, point: !t,
        every, next: 0, left: ticks(eff.duration), leash,
      });
      return;
    }
    case 'sequence':
      for (const x of eff.effects) {
        const cur: Target = tgt.e ? { ...tgt, e: tgt.e.alive ? tgt.e : undefined } : tgt;
        if (tgt.e && !tgt.e.alive && !cur.point) {
          // the target died mid-sequence: area/zone/wall parts still land where it stood
          if (x.kind !== 'area' && x.kind !== 'zone' && x.kind !== 'wall' && x.kind !== 'summon' && x.kind !== 'reveal') continue;
        }
        runEffect(g, cast, x, cur, depth + 1);
      }
      return;
    case 'summon':
      summon(g, cast, eff, tgt);
      return;
    case 'pull':
    case 'push': {
      if (!t || !t.isUnit || t.inside || t.def.kind !== 'unit') return;
      let ox = cast.ox;
      let oy = cast.oy;
      if (t.id === cast.src) return;
      if (ox === t.x && oy === t.y && caster) {
        ox = caster.x;
        oy = caster.y;
      }
      displace(g, t, ox, oy, eff.distance * TILE, eff.kind === 'pull');
      emit(g, cast, eff.kind, t.x, t.y, t.r, true, t.id);
      return;
    }
    case 'blink': {
      if (!caster || !caster.isUnit) return;
      let dx = tgt.x - caster.x;
      let dy = tgt.y - caster.y;
      let d = Math.sqrt(dx * dx + dy * dy);
      if (d < 1) {
        // no destination given: jump forward
        dx = dcos(caster.angle);
        dy = dsin(caster.angle);
        d = 1;
        dx *= eff.distance * TILE;
        dy *= eff.distance * TILE;
        d = eff.distance * TILE;
      }
      const max = eff.distance * TILE;
      if (d > max) {
        dx = (dx / d) * max;
        dy = (dy / d) * max;
      }
      let nx = caster.x + dx;
      let ny = caster.y + dy;
      if (!caster.air) {
        const p = g.grid.nearestFreePoint(nx, ny, clearanceFor(caster.r), 8);
        if (!p) return;
        nx = p.x;
        ny = p.y;
      }
      teleport(g, caster, nx, ny);
      return;
    }
    case 'reveal': {
      const cx = t ? t.x : tgt.x;
      const cy = t ? t.y : tgt.y;
      addArea(g, cast, 'reveal', cx, cy, eff.radius * TILE, ticks(eff.duration), false);
      emit(g, cast, 'reveal', cx, cy, eff.radius * TILE, false);
      return;
    }
    case 'mode': {
      if (!caster) return;
      const base = caster.def.base ?? caster.def.id;
      const to = eff.to === 'base' ? base : DEFS[`${base}@${eff.to}`] ? `${base}@${eff.to}` : base;
      startMode(g, caster, to, 1);
      return;
    }
  }
}

function summon(g: Game, cast: Cast, { unit, count, duration, uses }: Extract<Effect<string>, { kind: 'summon' }>, tgt: Target): void {
  const caster = g.get(cast.src);
  const race = cast.ab.race ?? (caster ? caster.def.race : '');
  const id = DEFS[unit] ? unit : `${race}:${unit}`;
  const d = DEFS[id];
  if (!d || cast.owner < 0) return;
  const atPoint = tgt.point && (!caster || dist(caster.x, caster.y, tgt.x, tgt.y) <= ((cast.ab.range ?? 0) + 1) * TILE);
  const cx = atPoint ? tgt.x : caster ? caster.x : tgt.x;
  const cy = atPoint ? tgt.y : caster ? caster.y : tgt.y;
  let n = Math.max(1, Math.min(24, Math.round(count)));
  const bodies = uses === 'corpses' ? corpsesNear(g, cx, cy).slice(0, n) : undefined;
  if (bodies) {
    n = bodies.length;
    g.corpses = g.corpses.filter((c) => !bodies.includes(c));
  }
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283185307179586;
    const rr = (caster?.r ?? 8) + (d.radius ?? 8) + 4;
    const u = g.spawnUnit(id, cast.owner, bodies?.[i]!.x ?? cx + dcos(a) * rr, bodies?.[i]!.y ?? cy + dsin(a) * rr);
    u.summoned = true;
    u.takenBy = caster?.takenBy ?? null;
    if (duration) u.lifeT = ticks(duration);
    const goal = caster && caster.target ? g.get(caster.target) : undefined;
    if (tgt.point) u.orders = [{ t: 'amove', x: tgt.x, y: tgt.y }];
    else if (goal) u.orders = [{ t: 'amove', x: goal.x, y: goal.y }];
    else if (tgt.e && g.isEnemy(cast.owner, tgt.e.owner)) u.orders = [{ t: 'attack', target: tgt.e.id }];
    g.events.push({ k: 'trained', id: u.id, owner: cast.owner, def: id, x: u.x, y: u.y });
  }
  emit(g, cast, 'summon', cx, cy, 2 * TILE, false);
}

/** Move a unit toward (pull) or away from (push) a point. */
function displace(g: Game, v: Entity, ox: number, oy: number, amount: number, toward: boolean): void {
  let dx = v.x - ox;
  let dy = v.y - oy;
  let d = Math.sqrt(dx * dx + dy * dy);
  if (d < 0.5) {
    dx = dcos(v.angle);
    dy = dsin(v.angle);
    d = 1;
  }
  const ux = dx / d;
  const uy = dy / d;
  let move = amount;
  if (toward) move = -Math.min(amount, Math.max(0, d - v.r - 6));
  let nx = v.x + ux * move;
  let ny = v.y + uy * move;
  nx = Math.max(4, Math.min(g.map.w * TILE - 4, nx));
  ny = Math.max(4, Math.min(g.map.h * TILE - 4, ny));
  if (!v.air) {
    const p = g.grid.nearestFreePoint(nx, ny, clearanceFor(v.r), 10);
    if (!p) return;
    nx = p.x;
    ny = p.y;
  }
  v.x = nx;
  v.y = ny;
  v.path = null;
}

export function teleport(g: Game, e: Entity, x: number, y: number): void {
  g.events.push({ k: 'blink', id: e.id, x0: e.x, y0: e.y, x1: x, y1: y, owner: e.owner });
  e.x = e.px = x;
  e.y = e.py = y;
  e.path = null;
}

// ------------------------------------------------------------------ statuses

export function applyStatus(g: Game, t: Entity, s: Status, dur: number, cast: Cast): void {
  const aura = cast.ab.key === 'aura';
  const existing = t.st.find((x) => x.ab === cast.ab.id && (aura || x.src === cast.src));
  if (existing) {
    existing.t = Math.max(existing.t, dur);
    existing.s = s;
    existing.src = cast.src;
  } else {
    t.st.push({ s, t: dur, owner: cast.owner, src: cast.src, ab: cast.ab.id, fx: cast.ab.fx });
  }
  if (s.control && g.isEnemy(cast.owner, t.owner) && !t.ctrlFrom && !t.def.hero) {
    t.ctrlFrom = t.owner + 1;
    t.owner = cast.owner;
    if (g.get(cast.src)?.variant) t.takenBy = cast.owner;
    t.orders = [];
    t.target = 0;
    t.path = null;
  }
  if (s.stun || s.root) {
    t.path = null;
    if (s.stun) t.target = 0;
  }
  refreshStatus(t);
}

/** Recompute the aggregated modifiers from the active statuses. */
export function refreshStatus(e: Entity): void {
  let spd = 0;
  let atk = 0;
  let dmg = 0;
  let arm = 0;
  let leech = 0;
  let root = false;
  let stun = false;
  for (const x of e.st) {
    const s = x.s;
    spd += s.speed ?? 0;
    atk += s.attackSpeed ?? 0;
    dmg += s.damage ?? 0;
    arm += s.armor ?? 0;
    leech += s.leech ?? 0;
    if (s.root) root = true;
    if (s.stun) stun = true;
    if (s.blind) e.blindT = Math.max(e.blindT, 2);
    if (s.cloak) e.cloakT = Math.max(e.cloakT, 2);
  }
  e.mSpeed = Math.max(0.2, Math.min(3, 1 + spd));
  e.mAtk = Math.max(0.2, Math.min(3, 1 + atk));
  e.mDmg = heroGrowth(e.level) * Math.max(0, Math.min(3, 1 + dmg));
  e.mArmor = arm;
  e.mLeech = leech;
  e.rooted = root;
  e.stunned = stun;
}

/** Per-tick status update for one entity (dots, hots, expiry). */
export function tickStatuses(g: Game, e: Entity): void {
  if (!e.st.length) return;
  let changed = false;
  let w = 0;
  const list = e.st;
  for (let i = 0; i < list.length; i++) {
    const x = list[i]!;
    x.t--;
    if (x.s.hot) {
      const mh = maxHp(e, g.players[e.owner]);
      if (e.hp < mh) e.hp = Math.min(mh, e.hp + x.s.hot / TICK_RATE);
    }
    if (x.s.energy && e.def.energy) e.energy = Math.min(e.def.energy, e.energy + x.s.energy / TICK_RATE);
    if (x.s.blind) e.blindT = Math.max(e.blindT, 2);
    if (x.s.cloak) e.cloakT = Math.max(e.cloakT, 2);
    if (x.t > 0) list[w++] = x;
    else {
      changed = true;
      if (x.s.control) releaseControl(g, e);
      if (x.s.taunt && e.target === x.src) e.target = 0;
    }
  }
  list.length = w;
  // damage over time last: it may kill the unit
  for (const x of list) {
    if (x.s.dot && e.alive) dealDamage(g, e, x.s.dot / TICK_RATE, 1, g.get(x.src), x.owner, true);
  }
  if (changed) refreshStatus(e);
}

function releaseControl(g: Game, e: Entity): void {
  if (!e.ctrlFrom) return;
  if (e.st.some((x) => x.s.control && x.t > 0)) return;
  e.owner = e.ctrlFrom - 1;
  e.ctrlFrom = 0;
  e.orders = [];
  e.target = 0;
  void g;
}

// ------------------------------------------------------------------ per-tick

function pulseZone(g: Game, fx: AreaEffect): void {
  const z = fx.zone;
  if (!z) return;
  const victims: Entity[] = [];
  for (const v of g.unitsNear(fx.x, fx.y, fx.r, [])) victims.push(v);
  if (z.affects !== 'allies' && hasKind(z.effect, 'damage')) for (const v of g.structuresNear(fx.x, fx.y, fx.r, [])) victims.push(v);
  for (const v of victims) {
    if (!v.alive || v.inside || v.isResource || v.owner < 0) continue;
    if (z.affects === 'enemies' && !g.isEnemy(z.cast.owner, v.owner)) continue;
    if (z.affects === 'allies' && !g.isAlly(z.cast.owner, v.owner)) continue;
    if (!passesOnly(z.cast.ab, v)) continue;
    runEffect(g, z.cast, z.effect, { e: v, x: v.x, y: v.y, point: false }, 1);
  }
  g.hurtTrees(fx.x, fx.y, fx.r, directDamage(z.effect));
}

/** Trigger a unit's `onDeath` effect at its death location. */
export function triggerDeathEffect(g: Game, e: Entity): void {
  const eff = e.def.onDeath;
  if (!eff || e.owner < 0) return;
  const ab: AbilityDef = {
    id: `${e.def.id}#ondeath`, key: 'ondeath', name: e.def.name, desc: '',
    target: 'point', icon: 'ondeath', effect: eff, race: e.def.race === 'neutral' ? undefined : e.def.race, fx: raceFxOf(e.def.race).death,
  };
  const cast: Cast = { src: e.id, owner: e.owner, team: g.players[e.owner]!.team, ab, ox: e.x, oy: e.y };
  runEffect(g, cast, eff, { x: e.x, y: e.y, point: true }, 0);
}

/** Refresh a unit or building's continuous `aura` on nearby units. */
export function tickAura(g: Game, e: Entity): void {
  const aura = e.def.aura;
  if (!aura || e.owner < 0 || e.inside || e.stunned || (aura.level && e.level < aura.level)) return;
  if (e.isBuilding && (!e.built || (e.def.needsPower && !e.powered))) return;
  const r = aura.radius * TILE;
  const ab: AbilityDef = {
    id: `${e.def.id}#aura`, key: 'aura', name: e.def.name, desc: '',
    target: 'none', icon: 'aura', only: aura.only, fx: aura.fx,
  };
  const cast: Cast = { src: e.id, owner: e.owner, team: g.players[e.owner]!.team, ab, ox: e.x, oy: e.y };
  for (const v of g.unitsNear(e.x, e.y, r, [])) {
    if (!v.alive || v.inside || !v.isUnit || v.def.kind !== 'unit') continue;
    if (aura.affects === 'enemies' && !g.isEnemy(e.owner, v.owner)) continue;
    if (aura.affects === 'allies' && !g.isAlly(e.owner, v.owner)) continue;
    if (!passesOnly(ab, v)) continue;
    applyStatus(g, v, aura.status, 15, cast);
  }
}

/** Refresh the status a unit only has after dark. */
export function tickNight(g: Game, e: Entity): void {
  const ab: AbilityDef = { id: `${e.def.id}#night`, key: 'aura', name: e.def.name, desc: '', target: 'none', icon: 'aura', fx: raceFxOf(e.def.race).cast };
  applyStatus(g, e, e.def.night!, 15, { src: e.id, owner: e.owner, team: g.players[e.owner]!.team, ab, ox: e.x, oy: e.y });
}

export function updateEffects(g: Game): void {
  // visible area effects (reveals, markers, zones, force-field walls)
  let w = 0;
  for (const fx of g.effects) {
    fx.t--;
    if (fx.target) {
      const host = g.get(fx.target);
      if (host) {
        fx.x = host.x;
        fx.y = host.y;
      } else if (fx.zone) fx.t = 0;
    }
    if (fx.kind === 'zone' && fx.zone && fx.t > 0) {
      if (--fx.zone.next <= 0) {
        fx.zone.next = fx.zone.every;
        pulseZone(g, fx);
      }
    }
    if (fx.t > 0) g.effects[w++] = fx;
    else if (fx.kind === 'wall' && fx.wallCells) {
      g.grid.setCircle(fx.x, fx.y, fx.r, false, fx.wallCells);
    }
  }
  g.effects.length = w;

  // delayed effects
  if (g.pending.length) {
    const due = g.pending;
    g.pending = [];
    for (const p of due) {
      p.t--;
      if (p.t > 0) {
        g.pending.push(p);
        continue;
      }
      const t = p.point ? undefined : g.get(p.target);
      if (!p.point && !t && !hasKind(p.effect, 'area')) continue;
      runEffect(g, p.cast, p.effect, { e: t, x: t ? t.x : p.x, y: t ? t.y : p.y, point: p.point }, 1);
    }
  }

  // channels
  if (g.channels.length) {
    let cw = 0;
    const list = g.channels;
    for (let i = 0; i < list.length; i++) {
      const c = list[i]!;
      const caster = g.get(c.cast.src);
      const t = c.point ? undefined : g.get(c.target);
      let alive = !!caster && !caster.stunned && !caster.inside && c.left > 0;
      if (alive && !c.point && (!t || t.inside)) alive = false;
      const tx = t ? t.x : c.x;
      const ty = t ? t.y : c.y;
      if (alive && caster && dist(caster.x, caster.y, tx, ty) > c.leash) alive = false;
      if (!alive) continue;
      c.left--;
      if (--c.next <= 0) {
        c.next = c.every;
        if (caster) {
          g.events.push({ k: 'beam', id: caster.id, fx: c.cast.ab.fx, x: caster.x, y: caster.y, tx, ty, r: 0, air: t ? t.air : false });
          caster.turret = datan2(ty - caster.y, tx - caster.x);
        }
        runEffect(g, { ...c.cast, ox: caster ? caster.x : c.cast.ox, oy: caster ? caster.y : c.cast.oy }, c.effect, { e: t, x: tx, y: ty, point: c.point }, 1);
      }
      list[cw++] = c;
    }
    list.length = cw;
  }
}

/** Drain energy while in a draining mode; drop back to the base form at zero. */
export function drainUpdate(g: Game, e: Entity): void {
  e.energy -= e.def.drain! / TICK_RATE;
  if (e.energy > 0 || e.morphTo) return;
  e.energy = 0;
  e.morphTo = e.def.base!;
  finishMorph(g, e, g.players[e.owner]);
}

export type { StatusInst };
