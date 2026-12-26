import { ART_LIMITS, spriteReach } from '@slopwar/api';
import { CELL, CELLS_PER_TILE, TILE } from '@slopwar/engine/constants.ts';
import { SIZE_RADIUS } from '@slopwar/engine/data/adapter.ts';
import { ABILITY_DEFS, DEFS, RACES, family, mechanicsOf } from '@slopwar/engine/data/index.ts';
import type { AbilityDef, EntityDef } from '@slopwar/engine/data/types.ts';
import { canTake, heeds, obeys } from '@slopwar/engine/commands.ts';
import type { Entity } from '@slopwar/engine/entity.ts';
import type { Game } from '@slopwar/engine/game.ts';
import { clearanceFor } from '@slopwar/engine/grid.ts';
import type { Command } from '@slopwar/engine/types.ts';
import { abilityError, targetError } from '@slopwar/engine/systems/abilities.ts';
import { canBoard } from '@slopwar/engine/systems/cargo.ts';
import { canSee, fellingWeapon } from '@slopwar/engine/systems/combat.ts';
import { canPlace } from '@slopwar/engine/systems/placement.ts';
import { planCast, shapeOf } from '@slopwar/engine/systems/spells.ts';
import type { Push } from '../components/joypad.ts';
import type { Session } from '../net/session.ts';
import type { Renderer, ViewState } from '../render/renderer.ts';
import type { Action, Page, TargetMode } from './commandcard.ts';
import { Selection } from './selection.ts';

/** Units further than this from the one that leads are stragglers: they catch up, and the camera leaves them be. */
const PACK = 9 * TILE;
/** How long casters are left alone after a skill, ms: its order takes a moment to reach them. */
const CAST_GRACE = 400;
/** How far a finger pulls off a skill's button to aim at full range, px. */
const PULL = 90;

interface Point {
  x: number;
  y: number;
}

export const nearest = (es: readonly Entity[], { x, y }: Point): Entity | undefined =>
  es.reduce<Entity | undefined>((a, b) => (a && Math.hypot(a.x - x, a.y - y) <= Math.hypot(b.x - x, b.y - y) ? a : b), undefined);

export const middle = (es: readonly Entity[]): Point => ({ x: es.reduce((s, e) => s + e.x, 0) / es.length, y: es.reduce((s, e) => s + e.y, 0) / es.length });

export interface Feedback {
  ack(kind: 'move' | 'attack' | 'select' | 'build' | 'error' | 'click', e?: Entity): void;
  message(text: string, kind?: 'error' | 'info'): void;
}

export class Controller {
  g: Game;
  session: Session;
  r: Renderer;
  sel = new Selection();
  view: ViewState;
  fb: Feedback;
  page: Page = 'main';
  targeting: TargetMode | null = null;
  placing: EntityDef | null = null;
  placeTx = 0;
  placeTy = 0;
  lastAlert: { x: number; y: number } | null = null;
  private idleCursor = 0;
  private baseCursor = 0;
  version = 0;
  /** The way the joypad last sent the selection; `told` once it got another order with the thumb still on the pad. */
  private heading: number | 'told' | null = null;
  private steeredAt = 0;
  private castAt = 0;
  private lead: Entity | undefined;
  /** How far a finger has pulled off a skill's button, px. */
  private pull: (Point & { at: Point | null }) | null = null;

  constructor(g: Game, session: Session, r: Renderer, fb: Feedback) {
    this.g = g;
    this.session = session;
    this.r = r;
    this.fb = fb;
    const p = g.players[session.localPlayer];
    this.view = {
      player: session.localPlayer,
      team: p ? p.team : -1,
      selection: [],
      hover: null,
      placement: null,
      showPower: false,
      dragBox: null,
      markers: [],
      showAllBars: false,
      rangeRing: null,
    };
  }

  get player(): number {
    return this.session.localPlayer;
  }

  /** A bot plays this side too, and only the variants listen to the player. */
  get shared(): boolean {
    return this.g.bots.some((b) => b.pi === this.player);
  }

  /** Does it take this player's orders? */
  mine(e: Entity): boolean {
    return obeys(this.g, this.player, e);
  }

  /** Would it take an order? */
  heeds(e: Entity): boolean {
    return heeds(this.g, this.player, e);
  }

