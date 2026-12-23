import type { Drawing, Facing, Shape, Sprite } from '@slopwar/api';
import { animate, type PartTransform } from './anim.ts';
import { resolvePaint } from './paint.ts';

export interface DrawOptions {
  /** Canvas px of the sprite's origin. */
  x: number;
  y: number;
  /** Px per 1 unit of sprite space (unit: collision radius; building: half footprint). */
  radius: number;
  /** Radians, 0 = +x (buildings: omit). Omitted, a 3/4 sprite faces se. */
  facing?: number;
  /** Team base colour '#rrggbb'. */
  team: string;
  anim?: 'idle' | 'move' | 'attack' | 'death';
  /** Seconds, drives animation loops. */
  time?: number;
  alpha?: number;
}

/** Stroke width used when a shape has a stroke but no `width` (sprite space). */
const DEFAULT_STROKE = 0.04;
const DEG = Math.PI / 180;

type Box = [minX: number, minY: number, maxX: number, maxY: number];

/** Axis-aligned bounds of a shape before animation (stroke width ignored). */
function shapeBox(s: Shape): Box {
  switch (s.shape) {
    case 'circle':
      return [s.x - Math.abs(s.r), s.y - Math.abs(s.r), s.x + Math.abs(s.r), s.y + Math.abs(s.r)];
    case 'ellipse': {
      const a = (s.rotate ?? 0) * DEG;
      const rx = Math.abs(s.rx);
      const ry = Math.abs(s.ry);
      const hw = Math.hypot(rx * Math.cos(a), ry * Math.sin(a));
      const hh = Math.hypot(rx * Math.sin(a), ry * Math.cos(a));
      return [s.x - hw, s.y - hh, s.x + hw, s.y + hh];
    }
    case 'rect': {
      const cx = s.x + s.w / 2;
      const cy = s.y + s.h / 2;
      const a = (s.rotate ?? 0) * DEG;
      const hw = (Math.abs(s.w * Math.cos(a)) + Math.abs(s.h * Math.sin(a))) / 2;
      const hh = (Math.abs(s.w * Math.sin(a)) + Math.abs(s.h * Math.cos(a))) / 2;
      return [cx - hw, cy - hh, cx + hw, cy + hh];
    }
    case 'poly':
      return pointsBox(s.points);
    case 'line':
      return pointsBox([s.from, s.to]);
    case 'curve': {
      const pts: (readonly [number, number])[] = [s.start];
      for (const seg of s.segments) {
        pts.push(seg.cp1, seg.to);
        if (seg.cp2) pts.push(seg.cp2);
      }
      return pointsBox(pts);
    }
  }
}

function pointsBox(pts: readonly (readonly [number, number])[]): Box {
  const box: Box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of pts) {
    box[0] = Math.min(box[0], x);
    box[1] = Math.min(box[1], y);
    box[2] = Math.max(box[2], x);
    box[3] = Math.max(box[3], y);
  }
  return box;
}

const centres = new WeakMap<readonly Shape[], Map<string, [number, number]>>();

/** Bounding-box centre of every named part (all of its shapes together), cached per sprite. */
export function partCentres(parts: readonly Shape[]): Map<string, [number, number]> {
  let out = centres.get(parts);
  if (out) return out;
  const boxes = new Map<string, Box>();
  for (const s of parts) {
    if (!s.part) continue;
    const b = shapeBox(s);
    if (!b.every(Number.isFinite)) continue;
    const prev = boxes.get(s.part);
    boxes.set(s.part, prev
      ? [Math.min(prev[0], b[0]), Math.min(prev[1], b[1]), Math.max(prev[2], b[2]), Math.max(prev[3], b[3])]
      : b);
  }
  out = new Map([...boxes].map(([k, b]) => [k, [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]]));
  centres.set(parts, out);
  return out;
}

const paths = new WeakMap<Shape, Path2D | null>();

/** The outline of a shape, traced once (tracing every frame costs more than filling); null when there is nothing to draw. */
function pathOf(s: Shape): Path2D | null {
  let p = paths.get(s);
  if (p === undefined) paths.set(s, (p = trace(s)));
  return p;
}

function trace(s: Shape): Path2D | null {
  const p = new Path2D();
  switch (s.shape) {
    case 'circle':
      if (!(s.r > 0)) return null;
      p.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      return p;
    case 'ellipse':
      if (!(s.rx > 0 && s.ry > 0)) return null;
      p.ellipse(s.x, s.y, s.rx, s.ry, (s.rotate ?? 0) * DEG, 0, Math.PI * 2);
      return p;
    case 'rect': {
      if (!(s.w > 0 && s.h > 0)) return null;
      // A turned rect is traced around its own centre, where `paintShape` moves the origin.
      const [x, y] = s.rotate ? [-s.w / 2, -s.h / 2] : [s.x, s.y];
      const r = Math.min(Math.max(0, s.round ?? 0) * Math.min(s.w, s.h), s.w / 2, s.h / 2);
      if (r > 0) {
        p.moveTo(x + r, y);
        p.arcTo(x + s.w, y, x + s.w, y + s.h, r);
        p.arcTo(x + s.w, y + s.h, x, y + s.h, r);
        p.arcTo(x, y + s.h, x, y, r);
        p.arcTo(x, y, x + s.w, y, r);
        p.closePath();
      } else {
        p.rect(x, y, s.w, s.h);
      }
      return p;
    }
    case 'poly': {
      if (s.points.length < 2) return null;
      const [p0, ...rest] = s.points;
      p.moveTo(p0![0], p0![1]);
      for (const q of rest) p.lineTo(q[0], q[1]);
      p.closePath();
      return p;
    }
    case 'line':
      p.moveTo(s.from[0], s.from[1]);
      p.lineTo(s.to[0], s.to[1]);
      return p;
    case 'curve':
      if (!s.segments.length) return null;
      p.moveTo(s.start[0], s.start[1]);
      for (const seg of s.segments) {
        if (seg.cp2) p.bezierCurveTo(seg.cp1[0], seg.cp1[1], seg.cp2[0], seg.cp2[1], seg.to[0], seg.to[1]);
        else p.quadraticCurveTo(seg.cp1[0], seg.cp1[1], seg.to[0], seg.to[1]);
      }
      if (s.closed) p.closePath();
      return p;
  }
}

