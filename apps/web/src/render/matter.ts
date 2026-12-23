// What effects are made of. Every matter has one drawing per colour, made once and stamped
// from then on, and its own way of moving.

import type { Fx, FxMatter } from '@slopwar/api';
import { hex, mix, mulberry, rgb, shade } from './noise.ts';

export type Stamp = HTMLCanvasElement;
type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

const cache = new Map<string, Stamp>();
/** A drawing in -1..1 space, painted once per key. */
export function stamp(key: string, draw: (c: Ctx) => void, px = 48): Stamp {
  let s = cache.get(key);
  if (!s) {
    s = document.createElement('canvas');
    s.width = s.height = px;
    const c = s.getContext('2d')!;
    c.translate(px / 2, px / 2);
    c.scale(px / 2, px / 2);
    c.lineCap = c.lineJoin = 'round';
    draw(c);
    cache.set(key, s);
  }
  return s;
}

export const poly = (c: Ctx, pts: readonly (readonly [number, number])[]): void => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};
export const radial = (c: Ctx, stops: readonly (readonly [number, string])[], x = 0, y = 0, r = 1): void => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  for (const [t, col] of stops) g.addColorStop(t, col);
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
};
export const alpha = (color: string, a: number): string => rgb(hex(color), a);

export const glow = (color: string): Stamp =>
  stamp(`glow${color}`, (c) => radial(c, [[0, color], [0.35, alpha(color, 0.55)], [1, alpha(color, 0)]]), 64);
/** A light with a white-hot middle. */
export const flare = (color: string): Stamp =>
  stamp(`flare${color}`, (c) => radial(c, [[0, '#ffffff'], [0.22, rgb(mix(hex(color), [255, 255, 255], 0.6))], [0.45, alpha(color, 0.6)], [1, alpha(color, 0)]]), 64);

/** A flame, its foot at the bottom of the stamp. */
export const flame = (color: string): Stamp =>
  stamp(`flame${color}`, (c) => {
    const tongue = (w: number, h: number, fill: string) => {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(0, 1 - h * 2);
      c.bezierCurveTo(w * 0.35, 1 - h * 1.2, w, 1 - h * 0.7, w * 0.62, 0.9);
      c.quadraticCurveTo(0, 1.08, -w * 0.62, 0.9);
      c.bezierCurveTo(-w, 1 - h * 0.7, -w * 0.2, 1 - h * 1.1, 0, 1 - h * 2);
      c.fill();
    };
    tongue(0.72, 0.98, alpha(color, 0.85));
    tongue(0.5, 0.68, rgb(mix(hex(color), [255, 210, 90], 0.65)));
    tongue(0.28, 0.4, '#fff6cf');
  });

/** An upright shard, its foot at the bottom of the stamp. */
export const shard = (color: string): Stamp =>
  stamp(`shard${color}`, (c) => {
    poly(c, [[-0.45, 0.95], [-0.5, 0.1], [-0.08, -0.98], [0.42, -0.1], [0.5, 0.95]]);
    c.fillStyle = color;
    c.fill();
    poly(c, [[-0.45, 0.95], [-0.5, 0.1], [-0.08, -0.98], [-0.02, 0.95]]);
    c.fillStyle = shade(color, 0.45);
    c.fill();
    poly(c, [[-0.34, 0.6], [-0.36, 0.1], [-0.16, -0.5], [-0.2, 0.55]]);
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.fill();
  });

/** A clump of leaves, its foot at the bottom of the stamp. */
export const hedge = (fx: Fx): Stamp =>
  stamp(`hedge${fx.matter}${fx.color}`, (c) => {
    const rnd = mulberry(7);
    c.fillStyle = shade(fx.color, -0.62);
    c.beginPath();
    c.ellipse(0, 0.3, 0.8, 0.66, 0, 0, TAU);
    c.fill();
    for (let i = 0; i < 26; i++) {
      const a = rnd() * TAU;
      const d = Math.sqrt(rnd()) * 0.72;
      const y = 0.18 + Math.sin(a) * d * 0.8;
      c.save();
      c.translate(Math.cos(a) * d, y);
      c.rotate(a);
      c.scale(0.32, 0.3);
      c.drawImage(bit({ ...fx, color: shade(fx.color, -y * 0.5) }), -1, -1, 2, 2);
      c.restore();
    }
  });

