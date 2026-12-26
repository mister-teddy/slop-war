// Draws the game world: terrain, structures, units, projectiles, effects, fog of war
// and world-space UI (selection rings, health bars, rally points, placement ghost).

import { spriteReach, type Fx } from '@slopwar/api';
import { obeys } from '@slopwar/engine/commands.ts';
import { cargoUsed } from '@slopwar/engine/systems/cargo.ts';
import { HALF_DAY, TICK_RATE, TILE } from '@slopwar/engine/constants.ts';
import { DEFS, mechanicsOf, staysToBuild, switchingMode } from '@slopwar/engine/data/index.ts';
import { drawSprite } from '@slopwar/render';

const EIGHTH = Math.PI / 4;
/** `angle` snapped to 45°, kept at `shown` until the unit turns 30° away from it, so it doesn't flicker between two drawings. */
const settle = (shown: number | undefined, angle: number): number => {
  if (shown !== undefined && Math.abs(Math.atan2(Math.sin(angle - shown), Math.cos(angle - shown))) <= Math.PI / 6) return shown;
  return Math.round(angle / EIGHTH) * EIGHTH;
};
import type { EntityDef } from '@slopwar/engine/data/types.ts';
import type { Entity } from '@slopwar/engine/entity.ts';
import type { Game } from '@slopwar/engine/game.ts';
import { isCloaked, maxHp, maxShields } from '@slopwar/engine/stats.ts';
import type { AreaEffect } from '@slopwar/engine/types.ts';
import { Camera } from './camera.ts';
import { drawAir, drawClouds, drawStones } from './air.ts';
import { drawAreaAbove, drawAreaGround, drawAura, drawStatusOver, drawStatusUnder } from './areas.ts';
import { Effects, chest } from './effects.ts';
import { Forest } from './forest.ts';
import { glow, mark } from './matter.ts';
import { Projectiles } from './projectiles.ts';
import { SpriteCache, spriteRadius, teamHex, teamPal } from './sprites.ts';
import { TerrainRenderer } from './terrain.ts';
import type { ArtDef } from './art/index.ts';
import { drawBeacon, drawBeaconGround } from './beacon.ts';
import { drawVariant, fadeWorld } from './variant.ts';

export interface Marker {
  x: number;
  y: number;
  t: number;
  color: string;
}

export interface Placement {
  def: EntityDef;
  tx: number;
  ty: number;
  ok: boolean;
  bad: boolean[];
}

export interface ViewState {
  player: number;
  team: number;
  selection: Entity[];
  hover: Entity | null;
  placement: Placement | null;
  showPower: boolean;
  dragBox: { x0: number; y0: number; x1: number; y1: number } | null;
  markers: Marker[];
  showAllBars: boolean;
  /** world-space range circle for targeting */
  rangeRing: { x: number; y: number; r: number } | null;
  /** where a finger aims a skill or sends a squad, and who from */
  aim?: { from: { x: number; y: number }; x: number; y: number; r: number } | null;
  /** whom a dialog is about: the rest of the world fades to grey, all of it at `depth` 1 */
  spot?: { units: ReadonlySet<Entity>; depth: number };
}

interface Memory {
  def: EntityDef;
  owner: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  built: boolean;
  progress: number;
}

interface RState {
  walk: number;
  /** A 3/4 sprite's shown heading, snapped to 45°. */
  heading?: number;
  lx: number;
  ly: number;
}

/** How far a unit's body goes from where it stands. */
export const reachOf = (e: Entity): number => e.r * Math.max(1, e.def.sprite ? spriteReach(e.def.sprite) : 1);

/** How long a unit sparks after it was seized. */
const SPARK_S = 1.6;

const STEAM: Fx = { matter: 'mist', color: '#a9dcb4' };