  issue(cmd: Command): void {
    if (this.player < 0) return;
    if (cmd.c === 'ability') this.castAt = performance.now();
    else if (this.heading !== null && 'ids' in cmd && cmd.ids.some((id) => this.sel.has(id))) this.heading = 'told';
    this.session.issue(cmd);
  }

  bump(): void {
    this.version++;
  }

  // ------------------------------------------------------------------ selection

  selected(): Entity[] {
    return this.sel.entities(this.g);
  }
  ownSelected(): Entity[] {
    return this.selected().filter((e) => this.heeds(e));
  }

  /** Can it be selected together with others? Whoever watches picks from any side, a player from theirs. */
  pickable(e: Entity): boolean {
    return this.player < 0 ? !!this.g.seats[e.owner] : e.owner === this.player;
  }

  /** Yours, else those of the side with the most here. */
  private oneSide(es: Entity[]): Entity[] {
    const own = es.filter((e) => this.mine(e));
    if (own.length) return own;
    return this.g.seats.map((p) => es.filter((e) => e.owner === p.index)).reduce((a, b) => (b.length > a.length ? b : a));
  }

  /** Selected units the watcher can take from a bot. */
  takeable(): Entity[] {
    return this.oneSide(this.selected().filter((e) => canTake(e) && this.pickable(e)));
  }

  select(es: Entity[], add = false): void {
    if (add) this.sel.add(this.g, es);
    else this.sel.set(this.g, es);
    this.page = 'main';
    this.cancelModes();
    if (es.length) this.fb.ack('select', es[0]);
    this.bump();
  }

  clickSelect(wx: number, wy: number, shift: boolean, sameType: boolean, slack: number): void {
    const e = this.pickVisible(wx, wy, slack);
    if (!e) {
      if (!shift) {
        this.sel.clear();
        this.page = 'main';
        this.bump();
      }
      return;
    }
    if (sameType && this.pickable(e)) {
      this.select(this.onScreenLike(e), shift);
      return;
    }
    if (shift && this.pickable(e) && this.selected().every((s) => s.owner === e.owner)) {
      if (this.sel.has(e.id)) {
        this.sel.remove(this.g, [e]);
        this.bump();
      } else this.select([e], true);
      return;
    }
    this.select([e]);
  }

  /** Box in world coords. Returns false when nobody you could select together is in it. */
  boxSelect(x0: number, y0: number, x1: number, y1: number, shift: boolean): boolean {
    const minX = Math.min(x0, x1);
    const maxX = Math.max(x0, x1);
    const minY = Math.min(y0, y1);
    const maxY = Math.max(y0, y1);
    const units: Entity[] = [];
    const blds: Entity[] = [];
    for (const e of this.g.entities) {
      if (!e.alive || !this.pickable(e) || e.inside || e.def.kind === 'cub') continue;
      const pad = e.isBuilding ? 0 : e.r * 0.6;
      if (e.x + pad < minX || e.x - pad > maxX || e.y + pad < minY || e.y - pad > maxY) continue;
      if (e.isBuilding) blds.push(e);
      else if (e.def.kind !== 'cocoon') units.push(e);
    }
    const pick = this.oneSide(units.length ? units : blds);
    if (pick.length) this.select(pick, shift);
    return pick.length > 0;
  }

  private onScreen(ok: (e: Entity) => boolean): Entity[] {
    const cam = this.r.cam;
    return this.g.entities.filter(
      (e) => e.alive && !e.inside && e.x >= cam.x && e.x <= cam.x + cam.viewW && e.y >= cam.y && e.y <= cam.y + cam.viewH && ok(e),
    );
  }

  /** Every unit like this one, on its side and listening to the same one. */
  onScreenLike(e: Entity): Entity[] {
    return this.onScreen((o) => o.owner === e.owner && this.mine(o) === this.mine(e) && family(o.def) === family(e.def));
  }

