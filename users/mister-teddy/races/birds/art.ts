// Procedural art and synth sounds for the Birds. Everything is seen from above, facing +x:
// tail at -x, head and beak at +x, wings either folded along the body (ground birds that run
// and hop) or spread wide (flyers). Bodies are team-coloured so ownership is always readable.
import type { Color, Paint, Shape, Sound, Sounds, TopSprite, Track } from '@slopwar/api';

const EYE: Color = '#111111';
const r2 = (v: number) => Math.round(v * 100) / 100;

export interface BirdOpts {
  /** Half-length of the body ellipse. */
  len?: number;
  /** Half-width of the body ellipse. */
  wid?: number;
  body?: Paint;
  head?: Paint;
  headR?: number;
  /** Head centre on the x axis (default: front of the body). */
  headX?: number;
  beak?: Color;
  beakLen?: number;
  beakW?: number;
  /** Folded wings for walkers, spread wings for flyers. */
  wings?: 'folded' | 'spread';
  wing?: Paint;
  /** Half-span of spread wings. */
  span?: number;
  tail?: Paint;
  tailLen?: number;
  tailW?: number;
  /** Shapes under the body (legs, neck, shadows). */
  under?: Shape[];
  /** Shapes on top of everything (crests, casques, pouches). */
  over?: Shape[];
}

/** A top-down bird. Named parts: body, wingL, wingR, tail, head (head, eyes and beak). */
export function bird(o: BirdOpts = {}): Shape[] {
  const len = o.len ?? 0.7;
  const wid = o.wid ?? 0.42;
  const headR = o.headR ?? 0.3;
  const hx = o.headX ?? len * 0.95;
  const beakLen = o.beakLen ?? 0.3;
  const beakW = o.beakW ?? headR * 0.4;
  const tailLen = o.tailLen ?? 0.35;
  const tailW = o.tailW ?? wid * 0.8;
  const wing = o.wing ?? 'team-dark';
  const span = Math.min(o.span ?? 1.3, 1.55);
  const parts: Shape[] = [...(o.under ?? [])];
  parts.push({
    part: 'tail', shape: 'poly', fill: o.tail ?? 'team-dark',
    points: [[r2(-len * 0.7), r2(wid * 0.45)], [r2(-len - tailLen), r2(tailW)], [r2(-len - tailLen * 0.8), 0], [r2(-len - tailLen), r2(-tailW)], [r2(-len * 0.7), r2(-wid * 0.45)]],
  });
  if (o.wings === 'spread') {
    const wl: [number, number][] = [[0.3, r2(wid * 0.6)], [0.15, r2(span * 0.55)], [-0.05, span], [-0.3, r2(span * 0.97)], [-0.25, r2(span * 0.75)], [-0.45, r2(span * 0.6)], [-0.4, r2(wid * 0.6)]];
    parts.push({ part: 'wingL', shape: 'poly', fill: wing, stroke: '#00000055', width: 0.03, points: wl });
    parts.push({ part: 'wingR', shape: 'poly', fill: wing, stroke: '#00000055', width: 0.03, points: wl.map(([x, y]) => [x, -y]) });
  } else {
    parts.push({ part: 'wingL', shape: 'ellipse', x: r2(-len * 0.15), y: r2(wid * 0.55), rx: r2(len * 0.8), ry: r2(wid * 0.5), rotate: 8, fill: wing });
    parts.push({ part: 'wingR', shape: 'ellipse', x: r2(-len * 0.15), y: r2(-wid * 0.55), rx: r2(len * 0.8), ry: r2(wid * 0.5), rotate: -8, fill: wing });
  }
  parts.push({ part: 'body', shape: 'ellipse', x: 0, y: 0, rx: len, ry: wid, fill: o.body ?? 'team', stroke: '#00000044', width: 0.03 });
  parts.push({ part: 'head', shape: 'circle', x: r2(hx), y: 0, r: headR, fill: o.head ?? 'team-light' });
  parts.push({
    part: 'head', shape: 'poly', fill: o.beak ?? '#e8b23a',
    points: [[r2(hx + headR * 0.75), r2(beakW)], [r2(hx + headR + beakLen), 0], [r2(hx + headR * 0.75), r2(-beakW)]],
  });
  parts.push({ part: 'head', shape: 'circle', x: r2(hx + headR * 0.3), y: r2(headR * 0.55), r: 0.06, fill: EYE });
  parts.push({ part: 'head', shape: 'circle', x: r2(hx + headR * 0.3), y: r2(-headR * 0.55), r: 0.06, fill: EYE });
  parts.push(...(o.over ?? []));
  return parts;
}

