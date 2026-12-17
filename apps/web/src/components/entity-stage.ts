// The preview of a unit or building, shared by the Wiki and the Editor: a unit walks a tile grid at
// its speed, then (like an armed building) shoots a dummy at its weapon range and cooldown, with
// rings, bars and pips drawn to scale from the same numbers the game uses. Whatever was just edited glows.

import type { BuildingDef, Footprint, Sound, UnitDef } from '@slopwar/api';
import { TEAM_COLORS, TILE } from '@slopwar/engine/constants.ts';
import { SIZE_RADIUS } from '@slopwar/engine/data/adapter.ts';
import { drawSprite } from '@slopwar/render';
import type { App } from '../app/app.ts';
import { h } from '../app/ui.ts';
import { icon } from './icon.ts';

export type StageDef = UnitDef | BuildingDef;

const FOOTPRINT_TILES: Record<Footprint, number> = { small: 2, medium: 3, large: 5 };

const WALK = 2;
const DUMMY_HP = 200;
const DUMMY_ARMOR = 1;
const MAX_SHOTS = 6;
const PAUSE = 1.4;

/** The first area radius anywhere in an ability, in tiles. */
const areaOf = (v: unknown): number | null => {
  if (!v || typeof v !== 'object') return null;
  for (const [k, x] of Object.entries(v)) {
    if (k === 'radius' && typeof x === 'number') return x;
    const r = areaOf(x);
    if (r) return r;
  }
  return null;
};

/** What a stage element shows, so an edit to it can light it up. */
export type StageKey = 'hp' | 'shields' | 'armor' | 'speed' | 'sight' | 'size' | 'supply' | 'range' | 'damage' | 'cooldown' | 'splash' | 'abilities';

/** The stage element an edited path belongs to. */
export const stageKeyOf = (path: string): StageKey | null => {
  const [top, , leaf] = path.split('.');
  if (top === 'weapons') return leaf === 'range' || leaf === 'damage' || leaf === 'cooldown' || leaf === 'splash' ? leaf : leaf === 'bonus' || leaf === 'hits' ? 'damage' : null;
  if (top === 'abilities' || top === 'aura' || top === 'field' || top === 'spread') return 'abilities';
  if (top === 'footprint') return 'size';
  if (top === 'cargo') return 'supply';
  const keys: readonly string[] = ['hp', 'shields', 'armor', 'speed', 'sight', 'size', 'supply'];
  return top && keys.includes(top) ? (top as StageKey) : null;
};