  pickVisible(wx: number, wy: number, slack: number): Entity | undefined {
    const g = this.g;
    const team = this.view.team;
    let best: Entity | undefined;
    let bestD = Infinity;
    for (const e of g.unitsNear(wx, wy, slack + SIZE_RADIUS.massive * ART_LIMITS.reach.massive, [])) {
      if (e.def.hidden || !this.r.visibility(g, e, team) || this.r.visibility(g, e, team) === 2) continue;
      const dist = Math.hypot(e.x - wx, e.y - wy + (e.air ? 8 : 0));
      // big units are drawn past their collision circle, so a tap anywhere on the drawing counts
      if (dist > e.r * Math.max(1, e.def.sprite ? spriteReach(e.def.sprite) : 1) + slack) continue;
      const d = dist - e.r;
      // prefer own units when tapping in a crowd
      const bias = this.mine(e) ? -2 : 0;
      if (d + bias < bestD) {
        bestD = d + bias;
        best = e;
      }
    }
    if (best) return best;
    for (const e of g.structuresNear(wx, wy, slack * 0.5, [])) {
      if (this.r.visibility(g, e, team)) return e;
    }
    return undefined;
  }

  // ------------------------------------------------------------------ commands

  /** Is there something at this spot that the selection can get to work on? */
  canAct(wx: number, wy: number, t: Entity | undefined): boolean {
    const { g } = this;
    const units = this.movers();
    if (!t) return g.treeAt(Math.floor(wx / TILE), Math.floor(wy / TILE)) && units.some((e) => !e.air && fellingWeapon(e) >= 0);
    if (g.isEnemy(this.player, t.owner)) return units.length > 0;
    const workers = units.filter((e) => e.def.worker);
    if (t.isResource) return workers.length > 0;
    if (t.owner !== this.player || this.sel.has(t.id)) return false;
    if (t.isBuilding && workers.length && (!t.built || t.def.refinery || (t.def.depot && workers.some((e) => e.carry > 0)))) return true;
    return units.some((e) => canBoard(g, e, t));
  }

  /** Right-click, or a tap on something the units can act on. */
  smart(wx: number, wy: number, target: Entity | undefined, queue: boolean, own = this.ownSelected()): void {
    if (!own.length) return;
    const ids = own.map((e) => e.id);
    this.issue({ c: 'smart', ids, x: wx, y: wy, t: target?.id, q: queue || undefined });
    const enemy = target && this.g.isEnemy(this.player, target.owner);
    this.view.markers.push({ x: target ? target.x : wx, y: target ? target.y : wy, t: 0.5, color: enemy ? '#ff5040' : '#50ff70' });
    if (own.some((e) => e.isUnit)) this.fb.ack(enemy ? 'attack' : 'move', own[0]);
  }

  startTargeting(mode: TargetMode): void {
    this.cancelModes();
    this.targeting = mode;
    this.bump();
  }

  /** Selected units that know a skill, those that can use it now first. */
  private casters(ab: AbilityDef): Entity[] {
    const own = this.ownSelected().filter((e) => e.def.abilities?.includes(ab.id));
    const ready = own.filter((e) => !abilityError(this.g, e, ab));
    return ready.length ? ready : own;
  }

  private foes(): Entity[] {
    const team = this.g.players[this.player]!.team;
    return this.onScreen((e) => this.g.isEnemy(this.player, e.owner) && canSee(this.g, team, e));
  }

  /** Where a skill does the most good. The engine holds out for a crowd; a thumb takes whoever is in reach. */
  private bestCast(ab: AbilityDef): (Point & { t?: Entity }) | undefined {
    const casters = this.casters(ab);
    for (const e of casters) {
      const plan = planCast(this.g, e, ab, 3 * TILE);
      if (plan) return plan;
    }
    const e = casters[0];
    if (!e || !shapeOf(ab).harm) return;
    const reach = ((ab.range ?? 0) + 3) * TILE;
    const t = nearest(this.foes().filter((f) => !targetError(this.g, e, ab, f) && Math.hypot(f.x - e.x, f.y - e.y) <= reach), e);
    return t && { x: t.x, y: t.y, t };
  }

  /** A tap on a button that asks for a spot: it finds its own if there is a good one, or waits for a tap on the map. */
  auto(mode: TargetMode): void {
    const own = this.ownSelected();
    let spot: (Point & { t?: Entity }) | undefined;
    if (mode.t === 'ability') spot = this.bestCast(ABILITY_DEFS[mode.ab]!);
    else if (mode.t === 'amove' && own.length) {
      const foe = nearest(this.foes(), middle(own));
      spot = foe && { x: foe.x, y: foe.y };
    }
    this.startTargeting(mode);
    if (spot) this.targetAt(spot.x, spot.y, spot.t, false);
    else this.fb.ack('click');
  }

