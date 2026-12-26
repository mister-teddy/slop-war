// Deterministic bridge between the Slop War simulation (`Game`) and sandboxed Bots.
//  - Strict fog-of-war filtering via `g.vision` (bots never see hidden/unrevealed enemies)
//  - 100% tile coordinates at the bot boundary (converts internal TILE=32 px)
//  - Structured SW8xxx command rejections fed back into `ctx.lastErrors`
//  - Content-addressed replay recording + deterministic match runner

import {
  BOT_MAX_FAULTS,
  BOT_STEP_INTERVAL,
  type AbilityDataView,
  type AbilityTarget,
  type Attribute,
  type BaseLocation,
  type BotCommandError,
  type BotEvent,
  type BotFault,
  type BotWireCommand,
  type BuildingDataView,
  type BuildingSnapshotBase,
  type BeaconView,
  type CampView,
  type Effect,
  type EffectKind,
  type EffectView,
  type EggView,
  type EnemyView,
  type ModeDataView,
  type PlayerInfo,
  type RampView,
  type RaceDataView,
  type ResearchDataView,
  type ResourceView,
  type Size,
  type Tier,
  type UnitDataView,
  type UnitOrderView,
  type UnitSnapshotBase,
  type Vec2,
  type WeaponDataView,
} from '@slopwar/api';
import { MAX_IDS, applyCommand, applyCommandDetailed } from './commands.ts';
import { K } from '../../check/src/pricing.ts';
import { MATCH_MINUTES, TICK_RATE, TILE } from './constants.ts';
import { ABILITY_DEFS, DEFS, PRODUCERS, RACES, RESEARCH_DEFS } from './data/index.ts';
import type { WeaponDef } from './data/types.ts';
import type { Entity } from './entity.ts';
import { Game, type SeatDrivers } from './game.ts';
import { F_RAMP, F_TREE, F_WALK, type GameMap } from './map/gamemap.ts';
import { dist } from './math.ts';
import type { PlayerSetup } from './player.ts';
import { ENGINE_VERSION, Playback, TranscriptRecorder, disposeDrivers, makeReplay, type ReplayFile, type SeatIdentity, type Takeover } from './replay.ts';
import { Scout } from './scout.ts';
import { isCloaked, maxHp, maxShields, techLevelOf } from './stats.ts';
import type { Command } from './types.ts';

export interface BotStaticInit {
  seat: number;
  race: string;
  seed: number;
  stepInterval: number;
  map: {
    id: string;
    width: number;
    height: number;
    /** Row-major 0/1 flags of length width*height */
    walkable: number[];
    buildable: number[];
    elevation: number[];
    ramp: number[];
    ramps: RampView[];
    /** Tile indices of the trees */
    trees: number[];
    camps: Omit<CampView, 'cleared'>[];
    beacons: Vec2[];
    nights: boolean;
    bases: BaseLocation[];
    startLocations: BaseLocation[];
    enemyStarts: BaseLocation[];
  };
  data: {
    races: Record<string, RaceDataView>;
    units: Record<string, UnitDataView>;
    buildings: Record<string, BuildingDataView>;
    abilities: Record<string, AbilityDataView>;
    research: Record<string, ResearchDataView>;
  };
}

export interface BotStepSnapshot {
  tick: number;
  time: number;
  stepInterval: number;
  me: PlayerInfo;
  units: UnitSnapshotBase[];
  buildings: BuildingSnapshotBase[];
  eggs: EggView[];
  enemies: EnemyView[];
  wild: EnemyView[];
  corpses: Vec2[];
  night: boolean;
  resources: ResourceView[];
  effects: EffectView[];
  dynamicMap: {
    /** Tile indices whose fallen tree this seat found out about since the last step */
    felled: number[];
    /** Indices of the camps it saw empty */
    cleared: number[];
    /** Who holds each beacon */
    holders: BeaconView['holder'][];
    /** Tile indices occupied by known structures/resources (flat x + y*w): own, visible, or remembered enemy ones */
    blocked: number[];
    /** Power field circles in tiles (only for field-placement races) */
    power: { x: number; y: number; r: number }[];
    /** Explored tiles covered by any race's spreading ground, as a 32-bit word bitset */
    groundWords: number[];
    /** Currently visible tile bitset encoded as base64-free 32-bit word array */
    visWords: number[];
    expWords: number[];
  };
  events: BotEvent[];
  lastErrors: BotCommandError[];
}

export interface BotStepOutput {
  commands: BotWireCommand[];
  faults: BotFault[];
  forfeited?: boolean;
}

