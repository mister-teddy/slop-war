import { TICK_RATE, TILE } from './constants.ts';
import { unitId } from './data/adapter.ts';
import { ABILITY_DEFS, DEFS, RACES, RESEARCH_DEFS, staysToBuild } from './data/index.ts';
import type { Entity, Order } from './entity.ts';
import type { Game } from './game.ts';
import { dist } from './math.ts';
import { maxHp, priceFor } from './stats.ts';
import type { Command } from './types.ts';
import { fellingWeapon, weaponFor } from './systems/combat.ts';
import { cancelSlot, enqueue, limitError, supplyError } from './systems/structures.ts';
import { canPlace } from './systems/placement.ts';
import { castAbility, useInstant } from './systems/abilities.ts';
import { canRepairTarget } from './systems/units.ts';
import { canBoard, canCarry, focusBunker, unloadAll, unloadOne } from './systems/cargo.ts';

export const MAX_IDS = 400;
/** queued (shift) orders per unit */
const MAX_ORDERS = 32;
const MERGE_REACH = 4 * TILE;

/** Structured SW8xxx command rejection returned to bots in `ctx.lastErrors`. */
export interface CommandRejection {
  code: string;
  command: string;
  message: string;
  hint?: string;
  /** Nearest valid tile coordinate when placement or movement fails. */
  nearestValid?: { x: number; y: number };
}

function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function rej(
  code: string,
  command: string,
  message: string,
  hint?: string,
  nearestValid?: { x: number; y: number },
): CommandRejection {
  return { code, command, message, ...(hint ? { hint } : {}), ...(nearestValid ? { nearestValid } : {}) };
}

/** Map an engine error string from enqueue/affordError/canPlace to a structured SW8xxx code. */
function classifyEngineErr(
  command: string,
  msg: string,
  hint?: string,
  nearestValid?: { x: number; y: number },
): CommandRejection {
  const low = msg.toLowerCase();
  if (low.startsWith('requires ')) return rej('SW8006', command, msg, hint);
  if (low.includes('minerals') || low.includes('gas') || low.includes('supply') || low.includes('build more') || low.includes('need more')) {
    return rej('SW8007', command, msg, hint);
  }
  if (low.includes('energy') || low.includes('cooling down') || low.includes('must target') || low.includes('cannot target')) {
    return rej('SW8009', command, msg, hint);
  }
  if (low.includes('place') || low.includes('blocked') || low.includes('geyser') || low.includes('power field') || low.includes('ground') || low.includes('buildable')) {
    return rej('SW8008', command, msg, hint, nearestValid);
  }
  return rej('SW8010', command, msg, hint);
}

/** Find a nearby valid build placement tile within `maxR` tiles of `(tx, ty)`. */
export function findNearestBuildTile(
  g: Game,
  pi: number,
  defId: string,
  tx: number,
  ty: number,
  workerId?: number,
  maxR = 10,
): { x: number; y: number } | undefined {
  if (!canPlace(g, pi, defId, tx, ty, workerId)) return { x: tx, y: ty };
  for (let r = 1; r <= maxR; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const nx = tx + dx;
        const ny = ty + dy;
        if (!canPlace(g, pi, defId, nx, ny, workerId)) return { x: nx, y: ny };
      }
    }
  }
  return undefined;
}