  /** A finger pulls off such a button to aim: the further it goes, the further it points, or right at the spot `at` it found on the minimap. */
  aim(mode: TargetMode, x: number, y: number, at: Point | null): void {
    if (this.targeting !== mode) this.startTargeting(mode);
    this.pull = { x, y, at };
  }

  /** Called every frame: the range ring stays on the caster, and the aim at the end of the pull. */
  trackAim(): void {
    const { targeting: mode, pull, view } = this;
    const ab = mode?.t === 'ability' ? ABILITY_DEFS[mode.ab] : undefined;
    const caster = ab && this.casters(ab)[0];
    view.rangeRing = caster && ab.range ? { x: caster.x, y: caster.y, r: ab.range * TILE } : null;
    const from = caster ?? (pull && middle(this.ownSelected()));
    if (!pull || !from) return;
    const k = ((ab?.range || 10) * TILE) / Math.max(PULL, Math.hypot(pull.x, pull.y));
    view.aim = { from, ...(pull.at ?? { x: from.x + pull.x * k, y: from.y + pull.y * k }), r: (ab?.radius || 1) * TILE };
  }

  /** The finger that aimed lets go. A skill for one target takes the nearest that fits. */
  fire(): void {
    const { targeting: mode, view: { aim }, g } = this;
    if (!mode || !aim) return;
    const ab = mode.t === 'ability' ? ABILITY_DEFS[mode.ab] : undefined;
    const caster = ab && this.casters(ab)[0];
    const reach = 3 * TILE;
    const t = caster && ab.target !== 'point'
      ? nearest([...g.unitsNear(aim.x, aim.y, reach, []), ...g.structuresNear(aim.x, aim.y, reach, [])].filter((e) => canSee(g, g.players[this.player]!.team, e) && !targetError(g, caster, ab, e)), aim)
      : undefined;
    this.targetAt(aim.x, aim.y, t, false);
  }

  /** Order a control group about while something else stays selected. */
  send(i: number, wx: number, wy: number, target: Entity | undefined): void {
    const es = this.sel.loadGroup(i, this.g);
    this.smart(wx, wy, target && es.includes(target) ? undefined : target, false, es);
  }

  /** Point at where a control group is about to go. */
  aimGroup(i: number, to: Point | null): void {
    const es = this.sel.loadGroup(i, this.g);
    this.view.aim = to && es.length ? { from: middle(es), ...to, r: 1.4 * TILE } : null;
  }

  /** Execute the pending targeted command at a world point. */
  targetAt(wx: number, wy: number, target: Entity | undefined, queue: boolean): void {
    const mode = this.targeting;
    if (!mode) return;
    const own = this.ownSelected();
    const ids = own.map((e) => e.id);
    const act = this.sel.activeEntities(this.g).filter((e) => this.heeds(e)).map((e) => e.id);
    let color = '#50ff70';
    switch (mode.t) {
      case 'move':
        if (target && target !== own[0]) this.issue({ c: 'smart', ids, x: wx, y: wy, t: target.isUnit && !this.g.isEnemy(this.player, target.owner) ? target.id : undefined, q: queue || undefined });
        else this.issue({ c: 'move', ids, x: wx, y: wy, q: queue || undefined });
        this.fb.ack('move', own[0]);
        break;
      case 'amove':
        color = '#ff5040';
        if (target && !target.isResource && !own.includes(target)) this.issue({ c: 'attack', ids, t: target.id, q: queue || undefined });
        else this.issue({ c: 'amove', ids, x: wx, y: wy, q: queue || undefined });
        this.fb.ack('attack', own[0]);
        break;
      case 'patrol':
        this.issue({ c: 'patrol', ids, x: wx, y: wy, q: queue || undefined });
        this.fb.ack('move', own[0]);
        break;
      case 'gather':
        if (target) this.issue({ c: 'gather', ids, t: target.id, q: queue || undefined });
        break;
      case 'repair':
        if (target) this.issue({ c: 'repair', ids, t: target.id, q: queue || undefined });
        break;
      case 'rally':
        this.issue({ c: 'rally', ids: act, x: wx, y: wy, t: target?.id });
        break;
      case 'load':
        if (target) this.issue({ c: 'load', ids: act, t: target.id, q: queue || undefined });
        this.fb.ack('move', own[0]);
        break;
      case 'unload':
        this.issue({ c: 'unload', ids: act, x: wx, y: wy, q: queue || undefined });
        this.fb.ack('move', own[0]);
        break;
      case 'ability': {
        color = '#9ad0ff';
        this.issue({ c: 'ability', ids, a: mode.ab, x: wx, y: wy, t: target?.id, q: queue || undefined });
        break;
      }
    }
    this.view.markers.push({ x: target ? target.x : wx, y: target ? target.y : wy, t: 0.5, color });
    if (!queue) this.cancelModes();
    this.bump();
  }