export interface BotDriver {
  readonly id: string;
  readonly name: string;
  readonly hash?: string;
  /** `tick: text` lines the bot printed with console.log, capped. */
  readonly logs?: readonly string[];
  init(data: BotStaticInit): BotFault[];
  step(snapshot: BotStepSnapshot): BotStepOutput;
  dispose(): void;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function mapAbilityTarget(t: string): AbilityTarget {
  if (t === 'none') return 'self';
  if (t === 'point') return 'point';
  if (t === 'ally') return 'ally';
  if (t === 'enemy') return 'enemy';
  return 'unit';
}

function sizeFromRadius(r: number | undefined): Size {
  if (!r || r <= 7) return 'small';
  if (r <= 10) return 'medium';
  if (r <= 15) return 'large';
  return 'massive';
}

function weaponView(w: WeaponDef): WeaponDataView {
  const hits = w.hits ?? 1;
  return {
    name: w.name,
    damage: w.dmg,
    hits,
    cooldown: w.cd,
    dps: round2(w.suicide ? w.dmg : (w.dmg * hits) / Math.max(0.1, w.cd)),
    range: w.range,
    minRange: w.minRange ?? 0,
    targets: w.targets,
    splashRadius: w.splash ? w.splash.r[w.splash.r.length - 1] ?? 0 : 0,
    suicide: !!w.suicide,
    loot: w.loot ?? 0,
    bonus: { ...w.bonus },
  };
}

/** Effect kinds of `e`, outermost first (depth-first). */
function effectKinds(e: Effect<string>, out: EffectKind[] = []): EffectKind[] {
  out.push(e.kind);
  if (e.kind === 'sequence') for (const x of e.effects) effectKinds(x, out);
  else if ('effect' in e) effectKinds(e.effect, out);
  return out;
}

function summonOf(e: Effect<string>): string | undefined {
  if (e.kind === 'summon') return e.unit;
  if (e.kind === 'sequence') {
    for (const x of e.effects) {
      const s = summonOf(x);
      if (s) return s;
    }
    return undefined;
  }
  return 'effect' in e ? summonOf(e.effect) : undefined;
}

function areaOf(e: Effect<string>): { radius: number; affects: 'enemies' | 'allies' | 'all' } | undefined {
  if ((e.kind === 'area' || e.kind === 'zone' || e.kind === 'cone') && e.radius > 0) return { radius: e.radius, affects: e.affects };
  if (e.kind === 'sequence') {
    for (const x of e.effects) {
      const a = areaOf(x);
      if (a) return a;
    }
    return undefined;
  }
  return 'effect' in e ? areaOf(e.effect) : undefined;
}

/** Connected ramp patches with the walkable tiles just above and below each one. */
function findRamps(m: GameMap): { ramp: number[]; ramps: RampView[] } {
  const total = m.w * m.h;
  const ramp = new Array<number>(total).fill(0);
  for (let i = 0; i < total; i++) if (m.flags[i]! & F_RAMP) ramp[i] = 1;
  const seen = new Uint8Array(total);
  const ramps: RampView[] = [];
  const nb = [1, 0, -1, 0, 0, 1, 0, -1];
  for (let start = 0; start < total; start++) {
    if (!ramp[start] || seen[start]) continue;
    const q = [start];
    seen[start] = 1;
    let sx = 0;
    let sy = 0;
    let low = 255;
    let high = -1;
    const edge: number[] = [];
    for (let h = 0; h < q.length; h++) {
      const i = q[h]!;
      const x = i % m.w;
      const y = (i - x) / m.w;
      sx += x + 0.5;
      sy += y + 0.5;
      for (let k = 0; k < 8; k += 2) {
        const nx = x + nb[k]!;
        const ny = y + nb[k + 1]!;
        if (!m.inBounds(nx, ny)) continue;
        const j = ny * m.w + nx;
        if (ramp[j]) {
          if (!seen[j]) {
            seen[j] = 1;
            q.push(j);
          }
        } else if (m.flags[j]! & F_WALK) {
          const el = m.elev[j]!;
          if (el < low) low = el;
          if (el > high) high = el;
          edge.push(j);
        }
      }
    }
    if (high < 0) continue;
    const side = (el: number) => {
      let x = 0;
      let y = 0;
      let n = 0;
      for (const j of edge) {
        if (m.elev[j] !== el) continue;
        x += (j % m.w) + 0.5;
        y += Math.floor(j / m.w) + 0.5;
        n++;
      }
      return { x: round2(x / n), y: round2(y / n) };
    };
    ramps.push({ x: round2(sx / q.length), y: round2(sy / q.length), tiles: q.length, low, high, top: side(high), bottom: side(low) });
  }
  return { ramp, ramps };
}

function packBits(arr: Uint8Array): number[] {
  const words = new Array<number>(Math.ceil(arr.length / 32)).fill(0);
  for (let i = 0; i < arr.length; i++) {
    if (arr[i]) words[i >>> 5]! |= 1 << (i & 31);
  }
  return words;
}

/** Build the one-time static map + full game data catalog sent into a bot sandbox at match start. */
export function buildStaticBotInit(g: Game, pi: number): BotStaticInit {
  const p = g.players[pi]!;
  const m = g.map;
  const total = m.w * m.h;
  const walkable = new Array<number>(total);
  const buildable = new Array<number>(total);
  const elevation = new Array<number>(total);
  for (let y = 0; y < m.h; y++) {
    for (let x = 0; x < m.w; x++) {
      const i = y * m.w + x;
      walkable[i] = m.walkable(x, y) ? 1 : 0;
      buildable[i] = m.buildable(x, y) ? 1 : 0;
      elevation[i] = m.elev[i] ?? 0;
    }
  }

  const { ramp, ramps } = findRamps(m);
  const homeBase = m.bases[p.startBase] ?? m.starts[0]!;
  const homeCenter = { x: homeBase.tx + 2.5, y: homeBase.ty + 2.5 };

  const bases: BaseLocation[] = m.bases.map((b) => {
    const cx = (b.tx + 2.5) * TILE;
    const cy = (b.ty + 2.5) * TILE;
    let minerals = 0;
    let geysers = 0;
    for (const r of m.resources) {
      const rx = (r.tx + 1) * TILE;
      const ry = (r.ty + 1) * TILE;
      if (dist(cx, cy, rx, ry) < 12 * TILE) {
        if (r.kind === 'mineral') minerals++;
        else geysers++;
      }
    }
    return { tx: b.tx, ty: b.ty, x: b.tx + 2.5, y: b.ty + 2.5, isStart: b.start >= 0, minerals, geysers };
  });
  const startLocations = bases.filter((b) => b.isStart);
  const trees: number[] = [];
  m.flags.forEach((f, i) => f & F_TREE && trees.push(i));
  const enemyStarts = startLocations.filter((b) => dist(b.x, b.y, homeCenter.x, homeCenter.y) > 10);

  // Build full game data catalog for all registered races
  const races: Record<string, RaceDataView> = {};
  const units: Record<string, UnitDataView> = {};
  const buildings: Record<string, BuildingDataView> = {};
  const abilities: Record<string, AbilityDataView> = {};
  const research: Record<string, ResearchDataView> = {};

  for (const r of Object.values(RACES)) {
    const rUnits: string[] = [];
    const rBuildings: string[] = [];
    const rResearch: string[] = [];
    for (const d of Object.values(DEFS)) {
      if (d.race !== r.id) continue;
      if (d.kind === 'unit' && !d.base) rUnits.push(d.key);
      if (d.kind === 'building') rBuildings.push(d.key);
    }
    for (const rs of Object.values(RESEARCH_DEFS)) {
      if (rs.race === r.id) rResearch.push(rs.key);
    }
    races[r.id] = {
      id: r.id,
      name: r.name,
      worker: DEFS[r.worker]?.key ?? r.worker,
      townhall: DEFS[r.townHall]?.key ?? r.townHall,
      supplyBuilding: DEFS[r.supplyUnit]?.key,
      refineryBuilding: DEFS[r.refinery]?.key,
      mechanics: r.mechanics,
      units: rUnits,
      buildings: rBuildings,
      research: rResearch,
    };
  }

  const modesOf: Record<string, ModeDataView[]> = {};
  const upgradeOf: Record<string, string> = {};
  for (const d of Object.values(DEFS)) {
    if (d.base && d.kind === 'unit') {
      (modesOf[d.base] ??= []).push({
        key: d.id.slice(d.id.indexOf('@') + 1),
        name: d.modeName ?? d.name,
        speed: d.speed ?? 0,
        armor: d.armor,
        air: !!d.air,
        hidden: !!d.cloaked,
        weapons: (d.weapons ?? []).map(weaponView),
      });
    }
    for (const mid of d.morphs ?? []) if (DEFS[mid]) upgradeOf[mid] ??= d.key;
  }
  const summonedBy: Record<string, string[]> = {};
  for (const ab of Object.values(ABILITY_DEFS)) {
    const s = ab.effect ? summonOf(ab.effect) : undefined;
    if (s && ab.race) (summonedBy[`${ab.race}:${s}`] ??= []).push(ab.key);
  }

  for (const d of Object.values(DEFS)) {
    if (d.race === 'neutral') continue;
    const rawRace = RACES[d.race]?.data;
    if (d.kind === 'unit' && !d.base) {
      const rawUnit = rawRace?.units[d.key];
      const tier: Tier = rawUnit?.tier ?? 1;
      const burst = d.onDeath ? areaOf(d.onDeath) : undefined;
      units[d.id] = {
        type: d.key,
        defId: d.id,
        race: d.race,
        name: d.name,
        tier,
        minerals: d.cost.m,
        gas: d.cost.g,
        time: d.time,
        supply: d.supply ?? 0,
        hp: d.hp,
        shields: d.shields ?? 0,
        armor: d.armor,
        speed: d.speed ?? 0,
        sight: d.sight,
        radius: round2((d.radius ?? 8) / TILE),
        size: rawUnit?.size ?? sizeFromRadius(d.radius),
        air: !!d.air,
        worker: !!d.worker,
        detector: !!d.detector,
        cloaked: !!d.cloaked,
        attributes: d.attrs.filter((a): a is Attribute => a !== 'structure'),
        from: (PRODUCERS[d.id] ?? []).map((pid) => DEFS[pid]?.key ?? pid),
        requires: (d.requires ?? []).map((rid) => DEFS[rid]?.key ?? rid),
        ...(d.morphFrom ? { morphFrom: DEFS[d.morphFrom]?.key ?? d.morphFrom } : {}),
        ...(d.mergeFrom ? { mergeFrom: d.mergeFrom.map((m) => DEFS[m]?.key ?? m) } : {}),
        ...(d.invulnerable ? { invulnerable: true } : {}),
        ...(burst ? { onDeath: burst } : {}),
        trainable: d.trainable !== false,
        summonedBy: summonedBy[d.id] ?? [],
        ...(d.limit ? { limit: d.limit } : {}),
        hero: !!d.hero,
        nocturnal: !!d.night,
        openBack: d.openBack ?? 0,
        weapons: (d.weapons ?? []).map(weaponView),
        modes: modesOf[d.id] ?? [],
        abilities: (d.abilities ?? []).map((aid) => ABILITY_DEFS[aid]?.key ?? aid),
      };
    } else if (d.kind === 'building') {
      const rawB = rawRace?.buildings[d.key];
      buildings[d.id] = {
        type: d.key,
        defId: d.id,
        race: d.race,
        name: d.name,
        role: rawB?.role ?? (d.townHall ? 'townhall' : d.refinery ? 'gas' : d.provides ? 'supply' : 'production'),
        minerals: d.cost.m,
        gas: d.cost.g,
        time: d.time,
        hp: d.hp,
        shields: d.shields ?? 0,
        armor: d.armor,
        size: d.size ?? [3, 3],
        providesSupply: d.provides ?? 0,
        requires: (d.requires ?? []).map((rid) => DEFS[rid]?.key ?? rid),
        trains: (d.produces ?? []).map((uid) => DEFS[uid]?.key ?? uid),
        researches: (d.researches ?? []).map((rid) => RESEARCH_DEFS[rid]?.key ?? rid),
        morphs: (d.morphs ?? []).map((mid) => DEFS[mid]?.key ?? mid),
        needsPower: !!d.needsPower,
        powerRadius: d.powerRadius ?? 0,
        spreadRadius: d.combRadius ?? 0,
        refinery: !!d.refinery,
        townhall: !!d.townHall,
        ...(d.techLevel === 2 || d.techLevel === 3 ? { techLevel: d.techLevel } : {}),
        ...(upgradeOf[d.id] ? { upgradeOf: upgradeOf[d.id] } : {}),
        needsGround: !!d.needsComb,
        detector: !!d.detector,
        weapons: (d.weapons ?? []).map(weaponView),
        cargo: d.cargo ?? 0,
        ...(d.uproot ? { uproot: DEFS[d.uproot]?.key ?? d.uproot } : {}),
      };
    }
  }

  for (const ab of Object.values(ABILITY_DEFS)) {
    const kinds = ab.effect ? effectKinds(ab.effect) : [];
    const eff = ab.effect;
    const affects = eff && 'affects' in eff ? eff.affects : undefined;
    const summons = eff ? summonOf(eff) : undefined;
    const modeTo = ab.mode ? DEFS[ab.mode.to] : undefined;
    abilities[ab.id] = {
      id: ab.id,
      key: ab.key,
      name: ab.name,
      target: mapAbilityTarget(ab.target),
      range: ab.range ?? 0,
      energy: ab.energy ?? 0,
      cooldown: ab.cooldown ?? 0,
      ...(ab.requires ? { requires: RESEARCH_DEFS[ab.requires]?.key ?? ab.requires } : {}),
      ...(kinds[0] ? { effect: kinds[0] } : {}),
      effects: kinds,
      ...(affects ? { affects } : {}),
      radius: ab.radius ?? 0,
      duration: ab.duration ?? 0,
      ...(ab.mode ? { mode: modeTo?.base ? modeTo.id.slice(modeTo.id.indexOf('@') + 1) : 'base' } : {}),
      ...(summons ? { summons } : {}),
      usesCorpses: eff?.kind === 'summon' && eff.uses === 'corpses',
      level: ab.level ?? 1,
      ...(ab.only ? { only: ab.only } : {}),
      autocast: !!ab.autocast,
    };
  }

  for (const rs of Object.values(RESEARCH_DEFS)) {
    const atDef = Object.values(DEFS).find((d) => d.researches?.includes(rs.id));
    research[rs.id] = {
      id: rs.id,
      key: rs.key,
      name: rs.name,
      race: rs.race,
      at: atDef?.key ?? '',
      minerals: rs.costs[0]?.m ?? 0,
      gas: rs.costs[0]?.g ?? 0,
      time: rs.times[0] ?? 0,
      requires: (rs.reqs?.[0] ?? []).map((rid) => DEFS[rid]?.key ?? rid),
      tier: rs.tier === 3 ? 3 : rs.tier === 2 ? 2 : 1,
      unit: DEFS[rs.unit]?.key ?? rs.unit,
      ...(rs.unlocks ? { unlocks: ABILITY_DEFS[rs.unlocks]?.key ?? rs.unlocks } : {}),
      stats: { ...rs.stats },
    };
  }

  return {
    seat: pi,
    race: p.race,
    seed: (g.seed ^ ((pi + 1) * 0x9e3779b1)) >>> 0,
    stepInterval: BOT_STEP_INTERVAL,
    map: {
      id: m.id,
      width: m.w,
      height: m.h,
      walkable,
      buildable,
      elevation,
      ramp,
      ramps,
      trees,
      camps: m.camps.map((c) => ({ x: c.x, y: c.y, size: c.size })),
      beacons: m.beacons,
      nights: m.nights,
      bases,
      startLocations,
      enemyStarts,
    },
    data: { races, units, buildings, abilities, research },
  };
}

/** Per-seat tracker collecting step delta events between bot steps, and the enemy structures last seen. */
export class BotEventTracker {
  private pi: number;
  private seenEnemies = new Set<number>();
  private pending: BotEvent[] = [];
  /** enemy structures seen, by id: footprint where last seen (until seen gone) */
  readonly knownStructures = new Map<number, { x: number; y: number; tx: number; ty: number; tw: number; th: number }>();