const track = (part: string, period: number, keys: Track['keys']): Track => ({ part, period, keys });
const bob = (period: number, dx: number) => track('head', period, [{ t: 0, dx: 0 }, { t: 0.5, dx }, { t: 1, dx: 0 }]);
const peck = (period: number, dx: number) => track('head', period, [{ t: 0, dx: 0 }, { t: 0.3, dx }, { t: 0.6, dx: -0.05 }, { t: 1, dx: 0 }]);
const wag = (period: number, deg: number) => track('tail', period, [{ t: 0, rotate: 0 }, { t: 0.25, rotate: deg }, { t: 0.75, rotate: -deg }, { t: 1, rotate: 0 }]);
const flap = (wingPart: string, period: number, min: number) =>
  track(wingPart, period, [{ t: 0, scale: 1 }, { t: 0.5, scale: min }, { t: 1, scale: 1 }]);
const shuffle = (wingPart: string, period: number, dy: number) =>
  track(wingPart, period, [{ t: 0, dy: 0 }, { t: 0.5, dy }, { t: 1, dy: 0 }]);

/** Animations for a bird that walks / hops: head bobs, tail wags, wings ruffle, pecks. */
export function walkerAnim(speed = 1, peckReach = 0.25): TopSprite['anim'] {
  return {
    idle: [bob(1.4, 0.05), wag(2, 6), shuffle('wingL', 2.2, 0.03), shuffle('wingR', 2.2, -0.03)],
    move: [bob(0.4 / speed, 0.1), wag(0.4 / speed, 12), track('body', 0.4 / speed, [{ t: 0, dy: 0 }, { t: 0.5, dy: 0.04 }, { t: 1, dy: 0 }])],
    attack: [peck(0.35, peckReach), shuffle('wingL', 0.35, 0.08), shuffle('wingR', 0.35, -0.08)],
  };
}

/** Animations for a flyer: slow glide flaps when idle, fast flaps on the move, a lunge to attack. */
export function flyerAnim(flapPeriod = 0.35, lunge = 0.2): TopSprite['anim'] {
  return {
    idle: [flap('wingL', flapPeriod * 3, 0.85), flap('wingR', flapPeriod * 3, 0.85), bob(1.6, 0.04)],
    move: [flap('wingL', flapPeriod, 0.55), flap('wingR', flapPeriod, 0.55), wag(flapPeriod * 2, 5)],
    attack: [peck(0.4, lunge), flap('wingL', 0.4, 0.7), flap('wingR', 0.4, 0.7), wag(0.4, 10)],
  };
}

// ---------------------------------------------------------------------------
// Sounds
// ---------------------------------------------------------------------------

/** Two quick rising sine chirps (sparrows, finches). */
export const chirp = (f: number): Sound => [
  { wave: 'sine', freq: [f, f * 1.6], duration: 0.06, gain: 0.35 },
  { wave: 'sine', freq: [f * 1.1, f * 1.8], duration: 0.05, delay: 0.08, gain: 0.3 },
];
/** A harsh, falling bandpassed saw (crows, magpies, herons). */
export const caw = (f: number, n = 2): Sound =>
  Array.from({ length: Math.min(n, 3) }, (_, i) => ({
    wave: 'saw' as const, freq: [f, f * 0.7] as [number, number], duration: 0.2, delay: i * 0.28, gain: 0.35,
    filter: { type: 'bandpass' as const, freq: f * 2 },
  }));
/** Soft falling double hoot (owls). */
export const hoot = (f: number): Sound => [
  { wave: 'sine', freq: [f, f * 0.88], duration: 0.28, attack: 0.05, gain: 0.45 },
  { wave: 'sine', freq: [f * 0.95, f * 0.8], duration: 0.4, delay: 0.38, attack: 0.05, gain: 0.45 },
];
/** A raptor's piercing descending scream. */
export const screech = (f: number): Sound => [
  { wave: 'saw', freq: [f * 1.3, f * 0.8], duration: 0.45, gain: 0.3, filter: { type: 'highpass', freq: f * 0.6 } },
  { wave: 'noise', duration: 0.3, gain: 0.12, filter: { type: 'bandpass', freq: f * 2 } },
];
/** A deep booming call (cassowary, roc). */
export const boom = (f: number): Sound => [
  { wave: 'sine', freq: [f, f * 0.6], duration: 0.6, attack: 0.05, gain: 0.6 },
  { wave: 'triangle', freq: [f * 2, f * 1.1], duration: 0.5, gain: 0.25 },
  { wave: 'noise', duration: 0.25, gain: 0.15, filter: { type: 'lowpass', freq: 400 } },
];
/** Rapid wooden drumming (woodpecker). */
export const drum = (f: number): Sound =>
  Array.from({ length: 6 }, (_, i) => ({ wave: 'square' as const, freq: f, duration: 0.03, delay: i * 0.06, gain: 0.3, filter: { type: 'lowpass' as const, freq: 1200 } }));