/** Suggest closest valid key from `candidates` (tiny Levenshtein). */
function closestId(input: string, candidates: readonly string[]): string | undefined {
  let best: string | undefined;
  let bestD = 4;
  for (const c of candidates) {
    if (Math.abs(c.length - input.length) > 3) continue;
    const m = input.length;
    const n = c.length;
    const dp = new Array<number>(n + 1);
    for (let j = 0; j <= n; j++) dp[j] = j;
    for (let i = 1; i <= m; i++) {
      let prev = dp[0]!;
      dp[0] = i;
      for (let j = 1; j <= n; j++) {
        const tmp = dp[j]!;
        dp[j] = input[i - 1] === c[j - 1] ? prev : 1 + Math.min(prev, dp[j]!, dp[j - 1]!);
        prev = tmp;
      }
    }
    const d = dp[n]!;
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

/** Does `e` listen to the person in seat `pi`, or to its `bot`? With both there, the person has the variants and the bot everyone else. */
export const obeys = (g: Game, pi: number, e: Entity, bot = false): boolean =>
  e.owner === pi && (bot ? !e.variant : e.variant || !g.bots.some((b) => b.pi === pi));

/** Can a person take `e` from its bot? Not while it rides in a transport or a building. */
export const canTake = (e: Entity): boolean => (e.isBuilding || e.def.kind === 'unit') && !e.carrier && !e.mother;

/** Would `e` follow that person's order? A unit their bot plays does too, and is theirs from then on. */
export const heeds = (g: Game, pi: number, e: Entity): boolean => obeys(g, pi, e) || (e.owner === pi && canTake(e));

/** The ability an order names: by its id, else by its key on a selected unit, else on any of the race for a refusal to name. */
function abilityIn(g: Game, pi: number, ids: unknown, name: string): string {
  if (ABILITY_DEFS[name]) return name;
  const key = name.slice(name.indexOf('#') + 1);
  for (const id of Array.isArray(ids) ? ids : []) {
    const e = g.get(id);
    const found = e?.owner === pi && e.def.abilities?.find((a) => ABILITY_DEFS[a]?.key === key);
    if (found) return found;
  }
  return Object.values(ABILITY_DEFS).find((a) => a.race === g.players[pi]!.race && a.key === key)?.id ?? name;
}

/**
 * The order with full ids. What it makes is always of the seat's own race, whichever race it names: bots
 * give the key alone, and matches queued before races had owners name theirs by its id.
 */
export function inFull(g: Game, pi: number, cmd: Command): Command {
  const own = (id: string) => unitId(g.players[pi]!.race, String(id).slice(String(id).lastIndexOf(':') + 1));
  switch (cmd.c) {
    case 'build':
    case 'train':
    case 'morph':
      return { ...cmd, d: own(cmd.d) };
    case 'research':
      return { ...cmd, r: own(cmd.r) };
    case 'ability':
      return { ...cmd, a: abilityIn(g, pi, cmd.ids, String(cmd.a)) };
    default:
      return cmd;
  }
}

/** Apply a player command. Every client runs this identically (lockstep). */
export function applyCommand(g: Game, pi: number, cmd: Command): void {
  if (g.players[pi] && cmd && typeof cmd === 'object') applyCommandDetailed(g, pi, inFull(g, pi, cmd));
}

/** Apply an order `inFull` and return a structured `CommandRejection` (`SW8xxx`) if it was rejected, or `null` on success. */
export function applyCommandDetailed(g: Game, pi: number, cmd: Command, bot = false): CommandRejection | null {
  const p = g.players[pi]!;
  if (cmd.c === 'surrender' || cmd.c === 'leave') {
    if (cmd.c === 'leave') p.left = true;
    g.defeat(pi);
    return null;
  }
  const own = (ids: unknown): Entity[] => {
    if (!Array.isArray(ids)) return [];
    const out: Entity[] = [];
    for (const id of ids.slice(0, MAX_IDS)) {
      if (!isNum(id)) continue;
      const e = g.get(id);
      if (!e || !(bot ? obeys(g, pi, e, bot) : heeds(g, pi, e)) || e.inside || out.includes(e)) continue;
      if (!bot && !obeys(g, pi, e)) e.takenBy = pi;
      out.push(e);
    }
    return out;
  };
  /** Tells the person at the controls. A bot reads it in `ctx.lastErrors`. */
  const warn = (msg: string): void => {
    if (!bot) g.error(pi, msg);
  };
  const mobile = (es: Entity[]) =>
    es.filter((e) => e.isUnit && e.def.kind === 'unit' && (e.def.speed ?? 0) > 0 && !e.morphTo);

  const setOrder = (e: Entity, o: Order, q: boolean | undefined) => {
    if (q && e.orders.length > 0) {
      if (e.orders.length < MAX_ORDERS) e.orders.push(o);
      return;
    }
    e.orders = [o];
    e.ost = 0;
    e.path = null;
    e.target = 0;
    e.holdPos = false;
    e.arrived = false;
    e.stuckT = 0;
  };

  switch (cmd.c) {
    case 'move':
    case 'amove':
    case 'patrol': {
      if (!isNum(cmd.x) || !isNum(cmd.y)) {
        return rej('SW8001', cmd.c, `'${cmd.c}' requires finite numeric (x, y) coordinates.`);
      }
      const owned = own(cmd.ids);
      const units = mobile(owned);
      if (!units.length) {
        return rej('SW8002', cmd.c, `'${cmd.c}' rejected: no mobile owned units in ids (${owned.length} owned, 0 mobile).`);
      }
      // Check ground unpathability hint (still issue the order if air units exist, or reject cleanly if all ground and destination is out of bounds/cliff)
      const tx = Math.floor(cmd.x / TILE);
      const ty = Math.floor(cmd.y / TILE);
      const allGround = units.every((u) => !u.air);
      if (allGround && (tx < 0 || ty < 0 || tx >= g.map.w || ty >= g.map.h)) {
        const cx = Math.max(0, Math.min(g.map.w - 1, tx));
        const cy = Math.max(0, Math.min(g.map.h - 1, ty));
        return rej(
          'SW8008',
          cmd.c,
          `'${cmd.c}' rejected: (${tx}, ${ty}) is outside map bounds (${g.map.w}x${g.map.h}).`,
          `Clamp coordinates within [0..${g.map.w - 1}, 0..${g.map.h - 1}].`,
          { x: cx, y: cy },
        );
      }
      if (allGround && !g.walkable(tx, ty)) {
        const pt = g.grid.nearestFreePoint(cmd.x, cmd.y, 1, 16);
        const nv = pt ? { x: Math.round((pt.x / TILE) * 10) / 10, y: Math.round((pt.y / TILE) * 10) / 10 } : undefined;
        // Still apply move order for human clicks (existing engine clamps/paths to nearest),
        // while returning an advisory rejection only when the target tile is completely unwalkable and unreachable.
        if (!pt) {
          return rej(
            'SW8008',
            cmd.c,
            `'${cmd.c}' rejected: (${tx}, ${ty}) is unpathable terrain.`,
            'Choose a walkable tile (check ctx.map.walkable(tx, ty)).',
          );
        }
        const pts = formation(units, pt.x, pt.y);
        const gid = g.groupSeq++;
        units.forEach((u, i) => {
          const [x, y] = pts[i]!;
          u.group = gid;
          u.groupN = units.length;
          if (cmd.c === 'move') setOrder(u, { t: 'move', x, y, target: 0 }, cmd.q);
          else if (cmd.c === 'amove') setOrder(u, { t: 'amove', x, y }, cmd.q);
          else setOrder(u, { t: 'patrol', x, y, x2: u.x, y2: u.y }, cmd.q);
        });
        return rej(
          'SW8008',
          cmd.c,
          `'${cmd.c}' target (${tx}, ${ty}) is unpathable; routed to nearest reachable point (${nv!.x}, ${nv!.y}).`,
          `Check ctx.map.walkable(tx, ty) before issuing ground moves.`,
          nv,
        );
      }
      const pts = formation(units, cmd.x, cmd.y);
      const gid = g.groupSeq++;
      units.forEach((u, i) => {
        const [x, y] = pts[i]!;
        u.group = gid;
        u.groupN = units.length;
        if (cmd.c === 'move') setOrder(u, { t: 'move', x, y, target: 0 }, cmd.q);
        else if (cmd.c === 'amove') setOrder(u, { t: 'amove', x, y }, cmd.q);
        else setOrder(u, { t: 'patrol', x, y, x2: u.x, y2: u.y }, cmd.q);
      });
      return null;
    }
    case 'smart': {
      if (!isNum(cmd.x) || !isNum(cmd.y)) return rej('SW8001', 'smart', `'smart' requires finite (x, y).`);
      const all = own(cmd.ids);
      if (!all.length) return rej('SW8002', 'smart', `'smart' rejected: no valid owned entities.`);
      const t = isNum(cmd.t) ? g.get(cmd.t) : undefined;
      for (const b of all) {
        if (b.isBuilding && b.built && (b.def.produces || b.def.spawnsCubs)) b.rally = { x: cmd.x, y: cmd.y, target: t && t !== b ? t.id : 0 };
        if (t && g.isEnemy(pi, t.owner)) {
          if (b.def.bunker) focusBunker(g, b, t);
          else if (b.isUnit && !(b.def.speed ?? 0) && b.def.weapons && weaponFor(b, t) >= 0) b.target = t.id;
        }
      }
      const units = mobile(all);
      const movers: Entity[] = [];
      const tx = Math.floor(cmd.x / TILE);
      const ty = Math.floor(cmd.y / TILE);
      const tree = !t && g.treeAt(tx, ty);
      for (const u of units) {
        if (!t) {
          if (tree && !u.air && fellingWeapon(u) >= 0) setOrder(u, { t: 'fell', tx, ty }, cmd.q);
          else movers.push(u);
          continue;
        }
        if (t.isResource || (t.def.refinery && t.owner === pi)) {
          if (u.def.worker && (t.def.kind === 'mineral' || t.def.refinery || (t.def.kind === 'geyser' && g.get(t.link)?.owner === pi))) {
            setOrder(u, { t: 'gather', target: t.id }, cmd.q);
          } else movers.push(u);
          continue;
        }
        if (g.isEnemy(pi, t.owner)) {
          if (weaponFor(u, t) >= 0) setOrder(u, { t: 'attack', target: t.id }, cmd.q);
          else setOrder(u, { t: 'move', x: t.x, y: t.y, target: t.id }, cmd.q);
          continue;
        }
        if (u.def.worker && t.owner === pi) {
          if (staysToBuild(u.def.race) && t.isBuilding && !t.built && t.def.race === u.def.race) {
            setOrder(u, { t: 'construct', target: t.id }, cmd.q);
            continue;
          }
          if (u.carry > 0 && t.def.depot && t.built) {
            setOrder(u, { t: 'return' }, cmd.q);
            continue;
          }
        }
        if (canRepairTarget(g, u, t) && t.hp < maxHp(t, g.players[t.owner])) {
          setOrder(u, { t: 'repair', target: t.id }, cmd.q);
          continue;
        }
        if (t.owner === pi && t !== u) {
          if (t.def.cargo && canBoard(g, u, t)) {
            setOrder(u, { t: 'load', target: t.id }, cmd.q);
            continue;
          }
          if (u.def.cargo && canBoard(g, t, u)) {
            setOrder(u, { t: 'pickup', target: t.id }, cmd.q);
            continue;
          }
        }
        if (t.isUnit && t !== u) setOrder(u, { t: 'move', x: t.x, y: t.y, target: t.id }, cmd.q);
        else movers.push(u);
      }
      if (movers.length) {
        const pts = formation(movers, cmd.x, cmd.y);
        const gid = g.groupSeq++;
        movers.forEach((u, i) => {
          u.group = gid;
          u.groupN = movers.length;
          setOrder(u, { t: 'move', x: pts[i]![0], y: pts[i]![1], target: 0 }, cmd.q);
        });
      }
      return null;
    }
    case 'attack': {
      const t = isNum(cmd.t) ? g.get(cmd.t) : undefined;
      if (!t) return rej('SW8003', 'attack', `'attack' rejected: target entity #${String(cmd.t)} does not exist or is dead.`);
      const all = own(cmd.ids);
      if (!all.length) return rej('SW8002', 'attack', `'attack' rejected: no valid owned units in ids.`);
      let issued = 0;
      for (const u of mobile(all)) {
        // any target, your own included: how a player breaks out of their own wall
        if (u !== t && !t.isResource && weaponFor(u, t) >= 0) {
          setOrder(u, { t: 'attack', target: t.id }, cmd.q);
          issued++;
        } else {
          setOrder(u, { t: 'move', x: t.x, y: t.y, target: t.isUnit ? t.id : 0 }, cmd.q);
          issued++;
        }
      }
      if (g.isEnemy(pi, t.owner)) {
        for (const b of all) {
          if ((b.isBuilding || !(b.def.speed ?? 0)) && b.def.weapons && weaponFor(b, t) >= 0) {
            b.target = t.id;
            if (b.isUnit) b.orders = [];
            issued++;
          }
          if (b.def.bunker) {
            focusBunker(g, b, t);
            issued++;
          }
        }
      }
      return issued > 0 ? null : rej('SW8005', 'attack', `'attack' rejected: selected entities cannot attack ${t.def.key} (#${t.id}).`);
    }
    case 'stop': {
      const all = own(cmd.ids);
      if (!all.length) return rej('SW8002', 'stop', `'stop' rejected: no valid owned entities.`);
      for (const u of all) {
        if (u.def.bunker) focusBunker(g, u, undefined);
        if (!u.isUnit) continue;
        u.orders = [];
        u.ost = 0;
        u.path = null;
        u.target = 0;
        u.holdPos = false;
      }
      return null;
    }
    case 'hold': {
      const all = own(cmd.ids).filter((u) => u.isUnit && u.def.kind === 'unit');
      if (!all.length) return rej('SW8002', 'hold', `'hold' rejected: no valid owned units.`);
      for (const u of all) {
        setOrder(u, { t: 'hold' }, false);
        u.holdPos = true;
      }
      return null;
    }
    case 'gather': {
      const t = isNum(cmd.t) ? g.get(cmd.t) : undefined;
      if (!t || !gatherable(g, pi, t)) {
        return rej('SW8003', 'gather', `'gather' rejected: target #${String(cmd.t)} is not a gatherable mineral or own refinery.`);
      }
      const workers = own(cmd.ids).filter((u) => u.def.worker && !u.morphTo);
      if (!workers.length) return rej('SW8005', 'gather', `'gather' rejected: no owned workers in selection.`);
      for (const u of workers) setOrder(u, { t: 'gather', target: t.id }, cmd.q);
      return null;
    }
    case 'return': {
      const workers = own(cmd.ids).filter((u) => u.def.worker && u.carry > 0);
      if (!workers.length) return rej('SW8005', 'return', `'return' rejected: no selected workers are carrying resources.`);
      for (const u of workers) setOrder(u, { t: 'return' }, cmd.q);
      return null;
    }
    case 'repair': {
      const t = isNum(cmd.t) ? g.get(cmd.t) : undefined;
      if (!t) return rej('SW8003', 'repair', `'repair' rejected: target #${String(cmd.t)} not found.`);
      let ok = false;
      for (const u of own(cmd.ids)) {
        if (!u.def.worker) continue;
        if (t.isBuilding && !t.built && t.owner === pi && t.def.race === u.def.race && staysToBuild(u.def.race)) {
          setOrder(u, { t: 'construct', target: t.id }, cmd.q);
          ok = true;
        } else if (canRepairTarget(g, u, t)) {
          setOrder(u, { t: 'repair', target: t.id }, cmd.q);
          ok = true;
        }
      }
      return ok ? null : rej('SW8005', 'repair', `'repair' rejected: selected units cannot repair ${t.def.key}.`);
    }
    case 'build': {
      const d = DEFS[cmd.d];
      if (d?.kind !== 'building') {
        const bKeys = Object.values(DEFS).filter((x) => x.kind === 'building' && x.race === p.race).map((x) => x.key);
        const sug = closestId(cmd.d.split(':')[1]!, bKeys);
        return rej(
          'SW8004',
          'build',
          `'build ${cmd.d}' rejected: unknown building for race '${p.race}'.`,
          sug ? `Did you mean '${sug}'? Buildings in '${p.race}': ${bKeys.join(', ')}.` : `Buildings in '${p.race}': ${bKeys.join(', ')}.`,
        );
      }
      if (!isNum(cmd.tx) || !isNum(cmd.ty)) {
        return rej('SW8001', 'build', `'build ${d.key}' rejected: tile coordinates (tx, ty) must be finite numbers.`);
      }
      if (d.counts) {
        return rej('SW8005', 'build', `'build ${d.key}' rejected: '${d.key}' is a morph upgrade, not placed directly.`, `Use morph() on its base structure instead.`);
      }
      const workers = own(cmd.ids).filter((u) => u.def.worker && u.def.race === p.race && !u.morphTo);
      if (!workers.length) {
        return rej('SW8005', 'build', `'build ${d.key}' rejected: no available worker of race '${p.race}' in selection.`);
      }
      const cx = (cmd.tx + d.size![0] / 2) * TILE;
      const cy = (cmd.ty + d.size![1] / 2) * TILE;
      workers.sort((a, b) => dist(a.x, a.y, cx, cy) - dist(b.x, b.y, cx, cy) || a.id - b.id);
      const w = workers[0]!;
      if (!g.techMet(p, d.requires)) {
        const msg = `Requires ${g.missingTech(p, d.requires)}`;
        warn(msg);
        const have = Object.keys(p.tech).map((id) => DEFS[id]?.key ?? id);
        return rej('SW8006', 'build', `'build ${d.key}' rejected: ${msg}.`, `You currently have: ${have.join(', ') || 'none'}.`);
      }
      const afford = g.affordError(p, d.cost);
      if (afford) {
        warn(afford);
        return rej('SW8007', 'build', `'build ${d.key}' rejected: ${afford} (need ${d.cost.m}m/${d.cost.g}g, have ${Math.floor(p.minerals)}m/${Math.floor(p.gas)}g).`);
      }
      const placeErr = canPlace(g, pi, d.id, cmd.tx, cmd.ty, w.id);
      if (placeErr) {
        warn(placeErr);
        const nv = findNearestBuildTile(g, pi, d.id, cmd.tx, cmd.ty, w.id);
        return rej(
          'SW8008',
          'build',
          `'build ${d.key}' at (${cmd.tx}, ${cmd.ty}) rejected: ${placeErr}.`,
          nv ? `Nearest valid tile: (${nv.x}, ${nv.y}). Use ctx.map.findPlacement('${d.key}', pos).` : `Use ctx.map.findPlacement('${d.key}', pos) to locate buildable space.`,
          nv,
        );
      }
      setOrder(w, { t: 'build', def: d.id, tx: cmd.tx, ty: cmd.ty }, cmd.q);
      return null;
    }
    case 'uproot': {
      const blds = own(cmd.ids).filter((b) => b.isBuilding && b.def.uproot);
      if (!blds.length) return rej('SW8005', 'uproot', `'uproot' rejected: no selected building can walk.`);
      for (const b of blds) {
        const err = enqueue(g, b, 'uproot', b.def.uproot!);
        if (err) {
          warn(err);
          return classifyEngineErr('uproot', `'uproot ${b.def.key}' rejected: ${err}.`);
        }
      }
      return null;
    }
    case 'root': {
      const e = own([cmd.id])[0];
      if (!e?.rootsAs) return rej('SW8005', 'root', `'root' rejected: #${String(cmd.id)} is not one of your walking buildings.`);
      if (!isNum(cmd.tx) || !isNum(cmd.ty)) return rej('SW8001', 'root', `'root' rejected: tile coordinates (tx, ty) must be finite numbers.`);
      const err = canPlace(g, pi, e.rootsAs, cmd.tx, cmd.ty, e.id);
      if (err) {
        warn(err);
        const nv = findNearestBuildTile(g, pi, e.rootsAs, cmd.tx, cmd.ty, e.id);
        return rej('SW8008', 'root', `'root ${DEFS[e.rootsAs]!.key}' at (${cmd.tx}, ${cmd.ty}) rejected: ${err}.`, nv ? `Nearest valid tile: (${nv.x}, ${nv.y}).` : undefined, nv);
      }
      setOrder(e, { t: 'root', tx: cmd.tx, ty: cmd.ty }, cmd.q);
      return null;
    }
    case 'fell': {
      if (!isNum(cmd.tx) || !isNum(cmd.ty) || !g.treeAt(cmd.tx, cmd.ty)) return rej('SW8003', 'fell', `'fell' rejected: no tree stands on (${String(cmd.tx)}, ${String(cmd.ty)}).`);
      const units = mobile(own(cmd.ids)).filter((u) => fellingWeapon(u) >= 0);
      if (!units.length) return rej('SW8005', 'fell', `'fell' rejected: no selected unit has a weapon that hits the ground.`);
      for (const u of units) setOrder(u, { t: 'fell', tx: cmd.tx, ty: cmd.ty }, cmd.q);
      return null;
    }
    case 'train': {
      const d = DEFS[cmd.d];
      if (d?.kind !== 'unit' || d.trainable === false) {
        const uKeys = Object.values(DEFS).filter((x) => x.kind === 'unit' && x.race === p.race && x.trainable !== false && !x.base).map((x) => x.key);
        const sug = closestId(cmd.d.split(':')[1]!, uKeys);
        return rej(
          'SW8004',
          'train',
          `'train ${cmd.d}' rejected: unknown trainable unit for race '${p.race}'.`,
          sug ? `Did you mean '${sug}'? Trainable units: ${uKeys.join(', ')}.` : `Trainable units: ${uKeys.join(', ')}.`,
        );
      }
      const owned = own(cmd.ids);
      const blds = owned.filter((b) => b.isBuilding && b.built && b.def.produces?.includes(d.id));
      if (!blds.length) {
        const validProducers = Object.values(DEFS).filter((x) => x.kind === 'building' && x.produces?.includes(d.id)).map((x) => x.key);
        return rej(
          'SW8005',
          'train',
          `'train ${d.key}' rejected: selected building(s) cannot train '${d.key}' (or are still under construction).`,
          validProducers.length ? `'${d.key}' is trained at: ${validProducers.join(', ')}.` : undefined,
        );
      }
      if (blds[0]!.def.spawnsCubs) {
        return trainFromCubs(g, pi, blds, d.id, warn);
      }
      const ready = blds.filter((b) => !b.def.needsPower || b.powered);
      if (!ready.length) {
        warn('Structure is unpowered');
        return rej('SW8010', 'train', `'train ${d.key}' rejected: structure is unpowered.`, 'Build a supply/field structure nearby.');
      }
      ready.sort((a, b) => a.queue.length - b.queue.length || a.id - b.id);
      const err = enqueue(g, ready[0]!, 'unit', d.id);
      if (err) {
        warn(err);
        return classifyEngineErr('train', `'train ${d.key}' rejected: ${err}.`);
      }
      return null;
    }
    case 'research': {
      const rdef = RESEARCH_DEFS[cmd.r];
      if (!rdef) {
        const rKeys = Object.values(RESEARCH_DEFS).filter((x) => x.race === p.race).map((x) => x.key);
        const sug = closestId(cmd.r.split(':')[1]!, rKeys);
        return rej(
          'SW8004',
          'research',
          `'research ${cmd.r}' rejected: no such upgrade in race '${p.race}'.`,
          sug ? `Did you mean '${sug}'? Available: ${rKeys.join(', ') || 'none'}.` : `Available upgrades: ${rKeys.join(', ') || 'none'}.`,
        );
      }
      const blds = own(cmd.ids).filter((b) => b.isBuilding && b.built && b.def.researches?.includes(cmd.r));
      if (!blds.length) {
        const valid = Object.values(DEFS).filter((x) => x.researches?.includes(cmd.r)).map((x) => x.key);
        return rej(
          'SW8005',
          'research',
          `'research ${rdef.key}' rejected: selected building cannot research '${rdef.key}'.`,
          valid.length ? `Research '${rdef.key}' at: ${valid.join(', ')}.` : undefined,
        );
      }
      blds.sort((a, b) => a.queue.length - b.queue.length || a.id - b.id);
      const err = enqueue(g, blds[0]!, 'research', cmd.r);
      if (err) {
        warn(err);
        return classifyEngineErr('research', `'research ${rdef.key}' rejected: ${err}.`);
      }
      return null;
    }
    case 'morph': {
      const d = DEFS[cmd.d];
      if (!d) {
        return rej('SW8004', 'morph', `'morph ${cmd.d}' rejected: unknown morph target for race '${p.race}'.`);
      }
      const sel = own(cmd.ids);
      const blds = sel.filter((b) => b.isBuilding && b.built && b.def.morphs?.includes(d.id) && !b.queue.some((q) => q.kind === 'morph'));
      if (blds.length) {
        const err = enqueue(g, blds[0]!, 'morph', d.id);
        if (err) {
          warn(err);
          return classifyEngineErr('morph', `'morph ${d.key}' rejected: ${err}.`);
        }
        return null;
      }
      let morphed = 0;
      const ready = sel.filter((u) => u.isUnit && u.def.unitMorphs?.includes(d.id) && !u.morphTo);
      const taken = new Set<number>();
      for (const u of ready) {
        if (taken.has(u.id)) continue;
        const partners = d.mergeFrom ? mergePartners(g, u, d.mergeFrom, ready, taken) : [];
        if (!partners) continue;
        const more = (d.supply ?? 0) - (u.def.supply ?? 0) - partners.reduce((a, o) => a + (o.def.supply ?? 0), 0);
        const cost = p.growsFree ? { m: 0, g: 0 } : d.cost;
        const err = p.growsFree
          ? null
          : (g.techMet(p, d.requires) ? null : `Requires ${g.missingTech(p, d.requires)}`) ??
            limitError(g, pi, d.id) ??
            g.affordError(p, cost) ??
            (more > 0 && p.supplyUsed + more > p.supplyMax ? supplyError(g, p) : null);
        if (err) {
          warn(err);
          return classifyEngineErr('morph', `'morph ${d.key}' rejected: ${err}.`);
        }
        g.spend(p, cost);
        p.supplyUsed += Math.max(0, more);
        // a walker grows where its walking part stands: the flying one may hover over a cliff
        const body = [u, ...partners].find((o) => o.air === !!d.air) ?? u;
        const joined = [u, ...partners].filter((o) => o !== body);
        taken.add(body.id);
        for (const o of joined) {
          taken.add(o.id);
          g.removeSilently(o);
        }
        body.mergedIn = joined.map((o) => o.def.base ?? o.def.id);
        body.morphTo = d.id;
        body.morphT = 0;
        body.morphTotal = Math.round(d.time * TICK_RATE);
        body.morphCost = cost;
        body.orders = [];
        body.path = null;
        body.target = 0;
        morphed++;
      }
      if (morphed === 0 && d.mergeFrom && ready.length) {
        const recipe = d.mergeFrom.map((m) => DEFS[m]?.key ?? m).join(' + ');
        return rej('SW8005', 'morph', `'morph ${d.key}' rejected: '${d.key}' needs ${recipe} within ${MERGE_REACH / TILE} tiles of each other.`);
      }
      return morphed > 0 ? null : rej('SW8005', 'morph', `'morph ${d.key}' rejected: no selected unit/building can morph into '${d.key}'.`);
    }
    case 'cancel': {
      const e = own([cmd.id])[0];
      if (!e || !isNum(cmd.slot)) {
        return rej('SW8002', 'cancel', `'cancel' rejected: invalid owned building id or slot.`);
      }
      cancelSlot(g, e, cmd.slot);
      return null;
    }
    case 'rally': {
      if (!isNum(cmd.x) || !isNum(cmd.y)) return rej('SW8001', 'rally', `'rally' requires finite (x, y).`);
      const t = isNum(cmd.t) ? g.get(cmd.t) : undefined;
      const blds = own(cmd.ids).filter((b) => b.isBuilding && (b.def.produces || b.def.spawnsCubs));
      if (!blds.length) return rej('SW8005', 'rally', `'rally' rejected: no production buildings selected.`);
      for (const b of blds) b.rally = { x: cmd.x, y: cmd.y, target: t && t !== b ? t.id : 0 };
      return null;
    }
    case 'take': {
      for (const id of Array.isArray(cmd.ids) ? cmd.ids.slice(0, MAX_IDS) : []) {
        const e = g.get(id);
        if (e?.owner === pi && canTake(e) && !obeys(g, pi, e)) e.takenBy = pi;
      }
      return null;
    }
    case 'autocast': {
      const all = own(cmd.ids);
      if (!all.length) return rej('SW8002', 'autocast', `'autocast' rejected: no valid owned units.`);
      for (const u of all) u.autocast = !!cmd.on;
      return null;
    }
    case 'load': {
      const t = isNum(cmd.t) ? g.get(cmd.t) : undefined;
      if (!t || t.owner !== pi) return rej('SW8003', 'load', `'load' rejected: target #${String(cmd.t)} not found or not owned.`);
      const sel = own(cmd.ids);
      if (!sel.length) return rej('SW8002', 'load', `'load' rejected: no valid owned units selected.`);
      if (t.def.cargo) {
        if (!canCarry(g, t)) {
          const msg = t.def.cargoReq ? `Requires ${RESEARCH_DEFS[t.def.cargoReq]?.name ?? 'research'}` : 'Cannot load units';
          warn(msg);
          return classifyEngineErr('load', `'load' rejected: ${msg}.`);
        }
        const fit = mobile(sel).filter((u) => canBoard(g, u, t, false));
        const go = fit.filter((u) => canBoard(g, u, t));
        for (const u of go) setOrder(u, { t: 'load', target: t.id }, cmd.q);
        if (!go.length) {
          const msg = fit.length ? 'Not enough room' : "Those units can't go in there";
          warn(msg);
          return rej('SW8010', 'load', `'load' rejected: ${msg}.`);
        }
        return null;
      }
      const carriers = sel.filter((c) => c.isUnit && canBoard(g, t, c));
      if (!carriers.length) {
        const msg =
          sel.some((c) => c.def.cargo && canCarry(g, c)) && canBoard(g, t, sel.find((c) => c.def.cargo)!, false)
            ? 'Not enough room'
            : "Can't load that unit";
        warn(msg);
        return rej('SW8010', 'load', `'load' rejected: ${msg}.`);
      }
      carriers.sort((a, b) => dist(a.x, a.y, t.x, t.y) - dist(b.x, b.y, t.x, t.y) || a.id - b.id);
      setOrder(carriers[0]!, { t: 'pickup', target: t.id }, cmd.q);
      return null;
    }
    case 'unload': {
      const carriers = own(cmd.ids).filter((c) => !!c.def.cargo);
      if (!carriers.length) return rej('SW8005', 'unload', `'unload' rejected: no transports or bunkers selected.`);
      for (const c of carriers) {
        if (isNum(cmd.u)) {
          const u = g.get(cmd.u);
          if (u && u.carrier === c.id && !unloadOne(g, c, u)) {
            warn('Unable to unload here');
            return rej('SW8008', 'unload', `'unload' rejected: unable to unload at carrier's current position.`);
          }
          continue;
        }
        if (c.isBuilding) {
          unloadAll(g, c);
          continue;
        }
        if (!c.cargo.length && !cmd.q) continue;
        let x = isNum(cmd.x) ? cmd.x : c.x;
        let y = isNum(cmd.y) ? cmd.y : c.y;
        x = Math.max(0, Math.min(g.map.w * TILE - 1, x));
        y = Math.max(0, Math.min(g.map.h * TILE - 1, y));
        const pt = g.grid.nearestFreePoint(x, y, 1, 24);
        if (pt && dist(pt.x, pt.y, x, y) <= 6 * TILE) {
          x = pt.x;
          y = pt.y;
        }
        setOrder(c, { t: 'unload', x, y }, cmd.q);
      }
      return null;
    }
    case 'ability': {
      const ab = ABILITY_DEFS[cmd.a];
      if (!ab) {
        return rej('SW8004', 'ability', `'cast ${cmd.a}' rejected: unknown ability id.`);
      }
      const owned = own(cmd.ids);
      if (!owned.length) {
        return rej('SW8002', 'ability', `'cast ${ab.key}' rejected: no valid owned casters selected.`);
      }
      const casters = owned.filter((e) => e.def.abilities?.includes(ab.id) && (!e.isBuilding || e.built) && !e.morphTo);
      if (!casters.length) {
        const sample = owned[0]!;
        const avail = (sample.def.abilities ?? []).map((id) => ABILITY_DEFS[id]?.key ?? id);
        return rej(
          'SW8005',
          'ability',
          `'cast ${ab.key}' rejected: ${sample.def.key} (#${sample.id}) does not have ability '${ab.key}'.`,
          `Available abilities on ${sample.def.key}: ${avail.join(', ') || '(none)'}.`,
        );
      }
      if (ab.requires && !p.has(ab.requires)) {
        const msg = `Requires ${RESEARCH_DEFS[ab.requires]?.name ?? 'research'}`;
        warn(msg);
        return rej('SW8006', 'ability', `'cast ${ab.key}' rejected: ${msg}.`);
      }
      if (ab.target === 'none') {
        let firstErr: string | null = null;
        let ok = false;
        for (const e of casters) {
          const err = useInstant(g, e, ab.id);
          if (!err) ok = true;
          else if (!firstErr) firstErr = err;
        }
        if (firstErr && firstErr !== 'Ability is cooling down') warn(firstErr);
        return ok ? null : rej('SW8009', 'ability', `'cast ${ab.key}' rejected: ${firstErr ?? 'cannot cast right now'}.`);
      }
      const t = isNum(cmd.t) ? g.get(cmd.t) : undefined;
      const x = isNum(cmd.x) ? cmd.x : t?.x;
      const y = isNum(cmd.y) ? cmd.y : t?.y;
      if (x === undefined || y === undefined) {
        return rej('SW8009', 'ability', `'cast ${ab.key}' rejected: ability requires a target (${ab.target}).`);
      }
      if ((ab.target === 'unit' || ab.target === 'ally' || ab.target === 'enemy' || ab.target === 'own-building') && !t) {
        warn('Must target a unit');
        return rej('SW8009', 'ability', `'cast ${ab.key}' rejected: must target a valid ${ab.target} entity.`);
      }
      let chosen = casters;
      if (ab.energy) {
        const able = casters.filter((e) => e.energy >= ab.energy!);
        if (!able.length) {
          warn('Not enough energy');
          return rej('SW8009', 'ability', `'cast ${ab.key}' rejected: not enough energy (need ${ab.energy}).`);
        }
        able.sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y) || b.energy - a.energy || a.id - b.id);
        chosen = [able.find((e) => !(e.orders[0]?.t === 'ability' && (e.orders[0] as { ab: string }).ab === ab.id)) ?? able[0]!];
      } else if (ab.cooldown) {
        chosen = casters.filter((e) => !(e.cooldowns[ab.id] > 0));
        if (!chosen.length) {
          warn('Ability is cooling down');
          return rej('SW8009', 'ability', `'cast ${ab.key}' rejected: ability is cooling down.`);
        }
      }
      for (const e of chosen) {
        if (e.isBuilding) castAbility(g, e, ab, x, y, t);
        else setOrder(e, { t: 'ability', ab: ab.id, x, y, target: t ? t.id : 0 }, cmd.q);
      }
      return null;
    }
  }
}

