// Procedural art and synth sounds for the Plants. Everything is seen from above, facing +x:
// roots/stems at -x, crowns/blossoms/thorns at +x. Petals, fronds and bark use team colours
// so ownership is always readable.
import type { Color, Paint, Shape, Sound, Sounds, Sprite, Track } from '@slopwars/api';

const r2 = (v: number) => Math.round(v * 100) / 100;

export interface SproutOpts {
  /** Radius of the central core/stem. */
  r?: number;
  body?: Paint;
  leaf?: Paint;
  /** Number of radial leaves/petals. */
  leaves?: number;
  /** Length of each leaf/petal from centre. */
  leafLen?: number;
  leafW?: number;
  /** Centre blossom/seed colour. */
  core?: Paint;
  coreR?: number;
  under?: Shape[];
  over?: Shape[];
}

/** A top-down botanical creature. Named parts: leaves, body, head (front crown/maw). */
export function sprout(o: SproutOpts = {}): Shape[] {
  const r = o.r ?? 0.5;
  const n = o.leaves ?? 5;
  const leafLen = Math.min(o.leafLen ?? 0.95, 1.45);
  const leafW = o.leafW ?? 0.24;
  const leaf = o.leaf ?? '#3c7a34';
  const parts: Shape[] = [...(o.under ?? [])];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const cx = r2(Math.cos(a) * (leafLen * 0.55));
    const cy = r2(Math.sin(a) * (leafLen * 0.55));
    parts.push({
      part: 'leaves', shape: 'ellipse', x: cx, y: cy,
      rx: r2(leafLen * 0.5), ry: leafW, rotate: Math.round((a * 180) / Math.PI),
      fill: leaf, stroke: '#1d4218', width: 0.03,
    });
  }
  parts.push({ part: 'body', shape: 'circle', x: 0, y: 0, r, fill: o.body ?? 'team', stroke: '#1d4218', width: 0.04 });
  parts.push({ part: 'head', shape: 'circle', x: r2(r * 0.45), y: 0, r: o.coreR ?? r2(r * 0.5), fill: o.core ?? 'team-light' });
  parts.push(...(o.over ?? []));
  return parts;
}

const track = (part: string, period: number, keys: Track['keys']): Track => ({ part, period, keys });
export const sway = (part: string, period = 2.4, deg = 6): Track =>
  track(part, period, [{ t: 0, rotate: 0 }, { t: 0.25, rotate: deg }, { t: 0.75, rotate: -deg }, { t: 1, rotate: 0 }]);
export const pulse = (part: string, period = 2, scale = 1.07): Track =>
  track(part, period, [{ t: 0, scale: 1 }, { t: 0.5, scale }, { t: 1, scale: 1 }]);
export const lunge = (part: string, period = 0.35, dx = 0.22): Track =>
  track(part, period, [{ t: 0, dx: 0 }, { t: 0.3, dx }, { t: 0.6, dx: -0.05 }, { t: 1, dx: 0 }]);
export const recoil = (part: string, period = 0.4, dx = -0.15): Track =>
  track(part, period, [{ t: 0, dx: 0 }, { t: 0.2, dx }, { t: 1, dx: 0 }]);

/** Animations for a crawling/rooting ground plant. */
export function crawlerAnim(speed = 1, reach = 0.22): Sprite['anim'] {
  return {
    idle: [sway('leaves', 2.4, 5), pulse('body', 2.2, 1.04)],
    move: [sway('leaves', 0.45 / speed, 12), track('body', 0.45 / speed, [{ t: 0, dy: 0 }, { t: 0.5, dy: 0.04 }, { t: 1, dy: 0 }])],
    attack: [lunge('head', 0.35, reach), pulse('leaves', 0.35, 1.12)],
  };
}

/** Animations for a drifting/floating botanical flyer. */
export function drifterAnim(period = 0.8, reach = 0.2): Sprite['anim'] {
  return {
    idle: [sway('leaves', period * 2.5, 8), pulse('body', period * 2, 1.06)],
    move: [sway('leaves', period, 16), pulse('leaves', period, 0.9)],
    attack: [lunge('head', 0.4, reach), pulse('leaves', 0.4, 1.15)],
  };
}

// ---------------------------------------------------------------------------
// Sounds: organic rustles, snaps, spore pops and timber booms.
// ---------------------------------------------------------------------------

