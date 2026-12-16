// The shared brain of the built-in bots (Cadet, Captain, Commander): race-agnostic, written
// purely against the Bot API. Derives an opening, tech path and counter-weighted army from
// ctx.data, saturates minerals and gas, expands, scouts, attacks in waves, defends and casts
// abilities. A Level only turns knobs the bot itself controls; nobody gets extra income.
// Deterministic: ctx.rng only, sqrt math only, array/insertion-order iteration only.

import {
  defineBot,
  type BotContext,
  type AbilityDataView,
  type BotDef,
  type BuildingDataView,
  type EnemyView,
  type OwnedBuilding,
  type OwnedUnit,
  type ResourceView,
  type UnitDataView,
  type Vec2,
  type WeaponDataView,
} from '@slopwar/api';

type Ctx = BotContext;
type U = OwnedUnit;
type B = OwnedBuilding;

interface Comp {
  unit: string;
  /** no weapons: healers, casters (a few go along) */
  support: boolean;
  /** worth building production / tech for */
  core: boolean;
  max: number;
  tier: number;
}

interface Prof {
  eggs: boolean;
  construct: boolean;
  worker: string;
  hall: string;
  supply: string;
  gas: string;
  comp: Comp[];
  needs: Record<string, string[]>;
  firstProd: string;
  tech2: string;
  tech3: string;
  producers: string[];
  research: string[];
  researchB: string[];
  defense: string;
  defenses: string[];
  detectorUnit: string;
  /** sources (one: morph, several: merge) -> unit they become */
  growth: [string[], string][];
  /** building key -> building it is morphed from */
  upgradeOf: Record<string, string>;
  /** unit key -> [deploy, undeploy] mode toggles */
  toggles: Record<string, [string, string]>;
  /** unit key -> castable (non-toggle) ability keys */
  spells: Record<string, string[]>;
}

interface Step {
  s: number;
  build?: string;
  expand?: boolean;
}

interface Pt {
  x: number;
  y: number;
}

interface EnemyMem {
  x: number;
  y: number;
  hall: boolean;
}

/** An enemy fighter seen recently (forgotten when killed or long unseen). */
interface FoeMem {
  /** supply, value (cost) */
  s: number;
  v: number;
  t: number;
  air: boolean;
  light: boolean;
  armored: boolean;
}

interface Mem {
  v: number;
  prof: Prof;
  op: Step[];
  step: number;
  state: 'gather' | 'attack' | 'defend';
  attackSupply: number;
  attackStrength: number;
  target: Pt | null;
  lastAmove: number;
  enemyMem: Record<string, EnemyMem>;
  enemyAir: number;
  enemyLight: number;
  enemyArmored: number;
  enemyArmy: number;
  enemyValue: number;
  foes: Record<string, FoeMem>;
  /** last tick enemy fighters were in sight */
  foesSeen: number;
  cloakSeen: boolean;
  ghostHits: number;
  scoutId: number;
  scoutDone: boolean;
  /** army unit sent to look at the enemy army, and when */
  peekId: number;
  peekAt: number;
  /** when the army last fell back */
  retreatAt: number;
  expandWorker: number;
  expandTries: Record<string, number>;
  baseDist: number[];
  searchIdx: number;
  bad: Record<string, number>;
  modeIdle: Record<string, number>;
  badTiles: Record<string, number>;
  expandBase: number;
  expandAt: number;
  defStart: number;
  defPeak: number;
}

/** Per-step derived state. */
interface Snap {
  halls: B[];
  builtHalls: B[];
  workers: U[];
  army: U[];
  armySupply: number;
  unitCount: Record<string, number>;
  bCount: Record<string, number>;
  bDone: Record<string, number>;
  pendingSupply: number;
  /** worker id -> refinery it works (-1: returning gas) */
  gasOf: Record<string, number>;
  cmds: number;
  placements: number;
  keepOut: { x0: number; y0: number; x1: number; y1: number }[];
  main: B | undefined;
  enemyStart: Pt;
  gatherPt: Pt;
  minerals: number;
  gas: number;
  /** minerals held back for the next opening step (workers may still use them) */
  held: number;
  lv: Level;
  /** train / cast commands issued this decision */
  acts: number;
}

/** The knobs a commander bot turns; each bot sets them in its `params`. */
export interface Level {
  /** ticks between decisions */
  think: number;
  maxWorkers: number;
  /** army supply for the first big push */
  attackSupply: number;
  /** seconds before the first push */
  firstAttack: number;
  micro: boolean;
  scout: boolean;
  maxBases: number;
  /** multiplier on opening and tech supply thresholds */
  slow: number;
  /** fraction of production buildings it bothers to build */
  prodScale: number;
  /** train / hatch commands per decision (casts: twice that) */
  apm: number;
  /** units queued per production building */
  queue: number;
  /** workers per refinery */
  gasPer: number;
  /** pauses workers while the army lags behind */
  armyFirst: boolean;
  /** supply before the first expansion */
  expandSupply: number;
  /** builds static defense */
  defense: boolean;
  /** pulls workers against a big attack */
  pull: boolean;
  /** weighs the enemy army before attacking and retreats when outmatched */
  cautious: boolean;
}

const d2 = (a: Vec2, b: Vec2): number => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
};
const dist = (a: Vec2, b: Vec2): number => Math.sqrt(d2(a, b));

/** Unit types that morph or merge into `u`. */
const sourcesOf = (u: UnitDataView): string[] => (u.morphFrom ? [u.morphFrom] : u.mergeFrom ? [...u.mergeFrom] : []);
const grown = (u: UnitDataView | undefined): boolean => !!u && sourcesOf(u).length > 0;

// ------------------------------------------------------------------ profile from data

function buildProfile(ctx: Ctx): Prof | null {
  const race = ctx.data.race();
  if (!race) return null;
  const eggs = race.mechanics.production === 'eggs';
  const bd = (k: string): BuildingDataView | undefined => ctx.data.building(k);
  const allB = ctx.data.allBuildings();
  const allU = ctx.data.allUnits();
  const upgradeOf: Record<string, string> = {};
  for (const b of allB) for (const m of b.morphs) if (!upgradeOf[m]) upgradeOf[m] = b.type;

  const unitByKey: Record<string, UnitDataView> = {};
  for (const u of allU) unitByKey[u.type] = u;

  const needsOf = (u: UnitDataView, seen: Record<string, boolean>, depth: number): string[] => {
    const out: string[] = [];
    const addB = (id: string): void => {
      if (seen[id] || !bd(id)) return;
      seen[id] = true;
      out.push(id);
      const b = bd(id);
      if (!b) return;
      for (const r of b.requires) addB(r);
      const up = upgradeOf[id];
      if (up) addB(up);
    };
    for (const r of u.requires) addB(r);
    if (!eggs && u.from.length) {
      const p = u.from.find((f) => !bd(f)?.townhall && !upgradeOf[f]) ?? u.from[0];
      if (p) addB(p);
    }
    if (depth < 4) {
      for (const k of sourcesOf(u)) {
        const src = unitByKey[k];
        if (src) for (const x of needsOf(src, seen, depth + 1)) if (out.indexOf(x) < 0) out.push(x);
      }
    }
    return out;
  };

  const isMode = (k: string): boolean => !!ctx.data.ability(k)?.mode;

  const comp: Comp[] = [];
  const needs: Record<string, string[]> = {};
  const growth: [string[], string][] = [];
  const toggles: Record<string, [string, string]> = {};
  const spells: Record<string, string[]> = {};
  let detectorUnit = '';
  let detTier = 9;
  for (const u of allU) {
    if (u.worker) continue;
    if (!u.trainable && !grown(u)) continue;
    needs[u.type] = needsOf(u, {}, 0);
    if (grown(u)) growth.push([sourcesOf(u), u.type]);
    const on = u.abilities.find((a) => isMode(a) && ctx.data.ability(a)?.mode !== 'base');
    const off = u.abilities.find((a) => ctx.data.ability(a)?.mode === 'base');
    if (on && off) toggles[u.type] = [on, off];
    spells[u.type] = u.abilities.filter((a) => !isMode(a) && a !== 'gather' && a !== 'return' && a !== 'repair' && a !== 'build');
    const armed = u.weapons.length > 0 || u.modes.some((md) => md.weapons.length > 0);
    if (u.detector && !armed) {
      if (u.tier < detTier) {
        detTier = u.tier;
        detectorUnit = u.type;
      }
      continue;
    }
    if (!armed && !(spells[u.type] ?? []).length) continue;
    const e: Comp = { unit: u.type, support: !armed, core: false, max: 999, tier: u.tier };
    if (!armed) e.max = 3;
    if (u.weapons.some((w) => w.suicide)) e.max = 12;
    if (u.limit) e.max = Math.min(e.max, u.limit);
    if (u.attributes.indexOf('massive') >= 0 && u.supply >= 8) e.max = 1;
    comp.push(e);
  }
  // core units: the most cost-efficient fighters, plus the best anti-air
  const mix: Mix = { air: 0.2, armored: 0.35, light: 0.4 };
  let bestEff = 0;
  let bestAA = '';
  let bestAAEff = 0;
  for (const c of comp) {
    const u = unitByKey[c.unit];
    if (!u || c.support) continue;
    const ef = unitEff(ctx, u, mix);
    if (ef.eff > bestEff) bestEff = ef.eff;
    if (ef.air > 0 && ef.eff > bestAAEff) {
      bestAAEff = ef.eff;
      bestAA = c.unit;
    }
  }
  for (const c of comp) {
    const u = unitByKey[c.unit];
    if (!u) continue;
    c.core = c.unit === bestAA || (!c.support && unitEff(ctx, u, mix).eff >= bestEff * 0.3);
  }

  const techs = allB.filter((b) => b.role === 'tech').sort((a, b) => a.minerals + a.gas - (b.minerals + b.gas) || (a.type < b.type ? -1 : 1));
  const producers = allB.filter((b) => b.trains.length > 0 && !b.townhall && !upgradeOf[b.type]).map((b) => b.type);

  let firstProd = '';
  const effOf = (k: string): number => {
    const u = unitByKey[k];
    return u ? unitEff(ctx, u, mix).eff : 0;
  };
  const t1 = comp
    .filter((c) => c.tier === 1 && c.core && !grown(unitByKey[c.unit]) && (unitByKey[c.unit]?.weapons ?? []).some((w) => w.targets !== 'air'))
    .sort((a, b) => effOf(b.unit) - effOf(a.unit) || (a.unit < b.unit ? -1 : 1));
  // the first production building must be buildable straight away (needs nothing but the townhall)
  const openNow = (b: string): boolean => (bd(b)?.requires ?? []).every((r) => !!bd(r)?.townhall);
  for (const c of t1) {
    const u = unitByKey[c.unit];
    if (!u) continue;
    const prod = eggs ? undefined : u.from.find((b) => !bd(b)?.townhall && !upgradeOf[b]);
    const unlock = u.requires.filter((b) => !bd(b)?.townhall && !upgradeOf[b]);
    if (unlock.length > 1 || (prod && unlock.length && unlock[0] !== prod)) continue;
    const pick = prod ?? unlock[0];
    if (pick && openNow(pick)) {
      firstProd = pick;
      break;
    }
  }

  const abilityUnlocks: Record<string, boolean> = {};
  for (const u of allU) for (const a of u.abilities) {
    const ad = ctx.data.ability(a);
    if (ad?.requires) abilityUnlocks[ad.requires] = true;
  }
  const research = race.research
    .map((k) => ctx.data.research(k))
    .filter((r): r is NonNullable<typeof r> => !!r)
    .sort((a, b) => (abilityUnlocks[a.key] ? 0 : 1) - (abilityUnlocks[b.key] ? 0 : 1) || a.minerals + a.gas - (b.minerals + b.gas) || (a.key < b.key ? -1 : 1))
    .map((r) => r.key);
  const researchB = allB.filter((b) => b.role === 'research').map((b) => b.type);
  const defs = allB.filter((b) => b.role === 'defense' && b.minerals > 0);
  const defense =
    defs.filter((b) => b.gas === 0 && b.minerals >= 120).sort((a, b) => a.minerals - b.minerals)[0]?.type ??
    defs.sort((a, b) => a.minerals - b.minerals)[0]?.type ??
    '';
  const defenses = defs.filter((b) => b.minerals <= 260).map((b) => b.type);

  return {
    eggs,
    construct: race.mechanics.build === 'construct',
    worker: race.worker,
    hall: race.townhall,
    supply: race.supplyBuilding ?? '',
    gas: race.refineryBuilding ?? '',
    comp,
    needs,
    firstProd,
    tech2: techs[0]?.type ?? '',
    tech3: techs[1]?.type ?? '',
    producers,
    research,
    researchB,
    defense,
    defenses,
    detectorUnit,
    growth,
    upgradeOf,
    toggles,
    spells,
  };
}