  doAction(a: Action): void {
    switch (a.kind) {
      case 'cmd':
        this.issue(a.cmd);
        if (a.cmd.c === 'train' || a.cmd.c === 'research' || a.cmd.c === 'morph') this.fb.ack('click');
        if (a.cmd.c === 'stop' || a.cmd.c === 'hold') this.fb.ack('move', this.ownSelected()[0]);
        break;
      case 'target':
        this.startTargeting(a.mode);
        break;
      case 'page':
        this.page = a.page;
        this.cancelModes();
        break;
      case 'place':
        this.startPlacement(DEFS[a.def]);
        break;
    }
    this.fb.ack('click');
    this.bump();
  }

  cancelModes(): void {
    this.targeting = null;
    this.placing = null;
    this.pull = null;
    this.view.placement = null;
    this.view.rangeRing = null;
    this.view.aim = null;
    this.view.showPower = false;
  }

  // ------------------------------------------------------------------ joypad

  /** Selected units that can walk or fly. */
  private movers(): Entity[] {
    return this.ownSelected().filter((e) => e.isUnit && e.def.kind === 'unit' && (e.def.speed ?? 0) > 0 && !e.morphTo);
  }

  /** Who the joypad moves; nobody means the camera. */
  get steers(): Entity | undefined {
    return this.placing ? undefined : this.movers()[0];
  }

  get steering(): boolean {
    return this.heading !== null;
  }

  /** Called every frame: walks the selection the way the joypad points, camera in tow. With nothing to walk, the camera goes alone. */
  steer(push: Push, dt: number): void {
    const { cam } = this.r;
    const units = this.placing ? [] : this.movers();
    const now = performance.now();
    const casting = now - this.castAt < CAST_GRACE;
    const free = units.filter((e) => e.orders[0]?.t !== 'ability');
    const ids = (es: Entity[]): number[] => es.map((e) => e.id);
    if (!push.x && !push.y) {
      if (this.heading === null || casting) return;
      if (this.heading !== 'told' && free.length) this.session.issue({ c: 'stop', ids: ids(free) });
      this.heading = null;
      return;
    }
    if (!units.length) {
      this.heading = null;
      cam.pan(push.x * 900 * dt, push.y * 900 * dt);
      return;
    }
    if (this.heading === null || !this.lead || !units.includes(this.lead)) this.lead = nearest(units, { x: cam.centerX, y: cam.centerY })!;
    const { lead } = this;
    const pack = units.filter((e) => Math.hypot(e.x - lead.x, e.y - lead.y) <= PACK);
    const mid = middle(pack);
    const ease = 1 - Math.exp(-6 * dt);
    cam.centerOn(cam.centerX + (mid.x - cam.centerX) * ease, cam.centerY + (mid.y - cam.centerY) * ease);
    if (casting || this.heading === 'told' || !free.length) return;
    const angle = Math.atan2(push.y, push.x);
    const turned = this.heading === null || Math.cos(angle - this.heading) < 0.98;
    if (now - this.steeredAt < (turned ? 110 : 400)) return;
    this.heading = angle;
    this.steeredAt = now;
    // past the front of the pack, or those in front would turn back
    const far = Math.max(...pack.map((e) => Math.hypot(e.x - mid.x, e.y - mid.y))) + 3 * TILE;
    const { from, step } = this.wayAhead(mid, lead, angle, far, pack);
    // side by side where the ground allows; whoever has a wall ahead or fell behind makes for the middle
    const abreast = free.filter((e) => pack.includes(e) && (e.air || this.g.grid.lineClear(e.x, e.y, e.x + step.x, e.y + step.y, clearanceFor(e.r))));
    const rest = free.filter((e) => !abreast.includes(e));
    for (const [es, at] of [[abreast, middle(abreast)], [rest, from]] as const) {
      if (es.length) this.session.issue({ c: 'move', ids: ids(es), x: at.x + step.x, y: at.y + step.y });
    }
  }

