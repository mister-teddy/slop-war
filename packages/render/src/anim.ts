import type { Drawing, Keyframe, Track } from '@slopwar/api';

/** The animated offset of one named part at one moment. */
export interface PartTransform {
  /** Sprite-space offset. */
  dx: number;
  dy: number;
  /** Degrees, about the part's bounding-box centre. */
  rotate: number;
  /** About the part's bounding-box centre. */
  scale: number;
  /** Height over `scale`, and `scale` over width. */
  stretch: number;
  /** Opacity multiplier 0..1. */
  alpha: number;
}

const IDENTITY = { dx: 0, dy: 0, rotate: 0, scale: 1, stretch: 1, alpha: 1 } as const satisfies PartTransform;
type Prop = keyof PartTransform;

/** The slope that carries a curve smoothly from slope `a` into slope `b` without overshooting: flat where it turns back. */
const ease = (a: number, b: number): number => (a * b <= 0 ? 0 : (2 * a * b) / (a + b));

/**
 * Value of one property at loop position `phase` (0..1). Each property eases through the keys
 * that set it, so a key that only sets `rotate` doesn't pull `dx` back to 0. For looping
 * animations the value wraps from the last key to the first; for one-shot (`once = true`, used
 * by 'death'), it clamps at the endpoints. Unset everywhere = identity.
 */
function sample(keys: readonly Keyframe[], prop: Prop, phase: number, once = false): number {
  const pts: [number, number][] = [];
  for (const k of keys) {
    const v = k[prop];
    if (typeof v === 'number' && Number.isFinite(v)) pts.push([k.t, v]);
  }
  if (pts.length === 0) return IDENTITY[prop];
  pts.sort((a, b) => a[0] - b[0]);
  const n = pts.length;
  if (n === 1) return pts[0]![1];
  if (once && phase <= pts[0]![0]) return pts[0]![1];
  if (once && phase >= pts[n - 1]![0]) return pts[n - 1]![1];
  /** Key `i`, counting on past either end into the neighbouring loops. */
  const at = (i: number): [number, number] => {
    const lap = Math.floor(i / n);
    const [t, v] = pts[i - lap * n]!;
    return [t + lap, v];
  };
  let i = -1;
  while (i < n - 1 && phase >= at(i + 1)[0]) i++;
  const [t0, v0] = at(i);
  const [t1, v1] = at(i + 1);
  const span = t1 - t0;
  if (!(span > 0)) return v0;
  const slope = (v1 - v0) / span;
  /** Slope of the segment on the far side of key `j`; a loop that ends where it began joins up, one that jumps does not. */
  const beyond = (j: number, step: 1 | -1): number => {
    if (once && (j <= 0 || j >= n - 1)) return slope;
    const [a, b] = [at(j), at(j + step)];
    if (b[0] !== a[0]) return (b[1] - a[1]) / (b[0] - a[0]);
    if (b[1] !== a[1]) return slope;
    const c = at(j + 2 * step);
    return c[0] === b[0] ? 0 : (c[1] - b[1]) / (c[0] - b[0]);
  };
  const [m0, m1] = [ease(beyond(i, -1), slope) * span, ease(slope, beyond(i + 1, 1)) * span];
  const f = (phase - t0) / span;
  const [f2, f3] = [f * f, f * f * f];
  return (2 * f3 - 3 * f2 + 1) * v0 + (f3 - 2 * f2 + f) * m0 + (3 * f2 - 2 * f3) * v1 + (f3 - f2) * m1;
}

/** Position within a track's loop (0..1) at `time` seconds. */
function phaseOf(track: Track, time: number, once = false): number {
  if (!(track.period > 0)) return 0;
  if (once) return Math.max(0, Math.min(1, time / track.period));
  const p = (time / track.period) % 1;
  return p < 0 ? p + 1 : p;
}

/**
 * Combined transform of `part` from every track that animates it: offsets and rotations
 * add up, scales and alphas multiply.
 */
export function partTransform(tracks: readonly Track[], part: string, time: number, once = false): PartTransform {
  const out: PartTransform = { ...IDENTITY };
  for (const track of tracks) {
    if (track.part !== part) continue;
    const phase = phaseOf(track, time, once);
    out.dx += sample(track.keys, 'dx', phase, once);
    out.dy += sample(track.keys, 'dy', phase, once);
    out.rotate += sample(track.keys, 'rotate', phase, once);
    out.scale *= sample(track.keys, 'scale', phase, once);
    out.stretch *= sample(track.keys, 'stretch', phase, once);
    out.alpha *= sample(track.keys, 'alpha', phase, once);
  }
  return out;
}

/** Transforms of every animated part of a sprite for one animation at `time` seconds. A sprite
 * with no tracks for `anim` (e.g. a building asked to 'attack') plays its idle tracks instead;
 * 'death' runs one-shot without wrapping. */
export function animate(sprite: Drawing, anim: 'idle' | 'move' | 'attack' | 'death', time: number): Map<string, PartTransform> {
  const once = anim === 'death';
  const tracks = once ? (sprite.anim?.death ?? []) : (sprite.anim?.[anim] ?? sprite.anim?.idle ?? []);
  const out = new Map<string, PartTransform>();
  for (const t of tracks) {
    if (!out.has(t.part)) out.set(t.part, partTransform(tracks, t.part, time, once));
  }
  return out;
}
