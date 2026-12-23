// Everything that flies: its body, its shadow, the arc of what is lobbed, and its trail.

import type { Fx, ProjectileLook } from '@slopwar/api';
import type { Projectile } from '@slopwar/engine/types.ts';
import type { Effects } from './effects.ts';
import { bit, flame, flare, glow, stamp, type Stamp } from './matter.ts';
import { shade } from './noise.ts';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

interface Flight {
  /** Half its length, px. */
  size: number;
  /** Peak height as a share of the distance flown. */
  arc?: number;
  /** Turns per second; otherwise it points where it flies. */
  spin?: number;
  /** Adds light around it. */
  lit?: boolean;
  trail?: (fx: Fx) => Fx;
  /** px between two trail pieces */
  every?: number;
  body: (fx: Fx) => Stamp;
}

const SMOKE: Fx = { matter: 'dust', color: '#6a625a' };
const own = (fx: Fx): Fx => fx;
const ball = (key: string, color: string): Stamp =>
  stamp(`ball${key}${color}`, (c) => {
    const g = c.createRadialGradient(-0.3, -0.35, 0.05, 0, 0, 0.92);
    g.addColorStop(0, shade(color, 0.7));
    g.addColorStop(0.45, color);
    g.addColorStop(1, shade(color, -0.5));
    c.fillStyle = g;
    c.strokeStyle = shade(color, -0.7);
    c.lineWidth = 0.12;
    c.beginPath();
    c.arc(0, 0, 0.86, 0, TAU);
    c.fill();
    c.stroke();
  });
const dart = (key: string, color: string, w: number): Stamp =>
  stamp(`dart${key}${color}`, (c) => {
    c.fillStyle = shade(color, -0.4);
    c.beginPath();
    c.moveTo(1, 0);
    c.lineTo(-0.9, w);
    c.lineTo(-0.6, 0);
    c.lineTo(-0.9, -w);
    c.closePath();
    c.fill();
    c.fillStyle = shade(color, 0.3);
    c.beginPath();
    c.moveTo(1, 0);
    c.lineTo(-0.9, -w);
    c.lineTo(-0.6, 0);
    c.closePath();
    c.fill();
  });

const LOOKS: Record<ProjectileLook, Flight> = {
  bullet: { size: 6, lit: true, body: (fx) => bit({ matter: 'sparks', color: fx.color }) },
  beam: { size: 13, lit: true, body: (fx) => bit({ matter: 'sparks', color: fx.glow ?? fx.color }) },
  shell: { size: 4, arc: 0.22, spin: 1.5, trail: () => SMOKE, every: 9, body: () => ball('shell', '#5a524c') },
  spit: { size: 4.4, arc: 0.14, trail: own, every: 13, body: (fx) => bit({ matter: 'wax', color: fx.color }) },
  bubble: {
    size: 4.6, body: (fx) =>
      stamp(`bubble${fx.color}`, (c) => {
        c.fillStyle = shade(fx.color, 0.4);
        c.globalAlpha = 0.35;
        c.beginPath();
        c.arc(0, 0, 0.85, 0, TAU);
        c.fill();
        c.globalAlpha = 1;
        c.strokeStyle = shade(fx.color, 0.5);
        c.lineWidth = 0.13;
        c.stroke();
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.ellipse(-0.34, -0.38, 0.2, 0.12, -0.7, 0, TAU);
        c.fill();
      }),
  },
  feather: { size: 6.5, body: (fx) => bit({ matter: 'feathers', color: fx.color }) },
  spike: { size: 6, body: (fx) => dart('spike', fx.color, 0.34) },
  icicle: { size: 8, trail: () => ({ matter: 'snow', color: '#dff2ff' }), every: 14, body: (fx) => dart('icicle', fx.color, 0.42) },
  leaf: { size: 6.5, spin: 4, trail: own, every: 34, body: (fx) => bit({ matter: 'leaves', color: fx.color }) },
  orb: { size: 7.5, lit: true, trail: (fx) => ({ ...fx, matter: 'stars' }), every: 15, body: (fx) => flare(fx.glow ?? fx.color) },
  spirit: {
    size: 9, lit: true, trail: (fx) => ({ matter: 'mist', color: fx.color }), every: 11, body: (fx) =>
      stamp(`spirit${fx.color}`, (c) => {
        const g = c.createLinearGradient(-1, 0, 0.9, 0);
        g.addColorStop(0, `${fx.color}00`);
        g.addColorStop(1, shade(fx.color, 0.5));
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(-1, 0.1);
        c.bezierCurveTo(-0.5, -0.4, 0.1, -0.62, 0.5, -0.52);
        c.arc(0.42, 0, 0.52, -1.4, 1.4);
        c.bezierCurveTo(0.1, 0.62, -0.3, 0.1, -1, 0.1);
        c.fill();
        c.fillStyle = '#101428';
        c.beginPath();
        c.arc(0.55, -0.2, 0.1, 0, TAU);
        c.arc(0.55, 0.2, 0.1, 0, TAU);
        c.fill();
      }),
  },
  pea: { size: 3.4, spin: 1, body: (fx) => ball('pea', fx.color) },
  firepea: { size: 3.8, spin: 1, trail: (fx) => ({ matter: 'embers', color: fx.color, ...(fx.glow && { glow: fx.glow }) }), every: 7, body: (fx) => ball('pea', fx.color) },
  axe: {
    size: 7.5, arc: 0.12, spin: 3.2, body: (fx) =>
      stamp(`axe${fx.color}`, (c) => {
        c.strokeStyle = '#6a4526';
        c.lineWidth = 0.2;
        c.beginPath();
        c.moveTo(-0.85, 0.5);
        c.lineTo(0.55, -0.4);
        c.stroke();
        c.beginPath();
        c.moveTo(0.1, -0.5);
        c.quadraticCurveTo(0.55, -1.05, 0.98, -0.72);
        c.quadraticCurveTo(1.02, -0.1, 0.62, 0.2);
        c.quadraticCurveTo(0.5, -0.2, 0.1, -0.5);
        c.fillStyle = fx.color;
        c.fill();
        c.strokeStyle = '#f4f7fa';
        c.lineWidth = 0.1;
        c.beginPath();
        c.moveTo(0.12, -0.52);
        c.quadraticCurveTo(0.55, -1.05, 0.98, -0.72);
        c.quadraticCurveTo(1.02, -0.1, 0.62, 0.2);
        c.stroke();
      }),
  },
  stone: {
    size: 6, arc: 0.3, spin: 1.2, trail: () => SMOKE, every: 14, body: (fx) =>
      stamp(`stone${fx.color}`, (c) => {
        const pts = [[-0.8, 0.1], [-0.5, -0.7], [0.2, -0.86], [0.82, -0.3], [0.7, 0.5], [0, 0.86], [-0.6, 0.66]] as const;
        c.beginPath();
        pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.closePath();
        c.fillStyle = fx.color;
        c.fill();
        c.fillStyle = shade(fx.color, 0.3);
        c.beginPath();
        c.moveTo(-0.8, 0.1);
        c.lineTo(-0.5, -0.7);
        c.lineTo(0.2, -0.86);
        c.lineTo(0.05, -0.2);
        c.fill();
        c.fillStyle = shade(fx.color, -0.4);
        c.beginPath();
        c.moveTo(0.7, 0.5);
        c.lineTo(0, 0.86);
        c.lineTo(-0.6, 0.66);
        c.lineTo(0.05, -0.2);
        c.fill();
      }),
  },
  firepot: { size: 5, arc: 0.26, spin: 1.4, trail: (fx) => ({ matter: 'embers', color: fx.color, ...(fx.glow && { glow: fx.glow }) }), every: 8, body: () => ball('pot', '#9a5a38') },
};
/** Drawn under the body when the shot is on fire. */
const BURNING = new Set<ProjectileLook>(['firepot', 'firepea']);