/** Feathery burst (explosions, takeoffs). */
export const burst = (f: number): Sound => [
  { wave: 'noise', duration: 0.4, gain: 0.5, filter: { type: 'lowpass', freq: 900 } },
  { wave: 'sine', freq: [f, 40], duration: 0.35, gain: 0.5 },
];
/** Falling squawk plus a puff of feathers. */
export const squawkDeath = (f: number): Sound => [
  { wave: 'saw', freq: [f, f * 0.35], duration: 0.4, gain: 0.35, filter: { type: 'lowpass', freq: f * 3 } },
  { wave: 'noise', duration: 0.2, delay: 0.1, gain: 0.2, filter: { type: 'highpass', freq: 2000 } },
];

export const voice = (attack: Sound, death: Sound, ready: Sound, ability?: Record<string, Sound>): Sounds =>
  ability ? { attack, death, ready, ability } : { attack, death, ready };

// ---------------------------------------------------------------------------
// Buildings: woven twig mounds on the nesting ground.
// ---------------------------------------------------------------------------

const TWIG: Color = '#6b4a2b';
const STRAW: Color = '#b08a52';

/** A round woven mound with a team-coloured lining. Named parts: mound, lining, twigs. */
export function mound(r: number, extra: Shape[] = []): Shape[] {
  const rr = Math.min(r, 1.5);
  return [
    { part: 'mound', shape: 'circle', x: 0, y: 0, r: rr, fill: TWIG, stroke: '#3d2914', width: 0.05 },
    { part: 'twigs', shape: 'line', from: [r2(-rr * 0.9), r2(-rr * 0.3)], to: [r2(rr * 0.9), r2(rr * 0.2)], stroke: STRAW, width: 0.06 },
    { part: 'twigs', shape: 'line', from: [r2(-rr * 0.5), r2(rr * 0.8)], to: [r2(rr * 0.6), r2(-rr * 0.7)], stroke: STRAW, width: 0.06 },
    { part: 'twigs', shape: 'line', from: [r2(-rr * 0.8), r2(rr * 0.45)], to: [r2(rr * 0.3), r2(-rr * 0.85)], stroke: STRAW, width: 0.05 },
    { part: 'lining', shape: 'circle', x: 0, y: 0, r: r2(rr * 0.68), fill: 'team-dark', stroke: 'team', width: 0.06 },
    ...extra,
  ];
}

/** Clutch of eggs at (x, y). */
export const eggs = (x: number, y: number, s = 1): Shape[] => [
  { part: 'eggs', shape: 'ellipse', x: r2(x - 0.2 * s), y: r2(y + 0.12 * s), rx: r2(0.17 * s), ry: r2(0.13 * s), rotate: 20, fill: 'team-light', stroke: '#00000033', width: 0.02 },
  { part: 'eggs', shape: 'ellipse', x: r2(x + 0.18 * s), y: r2(y + 0.1 * s), rx: r2(0.17 * s), ry: r2(0.13 * s), rotate: -15, fill: 'team-light', stroke: '#00000033', width: 0.02 },
  { part: 'eggs', shape: 'ellipse', x: r2(x), y: r2(y - 0.17 * s), rx: r2(0.17 * s), ry: r2(0.13 * s), rotate: 80, fill: '#f3ecd8', stroke: '#00000033', width: 0.02 },
];

export const wobble = (part: string, period = 2.4, deg = 5): Track =>
  track(part, period, [{ t: 0, rotate: 0 }, { t: 0.25, rotate: deg }, { t: 0.75, rotate: -deg }, { t: 1, rotate: 0 }]);
export const pulse = (part: string, period = 2, scale = 1.06): Track =>
  track(part, period, [{ t: 0, scale: 1 }, { t: 0.5, scale }, { t: 1, scale: 1 }]);
export const recoil = (part: string, period = 0.4, dx = -0.15): Track =>
  track(part, period, [{ t: 0, dx: 0 }, { t: 0.2, dx }, { t: 1, dx: 0 }]);

export const buildingSounds = (f: number): Sounds => ({
  ready: chirp(f),
  death: [{ wave: 'noise', duration: 0.8, gain: 0.5, filter: { type: 'lowpass', freq: 600 } }, ...squawkDeath(f / 2)],
});