function drawStage(ctx: CanvasRenderingContext2D, w: number, h: number, u: StageDef, t: number, team: string, glow: (k: StageKey) => number): void {
  const unit = 'footprint' in u ? null : u;
  const tiles = unit ? (SIZE_RADIUS[unit.size] / TILE) * 2 : FOOTPRINT_TILES[(u as BuildingDef).footprint];
  const walk = unit ? WALK : 0;
  const wp = u.weapons?.[0];
  const range = wp ? Math.max(wp.range, 0.6) : 0;
  const ppt = Math.max(8, Math.min(48, w / (walk + range + tiles / 2 + 1.8), (h * 0.36) / tiles));
  const ground = h * 0.66;
  const r = Math.max(4, (tiles / 2) * ppt);
  /** The art stays readable at any scale; the footprint keeps the true size. */
  const art = Math.max(16, r);
  const x0 = unit ? Math.max(ppt * 0.8, art + 14) : Math.max(art + 14, (w - range * ppt) / 2);
  const stop = x0 + walk * ppt;
  const dx = stop + range * ppt;
  const lit = (k: StageKey, a: number) => Math.min(1, a + glow(k) * 0.8);

  const walkT = unit ? Math.min(6, WALK / Math.max(unit.speed, 0.1)) : 0;
  const bonus = wp?.bonus ? Object.entries(wp.bonus)[0] : undefined;
  const perShot = wp ? Math.max(0.5, wp.damage + (bonus?.[1] ?? 0) - DUMMY_ARMOR) * (wp.hits ?? 1) : 0;
  const shots = wp ? Math.min(MAX_SHOTS, Math.ceil(DUMMY_HP / perShot)) : 0;
  const attackT = wp ? shots * wp.cooldown : 0;
  const loop = walkT + attackT + PAUSE;
  const tm = t % loop;
  const inAttack = wp && tm >= walkT && tm < walkT + attackT;
  const ux = tm < walkT ? x0 + (tm / walkT) * walk * ppt : stop;
  const travel = wp && wp.range > 1 ? (wp.range / Math.max(wp.projectile?.speed ?? 14, 1)) : 0.12;

  // tile grid: speed reads as tiles crossed per second
  ctx.strokeStyle = `rgba(96,168,224,${lit('speed', 0.12)})`;
  ctx.lineWidth = 1;
  for (let x = x0 % ppt; x < w; x += ppt) {
    ctx.beginPath();
    ctx.moveTo(x, ground - ppt * 0.5);
    ctx.lineTo(x, ground + ppt * 0.5);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, ground);
  ctx.lineTo(w, ground);
  ctx.stroke();

  const ring = (rad: number, color: string, dash: number[], width = 1.2) => {
    ctx.save();
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(ux, ground, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  if (unit) ring(unit.sight * ppt, `rgba(160,200,255,${lit('sight', 0.14)})`, [3, 5]);
  if (wp) {
    ring(range * ppt, `rgba(255,190,90,${lit('range', 0.45)})`, [], 1.2 + glow('range') * 2);
    if (wp.minRange) ring(wp.minRange * ppt, 'rgba(255,190,90,0.3)', [2, 3]);
  }

  // dummy: armored when the weapon has a bonus, so the bonus shows in the numbers
  const landed = wp && tm >= walkT ? Math.max(0, Math.min(shots, Math.floor((tm - walkT - travel) / wp.cooldown) + 1)) : 0;
  const dummyHp = Math.max(0, DUMMY_HP - landed * perShot);
  if (wp) {
    const dead = dummyHp <= 0;
    ctx.globalAlpha = dead ? Math.max(0, 1 - (tm - walkT - attackT) * 2) : 1;
    ctx.fillStyle = 'rgba(200,80,80,0.35)';
    ctx.strokeStyle = 'rgba(230,110,110,0.8)';
    ctx.beginPath();
    ctx.arc(dx, ground, ppt * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    bar(ctx, dx - 18, ground - ppt * 0.35 - 10, 36, dummyHp / DUMMY_HP, '#e06060', 0);
    if (bonus) label(ctx, bonus[0], dx, ground + ppt * 0.35 + 12, 'rgba(255,190,90,0.8)');
    ctx.globalAlpha = 1;
  }

  // shots in flight, hits, splash and damage numbers
  if (wp && tm >= walkT) {
    for (let i = 0; i < shots; i++) {
      const fired = walkT + i * wp.cooldown;
      const since = tm - fired;
      if (since < 0) break;
      if (since < travel && wp.range > 1) {
        const f = since / travel;
        ctx.fillStyle = '#ffd27a';
        ctx.beginPath();
        ctx.arc(ux + art + (dx - ux - art) * f, ground - 4, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      const after = since - travel;
      if (after >= 0 && after < 0.7) {
        if (wp.splash) {
          ctx.strokeStyle = `rgba(255,150,60,${lit('splash', 0.7) * (1 - after / 0.7)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(dx, ground, wp.splash.radius * ppt * (0.6 + after), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1 - after / 0.7;
        ctx.font = `700 ${12 + glow('damage') * 6}px ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.fillStyle = bonus ? '#ffbe5a' : '#ffffff';
        ctx.fillText(String(Math.round(perShot * 10) / 10), dx, ground - ppt * 0.35 - 16 - after * 24);
        ctx.globalAlpha = 1;
      }
    }
  }

  // ability, aura or field area, cast in the pause
  const area = unit ? (unit.abilities ? areaOf(Object.values(unit.abilities)[0]) : areaOf(unit.aura)) : (u as BuildingDef).field ?? (u as BuildingDef).spread ?? areaOf((u as BuildingDef).aura);
  if (area && tm >= walkT + attackT) {
    const f = (tm - walkT - attackT) / PAUSE;
    ctx.strokeStyle = `rgba(170,120,255,${lit('abilities', 0.8) * (1 - f)})`;
    ctx.fillStyle = `rgba(170,120,255,${0.12 * (1 - f)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ux, ground, area * ppt * Math.min(1, f * 3), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // footprint, and supply pips (garrison slots for a building)
  const pips = unit ? unit.supply : u.cargo ?? 0;
  ctx.strokeStyle = `rgba(96,168,224,${lit('size', 0.35)})`;
  ctx.lineWidth = 1 + glow('size') * 2;
  ctx.strokeRect(ux - r, ground - r, r * 2, r * 2);
  ctx.fillStyle = `rgba(120,220,140,${lit('supply', 0.7)})`;
  for (let i = 0; i < pips; i++) {
    ctx.beginPath();
    ctx.arc(ux - ((pips - 1) * 7) / 2 + i * 7, ground + art + 9, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // the unit
  const lift = unit?.air ? ppt * 0.8 : 0;
  if (unit?.air) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(ux, ground + 2, art, art * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = unit?.cloaked ? 0.45 : 1;
  const sinceShot = wp && inAttack ? (tm - walkT) % wp.cooldown : 99;
  drawSprite(ctx, u.art, { x: ux, y: ground - lift, radius: art, team, anim: tm < walkT ? 'move' : sinceShot < 0.3 ? 'attack' : 'idle', time: t, facing: 0 });
  ctx.globalAlpha = 1;

  // shields over health, armor badge beside them
  const top = ground - lift - art - 12;
  const len = (v: number) => Math.max(14, Math.min(90, 14 + Math.sqrt(v) * 4));
  const hpW = len(u.hp);
  bar(ctx, ux - hpW / 2, top, hpW, 1, '#5fd06a', glow('hp'));
  label(ctx, String(u.hp), ux + hpW / 2 + 4, top + 4, '#9fe6a6', 'left');
  if (u.shields) {
    const sW = len(u.shields);
    bar(ctx, ux - sW / 2, top - 9, sW, 1, '#58b8ff', glow('shields'));
    label(ctx, String(u.shields), ux + sW / 2 + 4, top - 4, '#9fd4ff', 'left');
  }
  shield(ctx, ux - hpW / 2 - 12, top + 2, u.armor, glow('armor'));
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, f: number, color: string, glow: number): void {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 1, y - 1, w + 2, 6);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * f, 4);
  if (glow > 0) {
    ctx.strokeStyle = `rgba(255,255,255,${glow})`;
    ctx.strokeRect(x - 2, y - 2, w + 4, 8);
  }
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, align: CanvasTextAlign = 'center'): void {
  ctx.font = '600 10px ui-monospace, monospace';
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function shield(ctx: CanvasRenderingContext2D, x: number, y: number, armor: number, glow: number): void {
  ctx.fillStyle = `rgba(150,170,195,${0.5 + glow * 0.5})`;
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 7);
  ctx.lineTo(x + 6, y - 7);
  ctx.lineTo(x + 6, y);
  ctx.lineTo(x, y + 6);
  ctx.lineTo(x - 6, y);
  ctx.closePath();
  ctx.fill();
  label(ctx, String(armor), x, y + 2, '#0b1220');
}

/** A self-animating stage with the def's sounds under it; `def` is read every frame so edits show live, and it stops once it leaves the page. */
export function entityStage(app: App, def: () => StageDef | undefined, glow: (k: StageKey) => number = () => 0): HTMLElement {
  const canvas = h('canvas', { class: 'stage-canvas' }) as HTMLCanvasElement;
  const team = TEAM_COLORS[1]?.main ?? '#4ecbff';
  let shown = false;
  const frame = (now: number) => {
    if (!canvas.isConnected) {
      if (!shown) requestAnimationFrame(frame);
      return;
    }
    shown = true;
    requestAnimationFrame(frame);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const ht = canvas.clientHeight;
    if (!w || !ht) return;
    if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
    if (canvas.height !== Math.round(ht * dpr)) canvas.height = Math.round(ht * dpr);
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, ht);
    const d = def();
    if (!d) return;
    try {
      drawStage(ctx, w, ht, d, now / 1000, team, glow);
    } catch {
      /* def mid-edit */
    }
  };
  requestAnimationFrame(frame);
  const snd = def()?.sound;
  const sounds: [string, Sound | undefined][] = [['Ready', snd?.ready], ['Attack', snd?.attack], ['Death', snd?.death], ...Object.entries(snd?.ability ?? {})];
  return h(
    'div',
    { class: 'stage' },
    canvas,
    h('div', { class: 'stage-sounds' }, ...sounds.flatMap(([label, s]) => (s ? [h('button', { type: 'button', class: 'chip-btn', onclick: () => void app.audio.preview(s) }, icon('play', 12), label)] : []))),
  );
}