/** Expected enemy army make-up (fractions of its supply). */
interface Mix {
  air: number;
  armored: number;
  light: number;
}

/** Damage per second against ground and air targets of the given make-up (best mode). */
function unitDps(u: UnitDataView, mix: Mix): { ground: number; air: number } {
  let ground = 0;
  let air = 0;
  const sets = [u.weapons];
  for (const md of u.modes) sets.push(md.weapons);
  for (const ws of sets) {
    let g = 0;
    let a = 0;
    for (const w of ws) {
      const bonus = (w.bonus.armored ?? 0) * mix.armored + (w.bonus.light ?? 0) * mix.light;
      const hit = Math.max(0.5, w.damage + bonus - 1);
      let dps = w.suicide ? hit * w.hits * 0.35 : (hit * w.hits) / Math.max(0.1, w.cooldown);
      dps *= 1 + 0.6 * w.splashRadius;
      if (w.range <= 1) dps *= 0.75;
      else if (w.range >= 5) dps *= 1.1;
      if (w.targets !== 'air') g += dps;
      if (w.targets !== 'ground') a += dps;
    }
    if (ws !== u.weapons) {
      g *= 0.8;
      a *= 0.8;
    }
    if (g + a > ground + air) {
      ground = g;
      air = a;
    }
  }
  return { ground, air };
}

/** Lanchester cost-efficiency: dps x toughness / cost^2 against the expected enemy make-up. */
function unitEff(ctx: Ctx, u: UnitDataView, mix: Mix): { eff: number; air: number } {
  const d = unitDps(u, mix);
  const dps = d.ground * (1 - mix.air) + d.air * mix.air;
  const hp = (u.hp + u.shields) * (1 + u.armor * 0.08);
  // an evolved or merged unit also costs what it grew from
  const costOf = (x: UnitDataView, depth: number): number => {
    let c = x.minerals + 0.8 * x.gas;
    if (depth < 4) for (const k of sourcesOf(x)) {
      const src = ctx.data.unit(k);
      if (src) c += costOf(src, depth + 1);
    }
    return c;
  };
  const c = Math.max(10, costOf(u, 0));
  return { eff: (dps * hp * 100) / (c * c), air: d.air };
}

function cost(u: { minerals: number; gas: number } | undefined): number {
  return u ? u.minerals + u.gas : 1e9;
}

function makeOpening(p: Prof): Step[] {
  const op: Step[] = [];
  const step = (s: number, id: string): void => {
    if (id) op.push({ s, build: id });
  };
  step(15, p.firstProd);
  step(16, p.gas);
  op.push({ s: p.eggs ? 17 : 19, expand: true });
  step(21, p.gas);
  step(26, p.tech2);
  op.push({ s: 42, expand: true });
  step(66, p.tech3);
  op.push({ s: 80, expand: true });
  return op;
}

function initMem(ctx: Ctx, lv: Level): Mem | null {
  const raw = ctx.memory as unknown as Partial<Mem>;
  if (raw.v === 1 && raw.prof) return raw as Mem;
  const prof = buildProfile(ctx);
  if (!prof) return null;
  const m: Mem = {
    v: 1,
    prof,
    op: makeOpening(prof),
    step: 0,
    state: 'gather',
    attackSupply: lv.attackSupply,
    attackStrength: 0,
    target: null,
    lastAmove: -1000,
    enemyMem: {},
    enemyAir: 0,
    enemyLight: 0,
    enemyArmored: 0,
    enemyArmy: 0,
    enemyValue: 0,
    foes: {},
    foesSeen: 0,
    cloakSeen: false,
    ghostHits: 0,
    scoutId: 0,
    scoutDone: false,
    peekId: 0,
    peekAt: 0,
    retreatAt: -10000,
    expandWorker: 0,
    expandTries: {},
    baseDist: [],
    searchIdx: 0,
    bad: {},
    modeIdle: {},
    badTiles: {},
    expandBase: -1,
    expandAt: 0,
    defStart: 0,
    defPeak: 0,
  };
  Object.assign(ctx.memory, m);
  return ctx.memory as unknown as Mem;
}

// ------------------------------------------------------------------ helpers

function techHas(ctx: Ctx, k: string): boolean {
  return (ctx.me.tech[k] ?? 0) > 0;
}

function techMet(ctx: Ctx, req: readonly string[]): boolean {
  for (const r of req) if (!techHas(ctx, r)) return false;
  return true;
}

function afford(s: Snap, m: number, g: number): boolean {
  return s.minerals >= m && s.gas >= g;
}

function spend(s: Snap, m: number, g: number): void {
  s.minerals -= m;
  s.gas -= g;
}

const supplyCache: Record<string, number> = {};
function enemySupply(ctx: Ctx, e: EnemyView): number {
  const k = e.defId;
  let v = supplyCache[k];
  if (v === undefined) {
    const d = ctx.data.unit(e.type, e.race);
    v = d ? Math.max(0.5, d.supply) : 1;
    supplyCache[k] = v;
  }
  return v;
}

function snapshot(ctx: Ctx, m: Mem, lv: Level): Snap {
  const p = m.prof;
  const halls: B[] = [];
  const builtHalls: B[] = [];
  const workers: U[] = [];
  const army: U[] = [];
  const unitCount: Record<string, number> = {};
  const bCount: Record<string, number> = {};
  const bDone: Record<string, number> = {};
  let armySupply = 0;
  let pendingSupply = 0;
  const gasOf: Record<string, number> = {};
  const inc = (r: Record<string, number>, k: string, n = 1): void => {
    r[k] = (r[k] ?? 0) + n;
  };
  for (const b of ctx.buildings) {
    if (b.role === 'townhall' || ctx.data.building(b.type)?.townhall) {
      halls.push(b);
      if (b.built) builtHalls.push(b);
    }
    let t: string | undefined = b.type;
    let guard = 0;
    while (t && guard++ < 6) {
      inc(bCount, t);
      if (b.built) inc(bDone, t);
      t = p.upgradeOf[t];
    }
    // slow townhalls only count once nearly done
    if (!b.built && (b.type !== p.hall || b.progress > 0.75)) pendingSupply += ctx.data.building(b.type)?.providesSupply ?? 0;
    for (const q of b.queue) {
      if (q.kind === 'unit') inc(unitCount, q.id);
      else if (q.kind === 'morph') inc(bCount, q.id);
    }
  }
  const unitData = (k: string): UnitDataView | undefined => ctx.data.unit(k);
  const refineries: Record<string, boolean> = {};
  for (const r of ctx.resources) if (r.kind === 'refinery' && r.owner === ctx.me.index) refineries[String(r.id)] = true;
  for (const u of ctx.units) {
    inc(unitCount, u.type);
    if (u.morphingTo) inc(unitCount, u.morphingTo);
    if (u.worker) {
      workers.push(u);
      const g = u.inside || (u.order.kind === 'gather' ? u.order.targetId ?? 0 : 0);
      if (g && refineries[String(g)]) gasOf[String(u.id)] = g;
      else if (u.carrying === 'gas' && u.order.kind === 'return') gasOf[String(u.id)] = -1;
      if (u.order.kind === 'build' && u.order.buildType) {
        inc(bCount, u.order.buildType);
        if (u.order.buildType !== p.hall) pendingSupply += ctx.data.building(u.order.buildType)?.providesSupply ?? 0;
      }
      continue;
    }
    if (p.needs[u.type] !== undefined || u.detector) {
      army.push(u);
      armySupply += unitData(u.type)?.supply ?? 1;
    } else {
      const d = unitData(u.type);
      if (d && d.weapons.length && d.summonedBy.length) army.push(u);
    }
  }
  for (const e of ctx.eggs) if (e.hatching) inc(unitCount, e.hatching);
  // keep-out zones around mineral lines
  const keepOut: Snap['keepOut'] = [];
  for (const h of halls) {
    let x0 = h.tx;
    let y0 = h.ty;
    let x1 = h.tx + h.tw;
    let y1 = h.ty + h.th;
    for (const r of ctx.resources) {
      if (r.kind === 'refinery') continue;
      if (d2(r, h) > 121) continue;
      if (r.tx < x0) x0 = r.tx;
      if (r.ty < y0) y0 = r.ty;
      if (r.tx + 2 > x1) x1 = r.tx + 2;
      if (r.ty + 2 > y1) y1 = r.ty + 2;
    }
    keepOut.push({ x0: x0 - 1, y0: y0 - 1, x1: x1 + 1, y1: y1 + 1 });
  }
  let main: B | undefined;
  let bd = 1e18;
  for (const h of builtHalls) {
    const dd = d2(h, ctx.me.startPos);
    if (dd < bd) {
      bd = dd;
      main = h;
    }
  }
  const es = ctx.map.enemyStarts[0];
  const enemyStart: Pt = es ? { x: es.x, y: es.y } : { x: ctx.map.width / 2, y: ctx.map.height / 2 };
  return {
    halls,
    builtHalls,
    workers,
    army,
    armySupply,
    unitCount,
    bCount,
    bDone,
    pendingSupply,
    gasOf,
    cmds: 0,
    placements: 0,
    keepOut,
    main,
    enemyStart,
    gatherPt: ctx.me.startPos,
    minerals: ctx.me.minerals,
    gas: ctx.me.gas,
    held: 0,
    lv,
    acts: 0,
  };
}

// ------------------------------------------------------------------ observation

function observe(ctx: Ctx, m: Mem, s: Snap): void {
  const seen: Record<string, boolean> = {};
  for (const e of ctx.enemies) {
    if (e.isBuilding) {
      const hall = !!ctx.data.building(e.type, e.race)?.townhall;
      m.enemyMem[String(e.id)] = { x: e.x, y: e.y, hall };
      seen[String(e.id)] = true;
      continue;
    }
    if (e.worker) continue;
    const d = ctx.data.unit(e.type, e.race);
    if (!d || (!d.weapons.length && !d.modes.some((md) => md.weapons.length) && !d.abilities.length)) continue;
    m.foes[String(e.id)] = {
      s: enemySupply(ctx, e),
      v: d.minerals + d.gas + 25,
      t: ctx.tick,
      air: e.air,
      light: e.attributes.indexOf('light') >= 0,
      armored: e.attributes.indexOf('armored') >= 0,
    };
    if (e.cloaked) m.cloakSeen = true;
    m.foesSeen = ctx.tick;
  }
  for (const ev of ctx.events) {
    if (ev.kind !== 'enemyKilled') continue;
    delete m.foes[String(ev.id)];
    delete m.enemyMem[String(ev.id)];
  }
  for (const k in m.enemyMem) {
    const em = m.enemyMem[k];
    if (!em) continue;
    if (!seen[k] && ctx.map.visible(em.x, em.y)) delete m.enemyMem[k];
  }
  let air = 0;
  let light = 0;
  let armored = 0;
  let armyS = 0;
  let value = 0;
  for (const k in m.foes) {
    const f = m.foes[k];
    if (!f) continue;
    // units unseen for 3 minutes may be long dead
    if (ctx.tick - f.t > 3600) {
      delete m.foes[k];
      continue;
    }
    armyS += f.s;
    value += f.v;
    if (f.air) air += f.s;
    if (f.light) light += f.s;
    if (f.armored) armored += f.s;
  }
  m.enemyAir = air;
  m.enemyLight = light;
  m.enemyArmored = armored;
  m.enemyArmy = armyS;
  m.enemyValue = value;
  // losses with nothing visible nearby hint at cloaked attackers
  for (const ev of ctx.events) {
    if (ev.kind !== 'unitLost' || ev.isBuilding) continue;
    let near = false;
    for (const e of ctx.enemies) if (d2(e, ev) < 121) near = true;
    if (!near && ctx.time > 240) m.ghostHits++;
  }
  if (m.ghostHits >= 3) m.cloakSeen = true;
  void s;
}

