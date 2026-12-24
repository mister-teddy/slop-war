// Deterministic Unit Duel & Automatic "Strong Against / Weak Against" Counter Matrix.
//
// Powers two features with zero hand-written tables and zero stored replay blobs:
//  1. Counter matrix: pits any unit (base or vibe-coded!) in equal-budget clashes against
//     combat units across all registered races → auto-derives Strong Against & Weak Against.
//  2. Live Battle Lab / Unit Duel viewer: spawns `N vs M` (equal cost or custom count like
//     "50 Hawks vs 50 Rangers") on a flat deterministic arena and steps it live in the real
//     Slop War engine + canvas renderer!

import { planCast } from './systems/spells.ts';
import { CELLS_PER_TILE, TICK_RATE, TILE } from './constants.ts';
import { ABILITY_DEFS, DEFS, baseRaceIds, raceFxOf, worthOf } from './data/index.ts';
import type { EntityDef } from './data/types.ts';
import type { Entity } from './entity.ts';
import { Game } from './game.ts';
import { MapBuilder } from './map/builder.ts';
import type { GameMap } from './map/gamemap.ts';
import { clamp, dist } from './math.ts';
import { castAbility } from './systems/abilities.ts';
import { maxHp, maxShields } from './stats.ts';

export const DUEL_DEFAULT_BUDGET = 1500;
export const DUEL_MAX_TICKS = 70 * TICK_RATE;

export interface DuelUnitRef {
  race: string;
  unit: string;
}

export interface DuelSpec {
  a: DuelUnitRef;
  b: DuelUnitRef;
  /** Mineral-equivalent budget per side when explicit counts are omitted (default 1500). */
  budget?: number;
  /** Optional explicit unit counts (e.g. 50 vs 50) overriding budget calculation. */
  countA?: number;
  countB?: number;
  seed?: number;
}

export interface DuelResult {
  spec: DuelSpec;
  defA: string;
  defB: string;
  countA: number;
  countB: number;
  remainingA: number;
  remainingB: number;
  /** Remaining HP+shield fraction in [0, 1] for each side. */
  hpFracA: number;
  hpFracB: number;
  /** Net margin in [-1, 1]: +1 = A crushed with 0 damage, -1 = B crushed with 0 damage. */
  score: number;
  /** 0 = A won, 1 = B won, -1 = draw */
  winner: number;
  ticks: number;
  /** Whether side A can attack side B, and vice versa. */
  aCanHitB: boolean;
  bCanHitA: boolean;
}

export interface CounterMatrix {
  race: string;
  unit: string;
  defId: string;
  isAir: boolean;
  canHitGround: boolean;
  canHitAir: boolean;
  /** Top matchups where this unit wins decisively. */
  strongAgainst: DuelResult[];
  /** Bottom matchups where this unit loses decisively. */
  weakAgainst: DuelResult[];
  /** All simulated equal-budget matchups sorted best → worst. */
  all: DuelResult[];
}

let cachedDuelMap: GameMap | null = null;
export function duelArenaMap(): GameMap {
  if (cachedDuelMap) return cachedDuelMap;
  const b = new MapBuilder('battle-lab', 'Battle Lab Arena', 56, 36, 'none', 'tropic', 29);
  b.fillElev(0);
  b.base(5.5, 5.5, -2.3, { start: true });
  b.base(50.5, 30.5, 0.8, { start: true });
  cachedDuelMap = b.build();
  return cachedDuelMap;
}

/** Mineral-equivalent worth of a unit, for equal-budget fights. */
export function unitMineralValue(d: EntityDef): number {
  return Math.max(25, worthOf(d));
}

export function canUnitHit(attacker: EntityDef, target: EntityDef): boolean {
  const weapons = attacker.weapons ?? [];
  const wantsAir = !!target.air;
  if (weapons.some((w) => w.targets === 'both' || (wantsAir ? w.targets === 'air' : w.targets === 'ground'))) {
    return true;
  }
  // Check modes (e.g. braced artillery or landed flyers)
  for (const d of Object.values(DEFS)) {
    if (d.base !== attacker.id) continue;
    if ((d.weapons ?? []).some((w) => w.targets === 'both' || (wantsAir ? w.targets === 'air' : w.targets === 'ground'))) {
      return true;
    }
  }
  return false;
}

function isCombatUnit(d: EntityDef): boolean {
  if (d.kind !== 'unit' || d.base || d.worker || d.trainable === false) return false;
  return !!d.weapons?.length;
}

/** How many of each unit, by `race:unit`. */
export type Army = Readonly<Record<string, number>>;

