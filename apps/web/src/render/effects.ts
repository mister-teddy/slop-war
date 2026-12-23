// Visual effects driven by simulation events. What a hit, a cast or a death throws comes from
// the content's `Fx`; how that matter looks and moves comes from matter.ts. Purely cosmetic.

import { drawSprite, pose } from '@slopwar/render';
import type { Fx, Sprite as SpriteData } from '@slopwar/api';
import { BEACON, TILE, teamColors } from '@slopwar/engine/constants.ts';
import type { Entity } from '@slopwar/engine/entity.ts';
import type { Game } from '@slopwar/engine/game.ts';
import { F_WATER, type GameMap } from '@slopwar/engine/map/gamemap.ts';
import type { GameEvent } from '@slopwar/engine/types.ts';
import { ABILITY_DEFS, DEFS, mechanicsOf, raceFxOf } from '@slopwar/engine/data/index.ts';
import { STUFF, bit, flare, glow, mark, shard, sign, slash, type Mark, type Stamp } from './matter.ts';
import { hash2, hex, rgb } from './noise.ts';

interface Particle {
  img: Stamp;
  x: number;
  y: number;
  /** height above the ground, px */
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  drag: number;
  rot: number;
  spin: number;
  sway: number;
  phase: number;
  life: number;
  max: number;
  size: number;
  grow: number;
  a: number;
  lit: boolean;
  aim: boolean;
  bounce: number;
  air: boolean;
}

interface Ring {
  x: number;
  y: number;
  r0: number;
  r1: number;
  life: number;
  max: number;
  color: string;
  width: number;
  air: boolean;
}

interface Beam {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  core: string;
  glow: string;
  width: number;
  life: number;
  max: number;
  /** lightning: redrawn along a new broken line many times a second */
  jag: boolean;
  seed: number;
  air: boolean;
}

/** A shape sweeping over the ground: the arc of a swing. */
interface Sweep {
  img: Stamp;
  x: number;
  y: number;
  ang: number;
  size: number;
  life: number;
  max: number;
  air: boolean;
}

interface Decal {
  img: Stamp;
  x: number;
  y: number;
  r: number;
  life: number;
  max: number;
  a: number;
}

/** "+12" rising over a plundered building or a slain creep. */
interface Gain {
  x: number;
  y: number;
  amount: number;
  life: number;
  max: number;
}

interface DyingSprite {
  sprite: SpriteData;
  x: number;
  y: number;
  r: number;
  facing: number;
  team: string;
  age: number;
  max: number;
  air: boolean;
}

interface Throw {
  /** heading in radians; all around if omitted */
  dir?: number;
  /** half angle around `dir` */
  spread?: number;
  speed?: number;
  up?: number;
  size?: number;
  life?: number;
  z?: number;
  /** starts this far out */
  from?: number;
  air?: boolean;
}

/** All that effects ask of a game, so that a preview can play them without one. */
export type Scene = Pick<Game, 'get' | 'byId' | 'players'>;

const MAX_PARTICLES = 1600;
const TAU = Math.PI * 2;
const EMBERS: Fx = { matter: 'embers', color: '#ff9a3c', glow: '#ff5a1e' };
const SPARKS: Fx = { matter: 'sparks', color: '#ffd98a', glow: '#ff9a3c' };
const SMOKE: Fx = { matter: 'dust', color: '#3a3430' };
const DIRT: Fx = { matter: 'dust', color: '#9a8a72' };
const HEAL = '#7bff96';
const LEVEL: Fx = { matter: 'stars', color: '#fff2b0', glow: '#ffcf4a' };
const rand = (a: number, b: number): number => a + Math.random() * (b - a);
/** How high above its shadow a unit is hit and shoots from. */
export const chest = (e: Entity | undefined): number => (!e || e.isBuilding || e.isResource ? 0 : e.r * 0.55);

export class Effects {
  private parts: Particle[] = [];
  private rings: Ring[] = [];
  private beams: Beam[] = [];
  private sweeps: Sweep[] = [];
  private decals: Decal[] = [];
  private dying: DyingSprite[] = [];
  private gains: Gain[] = [];
  private later: { t: number; run: () => void }[] = [];
  private quakes: { x: number; y: number; power: number; life: number; max: number }[] = [];
  /** id -> seconds of white hit-flash remaining */
  flash = new Map<number, number>();
  private shieldHits: { x: number; y: number; r: number; life: number; ang: number }[] = [];
  lowFx = false;
  /** Marks need ground to stay on. */
  map: GameMap | null = null;
  private time = 0;

  // ------------------------------------------------------------------ building blocks