// ------------------------------------------------------------------ economy

interface Patch {
  r: ResourceView;
  hall: B;
}

function patches(ctx: Ctx, s: Snap): Patch[] {
  const out: Patch[] = [];
  for (const r of ctx.resources) {
    if (r.kind !== 'mineral' || r.amount <= 0) continue;
    for (const h of s.builtHalls) {
      if (d2(r, h) <= 100) {
        out.push({ r, hall: h });
        break;
      }
    }
  }
  return out;
}

function mineralLoad(s: Snap): Record<string, number> {
  const load: Record<string, number> = {};
  for (const w of s.workers) {
    if (w.order.kind === 'gather' && w.order.targetId !== undefined) {
      const k = String(w.order.targetId);
      load[k] = (load[k] ?? 0) + 1;
    }
  }
  return load;
}

function bestMineral(ps: Patch[], load: Record<string, number>, w: Vec2, cap: number): ResourceView | undefined {
  let best: ResourceView | undefined;
  let bs = 1e18;
  for (const p of ps) {
    const l = load[String(p.r.id)] ?? 0;
    if (l >= cap) continue;
    const sc = l * 1000 + dist(p.r, w) * 0.05 + dist(p.r, p.hall) * 0.5;
    if (sc < bs) {
      bs = sc;
      best = p.r;
    }
  }
  return best;
}

function workerTarget(ctx: Ctx, s: Snap, ps: Patch[]): number {
  let refs = 0;
  for (const r of ctx.resources) if (r.kind === 'refinery' && r.owner === ctx.me.index && r.amount > 0) refs++;
  return Math.min(s.lv.maxWorkers, 4 + ps.length * 2 + refs * 3);
}

function isFree(m: Mem, w: U): boolean {
  return w.id !== m.scoutId && w.id !== m.expandWorker && !w.morphingTo && !w.inside;
}

function pickWorker(m: Mem, s: Snap, at: Vec2): U | undefined {
  let best: U | undefined;
  let bd = 1e18;
  for (const w of s.workers) {
    if (!isFree(m, w)) continue;
    const k = w.order.kind;
    if (k !== 'gather' && k !== 'return' && k !== 'idle') continue;
    if (s.gasOf[String(w.id)]) continue;
    const dd = dist(w, at) + (w.carrying ? 2 : 0);
    if (dd < bd) {
      bd = dd;
      best = w;
    }
  }
  return best;
}

function economy(ctx: Ctx, m: Mem, s: Snap): void {
  const p = m.prof;
  const ps = patches(ctx, s);
  const load = mineralLoad(s);
  // idle workers mine
  for (const w of s.workers) {
    if (!w.idle || !isFree(m, w)) continue;
    const r = bestMineral(ps, load, w, 3);
    if (r) {
      w.gather(r);
      load[String(r.id)] = (load[String(r.id)] ?? 0) + 1;
    }
  }
  // rebalance oversaturated patches now and then
  if (ctx.tick % 100 === 0) {
    let moved = 0;
    for (const w of s.workers) {
      if (moved >= 6) break;
      if (w.order.kind !== 'gather' || w.order.targetId === undefined || !isFree(m, w)) continue;
      const k = String(w.order.targetId);
      if ((load[k] ?? 0) < 3) continue;
      const r = bestMineral(ps, load, w, 2);
      if (!r) break;
      w.gather(r);
      load[k] = (load[k] ?? 1) - 1;
      load[String(r.id)] = (load[String(r.id)] ?? 0) + 1;
      moved++;
    }
  }
  // gas saturation
  let perGas = s.lv.gasPer;
  if (s.gas > 500 && s.gas > s.minerals * 1.5) perGas = 1;
  else if (s.gas > 200 && s.gas > s.minerals * 0.8) perGas = Math.min(perGas, 2);
  for (const r of ctx.resources) {
    if (r.kind !== 'refinery' || r.owner !== ctx.me.index || r.amount <= 0) continue;
    const ref = ctx.buildings.find((b) => b.id === r.id);
    if (!ref || !ref.built) continue;
    const mine = s.workers.filter((w) => s.gasOf[String(w.id)] === r.id);
    if (mine.length > perGas) {
      for (const w of mine.slice(perGas)) {
        if (w.inside) continue;
        const mr = bestMineral(ps, load, w, 3);
        if (mr) w.gather(mr);
        delete s.gasOf[String(w.id)];
      }
      continue;
    }
    for (let i = mine.length; i < perGas; i++) {
      let best: U | undefined;
      let bd = 1e18;
      for (const w of s.workers) {
        if (!isFree(m, w) || s.gasOf[String(w.id)]) continue;
        if (w.order.kind !== 'gather' && w.order.kind !== 'idle') continue;
        if (w.carrying) continue;
        const dd = d2(w, r);
        if (dd < bd) {
          bd = dd;
          best = w;
        }
      }
      if (!best) break;
      best.gather(r.id);
      s.gasOf[String(best.id)] = r.id;
    }
  }
  // worker production (egg races hatch workers in production)
  if (!p.eggs) {
    const target = workerTarget(ctx, s, ps);
    let total = s.workers.length + (s.unitCount[p.worker] ?? 0) - countType(s.workers, p.worker);
    const wd = ctx.data.unit(p.worker);
    const needArmy = s.lv.armyFirst && ctx.time > 240 && total >= 16 && (s.armySupply < total * 0.45 || s.armySupply < m.enemyArmy * 0.8);
    if (needArmy && s.minerals < 400) total = target;
    for (const h of s.builtHalls) {
      if (total >= target) break;
      if (h.queue.length >= 1) continue;
      if (!wd || !afford(s, wd.minerals, 0)) break;
      if (ctx.me.supplyUsed + wd.supply > ctx.me.supplyMax) break;
      h.train(p.worker);
      spend(s, wd.minerals, 0);
      total++;
    }
  }
  // construct races: resume abandoned buildings
  if (p.construct && ctx.tick % 20 === 0) {
    for (const b of ctx.buildings) {
      if (b.built) continue;
      const busy = s.workers.some((w) => w.order.targetId === b.id && (w.order.kind === 'construct' || w.order.kind === 'repair'));
      if (busy) continue;
      const w = pickWorker(m, s, b);
      if (w) w.repair(b);
    }
  }
}

function countType(us: readonly U[], t: string): number {
  let n = 0;
  for (const u of us) if (u.type === t) n++;
  return n;
}

// ------------------------------------------------------------------ placement

function awayFromMinerals(ctx: Ctx, h: B): Pt {
  let mx = 0;
  let my = 0;
  let n = 0;
  for (const r of ctx.resources) {
    if (r.kind === 'refinery' || d2(r, h) > 100) continue;
    mx += r.x;
    my += r.y;
    n++;
  }
  if (!n) return { x: 0, y: 1 };
  const dx = h.x - mx / n;
  const dy = h.y - my / n;
  const l = Math.sqrt(dx * dx + dy * dy) || 1;
  return { x: dx / l, y: dy / l };
}

function gapOk(ctx: Ctx, tx: number, ty: number, w: number, h: number): boolean {
  const map = ctx.map;
  for (let x = tx - 1; x <= tx + w; x++) {
    if (!map.buildable(x, ty - 1) || !map.buildable(x, ty + h)) return false;
  }
  for (let y = ty; y < ty + h; y++) {
    if (!map.buildable(tx - 1, y) || !map.buildable(tx + w, y)) return false;
  }
  return true;
}

function inKeepOut(s: Snap, tx: number, ty: number, w: number, h: number): boolean {
  for (const k of s.keepOut) if (tx < k.x1 && tx + w > k.x0 && ty < k.y1 && ty + h > k.y0) return true;
  return false;
}

function spiral(ctx: Ctx, s: Snap, bd: BuildingDataView, a: Pt, maxR: number, strict: boolean, powerSpots: Pt[], badTiles: Record<string, number>): Pt | null {
  const [w, h] = bd.size;
  const cx = Math.floor(a.x) - Math.floor(w / 2);
  const cy = Math.floor(a.y) - Math.floor(h / 2);
  for (let r = 0; r <= maxR; r++) {
    for (let dy = -r; dy <= r; dy++) {
      const edgeY = dy === -r || dy === r;
      for (let dx = -r; dx <= r; dx += edgeY ? 1 : 2 * r) {
        const tx = cx + dx;
        const ty = cy + dy;
        if (tx < 2 || ty < 2 || tx + w > ctx.map.width - 2 || ty + h > ctx.map.height - 2) {
          if (r === 0) break;
          continue;
        }
        if (inKeepOut(s, tx, ty, w, h)) {
          if (r === 0) break;
          continue;
        }
        if (strict && powerSpots.length) {
          let close = false;
          for (const p of powerSpots) if (d2(p, { x: tx + w / 2, y: ty + h / 2 }) < 25) close = true;
          if (close) {
            if (r === 0) break;
            continue;
          }
        }
        if (!ctx.map.explored(tx, ty) || !ctx.map.explored(tx + w - 1, ty + h - 1) || badTiles[tx + ',' + ty] !== undefined) {
          if (r === 0) break;
          continue;
        }
        if (ctx.map.canPlace(bd.type, tx, ty) && (!strict || gapOk(ctx, tx, ty, w, h))) return { x: tx, y: ty };
        if (r === 0) break;
      }
    }
  }
  return null;
}

function findSpot(ctx: Ctx, m: Mem, s: Snap, bd: BuildingDataView, defensive: boolean): Pt | null {
  const main = s.main ?? s.builtHalls[0];
  if (!main) return null;
  const anchors: Pt[] = [];
  const away = awayFromMinerals(ctx, main);
  if (defensive) {
    const front = frontBase(s) ?? main;
    const dd = dist(front, s.enemyStart) || 1;
    anchors.push({ x: front.x + ((s.enemyStart.x - front.x) / dd) * 7, y: front.y + ((s.enemyStart.y - front.y) / dd) * 7 });
  }
  if (bd.needsPower) {
    for (const b of ctx.buildings) if (b.built && (ctx.data.building(b.type)?.powerRadius ?? 0) > 0) anchors.push(b);
  }
  anchors.push({ x: main.x + away.x * 7, y: main.y + away.y * 7 });
  anchors.push({ x: main.x + away.y * 7, y: main.y - away.x * 7 });
  anchors.push({ x: main.x - away.y * 7, y: main.y + away.x * 7 });
  for (const h of s.builtHalls) {
    if (h === main) continue;
    const aw = awayFromMinerals(ctx, h);
    anchors.push({ x: h.x + aw.x * 6, y: h.y + aw.y * 6 });
  }
  const powerSpots: Pt[] = [];
  if (bd.powerRadius > 0) for (const b of ctx.buildings) if ((ctx.data.building(b.type)?.powerRadius ?? 0) > 0) powerSpots.push(b);
  for (const strict of [true, false]) {
    for (const a of anchors.slice(0, 6)) {
      const spot = spiral(ctx, s, bd, a, strict ? 9 : 12, strict, powerSpots, m.badTiles);
      if (spot) return spot;
    }
  }
  return null;
}

function freeGeyser(ctx: Ctx, s: Snap): ResourceView | undefined {
  for (const r of ctx.resources) {
    if (r.kind !== 'geyser' || r.hasRefinery || r.amount <= 0) continue;
    let near = false;
    for (const h of s.builtHalls) if (d2(r, h) <= 169) near = true;
    if (!near) continue;
    if (s.workers.some((w) => w.order.kind === 'build' && w.order.x === r.tx && w.order.y === r.ty)) continue;
    return r;
  }
  return undefined;
}

