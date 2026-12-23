// What stays on the field for a while: zones, walls, warnings, auras and the signs of a
// unit's statuses. Every one is drawn from the matter of whatever cast it.

import type { Fx, ZoneLook } from '@slopwar/api';
import { TILE } from '@slopwar/engine/constants.ts';
import type { Entity, StatusInst } from '@slopwar/engine/entity.ts';
import type { AreaEffect } from '@slopwar/engine/types.ts';
import { SIGNS, STUFF, bit, flame, flare, glow, hedge, mark, shard, sign, type Sign, type Stamp } from './matter.ts';
import { hash2, shade } from './noise.ts';

type Ctx = CanvasRenderingContext2D;
/** What an area looks like; `t` and `total` are in ticks. */
export type Area = Pick<AreaEffect, 'id' | 'kind' | 'x' | 'y' | 'r' | 't' | 'total' | 'fx' | 'harm'> & { zone?: { look?: ZoneLook } };
const TAU = Math.PI * 2;

const put = (c: Ctx, img: Stamp, x: number, y: number, r: number, ry = r): void => c.drawImage(img, x - r, y - ry, r * 2, ry * 2);
const turned = (c: Ctx, img: Stamp, x: number, y: number, r: number, rot: number): void => {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.drawImage(img, -r, -r, r * 2, r * 2);
  c.restore();
};

/** Spot `i` of an area: always the same, spread evenly over the disc, back to front. */
interface Spot {
  x: number;
  y: number;
  k: number;
}
const spotCache = new Map<number, Spot[]>();
const spots = (id: number, n: number): Spot[] => {
  const key = id * 64 + n;
  let s = spotCache.get(key);
  if (!s) {
    if (spotCache.size > 300) spotCache.clear();
    s = Array.from({ length: n }, (_, i) => {
      const a = i * 2.39996 + id;
      const d = Math.sqrt((i + 0.5) / n) * 0.92;
      return { x: Math.cos(a) * d, y: Math.sin(a) * d, k: hash2(i, id, 7) };
    }).sort((p, q) => p.y - q.y);
    spotCache.set(key, s);
  }
  return s;
};

const fade = (a: Area): number => Math.min(1, (a.t / a.total) * 5, (a.total - a.t + 2) / 6);

/** Who it is for: its edge is warm when it hurts and green when it helps. */
function edge(c: Ctx, a: Area, f: number, px: number): void {
  c.globalAlpha = f * 0.5;
  c.strokeStyle = a.harm ? '#ff8a5c' : '#7dffa0';
  c.lineWidth = 1.4 * px;
  c.beginPath();
  c.arc(a.x, a.y, a.r, 0, TAU);
  c.stroke();
}

/** The part of an area that lies on the ground. `px` is one screen pixel in world units. */
export function drawAreaGround(c: Ctx, a: Area, time: number, px: number): void {
  const fx = a.fx;
  const light = fx.glow ?? fx.color;
  const f = fade(a);
  const t = a.t / a.total;
  c.save();
  switch (a.kind) {
    case 'reveal': {
      c.globalAlpha = 0.12 * f;
      put(c, glow(light), a.x, a.y, a.r * 1.2);
      c.globalAlpha = 0.6 * f;
      c.strokeStyle = light;
      c.lineWidth = 1.5 * px;
      c.setLineDash([10, 7]);
      c.lineDashOffset = -time * 20;
      c.beginPath();
      c.arc(a.x, a.y, a.r, 0, TAU);
      c.stroke();
      break;
    }
    case 'marker': {
      // about to land: the disc fills up while a ring closes in
      const k = 1 - t;
      c.globalAlpha = 0.12 + 0.3 * k;
      put(c, glow(light), a.x, a.y, a.r * (0.5 + k * 0.6));
      c.globalAlpha = 0.4 + 0.5 * k;
      c.strokeStyle = light;
      c.lineWidth = 2 * px;
      c.setLineDash([a.r * 0.5, a.r * 0.285]);
      c.lineDashOffset = time * 30;
      c.beginPath();
      c.arc(a.x, a.y, a.r, 0, TAU);
      c.stroke();
      c.setLineDash([]);
      c.beginPath();
      c.arc(a.x, a.y, a.r * (0.15 + t * 1.3), 0, TAU);
      c.stroke();
      break;
    }
    case 'zone':
      if (a.zone?.look === 'sparks') {
        c.globalAlpha = f * 0.35;
        put(c, glow(light), a.x, a.y, a.r);
        break;
      }
      zoneFloor(c, a, fx, light, time, f);
      edge(c, a, f, px);
      break;
    case 'wall':
      c.globalAlpha = 0.5 * f;
      put(c, glow(light), a.x, a.y, a.r * 1.5);
      break;
  }
  c.restore();
}