  readonly scout: Scout;

  constructor(pi: number, team: number) {
    this.pi = pi;
    this.scout = new Scout(team);
  }

  observeTick(g: Game): void {
    const p = g.players[this.pi];
    if (!p) return;
    for (const ev of g.events) {
      if (ev.k === 'trained' && ev.owner === this.pi) {
        this.pending.push({
          kind: 'unitCreated',
          tick: g.tick,
          id: ev.id,
          type: DEFS[ev.def]?.key ?? ev.def,
          x: round2(ev.x / TILE),
          y: round2(ev.y / TILE),
        });
      } else if (ev.k === 'built' && ev.owner === this.pi) {
        this.pending.push({
          kind: 'buildingComplete',
          tick: g.tick,
          id: ev.id,
          type: DEFS[ev.def]?.key ?? ev.def,
          x: round2(ev.x / TILE),
          y: round2(ev.y / TILE),
        });
      } else if (ev.k === 'death' && ev.owner >= 0 && g.isEnemy(this.pi, ev.owner)) {
        this.knownStructures.delete(ev.id);
        if (this.seenEnemies.has(ev.id) || g.vision.visibleAt(p.team, ev.x, ev.y)) {
          this.pending.push({
            kind: 'enemyKilled',
            tick: g.tick,
            id: ev.id,
            type: DEFS[DEFS[ev.def]?.base ?? ev.def]?.key ?? ev.def,
            owner: ev.owner,
            isBuilding: ev.building,
            x: round2(ev.x / TILE),
            y: round2(ev.y / TILE),
          });
        }
      } else if (ev.k === 'death' && ev.owner === this.pi) {
        this.pending.push({
          kind: 'unitLost',
          tick: g.tick,
          id: ev.id,
          type: DEFS[ev.def]?.key ?? ev.def,
          isBuilding: ev.building,
          x: round2(ev.x / TILE),
          y: round2(ev.y / TILE),
        });
      } else if (ev.k === 'alert' && ev.owner === this.pi && (ev.kind === 'attack' || ev.kind === 'base')) {
        this.pending.push({
          kind: 'underAttack',
          tick: g.tick,
          x: round2(ev.x / TILE),
          y: round2(ev.y / TILE),
        });
      } else if (ev.k === 'researched' && ev.owner === this.pi) {
        this.pending.push({
          kind: 'researchComplete',
          tick: g.tick,
          id: RESEARCH_DEFS[ev.id]?.key ?? ev.id,
        });
      }
    }
  }