function buildStructure(ctx: Ctx, m: Mem, s: Snap, type: string, defensive = false): boolean {
  const bd = ctx.data.building(type);
  if (!bd || !afford(s, bd.minerals, bd.gas) || !techMet(ctx, bd.requires)) return false;
  if (s.placements >= 2) return false;
  let spot: Pt | null = null;
  if (bd.refinery) {
    const g = freeGeyser(ctx, s);
    if (g) spot = { x: g.tx, y: g.ty };
  } else {
    s.placements++;
    spot = findSpot(ctx, m, s, bd, defensive);
  }
  if (!spot) {
    return false;
  }
  const w = pickWorker(m, s, { x: spot.x + bd.size[0] / 2, y: spot.y + bd.size[1] / 2 });
  if (!w) return false;
  w.build(type, spot);
  spend(s, bd.minerals, bd.gas);
  s.bCount[type] = (s.bCount[type] ?? 0) + 1;
  s.pendingSupply += bd.providesSupply;
  // keep this worker from being picked twice this step
  (w as { order: unknown }).order = { kind: 'build', buildType: type, x: spot.x, y: spot.y };
  s.cmds++;
  return true;
}

/** Get building `id`: morph an existing building into it, or place it. */
function obtain(ctx: Ctx, m: Mem, s: Snap, id: string): boolean {
  const bd = ctx.data.building(id);
  if (!bd || !techMet(ctx, bd.requires) || !afford(s, bd.minerals, bd.gas)) return false;
  const from = m.prof.upgradeOf[id];
  if (from) {
    const src = ctx.buildings.find((b) => b.built && b.type === from && b.queue.length === 0);
    if (!src) return false;
    src.morph(id);
    spend(s, bd.minerals, bd.gas);
    s.bCount[id] = (s.bCount[id] ?? 0) + 1;
    return true;
  }
  if (bd.townhall) return expand(ctx, m, s);
  return buildStructure(ctx, m, s, id);
}

// ------------------------------------------------------------------ expansion

function baseTaken(ctx: Ctx, m: Mem, b: Pt): boolean {
  for (const h of ctx.buildings) if (d2(h, b) < 25) return true;
  for (const k in m.enemyMem) {
    const e = m.enemyMem[k];
    if (e && d2(e, b) < 196) return true;
  }
  return false;
}

function expand(ctx: Ctx, m: Mem, s: Snap): boolean {
  const p = m.prof;
  const builder = s.workers.find((w) => w.order.kind === 'build' && w.order.buildType === p.hall);
  if (builder) {
    if (ctx.tick - m.expandAt < 1200 || m.expandBase < 0) return true;
    // stuck walking to an unreachable spot: give up on that base
    builder.stop();
    m.expandTries[String(m.expandBase)] = 99;
    m.expandBase = -1;
    return false;
  }
  const hd = ctx.data.building(p.hall);
  if (!hd || !afford(s, hd.minerals, 0)) return false;
  const bases = ctx.map.bases;
  const order: number[] = [];
  for (let i = 0; i < bases.length; i++) {
    const b = bases[i];
    if (!b || baseTaken(ctx, m, b)) continue;
    if ((m.expandTries[String(i)] ?? 0) > 40) continue;
    if ((m.baseDist[i] ?? 1e9) >= 1e8) continue;
    order.push(i);
  }
  order.sort((a, b) => (m.baseDist[a] ?? 1e9) - (m.baseDist[b] ?? 1e9) || a - b);
  const i = order[0];
  if (i === undefined) return false;
  const b = bases[i];
  if (!b) return false;
  let w = ctx.units.find((u) => u.id === m.expandWorker && u.worker);
  if (!w) {
    w = pickWorker(m, s, b);
    if (!w) return false;
    m.expandWorker = w.id;
  }
  const key = String(i);
  // unexplored ground may hide an enemy hall: walk there first
  if (!ctx.map.explored(b.tx, b.ty) || !ctx.map.explored(b.tx + 4, b.ty + 4)) {
    if (w.order.kind !== 'move') {
      w.move(b);
      m.expandTries[key] = (m.expandTries[key] ?? 0) + 2;
    }
    return true;
  }
  if (!ctx.map.canPlace(p.hall, b.tx, b.ty)) {
    m.expandTries[key] = (m.expandTries[key] ?? 0) + 3;
    return false;
  }
  w.build(p.hall, { x: b.tx, y: b.ty });
  m.expandTries[key] = (m.expandTries[key] ?? 0) + 1;
  m.expandBase = i;
  m.expandAt = ctx.tick;
  spend(s, hd.minerals, 0);
  m.expandWorker = 0;
  return true;
}

/** Ground distance from the main to each base, one per step. */
function measureBases(ctx: Ctx, m: Mem): void {
  const n = m.baseDist.length;
  const b = ctx.map.bases[n];
  if (!b) return;
  const start = ctx.me.startPos;
  let d: number | null = dist(start, b);
  if (d > 2) {
    const pd = ctx.map.pathDistance({ x: start.x, y: start.y + 3.5 }, { x: b.x, y: b.y + 3.5 });
    d = pd ?? ctx.map.pathDistance({ x: start.x + 3.5, y: start.y }, { x: b.x + 3.5, y: b.y });
    if (d === null) d = dist(start, b) * 1.6;
  }
  m.baseDist.push(d);
}

// ------------------------------------------------------------------ supply

function supply(ctx: Ctx, m: Mem, s: Snap): void {
  const p = m.prof;
  if (!p.supply || ctx.me.supplyMax >= 200) return;
  let prod = s.halls.length;
  for (const b of ctx.buildings) if (p.producers.indexOf(b.type) >= 0) prod++;
  const used = ctx.me.supplyUsed;
  const buffer = used < 30 ? 1 + prod : 3 + prod * 2 + (used > 80 ? 6 : 0);
  if (ctx.me.supplyMax + s.pendingSupply - used >= buffer) return;
  buildStructure(ctx, m, s, p.supply);
}

// ------------------------------------------------------------------ build order & macro

function targetTier(ctx: Ctx, s: Snap): number {
  const sup = ctx.me.supplyUsed / s.lv.slow;
  const t = ctx.time / s.lv.slow;
  if (sup >= 70 || t > 660) return 3;
  if (sup >= 26 || t > 330) return 2;
  return 1;
}

function hallCount(s: Snap, m: Mem): number {
  return s.bCount[m.prof.hall] ?? 0;
}

function doStep(ctx: Ctx, m: Mem, s: Snap, st: Step, idx: number): 'done' | 'wait' {
  const used = ctx.me.supplyUsed;
  if (st.expand) {
    let wanted = 1;
    for (let i = 0; i <= idx; i++) if (m.op[i]?.expand) wanted++;
    if (s.halls.length >= wanted || s.halls.length >= s.lv.maxBases || used < s.lv.expandSupply) return 'done';
    expand(ctx, m, s);
    return used > st.s + 14 ? 'done' : 'wait';
  }
  if (st.build) {
    const id = st.build;
    const bd = ctx.data.building(id);
    if (!bd) return 'done';
    let wanted = 0;
    for (let i = 0; i <= idx; i++) if (m.op[i]?.build === id) wanted++;
    const have = ctx.buildings.filter((b) => b.type === id || m.prof.upgradeOf[b.type] === id || m.prof.upgradeOf[m.prof.upgradeOf[b.type] ?? ''] === id).length;
    if (have >= wanted) return 'done';
    if (!techMet(ctx, bd.requires)) return used > st.s + 20 ? 'done' : 'wait';
    if (bd.refinery && !freeGeyser(ctx, s) && !s.workers.some((w) => w.order.buildType === id)) return 'done';
    if ((s.bCount[id] ?? 0) >= wanted) return 'wait';
    obtain(ctx, m, s, id);
    return 'wait';
  }
  return 'done';
}

function buildOrder(ctx: Ctx, m: Mem, s: Snap): void {
  let guard = 0;
  while (m.step < m.op.length && guard++ < 10) {
    const st = m.op[m.step];
    if (!st) break;
    if (ctx.me.supplyUsed < st.s * s.lv.slow && !(s.minerals > 500 && st.build)) break;
    if (doStep(ctx, m, s, st, m.step) === 'wait') break;
    m.step++;
  }
}

/** Bases we want by now (more over time), and whether we are short of them. */
function wantExpand(ctx: Ctx, m: Mem, s: Snap): boolean {
  if (m.state === 'defend' || s.workers.length < 12 || ctx.me.supplyUsed < s.lv.expandSupply) return false;
  const t = ctx.time;
  let want = 1 + (t >= 150 ? 1 : 0) + (t >= 360 ? 1 : 0) + (t >= 540 ? 1 : 0) + (t >= 720 ? 1 : 0) + (t >= 900 ? 1 : 0);
  want = Math.min(want, s.lv.maxBases + 1 + Math.floor(t / 600));
  let active = 0;
  for (const h of s.halls) if (!h.built || mineralsNear(ctx, h) >= 4) active++;
  if (active >= want) return false;
  for (let i = 0; i < ctx.map.bases.length; i++) {
    const b = ctx.map.bases[i];
    if (b && !baseTaken(ctx, m, b) && (m.expandTries[String(i)] ?? 0) <= 40) return true;
  }
  return false;
}

function reserve(ctx: Ctx, m: Mem, s: Snap): { m: number; g: number } {
  if (wantExpand(ctx, m, s)) return { m: ctx.data.building(m.prof.hall)?.minerals ?? 400, g: 0 };
  const st = m.op[m.step];
  if (!st || (m.step > 2 && !st.expand) || ctx.me.supplyUsed < st.s * s.lv.slow) return { m: 0, g: 0 };
  if (st.build) {
    const bd = ctx.data.building(st.build);
    return bd ? { m: bd.minerals, g: bd.gas } : { m: 0, g: 0 };
  }
  const hd = ctx.data.building(m.prof.hall);
  return { m: hd?.minerals ?? 0, g: 0 };
}

function mineralsNear(ctx: Ctx, h: B): number {
  let n = 0;
  for (const r of ctx.resources) if (r.kind === 'mineral' && r.amount > 0 && d2(r, h) <= 100) n++;
  return n;
}