function zoneFloor(c: Ctx, a: Area, fx: Fx, light: string, time: number, f: number): void {
  const { x, y, r, id } = a;
  switch (STUFF[fx.matter].family) {
    case 'hot':
      c.globalAlpha = f * 0.8;
      put(c, mark('scorch', fx, id), x, y, r * 1.05);
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = f * (0.34 + 0.08 * Math.sin(time * 9 + id));
      put(c, glow(light), x, y, r * 1.15);
      break;
    case 'cold':
      c.globalAlpha = f * 0.85;
      put(c, mark('frost', fx, id), x, y, r * 1.08);
      break;
    case 'wet':
      c.globalAlpha = f * 0.75;
      put(c, mark('splat', fx, id), x, y, r * 1.35);
      for (const s of spots(id, 9)) {
        const p = (time * (0.5 + s.k * 0.5) + s.k * 7) % 1;
        c.globalAlpha = f * (1 - p) * 0.9;
        put(c, bit(fx), x + s.x * r * 0.8, y + s.y * r * 0.8, 1.5 + p * 4.5);
      }
      break;
    case 'arcane': {
      c.globalAlpha = f * 0.5;
      put(c, glow('#0b1030'), x, y, r * 1.2);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const ang = time * 0.7 + (i * TAU) / 3;
        c.globalAlpha = f * 0.3;
        put(c, glow(i === 1 ? fx.color : light), x + Math.cos(ang) * r * 0.34, y + Math.sin(ang) * r * 0.34, r * 0.72);
      }
      break;
    }
    case 'solid':
      c.globalAlpha = f * 0.8;
      put(c, mark('crack', fx, id), x, y, r * 1.1);
      break;
    case 'light':
      c.globalAlpha = f * 0.3;
      put(c, glow(light), x, y, r * 1.1);
      c.globalAlpha = f * 0.9;
      put(c, mark('litter', fx, id), x, y, r);
      break;
  }
}

/** The part of an area that stands or flies above the units. */
export function drawAreaAbove(c: Ctx, a: Area, time: number, host: Entity | undefined): void {
  const fx = a.fx;
  const f = fade(a);
  if (a.kind === 'wall') {
    c.save();
    c.globalAlpha = f;
    const { family } = STUFF[fx.matter];
    const leafy = family === 'light';
    const img = leafy ? hedge(fx) : family === 'solid' && fx.matter !== 'dust' ? bit(fx) : shard(fx.color);
    const w = leafy ? 13 : 7;
    const grow = Math.min(1, (a.total - a.t + 1) / 5);
    const n = 12;
    for (let i = 0; i < n; i++) {
      const ang = (((i % 2 ? i : n - i) / n) * Math.PI) - Math.PI / 2;
      const px = a.x + Math.cos(ang) * a.r * (i % 2 ? 0.85 : -0.85);
      const h = (13 + hash2(i, a.id, 3) * 9) * grow;
      c.drawImage(img, px - w, a.y + Math.sin(ang) * a.r * 0.85 - h * 1.5, w * 2, h * 1.9);
    }
    c.restore();
    return;
  }
  if (a.kind !== 'zone') return;
  c.save();
  if (a.zone?.look === 'sparks') orbiters(c, a, fx, time, f, host);
  else zoneAir(c, a, fx, time, f);
  c.restore();
}

