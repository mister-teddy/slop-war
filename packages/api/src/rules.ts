// Engine-fixed rules every race plays by. Content can't change these; the checker enforces
// them and quotes them in its errors.

import type { BuildingRole, Drawing, HeroStep, Shape, Size, Sprite, Tier } from './types.ts';

export interface Cost {
  minerals: number;
  gas: number;
  /** Build/train time in seconds. */
  time: number;
}

export interface UnitLimits {
  /** Allowed supply range. */
  supply: [number, number];
  sizes: Size[];
  /** Maximum number of abilities. */
  abilities: number;
  /** Effects only available from this tier up. */
  effects: { summon: boolean; control: boolean; stun: boolean; wall: boolean };
}

/** Per-tier limits on units (checked by SW3xxx). */
export const TIER_LIMITS: Record<Tier, UnitLimits & {
  /** Efficiency premium: tier-N units may be this much stronger than their price
   * (they're gated behind fixed tech cost and time). */
  premium: number;
  /** Earliest time the tier is available with a fast build (seconds), for docs. */
  earliest: number;
}> = {
  1: { supply: [0.5, 2], sizes: ['small', 'medium'], premium: 0, abilities: 1,
       effects: { summon: false, control: false, stun: false, wall: false }, earliest: 120 },
  2: { supply: [1, 4], sizes: ['small', 'medium', 'large'], premium: 0.15, abilities: 2,
       effects: { summon: true, control: false, stun: true, wall: true }, earliest: 300 },
  3: { supply: [2, 8], sizes: ['medium', 'large', 'massive'], premium: 0.3, abilities: 3,
       effects: { summon: true, control: true, stun: true, wall: true }, earliest: 540 },
};

/** Heroes: how they grow, and the limits that replace the tier's. */
export const HERO = {
  limits: { supply: [3, 6], sizes: ['small', 'medium', 'large'], abilities: 4, effects: TIER_LIMITS[1].effects } satisfies UnitLimits,
  /** Experience (the mineral value of what fell nearby) needed for level 1, 2, ... */
  xp: [0, 200, 600, 1300, 2400, 4000],
  /** Heroes nearby share it, but between no more than this many. */
  sharers: 2,
  /** Extra health and damage per level after the first. */
  growth: 0.1,
  /** Share of full health a hero heals back by itself each second. */
  regen: 0.005,
  /** Tiles from a dying enemy that still count. */
  reach: 10,
  /** Creeps teach nothing from this level on. */
  creepCap: 4,
  /** Share of cost and time to train a fallen hero again. */
  revive: 0.6,
  /** A hero costs the average of what it is worth at these levels. */
  pricedAt: [1, 3],
  /** Longest a hero takes to train, in seconds. */
  trainTime: 55,
} as const;

/** Tier whose effects a hero's ability or aura may use, by the level that opens it. */
export const heroTier = (level: HeroStep = 1): Tier => (level >= 5 ? 3 : level >= 3 ? 2 : 1);

/** What a hero of this level multiplies its health and damage by (0: not a hero). */
export const heroGrowth = (level: number): number => 1 + HERO.growth * Math.max(0, level - 1);

/** A walking building may be worth this many times what the building costs (SW3016). */
export const UPROOT_VALUE = 1.25;

/** Hard caps for any unit (SW1xxx). [min, max] */
export const UNIT_BOUNDS = {
  hp: [1, 1500],
  armor: [0, 5],
  shields: [0, 1000],
  energyMax: [25, 250],
  speed: [0, 6],
  sight: [2, 14],
  weaponRange: [0.1, 14],
  weaponCooldown: [0.1, 30],
  weaponDamage: [1, 300],
  weaponHits: [1, 8],
  splashRadius: [0.25, 3],
  cargo: [1, 16],
  limit: [1, 3],
  abilityRange: [0, 14],
  abilityEnergy: [0, 250],
  abilityCooldown: [0, 300],
  effectRadius: [0.25, 6],
  effectDuration: [0.1, 60],
} as const satisfies Record<string, readonly [number, number]>;