function macro(ctx: Ctx, m: Mem, s: Snap): void {
  const p = m.prof;
  // gas: more refineries as the economy grows, unless gas already piles up
  if (p.gas && s.gas < 100 && s.minerals >= 300 && ctx.time > 200) {
    let refs = 0;
    for (const b of ctx.buildings) if (b.type === p.gas) refs++;
    for (const w of s.workers) if (w.order.buildType === p.gas) refs++;
    const want = Math.min(s.builtHalls.length * 2, 1 + Math.floor(s.workers.length / 14));
    if (refs < want && freeGeyser(ctx, s) && buildStructure(ctx, m, s, p.gas)) return;
  }
  const tier = targetTier(ctx, s);
  const used = ctx.me.supplyUsed;
  const wanted: string[] = [];
  const add = (b: string): void => {
    if (b && wanted.indexOf(b) < 0) wanted.push(b);
  };
  for (const c of p.comp) {
    if (c.tier > tier || !c.core) continue;
    for (const b of p.needs[c.unit] ?? []) add(b);
  }
  if (tier >= 2) {
    add(p.tech2);
    for (const r of p.researchB) add(r);
  }
  if (tier >= 3) add(p.tech3);
  const rank = (b: string): number => (b === p.tech3 ? 3 : b === p.tech2 ? 2 : 1);
  const order = wanted.slice().sort((a, b) => {
    const da = ctx.data.building(a);
    const db = ctx.data.building(b);
    return rank(a) - rank(b) || cost(da) - cost(db) || (a < b ? -1 : 1);
  });
  for (const id of order) {
    if ((s.bCount[id] ?? 0) > 0) continue;
    if (obtain(ctx, m, s, id)) return;
  }
  // more production
  if (!p.eggs) {
    const bank = s.minerals > 800 ? 1 + Math.floor((s.minerals - 800) / 600) : 0;
    for (const id of p.producers) {
      if (wanted.indexOf(id) < 0) continue;
      const th = p.producers.length === 1 ? [0, 18, 30, 46, 66, 90, 115, 140] : id === p.firstProd ? [0, 26, 40, 70, 110] : [0, 70, 120];
      let want = 0;
      for (const t of th) if (used >= t) want++;
      want = Math.max(1, Math.round(want * s.lv.prodScale)) + (id === p.firstProd ? bank : 0);
      const bd = ctx.data.building(id);
      if (!bd) continue;
      if ((s.bCount[id] ?? 0) < Math.min(10, want) && techMet(ctx, bd.requires) && s.minerals >= bd.minerals) {
        if (buildStructure(ctx, m, s, id)) return;
      }
    }
  }
  // replace bases running dry
  let active = 0;
  for (const h of s.halls) if (mineralsNear(ctx, h) >= 4) active++;
  const maxBases = s.lv.maxBases + Math.floor(ctx.time / 600);
  const hd = ctx.data.building(p.hall);
  if (hd && active < Math.min(maxBases, 2 + Math.floor(ctx.time / 420)) && s.halls.length < maxBases + 2 && s.minerals >= hd.minerals) {
    if (expand(ctx, m, s)) return;
  }
  // egg layers: an extra hall for more eggs when banking
  if (p.eggs && s.minerals > 450 && s.halls.length < s.lv.maxBases + 3) {
    let eggs = 0;
    for (const h of s.builtHalls) eggs += h.eggs;
    if (eggs < 2 && (expand(ctx, m, s) || buildStructure(ctx, m, s, p.hall))) return;
  }
  const bases = hallCount(s, m);
  if (bases < s.lv.maxBases && ((s.minerals > 600 && used > 50) || (used > 90 && bases < 3))) {
    if (expand(ctx, m, s)) return;
  }
  // more gas when starved
  if (p.gas && s.gas < 150 && s.minerals > 400 && freeGeyser(ctx, s)) {
    let refs = 0;
    for (const b of ctx.buildings) if (b.type === p.gas) refs++;
    if (refs < s.halls.length * 2 && buildStructure(ctx, m, s, p.gas)) return;
  }
  // a little static defense at the front
  if (s.lv.defense && ctx.time > 270 && p.defense) {
    const bd = ctx.data.building(p.defense);
    const want = ctx.time > 600 ? 3 : 1;
    if (bd && (s.bCount[p.defense] ?? 0) < want && techMet(ctx, bd.requires) && s.minerals > bd.minerals + 100) {
      if (buildStructure(ctx, m, s, p.defense, true)) return;
    }
  }
  // detection
  if (m.cloakSeen) {
    if (p.detectorUnit) {
      for (const r of p.needs[p.detectorUnit] ?? []) if ((s.bCount[r] ?? 0) === 0 && obtain(ctx, m, s, r)) return;
    } else {
      for (const d of p.defenses) {
        const bd = ctx.data.building(d);
        if (!bd) continue;
        if ((s.bCount[d] ?? 0) >= Math.min(3, s.halls.length)) continue;
        if (!techMet(ctx, bd.requires)) {
          for (const r of bd.requires) if ((s.bCount[r] ?? 0) === 0 && obtain(ctx, m, s, r)) return;
          continue;
        }
        if (buildStructure(ctx, m, s, d, true)) return;
      }
    }
  }
  // research
  if ((s.minerals > 250 && s.gas > 150) || (s.minerals > 150 && s.gas > 300)) researchStep(ctx, m, s);
}

function researchStep(ctx: Ctx, m: Mem, s: Snap): void {
  const busy: Record<string, boolean> = {};
  for (const b of ctx.buildings) for (const q of b.queue) if (q.kind === 'research') busy[q.id] = true;
  for (const k of m.prof.research) {
    if (ctx.me.upgrades.indexOf(k) >= 0 || busy[k] || (m.bad['r:' + k] ?? 0) > 4) continue;
    const rd = ctx.data.research(k);
    if (!rd || !afford(s, rd.minerals, rd.gas) || !techMet(ctx, rd.requires)) continue;
    // ability unlocks only once we field the casters
    let caster = '';
    for (const u of ctx.data.allUnits()) {
      for (const a of u.abilities) if (ctx.data.ability(a)?.requires === k) caster = u.type;
    }
    if (caster && (s.unitCount[caster] ?? 0) < 2) continue;
    const at = ctx.buildings.find((b) => b.built && b.powered && b.queue.length === 0 && (b.type === rd.at || m.prof.upgradeOf[b.type] === rd.at));
    if (!at) continue;
    at.research(k);
    spend(s, rd.minerals, rd.gas);
    return;
  }
}

// ------------------------------------------------------------------ production

function pickUnit(ctx: Ctx, m: Mem, s: Snap, options: readonly string[]): string | null {
  const p = m.prof;
  const avail: Comp[] = [];
  for (const c of p.comp) {
    const u = ctx.data.unit(c.unit);
    if (!u || grown(u) || !techMet(ctx, u.requires)) continue;
    if (!p.eggs && !u.from.some((b) => techHas(ctx, b))) continue;
    if ((m.bad['u:' + c.unit] ?? 0) > 6) continue;
    avail.push(c);
  }
  const army = Math.max(6, m.enemyArmy);
  const mix: Mix = m.enemyArmy > 3
    ? { air: m.enemyAir / army, armored: m.enemyArmored / army, light: m.enemyLight / army }
    : { air: 0.15, armored: 0.35, light: 0.4 };
  const effs: Record<string, number> = {};
  let bestEff = 0;
  // price gas by what is in the bank: floating gas makes gas-heavy units cheap, and the reverse
  const gasRate = Math.max(0.35, Math.min(1.6, (s.minerals + 150) / (s.gas + 150)));
  for (const c of avail) {
    const d = ctx.data.unit(c.unit);
    if (!d || c.support) continue;
    const listed = Math.max(1, d.minerals + d.gas);
    const ef = unitEff(ctx, d, mix).eff * (listed / Math.max(1, d.minerals + d.gas * gasRate)) ** 2;
    effs[c.unit] = ef;
    if (ef > bestEff) bestEff = ef;
  }
  const weights: Record<string, number> = {};
  let totalW = 0;
  for (const c of avail) {
    let w = c.support ? 0.08 : ((effs[c.unit] ?? 0) / Math.max(1e-6, bestEff)) ** 2;
    if (!c.support && w < 0.12) continue;
    weights[c.unit] = w;
    totalW += w;
  }
  // enough anti-air for what they field
  if (mix.air > 0.05) {
    let aaShare = 0;
    for (const u of s.army) {
      const d = ctx.data.unit(u.type);
      if (d && unitDps(d, mix).air > 0) aaShare += d.supply;
    }
    aaShare /= Math.max(1, s.armySupply);
    if (aaShare < mix.air * 1.3) {
      for (const c of avail) {
        const d = ctx.data.unit(c.unit);
        if (!d || c.support || unitDps(d, mix).air <= 0) continue;
        const w = 0.5 + (effs[c.unit] ?? 0) / Math.max(1e-6, bestEff);
        totalW += w - (weights[c.unit] ?? 0);
        weights[c.unit] = w;
      }
    }
  }
  const det = p.detectorUnit;
  if (det && m.cloakSeen && options.indexOf(det) >= 0 && (s.unitCount[det] ?? 0) < 2) {
    const dd = ctx.data.unit(det);
    if (dd && techMet(ctx, dd.requires) && (p.eggs || dd.from.some((b) => techHas(ctx, b)))) return det;
  }
  let best: string | null = null;
  let bestDef = -1e9;
  const total = Math.max(1, s.armySupply);
  for (const u of options) {
    const w = weights[u];
    if (!w) continue;
    const c = p.comp.find((x) => x.unit === u);
    if (!c) continue;
    const have = s.unitCount[u] ?? 0;
    if (have >= c.max) continue;
    const share = (have * (ctx.data.unit(u)?.supply ?? 1)) / total;
    const deficit = w / totalW - share + ctx.rng.next() * 0.04;
    if (deficit > bestDef) {
      bestDef = deficit;
      best = u;
    }
  }
  return best;
}

function production(ctx: Ctx, m: Mem, s: Snap): void {
  if (m.prof.eggs) {
    eggProduction(ctx, m, s);
    return;
  }
  const res = { m: 0, g: 0 };
  for (const b of ctx.buildings) {
    if (!b.built || !b.powered || b.role === 'townhall') continue;
    if (m.prof.producers.indexOf(b.type) < 0) continue;
    if (b.queue.length >= s.lv.queue) continue;
    if (s.acts >= s.lv.apm) return;
    const bd = ctx.data.building(b.type);
    if (!bd) continue;
    const opts = bd.trains.filter((x) => x !== m.prof.worker);
    let u = pickUnit(ctx, m, s, opts);
    if (!u) continue;
    let d = ctx.data.unit(u);
    if (!d) continue;
    if (s.gas - res.g < d.gas && s.minerals - res.m > 300) {
      const alt = pickUnit(ctx, m, s, opts.filter((x) => (ctx.data.unit(x)?.gas ?? 1e9) <= s.gas - res.g));
      if (alt) {
        u = alt;
        d = ctx.data.unit(u);
        if (!d) continue;
      }
    }
    if (s.minerals - res.m < d.minerals || s.gas - res.g < d.gas) continue;
    if (ctx.me.supplyUsed + d.supply > ctx.me.supplyMax) return;
    b.train(u);
    s.acts++;
    spend(s, d.minerals, d.gas);
    s.unitCount[u] = (s.unitCount[u] ?? 0) + 1;
    s.armySupply += d.supply;
  }
}

function eggProduction(ctx: Ctx, m: Mem, s: Snap): void {
  const p = m.prof;
  const ps = patches(ctx, s);
  const target = workerTarget(ctx, s, ps);
  const res = { m: 0, g: 0 };
  const hives = s.builtHalls.filter((h) => h.eggs > 0);
  const eggsLeft: number[] = hives.map((h) => h.eggs);
  let workers = s.workers.length;
  const wd = ctx.data.unit(p.worker);
  const threatened = m.state === 'defend';
  let supplyUsed = ctx.me.supplyUsed;
  const opts = p.comp.filter((c) => !grown(ctx.data.unit(c.unit))).map((c) => c.unit);
  if (p.detectorUnit && m.cloakSeen) opts.push(p.detectorUnit);
  const hatch = (unit: string): boolean => {
    for (let i = 0; i < hives.length; i++) {
      const h = hives[i];
      if (!h || (eggsLeft[i] ?? 0) <= 0) continue;
      h.train(unit);
      s.acts++;
      eggsLeft[i] = (eggsLeft[i] ?? 1) - 1;
      return true;
    }
    return false;
  };
  for (let guard = 0; guard < 12 && s.acts < s.lv.apm; guard++) {
    if (supplyUsed + 1 > ctx.me.supplyMax) break;
    const wantWorker =
      wd &&
      workers < target &&
      (!threatened || workers < 16) &&
      (!s.lv.armyFirst || s.armySupply > workers * (ctx.time > 300 ? 0.6 : 0.35) || workers < 20) &&
      (s.armySupply >= m.enemyArmy * 0.8 || workers < 20);
    if (wantWorker && wd) {
      if (s.minerals + s.held < wd.minerals) return;
      if (!hatch(p.worker)) return;
      spend(s, wd.minerals, 0);
      supplyUsed += wd.supply;
      workers++;
      continue;
    }
    const u = pickUnit(ctx, m, s, opts);
    if (!u) break;
    const d = ctx.data.unit(u);
    if (!d) break;
    if (s.minerals - res.m < d.minerals || s.gas - res.g < d.gas || supplyUsed + d.supply > ctx.me.supplyMax) {
      // fall back to the cheapest affordable fighter when minerals pile up
      let cheap: UnitDataView | undefined;
      for (const x of opts) {
        const xd = ctx.data.unit(x);
        if (!xd || !xd.weapons.length || !techMet(ctx, xd.requires) || xd.gas > s.gas - res.g) continue;
        if ((m.bad['u:' + x] ?? 0) > 6) continue;
        if (!cheap || xd.minerals < cheap.minerals) cheap = xd;
      }
      if (cheap && s.minerals - res.m > cheap.minerals + 100 && supplyUsed + cheap.supply <= ctx.me.supplyMax) {
        if (!hatch(cheap.type)) return;
        spend(s, cheap.minerals, cheap.gas);
        supplyUsed += cheap.supply;
        s.armySupply += cheap.supply;
        s.unitCount[cheap.type] = (s.unitCount[cheap.type] ?? 0) + 1;
        continue;
      }
      break;
    }
    if (!hatch(u)) break;
    spend(s, d.minerals, d.gas);
    supplyUsed += d.supply;
    s.armySupply += d.supply;
    s.unitCount[u] = (s.unitCount[u] ?? 0) + 1;
  }
}