function zoneAir(c: Ctx, a: Area, fx: Fx, time: number, f: number): void {
  const { x, y, r, id } = a;
  const light = fx.glow ?? fx.color;
  const s = STUFF[fx.matter];
  const n = Math.round(Math.min(24, 7 + r / 6));
  const img = bit(fx);
  switch (s.family) {
    case 'hot':
      for (const p of spots(id, n)) {
        const h = (0.7 + 0.45 * Math.sin(time * (9 + p.k * 6) + p.k * 40)) * (9 + p.k * 7) * f;
        c.globalAlpha = f * 0.92;
        c.drawImage(flame(light), x + p.x * r - h * 0.42, y + p.y * r - h * 1.7, h * 0.84, h * 1.9);
      }
      break;
    case 'cold':
      for (const p of spots(id, n + 5)) {
        const k = (time * (0.7 + p.k * 0.5) + p.k * 9) % 1;
        c.globalAlpha = f * Math.min(1, k * 5, (1 - k) * 4);
        turned(c, img, x + p.x * r + Math.sin(time * 2 + p.k * 9) * 4 + (1 - k) * 12, y + p.y * r - (1 - k) * 46, 3 + p.k * 2.4, time * 2 + p.k * 6);
      }
      break;
    case 'wet':
      break;
    case 'solid':
      for (const p of spots(id, n)) {
        const k = (time * (1.4 + p.k) + p.k * 9) % 1;
        c.globalAlpha = f;
        turned(c, img, x + p.x * r, y + p.y * r - Math.sin(k * Math.PI) * (6 + p.k * 9), fx.matter === 'dust' ? 9 : 4, p.k * 9 + k * 3);
      }
      break;
    case 'light':
      // a whirl: everything circles the middle, faster near it
      for (const p of spots(id, n + 4)) {
        const d = Math.hypot(p.x, p.y);
        const ang = Math.atan2(p.y, p.x) + time * (3.4 - d * 1.8);
        c.globalAlpha = f * 0.95;
        turned(c, img, x + Math.cos(ang) * d * r, y + Math.sin(ang) * d * r * 0.85 - 5 - (1 - d) * 26 - Math.sin(time * 4 + p.k * 9) * 4, s.size * (0.8 + p.k * 0.5), ang + Math.PI / 2 + Math.sin(time * 6 + p.k * 20) * 0.5);
      }
      break;
    case 'arcane':
      if (fx.matter === 'mist') {
        for (const p of spots(id, 9)) {
          const ang = time * 0.35 + p.k * 6;
          c.globalAlpha = f * (0.55 + 0.25 * Math.sin(time * 1.3 + p.k * 12));
          put(c, img, x + p.x * r * 0.8 + Math.cos(ang) * 9, y + p.y * r * 0.8 + Math.sin(ang) * 5 - 5, r * 0.42, r * 0.3);
        }
        break;
      }
      c.globalCompositeOperation = 'lighter';
      if (fx.matter === 'lightning') {
        for (let i = 0; i < 3; i++) {
          const beat = Math.floor(time * 7 + i / 3);
          const k = (time * 7 + i / 3) % 1;
          const p = spots(id, 16)[Math.floor(hash2(beat, i, id) * 16)]!;
          const gx = x + p.x * r;
          const gy = y + p.y * r;
          c.globalAlpha = f * (1 - k);
          c.strokeStyle = '#ffffff';
          c.lineWidth = 1.8;
          c.shadowColor = light;
          c.shadowBlur = 8;
          c.beginPath();
          c.moveTo(gx + (hash2(beat, 9, i) - 0.5) * 24, gy - 78);
          for (let q = 1; q < 5; q++) c.lineTo(gx + (hash2(beat, q, i) - 0.5) * 18 * (1 - q / 5), gy - 78 + q * 15.6);
          c.lineTo(gx, gy);
          c.stroke();
          c.shadowBlur = 0;
          put(c, flare(light), gx, gy, 13 * (1.2 - k * 0.5), 8);
        }
        break;
      }
      for (const p of spots(id, n)) {
        const ang = Math.atan2(p.y, p.x) + time * 0.5;
        const d = Math.hypot(p.x, p.y);
        c.globalAlpha = f * (0.4 + 0.6 * Math.abs(Math.sin(time * 2.6 + p.k * 20)));
        put(c, img, x + Math.cos(ang) * d * r, y + Math.sin(ang) * d * r - ((time * 9 + p.k * 30) % 22), 3 + p.k * 3.5);
      }
      break;
  }
}