export class Renderer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  cam = new Camera();
  dpr = 1;
  sprites: SpriteCache;
  fx = new Effects();
  private shots = new Projectiles();
  /** Heavy blows shake the camera. */
  shake = true;
  terrain: TerrainRenderer | null = null;
  private forest: Forest | null = null;
  time = 0;
  private fogCanvas = document.createElement('canvas');
  private fogVer = -1;
  private fogTeam = -2;
  private memory = new Map<number, Memory>();
  private rstate = new Map<number, RState>();
  /** When each one became a variant, in this clock: null for those that are none, and long ago for those that already were. */
  private seizedAt = new Map<number, number | null>();
  maxDpr = 2;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.sprites = new SpriteCache(2, 1.5);
  }

  /** `team`: whose eyes it is seen with (-1: everyone's). */
  setGame(g: Game, team = -1): void {
    if (this.terrain?.map !== g.map) this.terrain = new TerrainRenderer(g.map);
    this.forest = new Forest(g.map, team);
    this.cam.worldW = g.map.w * TILE;
    this.cam.worldH = g.map.h * TILE;
    this.memory.clear();
    this.rstate.clear();
    this.seizedAt.clear();
    this.fogCanvas.width = g.map.w;
    this.fogCanvas.height = g.map.h;
    this.fogVer = -1;
    const { lowFx } = this.fx;
    this.fx = new Effects();
    this.fx.map = g.map;
    this.fx.lowFx = lowFx;
    this.shots.clear();
  }

  resize(cssW: number, cssH: number): void {
    this.dpr = Math.min(this.maxDpr, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);
    this.canvas.style.width = cssW + 'px';
    this.canvas.style.height = cssH + 'px';
    this.cam.w = cssW;
    this.cam.h = cssH;
    this.cam.clamp();
  }

  /** Can the viewer see entity e right now? Returns 0 hidden, 1 visible, 2 cloaked-shimmer. */
  visibility(g: Game, e: Entity, team: number): number {
    if (e.inside) return 0;
    if (team < 0) return 1;
    if (e.owner >= 0 && g.players[e.owner].team === team) return 1;
    if (e.isBuilding || e.isResource) {
      const v = g.vision;
      return v.visibleAt(team, e.x, e.y) || v.visibleAt(team, e.x0 + 4, e.y0 + 4) || v.visibleAt(team, e.x1 - 4, e.y1 - 4) ||
        v.visibleAt(team, e.x1 - 4, e.y0 + 4) || v.visibleAt(team, e.x0 + 4, e.y1 - 4) ? 1 : 0;
    }
    if (!g.vision.visibleAt(team, e.x, e.y)) return 0;
    if (e.def.cloaked && !g.vision.detectedAt(team, e.x, e.y)) return 2;
    return 1;
  }

  private updateMemory(g: Game, team: number): void {
    if (team < 0) return;
    for (const e of g.entities) {
      if (!e.alive || !(e.isBuilding || e.isResource)) continue;
      if (e.owner >= 0 && g.players[e.owner].team === team) continue;
      if (this.visibility(g, e, team)) {
        this.memory.set(e.id, { def: e.def, owner: e.owner, x: e.x, y: e.y, tx: e.tx, ty: e.ty, built: e.built, progress: e.progress });
      }
    }
    // forget remembered structures whose location is visible but which are gone
    for (const [id, m] of this.memory) {
      const e = g.get(id);
      if (e) continue;
      if (g.vision.visibleAt(team, m.x, m.y)) this.memory.delete(id);
    }
  }

  draw(g: Game, alpha: number, v: ViewState, dt: number): void {
    this.time += dt;
    const ctx = this.ctx;
    const cam = this.cam;
    const k = this.dpr * cam.zoom;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#07080a';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.wk = k;
    const [qx, qy] = this.shake ? this.fx.shake(cam.centerX, cam.centerY, cam.viewW * 0.8) : [0, 0];
    this.wox = -cam.x * k + qx * this.dpr;
    this.woy = -cam.y * k + qy * this.dpr;
    ctx.setTransform(k, 0, 0, k, this.wox, this.woy);
    ctx.imageSmoothingEnabled = true;
    if (!this.terrain) return;
    this.terrain.draw(ctx, cam, g.comb, this.time, () => this.forest?.drawBehind(ctx, cam));
    this.fx.update(dt);
    this.forest?.update(g, dt, this.fx);
    this.fx.drawDecals(ctx);
    this.forest?.drawStumps(ctx, cam);
    for (const c of g.corpses) {
      if (!this.seesPoint(g, v.team, c.x, c.y)) continue;
      ctx.globalAlpha = Math.min(1, (c.until - g.tick) / (5 * TICK_RATE));
      ctx.drawImage(mark('litter', BONES, c.x | 0), c.x - c.r, c.y - c.r * 0.7, c.r * 2, c.r * 1.6);
    }
    ctx.globalAlpha = 1;

    const team = v.team;
    if (g.tick % 4 === 0 || this.memory.size === 0) this.updateMemory(g, team);
    const vx0 = cam.x - 120;
    const vy0 = cam.y - 120;
    const vx1 = cam.x + cam.viewW + 120;
    const vy1 = cam.y + cam.viewH + 120;
    const inView = (x: number, y: number) => x > vx0 && x < vx1 && y > vy0 && y < vy1;

    // power fields
    if (v.showPower) this.drawPowerFields(g, v.player);

    // area effects on the ground
    const areas = g.effects.filter((a) => inView(a.x, a.y) && this.areaSeen(a, team, g));
    for (const a of areas) drawAreaGround(ctx, a, this.time, 1 / cam.zoom);

    // remembered (fogged) structures
    for (const [id, m] of this.memory) {
      if (!inView(m.x, m.y)) continue;
      const e = g.get(id);
      if (e && this.visibility(g, e, team)) continue;
      this.drawStructureSprite(m.def, m.owner < 0 ? -1 : g.players[m.owner].color, m.x, m.y, m.built ? 1 : m.progress, 0.55, null);
    }

    const sel = new Set(v.selection.map((e) => e.id));
    const picked = (e: Entity) => sel.has(e.id) || v.hover === e;
    const spotted = (e: Entity) => !!v.spot?.units.has(e);
    const visible: Entity[] = [];
    const air: Entity[] = [];
    for (const e of g.entities) {
      if (!e.alive) continue;
      const ix = e.px + (e.x - e.px) * alpha;
      const iy = e.py + (e.y - e.py) * alpha;
      if (!inView(ix, iy)) continue;
      const vis = this.visibility(g, e, team);
      if (!vis) continue;
      if (e.air) air.push(e);
      else visible.push(e);
    }

    // selection rings (ground)
    for (const e of visible) if (picked(e)) this.drawSelRing(g, e, alpha, v, sel.has(e.id));

    for (const e of visible) if (e.def.aura && e.isBuilding && e.built) drawAura(ctx, e.def.aura, e.x, e.y + 4, e.r, this.time, picked(e));

    if (this.terrain?.pal.liquid === 'sky') drawStones(ctx, g.map, this.terrain.pal, cam, this.time);

    const sideHex = (owner: number): string | null => (owner < 0 ? null : teamHex(g.players[owner]!.color));
    const beacons = g.beacons.filter((b) => inView(b.x, b.y));
    for (const b of beacons) drawBeaconGround(ctx, b, sideHex(b.owner), sideHex(b.taker), this.time);

    // structures & resources
    for (const e of visible) {
      if (!(e.isBuilding || e.isResource)) continue;
      this.drawStructure(g, e, dt);
    }
    for (const b of beacons) drawBeacon(ctx, b, sideHex(b.owner), this.time);
    // ground units
    for (const e of visible) {
      if (e.isBuilding || e.isResource || spotted(e)) continue;
      this.drawUnit(g, e, alpha, team, picked(e));
    }
    if (g.trees && this.forest) {
      const behind = new Set<number>();
      for (const e of visible) if (e.isUnit) behind.add(Math.floor(e.y / TILE) * g.map.w + Math.floor(e.x / TILE));
      this.forest.draw(ctx, cam, this.time, behind);
    }
    for (const a of areas) drawAreaAbove(ctx, a, this.time, g.get(a.target));
    this.drawProjectiles(g, alpha, false, team);
    this.fx.draw(ctx, false);
    const { air: drifting, clouds } = this.terrain.pal;
    if (clouds && !this.fx.lowFx) drawClouds(ctx, clouds, cam, this.time);

    // air units with shadows
    for (const e of air) {
      const ix = e.px + (e.x - e.px) * alpha;
      const iy = e.py + (e.y - e.py) * alpha;
      const k = e.r * (e.def.sprite?.scale ?? 1);
      ctx.globalAlpha = 0.3;
      ctx.drawImage(glow('#000000'), ix - k + 10, iy - k * 0.8 + 16, k * 2, k * 1.6);
      ctx.globalAlpha = 1;
    }
    for (const e of air) if (picked(e)) this.drawSelRing(g, e, alpha, v, sel.has(e.id));
    for (const e of air) if (!spotted(e)) this.drawUnit(g, e, alpha, team, picked(e));
    this.drawProjectiles(g, alpha, true, team);
    this.fx.draw(ctx, true);
    if (drifting) drawAir(ctx, drifting, cam, this.time, this.fx.lowFx ? 0.4 : 1);

    const dark = darkness(g);
    if (dark > 0) this.drawNight(dark, [...visible, ...air]);

    // fog of war
    if (team >= 0) this.drawFog(g, team);
    this.fx.drawGains(ctx);
    if (v.spot) this.drawSpot(g, v.spot, alpha, team);

    // overlays
    for (const e of [...visible, ...air]) {
      const show = v.showAllBars || picked(e) || e.level > 0 || this.damaged(g, e);
      if (show && (e.isUnit || e.isBuilding) && e.def.kind !== 'cub' && !spotted(e)) this.drawBars(g, e, alpha, sel.has(e.id), v.player);
    }
    this.drawRallies(g, v);
    if (v.placement) this.drawPlacement(g, v.placement, v.player);
    if (v.rangeRing) {
      ctx.strokeStyle = 'rgba(120,220,255,0.5)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5 / cam.zoom;
      ctx.beginPath();
      ctx.arc(v.rangeRing.x, v.rangeRing.y, v.rangeRing.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (v.aim) {
      const { from, x, y, r } = v.aim;
      ctx.strokeStyle = '#fff';
      ctx.fillStyle = 'rgba(120,220,255,0.22)';
      ctx.lineWidth = 3 / cam.zoom;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    this.drawMarkers(v.markers, dt);

    // screen-space overlays
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (v.dragBox) {
      const b = v.dragBox;
      ctx.strokeStyle = 'rgba(80,255,120,0.9)';
      ctx.fillStyle = 'rgba(80,255,120,0.08)';
      ctx.lineWidth = 1;
      const x = Math.min(b.x0, b.x1);
      const y = Math.min(b.y0, b.y1);
      ctx.fillRect(x, y, Math.abs(b.x1 - b.x0), Math.abs(b.y1 - b.y0));
      ctx.strokeRect(x + 0.5, y + 0.5, Math.abs(b.x1 - b.x0), Math.abs(b.y1 - b.y0));
    }
  }

  private damaged(g: Game, e: Entity): boolean {
    if (e.isResource) return false;
    const p = g.players[e.owner];
    return e.hp < maxHp(e, p) - 0.5 || e.shields < maxShields(e, p) - 0.5 || (e.isBuilding && !e.built);
  }

  private colorOf(g: Game, owner: number): number {
    return owner < 0 ? -1 : g.players[owner].color;
  }

  // ------------------------------------------------------------------ units

  private drawSpot(g: Game, { units, depth }: NonNullable<ViewState['spot']>, alpha: number, team: number): void {
    const { cam } = this;
    fadeWorld(this.ctx, cam.x - 20, cam.y - 20, cam.viewW + 40, cam.viewH + 40, depth);
    for (const e of units) if (e.alive) {
      if (e.isBuilding) this.drawStructure(g, e, 0, depth);
      else this.drawUnit(g, e, alpha, team, false, depth);
    }
  }

  /** Burning when it is a variant, or at `spot` as if it were one. It sparks for a moment when it is seized. */
  private drawBody(e: Entity, x: number, y: number, spot: number, paint: (c: CanvasRenderingContext2D, x: number, y: number) => void): void {
    const since = this.seizedAt.get(e.id);
    const at = !e.variant ? null : since === undefined ? -Infinity : since ?? this.time;
    this.seizedAt.set(e.id, at);
    if (at === null && !spot) paint(this.ctx, x, y);
    else drawVariant(this.ctx, { x, y, reach: reachOf(e), scale: this.wk, time: this.time, id: e.id, sparks: Math.max(spot, at === null ? 0 : 1 - (this.time - at) / SPARK_S) }, paint);
  }

  private drawUnit(g: Game, e: Entity, alpha: number, team: number, focus: boolean, spot = 0): void {
    const ctx = this.ctx;
    const ix = e.px + (e.x - e.px) * alpha;
    const iy = e.py + (e.y - e.py) * alpha;
    const color = this.colorOf(g, e.owner);
    const art = this.sprites.art(e.def);
    let rs = this.rstate.get(e.id);
    if (!rs) {
      rs = { walk: 0, lx: ix, ly: iy };
      this.rstate.set(e.id, rs);
    }
    const moved = Math.abs(ix - rs.lx) + Math.abs(iy - rs.ly);
    if (moved < 40) rs.walk += moved;
    rs.lx = ix;
    rs.ly = iy;
    const frames = art.frames ?? 1;
    let frame = 0;
    if (frames > 1) {
      if (e.def.kind === 'cub' || e.def.kind === 'cocoon' || e.air) frame = Math.floor(this.time * 6 + e.id) % frames;
      else frame = Math.floor(rs.walk / Math.max(4, e.r * 0.9)) % frames;
    }
    const vis = this.visibility(g, e, team);
    const own = team >= 0 && e.owner >= 0 && g.players[e.owner].team === team;
    let a = 1;
    if (isCloaked(e)) a = vis === 2 ? 0.14 : own ? 0.5 : 0.85;
    const bob = e.air ? Math.sin(this.time * 2 + e.id) * 1.5 : 0;
    ctx.globalAlpha = a;
    if (e.morphTo && e.def.kind === 'unit' && !switchingMode(e.morphTo, e.def)) {
      // cocoon
      this.drawBody(e, ix, iy, spot, (c, x, y) => this.drawCocoon(c, x, y, e.r * 1.2, e.morphT / Math.max(1, e.morphTotal)));
      ctx.globalAlpha = 1;
      return;
    }
    // ground shadow for ground units
    if (!e.air && e.def.kind === 'unit') {
      ctx.globalAlpha = 0.28 * a;
      const k = e.r * (e.def.sprite?.scale ?? 1);
      if (e.def.sprite?.view === '3/4') ctx.drawImage(glow('#000000'), ix - k * 1.05, iy + k * 0.15, k * 2.1, k * 0.7);
      else ctx.drawImage(glow('#000000'), ix - e.r * 1.1 + 2, iy - e.r * 0.9 + 3, e.r * 2.2, e.r * 1.9);
      ctx.globalAlpha = a;
    }
    if (e.level) {
      // a hero stands in a pool of its own colour
      const k = e.r * (e.def.sprite?.scale ?? 1) * (1.45 + Math.sin(this.time * 2.2) * 0.06);
      ctx.globalAlpha = 0.6 * a;
      ctx.drawImage(glow(teamHex(color)), ix - k, iy + bob - k * 0.45, k * 2, k * 1.5);
      ctx.globalAlpha = a;
    }
    if (e.def.aura && e.level >= (e.def.aura.level ?? 0)) drawAura(ctx, e.def.aura, ix, iy + bob + e.r * 0.3, e.r, this.time, focus);
    if (e.st.length) drawStatusUnder(ctx, e, ix, iy + bob);
    if (e.def.sprite) {
      const anim = g.tick - e.lastAttackTick < 12 ? 'attack' : moved > 0.05 ? 'move' : 'idle';
      const still = e.def.kind === 'cub' || e.def.kind === 'cocoon';
      let facing = still ? 0 : e.angle;
      if (e.def.sprite.view === '3/4' && !still) facing = rs.heading = settle(rs.heading, e.angle);
      const { sprite } = e.def;
      this.drawBody(e, ix, iy + bob, spot, (c, x, y) => drawSprite(c, sprite, { x, y, radius: e.r, facing, team: teamHex(color), anim, time: this.time + (e.id % 17) * 0.13 }));
      ctx.globalAlpha = a;
    } else {
      const s = this.sprites.get(e.def, color, 'body', frame);
      if (s) this.blit(s.canvas, s.w, s.h, ix, iy + bob, e.def.kind === 'cub' || e.def.kind === 'cocoon' ? 0 : e.angle);
      const t = art.turret ? this.sprites.get(e.def, color, 'turret', frame) : null;
      if (t) this.blit(t.canvas, t.w, t.h, ix, iy + bob, e.turret);
    }
    if (e.carry > 0 && e.def.worker) this.drawCargo(e, ix, iy);
    if (e.docked > 0) this.drawDocked(e, ix, iy + bob, color);
    if (art.overlay) {
      ctx.save();
      ctx.translate(ix, iy + bob);
      ctx.rotate(e.angle);
      art.overlay(ctx, teamPal(color), { t: this.time, built: true, powered: true, working: g.tick - e.lastAttackTick < 10, seed: e.id }, e.def);
      ctx.restore();
    }
    const fl = this.fx.flash.get(e.id);
    if (fl) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(0.5, fl * 6);
      ctx.drawImage(glow('#ffffff'), ix - e.r, iy - e.r, e.r * 2, e.r * 2);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = a;
    if (e.st.length) drawStatusOver(ctx, e, ix, iy + bob, this.time);
    if (e.camp >= 0 && g.night && g.camps[e.camp]!.awake <= g.tick) this.drawSleep(e, ix, iy);
    if (e.bubble > 0) this.drawBubble(ix, iy + bob - chest(e) * 0.6, e.r + 6);
    if (switchingMode(e.morphTo, e.def)) {
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = '#ffd36b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ix, iy, e.r + 3, this.time * 4, this.time * 4 + 2 * Math.PI * (e.morphT / Math.max(1, e.morphTotal)));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** world transform (scale and offset) of the current frame */
  private wk = 1;
  private wox = 0;
  private woy = 0;

  /** Draw a sprite centred at (x,y) rotated by ang, without save/restore (hot path). */
  private blit(c: HTMLCanvasElement, w: number, h: number, x: number, y: number, ang: number): void {
    const ctx = this.ctx;
    if (ang === 0) {
      ctx.drawImage(c, x - w / 2, y - h / 2, w, h);
      return;
    }
    const k = this.wk;
    const cs = Math.cos(ang) * k;
    const sn = Math.sin(ang) * k;
    ctx.setTransform(cs, sn, -sn, cs, x * k + this.wox, y * k + this.woy);
    ctx.drawImage(c, -w / 2, -h / 2, w, h);
    ctx.setTransform(k, 0, 0, k, this.wox, this.woy);
  }

  private drawSleep(e: Entity, x: number, y: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#d6e6ff';
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const t = (this.time * 0.35 + i / 3 + e.id * 0.37) % 1;
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.85;
      ctx.font = `bold ${7 + t * 7}px sans-serif`;
      ctx.fillText('z', x + e.r * 0.5 + t * 10, y - e.r * 1.2 - t * 18);
    }
  }

  /** Blue dark over everything, with warm light from homes and heroes. */
  private drawNight(dark: number, seen: Entity[]): void {
    const { ctx, cam } = this;
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = dark;
    ctx.fillStyle = '#7886c4';
    ctx.fillRect(cam.x - 20, cam.y - 20, cam.viewW + 40, cam.viewH + 40);
    ctx.globalCompositeOperation = 'lighter';
    for (const e of seen) {
      const lamp = e.isBuilding ? e.built : e.level > 0;
      if (!lamp) continue;
      const k = e.isBuilding ? (e.x1 - e.x0) * 0.95 : e.r * 3.4;
      ctx.globalAlpha = dark * (0.3 + Math.sin(this.time * 3 + e.id) * 0.02);
      ctx.drawImage(glow('#ffb45a'), e.x - k, e.y - k * 0.8, k * 2, k * 1.6);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  /** A barrier: a glassy ball with a moving shine. */
  private drawBubble(x: number, y: number, r: number): void {
    const ctx = this.ctx;
    ctx.globalAlpha = 0.28;
    ctx.drawImage(glow('#7fd0ff'), x - r * 1.25, y - r * 1.25, r * 2.5, r * 2.5);
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = '#c4ecff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.4;
    const a = -2.3 + Math.sin(this.time * 1.4) * 0.25;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.84, a, a + 0.8);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  private drawCargo(e: Entity, x: number, y: number): void {
    const ctx = this.ctx;
    const ox = x + Math.cos(e.angle + 2.6) * e.r * 0.6;
    const oy = y + Math.sin(e.angle + 2.6) * e.r * 0.6;
    if (e.carryKind === 1) {
      ctx.fillStyle = '#7fe3ff';
      ctx.strokeStyle = '#1d6f8f';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(ox, oy - 4);
      ctx.lineTo(ox + 3, oy);
      ctx.lineTo(ox, oy + 4);
      ctx.lineTo(ox - 3, oy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.carryKind === 2) {
      ctx.fillStyle = '#5fdc6a';
      ctx.strokeStyle = '#1f6a2a';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(ox, oy, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  private drawCocoon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, p: number): void {
    const pulse = 1 + Math.sin(this.time * 5) * 0.05;
    const gr = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r * pulse);
    gr.addColorStop(0, '#f2c36b');
    gr.addColorStop(0.6, '#c98a2c');
    gr.addColorStop(1, '#5a3510');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.ellipse(x, y, r * pulse, r * 0.85 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,110,0.8)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, r + 3, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
    ctx.stroke();
  }

  // ------------------------------------------------------------------ structures

  private drawStructure(g: Game, e: Entity, dt: number, spot = 0): void {
    const color = this.colorOf(g, e.owner);
    const art = this.sprites.art(e.def);
    const working = !!e.queue.length || (e.def.spawnsCubs && e.cubs.length < 3) || g.tick - e.lastAttackTick < 10;
    this.drawStructureSprite(e.def, color, e.x, e.y, e.built ? 1 : e.progress, 1, art, e, working, spot);
    const ctx = this.ctx;
    if (e.isBuilding && e.built && e.def.needsPower && !e.powered) {
      ctx.fillStyle = 'rgba(0,0,10,0.45)';
      ctx.fillRect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0);
      ctx.fillStyle = '#ffcf4a';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚡', e.x, e.y + 5);
    }
    // turret layer (towers)
    if (e.built && art.turret) {
      const t = this.sprites.get(e.def, color, 'turret', 0);
      if (t) this.blit(t.canvas, t.w, t.h, e.x, e.y, e.turret);
    }
    if (e.isBuilding && e.built) {
      const left = e.hp / maxHp(e, g.players[e.owner]);
      if (left < 0.5) this.fx.wound(e, dt, left < 0.25 ? 14 : 5);
    }
    if (e.def.kind === 'geyser' && e.amount > 0 && Math.random() < dt * 4) this.fx.spray(STEAM, e.x, e.y, 1, { from: 12, up: 2.4, speed: 0.3, size: 0.9, life: 2 });
  }

  private drawStructureSprite(def: EntityDef, color: number, x: number, y: number, progress: number, alpha: number, art: ArtDef | null, e?: Entity, working = false, spot = 0): void {
    const ctx = this.ctx;
    if (progress >= 1 && def.sprite) {
      // live building: animated from its sprite data
      ctx.globalAlpha = alpha;
      const { sprite } = def;
      const paint = (c: CanvasRenderingContext2D, px: number, py: number) => drawSprite(c, sprite, { x: px, y: py, radius: spriteRadius(def), team: teamHex(color), anim: working ? 'attack' : 'idle', time: this.time + (e ? (e.id % 13) * 0.21 : 0) });
      if (e) this.drawBody(e, x, y, spot, paint);
      else paint(ctx, x, y);
      ctx.globalAlpha = 1;
      return;
    }
    const s = this.sprites.get(def, color, 'body', def.kind === 'mineral' && e ? mineralStage(e) : 0);
    if (!s) return;
    if (progress >= 1) {
      ctx.globalAlpha = alpha;
      ctx.drawImage(s.canvas, x - s.w / 2, y - s.h / 2, s.w, s.h);
      if (art?.overlay && e) {
        ctx.save();
        ctx.translate(x, y);
        art.overlay(ctx, teamPal(color), { t: this.time, built: true, powered: e.powered, working, seed: e.id }, def);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      return;
    }
    // under construction
    const build = mechanicsOf(def.race)?.build;
    const W = (def.size?.[0] ?? 2) * TILE;
    const H = (def.size?.[1] ?? 2) * TILE;
    if (!build || staysToBuild(def.race)) {
      ctx.globalAlpha = 0.3 * alpha;
      ctx.drawImage(s.canvas, x - s.w / 2, y - s.h / 2, s.w, s.h);
      ctx.globalAlpha = alpha;
      ctx.save();
      ctx.beginPath();
      const ch = s.h * progress;
      ctx.rect(x - s.w / 2, y + s.h / 2 - ch, s.w, ch);
      ctx.clip();
      ctx.drawImage(s.canvas, x - s.w / 2, y - s.h / 2, s.w, s.h);
      ctx.restore();
      // scaffolding
      ctx.strokeStyle = 'rgba(255,210,90,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= W; i += 8) {
        ctx.moveTo(x - W / 2 + i, y - H / 2);
        ctx.lineTo(x - W / 2 + i, y + H / 2);
      }
      ctx.stroke();
      ctx.strokeRect(x - W / 2, y - H / 2, W, H);
    } else if (build === 'morph') {
      const sc = 0.45 + 0.55 * progress;
      ctx.globalAlpha = alpha * (0.4 + 0.6 * progress);
      ctx.drawImage(s.canvas, x - (s.w * sc) / 2, y - (s.h * sc) / 2, s.w * sc, s.h * sc);
      ctx.globalAlpha = alpha;
      this.drawCocoon(ctx, x, y, Math.min(W, H) * 0.32 * (1 - progress * 0.5), progress);
    } else {
      ctx.globalAlpha = alpha * (0.25 + 0.6 * progress);
      ctx.drawImage(s.canvas, x - s.w / 2, y - s.h / 2, s.w, s.h);
      ctx.globalAlpha = alpha * 0.6;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(glow('#5aaaff'), x - W * 0.7, y - H * 0.7, W * 1.4, H * 1.4);
      const scan = y - H / 2 + ((this.time * 40) % H);
      ctx.fillStyle = 'rgba(140,210,255,0.5)';
      ctx.fillRect(x - W / 2, scan, W, 2);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
  }

  private drawPowerFields(g: Game, player: number): void {
    const ctx = this.ctx;
    for (const e of g.entities) {
      if (!e.alive || e.owner !== player || !e.def.powerRadius || !e.built) continue;
      const r = e.def.powerRadius * TILE;
      ctx.fillStyle = 'rgba(70,150,255,0.12)';
      ctx.strokeStyle = 'rgba(110,190,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // ------------------------------------------------------------------ misc world elements

  private drawSelRing(g: Game, e: Entity, alpha: number, v: ViewState, selected: boolean): void {
    const ctx = this.ctx;
    const ix = e.px + (e.x - e.px) * alpha;
    const iy = e.py + (e.y - e.py) * alpha;
    let col = '#45ff6a';
    if (e.owner < 0) col = '#f0e070';
    else if (g.isEnemy(v.player < 0 ? 0 : v.player, e.owner) && v.player >= 0) col = '#ff4a3c';
    else if (!obeys(g, v.player, e)) col = '#f0e070';
    ctx.strokeStyle = col;
    ctx.globalAlpha = selected ? 0.95 : 0.45;
    ctx.lineWidth = Math.max(1, 1.6 / this.cam.zoom);
    ctx.beginPath();
    if (e.isBuilding || e.isResource) {
      const w = e.x1 - e.x0;
      const h = e.y1 - e.y0;
      ctx.ellipse(ix, iy + 2, w * 0.58, h * 0.58, 0, 0, Math.PI * 2);
    } else {
      const yo = e.air ? 14 : 2;
      const r = e.r * (e.def.sprite?.scale ?? 1) + 3;
      ctx.ellipse(ix, iy + yo, r, r * 0.8, 0, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  private drawBars(g: Game, e: Entity, alpha: number, selected: boolean, viewer: number): void {
    const ctx = this.ctx;
    const p = g.players[e.owner];
    const mh = maxHp(e, p);
    const ms = maxShields(e, g.players[e.owner]);
    const me = e.def.energy ?? 0;
    const ix = e.px + (e.x - e.px) * alpha;
    const iy = e.py + (e.y - e.py) * alpha;
    const isS = e.isBuilding;
    const w = isS ? (e.x1 - e.x0) * 0.7 : Math.max(18, e.r * 2.2);
    const top = isS ? e.y0 - 6 : iy - reachOf(e) - (e.air ? 10 : 7);
    const z = this.cam.zoom;
    const bh = Math.max(2.5, 3.5 / z);
    let y = top;
    const x0 = ix - w / 2;
    const bar = (frac: number, col: string, yy: number) => {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(x0 - 0.5, yy - 0.5, w + 1, bh + 1);
      ctx.fillStyle = col;
      ctx.fillRect(x0, yy, w * Math.max(0, Math.min(1, frac)), bh);
    };
    if (e.level) {
      const q = Math.max(5, 7 / z);
      const bx = x0 - q - 1;
      const by = top + bh / 2;
      ctx.fillStyle = '#ffd76a';
      ctx.strokeStyle = '#2a1c06';
      ctx.lineWidth = 1.2 / z;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) ctx.lineTo(bx + Math.cos((i / 6) * Math.PI * 2 + Math.PI / 6) * q, by + Math.sin((i / 6) * Math.PI * 2 + Math.PI / 6) * q);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2a1c06';
      ctx.font = `bold ${q * 1.5}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(e.level), bx, by + q * 0.1);
      ctx.textBaseline = 'alphabetic';
    }
    if (me && selected) {
      bar(e.energy / me, '#c56cff', y);
      y -= bh + 1;
    }
    const f = e.hp / mh;
    bar(f, f > 0.6 ? '#46e05a' : f > 0.3 ? '#f2c94c' : '#ef4b3b', y);
    y -= bh + 1;
    if (ms) bar(e.shields / ms, '#4fb7ff', y);
    if (isS && !e.built) {
      y -= bh + 1;
      bar(e.progress, '#ffffff', y);
    }
    if (e.bubble > 0) {
      ctx.fillStyle = '#9fe0ff';
      ctx.fillRect(x0, top + bh + 1, w * Math.min(1, e.bubble / 100), 1.5);
    }
    // cargo pips under the health bar (own side only: enemy cargo is hidden, as in the classics)
    if (e.cargo.length && e.def.cargo && (viewer < 0 || g.isAlly(e.owner, viewer))) {
      const used = cargoUsed(g, e);
      const n = e.def.cargo;
      const pw = Math.max(2, (w - (n - 1)) / n);
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = i < used ? '#ffe08a' : 'rgba(0,0,0,0.55)';
        ctx.fillRect(x0 + i * (pw + 1), top + bh + 2, pw, Math.max(1.5, bh * 0.6));
      }
    }
  }

  private drawRallies(g: Game, v: ViewState): void {
    const ctx = this.ctx;
    for (const e of v.selection) {
      if (!e.alive || e.owner !== v.player) continue;
      if (e.isBuilding && e.rally) {
        const t = g.get(e.rally.target);
        const rx = t ? t.x : e.rally.x;
        const ry = t ? t.y : e.rally.y;
        ctx.strokeStyle = 'rgba(120,255,140,0.6)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2 / this.cam.zoom;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(rx, ry);
        ctx.stroke();
        ctx.setLineDash([]);
        this.drawFlag(rx, ry, '#5f5');
      } else if (e.isUnit && e.orders.length > 0) {
        let px = e.x;
        let py = e.y;
        ctx.lineWidth = 1 / this.cam.zoom;
        for (const o of e.orders.slice(0, 8)) {
          let tx: number | undefined;
          let ty: number | undefined;
          let col = 'rgba(120,255,140,0.45)';
          if ('x' in o && o.t !== 'ability') {
            tx = o.x;
            ty = o.y;
          } else if ('target' in o && o.target) {
            const t = g.get(o.target);
            if (t) {
              tx = t.x;
              ty = t.y;
            }
          } else if (o.t === 'ability') {
            tx = o.x;
            ty = o.y;
          }
          if (o.t === 'amove' || o.t === 'attack' || o.t === 'patrol') col = 'rgba(255,110,90,0.5)';
          if (o.t === 'fell') {
            tx = (o.tx + 0.5) * TILE;
            ty = (o.ty + 0.5) * TILE;
          }
          if (o.t === 'build' || o.t === 'root') {
            const d = DEFS[o.t === 'build' ? o.def : e.rootsAs!]!;
            tx = (o.tx + d.size![0] / 2) * TILE;
            ty = (o.ty + d.size![1] / 2) * TILE;
            col = 'rgba(255,220,90,0.5)';
            const s = this.sprites.get(d, g.players[e.owner].color, 'body', 0);
            if (s) {
              ctx.globalAlpha = 0.35;
              ctx.drawImage(s.canvas, tx - s.w / 2, ty - s.h / 2, s.w, s.h);
              ctx.globalAlpha = 1;
            }
          }
          if (tx === undefined || ty === undefined) continue;
          if (e.orders.length > 1 || o.t === 'build' || o.t === 'root') {
            ctx.strokeStyle = col;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(tx, ty);
            ctx.stroke();
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(tx, ty, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
          px = tx;
          py = ty;
        }
      }
    }
  }

  private drawFlag(x: number, y: number, col: string): void {
    const ctx = this.ctx;
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 14);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, y - 14);
    ctx.lineTo(x + 9, y - 11);
    ctx.lineTo(x, y - 8);
    ctx.fill();
  }

  private drawPlacement(g: Game, pl: Placement, player: number): void {
    const ctx = this.ctx;
    const d = pl.def;
    const [w, h] = d.size!;
    const color = player >= 0 ? g.players[player].color : 0;
    const s = this.sprites.get(d, color, 'body', 0);
    const x = (pl.tx + w / 2) * TILE;
    const y = (pl.ty + h / 2) * TILE;
    if (s) {
      ctx.globalAlpha = 0.55;
      ctx.drawImage(s.canvas, x - s.w / 2, y - s.h / 2, s.w, s.h);
      ctx.globalAlpha = 1;
    }
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const bad = pl.bad[j * w + i];
        ctx.fillStyle = bad ? 'rgba(255,50,40,0.38)' : 'rgba(60,255,90,0.22)';
        ctx.fillRect((pl.tx + i) * TILE + 1, (pl.ty + j) * TILE + 1, TILE - 2, TILE - 2);
      }
    }
    ctx.strokeStyle = pl.ok ? 'rgba(80,255,110,0.9)' : 'rgba(255,70,60,0.9)';
    ctx.lineWidth = 1.5 / this.cam.zoom;
    ctx.strokeRect(pl.tx * TILE, pl.ty * TILE, w * TILE, h * TILE);
    if (d.townHall) {
      // show the resource exclusion zone
      ctx.strokeStyle = 'rgba(255,220,90,0.25)';
      ctx.strokeRect((pl.tx - 3) * TILE, (pl.ty - 3) * TILE, (w + 6) * TILE, (h + 6) * TILE);
    }
  }

  private drawMarkers(markers: Marker[], dt: number): void {
    const ctx = this.ctx;
    for (const m of markers) {
      m.t -= dt;
      if (m.t <= 0) continue;
      const k = m.t / 0.5;
      ctx.strokeStyle = m.color;
      ctx.globalAlpha = k;
      ctx.lineWidth = 2 / this.cam.zoom;
      ctx.beginPath();
      ctx.ellipse(m.x, m.y, 4 + (1 - k) * 12, (4 + (1 - k) * 12) * 0.75, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (let i = markers.length - 1; i >= 0; i--) if (markers[i].t <= 0) markers.splice(i, 1);
  }

  /** Carrier: its resting drones ride on its back, one per slot, so the count reads at a glance. */
  private drawDocked(e: Entity, x: number, y: number, color: number): void {
    const h = e.def.hangar!;
    const drone = DEFS[h.unit];
    if (!drone?.sprite) return;
    const team = teamHex(color);
    const rr = e.r * 0.62;
    for (let i = 0; i < e.docked; i++) {
      const a = e.angle + Math.PI + ((i - (h.max - 1) / 2) / h.max) * Math.PI * 1.4;
      drawSprite(this.ctx, drone.sprite, { x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr, radius: e.r * 0.3, facing: a, team, anim: 'idle', time: this.time + i * 0.3 });
    }
  }

  private drawProjectiles(g: Game, alpha: number, air: boolean, team: number): void {
    this.shots.prune(g.projectiles);
    for (const pr of g.projectiles) {
      if (!pr.alive && pr.age === 0) continue;
      if (pr.air !== air) continue;
      const x = pr.px + (pr.x - pr.px) * alpha;
      const y = pr.py + (pr.y - pr.py) * alpha;
      if (!this.seesPoint(g, team, x, y)) continue;
      const src = g.byId.get(pr.src);
      this.shots.draw(this.ctx, pr, x, y, src?.isBuilding ? src.th * TILE * 0.35 : chest(src), this.time, this.fx);
    }
  }

  private seesPoint(g: Game, team: number, x: number, y: number): boolean {
    return team < 0 || g.vision.visibleAt(team, x, y);
  }

  private areaSeen(a: AreaEffect, team: number, g: Game): boolean {
    if (a.owner < 0) return false;
    if (team < 0 || a.team === team) return true;
    return a.kind !== 'reveal' && this.seesPoint(g, team, a.x, a.y);
  }

  private drawFog(g: Game, team: number): void {
    const v = g.vision;
    if (this.fogVer !== v.version || this.fogTeam !== team) {
      this.fogVer = v.version;
      this.fogTeam = team;
      const fctx = this.fogCanvas.getContext('2d')!;
      const img = fctx.createImageData(v.w, v.h);
      const vis = v.vis[team];
      const exp = v.explored[team];
      for (let i = 0; i < vis.length; i++) {
        const o = i * 4;
        img.data[o] = 0;
        img.data[o + 1] = 0;
        img.data[o + 2] = 0;
        img.data[o + 3] = vis[i] ? 0 : exp[i] ? 125 : 235;
      }
      fctx.putImageData(img, 0, 0);
    }
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.fogCanvas, 0, 0, v.w * TILE, v.h * TILE);
  }
}

const BONES: Fx = { matter: 'bones', color: '#e6dcc4' };
const DUSK = 12 * TICK_RATE;
/** 0 by day, 1 by night, with a soft dusk and dawn. */
export function darkness(g: Game): number {
  if (!g.map.nights) return 0;
  const t = g.tick % (2 * HALF_DAY);
  if (t < HALF_DAY) return g.tick < HALF_DAY ? 0 : Math.max(0, 1 - t / DUSK);
  return Math.min(1, (t - HALF_DAY) / DUSK);
}

function mineralStage(e: Entity): number {
  return e.amount > 1000 ? 0 : e.amount > 500 ? 1 : 2;
}