function growUnits(ctx: Ctx, m: Mem, s: Snap): void {
  for (const [from, to] of m.prof.growth) {
    const c = m.prof.comp.find((x) => x.unit === to);
    if (!c) continue;
    const d = ctx.data.unit(to);
    if (!d || !techMet(ctx, d.requires) || !afford(s, d.minerals + 35, d.gas + 15)) continue;
    const have = s.unitCount[to] ?? 0;
    if (have >= c.max) continue;
    if (from.length > 1) {
      if (mergeUnits(ctx, s, from, to, have)) {
        spend(s, d.minerals, d.gas);
        s.unitCount[to] = have + 1;
      }
      continue;
    }
    const src = ctx.units.filter((u) => u.type === from[0] && !u.morphingTo);
    if (have >= src.length * 0.35) continue;
    const pick = src.slice(0, c.max < 5 ? 1 : 2);
    if (!pick.length) continue;
    for (const u of pick) u.morph(to);
    spend(s, d.minerals * pick.length, d.gas * pick.length);
    s.unitCount[to] = have + pick.length;
  }
}

/** Merge one group into `to` (the engine pulls in partners within 4 tiles); else walk a group together. */
function mergeUnits(ctx: Ctx, s: Snap, recipe: readonly string[], to: string, have: number): boolean {
  // spent casters first, and keep about half the sources unmerged
  const free = ctx.units
    .filter((u) => recipe.indexOf(u.type) >= 0 && !u.morphingTo && !u.inside && !u.stunned && u.order.kind !== 'ability')
    .sort((a, b) => a.energy - b.energy || a.id - b.id);
  if (have >= Math.floor(free.length / recipe.length)) return false;
  const groupAt = (lead: U, r: number): U[] | null => {
    const used: number[] = [lead.id];
    const out: U[] = [lead];
    for (let i = 1; i < recipe.length; i++) {
      const mate = free.find((u) => used.indexOf(u.id) < 0 && u.type === recipe[i] && d2(u, lead) <= r * r);
      if (!mate) return null;
      used.push(mate.id);
      out.push(mate);
    }
    return out;
  };
  for (const lead of free) {
    if (lead.type !== recipe[0]) continue;
    if (groupAt(lead, 3.5)) {
      lead.morph(to);
      return true;
    }
  }
  const lead = free.find((u) => u.type === recipe[0]);
  const group = lead && groupAt(lead, 1e4);
  if (lead && group) {
    const ids = group.slice(1).map((u) => u.id);
    ctx.act.move(ids, { x: lead.x, y: lead.y });
    s.cmds++;
  }
  return false;
}

// ------------------------------------------------------------------ military

function frontBase(s: Snap): B | undefined {
  let best: B | undefined;
  let bd = 1e18;
  for (const h of s.halls) {
    const dd = d2(h, s.enemyStart);
    if (dd < bd) {
      bd = dd;
      best = h;
    }
  }
  return best;
}

function walkableNear(ctx: Ctx, p: Pt): Pt {
  const cx = Math.floor(p.x);
  const cy = Math.floor(p.y);
  for (let r = 0; r <= 6; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        if (ctx.map.walkable(cx + dx, cy + dy) && ctx.map.buildable(cx + dx, cy + dy)) return { x: cx + dx + 0.5, y: cy + dy + 0.5 };
      }
    }
  }
  return p;
}

function mobile(m: Mem, u: U): boolean {
  return !u.mode && !u.morphingTo && !u.inside && u.speed > 0 && !(u.order.kind === 'ability' && !!m.prof.toggles[u.type]);
}

function military(ctx: Ctx, m: Mem, s: Snap): void {
  // rally between our bases, a little toward the enemy
  const hc = centroid(s.halls);
  if (hc) {
    const dd = dist(hc, s.enemyStart) || 1;
    s.gatherPt = walkableNear(ctx, { x: hc.x + ((s.enemyStart.x - hc.x) / dd) * 7, y: hc.y + ((s.enemyStart.y - hc.y) / dd) * 7 });
  }
  // threats near our structures
  let tx = 0;
  let ty = 0;
  let tn = 0;
  let threat = 0;
  let threatVal = 0;
  for (const e of ctx.enemies) {
    if (e.isBuilding) continue;
    let close = false;
    for (const b of ctx.buildings) {
      if (d2(b, e) < 256) {
        close = true;
        break;
      }
    }
    if (!close) continue;
    tx += e.x;
    ty += e.y;
    tn++;
    threat += e.worker ? 0.5 : enemySupply(ctx, e);
    threatVal += foeValue(ctx, e);
  }
  const army = s.army.filter((u) => mobile(m, u) && u.id !== m.peekId);
  if (tn > 0 && (m.state !== 'attack' || threat > s.armySupply * 0.4)) {
    if (m.state === 'attack') m.attackSupply += 6;
    if (m.state !== 'defend') {
      m.defStart = s.armySupply;
      m.defPeak = 0;
    }
    if (threat > m.defPeak) m.defPeak = threat;
    m.state = 'defend';
    const tp = { x: tx / tn, y: ty / tn };
    const main = s.main ?? s.builtHalls[0];
    // our side: whole army plus static defense near the threat
    let ours = 0;
    for (const u of s.army) ours += ownValue(ctx, u);
    for (const b of ctx.buildings) if (b.built && b.role === 'defense' && d2(b, tp) < 144) ours += 250;
    const nearHome = !main || d2(main, tp) < 196;
    if (ours >= threatVal * 0.8 || nearHome || !main) {
      if (ctx.tick - m.lastAmove >= 40 && army.length) {
        ctx.act.amove(army, tp);
        m.lastAmove = ctx.tick;
      } else {
        const idle = army.filter((u) => u.idle);
        if (idle.length) ctx.act.amove(idle, tp);
      }
    } else if (ctx.tick - m.lastAmove >= 40 && army.length) {
      // too strong out there: fall back under the main's defenses and let them come
      ctx.act.move(army.filter((u) => d2(u, main) > 64), { x: main.x, y: main.y });
      m.lastAmove = ctx.tick;
    }
    if (s.lv.pull && s.armySupply < threat * 0.5 && threat >= 3 && ctx.tick % 40 < 4) {
      const pull = s.workers.filter((w) => isFree(m, w) && d2(w, tp) < 144).slice(0, Math.ceil(threat * 2));
      if (pull.length) ctx.act.amove(pull, tp);
    }
    return;
  }
  let mineV = 0;
  for (const u of army) mineV += ownValue(ctx, u);
  const maxed = ctx.me.supplyUsed >= 180;
  if (m.state === 'defend') {
    m.state = 'gather';
    // held the line: strike back while they rebuild
    if (ctx.time >= s.lv.firstAttack && s.armySupply >= 16 && mineV >= m.enemyValue * 1.3 + 200) startAttack(ctx, m, s);
    else if (army.length) ctx.act.move(army, s.gatherPt);
    const back = s.workers.filter((w) => w.order.kind === 'amove');
    if (back.length) ctx.act.stop(back);
    return;
  }
  const c0 = centroid(army);
  const fight = c0 ? localFight(ctx, s, c0, 14) : null;
  if (m.state === 'gather') {
    // enemy army near ours: engage together unless hopeless
    if (fight && fight.n > 0 && fight.foe <= fight.mine * 1.3 + 150) {
      if (ctx.tick - m.lastAmove >= 20) {
        ctx.act.amove(army, fight.at);
        m.lastAmove = ctx.tick;
      }
      return;
    }
    const idle = army.filter((u) => u.idle && d2(u, s.gatherPt) > 49);
    if (idle.length) ctx.act.amove(idle, s.gatherPt);
    // an enemy army we have not seen lately is assumed about as big as ours
    const known = m.foesSeen > 0 && ctx.tick - m.foesSeen < 1200;
    const foeV = known ? m.enemyValue : Math.max(m.enemyValue, mineV * 0.9);
    const ahead = s.lv.cautious && s.armySupply >= 30 && mineV >= foeV * 1.35 + 300;
    const big = s.armySupply >= m.attackSupply && (!s.lv.cautious || mineV >= foeV * 1.05);
    const rested = ctx.tick - m.retreatAt > 400;
    if ((ctx.time >= s.lv.firstAttack && rested && (ahead || big)) || maxed) startAttack(ctx, m, s);
    return;
  }
  // attacking
  const contact = inContact(ctx, army);
  if (!maxed && (s.armySupply < m.attackStrength * 0.3 || (s.lv.cautious && !contact && mineV < m.enemyValue * 0.8))) {
    m.state = 'gather';
    m.retreatAt = ctx.tick;
    m.attackSupply = Math.min(110, m.attackSupply + 12);
    if (army.length) ctx.act.move(army, s.gatherPt);
    return;
  }
  const t0 = m.target;
  const idleAt = !!t0 && army.length > 0 && army.filter((u) => u.idle).length > army.length * 0.6 && army.some((u) => d2(u, t0) < 64);
  if (!t0 || targetCleared(ctx, m, t0) || idleAt) m.target = pickTarget(ctx, m, s);
  const t = m.target ? walkableNear(ctx, m.target) : null;
  if (!t || !c0) return;
  // the forward group fights; reinforcements gather at home and join in bunches
  const homeD = dist(s.gatherPt, t);
  const front = army.filter((u) => dist(u, t) < homeD * 0.75 || d2(u, s.gatherPt) > 400);
  const lead = centroid(front.length ? front : army) ?? c0;
  const group = front.length ? front : army;
  const rest = front.length ? army.filter((u) => front.indexOf(u) < 0) : [];
  if (rest.length) {
    let restSup = 0;
    for (const u of rest) restSup += ctx.data.unit(u.type)?.supply ?? 1;
    if (restSup >= 8 || front.length < 3) {
      if (ctx.tick % 40 === 0) ctx.act.amove(rest, walkableNear(ctx, lead));
    } else {
      const idle = rest.filter((u) => u.idle && d2(u, s.gatherPt) > 49);
      if (idle.length) ctx.act.move(idle, s.gatherPt);
    }
  }
  const lf = localFight(ctx, s, lead, 14);
  if (!maxed && s.lv.cautious && lf.n > 0 && lf.foe > (contact ? lf.mine * 3 : lf.mine * 1.4) + 200) {
    // outmatched where the army stands: fall back and come back bigger
    m.state = 'gather';
    m.retreatAt = ctx.tick;
    m.attackSupply = Math.min(110, Math.max(m.attackSupply, s.armySupply) + 10);
    ctx.act.move(army, s.gatherPt);
    return;
  }
  // far ahead: split up and raze every known structure at once
  if (lf.n === 0 && s.armySupply >= 40 && m.enemyArmy <= 8 && mineV > m.enemyValue * 4 + 1500) {
    spreadAttack(ctx, m, group);
    return;
  }
  if (lf.n > 0) {
    if (ctx.tick - m.lastAmove >= 20) {
      const send = group.filter((u) => u.order.kind !== 'attack');
      if (send.length) ctx.act.amove(send, lf.at);
      m.lastAmove = ctx.tick;
    }
    return;
  }
  if (ctx.tick - m.lastAmove > 40 && group.length) {
    // regroup stragglers before pushing on
    let far = 0;
    for (const u of group) if (d2(u, lead) > 144) far++;
    if (far > group.length * 0.35 && d2(lead, t) > 400 && ctx.tick % 240 < 80) {
      ctx.act.amove(group, walkableNear(ctx, lead));
    } else {
      const send = group.filter((u) => u.order.kind !== 'attack');
      if (send.length) ctx.act.amove(send, t);
    }
    m.lastAmove = ctx.tick;
  } else {
    const idle = group.filter((u) => u.idle);
    if (idle.length && !hitNearby(ctx, idle)) ctx.act.amove(idle, t);
  }
}