/** The swoosh of a swing, open to the left. */
export const slash = (color: string): Stamp =>
  stamp(`slash${color}`, (c) => {
    // a crescent: the outer arc back along a flatter one through the same tips
    const crescent = (r: number, thick: number, half: number, col: string) => {
      const [tx, ty] = [Math.cos(half) * r, Math.sin(half) * r];
      c.beginPath();
      c.arc(0, 0, r, -half, half);
      c.quadraticCurveTo((r - thick) * 2 - tx, 0, tx, -ty);
      c.fillStyle = col;
      c.fill();
    };
    crescent(0.95, 0.3, 1.25, alpha(color, 0.35));
    crescent(0.95, 0.17, 1.15, alpha(color, 0.8));
    crescent(0.95, 0.06, 0.95, 'rgba(255,255,255,0.75)');
  }, 64);

const blot = (c: Ctx, seed: number, fill: string, size = 1): void => {
  const rnd = mulberry(seed * 977 + 5);
  c.fillStyle = fill;
  c.beginPath();
  const n = 13;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    const r = (0.42 + ((i % n) % 2 ? 0.2 : 0) + (i === n ? 0 : rnd() * 0.12)) * size;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i) c.quadraticCurveTo(Math.cos(a - TAU / n / 2) * r * 1.12, Math.sin(a - TAU / n / 2) * r * 1.12, x, y);
    else c.moveTo(x, y);
  }
  c.closePath();
  c.fill();
  for (let i = 0; i < 6; i++) {
    const a = rnd() * TAU;
    const d = (0.68 + rnd() * 0.22) * size;
    c.beginPath();
    c.arc(Math.cos(a) * d, Math.sin(a) * d, (0.04 + rnd() * 0.07) * size, 0, TAU);
    c.fill();
  }
};

export type Mark = 'scorch' | 'splat' | 'frost' | 'crack' | 'litter';
export const mark = (kind: Mark, fx: Fx, seed: number): Stamp => {
  const v = seed % 3;
  switch (kind) {
    case 'scorch':
      return stamp(`scorch${v}`, (c) => {
        radial(c, [[0, 'rgba(12,8,5,0.75)'], [0.55, 'rgba(22,15,9,0.5)'], [1, 'rgba(0,0,0,0)']]);
        blot(c, v, 'rgba(10,7,5,0.4)', 1.15);
      }, 96);
    case 'splat':
      return stamp(`splat${v}${fx.color}`, (c) => {
        blot(c, v, shade(fx.color, -0.45), 1.02);
        blot(c, v, fx.color, 0.9);
        c.fillStyle = 'rgba(255,255,255,0.35)';
        c.beginPath();
        c.ellipse(-0.14, -0.16, 0.14, 0.07, -0.6, 0, TAU);
        c.fill();
      }, 96);
    case 'frost':
      return stamp(`frost${v}`, (c) => {
        radial(c, [[0, 'rgba(235,248,255,0.75)'], [0.6, 'rgba(190,226,248,0.45)'], [1, 'rgba(190,226,248,0)']]);
        const rnd = mulberry(v + 3);
        c.strokeStyle = 'rgba(255,255,255,0.75)';
        c.lineWidth = 0.025;
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU + rnd() * 0.4;
          const r = 0.5 + rnd() * 0.35;
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          for (const k of [0.5, 0.75]) {
            c.moveTo(Math.cos(a) * r * k, Math.sin(a) * r * k);
            c.lineTo(Math.cos(a + 0.35) * r * (k + 0.2), Math.sin(a + 0.35) * r * (k + 0.2));
          }
          c.stroke();
        }
      }, 96);
    case 'crack':
      return stamp(`crack${v}`, (c) => {
        const rnd = mulberry(v + 11);
        radial(c, [[0, 'rgba(20,14,8,0.4)'], [1, 'rgba(20,14,8,0)']], 0, 0, 0.7);
        c.strokeStyle = 'rgba(14,9,5,0.6)';
        for (let i = 0; i < 7; i++) {
          let a = (i / 7) * TAU + rnd() * 0.5;
          let x = 0;
          let y = 0;
          c.lineWidth = 0.07;
          for (let k = 0; k < 3; k++) {
            c.beginPath();
            c.moveTo(x, y);
            x += Math.cos(a) * 0.3;
            y += Math.sin(a) * 0.3;
            a += (rnd() - 0.5) * 1.1;
            c.lineTo(x, y);
            c.stroke();
            c.lineWidth *= 0.6;
          }
        }
      }, 96);
    case 'litter':
      return stamp(`litter${v}${fx.matter}${fx.color}`, (c) => {
        const rnd = mulberry(v + 23);
        const piece = bit(fx);
        for (let i = 0; i < 9; i++) {
          const a = rnd() * TAU;
          const d = Math.sqrt(rnd()) * 0.8;
          c.save();
          c.translate(Math.cos(a) * d, Math.sin(a) * d);
          c.rotate(rnd() * TAU);
          c.scale(0.17, 0.12);
          c.drawImage(piece, -1, -1, 2, 2);
          c.restore();
        }
      }, 192);
  }
};

