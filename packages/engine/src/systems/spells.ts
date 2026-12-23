// Generic spell use: decides where (and whether) casting an ability is worthwhile right
// now, from the shape of its effect blocks alone. Used by autocast and by the AI.

import type { Effect } from '@slopwar/api';
import { TILE } from '../constants.ts';
import type { AbilityDef } from '../data/types.ts';
import type { Entity } from '../entity.ts';
import type { Game } from '../game.ts';
import { dist } from '../math.ts';
import { edgeDist, isCloaked, maxHp } from '../stats.ts';
import { abilityError, isHarmful, lacksCorpses, passesOnly } from '../systems/abilities.ts';
import { canSee } from '../systems/combat.ts';

export interface CastPlan {
  ab: AbilityDef;
  t?: Entity;
  x: number;
  y: number;
  score: number;
}

/** What an ability's effect does, flattened. */
export interface Shape {
  harm: boolean;
  radius: number;
  affects: 'enemies' | 'allies' | 'all' | null;
  kinds: Set<Effect<string>['kind']>;
  /** buff values (positive damage / attack speed / speed / armor) */
  buff: boolean;
  /** movement blink distance (tiles) */
  blink: number;
}

const shapes = new Map<string, Shape>();

export function shapeOf(ab: AbilityDef): Shape {
  const known = shapes.get(ab.id);
  if (known) return known;
  const sh: Shape = { harm: false, radius: 0, affects: null, kinds: new Set(), buff: false, blink: 0 };
  const walk = (e: Effect<string>, depth: number): void => {
    if (depth > 8) return;
    sh.kinds.add(e.kind);
    switch (e.kind) {
      case 'area':
      case 'cone':
      case 'zone':
        if (!sh.affects) {
          sh.affects = e.affects;
          sh.radius = e.radius;
        }
        walk(e.effect, depth + 1);
        break;
      case 'line':
        if (!sh.affects) {
          sh.affects = e.affects;
          sh.radius = e.width;
        }
        walk(e.effect, depth + 1);
        break;
      case 'delay':
      case 'projectile':
      case 'channel':
        walk(e.effect, depth + 1);
        break;
      case 'sequence':
        for (const x of e.effects) walk(x, depth + 1);
        break;
      case 'status': {
        const s = e.status;
        if ((s.damage ?? 0) > 0 || (s.attackSpeed ?? 0) > 0 || (s.speed ?? 0) > 0 || (s.armor ?? 0) > 0 || s.cloak || s.hot) sh.buff = true;
        break;
      }
      case 'blink':
        sh.blink = Math.max(sh.blink, e.distance);
        break;
      default:
        break;
    }
  };
  if (ab.effect) walk(ab.effect, 0);
  sh.harm = ab.effect ? isHarmful(ab.effect) : false;
  shapes.set(ab.id, sh);
  return sh;
}

function visibleEnemies(g: Game, e: Entity, x: number, y: number, r: number, ab: AbilityDef): Entity[] {
  const team = g.players[e.owner]!.team;
  const out: Entity[] = [];
  for (const u of g.unitsNear(x, y, r, [])) {
    if (!g.isEnemy(e.owner, u.owner) || u.inside || u.def.kind !== 'unit') continue;
    if (!canSee(g, team, u) || !passesOnly(ab, u)) continue;
    out.push(u);
  }
  return out;
}

function allies(g: Game, e: Entity, x: number, y: number, r: number, ab: AbilityDef): Entity[] {
  const out: Entity[] = [];
  for (const u of g.unitsNear(x, y, r, [])) {
    if (!g.isAlly(e.owner, u.owner) || u.inside || u.def.kind !== 'unit' || !passesOnly(ab, u)) continue;
    out.push(u);
  }
  return out;
}

const hurt = (g: Game, u: Entity) => u.hp / Math.max(1, maxHp(u, g.players[u.owner]));
const fighting = (g: Game, u: Entity) => !!u.target || g.tick - u.lastHit < 60 || g.tick - u.lastAttackTick < 40;

