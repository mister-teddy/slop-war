// A beacon: a tall faceted tower on a stepped stone foot. Its grooves, its rings and the light in its crown
// wear the colour of the side that holds it, and the ring around it fills while somebody takes it.

import { BEACON, TILE } from '@slopwar/engine/constants.ts';
import type { Beacon } from '@slopwar/engine/types.ts';
import { glow, poly } from './matter.ts';
import { shade } from './noise.ts';

type Ctx = CanvasRenderingContext2D;
type P = readonly [number, number];
const TAU = Math.PI * 2;
export const INK = '#1d1a26';
const STONE = '#b3adbd';
const FREE = '#f4f0ff';
const REACH = BEACON.reach * TILE;
const TOP = -152;

/** The ring on the ground; `side` and `taker` are team colours. */
export function drawBeaconGround(c: Ctx, b: Beacon, side: string | null, taker: string | null, time: number): void {
  c.save();
  c.translate(b.x, b.y);
  c.globalAlpha = side ? 0.16 : 0.08;
  c.fillStyle = side ?? FREE;
  c.beginPath();
  c.arc(0, 0, REACH, 0, TAU);
  c.fill();
  c.globalAlpha = 0.75;
  c.strokeStyle = side ?? FREE;
  c.lineWidth = 2.5;
  c.setLineDash([16, 12]);
  c.lineDashOffset = time * (taker ? -30 : -5);
  c.stroke();
  c.setLineDash([]);
  if (taker) {
    c.globalAlpha = 1;
    c.lineCap = 'round';
    for (const [w, col] of [[9, INK], [5.5, taker]] as const) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.arc(0, 0, REACH, -Math.PI / 2, -Math.PI / 2 + TAU * (b.taken / BEACON.take));
      c.stroke();
    }
  }
  c.restore();
}

export function drawBeacon(c: Ctx, b: Beacon, side: string | null, time: number): void {
  const col = side ?? FREE;
  const lit = side ? 1 : 0.45;
  const breath = Math.sin(time * 1.8 + b.x);
  const face = (pts: readonly P[], tone: number): void => {
    poly(c, pts);
    c.fillStyle = shade(STONE, tone);
    c.fill();
    c.stroke();
  };
  const light = (x: number, y: number, rx: number, ry: number, a: number): void => {
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = a * lit;
    c.drawImage(glow(col), x - rx, y - ry, rx * 2, ry * 2);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  };
  /** One half of a ring around the shaft: the far one is drawn before it. */
  const ring = (y: number, r: number, far: boolean): void => {
    for (const [w, tone, a] of [[7, col, 0.3], [3, col, 1], [1.2, '#ffffff', 0.9]] as const) {
      c.globalAlpha = a * (side ? 1 : 0.6);
      c.strokeStyle = tone;
      c.lineWidth = w;
      c.beginPath();
      c.ellipse(0, y, r, r * 0.34, 0, far ? Math.PI : 0, far ? TAU : Math.PI);
      c.stroke();
    }
    c.globalAlpha = 1;
  };
  const rings = ([[-104, 32], [-72, 25]] as const).map(([y, r], i): P => [y + Math.sin(time * 1.3 + i * 2) * 5, r + breath * 1.5]);

  c.save();
  c.translate(b.x, b.y);
  c.lineJoin = c.lineCap = 'round';
  c.globalAlpha = 0.4;
  c.drawImage(glow('#000000'), -56, -22, 128, 54);
  c.globalAlpha = 1;
  light(0, -88, 78, 124, 0.42 + breath * 0.05);
  // a wide stone foot in three steps
  c.strokeStyle = INK;
  c.lineWidth = 1.8;
  const step = (w: number, y: number, h: number): void => {
    const edge: P[] = [[-w, y], [-w * 0.55, y + w * 0.3], [w * 0.55, y + w * 0.3], [w, y]];
    for (const [i, tone] of [[0, 0.24], [1, -0.02], [2, -0.4]] as const) {
      const [p, q] = [edge[i]!, edge[i + 1]!];
      face([p, q, [q[0], q[1] - h], [p[0], p[1] - h]], tone);
    }
    face([...edge.map(([x, v]): P => [x, v - h]), [w * 0.55, y - h - w * 0.3], [-w * 0.55, y - h - w * 0.3]], 0.42);
  };
  step(42, 4, 6);
  step(31, -2, 7);
  step(21, -9, 9);
  for (const [y, r] of rings) ring(y, r, true);
  // the shaft: three faces, narrow at the waist, flaring into its crown
  c.strokeStyle = INK;
  c.lineWidth = 1.8;
  const at = [[-16, 15], [-40, 11.5], [-92, 9], [-118, 13]] as const;
  for (const [from, to, tone] of [[-1, -0.35, 0.36], [-0.35, 0.42, 0.1], [0.42, 1, -0.34]] as const) {
    face([...at.map(([y, w]): P => [from * w, y + (1 - Math.abs(from)) * 5]), ...[...at].reverse().map(([y, w]): P => [to * w, y + (1 - Math.abs(to)) * 5])], tone);
  }
  for (const [x0, y0, x1, y1, x2, y2, tone] of [[-13, -118, -23, -136, -14, TOP - 8, 0.36], [-4, -113, 0, -124, 5, TOP + 14, 0.1], [13, -118, 23, -136, 14, TOP - 8, -0.34]] as const) {
    face([[x0, y0], [x1, y1], [x2, y2], [x1 * 0.62, y1 + 2], [x0 * 0.3, y0 + 4]], tone);
  }
  // light climbs the grooves
  c.setLineDash([9, 7]);
  c.lineDashOffset = time * (side ? 26 : 5);
  for (const [x, w] of [[-6.6, 3], [0.6, 4], [7, 2.6]] as const) {
    c.strokeStyle = col;
    c.globalAlpha = side ? 1 : 0.55;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x * 1.3, -18);
    c.lineTo(x, -41);
    c.lineTo(x * 0.8, -92);
    c.lineTo(x * 1.1, -112);
    c.stroke();
  }
  c.setLineDash([]);
  c.globalAlpha = 1;
  for (const [y, r] of rings) ring(y, r, false);
  light(0, TOP + 8, 44 + breath * 3, 44 + breath * 3, 1);
  poly(c, [[0, TOP - 6 + breath], [8, TOP + 8 + breath], [0, TOP + 20 + breath], [-8, TOP + 8 + breath]]);
  c.fillStyle = shade(col, 0.35);
  c.fill();
  c.strokeStyle = shade(col, -0.45);
  c.stroke();
  c.restore();
}