const BITS: Record<FxMatter, (c: Ctx, color: string, glowColor: string) => void> = {
  sparks: (c, color) => {
    const g = c.createLinearGradient(-1, 0, 1, 0);
    g.addColorStop(0, alpha(color, 0));
    g.addColorStop(0.75, color);
    g.addColorStop(1, '#ffffff');
    c.fillStyle = g;
    poly(c, [[-1, 0], [0.6, -0.16], [1, 0], [0.6, 0.16]]);
    c.fill();
  },
  splinters: (c, color) => {
    poly(c, [[-0.9, 0.1], [-0.2, -0.42], [0.9, -0.12], [0.35, 0.4]]);
    c.fillStyle = shade(color, -0.4);
    c.fill();
    poly(c, [[-0.9, 0.1], [-0.2, -0.42], [0.9, -0.12], [0, 0.02]]);
    c.fillStyle = shade(color, 0.12);
    c.fill();
  },
  goo: (c, color) => {
    radial(c, [[0, shade(color, 0.3)], [0.72, color], [0.9, shade(color, -0.4)], [1, alpha(color, 0)]], 0, 0, 0.8);
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.beginPath();
    c.ellipse(-0.24, -0.28, 0.2, 0.13, -0.6, 0, TAU);
    c.fill();
  },
  petals: (c, color) => {
    c.beginPath();
    c.moveTo(-0.9, 0);
    c.bezierCurveTo(-0.4, -0.75, 0.75, -0.8, 0.9, -0.16);
    c.quadraticCurveTo(0.62, 0, 0.9, 0.16);
    c.bezierCurveTo(0.75, 0.8, -0.4, 0.75, -0.9, 0);
    const g = c.createLinearGradient(-0.9, 0, 0.9, 0);
    g.addColorStop(0, shade(color, -0.3));
    g.addColorStop(0.5, color);
    g.addColorStop(1, shade(color, 0.45));
    c.fillStyle = g;
    c.fill();
  },
  leaves: (c, color) => {
    c.beginPath();
    c.moveTo(-0.92, 0);
    c.bezierCurveTo(-0.35, -0.72, 0.45, -0.56, 0.94, 0);
    c.bezierCurveTo(0.45, 0.56, -0.35, 0.72, -0.92, 0);
    c.fillStyle = color;
    c.fill();
    c.beginPath();
    c.moveTo(-0.92, 0);
    c.bezierCurveTo(-0.35, 0.72, 0.45, 0.56, 0.94, 0);
    c.fillStyle = shade(color, -0.28);
    c.fill();
    c.strokeStyle = shade(color, 0.4);
    c.lineWidth = 0.08;
    c.beginPath();
    c.moveTo(-1, 0);
    c.lineTo(0.8, 0);
    c.stroke();
  },
  feathers: (c, color) => {
    c.beginPath();
    c.moveTo(-0.55, 0.05);
    c.bezierCurveTo(-0.2, -0.5, 0.6, -0.48, 0.96, -0.1);
    c.bezierCurveTo(0.6, 0.38, -0.1, 0.42, -0.55, 0.05);
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = shade(color, -0.35);
    c.lineWidth = 0.07;
    c.beginPath();
    c.moveTo(-1, 0.14);
    c.quadraticCurveTo(0, 0.06, 0.9, -0.08);
    c.stroke();
    c.lineWidth = 0.05;
    for (const x of [-0.1, 0.25, 0.55]) {
      c.beginPath();
      c.moveTo(x, 0.02);
      c.lineTo(x + 0.2, 0.3);
      c.moveTo(x, 0.02);
      c.lineTo(x + 0.22, -0.32);
      c.stroke();
    }
  },
  stars: (c, color, glowColor) => {
    radial(c, [[0, alpha(glowColor, 0.7)], [1, alpha(glowColor, 0)]], 0, 0, 0.7);
    const star = (r: number, w: number, fill: string) => {
      c.fillStyle = fill;
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const k = i % 2 ? w : r;
        if (i) c.lineTo(Math.cos(a) * k, Math.sin(a) * k);
        else c.moveTo(k, 0);
      }
      c.fill();
    };
    star(1, 0.13, glowColor);
    star(0.66, 0.12, color);
  },
  snow: (c, color) => {
    c.strokeStyle = shade(color, 0.55);
    c.lineWidth = 0.15;
    for (let i = 0; i < 6; i++) {
      c.save();
      c.rotate((i / 6) * TAU);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0.86, 0);
      c.moveTo(0.5, 0);
      c.lineTo(0.72, 0.26);
      c.moveTo(0.5, 0);
      c.lineTo(0.72, -0.26);
      c.stroke();
      c.restore();
    }
  },
  embers: (c, color, glowColor) => {
    radial(c, [[0, '#fff3c4'], [0.25, color], [0.6, alpha(glowColor, 0.4)], [1, alpha(glowColor, 0)]]);
  },
  bones: (c, color) => {
    const bone = (grow: number, fill: string) => {
      c.fillStyle = fill;
      c.beginPath();
      c.rect(-0.55, -0.15 - grow, 1.1, 0.3 + grow * 2);
      for (const [x, y] of [[-0.66, -0.17], [-0.66, 0.17], [0.66, -0.17], [0.66, 0.17]] as const) {
        c.moveTo(x + 0.24 + grow, y);
        c.arc(x, y, 0.24 + grow, 0, TAU);
      }
      c.fill();
    };
    bone(0.07, shade(color, -0.5));
    bone(0, color);
  },
  dust: (c, color) => {
    for (const [x, y, r] of [[-0.3, 0.12, 0.62], [0.3, 0.16, 0.6], [0, -0.22, 0.7]] as const) radial(c, [[0, alpha(color, 0.5)], [0.6, alpha(color, 0.28)], [1, alpha(color, 0)]], x, y, r);
  },
  wax: (c, color) => {
    c.beginPath();
    c.moveTo(-0.95, 0);
    c.bezierCurveTo(-0.2, -0.16, 0.1, -0.62, 0.52, -0.5);
    c.bezierCurveTo(1.1, -0.3, 1.1, 0.3, 0.52, 0.5);
    c.bezierCurveTo(0.1, 0.62, -0.2, 0.16, -0.95, 0);
    c.fillStyle = color;
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.65)';
    c.beginPath();
    c.ellipse(0.5, -0.2, 0.2, 0.1, 0.3, 0, TAU);
    c.fill();
  },
  mist: (c, color) => {
    for (const [x, y, r] of [[-0.42, 0.1, 0.55], [0.4, -0.06, 0.58], [0, 0.04, 0.72]] as const) radial(c, [[0, alpha(color, 0.17)], [1, alpha(color, 0)]], x, y, r);
  },
  pixels: (c, color, glowColor) => {
    for (const [x, y, s, col] of [[-0.34, 0.2, 0.62, glowColor], [0.42, -0.4, 0.4, color], [0.02, -0.08, 0.72, color]] as const) {
      c.fillStyle = shade(col, -0.45);
      c.fillRect(x - s / 2 - 0.08, y - s / 2 - 0.08, s + 0.16, s + 0.16);
      c.fillStyle = col;
      c.fillRect(x - s / 2, y - s / 2, s, s);
      c.fillStyle = 'rgba(255,255,255,0.6)';
      c.fillRect(x - s / 2, y - s / 2, s * 0.42, s * 0.42);
    }
  },
  lightning: (c, color, glowColor) => {
    const zig = (w: number, col: string) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(-0.9, 0.1);
      c.lineTo(-0.3, -0.35);
      c.lineTo(0.05, 0.3);
      c.lineTo(0.45, -0.2);
      c.lineTo(0.9, 0.05);
      c.stroke();
    };
    zig(0.34, alpha(glowColor, 0.35));
    zig(0.16, color);
    zig(0.07, '#ffffff');
  },
};
/** One piece of an effect's matter. */
export const bit = (fx: Fx): Stamp => stamp(`${fx.matter}${fx.color}${fx.glow ?? ''}`, (c) => BITS[fx.matter](c, fx.color, fx.glow ?? fx.color));