/** Balls circling the zone's host, or its middle, tied together by crackling light. */
function orbiters(c: Ctx, a: Area, fx: Fx, time: number, f: number, host: Entity | undefined): void {
  const orbit = host ? host.r * 1.3 + 6 : a.r * 0.45;
  const size = Math.max(9, (host?.r ?? 14) * 0.55);
  const light = fx.glow ?? fx.color;
  const balls = [0, 1, 2].map((i) => {
    const ang = time * 4 + a.id + (i * TAU) / 3;
    return [a.x + Math.cos(ang) * orbit, a.y + Math.sin(ang) * orbit * 0.8] as const;
  });
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = shade(light, 0.6);
  c.lineWidth = 1.4;
  c.globalAlpha = f * 0.75;
  const beat = Math.floor(time * 14);
  balls.forEach(([x0, y0], i) => {
    if ((beat + i) % 3 === 0) return;
    const [x1, y1] = balls[(i + 1) % 3]!;
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    c.beginPath();
    c.moveTo(x0, y0);
    for (let k = 1; k < 5; k++) {
      const off = (hash2(beat, k, i) - 0.5) * 11;
      c.lineTo(x0 + ((x1 - x0) * k) / 5 - ((y1 - y0) / len) * off, y0 + ((y1 - y0) * k) / 5 + ((x1 - x0) / len) * off);
    }
    c.lineTo(x1, y1);
    c.stroke();
  });
  c.globalAlpha = f;
  for (const [x, y] of balls) put(c, flare(light), x, y, size * 1.3);
}

// ------------------------------------------------------------------ auras and statuses

/** A wreath of the aura's matter around whoever carries it; its whole reach when `reach` is set. */
export function drawAura(c: Ctx, aura: NonNullable<Entity['def']['aura']>, x: number, y: number, r: number, time: number, reach: boolean): void {
  const { fx } = aura;
  const foe = aura.affects === 'enemies';
  const light = fx.glow ?? fx.color;
  const img = bit(fx);
  const lit = !!STUFF[fx.matter].lit;
  const base = c.globalAlpha;
  c.save();
  c.globalAlpha = base * (0.34 + 0.08 * Math.sin(time * 2.2));
  put(c, glow(foe ? shade(light, -0.45) : light), x, y, r * 2.3, r * 1.6);
  const n = 9;
  const wreath = (radius: number, count: number, size: number, a: number, squash: number): void => {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * TAU + time * (foe ? -0.5 : 0.5);
      // enemy auras pull inward
      const d = foe ? radius * (1.25 - ((time * 0.5 + i / count) % 1) * 0.5) : radius;
      c.globalAlpha = base * a * (0.75 + 0.25 * Math.sin(time * 3 + i * 1.7));
      turned(c, img, x + Math.cos(ang) * d, y + Math.sin(ang) * d * squash, size, ang + Math.PI / 2 + Math.sin(time * 2 + i) * 0.25);
    }
  };
  if (lit) c.globalCompositeOperation = 'lighter';
  const size = Math.min(6, Math.max(3, r * 0.26)) * (fx.matter === 'mist' || fx.matter === 'dust' ? 2.4 : 1);
  wreath(r * 1.45 + 3, n, size, 0.95, 0.72);
  if (reach) wreath(aura.radius * TILE, Math.round(aura.radius * 7), size * 0.9, 0.7, 1);
  c.restore();
}