  /** Remember visible enemy structures; forget ones whose spot is in sight but they are not. */
  observeStructures(g: Game, visibleEnemies: readonly EnemyView[]): void {
    const team = g.players[this.pi]!.team;
    const vis = new Set<number>();
    for (const e of visibleEnemies) {
      if (!e.isBuilding) continue;
      vis.add(e.id);
      const ent = g.get(e.id);
      if (ent) this.knownStructures.set(e.id, { x: ent.x, y: ent.y, tx: ent.tx, ty: ent.ty, tw: ent.tw, th: ent.th });
    }
    for (const [id, k] of this.knownStructures) {
      if (!vis.has(id) && g.vision.visibleAt(team, k.x, k.y)) this.knownStructures.delete(id);
    }
  }

  flush(g: Game, visibleEnemies: EnemyView[]): BotEvent[] {
    const nowVisible = new Set<number>();
    for (const e of visibleEnemies) {
      nowVisible.add(e.id);
      if (!this.seenEnemies.has(e.id)) {
        this.pending.push({
          kind: 'enemySpotted',
          tick: g.tick,
          id: e.id,
          type: e.type,
          isBuilding: e.isBuilding,
          x: e.x,
          y: e.y,
        });
      }
    }
    this.seenEnemies = nowVisible;
    const out = this.pending;
    this.pending = [];
    return out;
  }
}

function summarizeOrder(e: Entity): UnitOrderView {
  const o = e.orders[0];
  if (!o) return { kind: 'idle' };
  switch (o.t) {
    case 'move':
      return { kind: 'move', x: round2(o.x / TILE), y: round2(o.y / TILE), ...(o.target ? { targetId: o.target } : {}) };
    case 'amove':
      return { kind: 'amove', x: round2(o.x / TILE), y: round2(o.y / TILE) };
    case 'attack':
      return { kind: 'attack', targetId: o.target };
    case 'patrol':
      return { kind: 'patrol', x: round2(o.x / TILE), y: round2(o.y / TILE) };
    case 'hold':
      return { kind: 'hold' };
    case 'gather':
      return { kind: 'gather', targetId: o.target };
    case 'return':
      return { kind: 'return' };
    case 'build':
      return { kind: 'build', x: o.tx, y: o.ty, buildType: DEFS[o.def]?.key ?? o.def };
    case 'construct':
      return { kind: 'construct', targetId: o.target };
    case 'repair':
      return { kind: 'repair', targetId: o.target };
    case 'ability':
      return {
        kind: 'ability',
        x: round2(o.x / TILE),
        y: round2(o.y / TILE),
        ...(o.target ? { targetId: o.target } : {}),
        ability: ABILITY_DEFS[o.ab]?.key ?? o.ab,
      };
    case 'load':
      return { kind: 'load', targetId: o.target };
    case 'pickup':
      return { kind: 'pickup', targetId: o.target };
    case 'unload':
      return { kind: 'unload', x: round2(o.x / TILE), y: round2(o.y / TILE) };
    case 'root':
    case 'fell':
      return { kind: o.t, x: o.tx, y: o.ty };
    default:
      return o satisfies never;
  }
}

/** Own unit snapshot; `container` is the refinery / transport / bunker it is inside, if any. */
function unitSnapshot(g: Game, e: Entity, p: Game['players'][number], container?: Entity): UnitSnapshotBase {
  const baseDef = e.def.base ? DEFS[e.def.base] : e.def;
  const modeName = e.def.base && e.def.id.includes('@') ? e.def.id.split('@')[1] : undefined;
  const cds: Record<string, number> = {};
  for (const [abId, ticks] of Object.entries(e.cooldowns)) {
    if (ticks > 0) cds[ABILITY_DEFS[abId]?.key ?? abId] = round2(ticks / TICK_RATE);
  }
  const at = container ?? e;
  return {
    id: e.id,
    type: baseDef?.key ?? e.def.key,
    defId: e.def.id,
    owner: e.owner,
    race: e.def.race,
    x: round2(at.x / TILE),
    y: round2(at.y / TILE),
    radius: round2(e.r / TILE),
    facing: round2(e.angle),
    hp: round2(e.hp),
    maxHp: round2(maxHp(e, p)),
    shields: round2(e.shields),
    maxShields: round2(maxShields(e, p)),
    energy: round2(e.energy),
    maxEnergy: e.def.energy ?? 0,
    armor: e.def.armor,
    air: e.air,
    worker: !!e.def.worker,
    detector: !!e.def.detector,
    cloaked: isCloaked(e),
    speed: e.def.speed ?? 0,
    attributes: e.def.attrs.filter((a): a is Attribute => a !== 'structure'),
    kills: e.kills,
    cargo: [...e.cargo],
    cargoMax: e.def.cargo ?? 0,
    ...(modeName ? { mode: modeName } : {}),
    ...(e.morphTo ? { morphingTo: DEFS[e.morphTo]?.key ?? e.morphTo } : {}),
    carrying: e.carry > 0 ? (e.carryKind === 1 ? 'gas' : 'minerals') : null,
    idle: e.orders.length === 0 && !e.morphTo && !container && !e.variant,
    ...(e.variant ? { variant: true } : {}),
    order: summarizeOrder(e),
    ordersCount: e.orders.length,
    abilities: (e.def.abilities ?? []).map((aid) => ABILITY_DEFS[aid]?.key ?? aid),
    cooldowns: cds,
    weaponCooldown: round2(Math.max(0, e.cds[0] ?? 0) / TICK_RATE),
    stunned: e.stunned,
    rooted: e.rooted,
    autocast: e.autocast,
    inside: container ? container.id : 0,
    ...(e.level ? { hero: { level: e.level, xp: Math.floor(e.xp) } } : {}),
    ...(e.rootsAs ? { rootsAs: DEFS[e.rootsAs]?.key ?? e.rootsAs } : {}),
  };
}

/** Check whether player `pi` can currently observe enemy entity `e`. */
export function isEnemyVisibleTo(g: Game, pi: number, e: Entity): boolean {
  if (!e.alive || e.inside) return false;
  const team = g.players[pi]!.team;
  if (!g.vision.visibleAt(team, e.x, e.y)) return false;
  if (isCloaked(e) && !g.vision.detectedAt(team, e.x, e.y)) return false;
  return true;
}

/** Build the fog-of-war-filtered tile-space snapshot for player `pi`. */
export function buildBotStepSnapshot(
  g: Game,
  pi: number,
  tracker: BotEventTracker,
  lastErrors: BotCommandError[],
): BotStepSnapshot {
  const p = g.players[pi]!;
  const team = p.team;
  const race = RACES[p.race]!;
  const base = g.map.bases[p.startBase] ?? g.map.starts[0]!;

  const tech: Record<string, number> = {};
  for (const [defId, count] of Object.entries(p.tech)) {
    const key = DEFS[defId]?.key ?? defId;
    tech[key] = (tech[key] ?? 0) + count;
  }
  const upgrades: string[] = [];
  for (const [rid, lvl] of Object.entries(p.upgrades)) {
    if (lvl > 0) upgrades.push(RESEARCH_DEFS[rid]?.key ?? rid);
  }

  const units: UnitSnapshotBase[] = [];
  const buildings: BuildingSnapshotBase[] = [];
  const eggs: EggView[] = [];
  const enemies: EnemyView[] = [];
  const wild: EnemyView[] = [];
  const resources: ResourceView[] = [];
  const blocked: number[] = [];
  const power: { x: number; y: number; r: number }[] = [];

  const w = g.map.w;

  const block = (k: { tx: number; ty: number; tw: number; th: number }) => {
    for (let dy = 0; dy < k.th; dy++) {
      for (let dx = 0; dx < k.tw; dx++) {
        const tx = k.tx + dx;
        const ty = k.ty + dy;
        if (tx >= 0 && ty >= 0 && tx < w && ty < g.map.h) blocked.push(ty * w + tx);
      }
    }
  };

  for (const e of g.entities) {
    if (!e.alive) continue;
    if (e.inside) {
      // workers in a refinery, units in a transport or bunker: listed at their container
      const c = e.owner === pi && e.def.kind === 'unit' ? g.get(e.carrier || e.res) : undefined;
      if (c) units.push(unitSnapshot(g, e, p, c));
      continue;
    }

    // enemy structures are added below from what this seat has seen
    if (e.isResource || (e.isBuilding && !e.def.refinery && !g.isEnemy(pi, e.owner))) block(e);

    if (e.isResource) {
      if (g.vision.exploredAt(team, e.x, e.y)) {
        resources.push({
          id: e.id,
          kind: e.def.kind === 'geyser' ? 'geyser' : 'mineral',
          x: round2(e.x / TILE),
          y: round2(e.y / TILE),
          tx: e.tx,
          ty: e.ty,
          tw: e.tw,
          th: e.th,
          amount: Math.round(e.amount),
          owner: -1,
          hasRefinery: e.def.kind === 'geyser' && !!g.get(e.link),
        });
      }
      continue;
    }

    if (e.owner === pi) {
      if (e.isBuilding) {
        if (e.built && e.def.powerRadius) {
          power.push({ x: round2(e.x / TILE), y: round2(e.y / TILE), r: e.def.powerRadius });
        }
        if (e.def.refinery) {
          const gey = g.get(e.link);
          resources.push({
            id: e.id,
            kind: 'refinery',
            x: round2(e.x / TILE),
            y: round2(e.y / TILE),
            tx: e.tx,
            ty: e.ty,
            tw: e.tw,
            th: e.th,
            amount: gey ? Math.round(gey.amount) : 0,
            owner: pi,
            hasRefinery: true,
          });
        }
        const rawB = race.data.buildings[e.def.key];
        const cds: Record<string, number> = {};
        for (const [abId, ticks] of Object.entries(e.cooldowns)) {
          if (ticks > 0) cds[ABILITY_DEFS[abId]?.key ?? abId] = round2(ticks / TICK_RATE);
        }
        buildings.push({
          id: e.id,
          type: e.def.key,
          defId: e.def.id,
          owner: pi,
          race: e.def.race,
          x: round2(e.x / TILE),
          y: round2(e.y / TILE),
          tx: e.tx,
          ty: e.ty,
          tw: e.tw,
          th: e.th,
          hp: round2(e.hp),
          maxHp: round2(maxHp(e, p)),
          shields: round2(e.shields),
          maxShields: round2(maxShields(e, p)),
          energy: round2(e.energy),
          maxEnergy: e.def.energy ?? 0,
          built: e.built,
          progress: round2(e.progress),
          powered: !e.def.needsPower || e.powered,
          role: rawB?.role ?? (e.def.townHall ? 'townhall' : e.def.refinery ? 'gas' : e.def.provides ? 'supply' : 'production'),
          queue: e.queue.map((q) => ({
            kind: q.kind,
            id: q.kind === 'research' ? RESEARCH_DEFS[q.id]?.key ?? q.id : DEFS[q.id]?.key ?? q.id,
            progress: q.total > 0 ? round2(q.progress / q.total) : 0,
          })),
          eggs: e.cubs.filter((cid) => g.get(cid)?.def.kind === 'cub').length,
          cargo: [...e.cargo],
          cargoMax: e.def.cargo ?? 0,
          ...(e.rally ? { rally: { x: round2(e.rally.x / TILE), y: round2(e.rally.y / TILE), ...(e.rally.target ? { targetId: e.rally.target } : {}) } } : {}),
          abilities: (e.def.abilities ?? []).map((aid) => ABILITY_DEFS[aid]?.key ?? aid),
          cooldowns: cds,
          ...(e.variant ? { variant: true } : {}),
        });
      } else if (e.def.kind === 'unit') {
        units.push(unitSnapshot(g, e, p));
      } else if (e.def.kind === 'cub' || e.def.kind === 'cocoon') {
        eggs.push({
          id: e.id,
          x: round2(e.x / TILE),
          y: round2(e.y / TILE),
          hive: e.hive,
          ...(e.morphTo ? { hatching: DEFS[e.morphTo]?.key ?? e.morphTo } : {}),
          progress: e.morphTo && e.morphTotal > 0 ? round2(e.morphT / e.morphTotal) : 0,
          hp: round2(e.hp),
          maxHp: e.def.hp,
        });
      }
      continue;
    }

    if (g.isEnemy(pi, e.owner) && !e.def.invulnerable && isEnemyVisibleTo(g, pi, e)) {
      const baseDef = e.def.base ? DEFS[e.def.base] : e.def;
      const ep = g.players[e.owner]!;
      (ep.wild ? wild : enemies).push({
        id: e.id,
        type: baseDef?.key ?? e.def.key,
        defId: e.def.id,
        owner: e.owner,
        race: e.def.race,
        isBuilding: e.isBuilding,
        x: round2(e.x / TILE),
        y: round2(e.y / TILE),
        radius: round2(e.r / TILE),
        hp: round2(e.hp),
        maxHp: round2(maxHp(e, ep)),
        shields: round2(e.shields),
        maxShields: round2(maxShields(e, ep)),
        energy: round2(e.energy),
        air: e.air,
        worker: !!e.def.worker,
        cloaked: isCloaked(e),
        built: e.isBuilding ? e.built : true,
        attributes: e.def.attrs.filter((a): a is Attribute => a !== 'structure'),
        ...(e.level ? { level: e.level } : {}),
      });
    }
  }

  const effects: EffectView[] = [];
  for (const fx of g.effects) {
    if (fx.team !== team && !g.vision.visibleAt(team, fx.x, fx.y)) continue;
    effects.push({
      id: fx.id,
      kind: fx.kind,
      x: round2(fx.x / TILE),
      y: round2(fx.y / TILE),
      radius: round2(fx.r / TILE),
      owner: fx.owner,
      harmful: !!fx.harm,
      remainingSec: round2(Math.max(0, fx.total - fx.t) / TICK_RATE),
      ...(fx.ab ? { ability: ABILITY_DEFS[fx.ab]?.key ?? fx.ab } : {}),
    });
  }

  tracker.observeStructures(g, enemies);
  tracker.scout.checkCamps(g);
  for (const k of tracker.knownStructures.values()) block(k);

  const explored = g.vision.explored[team]!;
  const ground = new Uint8Array(g.comb.grid.length);
  for (let i = 0; i < ground.length; i++) ground[i] = g.comb.grid[i]! & explored[i]!;

  const events = tracker.flush(g, enemies);

  return {
    tick: g.tick,
    time: round2(g.tick / TICK_RATE),
    stepInterval: BOT_STEP_INTERVAL,
    me: {
      index: pi,
      team,
      race: p.race,
      minerals: Math.floor(p.minerals),
      gas: Math.floor(p.gas),
      supplyUsed: p.supplyUsed,
      supplyMax: p.supplyMax,
      mechanics: race.mechanics,
      tech,
      upgrades,
      techLevel: techLevelOf(p),
      fallen: Object.fromEntries(Object.entries(p.fallen).map(([id, f]) => [DEFS[id]?.key ?? id, f.level])),
      startPos: { x: base.tx + 2.5, y: base.ty + 2.5 },
    },
    units,
    buildings,
    eggs,
    enemies,
    wild,
    corpses: g.corpses.filter((c) => g.vision.visibleAt(team, c.x, c.y)).map((c) => ({ x: round2(c.x / TILE), y: round2(c.y / TILE) })),
    night: g.night,
    resources,
    effects,
    dynamicMap: {
      felled: tracker.scout.fallen(g),
      cleared: [...tracker.scout.cleared],
      holders: g.beacons.map((b) => (b.owner < 0 ? null : b.owner === pi ? 'me' : g.isAlly(pi, b.owner) ? 'ally' : 'enemy')),
      blocked,
      power,
      groundWords: packBits(ground),
      visWords: packBits(g.vision.vis[team]!),
      expWords: packBits(explored),
    },
    events,
    lastErrors,
  };
}

function resolveDefId(race: string, idOrKey: string): string {
  if (DEFS[idOrKey]) return idOrKey;
  const full = `${race}:${idOrKey}`;
  if (DEFS[full]) return full;
  return idOrKey;
}

function resolveResearchId(race: string, idOrKey: string): string {
  if (RESEARCH_DEFS[idOrKey]) return idOrKey;
  const full = `${race}:${idOrKey}`;
  if (RESEARCH_DEFS[full]) return full;
  return idOrKey;
}

function resolveAbilityId(g: Game, pi: number, ids: number[], abKeyOrId: string): string {
  if (ABILITY_DEFS[abKeyOrId]) return abKeyOrId;
  // Look up matching ability key on one of the selected owned entities first!
  for (const id of ids) {
    const e = g.get(id);
    if (!e || e.owner !== pi) continue;
    for (const aid of e.def.abilities ?? []) {
      if (ABILITY_DEFS[aid]?.key === abKeyOrId) return aid;
    }
  }
  // Fallback: find any ability with that key in this race so error message names the ability cleanly
  const race = g.players[pi]!.race;
  const prefix = `${race}:`;
  for (const ab of Object.values(ABILITY_DEFS)) {
    if (ab.id.startsWith(prefix) && ab.key === abKeyOrId) return ab.id;
  }
  return abKeyOrId;
}

/**
 * Translate tile-space `BotWireCommand`s into lockstep engine `Command`s, enforce fog-of-war
 * target checks, apply them via `applyCommandDetailed`, and return applied commands + `SW8xxx` errors.
 */
export function translateAndApplyBotCommands(
  g: Game,
  pi: number,
  wireCmds: readonly BotWireCommand[],
): { applied: Command[]; errors: BotCommandError[] } {
  const p = g.players[pi]!;
  const applied: Command[] = [];
  const errors: BotCommandError[] = [];
  /** Does the order name one of this seat's variants? */
  const toVariant = (cmd: Command): boolean => {
    const { ids, id, t } = cmd as { ids?: unknown; id?: number; t?: number };
    return [...(Array.isArray(ids) ? ids.slice(0, MAX_IDS) : []), id, t].some((i) => {
      const e = g.get(i ?? 0);
      return e?.owner === pi && e.variant;
    });
  };

  for (const wc of wireCmds.slice(0, 128)) {
    if (!wc || typeof wc !== 'object' || typeof wc.c !== 'string') {
      errors.push({ code: 'SW8001', tick: g.tick, command: 'unknown', message: 'Malformed command emitted by bot.' });
      continue;
    }

    // Fog-of-war guard on enemy entity target IDs
    const checkTargetVis = (tid: number | undefined, cmdName: string): boolean => {
      if (tid === undefined) return true;
      const t = g.get(tid);
      if (t && g.isEnemy(pi, t.owner) && !isEnemyVisibleTo(g, pi, t)) {
        errors.push({
          code: 'SW8003',
          tick: g.tick,
          command: cmdName,
          message: `'${cmdName}' rejected: enemy #${tid} is not visible in fog of war.`,
          hint: 'Only target enemy IDs present in ctx.enemies this step.',
        });
        return false;
      }
      return true;
    };

    let cmd: Command;
    switch (wc.c) {
      case 'move':
        cmd = { c: 'move', ids: wc.ids, x: wc.x * TILE, y: wc.y * TILE, ...(wc.q ? { q: true } : {}) };
        break;
      case 'amove':
        cmd = { c: 'amove', ids: wc.ids, x: wc.x * TILE, y: wc.y * TILE, ...(wc.q ? { q: true } : {}) };
        break;
      case 'patrol':
        cmd = { c: 'patrol', ids: wc.ids, x: wc.x * TILE, y: wc.y * TILE, ...(wc.q ? { q: true } : {}) };
        break;
      case 'attack':
        if (!checkTargetVis(wc.t, 'attack')) continue;
        cmd = { c: 'attack', ids: wc.ids, t: wc.t, ...(wc.q ? { q: true } : {}) };
        break;
      case 'stop':
        cmd = { c: 'stop', ids: wc.ids };
        break;
      case 'hold':
        cmd = { c: 'hold', ids: wc.ids };
        break;
      case 'gather':
        cmd = { c: 'gather', ids: wc.ids, t: wc.t, ...(wc.q ? { q: true } : {}) };
        break;
      case 'return':
        cmd = { c: 'return', ids: wc.ids, ...(wc.q ? { q: true } : {}) };
        break;
      case 'repair':
        cmd = { c: 'repair', ids: wc.ids, t: wc.t, ...(wc.q ? { q: true } : {}) };
        break;
      case 'build':
        cmd = {
          c: 'build',
          ids: wc.ids,
          d: resolveDefId(p.race, wc.d),
          tx: Math.round(wc.tx),
          ty: Math.round(wc.ty),
          ...(wc.q ? { q: true } : {}),
        };
        break;
      case 'train':
        cmd = { c: 'train', ids: wc.ids, d: resolveDefId(p.race, wc.d) };
        break;
      case 'research':
        cmd = { c: 'research', ids: wc.ids, r: resolveResearchId(p.race, wc.r) };
        break;
      case 'morph':
        cmd = { c: 'morph', ids: wc.ids, d: resolveDefId(p.race, wc.d) };
        break;
      case 'cancel':
        cmd = { c: 'cancel', id: wc.id, slot: wc.slot };
        break;
      case 'rally':
        cmd = { c: 'rally', ids: wc.ids, x: wc.x * TILE, y: wc.y * TILE, ...(wc.t !== undefined ? { t: wc.t } : {}) };
        break;
      case 'ability': {
        if (!checkTargetVis(wc.t, `cast ${wc.a}`)) continue;
        const resolvedAb = resolveAbilityId(g, pi, wc.ids, wc.a);
        cmd = {
          c: 'ability',
          ids: wc.ids,
          a: resolvedAb,
          ...(wc.x !== undefined ? { x: wc.x * TILE } : {}),
          ...(wc.y !== undefined ? { y: wc.y * TILE } : {}),
          ...(wc.t !== undefined ? { t: wc.t } : {}),
          ...(wc.q ? { q: true } : {}),
        };
        break;
      }
      case 'autocast':
        cmd = { c: 'autocast', ids: wc.ids, on: !!wc.on };
        break;
      case 'load':
        cmd = { c: 'load', ids: wc.ids, t: wc.t, ...(wc.q ? { q: true } : {}) };
        break;
      case 'unload':
        cmd = {
          c: 'unload',
          ids: wc.ids,
          ...(wc.x !== undefined ? { x: wc.x * TILE } : {}),
          ...(wc.y !== undefined ? { y: wc.y * TILE } : {}),
          ...(wc.q ? { q: true } : {}),
        };
        break;
      case 'uproot':
        cmd = { c: 'uproot', ids: wc.ids };
        break;
      case 'root':
        cmd = { c: 'root', id: wc.id, tx: Math.round(wc.tx), ty: Math.round(wc.ty), ...(wc.q ? { q: true } : {}) };
        break;
      case 'fell':
        cmd = { c: 'fell', ids: wc.ids, tx: Math.floor(wc.tx), ty: Math.floor(wc.ty), ...(wc.q ? { q: true } : {}) };
        break;
      case 'surrender':
        cmd = { c: 'surrender' };
        break;
      default:
        errors.push({ code: 'SW8001', tick: g.tick, command: String((wc as { c?: unknown }).c), message: 'Unknown command verb.' });
        continue;
    }

    p.stats.commands++;
    const rejection = applyCommandDetailed(g, pi, cmd, true);
    // a bot that does not know variants may order one every step, which would bury the refusals that matter
    if (rejection && toVariant(cmd)) continue;
    if (rejection) {
      errors.push({
        code: rejection.code,
        tick: g.tick,
        command: rejection.command,
        message: rejection.message,
        ...(rejection.hint ? { hint: rejection.hint } : {}),
        ...(rejection.nearestValid ? { nearestValid: rejection.nearestValid } : {}),
      });
    } else {
      applied.push(cmd);
    }
  }

  return { applied, errors };
}

/** A seat driven by a bot: steps it every BOT_STEP_INTERVAL ticks inside `Game.step`. */
export class BotSeat {
  readonly pi: number;
  readonly driver: BotDriver;
  readonly tracker: BotEventTracker;
  lastErrors: BotCommandError[] = [];
  readonly errors: BotCommandError[] = [];
  readonly faults: BotFault[] = [];
  forfeited = false;
  /** Hears the orders the game accepted, step by step. */
  onOrders?: (orders: readonly Command[]) => void;