/** How a matter behaves when it bursts: hot things rise and scorch, wet things splat, light things drift. */
export type Family = 'hot' | 'cold' | 'wet' | 'arcane' | 'solid' | 'light';
export interface Stuff {
  family: Family;
  /** Adds light instead of covering. */
  lit?: boolean;
  /** Half its width, px. */
  size: number;
  /** Seconds. */
  life: number;
  /** px/s outward and upward. */
  speed: number;
  up: number;
  /** px/s² down; negative rises. */
  gravity: number;
  /** Share of speed kept per 1/60 s. */
  drag: number;
  /** Radians per second. */
  spin: number;
  /** Sideways drift, px/s. */
  sway: number;
  /** Points where it flies. */
  aim?: boolean;
  bounce?: number;
  /** Growth, px/s. */
  grow?: number;
  mark?: Mark;
}

export const STUFF: Record<FxMatter, Stuff> = {
  sparks: { family: 'hot', lit: true, size: 5.5, life: 0.32, speed: 150, up: 55, gravity: 240, drag: 0.93, spin: 0, sway: 0, aim: true, mark: 'scorch' },
  embers: { family: 'hot', lit: true, size: 3.4, life: 0.95, speed: 55, up: 25, gravity: -46, drag: 0.93, spin: 0, sway: 14, mark: 'scorch' },
  lightning: { family: 'arcane', lit: true, size: 8, life: 0.2, speed: 95, up: 0, gravity: 0, drag: 0.9, spin: 40, sway: 0, mark: 'scorch' },
  stars: { family: 'arcane', lit: true, size: 5.5, life: 0.8, speed: 70, up: 14, gravity: 0, drag: 0.92, spin: 2.4, sway: 0 },
  mist: { family: 'arcane', size: 12, life: 1.3, speed: 26, up: 6, gravity: -8, drag: 0.94, spin: 0.5, sway: 8, grow: 9 },
  snow: { family: 'cold', size: 3.6, life: 1.15, speed: 60, up: 42, gravity: 70, drag: 0.94, spin: 2, sway: 14, mark: 'frost' },
  goo: { family: 'wet', size: 3.4, life: 0.62, speed: 70, up: 90, gravity: 330, drag: 0.97, spin: 0, sway: 0, mark: 'splat' },
  wax: { family: 'wet', size: 3.6, life: 0.75, speed: 50, up: 85, gravity: 280, drag: 0.97, spin: 0, sway: 0, aim: true, mark: 'splat' },
  splinters: { family: 'solid', size: 3.4, life: 0.8, speed: 85, up: 100, gravity: 340, drag: 0.97, spin: 11, sway: 0, bounce: 0.35, mark: 'crack' },
  bones: { family: 'solid', size: 4.2, life: 1, speed: 72, up: 115, gravity: 340, drag: 0.97, spin: 10, sway: 0, bounce: 0.4, mark: 'litter' },
  dust: { family: 'solid', size: 8, life: 0.75, speed: 42, up: 10, gravity: -10, drag: 0.91, spin: 0.6, sway: 0, grow: 11, mark: 'crack' },
  pixels: { family: 'solid', size: 3.6, life: 0.7, speed: 95, up: 60, gravity: 150, drag: 0.95, spin: 0, sway: 0, bounce: 0.5, mark: 'litter' },
  petals: { family: 'light', size: 3.8, life: 1.5, speed: 70, up: 50, gravity: 46, drag: 0.93, spin: 3.4, sway: 24, mark: 'litter' },
  leaves: { family: 'light', size: 4.4, life: 1.7, speed: 74, up: 56, gravity: 48, drag: 0.93, spin: 3, sway: 28, mark: 'litter' },
  feathers: { family: 'light', size: 5.4, life: 1.9, speed: 66, up: 60, gravity: 36, drag: 0.92, spin: 1.8, sway: 32, mark: 'litter' },
};