/** The armies stand this far to the left and right of the middle between them, in tiles. */
const STAND = 6;
/** Free ground around each of them that is enough, in tiles. */
const STAND_ROOM = 5;
/** The middle of duelArenaMap(), in tiles. */
const ARENA_MID = { x: 28, y: 18 };

/** Where two armies have room to face each other in a fresh game, as close to the middle of its map as there is. In tiles. */
export function openGround({ grid: { clear, cw, ch } }: Game): { x: number; y: number } {
  const side = STAND * CELLS_PER_TILE;
  let best = { x: 0, y: 0, room: -1, off: 0 };
  for (let y = 0; y < ch; y++) {
    for (let x = side; x < cw - side; x++) {
      const i = y * cw + x;
      const room = Math.min(STAND_ROOM * CELLS_PER_TILE, clear[i - side]!, clear[i]!, clear[i + side]!);
      const off = (x - cw / 2) ** 2 + (y - ch / 2) ** 2;
      if (room > best.room || (room === best.room && off < best.off)) best = { x, y, room, off };
    }
  }
  return { x: best.x / CELLS_PER_TILE, y: best.y / CELLS_PER_TILE };
}

/** Clears the field of `g`, a fresh game, for two armies that face each other around `mid`, the shortest range in front. The town halls stay, so nobody has lost on tick 0. */
export function stageArmies(g: Game, armies: readonly [Army, Army], mid: { x: number; y: number }): [Entity[], Entity[]] {
  for (const e of [...g.entities]) if (e.owner >= 0 && !e.isBuilding) g.removeSilently(e);
  const reach = (id: string) => Math.max(0, ...(DEFS[id]!.weapons ?? []).map((w) => w.range));
  const squad = (owner: 0 | 1): Entity[] => {
    const ids = Object.keys(armies[owner]).sort((a, b) => reach(a) - reach(b)).flatMap((id) => Array<string>(armies[owner][id]!).fill(id));
    const count = ids.length;
    const rows = Math.max(1, Math.round(Math.sqrt(count * 1.35)));
    const cols = Math.max(1, Math.ceil(count / rows));
    const spacing = count > 40 ? 1.15 : 1.45;
    return ids.map((id, i) => {
      const ox = (Math.floor(i / rows) - (cols - 1) * 0.5) * spacing * (owner === 0 ? -1 : 1);
      const oy = ((i % rows) - (rows - 1) * 0.5) * spacing;
      const u = g.spawnUnit(id, owner, (mid.x + (owner ? STAND : -STAND) + ox) * TILE, (mid.y + oy) * TILE);
      u.energy = u.def.energy ?? 0;
      return u;
    });
  };
  return [squad(0), squad(1)];
}

/** The fighters a side has left. */
export const armyOf = (g: Game, owner: number): Entity[] => g.entities.filter((e) => e.alive && e.owner === owner && e.def.kind === 'unit' && !e.def.worker && !e.mother);

export interface LiveDuel {
  game: Game;
  defA: EntityDef;
  defB: EntityDef;
  countA: number;
  countB: number;
  aCanHitB: boolean;
  bCanHitA: boolean;
  initialHpA: number;
  initialHpB: number;
}

/** Create a deterministic live Game ready to run or render a unit-vs-unit duel. */
export function createDuelGame(spec: DuelSpec): LiveDuel {
  const defA = DEFS[`${spec.a.race}:${spec.a.unit}`];
  const defB = DEFS[`${spec.b.race}:${spec.b.unit}`];
  if (!defA || !defB) throw new Error(`Unknown duel unit: ${spec.a.race}:${spec.a.unit} vs ${spec.b.race}:${spec.b.unit}`);

  const budget = spec.budget ?? DUEL_DEFAULT_BUDGET;
  const countA = clamp(
    spec.countA ?? Math.round(budget / unitMineralValue(defA)),
    1,
    100,
  );
  const countB = clamp(
    spec.countB ?? Math.round(budget / unitMineralValue(defB)),
    1,
    100,
  );

  const g = new Game({
    map: duelArenaMap(),
    seed: spec.seed ?? 1337,
    players: [
      { name: defA.name, race: spec.a.race, color: 1, team: 0 },
      { name: defB.name, race: spec.b.race, color: 0, team: 1 },
    ],
    bots: {},
  });
  const [squadA, squadB] = stageArmies(g, [{ [defA.id]: countA }, { [defB.id]: countB }], ARENA_MID);
  for (const u of squadA) u.orders = [{ t: 'amove', x: (ARENA_MID.x + STAND) * TILE, y: ARENA_MID.y * TILE }];
  for (const u of squadB) u.orders = [{ t: 'amove', x: (ARENA_MID.x - STAND) * TILE, y: ARENA_MID.y * TILE }];

  // Both armies see the whole centre, cloaked units too, so they can actually duel fairly
  for (let team = 0; team < 2; team++) {
    g.effects.push({
      id: g.nextFxId++,
      kind: 'reveal',
      x: ARENA_MID.x * TILE,
      y: ARENA_MID.y * TILE,
      r: 30 * TILE,
      owner: -1,
      team,
      fx: raceFxOf(undefined).cast,
      t: DUEL_MAX_TICKS + 200,
      total: DUEL_MAX_TICKS + 200,
      src: 0,
      target: 0,
    });
  }
  g.vision.update(g);

  const totalPool = (es: Entity[], pi: number) =>
    es.reduce((s, e) => s + maxHp(e, g.players[pi]!) + maxShields(e, g.players[pi]!), 0);

  return {
    game: g,
    defA,
    defB,
    countA: squadA.length,
    countB: squadB.length,
    aCanHitB: canUnitHit(defA, defB),
    bCanHitA: canUnitHit(defB, defA),
    initialHpA: Math.max(1, totalPool(squadA, 0)),
    initialHpB: Math.max(1, totalPool(squadB, 1)),
  };
}