  add(p: Partial<Particle> & { img: Stamp; x: number; y: number }): void {
    if (this.parts.length >= MAX_PARTICLES) return;
    const life = p.life ?? 0.4;
    this.parts.push({
      z: 0, vx: 0, vy: 0, vz: 0, gravity: 0, drag: 1, rot: 0, spin: 0, sway: 0, phase: Math.random() * TAU, size: 3, grow: 0, a: 1,
      lit: false, aim: false, bounce: 0, air: false, ...p, life, max: life,
    });
  }

  /** Throw `n` pieces of an effect's matter. */
  spray(fx: Fx, x: number, y: number, n: number, o: Throw = {}): void {
    const s = STUFF[fx.matter];
    const img = bit(fx);
    if (this.lowFx) n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const a = o.dir === undefined ? Math.random() * TAU : o.dir + rand(-1, 1) * (o.spread ?? 0.5);
      const v = s.speed * (o.speed ?? 1) * rand(0.35, 1);
      const from = o.from ? o.from * Math.sqrt(Math.random()) : 0;
      this.add({
        img, x: x + Math.cos(a) * from, y: y + Math.sin(a) * from * 0.8, z: o.z ?? 0,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, vz: s.up * (o.up ?? 1) * rand(0.5, 1.2),
        gravity: s.gravity, drag: s.drag, rot: Math.random() * TAU, spin: s.spin * rand(-1, 1), sway: s.sway, bounce: s.bounce ?? 0,
        size: s.size * (o.size ?? 1) * rand(0.7, 1.2), grow: s.grow ?? 0, life: s.life * (o.life ?? 1) * rand(0.65, 1.15),
        lit: !!s.lit, aim: !!s.aim, air: !!o.air,
      });
    }
  }

  light(color: string, x: number, y: number, size: number, life: number, air = false, grow = 0): void {
    this.add({ img: flare(color), x, y, size, life, lit: true, air, grow });
  }

  ring(color: string, x: number, y: number, r0: number, r1: number, life: number, width = 2.5, air = false): void {
    this.rings.push({ x, y, r0, r1, life, max: life, color, width, air });
  }

  decal(kind: Mark, fx: Fx, x: number, y: number, r: number, life = 20): void {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    if (this.map?.inBounds(tx, ty) && this.map.flags[this.map.idx(tx, ty)]! & F_WATER) return;
    if (this.decals.length > 180) this.decals.shift();
    this.decals.push({ img: mark(kind, fx, Math.floor(x + y * 3)), x, y, r, life, max: life, a: kind === 'litter' ? 0.9 : 0.75 });
  }

  quake(x: number, y: number, power: number): void {
    if (power < 0.6) return;
    this.quakes.push({ x, y, power: Math.min(7, power), life: 0.38, max: 0.38 });
  }

  /** Camera offset in CSS px for a view centred on (cx, cy), `reach` px wide. */
  shake(cx: number, cy: number, reach: number): [number, number] {
    let p = 0;
    for (const q of this.quakes) p += q.power * (q.life / q.max) ** 2 * Math.max(0, 1 - Math.hypot(q.x - cx, q.y - cy) / reach);
    p = Math.min(8, p);
    return [Math.sin(this.time * 71) * p, Math.cos(this.time * 57) * p * 0.8];
  }

  /** Something bursts over radius `r`, the way its matter does. */
  boom(fx: Fx, x: number, y: number, r: number, air = false, marks = true): void {
    const s = STUFF[fx.matter];
    const light = fx.glow ?? fx.color;
    const n = Math.round(Math.min(20, 5 + r / 5));
    const big = Math.min(2, 0.75 + r / 70);
    this.light(light, x, y, r * 0.8 + 8, 0.22, air, r);
    switch (s.family) {
      case 'hot':
        this.ring(light, x, y, r * 0.25, r * 1.05, 0.3, 3, air);
        this.spray({ matter: 'embers', color: '#ffc25a', glow: light }, x, y, n, { size: 2.6 * big, life: 0.5, speed: big, air });
        this.spray(fx, x, y, n, { speed: big, size: big, air });
        this.spray(SMOKE, x, y, Math.ceil(n / 2.5), { size: big, speed: 0.6, life: 1.8, z: 4, air });
        break;
      case 'cold':
        this.ring('#e6f6ff', x, y, r * 0.2, r, 0.35, 3, air);
        this.spray({ matter: 'mist', color: '#dff1ff' }, x, y, Math.ceil(n / 2), { size: big, from: r * 0.4, air });
        this.spray(fx, x, y, n * 1.4, { speed: 1.3 * big, size: big, air });
        break;
      case 'wet':
        this.spray(fx, x, y, n * 1.3, { speed: 1.15 * big, up: 1.15, size: big, air });
        this.ring(fx.color, x, y, r * 0.3, r * 0.95, 0.24, 4, air);
        break;
      case 'arcane':
        this.ring(light, x, y, r * 0.15, r, 0.42, 2.5, air);
        this.ring(fx.color, x, y, r * 0.05, r * 0.7, 0.5, 1.6, air);
        this.spray(fx, x, y, n, { speed: 1.2 * big, size: big, from: r * 0.3, air });
        break;
      case 'solid':
        this.ring('#cbb89a', x, y, r * 0.3, r, 0.26, 2, air);
        this.spray(DIRT, x, y, Math.ceil(n * 0.7), { size: big, speed: 1.5 * big, from: r * 0.3, air });
        this.spray(fx, x, y, n, { speed: 1.2 * big, up: 1.2, size: big, air });
        break;
      case 'light':
        this.ring(light, x, y, r * 0.3, r, 0.3, 2, air);
        this.spray(fx, x, y, n * 1.4, { speed: 1.4 * big, size: big, from: r * 0.3, air });
        break;
    }
    if (marks && s.mark && !air) this.decal(s.mark, fx, x, y, r * 0.7 + 5);
  }

  /** A column of light with matter rising in it: something arrives or leaves. */
  private column(fx: Fx, x: number, y: number, r: number, air = false): void {
    const c = fx.glow ?? fx.color;
    this.light(c, x, y, r * 1.8, 0.35, air);
    for (let i = 0; i < 5; i++) this.add({ img: glow(c), x: x + rand(-r, r) * 0.6, y, z: rand(0, r), vz: rand(60, 130), size: r * 0.45, life: rand(0.25, 0.5), lit: true, air });
    this.ring(c, x, y, r * 1.5, r * 0.4, 0.35, 2, air);
    this.spray(fx, x, y, 7, { speed: 0.6, up: 1.6, from: r * 0.8, air });
  }

  /** Matter pours along a cone out to `r`. */
  private breath(fx: Fx, x: number, y: number, ang: number, half: number, r: number, air: boolean): void {
    const s = STUFF[fx.matter];
    const life = 0.42;
    const img = bit(fx);
    const n = Math.round(Math.min(34, 10 + r * half * 0.25) / (this.lowFx ? 2 : 1));
    for (let i = 0; i < n; i++) {
      const a = ang + rand(-half, half);
      const v = (r / life) * rand(0.55, 1.05);
      this.add({
        img, x, y, z: 3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rand(-4, 14), drag: 0.985, rot: Math.random() * TAU, spin: s.spin, sway: s.sway * 0.4,
        size: s.size * rand(0.8, 1.5), grow: 7, life: life * rand(0.7, 1.05), lit: !!s.lit, aim: !!s.aim, air,
      });
      if (i % 3 === 0) this.add({ img: glow(fx.glow ?? fx.color), x, y, z: 3, vx: Math.cos(a) * v * 0.9, vy: Math.sin(a) * v * 0.9, size: 5, grow: r * 0.35, life: life * 0.8, a: 0.55, lit: true, air });
    }
  }

  private bolt(fx: Fx, x0: number, y0: number, x1: number, y1: number, width: number, life: number, air: boolean): void {
    const jag = fx.matter === 'lightning';
    this.beams.push({ x0, y0, x1, y1, core: jag ? '#ffffff' : rgb(hex(fx.color)), glow: fx.glow ?? fx.color, width, life, max: life, jag, seed: Math.floor(Math.random() * 999), air });
  }

  // ------------------------------------------------------------------ events

  onEvents(events: GameEvent[], g: Scene): void {
    for (const ev of events) this.onEvent(ev, g);
  }

  private onEvent(ev: GameEvent, g: Scene): void {
    switch (ev.k) {
      case 'fire': {
        const { w } = ev;
        const src = g.get(ev.id);
        const r = src?.r ?? 8;
        const ang = Math.atan2(ev.ty - ev.y, ev.tx - ev.x);
        const air = !!src?.air;
        const mx = ev.x + Math.cos(ang) * r * 0.9;
        const my = ev.y + Math.sin(ang) * r * 0.9 - chest(src);
        const light = w.fx.glow ?? w.fx.color;
        if (w.cone) {
          const reach = Math.hypot(ev.tx - ev.x, ev.ty - ev.y);
          if (w.melee || w.range <= 2) {
            this.sweeps.push({ img: slash(light), x: ev.x, y: ev.y - chest(src), ang, size: reach, life: 0.2, max: 0.2, air });
            this.spray(w.fx, ev.x + Math.cos(ang) * reach * 0.7, ev.y + Math.sin(ang) * reach * 0.7, 6, { dir: ang, spread: w.cone.halfRad, z: 5, air });
          } else this.breath(w.fx, mx, my, ang, w.cone.halfRad, reach, air);
          break;
        }
        if (w.line) {
          this.erupt(w.fx, ev.x, ev.y, ev.tx, ev.ty, air);
          break;
        }
        if (w.melee) break;
        this.light(light, mx, my, 5 + Math.min(12, w.dmg * 0.22), 0.09, air);
        if (w.proj) {
          this.spray(w.fx, mx, my, 2, { dir: ang, spread: 0.6, speed: 0.6, size: 0.7, life: 0.5, air });
          if (w.proj === 'shell' || w.proj === 'stone') this.spray(SMOKE, mx, my, 3, { dir: ang, spread: 0.5, size: 0.7, speed: 0.7, air });
          break;
        }
        const t = g.get(ev.tid);
        const s = STUFF[w.fx.matter];
        const heavy = Math.min(3, 1 + w.dmg / 30);
        const ty = ev.ty - chest(t);
        if (s.family === 'arcane' || s.family === 'cold') this.bolt(w.fx, mx, my, ev.tx, ty, 1.5 * heavy, w.fx.matter === 'lightning' ? 0.2 : 0.14, air || ev.air);
        else this.bolt(w.fx, mx, my, ev.tx + rand(-3, 3), ty + rand(-3, 3), 0.9 * heavy, 0.07, air || ev.air);
        break;
      }
      case 'beam': {
        const src = g.get(ev.id);
        const z = chest(src);
        this.bolt(ev.fx, ev.x, ev.y - z, ev.tx, ev.ty - z * 0.6, Math.max(2, ev.r * 0.55), ev.r ? 0.34 : 0.22, ev.air);
        if (!ev.r) break;
        const n = Math.ceil(Math.hypot(ev.tx - ev.x, ev.ty - ev.y) / 16);
        for (let i = 1; i <= n; i++) this.spray(ev.fx, ev.x + ((ev.tx - ev.x) * i) / n, ev.y + ((ev.ty - ev.y) * i) / n, 2, { speed: 0.6, from: ev.r });
        this.light(ev.fx.glow ?? ev.fx.color, ev.tx, ev.ty, ev.r * 2 + 8, 0.25);
        break;
      }
      case 'hit': {
        const t = g.get(ev.tid);
        const src = g.byId.get(ev.id);
        const air = !!t?.air;
        const dir = src ? Math.atan2(ev.y - src.y, ev.x - src.x) : undefined;
        const y = ev.y - chest(t);
        const force = Math.min(1.7, 0.75 + ev.dmg / 45);
        if (t) this.flash.set(t.id, 0.08);
        if (ev.back && t) {
          this.spray({ matter: 'stars', color: '#fff3c4', glow: '#ff5a3c' }, ev.x, y, 6, { ...(dir !== undefined && { dir, spread: 1.4 }), size: 1.1, speed: 1.8, life: 0.5, air });
          this.ring('#ff5a3c', ev.x, y, t.r * 0.4, t.r * 1.5, 0.22, 3);
        }
        if (ev.shield && t) {
          this.shieldHits.push({ x: t.x, y, r: t.isBuilding ? Math.max(t.tw, t.th) * 18 : t.r + 5, life: 0.3, ang: (dir ?? 0) + Math.PI });
        }
        if (ev.w?.splash) break;
        if (ev.w?.melee && !ev.w.cone && dir !== undefined) {
          this.sweeps.push({ img: slash(ev.fx.glow ?? ev.fx.color), x: ev.x - Math.cos(dir) * 3, y: y - Math.sin(dir) * 3, ang: dir + rand(-0.4, 0.4), size: 8 + (src?.r ?? 8) * 0.6, life: 0.15, max: 0.15, air });
        }
        this.light(ev.fx.glow ?? ev.fx.color, ev.x, y, 4 * force, 0.08, air);
        this.spray(ev.fx, ev.x, y, 1 + Math.min(7, ev.dmg / 8), { ...(dir !== undefined && { dir, spread: 0.9 }), size: force * 0.75, speed: force * 1.1, life: 0.6, air });
        if (ev.dmg > 60) this.quake(ev.x, ev.y, ev.dmg / 60);
        break;
      }
      case 'splash':
        this.boom(ev.w.fx, ev.x, ev.y, ev.r);
        this.quake(ev.x, ev.y, (ev.r / 40) * Math.min(3, ev.w.dmg / 25));
        break;
      case 'death':
        this.onDeath(ev, g);
        break;
      case 'level': {
        const e = g.byId.get(ev.id);
        const r = e?.r ?? 14;
        this.column(LEVEL, ev.x, ev.y, r * 1.6, e?.air);
        this.ring(LEVEL.glow!, ev.x, ev.y, r, r * 5, 0.7, 4);
        break;
      }
      case 'loot':
        this.gains.push({ x: ev.x, y: ev.y, amount: ev.amount, life: 1.2, max: 1.2 });
        this.spray({ matter: 'stars', color: '#9fe6ff', glow: '#4fb4e0' }, ev.x, ev.y, 5, { up: 1.3 });
        break;
      case 'beacon': {
        const color = teamColors(g.players[ev.owner]!.color).light as Fx['color'];
        this.column({ matter: 'stars', color, glow: color }, ev.x, ev.y, 26);
        this.ring(color, ev.x, ev.y, 20, BEACON.reach * TILE * 1.3, 0.8, 6);
        break;
      }
      case 'root':
        this.spray(DIRT, ev.x, ev.y, 22, { from: ev.r, size: 1.8, speed: 1.6, up: ev.up ? 1.6 : 0.9, life: 1.6 });
        this.ring('#cbb89a', ev.x, ev.y, ev.r * (ev.up ? 0.5 : 1.6), ev.r * (ev.up ? 1.7 : 0.8), 0.45, 4);
        this.decal('crack', DIRT, ev.x, ev.y, ev.r * 1.1, 30);
        this.quake(ev.x, ev.y, 4);
        break;
      case 'blink': {
        const fx = raceFxOf(g.byId.get(ev.id)?.def.race).cast;
        const r = g.byId.get(ev.id)?.r ?? 10;
        this.column(fx, ev.x0, ev.y0, r);
        this.column(fx, ev.x1, ev.y1, r);
        this.bolt(fx, ev.x0, ev.y0, ev.x1, ev.y1, 2.5, 0.22, false);
        break;
      }
      case 'heal': {
        const t = g.get(ev.tid);
        const y = ev.ty - chest(t);
        if (ev.id !== ev.tid) this.bolt({ matter: 'stars', color: '#c8ffd2', glow: HEAL }, ev.x, ev.y - chest(g.get(ev.id)), ev.tx, y, 1.4, 0.22, !!t?.air);
        const r = t?.r ?? 8;
        for (let i = 0; i < 2; i++) this.add({ img: sign('heal'), x: ev.tx + rand(-r, r) * 0.8, y: y + rand(-2, 4), vz: rand(22, 38), size: 3, life: 0.65, air: !!t?.air });
        break;
      }
      case 'spark':
        this.spray(SPARKS, ev.x, ev.y, 3, { size: 0.7 });
        break;
      case 'built': {
        const e = g.get(ev.id);
        if (!e) break;
        const fx = raceFxOf(e.def.race).cast;
        this.ring(fx.glow ?? fx.color, e.x, e.y, e.r * 0.8, e.r * 1.9, 0.5, 3);
        this.spray(DIRT, e.x, e.y, 8, { from: e.r, size: 1.2 });
        this.spray(fx, e.x, e.y, 10, { from: e.r, up: 1.5 });
        break;
      }
      case 'placed': {
        const def = DEFS[ev.def];
        const fx = raceFxOf(def?.race);
        const b = mechanicsOf(def?.race)?.build;
        if (b === 'summon') this.column(fx.cast, ev.x, ev.y, 26);
        else if (b === 'morph') this.boom(fx.ground, ev.x, ev.y, 30, false, false);
        else this.spray(DIRT, ev.x, ev.y, 9, { from: 24 });
        break;
      }
      case 'trained': {
        const def = DEFS[ev.def];
        const m = mechanicsOf(def?.race);
        const fx = raceFxOf(def?.race);
        const r = def?.radius ?? 10;
        if (m?.build === 'summon') this.column(fx.cast, ev.x, ev.y, r, !!def?.air);
        else if (m?.production === 'eggs') this.spray(fx.ground, ev.x, ev.y, 8, { size: 0.9 });
        else this.spray(DIRT, ev.x, ev.y, 4, { size: 0.7 });
        break;
      }
      case 'ability': {
        const ab = ABILITY_DEFS[ev.ab];
        const e = g.get(ev.id);
        if (!ab || !e) break;
        const light = ab.fx.glow ?? ab.fx.color;
        const y = e.y - chest(e);
        this.ring(light, e.x, y, e.r * 2.4, e.r * 0.5, 0.24, 2, e.air);
        this.light(light, e.x, y, e.r * 1.5, 0.26, e.air);
        this.spray(ab.fx, e.x, y, 5, { from: e.r, up: 1.5, speed: 0.6, size: 0.9, air: e.air });
        break;
      }
      case 'effect':
        this.onEffect(ev, g);
        break;
    }
  }

  /** Something breaks out of the ground along a line, one spot after the next. */
  private erupt(fx: Fx, x0: number, y0: number, x1: number, y1: number, air: boolean): void {
    if (STUFF[fx.matter].family === 'arcane') {
      this.bolt(fx, x0, y0, x1, y1, 4, 0.25, air);
      return;
    }
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 18);
    for (let i = 1; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      this.later.push({
        t: i * 0.028,
        run: () => {
          this.spray(fx, x, y, 3, { speed: 0.5, up: 1.5, size: 1.1, air });
          if (!air) this.spray(DIRT, x, y, 1, { size: 0.7 });
        },
      });
    }
  }

  private onEffect(ev: Extract<GameEvent, { k: 'effect' }>, g: Scene): void {
    const { fx } = ev;
    const light = fx.glow ?? fx.color;
    const t = g.get(ev.tid);
    const air = !!t?.air;
    const y = ev.y - chest(t);
    switch (ev.kind) {
      case 'area':
        if (ev.harm) {
          this.boom(fx, ev.x, ev.y, ev.r);
          this.quake(ev.x, ev.y, ev.r / 45);
        } else {
          this.ring(light, ev.x, ev.y, ev.r * 0.2, ev.r, 0.5, 3);
          this.light(light, ev.x, ev.y, ev.r * 0.8, 0.4);
          this.spray(fx, ev.x, ev.y, 8 + ev.r / 8, { from: ev.r * 0.9, speed: 0.25, up: 1.6 });
        }
        break;
      case 'cone':
        if (ev.cone) this.breath(fx, ev.x, ev.y, ev.cone.ang, ev.cone.half, ev.r, false);
        break;
      case 'barrier':
        this.ring('#bfeaff', ev.x, y, ev.r * 2.2, ev.r + 4, 0.3, 2.5, air);
        this.light('#7fd0ff', ev.x, y, ev.r * 1.8, 0.3, air);
        break;
      case 'status':
        this.spray(fx, ev.x, y, 4, { from: ev.r, speed: 0.35, up: ev.harm ? 0.4 : 1.4, size: 0.8, air });
        break;
      case 'dispel':
        this.ring('#eef6ff', ev.x, y, ev.r * 2.6, ev.r * 0.4, 0.4, 3, air);
        this.spray({ matter: 'stars', color: '#ffffff', glow: '#cfe4ff' }, ev.x, y, 7, { from: ev.r, up: 1.5, speed: 0.5, air });
        break;
      case 'summon':
        this.column(fx, ev.x, ev.y, ev.r * 0.5);
        break;
      case 'pull':
      case 'push':
        this.spray(DIRT, ev.x, ev.y, 5, { size: 0.8, air });
        this.spray(fx, ev.x, y, 5, { speed: 1.2, air });
        break;
      case 'reveal':
        this.ring(light, ev.x, ev.y, 10, ev.r, 0.9, 2);
        break;
      case 'zone':
        this.ring(light, ev.x, ev.y, ev.r * 0.3, ev.r, 0.4, 3);
        this.spray(fx, ev.x, ev.y, 12, { from: ev.r * 0.8 });
        break;
      case 'wall':
        this.spray(DIRT, ev.x, ev.y, 8, { from: ev.r });
        this.spray(fx, ev.x, ev.y, 10, { from: ev.r, up: 1.4 });
        break;
    }
  }

  private onDeath(ev: Extract<GameEvent, { k: 'death' }>, g: Scene): void {
    const def = DEFS[ev.def];
    if (!def) return;
    const ent = g.byId.get(ev.id);
    const fall = def.sprite && pose(def.sprite, ev.building ? 0 : ent?.angle).drawing.anim?.death;
    if (def.sprite && fall?.length) {
      this.dying.push({
        sprite: def.sprite, x: ev.x, y: ev.y, r: ev.r, facing: ev.building ? 0 : (ent?.angle ?? 0),
        team: teamColors(g.players[ev.owner]?.color ?? -1).main,
        age: 0, max: Math.max(0.25, ...fall.map((tr) => tr.period)), air: ev.air,
      });
    }
    const fx = raceFxOf(def.race).death;
    if (def.kind === 'mineral' || def.kind === 'geyser') {
      this.spray({ matter: 'stars', color: '#9fe6ff', glow: '#4fb4e0' }, ev.x, ev.y, 10, { from: 12 });
      return;
    }
    this.fall(fx, def.attrs.includes('mech'), ev, chest(ent));
  }

  /** What flies off a unit or building as it goes down. */
  fall(fx: Fx, mech: boolean, ev: Pick<Extract<GameEvent, { k: 'death' }>, 'x' | 'y' | 'r' | 'air' | 'building'>, height: number): void {
    const s = Math.min(2.2, Math.max(0.8, ev.r / 12));
    if (ev.building) {
      const n = Math.max(3, Math.round(ev.r / 11));
      for (let i = 0; i < n; i++) {
        const x = ev.x + rand(-0.8, 0.8) * ev.r;
        const y = ev.y + rand(-0.8, 0.8) * ev.r;
        this.later.push({
          t: (i / n) * 0.75,
          run: () => {
            this.boom(mech ? EMBERS : fx, x, y, ev.r * 0.45, false, i % 2 === 0);
            this.spray(DIRT, x, y, 6, { size: 1.6, speed: 1.3, life: 1.6 });
            this.quake(x, y, 1.8);
          },
        });
      }
      this.later.push({
        t: 0.8,
        run: () => {
          this.ring('#e8d9bd', ev.x, ev.y, ev.r * 0.4, ev.r * 2, 0.5, 4);
          this.spray(DIRT, ev.x, ev.y, 18, { from: ev.r, size: 2, speed: 1.8, life: 2 });
          this.spray(fx, ev.x, ev.y, 18, { from: ev.r, speed: 1.4, up: 1.4, size: 1.3 });
          this.decal(mech ? 'scorch' : (STUFF[fx.matter].mark ?? 'crack'), fx, ev.x, ev.y, ev.r * 1.1, 40);
          this.quake(ev.x, ev.y, 5);
        },
      });
      return;
    }
    if (mech) this.boom(EMBERS, ev.x, ev.y - height, ev.r * 1.5, ev.air, true);
    this.spray(fx, ev.x, ev.y, 6 + ev.r * 0.6, { from: ev.r * 0.5, size: s, speed: s, up: 1.1, z: ev.air ? 0 : ev.r * 0.4, air: ev.air });
    const m = STUFF[fx.matter].mark;
    if (m && !ev.air) this.decal(m, fx, ev.x, ev.y, 6 + ev.r * 0.8, 18);
    if (ev.r > 14) this.quake(ev.x, ev.y, ev.r / 9);
  }

  /** A burning (or bleeding) building; `rate` pieces per second. */
  wound(e: Entity, dt: number, rate: number): void {
    if (Math.random() > rate * dt) return;
    const x = e.x + rand(-0.35, 0.35) * (e.x1 - e.x0);
    const y = e.y + rand(-0.35, 0.35) * (e.y1 - e.y0);
    if (mechanicsOf(e.def.race)?.sustain !== 'repair') {
      this.spray(raceFxOf(e.def.race).death, x, y, 1, { up: 0.8, z: 8 });
      return;
    }
    this.spray(EMBERS, x, y, 2, { size: 2.2, speed: 0.3, z: 6 });
    this.spray(SMOKE, x, y, 1, { size: 1.1, speed: 0.3, up: 3, life: 2.2, z: 12 });
  }

  // ------------------------------------------------------------------ time

  update(dt: number): void {
    this.time += dt;
    const due = this.later;
    this.later = [];
    for (const l of due) {
      l.t -= dt;
      if (l.t <= 0) l.run();
      else this.later.push(l);
    }
    const parts = this.parts;
    let w = 0;
    for (const p of parts) {
      p.life -= dt;
      if (p.life <= 0) continue;
      const d = Math.pow(p.drag, dt * 60);
      p.vx *= d;
      p.vy *= d;
      p.x += (p.vx + (p.sway ? Math.sin(this.time * 3.2 + p.phase) * p.sway : 0)) * dt;
      p.y += p.vy * dt;
      p.vz -= p.gravity * dt;
      p.z += p.vz * dt;
      if (p.z < 0 && p.gravity > 0 && !p.air) {
        p.z = 0;
        if (p.bounce && p.vz < -25) p.vz *= -p.bounce;
        else {
          p.vx = p.vy = p.vz = 0;
          p.spin = p.sway = 0;
        }
      }
      p.rot += p.spin * dt;
      p.size += p.grow * dt;
      parts[w++] = p;
    }
    parts.length = w;
    const age = <T extends { life: number }>(list: T[]): void => {
      let n = 0;
      for (const x of list) {
        x.life -= dt;
        if (x.life > 0) list[n++] = x;
      }
      list.length = n;
    };
    age(this.rings);
    age(this.beams);
    age(this.sweeps);
    age(this.decals);
    age(this.quakes);
    age(this.gains);
    age(this.shieldHits);
    for (const [id, t] of this.flash) {
      if (t - dt <= 0) this.flash.delete(id);
      else this.flash.set(id, t - dt);
    }
    for (const y of this.dying) y.age += dt;
    this.dying = this.dying.filter((y) => y.age < y.max);
  }

  // ------------------------------------------------------------------ drawing

  drawDecals(ctx: CanvasRenderingContext2D): void {
    for (const d of this.decals) {
      ctx.globalAlpha = d.a * Math.min(1, d.life / (d.max * 0.35));
      ctx.drawImage(d.img, d.x - d.r, d.y - d.r * 0.8, d.r * 2, d.r * 1.6);
    }
    ctx.globalAlpha = 1;
  }

  drawGains(ctx: CanvasRenderingContext2D): void {
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(4,16,24,0.85)';
    for (const t of this.gains) {
      const k = t.life / t.max;
      const y = t.y - 18 - (1 - k * k) * 26;
      ctx.globalAlpha = Math.min(1, k * 2.5);
      ctx.drawImage(shard('#7fe3ff'), t.x - 20, y - 13, 16, 16);
      ctx.strokeText(`+${t.amount}`, t.x - 4, y);
      ctx.fillStyle = '#d5f7ff';
      ctx.fillText(`+${t.amount}`, t.x - 4, y);
    }
    ctx.globalAlpha = 1;
  }

  /** Draw one layer (ground or air). */
  draw(ctx: CanvasRenderingContext2D, air: boolean): void {
    for (const d of this.dying) {
      if (d.air !== air) continue;
      drawSprite(ctx, d.sprite, { x: d.x, y: d.y, radius: d.r, facing: d.facing, team: d.team, anim: 'death', time: d.age, alpha: Math.min(1, (1 - d.age / d.max) * 2.5) });
    }
    const m = ctx.getTransform();
    // height stays upright on ground seen at an angle, where m.d is less than m.a
    const place = (x: number, y: number, z: number, rot: number, sx: number, sy = sx): void => {
      const c = Math.cos(rot) * m.a;
      const s = Math.sin(rot) * m.a;
      ctx.setTransform(c * sx, s * sx, -s * sy, c * sy, m.e + x * m.a, m.f + y * m.d - z * m.a);
    };
    const stampAll = (lit: boolean): void => {
      for (const p of this.parts) {
        if (p.air !== air || p.lit !== lit) continue;
        const t = p.life / p.max;
        ctx.globalAlpha = p.a * Math.min(1, t * 2.4);
        if (p.aim) place(p.x, p.y, p.z, Math.atan2(p.vy - p.vz, p.vx), p.size, p.size * 0.8);
        else place(p.x, p.y, p.z, p.rot, p.size);
        ctx.drawImage(p.img, -1, -1, 2, 2);
      }
    };
    stampAll(false);
    ctx.setTransform(m);
    ctx.globalCompositeOperation = 'lighter';
    for (const s of this.sweeps) {
      if (s.air !== air) continue;
      const t = s.life / s.max;
      ctx.globalAlpha = Math.min(0.8, t * 1.3);
      place(s.x, s.y, 0, s.ang - 0.5 + (1 - t) * 0.9, s.size * (1.15 - t * 0.25));
      ctx.drawImage(s.img, -1, -1, 2, 2);
    }
    stampAll(true);
    ctx.setTransform(m);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const b of this.beams) {
      if (b.air !== air) continue;
      const t = b.life / b.max;
      ctx.beginPath();
      ctx.moveTo(b.x0, b.y0);
      if (b.jag) {
        const seed = b.seed + Math.floor(b.life * 26);
        const len = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) || 1;
        const n = Math.max(3, Math.round(len / 14));
        for (let i = 1; i < n; i++) {
          const off = (hash2(i, seed, 5) - 0.5) * Math.min(20, len * 0.22);
          ctx.lineTo(b.x0 + ((b.x1 - b.x0) * i) / n - ((b.y1 - b.y0) / len) * off, b.y0 + ((b.y1 - b.y0) * i) / n + ((b.x1 - b.x0) / len) * off);
        }
      }
      ctx.lineTo(b.x1, b.y1);
      ctx.globalAlpha = t * 0.28;
      ctx.strokeStyle = b.glow;
      ctx.lineWidth = b.width * 5;
      ctx.stroke();
      ctx.globalAlpha = t * 0.6;
      ctx.lineWidth = b.width * 2.2;
      ctx.stroke();
      ctx.globalAlpha = t;
      ctx.strokeStyle = b.core;
      ctx.lineWidth = b.width * (0.5 + t * 0.5);
      ctx.stroke();
    }
    for (const r of this.rings) {
      if (r.air !== air) continue;
      const t = r.life / r.max;
      ctx.globalAlpha = t * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width * (0.4 + t * 0.8);
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r1 + (r.r0 - r.r1) * t * t, 0, TAU);
      ctx.stroke();
    }
    if (!air) {
      for (const s of this.shieldHits) {
        const t = s.life / 0.3;
        ctx.globalAlpha = t * 0.35;
        ctx.drawImage(glow('#58a8ff'), s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
        ctx.globalAlpha = t * 0.9;
        ctx.strokeStyle = '#a8dcff';
        ctx.lineWidth = 1 + t * 2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * (1.1 - t * 0.1), s.ang - 1, s.ang + 1);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}