/** Best point to drop an area spell of radius r on (most targets, friends subtracted). */
function bestCluster(g: Game, e: Entity, cands: Entity[], r: number, avoidFriendly: boolean): { x: number; y: number; n: number } | null {
  let best: { x: number; y: number; n: number } | null = null;
  for (const c of cands) {
    let n = 0;
    for (const o of cands) if (dist(o.x, o.y, c.x, c.y) <= r + o.r * 0.5) n += o.def.supply ? Math.min(3, Math.max(0.5, o.def.supply)) : 1;
    if (avoidFriendly) for (const f of g.unitsNear(c.x, c.y, r, [])) if (g.isAlly(e.owner, f.owner) && f.def.kind === 'unit') n -= 1.5;
    if (!best || n > best.n) best = { x: c.x, y: c.y, n };
  }
  return best;
}

/**
 * Plan a cast of ab by e. `look` (px) widens the search beyond cast range (the caster walks
 * there first). Returns null when the spell wouldn't do anything useful now.
 */
export function planCast(g: Game, e: Entity, ab: AbilityDef, look: number): CastPlan | null {
  if (!ab.effect || ab.mode || ab.passive) return null;
  if (abilityError(g, e, ab)) return null;
  const sh = shapeOf(ab);
  const range = (ab.range ?? 0) * TILE;
  const reach = range + look;
  const r = sh.radius * TILE;
  const k = sh.kinds;

  if (ab.target === 'none') {
    const R = r || 7 * TILE;
    if (k.has('summon')) {
      if (lacksCorpses(g, ab, e.x, e.y)) return null;
      const en = visibleEnemies(g, e, e.x, e.y, 10 * TILE, ab);
      return en.length ? { ab, x: e.x, y: e.y, score: en.length } : null;
    }
    if (k.has('reveal')) return cloakedNear(g, e, ab, R);
    if (sh.harm) {
      const en = visibleEnemies(g, e, e.x, e.y, R, ab);
      let n = en.length;
      if (sh.affects === 'all') for (const f of allies(g, e, e.x, e.y, R, ab)) if (f !== e) n -= 1.5;
      const need = k.has('damage') ? 2 : 2;
      return n >= need ? { ab, x: e.x, y: e.y, score: n } : null;
    }
    // helpful self / aura casts
    if (sh.affects === 'allies' || sh.affects === 'all') {
      const fr = allies(g, e, e.x, e.y, R, ab);
      if (k.has('heal')) {
        const n = fr.filter((u) => hurt(g, u) < 0.7).length;
        return n >= 2 ? { ab, x: e.x, y: e.y, score: n } : null;
      }
      const n = fr.filter((u) => fighting(g, u)).length;
      const en = visibleEnemies(g, e, e.x, e.y, 9 * TILE, ab).length;
      return n >= 3 && en >= 2 ? { ab, x: e.x, y: e.y, score: n } : null;
    }
    if (k.has('heal') && hurt(g, e) < 0.5) return { ab, x: e.x, y: e.y, score: 1 };
    if (k.has('barrier') && hurt(g, e) < 0.7 && fighting(g, e)) return { ab, x: e.x, y: e.y, score: 1 };
    if (sh.buff || k.has('status')) {
      const en = visibleEnemies(g, e, e.x, e.y, 8 * TILE, ab).length;
      return fighting(g, e) && en >= 2 ? { ab, x: e.x, y: e.y, score: en } : null;
    }
    return null;
  }

  if (ab.target === 'point') {
    if (k.has('reveal') && !sh.harm) return cloakedNear(g, e, ab, reach);
    if (k.has('summon') && !sh.harm) {
      const en = visibleEnemies(g, e, e.x, e.y, reach, ab);
      if (!en.length) return null;
      const c = bestCluster(g, e, en, 3 * TILE, false)!;
      return { ab, x: c.x, y: c.y, score: c.n };
    }
    if (k.has('wall') && !sh.harm) {
      // Place a Force Field midway between the caster and an approaching enemy cluster.
      const en = visibleEnemies(g, e, e.x, e.y, reach, ab);
      if (en.length < 3) return null;
      const c = bestCluster(g, e, en, 2.5 * TILE, false);
      if (!c || c.n < 3) return null;
      const wx = e.x + (c.x - e.x) * 0.6;
      const wy = e.y + (c.y - e.y) * 0.6;
      if (dist(e.x, e.y, wx, wy) > reach) return null;
      return { ab, x: wx, y: wy, score: c.n };
    }
    if (sh.harm) {
      const R = r || TILE;
      const en = visibleEnemies(g, e, e.x, e.y, reach + R, ab);
      if (!en.length) return null;
      const c = bestCluster(g, e, en, R, sh.affects === 'all');
      const need = sh.blink ? 1 : sh.radius >= 1.5 ? 3 : 2;
      if (!c || c.n < need) return null;
      if (sh.blink && dist(e.x, e.y, c.x, c.y) > Math.max(range, sh.blink * TILE) + look) return null;
      return { ab, x: c.x, y: c.y, score: c.n };
    }
    if (sh.affects === 'allies' || sh.affects === 'all') {
      const R = r || 2 * TILE;
      const fr = allies(g, e, e.x, e.y, reach, ab).filter((u) => (k.has('heal') ? hurt(g, u) < 0.7 : fighting(g, u)));
      if (fr.length < 2) return null;
      const c = bestCluster(g, e, fr, R, false);
      return c && c.n >= 2 ? { ab, x: c.x, y: c.y, score: c.n } : null;
    }
    return null; // plain blinks and the like are left to players
  }

  // unit-targeted
  if (sh.harm && ab.target !== 'ally') {
    const team = g.players[e.owner]!.team;
    let best: Entity | undefined;
    let bs = -1;
    for (const u of g.unitsNear(e.x, e.y, reach, [])) {
      if (!g.isEnemy(e.owner, u.owner) || u.inside || u.def.kind !== 'unit' || !canSee(g, team, u) || !passesOnly(ab, u)) continue;
      if (u.stunned && (k.has('status') && !k.has('damage'))) continue;
      const s = u.hp + u.shields + (u.def.supply ?? 1) * 20 - edgeDist(e, u) * 0.05;
      if (s > bs) {
        bs = s;
        best = u;
      }
    }
    if (!best) {
      // damage spells can be spent on buildings (sieges)
      if (!k.has('damage') || ab.only?.units) return null;
      for (const b of g.structuresNear(e.x, e.y, Math.max(range, TILE), [])) {
        if (!g.isEnemy(e.owner, b.owner) || b.isResource || !canSee(g, team, b) || !passesOnly(ab, b)) continue;
        best = b;
        break;
      }
      if (!best) return null;
    }
    // big single-target spells are wasted on small fry
    if ((ab.energy ?? 0) >= 100 && best.hp + best.shields < 100) return null;
    return { ab, t: best, x: best.x, y: best.y, score: bs };
  }
  // helpful on a friendly unit
  let best: Entity | undefined;
  let bs = 0;
  for (const u of allies(g, e, e.x, e.y, reach, ab)) {
    let s = 0;
    if (k.has('heal')) s = hurt(g, u) < 0.85 ? 1 - hurt(g, u) : 0;
    else if (k.has('barrier')) s = fighting(g, u) && hurt(g, u) < 0.75 && u.bubble <= 0 ? 1.2 - hurt(g, u) : 0;
    else if (k.has('energy')) s = u.def.energy && u.energy < u.def.energy * 0.4 ? 1 : 0;
    else if (sh.buff) s = fighting(g, u) && u.def.weapons ? (u.def.supply ?? 1) : 0;
    if (s > bs) {
      bs = s;
      best = u;
    }
  }
  return best ? { ab, t: best, x: best.x, y: best.y, score: bs } : null;
}

function cloakedNear(g: Game, e: Entity, ab: AbilityDef, r: number): CastPlan | null {
  const team = g.players[e.owner]!.team;
  for (const u of g.unitsNear(e.x, e.y, r, [])) {
    if (!g.isEnemy(e.owner, u.owner) || u.inside || !isCloaked(u)) continue;
    if (g.vision.detectedAt(team, u.x, u.y)) continue;
    return { ab, x: u.x, y: u.y, score: 1 };
  }
  return null;
}