/** Has the armies of `owners` fight on their own: they go for the enemy and cast what they can. */
export function driveArmies(g: Game, owners: readonly number[]): void {
  if (g.tick % 8 === 0) castDuelSpells(g, owners);
  if (g.tick % 16) return;
  const armies = [armyOf(g, 0), armyOf(g, 1)];
  if (armies.some((a) => !a.length)) return;
  const at = armies.map((a) => ({ x: a.reduce((s, e) => s + e.x, 0) / a.length, y: a.reduce((s, e) => s + e.y, 0) / a.length }));
  for (const o of owners) for (const u of armies[o]!) if (!u.orders.length) u.orders = [{ t: 'amove', ...at[1 - o]! }];
}

function castDuelSpells(g: Game, owners: readonly number[]): void {
  for (const e of g.entities) {
    if (!e.alive || !e.isUnit || !owners.includes(e.owner) || e.inside || e.stunned || !e.def.abilities?.length) continue;
    for (const abId of e.def.abilities) {
      const ab = ABILITY_DEFS[abId];
      if (!ab || ab.mode || ab.passive) continue;
      const plan = planCast(g, e, ab, 3 * TILE);
      if (!plan) continue;
      const rangePx = (ab.range ?? 0) * TILE + e.r + (plan.t?.r ?? 8);
      if (ab.target === 'none' || dist(e.x, e.y, plan.x, plan.y) <= rangePx) {
        castAbility(g, e, ab, plan.x, plan.y, plan.t, true);
      } else {
        e.orders = [{ t: 'ability', ab: ab.id, x: plan.x, y: plan.y, target: plan.t?.id ?? 0 }];
      }
      break;
    }
  }
}

export interface DuelLiveStats {
  aliveA: number;
  aliveB: number;
  hpFracA: number;
  hpFracB: number;
  done: boolean;
  winner: number;
}

/** Advance a live duel by 1 tick with smart target engagement + spellcasting. */
export function stepDuelTick(duel: LiveDuel): DuelLiveStats {
  const g = duel.game;
  driveArmies(g, [0, 1]);
  g.step([]);

  let aliveA = 0;
  let aliveB = 0;
  let hpA = 0;
  let hpB = 0;
  for (const e of g.entities) {
    if (!e.alive || e.def.kind !== 'unit' || e.mother) continue;
    if (e.owner === 0) {
      aliveA++;
      hpA += e.hp + e.shields;
    } else if (e.owner === 1) {
      aliveB++;
      hpB += e.hp + e.shields;
    }
  }
  const hpFracA = clamp(hpA / duel.initialHpA, 0, 1);
  const hpFracB = clamp(hpB / duel.initialHpB, 0, 1);
  const done = aliveA === 0 || aliveB === 0 || g.tick >= DUEL_MAX_TICKS;
  const winner = !done
    ? -1
    : aliveA > 0 && aliveB === 0
      ? 0
      : aliveB > 0 && aliveA === 0
        ? 1
        : hpFracA > hpFracB + 0.05
          ? 0
          : hpFracB > hpFracA + 0.05
            ? 1
            : -1;
  return { aliveA, aliveB, hpFracA, hpFracB, done, winner };
}

