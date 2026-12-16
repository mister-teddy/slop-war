// Layer 2 of balance: measured pricing from deterministic headless arena battles.
//
// Spawns a squad of a candidate unit against equal-budget reference squads across ground
// and air archetypes, runs the lockstep simulation with spellcasting enabled, and binary-
// searches the opposing budget where the two armies trade evenly. Dividing by the unit's
// tier efficiency premium (1 + premium) puts `measured` on the exact same mineral-equivalent
// scale as Layer 1's `Price.full`.

import { TIER_LIMITS, type Tier } from '@slopwar/api';
import { priceRace } from '../../check/src/pricing.ts';
import { planCast } from './systems/spells.ts';
import { TICK_RATE, TILE } from './constants.ts';
import { ABILITY_DEFS, DEFS, RACES } from './data/index.ts';
import type { EntityDef } from './data/types.ts';
import type { Entity } from './entity.ts';
import { Game } from './game.ts';
import { MapBuilder } from './map/builder.ts';
import { GameMap } from './map/gamemap.ts';
import { clamp, dcos, dist, dsin } from './math.ts';
import { castAbility, hasKind } from './systems/abilities.ts';
import { maxHp, maxShields } from './stats.ts';

export interface UnitMeasurement {
  race: string;
  unit: string;
  tier: Tier;
  role: 'combat' | 'support' | 'skipped';
  computed: number;
  measured: number;
  /** measured / computed (1.0 = Layer 1 and Layer 2 agree). */
  ratio: number;
  status: 'ok' | 'underpriced' | 'overpriced' | 'skipped';
  /** Per-reference-archetype measured values. */
  matchups: Record<string, number>;
}

interface RefArchetype {
  id: string;
  race: string;
  unit: string;
  air: boolean;
  hitsAir: boolean;
}

const REFERENCES: RefArchetype[] = [
  { id: 'ranged', race: 'bears', unit: 'slinger', air: false, hitsAir: true },
  { id: 'swarm', race: 'bugs', unit: 'mantid', air: false, hitsAir: false },
  { id: 'armored', race: 'fish', unit: 'crab', air: false, hitsAir: false },
  { id: 'archer', race: 'fish', unit: 'archer', air: false, hitsAir: true },
  { id: 'air', race: 'bears', unit: 'flapjack', air: true, hitsAir: true },
];

let cachedArena: GameMap | null = null;
function arenaMap(): GameMap {
  if (cachedArena) return cachedArena;
  const b = new MapBuilder('measure-arena', 'Measure Arena', 64, 40, 'none', 'badlands', 11);
  b.fillElev(0);
  b.base(5.5, 5.5, -2.3, { start: true });
  b.base(58.5, 34.5, 0.8, { start: true });
  cachedArena = b.build();
  return cachedArena;
}

function fullValue(raceId: string, unitKey: string): number {
  const race = RACES[raceId];
  if (!race) return 50;
  const p = priceRace(race.data).get(unitKey);
  return p ? p.full : 50;
}

/** Spawn `count` units in a compact formation around (cx, cy) in tiles. */
function spawnSquad(g: Game, defId: string, owner: number, count: number, cx: number, cy: number): Entity[] {
  const out: Entity[] = [];
  const cols = Math.max(1, Math.round(Math.sqrt(count)));
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / cols);
    const col = i - row * cols;
    const ox = (row - (count / cols) * 0.5) * 1.4;
    const oy = (col - (cols - 1) * 0.5) * 1.5;
    const u = g.spawnUnit(defId, owner, (cx + ox) * TILE, (cy + oy) * TILE);
    u.energy = u.def.energy ?? 0;
    out.push(u);
  }
  return out;
}