  /** The longest open way within `far` px towards `angle`. A wall in between bends it along itself. */
  private wayAhead(mid: Point, lead: Entity, angle: number, far: number, pack: Entity[]): { from: Point; step: Point } {
    const { map, grid } = this.g;
    const walkers = pack.filter((e) => !e.air);
    const room = clearanceFor(Math.max(0, ...walkers.map((e) => e.r)));
    const open = (x: number, y: number): boolean =>
      walkers.length ? grid.passableAt(x, y, room) : x > 0 && y > 0 && x < map.w * TILE && y < map.h * TILE;
    const from = open(mid.x, mid.y) ? mid : lead;
    let step: Point = { x: 0, y: 0 };
    let gain = 0;
    for (const bend of [0, 0.5, -0.5, 1, -1]) {
      const dx = Math.cos(angle + bend) * CELL;
      const dy = Math.sin(angle + bend) * CELL;
      let n = 0;
      while (n * CELL < far && open(from.x + dx * (n + 1), from.y + dy * (n + 1))) n++;
      if (n * Math.cos(bend) <= gain + 1) continue;
      gain = n * Math.cos(bend);
      step = { x: dx * n, y: dy * n };
    }
    return { from, step };
  }

  /** Escape: leave the innermost mode. */
  escape(): void {
    if (this.targeting || this.placing) this.cancelModes();
    else if (this.page !== 'main') this.page = 'main';
    else {
      // cancel last queued item of a selected structure
      const b = this.sel.activeEntities(this.g).find((e) => this.mine(e) && (e.queue.length || !e.built || e.morphTo));
      if (b) {
        if (!b.built || b.morphTo) this.issue({ c: 'cancel', id: b.id, slot: -1 });
        else this.issue({ c: 'cancel', id: b.id, slot: b.queue.length - 1 });
      }
    }
    this.bump();
  }

  // ------------------------------------------------------------------ placement

  startPlacement(def: EntityDef): void {
    this.placing = def;
    this.targeting = null;
    this.view.showPower = mechanicsOf(def.race)?.placement === 'field';
    const cam = this.r.cam;
    this.updatePlacement(cam.centerX, cam.centerY);
    this.bump();
  }