const signsOf = (st: readonly StatusInst[]): Sign[] => {
  const on = new Set<Sign>();
  for (const { s } of st) {
    if (s.damage) on.add(s.damage > 0 ? 'damage' : 'weak');
    if (s.attackSpeed) on.add(s.attackSpeed > 0 ? 'haste' : 'weak');
    if (s.speed) on.add(s.speed > 0 ? 'speed' : 'slow');
    if (s.armor) on.add(s.armor > 0 ? 'armor' : 'frail');
    if (s.hot) on.add('heal');
    if (s.energy) on.add('energy');
    if (s.leech) on.add('leech');
    if (s.dot) on.add('poison');
  }
  return SIGNS.filter((x) => on.has(x));
};

/** Under a unit: the light of what affects it, and what holds its feet. */
export function drawStatusUnder(c: Ctx, e: Entity, x: number, y: number): void {
  const last = e.st[e.st.length - 1]!;
  const a = c.globalAlpha;
  c.globalAlpha = a * 0.38;
  put(c, glow(last.fx.glow ?? last.fx.color), x, y + e.r * 0.25, e.r * 1.6, e.r * 1.05);
  c.globalAlpha = a;
}

/** Over a unit: roots, dizzy stars, poison bubbles, and one small sign per effect at its feet. */
export function drawStatusOver(c: Ctx, e: Entity, x: number, y: number, time: number): void {
  const a = c.globalAlpha;
  const r = e.r;
  if (e.rooted) {
    const hold = e.st.find((q) => q.s.root)?.fx;
    if (hold) {
      const family = STUFF[hold.matter].family;
      const img = family === 'light' || hold.matter === 'bones' ? bit(hold) : shard(hold.color);
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * TAU;
        const px = x + Math.cos(ang) * r * 0.95;
        const py = y + r * 0.35 + Math.sin(ang) * r * 0.5;
        const s = r * 0.42;
        if (family === 'light') turned(c, img, px, py, s, ang);
        else c.drawImage(img, px - s * 0.7, py - s * 1.6, s * 1.4, s * 2);
      }
    }
  }
  if (e.stunned) {
    const star = bit({ matter: 'stars', color: '#ffe46b', glow: '#ffb43a' });
    for (let i = 0; i < 3; i++) {
      const ang = time * 4 + (i * TAU) / 3;
      put(c, star, x + Math.cos(ang) * r * 0.75, y - r * 1.45 + Math.sin(ang) * r * 0.26, 4);
    }
  }
  if (e.blindT > 0) {
    c.globalAlpha = a * 0.7;
    put(c, glow('#1a1230'), x, y - r * 0.8, r * 0.95, r * 0.7);
    c.globalAlpha = a;
  }
  const list = signsOf(e.st);
  if (list.includes('poison')) {
    for (let i = 0; i < 3; i++) {
      const k = (time * 0.9 + i / 3) % 1;
      c.globalAlpha = a * (1 - k);
      put(c, bit({ matter: 'goo', color: '#9ade3e' }), x + Math.sin(i * 9 + e.id) * r * 0.7, y - k * r * 1.8, 2.2);
    }
    c.globalAlpha = a;
  }
  const n = Math.min(4, list.length);
  for (let i = 0; i < n; i++) {
    put(c, sign(list[i]!), x + (i - (n - 1) / 2) * 7, y + r * 0.95 + 3, 3.4);
  }
}
