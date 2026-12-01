// What the computer opponent knows about a race, derived from its data alone: the worker,
// supply, gas and production buildings, the tech chain behind every unit, a counter-weighted
// composition, research priorities and detection options.

import { ABILITY_DEFS, DEFS, PRODUCERS, RACES, RESEARCH_DEFS } from '../data/index.ts';
import type { EntityDef, RaceId } from '../data/types.ts';
import type { AIDifficulty } from '../player.ts';

export interface CompEntry {
  unit: string;
  weight: number;
  /** extra weight when the enemy fields air units */
  vsAir: number;
  /** extra weight when the enemy has many light units */
  vsLight: number;
  /** extra weight when the enemy has armored units */
  vsArmored: number;
  max?: number;
  tier: number;
}

export interface RaceProfile {
  race: RaceId;
  eggs: boolean;
  worker: string;
  hall: string;
  supply: string;
  gas: string;
  comp: CompEntry[];
  /** every building (incl. upgrades) a unit needs, keyed by unit id */
  needs: Map<string, string[]>;
  /** the cheap tier-1 production building that opens the game */
  firstProd: string | null;
  /** tech buildings by level */
  tech: Map<number, string>;
  /** production buildings (queue races) */
  producers: string[];
  /** research ids, in priority order (ability unlocks first) */
  research: string[];
  /** static defense (ground-capable) and detector buildings */
  defense: string | null;
  detectorBuilding: string | null;
  detectorUnit: string | null;
  /** units that grow from others: [from, to] */
  growth: [string, string][];
}

const cache = new Map<RaceId, RaceProfile>();

/** Every building (transitively) needed before unit u can be made. */
function needsOf(u: EntityDef, seen = new Set<string>()): string[] {
  const out = new Set<string>();
  const addB = (id: string): void => {
    if (seen.has(id) || !DEFS[id]) return;
    seen.add(id);
    out.add(id);
    const b = DEFS[id]!;
    for (const r of b.requires ?? []) addB(r);
    // an upgrade needs what it upgrades from
    for (const c of b.counts ?? []) addB(c);
  };
  for (const r of u.requires ?? []) addB(r);
  if (u.trainable) {
    const prods = PRODUCERS[u.id] ?? [];
    // the simplest producer: one that isn't an upgrade
    const p = prods.find((x) => !DEFS[x]!.counts) ?? prods[0];
    if (p) addB(p);
  }
  if (u.morphFrom && DEFS[u.morphFrom]) for (const x of needsOf(DEFS[u.morphFrom]!, seen)) out.add(x);
  return [...out];
}