export const rustle = (f: number): Sound => [
  { wave: 'noise', duration: 0.14, gain: 0.28, filter: { type: 'bandpass', freq: f } },
  { wave: 'triangle', freq: [f * 0.4, f * 0.6], duration: 0.08, gain: 0.22 },
];
export const snap = (f: number): Sound => [
  { wave: 'noise', duration: 0.08, gain: 0.4, filter: { type: 'highpass', freq: f } },
  { wave: 'saw', freq: [f * 0.7, f * 0.25], duration: 0.12, gain: 0.3, filter: { type: 'lowpass', freq: f * 1.5 } },
];
export const pop = (f: number): Sound => [
  { wave: 'sine', freq: [f, f * 0.25], duration: 0.25, gain: 0.5 },
  { wave: 'noise', duration: 0.3, gain: 0.4, filter: { type: 'lowpass', freq: 1000 } },
];
export const chime = (f: number): Sound => [
  { wave: 'sine', freq: [f, f * 1.15], duration: 0.25, attack: 0.04, gain: 0.35 },
  { wave: 'triangle', freq: [f * 1.5, f * 1.3], duration: 0.3, delay: 0.12, gain: 0.25 },
];
export const timberBoom = (f: number): Sound => [
  { wave: 'sine', freq: [f, f * 0.55], duration: 0.55, attack: 0.04, gain: 0.6 },
  { wave: 'triangle', freq: [f * 1.8, f * 0.9], duration: 0.45, gain: 0.28 },
  { wave: 'noise', duration: 0.25, gain: 0.2, filter: { type: 'lowpass', freq: 380 } },
];
export const witherDeath = (f: number): Sound => [
  { wave: 'noise', duration: 0.35, gain: 0.3, filter: { type: 'bandpass', freq: f } },
  { wave: 'triangle', freq: [f * 0.5, f * 0.15], duration: 0.4, gain: 0.3 },
];

export const voice = (attack: Sound, death: Sound, ready: Sound, ability?: Record<string, Sound>): Sounds =>
  ability ? { attack, death, ready, ability } : { attack, death, ready };

// ---------------------------------------------------------------------------
// Buildings: living root beds, canopies and seed pods on spreading moss.
// ---------------------------------------------------------------------------

const BARK: Color = '#4f3b26';
const MOSS: Color = '#2f6a2e';

/** A round root-ringed living bed with team-coloured heartwood. */
export function rootBed(r: number, extra: Shape[] = []): Shape[] {
  const rr = Math.min(r, 1.5);
  return [
    { part: 'roots', shape: 'circle', x: 0, y: 0, r: rr, fill: MOSS, stroke: BARK, width: 0.08 },
    { part: 'roots', shape: 'line', from: [r2(-rr * 0.95), 0], to: [r2(rr * 0.95), 0], stroke: BARK, width: 0.07 },
    { part: 'roots', shape: 'line', from: [0, r2(-rr * 0.95)], to: [0, r2(rr * 0.95)], stroke: BARK, width: 0.07 },
    { part: 'heart', shape: 'circle', x: 0, y: 0, r: r2(rr * 0.65), fill: 'team-dark', stroke: 'team', width: 0.06 },
    ...extra,
  ];
}

/** Cluster of glowing seed pods at (x, y). */
export const pods = (x: number, y: number, s = 1): Shape[] => [
  { part: 'pods', shape: 'ellipse', x: r2(x - 0.2 * s), y: r2(y + 0.12 * s), rx: r2(0.18 * s), ry: r2(0.13 * s), rotate: 20, fill: '#b8e868', stroke: '#3c6a20', width: 0.02 },
  { part: 'pods', shape: 'ellipse', x: r2(x + 0.18 * s), y: r2(y + 0.1 * s), rx: r2(0.18 * s), ry: r2(0.13 * s), rotate: -15, fill: 'team-light', stroke: '#3c6a20', width: 0.02 },
  { part: 'pods', shape: 'ellipse', x: r2(x), y: r2(y - 0.18 * s), rx: r2(0.17 * s), ry: r2(0.13 * s), rotate: 80, fill: '#d8f290', stroke: '#3c6a20', width: 0.02 },
];

export const buildingSounds = (f: number): Sounds => ({
  ready: rustle(f),
  death: [{ wave: 'noise', duration: 0.7, gain: 0.45, filter: { type: 'lowpass', freq: 550 } }, ...witherDeath(f)],
});