/** Minerals, own finished refineries, and geysers under one. */
export function gatherable(g: Game, pi: number, t: Entity): boolean {
  if (t.def.kind === 'mineral') return true;
  if (t.def.refinery) return t.owner === pi;
  if (t.def.kind === 'geyser') return g.get(t.link)?.owner === pi;
  return false;
}

function trainFromCubs(g: Game, pi: number, hives: Entity[], unitId: string, warn: (msg: string) => void): CommandRejection | null {
  const p = g.players[pi]!;
  const d = DEFS[unitId]!;
  const { cost, time } = priceFor(p, d);
  const err = (g.techMet(p, d.requires) ? null : `Requires ${g.missingTech(p, d.requires)}`) ?? limitError(g, pi, d.id) ?? g.affordError(p, cost);
  if (err) {
    warn(err);
    return classifyEngineErr('train', `'train ${d.key}' rejected: ${err}.`);
  }
  const sup = (d.supply ?? 0) * (d.count ?? 1);
  if (sup > 0 && p.supplyUsed + sup > p.supplyMax) {
    const msg = supplyError(g, p);
    warn(msg);
    return rej('SW8007', 'train', `'train ${d.key}' rejected: ${msg}.`);
  }
  hives.sort((a, b) => b.cubs.length - a.cubs.length || a.id - b.id);
  const hive = hives[0]!;
  const cubId = hive.cubs.find((id) => g.get(id)?.def.kind === 'cub');
  const cub = cubId ? g.get(cubId) : undefined;
  if (!cub) {
    warn('No cubs available');
    return rej('SW8010', 'train', `'train ${d.key}' rejected: no eggs available at townhall.`);
  }
  g.spend(p, cost);
  p.supplyUsed += sup;
  hive.cubs.splice(hive.cubs.indexOf(cub.id), 1);
  const cocoon = DEFS[RACES[p.race]!.cocoon!]!;
  cub.takenBy = hive.takenBy;
  cub.def = cocoon;
  cub.r = cocoon.radius ?? 8;
  cub.hp = cocoon.hp;
  cub.morphTo = d.id;
  cub.morphT = 0;
  cub.morphTotal = Math.round(time * TICK_RATE);
  cub.morphCost = cost;
  cub.wantMove = false;
  return null;
}