/** Send groups of the army to different enemy structures (or unseen bases when none are known). */
function spreadAttack(ctx: Ctx, m: Mem, army: readonly U[]): void {
  if (ctx.tick - m.lastAmove < 40) {
    const idle = army.filter((u) => u.idle);
    if (idle.length) hitNearby(ctx, idle);
    return;
  }
  m.lastAmove = ctx.tick;
  const spots: Pt[] = [];
  for (const k in m.enemyMem) {
    const e = m.enemyMem[k];
    if (!e || spots.some((p) => d2(p, e) < 144)) continue;
    spots.push({ x: e.x, y: e.y });
  }
  if (!spots.length) {
    for (const b of ctx.map.bases) if (!ctx.map.visible(b.x, b.y)) spots.push({ x: b.x, y: b.y });
  }
  if (!spots.length) return;
  const k = Math.min(spots.length, 4, Math.max(1, Math.floor(army.length / 6)));
  const c = centroid(army) ?? spots[0]!;
  const targets = spots.sort((a, b) => d2(a, c) - d2(b, c)).slice(0, k);
  const cap = Math.ceil(army.length / k);
  const load: number[] = targets.map(() => 0);
  const groups: U[][] = targets.map(() => []);
  for (const u of army) {
    let bi = -1;
    let bd = 1e18;
    for (let i = 0; i < targets.length; i++) {
      const dd = d2(u, targets[i]!);
      if ((load[i] ?? 0) < cap && dd < bd) {
        bd = dd;
        bi = i;
      }
    }
    if (bi < 0) continue;
    load[bi] = (load[bi] ?? 0) + 1;
    groups[bi]!.push(u);
  }
  for (let i = 0; i < targets.length; i++) {
    const g = groups[i]!.filter((u) => u.order.kind !== 'attack');
    const idle = g.filter((u) => u.idle);
    const go = idle.length && hitNearby(ctx, idle) ? g.filter((u) => !u.idle) : g;
    if (go.length) ctx.act.amove(go, walkableNear(ctx, targets[i]!));
  }
}

/** Idle units with an enemy in reach go for it (structures too: attack-move may stop short of them). */
function hitNearby(ctx: Ctx, idle: readonly U[]): boolean {
  let any = false;
  if (!ctx.enemies.length) return false;
  for (const u of idle) {
    let best: EnemyView | undefined;
    let bs = 1e18;
    for (const e of ctx.enemies) {
      const dd = d2(e, u) + (e.isBuilding ? 100 : 0);
      if (dd < bs && dd < 400) {
        bs = dd;
        best = e;
      }
    }
    if (!best) continue;
    any = true;
    if (best.isBuilding) u.attack(best);
    else u.amove(best);
  }
  return any;
}

/** Any of our fighters within 7 tiles of a visible enemy fighter. */
function inContact(ctx: Ctx, army: readonly U[]): boolean {
  for (const e of ctx.enemies) {
    if (e.isBuilding || e.worker) continue;
    for (const u of army) if (d2(u, e) < 49) return true;
  }
  return false;
}

function startAttack(ctx: Ctx, m: Mem, s: Snap): void {
  m.state = 'attack';
  m.attackStrength = s.armySupply;
  m.target = pickTarget(ctx, m, s);
  m.lastAmove = -1000;
}

/** Resource value of a unit scaled by remaining health. */
function foeValue(ctx: Ctx, e: EnemyView): number {
  if (e.worker) return 25;
  const d = ctx.data.unit(e.type, e.race);
  const v = d ? d.minerals + d.gas + 25 : 100;
  return v * (0.3 + (0.7 * (e.hp + e.shields)) / Math.max(1, e.maxHp + e.maxShields));
}

function ownValue(ctx: Ctx, u: U): number {
  const d = ctx.data.unit(u.type);
  const v = d ? d.minerals + d.gas + 25 : 100;
  return v * (0.3 + (0.7 * (u.hp + u.shields)) / Math.max(1, u.maxHp + u.maxShields));
}

/** Enemy vs own strength around a point (supply, defenses count extra). */
function localFight(ctx: Ctx, s: Snap, c: Pt, r: number): { foe: number; mine: number; n: number; at: Pt } {
  let foe = 0;
  let n = 0;
  let x = 0;
  let y = 0;
  const rr = r * r;
  for (const e of ctx.enemies) {
    if (e.worker || d2(e, c) > rr) continue;
    if (e.isBuilding) {
      if (e.built && ctx.data.building(e.type, e.race)?.role === 'defense') foe += 250;
      continue;
    }
    foe += foeValue(ctx, e);
    n++;
    x += e.x;
    y += e.y;
  }
  let mine = 0;
  for (const u of s.army) if (d2(u, c) < rr * 1.6) mine += ownValue(ctx, u);
  return { foe, mine, n, at: n ? { x: x / n, y: y / n } : c };
}

function centroid(us: readonly Vec2[]): Pt | null {
  if (!us.length) return null;
  let x = 0;
  let y = 0;
  for (const u of us) {
    x += u.x;
    y += u.y;
  }
  return { x: x / us.length, y: y / us.length };
}

function targetCleared(ctx: Ctx, m: Mem, t: Pt): boolean {
  if (!ctx.map.visible(t.x, t.y)) return false;
  for (const k in m.enemyMem) {
    const e = m.enemyMem[k];
    if (e && d2(e, t) < 100) return false;
  }
  return true;
}

function pickTarget(ctx: Ctx, m: Mem, s: Snap): Pt | null {
  const from: Pt = centroid(s.army) ?? s.main ?? ctx.me.startPos;
  let best: Pt | null = null;
  let bd = 1e18;
  for (const k in m.enemyMem) {
    const e = m.enemyMem[k];
    if (!e) continue;
    const dd = dist(e, from) - (e.hall ? 6 : 0);
    if (dd < bd) {
      bd = dd;
      best = { x: e.x, y: e.y };
    }
  }
  if (best) return best;
  for (const st of ctx.map.enemyStarts) if (!ctx.map.explored(st.x, st.y)) return { x: st.x, y: st.y };
  const bases = ctx.map.bases;
  for (let k = 0; k < bases.length; k++) {
    const b = bases[(m.searchIdx + k) % bases.length];
    if (b && !ctx.map.visible(b.x, b.y)) {
      m.searchIdx = (m.searchIdx + k + 1) % bases.length;
      return { x: b.x, y: b.y };
    }
  }
  const es = ctx.map.enemyStarts[0];
  return es ? { x: es.x, y: es.y } : null;
}

// ------------------------------------------------------------------ micro: engagement, modes and spells

function nearestFoe(u: Vec2, foes: readonly EnemyView[], r: number): EnemyView | undefined {
  let best: EnemyView | undefined;
  let bd = r * r;
  for (const e of foes) {
    const dd = d2(e, u);
    if (dd < bd) {
      bd = dd;
      best = e;
    }
  }
  return best;
}

/** Idle fighters near a fight join it (amove keeps auto-targeting, which beats manual focus here). */
function engageIdle(ctx: Ctx, s: Snap, foes: readonly EnemyView[]): void {
  if (!foes.length) return;
  for (const u of s.army) {
    if (!u.idle || u.mode || u.speed <= 0 || u.morphingTo || u.inside) continue;
    const near = nearestFoe(u, foes, 14);
    if (near) ctx.act.amove([u.id], { x: near.x, y: near.y });
  }
}

function micro(ctx: Ctx, m: Mem, s: Snap): void {
  let casts = 0;
  const foes = ctx.enemies.filter((e) => !e.isBuilding);
  engageIdle(ctx, s, foes);
  if (!ctx.enemies.length) {
    // nothing in sight: pack up deployed units after a while
    for (const u of s.army) if (u.mode && m.prof.toggles[u.type]) modeIdleTick(ctx, m, s, u, false);
    return;
  }
  casts += steerBursts(ctx, foes);
  const dodged = dodgeBursts(ctx, s, foes);
  for (const u of s.army) {
    if (casts >= Math.min(10, s.lv.apm * 2)) return;
    if (u.stunned || u.morphingTo || u.inside || dodged.has(u.id)) continue;
    const tg = m.prof.toggles[u.type];
    if (tg) {
      const d = ctx.data.unit(u.type);
      const baseW = d?.weapons ?? [];
      const modeW = d?.modes.find((md) => md.key === ctx.data.ability(tg[0])?.mode)?.weapons ?? [];
      const r = baseW.reduce((a, w) => Math.max(a, w.range), 0) + 3;
      const near = Math.max(r, 8);
      let n = 0;
      for (const e of foes) if (d2(e, u) < near * near) n++;
      let bld = false;
      if (!modeW.length || modeW.some((w) => w.targets !== 'air')) for (const e of ctx.enemies) if (e.isBuilding && d2(e, u) < 81) bld = true;
      // a mode with its own weapons is only worth it while they beat the normal ones here
      const modeVal = modeW.length ? volley(modeW, u, foes) : 1;
      const baseVal = modeW.length ? volley(baseW, u, foes) : 0;
      if (u.mode) {
        if (n > 0 && baseVal > modeVal) {
          u.cast(tg[1]);
          m.modeIdle[String(u.id)] = 0;
          casts++;
          continue;
        }
        if (modeIdleTick(ctx, m, s, u, n > 0 || bld)) casts++;
        continue;
      }
      if ((n >= 2 || (n >= 1 && baseW.length === 0) || bld) && (n === 0 || modeVal > baseVal)) {
        u.cast(tg[0]);
        m.modeIdle[String(u.id)] = 0;
        casts++;
        continue;
      }
    }
    if (u.order.kind === 'ability') continue;
    for (const k of m.prof.spells[u.type] ?? []) {
      if (planCast(ctx, u, k, foes, s)) {
        casts++;
        break;
      }
    }
  }
}

/** Damage per second these weapons would put on the foes within their reach (+3) of u. */
function volley(ws: readonly WeaponDataView[], u: Vec2, foes: readonly EnemyView[]): number {
  let t = 0;
  for (const w of ws) {
    const r = w.range + 3;
    for (const e of foes) {
      if (w.targets !== 'both' && (w.targets === 'air') !== e.air) continue;
      if (d2(e, u) > r * r) continue;
      let dmg = w.damage;
      for (const a of e.attributes) dmg += w.bonus[a] ?? 0;
      t += (dmg * Math.max(1, w.hits)) / Math.max(0.1, w.cooldown);
    }
  }
  return t;
}

/** Own units and buildings an effect of radius r at p would also hit. */
function friendsNear(ctx: Ctx, p: Vec2, r: number, skip = 0): number {
  let n = 0;
  for (const o of ctx.units) if (o.id !== skip && d2(o, p) <= r * r) n += o.worker ? 0.5 : 1;
  for (const b of ctx.buildings) if (d2(b, p) <= (r + 1) * (r + 1)) n += 0.5;
  return n;
}