function paintShape(ctx: CanvasRenderingContext2D, s: Shape, team: string): void {
  const path = pathOf(s);
  if (!path) return;
  const turned = s.shape === 'rect' && !!s.rotate;
  if (turned) {
    ctx.save();
    ctx.translate(s.x + s.w / 2, s.y + s.h / 2);
    ctx.rotate(s.rotate! * DEG);
  }
  // An open line/curve with no fill is stroked with its stroke (or its fill, if that's all it has).
  const open = s.shape === 'line' || (s.shape === 'curve' && !s.closed && !s.fill);
  if (!open && (s.fill || !s.stroke)) {
    ctx.fillStyle = resolvePaint(ctx, s.fill ?? '#000000', team);
    ctx.fill(path);
  }
  if (open || s.stroke) {
    ctx.strokeStyle = resolvePaint(ctx, s.stroke ?? s.fill ?? '#000000', team);
    ctx.lineWidth = s.width ?? DEFAULT_STROKE;
    ctx.stroke(path);
  }
  if (turned) ctx.restore();
}

/** The 8 headings, clockwise from +x (y points down), as a 3/4 sprite draws them: a facing, mirrored or not. */
const HEADINGS: readonly (readonly [Facing, boolean])[] = [['e', false], ['se', false], ['s', false], ['se', true], ['e', true], ['ne', true], ['n', false], ['ne', false]];

/** What a sprite shows heading `facing` radians: one drawing, turned (top view) or mirrored (3/4 view). */
export function pose(sprite: Sprite, facing: number | undefined): { drawing: Drawing; turn: number; mirror: boolean } {
  if (sprite.view !== '3/4') return { drawing: sprite, turn: facing ?? 0, mirror: false };
  const i = Math.round((facing ?? Math.PI / 4) / (Math.PI / 4));
  const [f, mirror] = HEADINGS[((i % 8) + 8) % 8]!;
  return { drawing: sprite.facings[f], turn: 0, mirror };
}

/**
 * Draw a sprite. Sprite space is normalized (unit: collision radius 1, facing +x; building:
 * footprint -1..1), y down. A top-view sprite turns to `opts.facing`; a 3/4 one shows the
 * drawing of the nearest of 8 headings. `opts.radius` px is one unit of sprite space, multiplied by the sprite's own `scale`. Parts are drawn in order. Each animation Track moves every shape of
 * its part together: dx/dy in sprite space, rotate (degrees), scale and stretch about the part's
 * bounding-box centre. If the sprite has no tracks at all for the requested animation, its
 * idle animation plays instead.
 */
export function drawSprite(ctx: CanvasRenderingContext2D, sprite: Sprite, opts: DrawOptions): void {
  const k = opts.radius * (sprite.scale ?? 1);
  const { drawing, turn, mirror } = pose(sprite, opts.facing);
  if (!(k > 0) || !drawing.parts?.length) return;
  const transforms = animate(drawing, opts.anim ?? 'idle', opts.time ?? 0);
  const centre = partCentres(drawing.parts);

  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha *= Math.max(0, Math.min(1, opts.alpha));
  ctx.translate(opts.x, opts.y);
  if (turn) ctx.rotate(turn);
  if (mirror) ctx.scale(-1, 1);
  ctx.scale(k, k);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  let held: PartTransform | undefined;
  for (const s of drawing.parts) {
    const tf = s.part ? transforms.get(s.part) : undefined;
    if (held && tf !== held) ctx.restore();
    if (tf && tf !== held) {
      ctx.save();
      if (tf.alpha !== 1) ctx.globalAlpha *= Math.max(0, Math.min(1, tf.alpha));
      const [cx, cy] = centre.get(s.part!) ?? [0, 0];
      ctx.translate(tf.dx + cx, tf.dy + cy);
      if (tf.rotate) ctx.rotate(tf.rotate * DEG);
      if (tf.scale !== 1 || tf.stretch !== 1) ctx.scale(tf.scale / tf.stretch, tf.scale * tf.stretch);
      ctx.translate(-cx, -cy);
    }
    held = tf;
    paintShape(ctx, s, opts.team);
  }
  if (held) ctx.restore();
  ctx.restore();
}