  constructor(g: Game, pi: number, driver: BotDriver) {
    this.pi = pi;
    this.driver = driver;
    this.tracker = new BotEventTracker(pi, g.players[pi]!.team);
    this.faults.push(...driver.init(buildStaticBotInit(g, pi)));
    if (this.faults.length >= BOT_MAX_FAULTS) {
      this.forfeited = true;
      g.defeat(pi);
    }
  }

  update(g: Game): void {
    if (g.tick % BOT_STEP_INTERVAL !== 0 || this.forfeited || g.players[this.pi]!.defeated) return;
    const out = this.driver.step(buildBotStepSnapshot(g, this.pi, this.tracker, this.lastErrors));
    this.faults.push(...out.faults);
    if (out.forfeited || this.faults.length >= BOT_MAX_FAULTS) {
      this.forfeited = true;
      this.lastErrors = [];
      applyCommand(g, this.pi, { c: 'surrender' });
      return;
    }
    const { applied, errors } = translateAndApplyBotCommands(g, this.pi, out.commands);
    this.lastErrors = errors;
    this.errors.push(...errors);
    this.onOrders?.(applied);
  }
}

export interface BotMatchSeat {
  name: string;
  race: string;
  raceHash?: string;
  raceRef?: string;
  color: number;
  team: number;
  /** `owner/id@version`, so the replay can re-run it */
  bot: string;
  driver: BotDriver;
}

/** The last player standing, else at the time limit the bigger army and economy; -1 is a draw. */
export function matchWinner(g: Game): number {
  if (g.winners.length === 1) return g.winners[0]!;
  const [a, b] = g.seats.map((p) => p.stats.unitsKilled * 60 + p.stats.buildingsKilled * 150 + p.stats.mineralsGathered + p.stats.gasGathered * K.gasWeight) as [number, number];
  return a === b ? -1 : a > b ? 0 : 1;
}

export interface BotMatchResult {
  game: Game;
  replay: ReplayFile;
  stateHash: number;
  winners: number[];
  ticks: number;
  seats: SeatIdentity[];
  faultsBySeat: BotFault[][];
  errorsBySeat: BotCommandError[][];
}

/**
 * Run a deterministic headless match between sandboxed bots, recording their refs, content
 * hashes, milestones, SW7xxx faults and SW8xxx command rejections.
 */
export function runBotMatch(opts: { mapId: string; seed: number; seats: BotMatchSeat[]; maxTicks?: number; matchId?: string }): BotMatchResult {
  return playMatch({
    map: opts.mapId,
    seed: opts.seed,
    players: opts.seats.map((s) => ({ name: s.name, race: s.race, color: s.color, team: s.team, bot: s.bot, ...(s.raceRef ? { raceRef: s.raceRef } : {}) })),
    drivers: [opts.seats.map((s) => s.driver)],
    raceHashes: opts.seats.map((s) => s.raceHash),
    ...(opts.maxTicks ? { maxTicks: opts.maxTicks } : {}),
    ...(opts.matchId ? { matchId: opts.matchId } : {}),
  });
}

/** Play a match from its inputs: seats, seed, and what people did in it. Bots re-run from their pinned refs. */
export function playMatch(opts: {
  map: string;
  seed: number;
  players: PlayerSetup[];
  /** One group for each of castsOf(). */
  drivers: readonly SeatDrivers[];
  log?: [number, number, Command][];
  takeovers?: Takeover[];
  maxTicks?: number;
  matchId?: string;
  raceHashes?: (string | undefined)[];
}): BotMatchResult {
  const maxTicks = opts.maxTicks ?? MATCH_MINUTES * 60 * TICK_RATE;
  const { log = [], takeovers } = opts;
  const recorder = new TranscriptRecorder();
  let g: Game;
  try {
    const play = new Playback({ ...opts, log }, opts.drivers);
    g = play.game;
    while (g.tick < maxTicks && !g.over) {
      play.step();
      recorder.observe(g);
    }
  } finally {
    disposeDrivers(opts.drivers);
  }

  const seatOf = (i: number) => g.bots.find((b) => b.pi === i);
  const stateHash = g.hash();
  const seats: SeatIdentity[] = opts.players.map((p, i) => ({
    seat: i,
    name: p.name,
    race: p.race,
    ...(opts.raceHashes?.[i] ? { raceHash: opts.raceHashes[i] } : {}),
    ...(g.players[i]!.bot ? { botId: g.players[i]!.bot! } : {}),
    ...(seatOf(i)?.driver.hash ? { botHash: seatOf(i)!.driver.hash } : {}),
    faults: seatOf(i)?.faults.length ?? 0,
    rejectedCommands: seatOf(i)?.errors.length ?? 0,
    forfeited: seatOf(i)?.forfeited ?? false,
  }));

  const replay = makeReplay(g, opts.players, log, ENGINE_VERSION, {
    meta: {
      ...(opts.matchId ? { matchId: opts.matchId } : {}),
      engineVersion: ENGINE_VERSION,
      seats,
      stateHash,
      turningPointTick: recorder.turningPointTick(g.tick),
      summary: recorder.summary(g),
    },
    milestones: recorder.milestones,
    ...(takeovers ? { takeovers } : {}),
  });

  return {
    game: g,
    replay,
    stateHash,
    winners: g.winners,
    ticks: g.tick,
    seats,
    faultsBySeat: opts.players.map((_, i) => seatOf(i)?.faults ?? []),
    errorsBySeat: opts.players.map((_, i) => seatOf(i)?.errors ?? []),
  };
}