/** Steer units that do their work by dying (steerable blasts) onto the best clump. */
function steerBursts(ctx: Ctx, foes: readonly EnemyView[]): number {
  let n = 0;
  for (const u of ctx.units) {
    const d = ctx.data.unit(u.type);
    const burst = d?.onDeath;
    if (!d || !burst || d.weapons.length || u.speed <= 0) continue;
    const r = burst.radius + 0.3;
    const mine = burst.affects === 'all';
    let best: EnemyView | undefined;
    let bs = 0;
    for (const c of foes) {
      if (d2(c, u) > 144) continue;
      let sc = 0;
      for (const o of foes) if (d2(o, c) <= r * r) sc += o.worker ? 0.5 : 1;
      if (mine) sc -= friendsNear(ctx, c, r + 0.5, u.id) * 1.5;
      sc -= dist(c, u) * 0.05;
      if (sc > bs) {
        bs = sc;
        best = c;
      }
    }
    if (best) {
      ctx.act.move([u.id], { x: best.x, y: best.y });
      n++;
    }
  }
  return n;
}

/** Steps our units out of enemy steerable blasts (a summoned unit that bursts on death), away from its centre. */
function dodgeBursts(ctx: Ctx, s: Snap, foes: readonly EnemyView[]): Set<number> {
  const out = new Set<number>();
  for (const e of foes) {
    const burst = ctx.data.unit(e.type, e.race)?.onDeath;
    if (!burst || burst.affects === 'allies') continue;
    const r = burst.radius + 1.2;
    for (const u of s.army) {
      if (out.has(u.id) || u.speed <= 0 || u.inside || d2(u, e) > r * r) continue;
      const d = dist(u, e) || 1;
      const to = { x: e.x + ((u.x - e.x) / d) * (r + 1), y: e.y + ((u.y - e.y) / d) * (r + 1) };
      ctx.act.move([u.id], { x: ctx.math.clamp(to.x, 1, ctx.map.width - 2), y: ctx.math.clamp(to.y, 1, ctx.map.height - 2) });
      out.add(u.id);
    }
  }
  return out;
}

/** Does an enemy pass the ability's `only` filter (same rule as the engine)? */
function allowed(ab: AbilityDataView, e: EnemyView): boolean {
  const o = ab.only;
  if (!o) return true;
  if (o.units && e.isBuilding) return false;
  if ((o.air !== undefined || o.ground !== undefined) && (e.air ? !o.air : !o.ground)) return false;
  if (o.attributes?.length && !o.attributes.some((a) => e.attributes.indexOf(a) >= 0)) return false;
  return true;
}

function modeIdleTick(ctx: Ctx, m: Mem, s: Snap, u: U, busy: boolean): boolean {
  const k = String(u.id);
  const t = busy ? 0 : (m.modeIdle[k] ?? 0) + ctx.stepInterval;
  m.modeIdle[k] = t;
  const tg = m.prof.toggles[u.type];
  if (tg && t > 100 && (m.state === 'attack' || d2(u, s.gatherPt) > 100)) {
    u.cast(tg[1]);
    m.modeIdle[k] = 0;
    return true;
  }
  return false;
}

function planCast(ctx: Ctx, u: U, key: string, foes: readonly EnemyView[], s: Snap): boolean {
  const ab = ctx.data.ability(key);
  if (!ab) return false;
  if (ab.requires && ctx.me.upgrades.indexOf(ab.requires) < 0) return false;
  if ((u.cooldowns[key] ?? 0) > 0 || u.energy < ab.energy) return false;
  // the engine already casts autocast abilities
  if (ab.autocast && u.autocast) return false;
  const reach = ab.range + 2;
  // effects that hit both sides count our own units in the area against the cast
  const mine = ab.affects === 'all';
  if (ab.target === 'self') {
    const big = ab.energy >= 75;
    const R = big ? 7 : 6;
    let n = 0;
    for (const e of foes) if (!e.worker && allowed(ab, e) && d2(e, u) < R * R) n++;
    if (mine && ab.radius > 0) n -= friendsNear(ctx, u, ab.radius, u.id) * 1.5;
    if (n >= (big ? 3 : 2)) {
      u.cast(key);
      return true;
    }
    return false;
  }
  if (ab.target === 'ally') {
    let best: U | undefined;
    let bs = 0.15;
    for (const a of s.army) {
      if (a.id === u.id || d2(a, u) > reach * reach) continue;
      const lost = 1 - (a.hp + a.shields) / Math.max(1, a.maxHp + a.maxShields);
      if (lost > bs) {
        bs = lost;
        best = a;
      }
    }
    if (best) {
      u.cast(key, best);
      return true;
    }
    return false;
  }
  if (ab.target === 'point') {
    const cands = foes.filter((e) => allowed(ab, e) && d2(e, u) <= (reach + 2) * (reach + 2));
    if (!cands.length) return false;
    const R = ab.radius > 0 ? ab.radius + 0.5 : 2.5;
    let best: EnemyView | undefined;
    let bn = 0;
    for (const c of cands) {
      let n = 0;
      for (const o of cands) if (d2(o, c) <= R * R) n += o.worker ? 0.5 : 1;
      // zones linger, so give our units a step of margin to walk in
      if (mine) n -= friendsNear(ctx, c, R + (ab.duration > 0 ? 1 : 0)) * 1.5;
      if (n > bn) {
        bn = n;
        best = c;
      }
    }
    const need = ab.energy >= 50 ? 3 : 2;
    if (best && bn >= need) {
      u.cast(key, { x: best.x, y: best.y });
      return true;
    }
    return false;
  }
  // enemy / unit targeted; energy drains go for whoever has the most energy to lose
  const drains = ab.effects.indexOf('energy') >= 0 && ab.effects.indexOf('damage') < 0;
  let best: EnemyView | undefined;
  let bs = -1;
  for (const e of foes) {
    const dd = dist(e, u);
    if (dd > reach || !allowed(ab, e)) continue;
    if (drains && e.energy < Math.max(25, ab.energy * 0.5)) continue;
    let sc = (drains ? e.energy * 3 : e.hp + e.shields) + (e.worker ? 0 : 40) - dd * 2;
    if (mine && ab.radius > 0) sc -= friendsNear(ctx, e, ab.radius) * 60;
    if (sc > bs) {
      bs = sc;
      best = e;
    }
  }
  if (!best && ab.energy === 0) {
    for (const e of ctx.enemies) if (e.isBuilding && allowed(ab, e) && dist(e, u) <= ab.range + 1) best = e;
  }
  if (!best) return false;
  if (ab.energy >= 100 && !drains && best.hp + best.shields < 100) return false;
  u.cast(key, best.id);
  return true;
}

// ------------------------------------------------------------------ scouting

function scout(ctx: Ctx, m: Mem, s: Snap): void {
  if (m.scoutDone) return;
  if (!m.scoutId) {
    if (ctx.me.supplyUsed < 15 || !ctx.map.enemyStarts.length || ctx.time > 300) return;
    const w = pickWorker(m, s, ctx.me.startPos);
    if (!w) return;
    m.scoutId = w.id;
  }
  const w = s.workers.find((u) => u.id === m.scoutId);
  if (!w) {
    // dead (or briefly inside something): give up once it stays gone
    if (!ctx.units.some((u) => u.id === m.scoutId)) m.scoutDone = true;
    return;
  }
  const next = ctx.map.enemyStarts.find((st) => !ctx.map.explored(st.x, st.y));
  let found = false;
  for (const k in m.enemyMem) if (m.enemyMem[k]) found = true;
  if (!next || found) {
    m.scoutDone = true;
    m.scoutId = 0;
    w.stop();
    return;
  }
  if (w.order.kind !== 'move') w.move(next);
}

/** Keep an eye on the enemy army: send a cheap fast fighter to their bases when we have not seen it lately. */
function peek(ctx: Ctx, m: Mem, s: Snap): void {
  const cur = m.peekId ? s.army.find((u) => u.id === m.peekId) : undefined;
  if (cur) {
    if (m.state !== 'gather' || ctx.tick - m.foesSeen < 40 || ctx.tick - m.peekAt > 1800) {
      cur.move(s.gatherPt);
      m.peekId = 0;
      return;
    }
    if (cur.idle) {
      const bases = ctx.map.bases.filter((b) => !ctx.map.visible(b.x, b.y));
      bases.sort((a, b) => d2(a, s.enemyStart) - d2(b, s.enemyStart));
      const b = bases[0];
      if (b) cur.move(b);
    }
    return;
  }
  m.peekId = 0;
  if (m.state !== 'gather' || ctx.time < 240 || ctx.tick - m.foesSeen < 900 || ctx.tick - m.peekAt < 900) return;
  let best: U | undefined;
  let bs = -1e9;
  for (const u of s.army) {
    if (!mobile(m, u)) continue;
    const d = ctx.data.unit(u.type);
    const sc = u.speed * 100 - (d ? d.minerals + d.gas : 100);
    if (sc > bs) {
      bs = sc;
      best = u;
    }
  }
  if (!best) return;
  m.peekId = best.id;
  m.peekAt = ctx.tick;
  const es = ctx.map.enemyStarts[0];
  let nat: Vec2 | undefined;
  let nd = 1e18;
  for (const b of ctx.map.bases) {
    if (!es || b.isStart) continue;
    const dd = d2(b, es);
    if (dd < nd) {
      nd = dd;
      nat = b;
    }
  }
  best.move(nat ?? s.enemyStart);
}

// ------------------------------------------------------------------ errors

function learn(ctx: Ctx, m: Mem): void {
  for (const e of ctx.lastErrors) {
    const head = /^'(train|research|build) ([^']+)'/.exec(e.message);
    if (!head) continue;
    if (head[1] === 'build') {
      const at = /at \((-?\d+), (-?\d+)\)/.exec(e.message);
      if (at && e.code === 'SW8008') {
        m.badTiles[at[1] + ',' + at[2]] = ctx.tick;
        const bi = ctx.map.bases.findIndex((b) => String(b.tx) === at[1] && String(b.ty) === at[2]);
        if (bi >= 0) m.expandTries[String(bi)] = (m.expandTries[String(bi)] ?? 0) + 25;
      }
      continue;
    }
    if (e.code === 'SW8007') continue;
    const key = head[2] ?? '';
    const k = (head[1] === 'train' ? 'u:' : 'r:') + key.slice(key.indexOf(':') + 1);
    m.bad[k] = (m.bad[k] ?? 0) + 1;
  }
  for (const k in m.badTiles) if (ctx.tick - (m.badTiles[k] ?? 0) > 1200) delete m.badTiles[k];
  // forgive slowly so transient failures (supply, money) do not ban a unit forever
  if (ctx.tick % 1200 === 0) for (const k in m.bad) m.bad[k] = Math.floor((m.bad[k] ?? 0) / 2);
}

/** A built-in bot on this brain at `level`. */
export function commander(lv: Level, meta: Pick<BotDef, 'id' | 'name' | 'desc'>): BotDef {
  const every = Math.max(1, Math.round(lv.think / 4));
  return defineBot({
    ...meta,
    onStep(ctx) {
      const m = initMem(ctx, lv);
      if (!m) return;
      learn(ctx, m);
      if (m.baseDist.length < ctx.map.bases.length) measureBases(ctx, m);
      const s = snapshot(ctx, m, lv);
      observe(ctx, m, s);
      // slower levels decide less often (offset per seat so two of them do not think in lockstep)
      const k = Math.floor(ctx.tick / ctx.stepInterval);
      if ((k + ctx.me.index) % every !== 0) return;
      const phase = every > 1 ? 0 : k % 2;
      military(ctx, m, s);
      if (lv.micro) micro(ctx, m, s);
      if (phase === 0) {
        supply(ctx, m, s);
        buildOrder(ctx, m, s);
      }
      // workers come first; then hold money for the next opening step (expansions above all)
      economy(ctx, m, s);
      if (phase === 0 && wantExpand(ctx, m, s)) expand(ctx, m, s);
      const hold = reserve(ctx, m, s);
      spend(s, hold.m, hold.g);
      s.held = hold.m;
      if (phase === 0) {
        if (m.step >= 3 || s.minerals > 400) macro(ctx, m, s);
        if (m.prof.growth.length) growUnits(ctx, m, s);
      }
      production(ctx, m, s);
      if (lv.scout) {
        scout(ctx, m, s);
        peek(ctx, m, s);
      }
    },
  });
}