function castSmartSpells(g: Game): void {
  for (const e of g.entities) {
    if (!e.alive || !e.isUnit || e.inside || e.stunned || !e.def.abilities?.length) continue;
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

/** Run one arena fight and return net remaining army fraction in [-1, 1] (>0 means side 0 won). */
function runBout(
  candRace: string,
  candDefId: string,
  candCount: number,
  allyEscortCount: number,
  ref: RefArchetype,
  refBudget: number,
  needsDetector: boolean,
  seed: number,
): number {
  const g = new Game({
    map: arenaMap(),
    seed,
    players: [
      { name: 'Cand', race: candRace, color: 0, team: 0 },
      { name: 'Ref', race: ref.race, color: 1, team: 1 },
    ],
    bots: {},
  });
  // Clear starting workers and eggs, keeping the corner townhalls so neither player is auto-defeated.
  for (const e of [...g.entities]) {
    if (e.def.worker || e.def.kind === 'cub') g.removeSilently(e);
    else if (e.isBuilding) e.cubT = -1000000;
  }
  for (const p of g.players) p.supplyMax = 200;
  for (const v of g.vision.vis) v.fill(1);
  for (const ex of g.vision.explored) ex.fill(1);

  const swap = (seed & 1) === 1;
  const x0 = swap ? 42 : 22;
  const x1 = swap ? 22 : 42;
  const escortX = swap ? 40 : 24;
  const detX = swap ? 21 : 43;
  const detGoalX = swap ? 34 : 30;

  const side0: { e: Entity; val: number }[] = [];
  const side1: { e: Entity; val: number }[] = [];

  const candVal = fullValue(candRace, DEFS[candDefId]!.key);
  for (const u of spawnSquad(g, candDefId, 0, candCount, x0, 20)) side0.push({ e: u, val: candVal });

  if (allyEscortCount > 0) {
    const slingerVal = fullValue('bears', 'slinger');
    for (const u of spawnSquad(g, 'bears:slinger', 0, allyEscortCount, escortX, 20)) side0.push({ e: u, val: slingerVal });
  }

  let remRefBudget = refBudget;
  if (needsDetector) {
    const detVal = fullValue('fish', 'jelly');
    const det = g.spawnUnit('fish:jelly', 1, detX * TILE, 20 * TILE);
    side1.push({ e: det, val: detVal });
    remRefBudget = Math.max(40, remRefBudget - detVal);
  }
  const refUnitVal = Math.max(15, fullValue(ref.race, ref.unit));
  const refCount = Math.max(1, Math.min(48, Math.round(remRefBudget / refUnitVal)));
  for (const u of spawnSquad(g, `${ref.race}:${ref.unit}`, 1, refCount, x1, 20)) {
    side1.push({ e: u, val: refUnitVal });
  }

  // Issue attack-move orders toward opposing army.
  for (const { e } of side0) {
    if ((e.def.speed ?? 0) > 0) e.orders = [{ t: 'amove', x: x1 * TILE, y: 20 * TILE }];
    else e.zoneX = e.x, e.zoneY = e.y;
  }
  for (const { e } of side1) {
    if ((e.def.speed ?? 0) > 0) {
      const gx = e.def.detector && !e.def.weapons ? detGoalX * TILE : x0 * TILE;
      e.orders = [{ t: 'amove', x: gx, y: 20 * TILE }];
    }
  }

  const maxTicks = 28 * TICK_RATE;
  for (let tick = 0; tick < maxTicks; tick++) {
    if (tick % 8 === 2) castSmartSpells(g);
    // Keep idle units closing on surviving enemies.
    if (tick % 20 === 10) {
      const alive0 = g.entities.filter((e) => e.alive && e.owner === 0 && e.isUnit);
      const alive1 = g.entities.filter((e) => e.alive && e.owner === 1 && e.isUnit);
      if (!alive0.length || !alive1.length) break;
      const c0x = alive0.reduce((s, e) => s + e.x, 0) / alive0.length;
      const c0y = alive0.reduce((s, e) => s + e.y, 0) / alive0.length;
      const c1x = alive1.reduce((s, e) => s + e.x, 0) / alive1.length;
      const c1y = alive1.reduce((s, e) => s + e.y, 0) / alive1.length;
      for (const e of alive0) if (!e.orders.length && !e.target && (e.def.speed ?? 0) > 0) e.orders = [{ t: 'amove', x: c1x, y: c1y }];
      for (const e of alive1) if (!e.orders.length && !e.target && (e.def.speed ?? 0) > 0) e.orders = [{ t: 'amove', x: c0x, y: c0y }];
    }
    g.step([]);
    // Re-reveal vision so long-range artillery & flyers never stall on fog.
    if (tick % 8 === 0) for (const v of g.vision.vis) v.fill(1);
  }

  const remaining = (list: { e: Entity; val: number }[]) => {
    let total = 0;
    let rem = 0;
    for (const { e, val } of list) {
      total += val;
      if (!e.alive) continue;
      const p = g.players[e.owner];
      const maxE = Math.max(1, maxHp(e, p) + maxShields(e, p));
      const curE = Math.max(0, e.hp + e.shields);
      rem += val * (0.4 + 0.6 * clamp(curE / maxE, 0, 1));
    }
    return total > 0 ? rem / total : 0;
  };
  // Also credit surviving summoned units slightly so summoners aren't underscored at timeout.
  let summonBonus = 0;
  for (const e of g.entities) {
    if (e.alive && e.owner === 0 && e.summoned) summonBonus += 0.04;
  }
  // Keep dcos/dsin referenced only if needed; avoid unused import warnings.
  void dcos;
  void dsin;
  return clamp(remaining(side0) + summonBonus - remaining(side1), -1, 1);
}

function candidateForms(raceId: string, unitKey: string): EntityDef[] {
  const baseId = `${raceId}:${unitKey}`;
  const base = DEFS[baseId];
  if (!base) return [];
  const modes = Object.values(DEFS).filter((d) => d.base === baseId && d.weapons?.length);
  return base.weapons?.length ? [base, ...modes] : modes.length ? modes : [base];
}

function formCanFightRef(f: EntityDef, ref: RefArchetype): boolean {
  // Reference squad must also be able to fight back against flying candidates.
  if (f.air && !ref.hitsAir) return false;
  for (const w of f.weapons ?? []) {
    if (w.targets === 'both' || (ref.air ? w.targets === 'air' : w.targets === 'ground')) return true;
  }
  // Damaging or summoning spells or death bursts that can defeat this domain.
  for (const abId of f.abilities ?? []) {
    const ab = ABILITY_DEFS[abId];
    if (!ab || ab.mode || ab.passive || !ab.effect) continue;
    if (!hasKind(ab.effect, 'damage') && !hasKind(ab.effect, 'summon')) continue;
    if (ab.only && (ref.air ? ab.only.air === false || (ab.only.ground && !ab.only.air) : ab.only.ground === false || (ab.only.air && !ab.only.ground))) continue;
    return true;
  }
  return !!f.onDeath && !ref.air;
}

function canFightRef(forms: EntityDef[], ref: RefArchetype): boolean {
  return forms.some((f) => formCanFightRef(f, ref));
}

/** Measure one unit's fair mineral-equivalent value against reference armies. */
export function measureUnit(raceId: string, unitKey: string): UnitMeasurement {
  const race = RACES[raceId];
  if (!race) throw new Error(`Unknown race '${raceId}'`);
  const uData = race.data.units[unitKey];
  if (!uData) throw new Error(`Unknown unit '${raceId}:${unitKey}'`);
  const computed = fullValue(raceId, unitKey);
  const tier = uData.tier;
  const forms = candidateForms(raceId, unitKey);
  const hasCombat = forms.some((f) => (f.weapons?.length ?? 0) > 0) || !!uData.onDeath;
  const hasSpells = Object.values(uData.abilities ?? {}).some((a) => a.effect.kind !== 'mode' && a.effect.kind !== 'reveal') || !!uData.aura;

  if (uData.worker || (!hasCombat && !hasSpells)) {
    const c = Math.round(computed);
    return { race: raceId, unit: unitKey, tier, role: 'skipped', computed: c, measured: c, ratio: 1, status: 'skipped', matchups: {} };
  }

  const role: 'combat' | 'support' = hasCombat ? 'combat' : 'support';
  const refs = role === 'support' ? [REFERENCES[0]!, REFERENCES[2]!] : REFERENCES.filter((r) => canFightRef(forms, r));
  if (!refs.length) {
    const c = Math.round(computed);
    return { race: raceId, unit: unitKey, tier, role: 'skipped', computed: c, measured: c, ratio: 1, status: 'skipped', matchups: {} };
  }

  const premium = TIER_LIMITS[tier]?.premium ?? 0;
  // Raw Tier-1-equivalent strength expected from Layer 1.
  const expectedRaw = computed * (1 + premium);
  const candCount = role === 'support' ? 2 : clamp(Math.round(1000 / Math.max(25, expectedRaw)), 2, 16);
  const escortCount = role === 'support' ? 10 : 0;
  const escortRaw = escortCount * fullValue('bears', 'slinger');

  const matchups: Record<string, number> = {};
  for (const ref of refs) {
    // Pick the strongest form against this reference archetype (e.g. braced Kodiak vs ground).
    const usableForms = role === 'support' ? [forms[0]!] : forms.filter((f) => formCanFightRef(f, ref));
    let bestFormMeasured = 0;
    for (const form of (usableForms.length ? usableForms : [forms[0]!])) {
      const needsDet = !!form.cloaked;
      let lo = 0.25;
      let hi = 2.75;
      for (let iter = 0; iter < 6; iter++) {
        const mid = (lo + hi) * 0.5;
        const refBudget = escortRaw + candCount * expectedRaw * mid;
        // Pair an even and an odd seed so sides swap left/right symmetrically.
        const s1 = runBout(raceId, form.id, candCount, escortCount, ref, refBudget, needsDet, 16 + iter * 32);
        const s2 = runBout(raceId, form.id, candCount, escortCount, ref, refBudget, needsDet, 17 + iter * 32);
        if ((s1 + s2) * 0.5 > 0) lo = mid;
        else hi = mid;
      }
      const mult = (lo + hi) * 0.5;
      const measuredForForm = Math.round(computed * mult);
      if (measuredForForm > bestFormMeasured) bestFormMeasured = measuredForForm;
    }
    matchups[ref.id] = bestFormMeasured;
  }

  const vals = Object.values(matchups);
  const measured = Math.max(15, Math.round(vals.reduce((a, b) => a + b, 0) / vals.length));
  const ratio = Math.round((measured / Math.max(1, computed)) * 100) / 100;
  const status = ratio > 1.4 ? 'underpriced' : ratio < 0.6 ? 'overpriced' : 'ok';
  return { race: raceId, unit: unitKey, tier, role, computed: Math.round(computed), measured, ratio, status, matchups };
}

/** Measure every unit of a registered race. */
export function measureRace(raceId: string): UnitMeasurement[] {
  const race = RACES[raceId];
  if (!race) throw new Error(`Unknown race '${raceId}'`);
  return Object.keys(race.data.units).map((u) => measureUnit(raceId, u));
}