/** Small signs worn at the feet: what a unit's statuses do to it. */
export const SIGNS = ['damage', 'haste', 'speed', 'armor', 'heal', 'energy', 'leech', 'weak', 'slow', 'frail', 'poison'] as const;
export type Sign = (typeof SIGNS)[number];
const chevrons = (c: Ctx, n: number, up: boolean, col: string): void => {
  c.strokeStyle = col;
  c.lineWidth = 0.3;
  for (let i = 0; i < n; i++) {
    const y = n === 1 ? 0.1 : -0.3 + i * 0.6;
    c.beginPath();
    c.moveTo(-0.55, y + (up ? 0.28 : -0.28));
    c.lineTo(0, y + (up ? -0.2 : 0.2));
    c.lineTo(0.55, y + (up ? 0.28 : -0.28));
    c.stroke();
  }
};
const shield = (c: Ctx, col: string, broken: boolean): void => {
  c.beginPath();
  c.moveTo(0, -0.75);
  c.lineTo(0.62, -0.48);
  c.quadraticCurveTo(0.62, 0.4, 0, 0.78);
  c.quadraticCurveTo(-0.62, 0.4, -0.62, -0.48);
  c.closePath();
  c.fillStyle = col;
  c.fill();
  if (!broken) return;
  c.strokeStyle = '#1a1020';
  c.lineWidth = 0.16;
  c.beginPath();
  c.moveTo(0.1, -0.7);
  c.lineTo(-0.16, -0.15);
  c.lineTo(0.18, 0.15);
  c.lineTo(-0.08, 0.7);
  c.stroke();
};
const drop = (c: Ctx, col: string): void => {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(0, -0.8);
  c.bezierCurveTo(0.2, -0.3, 0.6, 0, 0.55, 0.32);
  c.arc(0, 0.28, 0.55, 0.1, Math.PI - 0.1);
  c.bezierCurveTo(-0.6, 0, -0.2, -0.3, 0, -0.8);
  c.fill();
};
const SIGN_ART: Record<Sign, (c: Ctx) => void> = {
  damage: (c) => {
    c.strokeStyle = '#ffb45c';
    c.lineWidth = 0.26;
    c.beginPath();
    c.moveTo(-0.5, 0.6);
    c.lineTo(0.5, -0.65);
    c.moveTo(-0.62, 0.12);
    c.lineTo(-0.02, 0.62);
    c.stroke();
  },
  haste: (c) => chevrons(c, 2, true, '#ffd84a'),
  speed: (c) => chevrons(c, 2, true, '#6fe0ff'),
  armor: (c) => shield(c, '#cfdbe6', false),
  heal: (c) => {
    c.fillStyle = '#7bff96';
    c.fillRect(-0.2, -0.65, 0.4, 1.3);
    c.fillRect(-0.65, -0.2, 1.3, 0.4);
  },
  energy: (c) => drop(c, '#7a9dff'),
  leech: (c) => drop(c, '#ff4f64'),
  weak: (c) => chevrons(c, 1, false, '#d58bff'),
  slow: (c) => chevrons(c, 2, false, '#8fa9ff'),
  frail: (c) => shield(c, '#b98be0', true),
  poison: (c) => {
    c.fillStyle = '#a6e04a';
    for (const [x, y, r] of [[-0.2, 0.2, 0.42], [0.42, -0.2, 0.28], [-0.2, -0.55, 0.2]] as const) {
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    }
  },
};
export const sign = (s: Sign): Stamp =>
  stamp(`sign-${s}`, (c) => {
    c.shadowColor = 'rgba(0,0,0,0.9)';
    c.shadowBlur = 3;
    c.scale(0.86, 0.86);
    SIGN_ART[s](c);
  }, 32);