/** Fixed cost of every building role except 'defense' (priced like a unit) and 'tech'
 * (see TECH_COST), before the worker's share: races whose workers stay to build or become the
 * building pay a little less, so the economy is the same for every race. */
export const BUILDING_COST: Record<Exclude<BuildingRole, 'defense' | 'tech'>, Cost & { supply?: number }> = {
  townhall: { minerals: 400, gas: 0, time: 71, supply: 15 },
  supply: { minerals: 100, gas: 0, time: 21, supply: 8 },
  gas: { minerals: 75, gas: 0, time: 21 },
  production: { minerals: 150, gas: 0, time: 46 },
  research: { minerals: 125, gas: 0, time: 25 },
  utility: { minerals: 100, gas: 50, time: 30 },
};

/** Fixed cost of the tech-level buildings that unlock tiers 2 and 3. */
export const TECH_COST: Record<2 | 3, Cost> = {
  2: { minerals: 150, gas: 100, time: 57 },
  3: { minerals: 200, gas: 150, time: 71 },
};

/** Fixed cost of research, by tier. */
export const RESEARCH_COST: Record<Tier, Cost> = {
  1: { minerals: 100, gas: 100, time: 60 },
  2: { minerals: 150, gas: 150, time: 80 },
  3: { minerals: 200, gas: 200, time: 100 },
};

/** Footprint hp ranges for buildings (SW1xxx). */
export const BUILDING_HP: Record<'small' | 'medium' | 'large', [number, number]> = {
  small: [200, 800],
  medium: [500, 1500],
  large: [1000, 2500],
};

export const ART_LIMITS = {
  parts: 96,
  /** How far a unit's art may reach from its centre, in collision radii (after `scale`): big units may be drawn past their collision circle. */
  reach: { small: 1.6, medium: 2, large: 2.6, massive: 3.4 } satisfies Record<Size, number>,
  /** A building's art past 1 leaves its footprint (a warning); past this it is an error. */
  buildingReach: 1.6,
  /** Colours in one gradient. */
  stops: 5,
  tracksPerAnim: 8,
  keysPerTrack: 12,
} as const;

/** How far a shape reaches from the centre along x or y. */
export function shapeReach(p: Shape): number {
  const far = (pts: readonly (readonly [number, number])[]) => Math.max(...pts.map(([x, y]) => Math.max(Math.abs(x), Math.abs(y))));
  switch (p.shape) {
    case 'circle': return Math.max(Math.abs(p.x), Math.abs(p.y)) + p.r;
    case 'ellipse': {
      const a = ((p.rotate ?? 0) * Math.PI) / 180;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      return Math.max(Math.abs(p.x) + Math.hypot(p.rx * c, p.ry * s), Math.abs(p.y) + Math.hypot(p.rx * s, p.ry * c));
    }
    case 'rect': return Math.max(Math.abs(p.x), Math.abs(p.x + p.w), Math.abs(p.y), Math.abs(p.y + p.h));
    case 'poly': return far(p.points);
    case 'line': return far([p.from, p.to]);
    case 'curve': return far([p.start, ...(p.segments ?? []).flatMap((s) => (s.cp2 ? [s.cp1, s.to, s.cp2] : [s.cp1, s.to]))]);
  }
}

const reachOf = new WeakMap<Sprite, number>();
/** How far a sprite reaches from the centre, after its `scale`. */
export function spriteReach(art: Sprite): number {
  let r = reachOf.get(art);
  if (r === undefined) {
    const drawings: Drawing[] = art.view === '3/4' ? Object.values(art.facings) : [art];
    reachOf.set(art, (r = Math.max(0, ...drawings.flatMap((d) => d.parts.map(shapeReach))) * (art.scale ?? 1)));
  }
  return r;
}

export const SOUND_LIMITS = {
  tones: 6,
  duration: 2,
  freq: [20, 8000],
} as const;