export function profileFor(race: RaceId): RaceProfile {
  const known = cache.get(race);
  if (known) return known;
  const R = RACES[race]!;
  const defs = Object.values(DEFS).filter((d) => d.race === race);
  const units = defs.filter((d) => d.kind === 'unit' && !d.base && !d.worker && (d.trainable || d.morphFrom));
  const needs = new Map<string, string[]>();
  for (const u of units) needs.set(u.id, needsOf(u));
  needs.set(R.worker, []);

  const comp: CompEntry[] = [];
  const growth: [string, string][] = [];
  let detectorUnit: string | null = null;
  for (const u of units) {
    if (u.morphFrom) growth.push([u.morphFrom, u.id]);
    const ws = u.weapons ?? [];
    const abs = (u.abilities ?? []).map((a) => ABILITY_DEFS[a]!).filter((a) => a && !a.mode);
    // modes can carry the weapons (a unit that only fights deployed)
    const modeWs = defs.filter((d) => d.base === u.id).flatMap((d) => d.weapons ?? []);
    const allWs = [...ws, ...modeWs];
    if (u.detector && !allWs.length) {
      if (!detectorUnit || (DEFS[detectorUnit]!.tier ?? 9) > (u.tier ?? 1)) detectorUnit = u.id;
      continue;
    }
    if (!allWs.length && !abs.length) continue; // transports and the like
    const tier = u.tier ?? 1;
    let weight = allWs.length ? 1 + 0.35 * (tier - 1) : 0.35;
    const hitsAir = allWs.some((w) => w.targets !== 'ground');
    const hitsGround = allWs.some((w) => w.targets !== 'air');
    let vsAir = !allWs.length ? 0 : hitsAir ? 1.2 : -0.6;
    if (allWs.length && !hitsGround) {
      weight *= 0.25;
      vsAir += 1.2;
    }
    const vsArmored = allWs.some((w) => (w.bonus?.armored ?? 0) > 0) ? 1 : 0;
    const vsLight = allWs.some((w) => (w.bonus?.light ?? 0) > 0 || !!w.splash) ? 1 : 0;
    const e: CompEntry = { unit: u.id, weight, vsAir, vsLight, vsArmored, tier };
    if (!allWs.length) e.max = 3;
    if (allWs.some((w) => w.suicide)) {
      e.weight *= 0.6;
      e.max = 10;
    }
    if (u.limit) e.max = u.limit;
    if (u.morphFrom) e.weight *= 0.8;
    comp.push(e);
  }

  const bDefs = defs.filter((d) => d.kind === 'building');
  const tech = new Map<number, string>();
  for (const b of bDefs) if (b.techLevel && !tech.has(b.techLevel)) tech.set(b.techLevel, b.id);
  const producers = bDefs.filter((b) => b.produces?.length && !b.townHall).map((b) => b.id);
  // the first production building: needed by the cheapest tier-1 fighter
  let firstProd: string | null = null;
  const t1 = comp.filter((c) => c.tier === 1 && DEFS[c.unit]!.trainable && DEFS[c.unit]!.weapons?.some((w) => w.targets !== 'air'))
    .sort((a, b) => DEFS[a.unit]!.cost.m + DEFS[a.unit]!.cost.g - (DEFS[b.unit]!.cost.m + DEFS[b.unit]!.cost.g));
  for (const c of t1) {
    const u = DEFS[c.unit]!;
    // the building that makes it (queue races), else the building that unlocks it (egg races)
    const prod = (PRODUCERS[c.unit] ?? []).find((b) => !DEFS[b]!.townHall && !DEFS[b]!.counts);
    const unlock = (u.requires ?? []).find((b) => !DEFS[b]!.townHall && !DEFS[b]!.counts);
    if (prod || unlock) {
      firstProd = (prod ?? unlock)!;
      break;
    }
  }
  const research = Object.values(RESEARCH_DEFS)
    .filter((r) => r.race === race)
    .sort((a, b) => (a.unlocks ? 0 : 1) - (b.unlocks ? 0 : 1) || a.tier - b.tier || (a.id < b.id ? -1 : 1))
    .map((r) => r.id);
  const defense = bDefs
    .filter((b) => b.role === 'defense' && b.weapons?.some((w) => w.targets !== 'air'))
    .sort((a, b) => a.cost.m - b.cost.m)[0]?.id ?? null;
  const detectorBuilding = bDefs
    .filter((b) => b.detector && b.role === 'defense')
    .sort((a, b) => a.cost.m - b.cost.m)[0]?.id ?? null;

  const prof: RaceProfile = {
    race, eggs: R.mechanics.production === 'eggs', worker: R.worker, hall: R.townHall, supply: R.supplyUnit, gas: R.refinery,
    comp, needs, firstProd, tech, producers, research, defense, detectorBuilding, detectorUnit, growth,
  };
  cache.set(race, prof);
  return prof;
}

export interface DiffCfg {
  think: number;
  maxWorkers: number;
  attackSupply: number;
  firstAttackTime: number;
  micro: boolean;
  scout: boolean;
  income: number;
  maxBases: number;
  /** multiplier on opening supply thresholds (slower AIs build later) */
  slow: number;
  /** fraction of production buildings it bothers to build */
  prodScale: number;
  /** maximum commands issued per think */
  apm: number;
}

export const DIFFICULTY: Record<AIDifficulty, DiffCfg> = {
  easy: { think: 40, maxWorkers: 22, attackSupply: 24, firstAttackTime: 480, micro: false, scout: false, income: 1, maxBases: 2, slow: 1.4, prodScale: 0.5, apm: 3 },
  normal: { think: 20, maxWorkers: 44, attackSupply: 44, firstAttackTime: 330, micro: true, scout: true, income: 1, maxBases: 3, slow: 1.1, prodScale: 0.8, apm: 6 },
  hard: { think: 10, maxWorkers: 62, attackSupply: 60, firstAttackTime: 300, micro: true, scout: true, income: 1, maxBases: 4, slow: 1, prodScale: 1, apm: 12 },
  brutal: { think: 8, maxWorkers: 70, attackSupply: 64, firstAttackTime: 280, micro: true, scout: true, income: 1.35, maxBases: 5, slow: 1, prodScale: 1.2, apm: 16 },
};
