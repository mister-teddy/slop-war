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
  /** Opacity multiplier 0..1. */
  alpha: number;
}

type Prop = 'dx' | 'dy' | 'rotate' | 'scale' | 'alpha';
const IDENTITY: Record<Prop, number> = { dx: 0, dy: 0, rotate: 0, scale: 1, alpha: 1 };

/**
 * Value of one property at loop position `phase` (0..1). Each property is interpolated
 * linearly between the keys that set it, so a key that only sets `rotate` doesn't pull
 * `dx` back to 0. For looping animations, before the first key and after the last one, the
 * value wraps from the last key to the first; for one-shot (`once = true`, used by 'death'),
 * it clamps at the endpoints. Unset everywhere = identity.
 */
function sample(keys: readonly Keyframe[], prop: Prop, phase: number, once = false): number {
  const pts: [number, number][] = [];
  for (const k of keys) {
    const v = k[prop];
    if (typeof v === 'number' && Number.isFinite(v)) pts.push([k.t, v]);
  }
  if (pts.length === 0) return IDENTITY[prop];
  pts.sort((a, b) => a[0] - b[0]);
  const first = pts[0]!;
  const last = pts[pts.length - 1]!;
  if (pts.length === 1) return first[1];
  if (once) {
    if (phase <= first[0]) return first[1];
    if (phase >= last[0]) return last[1];
  }
  let a: [number, number];
  let b: [number, number];
  if (phase < first[0]) {
    a = [last[0] - 1, last[1]];
    b = first;
  } else if (phase >= last[0]) {
    a = last;
    b = [first[0] + 1, first[1]];
  } else {
    let i = 0;
    while (i < pts.length - 2 && phase >= pts[i + 1]![0]) i++;
    a = pts[i]!;
    b = pts[i + 1]!;
  }
  const span = b[0] - a[0];
  const f = span > 0 ? (phase - a[0]) / span : 0;
  return a[1] + (b[1] - a[1]) * f;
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
  const out: PartTransform = { dx: 0, dy: 0, rotate: 0, scale: 1, alpha: 1 };
  for (const track of tracks) {
    if (track.part !== part) continue;
    const phase = phaseOf(track, time, once);
    out.dx += sample(track.keys, 'dx', phase, once);
    out.dy += sample(track.keys, 'dy', phase, once);
    out.rotate += sample(track.keys, 'rotate', phase, once);
    out.scale *= sample(track.keys, 'scale', phase, once);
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