/** Run one deterministic unit duel headlessly to completion. */
export function runDuelHeadless(spec: DuelSpec): DuelResult {
  const duel = createDuelGame(spec);
  let stats: DuelLiveStats = {
    aliveA: duel.countA,
    aliveB: duel.countB,
    hpFracA: 1,
    hpFracB: 1,
    done: false,
    winner: -1,
  };
  // Fast-path mutual un-attackable stalemate (e.g. ground melee vs pure air bomber? Wait: air bomber CAN hit ground!)
  if (!duel.aCanHitB && !duel.bCanHitA) {
    return {
      spec,
      defA: duel.defA.id,
      defB: duel.defB.id,
      countA: duel.countA,
      countB: duel.countB,
      remainingA: duel.countA,
      remainingB: duel.countB,
      hpFracA: 1,
      hpFracB: 1,
      score: 0,
      winner: -1,
      ticks: 0,
      aCanHitB: false,
      bCanHitA: false,
    };
  }
  while (!stats.done) {
    stats = stepDuelTick(duel);
  }
  const score = Math.round((stats.hpFracA - stats.hpFracB) * 1000) / 1000;
  return {
    spec,
    defA: duel.defA.id,
    defB: duel.defB.id,
    countA: duel.countA,
    countB: duel.countB,
    remainingA: stats.aliveA,
    remainingB: stats.aliveB,
    hpFracA: Math.round(stats.hpFracA * 1000) / 1000,
    hpFracB: Math.round(stats.hpFracB * 1000) / 1000,
    score,
    winner: stats.winner,
    ticks: duel.game.tick,
    aCanHitB: duel.aCanHitB,
    bCanHitA: duel.bCanHitA,
  };
}

/**
 * Automatically simulate `raceId:unitKey` against combat units across all base races
 * (equal mineral-equivalent budget) to derive Strong Against (top 3) & Weak Against (bottom 3).
 */
export function computeUnitCounters(
  raceId: string,
  unitKey: string,
  opts: { budget?: number; opponentRaces?: readonly string[]; topN?: number } = {},
): CounterMatrix {
  const defId = `${raceId}:${unitKey}`;
  const cand = DEFS[defId];
  if (!cand) throw new Error(`Unknown unit '${defId}'`);
  const budget = opts.budget ?? DUEL_DEFAULT_BUDGET;
  const topN = opts.topN ?? 3;
  const oppRaces = opts.opponentRaces ?? baseRaceIds();

  const canHitGround = (cand.weapons ?? []).some((w) => w.targets === 'ground' || w.targets === 'both');
  const canHitAir = (cand.weapons ?? []).some((w) => w.targets === 'air' || w.targets === 'both');

  const opponents: { race: string; unit: string; def: EntityDef }[] = [];
  for (const r of oppRaces) {
    for (const d of Object.values(DEFS)) {
      if (d.race !== r || !isCombatUnit(d)) continue;
      if (d.id === defId) continue;
      // Include opponents where at least one side can attack the other
      if (!canUnitHit(cand, d) && !canUnitHit(d, cand)) continue;
      opponents.push({ race: r, unit: d.key, def: d });
    }
  }

  const all: DuelResult[] = [];
  for (const opp of opponents) {
    all.push(runDuelHeadless({ a: { race: raceId, unit: unitKey }, b: { race: opp.race, unit: opp.unit }, budget, seed: 1337 }));
  }

  // Sort best → worst; prefer genuine two-way combat matchups for Strong/Weak picks
  // so ground-only units don't just list 3 random flyers as their only "Weak Against" (still allow 1 air counter if dominant)
  all.sort((x, y) => y.score - x.score || x.defB.localeCompare(y.defB));

  const strongPool = all.filter((r) => r.score > 0.08 && r.aCanHitB);
  const weakTwoWay = all.filter((r) => r.score < -0.08 && r.aCanHitB && r.bCanHitA);
  const weakOneWay = all.filter((r) => r.score < -0.08 && !r.aCanHitB && r.bCanHitA);

  const strongAgainst = strongPool.slice(0, topN);
  // Up to topN-1 two-way counters + at most 1 unattackable air counter so ground counters stay informative
  const weakAgainst: DuelResult[] = [];
  for (const r of [...weakTwoWay].reverse()) {
    if (weakAgainst.length >= (weakOneWay.length ? Math.max(1, topN - 1) : topN)) break;
    weakAgainst.push(r);
  }
  for (const r of [...weakOneWay].reverse()) {
    if (weakAgainst.length >= topN) break;
    weakAgainst.push(r);
  }
  weakAgainst.sort((x, y) => x.score - y.score);

  return {
    race: raceId,
    unit: unitKey,
    defId,
    isAir: !!cand.air,
    canHitGround,
    canHitAir,
    strongAgainst,
    weakAgainst,
    all,
  };
}