/**
 * Destinations for a group move. If the group is compact and the target lies outside
 * its bounding box, units keep their relative positions ("magic box"); otherwise they
 * all head to the same point.
 */
export function formation(units: Entity[], x: number, y: number): [number, number][] {
  if (units.length <= 1) return units.map(() => [x, y]);
  let minX = 1e9;
  let minY = 1e9;
  let maxX = -1e9;
  let maxY = -1e9;
  let cx = 0;
  let cy = 0;
  for (const u of units) {
    cx += u.x;
    cy += u.y;
    if (u.x < minX) minX = u.x;
    if (u.y < minY) minY = u.y;
    if (u.x > maxX) maxX = u.x;
    if (u.y > maxY) maxY = u.y;
  }
  cx /= units.length;
  cy /= units.length;
  const inside = x >= minX && x <= maxX && y >= minY && y <= maxY;
  const compact = maxX - minX < 10 * TILE && maxY - minY < 10 * TILE;
  if (inside || !compact) return units.map(() => [x, y]);
  return units.map((u) => [x + (u.x - cx), y + (u.y - cy)]);
}

/** Units that join `u` in a merge: selected ones first, then any within reach that listen to the same one; null if one is missing. */
function mergePartners(g: Game, u: Entity, recipe: readonly string[], selected: Entity[], taken: Set<number>): Entity[] | null {
  const kind = (e: Entity) => e.def.base ?? e.def.id;
  const need = [...recipe];
  need.splice(need.indexOf(kind(u)), 1);
  const near = (o: Entity) => o !== u && o.alive && o.isUnit && !o.inside && !o.morphTo && !taken.has(o.id) && dist(u.x, u.y, o.x, o.y) <= MERGE_REACH;
  const byDist = (a: Entity, b: Entity) => dist(u.x, u.y, a.x, a.y) - dist(u.x, u.y, b.x, b.y) || a.id - b.id;
  const mine = g.unitsNear(u.x, u.y, MERGE_REACH, []).filter((o) => o.owner === u.owner && o.variant === u.variant && near(o));
  const pool = [...selected.filter(near).sort(byDist), ...mine.filter((o) => !selected.includes(o)).sort(byDist)];
  const out: Entity[] = [];
  for (const id of need) {
    const o = pool.find((x) => kind(x) === id && !out.includes(x));
    if (!o) return null;
    out.push(o);
  }
  return out;
}
