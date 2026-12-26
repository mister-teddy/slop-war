// What tells a variant from the units its bot still plays: it is burning out of its timeline.
// White-hot along its outline, orange further out, with a cold shimmer inside. Sparks fly off as it catches fire.

import { hash2 } from './noise.ts';

const TAU = Math.PI * 2;
export const EMBER = '#ff6a10';
/** Copies of the outline around the body: how far out, how many, how strong and how they mix. Added up near the body they turn gold and then white. */
const RINGS = [
  [1.25, 12, 0.16, 'source-over'],
  [0.85, 12, 0.34, 'source-over'],
  [0.5, 10, 0.3, 'lighter'],
  [0.28, 8, 0.42, 'lighter'],
] as const;
const SPARKS = 7;

/** Canvases by size: making or resizing one per unit is what costs time. */
const layers = new Map<number, CanvasRenderingContext2D>();
const layer = (n: number): CanvasRenderingContext2D => {
  let c = layers.get(n);
  if (!c) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = n;
    layers.set(n, (c = canvas.getContext('2d')!));
  }
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, n, n);
  return c;
};

/** Takes the colour out of the world a variant is leaving, all of it at `depth` 1. */
export function fadeWorld(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, depth: number): void {
  for (const [op, color, a] of [['saturation', '#000000', 0.9], ['multiply', '#7d78b4', 0.75]] as const) {
    c.globalCompositeOperation = op;
    c.globalAlpha = a * depth;
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
}

export interface Burning {
  x: number;
  y: number;
  /** How far the body goes from there. */
  reach: number;
  /** Device px of one unit of `c`. */
  scale: number;
  time: number;
  /** Sets two of a kind apart. */
  id: number;
  /** How strongly it sparks, 0..1. */
  sparks: number;
}

/** Draws the body, which `paint` draws around a point, and the fire around it. */
export function drawVariant(c: CanvasRenderingContext2D, { x, y, reach, scale, time, id, sparks }: Burning, paint: (c: CanvasRenderingContext2D, x: number, y: number) => void): void {
  const n = Math.ceil((reach * 2.6 * scale) / 32) * 32;
  const half = n / scale / 2;
  const shape = layer(n);
  shape.save();
  shape.translate(n / 2, n / 2);
  shape.scale(scale, scale);
  paint(shape, 0, 0);
  shape.restore();
  // what is faint, like a pool of light, has no edge to burn
  shape.globalCompositeOperation = 'destination-in';
  for (let i = 0; i < 2; i++) shape.drawImage(shape.canvas, 0, 0);
  const tint = (style: string | CanvasGradient) => {
    shape.globalCompositeOperation = 'source-in';
    shape.fillStyle = style;
    shape.fillRect(0, 0, n, n);
  };

  const px = window.devicePixelRatio || 1;
  const width = Math.min(9 * px, Math.max(2.3 * px, reach * scale * 0.11)) / scale;
  const a = c.globalAlpha;
  tint(EMBER);
  for (const [out, copies, strength, mix] of RINGS) {
    c.globalCompositeOperation = mix;
    c.globalAlpha = a * strength;
    for (let i = 0; i < copies; i++) {
      const at = (i / copies) * TAU;
      // tongues that lick out and draw back, each in its own time
      const lick = 1 + Math.sin(time * 4.3 + i * 2.4 + id) * 0.28 + Math.sin(time * 7.1 + i * 4.1) * 0.18;
      const k = width * out * lick;
      c.drawImage(shape.canvas, x - half + Math.cos(at) * k, y - half + Math.sin(at) * k, half * 2, half * 2);
    }
  }
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = a;
  paint(c, x, y);

  const drift = Math.sin(time * 0.9 + id) * n * 0.16;
  const shimmer = shape.createLinearGradient(n * 0.2, n * 0.3 + drift, n * 0.8, n * 0.75 + drift);
  for (const [at, color] of [[0.18, '#5fdcff00'], [0.42, '#5fdcff'], [0.58, '#a86bff'], [0.85, '#a86bff00']] as const) shimmer.addColorStop(at, color);
  tint(shimmer);
  c.globalCompositeOperation = 'screen';
  c.globalAlpha = a * 0.2;
  c.drawImage(shape.canvas, x - half, y - half, half * 2, half * 2);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = a;

  if (!sparks) return;
  c.lineCap = 'round';
  for (let i = 0; i < SPARKS; i++) {
    const life = time * (0.7 + hash2(i, id, 1) * 0.6) + hash2(i, id, 2);
    const f = life % 1;
    const at = hash2(i, Math.floor(life), id) * TAU;
    const far = reach * (0.7 + f * 0.75);
    const long = reach * 0.17 * (1 - f);
    const [ux, uy] = [Math.cos(at), Math.sin(at)];
    // they rise as they cool
    const [sx, sy] = [x + ux * far, y + uy * far * 0.9 - f * f * reach * 0.25];
    c.globalAlpha = a * sparks * (1 - f);
    for (const [w, color] of [[2.2, EMBER], [1, '#fff1c4']] as const) {
      c.strokeStyle = color;
      c.lineWidth = (w * px) / scale;
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(sx + ux * long, sy + uy * long);
      c.stroke();
    }
  }
  c.lineCap = 'butt';
  c.globalAlpha = a;
}