  updatePlacement(wx: number, wy: number): void {
    const def = this.placing;
    if (!def) return;
    const [w, h] = def.size!;
    let tx = Math.round(wx / TILE - w / 2);
    let ty = Math.round(wy / TILE - h / 2);
    if (def.refinery) {
      // snap to the nearest geyser
      let best: Entity | undefined;
      let bd = 6 * TILE;
      for (const e of this.g.structuresNear(wx, wy, 6 * TILE, [])) {
        if (e.def.kind !== 'geyser') continue;
        const d = Math.hypot(e.x - wx, e.y - wy);
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
      if (best) {
        tx = best.tx;
        ty = best.ty;
      }
    }
    this.placeTx = tx;
    this.placeTy = ty;
    this.view.placement = { def, tx, ty, ...this.placementMask(def, tx, ty) };
  }

  /** Who would put `def` down: a walking building that roots as it, or a worker. */
  private builder(def: EntityDef): Entity | undefined {
    const own = this.ownSelected();
    return own.find((e) => e.rootsAs === def.id) ?? own.find((e) => e.def.worker);
  }

  placementMask(def: EntityDef, tx: number, ty: number): { ok: boolean; bad: boolean[] } {
    const g = this.g;
    const [w, h] = def.size!;
    const err = canPlace(g, this.player, def.id, tx, ty, this.builder(def)?.id ?? 0);
    const bad: boolean[] = [];
    const team = this.view.team;
    let anyBad = false;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const x = tx + i;
        const y = ty + j;
        let b = false;
        if (!def.refinery) {
          if (!g.buildable(x, y)) b = true;
          else {
            const ci = y * CELLS_PER_TILE * g.grid.cw + x * CELLS_PER_TILE;
            if (g.grid.occ[ci]) b = true;
            if (team >= 0 && !g.vision.explored[team][y * g.map.w + x]) b = true;
            const comb = g.comb.has(x, y);
            if (def.needsComb && !comb) b = true;
            if (mechanicsOf(def.race)?.placement !== 'ground' && comb) b = true;
          }
        }
        bad.push(b);
        anyBad ||= b;
      }
    }
    if (err && !anyBad) bad.fill(true);
    return { ok: !err, bad };
  }

  /** Place the current ghost. Returns true if a build order was issued. */
  confirmPlacement(queue: boolean): boolean {
    const def = this.placing;
    if (!def) return false;
    const walker = this.builder(def);
    const workers = walker?.rootsAs ? [walker] : this.ownSelected().filter((e) => e.def.worker);
    const { ok } = this.placementMask(def, this.placeTx, this.placeTy);
    if (!ok) {
      const err = canPlace(this.g, this.player, def.id, this.placeTx, this.placeTy, workers[0]?.id ?? 0);
      this.fb.message(err ?? "Can't build there", 'error');
      this.fb.ack('error');
      return false;
    }
    const p = this.g.players[this.player];
    if (walker?.rootsAs) {
      this.issue({ c: 'root', id: walker.id, tx: this.placeTx, ty: this.placeTy, q: queue || undefined });
      this.fb.ack('move', walker);
      this.cancelModes();
      this.bump();
      return true;
    }
    if (p.minerals < def.cost.m) {
      this.fb.message('Not enough minerals', 'error');
      this.fb.ack('error');
      return false;
    }
    if (p.gas < def.cost.g) {
      this.fb.message('Not enough gas', 'error');
      this.fb.ack('error');
      return false;
    }
    this.issue({ c: 'build', ids: workers.map((e) => e.id), d: def.id, tx: this.placeTx, ty: this.placeTy, q: queue || undefined });
    this.fb.ack('build', workers[0]);
    if (!queue) {
      this.cancelModes();
      this.page = 'main';
    }
    this.bump();
    return true;
  }

  // ------------------------------------------------------------------ groups & shortcuts

  groupSelect(i: number): boolean {
    const es = this.sel.loadGroup(i, this.g);
    if (!es.length) return false;
    this.select(es);
    return true;
  }
  groupSet(i: number): void {
    this.sel.saveGroup(i, this.g);
    this.fb.message(`Control group ${i} set`, 'info');
    this.bump();
  }
  groupAdd(i: number): void {
    this.sel.addToGroup(i, this.g);
    this.bump();
  }

  centerOnSelection(): void {
    const es = this.selected();
    if (!es.length) return;
    const { x, y } = middle(es);
    this.r.cam.centerOn(x, y);
  }

  selectArmy(): void {
    const army = this.g.entities.filter(
      (e) => e.alive && this.mine(e) && e.isUnit && e.def.kind === 'unit' && !e.def.worker && !e.inside,
    );
    if (army.length) this.select(army);
    else this.fb.message('No army units', 'info');
  }

  selectIdleWorker(all = false): void {
    const idle = this.g.entities.filter((e) => e.alive && this.mine(e) && e.def.worker && e.orders.length === 0 && !e.inside);
    if (!idle.length) {
      this.fb.message('No idle workers', 'info');
      return;
    }
    if (all) {
      this.select(idle);
      return;
    }
    const e = idle[this.idleCursor++ % idle.length];
    this.select([e]);
    this.r.cam.centerOn(e.x, e.y);
  }

  cycleBase(): void {
    const halls = this.g.entities.filter((e) => e.alive && e.owner === this.player && e.def.townHall);
    if (!halls.length) return;
    const e = halls[this.baseCursor++ % halls.length];
    this.select([e]);
    this.r.cam.centerOn(e.x, e.y);
  }

  jumpToAlert(): void {
    if (this.lastAlert) this.r.cam.centerOn(this.lastAlert.x, this.lastAlert.y);
  }

  /** Is the current selection something we can command? */
  hasOwnSelection(): boolean {
    return this.ownSelected().length > 0;
  }

  raceDef() {
    const p = this.g.players[this.player];
    return p ? RACES[p.race] : null;
  }
}