interface Track {
  x: number;
  y: number;
  lift: number;
  /** px flown at the last trail piece */
  shed: number;
}

export class Projectiles {
  private tracks = new Map<number, Track>();

  clear(): void {
    this.tracks.clear();
  }

  /** Forget shots that have landed. */
  prune(live: readonly Projectile[]): void {
    if (this.tracks.size < live.length + 40) return;
    const ids = new Set(live.map((p) => p.id));
    for (const id of this.tracks.keys()) if (!ids.has(id)) this.tracks.delete(id);
  }

  draw(ctx: Ctx, pr: Projectile, x: number, y: number, lift: number, time: number, fx: Effects): void {
    const f = LOOKS[pr.w.proj ?? 'bullet'];
    let tr = this.tracks.get(pr.id);
    if (!tr) this.tracks.set(pr.id, (tr = { x, y, lift, shed: 0 }));
    const flown = Math.hypot(x - tr.x, y - tr.y);
    const left = Math.hypot(pr.tx - x, pr.ty - y);
    const k = flown / Math.max(1, flown + left);
    const peak = Math.min(90, (flown + left) * (f.arc ?? 0));
    const z = tr.lift * (1 - k * 0.5) + Math.sin(k * Math.PI) * peak;
    const climb = Math.cos(k * Math.PI) * peak * Math.PI / Math.max(1, flown + left);
    const size = f.size * Math.min(1.9, 0.9 + pr.w.dmg / 70);
    const by = y - z;
    if (!pr.air) {
      ctx.globalAlpha = 0.3;
      ctx.drawImage(glow('#000000'), x - size, y - size * 0.45, size * 2, size * 0.9);
      ctx.globalAlpha = 1;
    }
    const matter = pr.w.fx;
    const light = matter.glow ?? matter.color;
    if (f.trail && !fx.lowFx && flown - tr.shed > f.every!) {
      tr.shed = flown;
      fx.spray(f.trail(matter), x, by, 1, { speed: 0.12, up: 0.15, size: size / 7, life: 0.5, air: pr.air, z: 0 });
    }
    if (f.lit || pr.eff || BURNING.has(pr.w.proj!)) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.7;
      ctx.drawImage(glow(light), x - size * 1.7, by - size * 1.7, size * 3.4, size * 3.4);
      ctx.globalAlpha = 1;
    }
    const head = Math.atan2(pr.ty - y, pr.tx - x);
    ctx.save();
    ctx.translate(x, by);
    if (BURNING.has(pr.w.proj!)) ctx.drawImage(flame(light), -size * 0.9, -size * 2.6, size * 1.8, size * 3);
    ctx.rotate(f.spin ? time * f.spin * TAU + pr.id : Math.atan2(Math.sin(head) - climb, Math.cos(head)));
    ctx.drawImage(f.body(matter), -size, -size, size * 2, size * 2);
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  }
}
