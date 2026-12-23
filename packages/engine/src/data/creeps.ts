// The creeps: wild animals that guard camps. Plain unit data like any race's, drawn with the API kit.
import type { Clips, Sound, Track, UnitDef } from '@slopwar/api';
import { TAU, UP, add, bob3, driftClips, falls, lunge3, pens, sway, throb, walkClips, type Fill, type Tones, type V3, type View } from '@slopwar/api/kit';
import type { CampSize } from '../map/gamemap.ts';
import { dcos, dsin } from '../math.ts';

/** Share of a creep's worth its killer gets in minerals. */
export const BOUNTY = 0.2;

const INK = '#1d2119';
const PAINT: Tones = ['team-light', 'team-dark'];
const BONE: Tones = ['#fff7dd', '#c9b88c'];
const MOSS: Tones = ['#a5c957', '#4f7a2c'];
const ROCK: Tones = ['#b3ab9a', '#5f594e'];
const TOAD: Tones = ['#9fae5a', '#4c5a2b'];
const TOAD_BELLY: Tones = ['#f1e4ae', '#b79f62'];
const NEWT: Tones = ['#4b4a58', '#1f1e2a'];
const NEWT_BELLY: Tones = ['#ffa34a', '#d2541c'];
const CROC: Tones = ['#7f9a63', '#3a5136'];
const CROC_BELLY: Tones = ['#e9e0b4', '#ab9b62'];
const AXO: Tones = ['#ffe3e6', '#e79aac'];
const GILL: Tones = ['#ff8fae', '#c93f72'];
const SKIN: Tones = ['#c3b184', '#6d5d3b'];
const BASIL: Tones = ['#63b5a4', '#1f5a5c'];
const BASIL_BELLY: Tones = ['#f3e2a0', '#bd9445'];

const croak: Sound = [{ wave: 'square', freq: [150, 90], duration: 0.18, gain: 0.35 }, { wave: 'square', freq: [120, 70], duration: 0.2, gain: 0.3, delay: 0.12 }];
const hiss: Sound = [{ wave: 'noise', freq: [3800, 1600], duration: 0.3, gain: 0.35 }];
const roar: Sound = [{ wave: 'saw', freq: [110, 55], duration: 0.45, gain: 0.45 }, { wave: 'noise', freq: [700, 260], duration: 0.4, gain: 0.35 }];
const chime: Sound = [{ wave: 'sine', freq: [880, 1320], duration: 0.3, gain: 0.3 }];

const { model: art } = pens(INK);
/** Both sides of the body: right, then left. */
const SIDES = [1, -1] as const;

/** A short bent leg ending in a flat foot. */
function leg(v: View, part: string, hip: V3, foot: V3, r: number, fill: Fill): void {
  const knee: V3 = [(hip[0] + foot[0]) / 2, foot[1] * 1.08, Math.max(hip[2], foot[2]) * 0.92];
  v.tube([hip, knee, foot], [r, r * 0.95, r * 0.75], fill, { part, near: v.near(foot) });
  v.mass([{ at: add(foot, [r * 0.6, 0, 0.02]), r: [r * 1.25, r * 0.95, r * 0.55] }], fill, { part, near: v.near(foot) + 0.01 });
}

const legs = (v: View, list: readonly (readonly [hip: V3, foot: V3])[], r: number, fill: Fill): void =>
  list.forEach(([hip, foot], i) => SIDES.forEach((y, k) => leg(v, (i + k) % 2 ? 'legs-b' : 'legs-a', [hip[0], hip[1] * y, hip[2]], [foot[0], foot[1] * y, foot[2]], r, fill)));

function toadArt(v: View): Clips {
  legs(v, [[[0.34, 0.3, 0.34], [0.52, 0.46, 0.05]], [[-0.4, 0.36, 0.34], [-0.34, 0.66, 0.05]]], 0.13, TOAD);
  const body = v.mass([{ at: [-0.22, 0, 0.46], r: [0.52, 0.54, 0.42], pitch: 16 }, { at: [0.2, 0, 0.5], r: [0.44, 0.5, 0.36] }], TOAD, { part: 'body' });
  v.mass([{ at: [0.34, 0, 0.3], r: [0.32, 0.4, 0.2] }], TOAD_BELLY, { part: 'throat', near: v.onto(body, [1, 0, -0.1], 40) });
  for (const [x, y, z, s] of [[-0.4, 0.2, 0.84, 0.09], [-0.5, -0.18, 0.8, 0.11], [-0.16, -0.34, 0.86, 0.08], [-0.1, 0.36, 0.84, 0.07], [-0.66, 0.06, 0.62, 0.08]] as const) v.mass([{ at: [x, y, z], r: s }], ['#c9cc74', '#6f7a35'], { part: 'body', near: v.onto(body, [x, y, z], 50) });
  v.blade([-0.62, 0, 0.8], [0.24, 0, 0.92], 0.13, UP, PAINT, { part: 'body', near: v.onto(body, UP, 45), stroke: false });
  // one long grin
  if (v.sees([1, 0, 0.1]) > -0.3) v.curve([[0.34, 0.47, 0.52], [0.64, 0.24, 0.42], [0.68, 0, 0.4], [0.64, -0.24, 0.42], [0.34, -0.47, 0.52]], INK, 0.035, { part: 'body', near: v.onto(body, [1, 0, 0.1], 60) });
  for (const y of SIDES) {
    const eye = v.mass([{ at: [0.28, 0.27 * y, 0.86], r: 0.17 }], TOAD, { part: 'eyes' });
    v.eye(eye, [0.4, 0.31 * y, 0.9], [0.9, 0.42 * y, 0.25], 0.11, { part: 'eyes', white: '#ffcf4a' });
  }
  const hop = (part: string, t: number): Track => v.track(part, t, [{ t: 0, move: [0, 0, 0] }, { t: 0.35, move: [0.08, 0, 0.3] }, { t: 0.7, move: [0, 0, 0] }, { t: 1, move: [0, 0, 0] }]);
  const puff = throb('throat', 1.1, 1.22);
  return {
    idle: [puff, bob3(v, 'eyes', 2.2, 0.02)],
    move: ['body', 'throat', 'eyes', 'legs-a', 'legs-b'].map((p) => hop(p, 0.55)),
    attack: [lunge3(v, 'body', 0.7, 0.24), lunge3(v, 'eyes', 0.7, 0.24), lunge3(v, 'throat', 0.7, 0.24)],
    death: falls(v, ['body', 'throat', 'eyes', 'legs-a', 'legs-b'], {}),
  };
}

function newtArt(v: View): Clips {
  legs(v, [[[0.3, 0.14, 0.24], [0.42, 0.42, 0.04]], [[-0.3, 0.14, 0.24], [-0.36, 0.42, 0.04]]], 0.075, NEWT);
  v.tube([[-0.4, 0, 0.28], [-0.78, 0.14, 0.2], [-1.05, -0.06, 0.16], [-1.32, 0.1, 0.24]], [0.2, 0.15, 0.1, 0.02], NEWT, { part: 'tail' });
  const body = v.mass([{ at: [-0.24, 0, 0.3], r: [0.36, 0.25, 0.22] }, { at: [0.2, 0, 0.32], r: [0.36, 0.27, 0.23] }], NEWT, { part: 'body' });
  for (const [x, y] of [[0.3, 0.17], [0.06, -0.18], [-0.16, 0.18], [-0.38, -0.14]] as const) v.disc([x, y, 0.49], [0, y * 1.6, 1], 0.075, '#ff8a2e', { part: 'body', near: v.onto(body, [0, y, 1], 30) });
  v.blade([-0.58, 0, 0.5], [0.34, 0, 0.56], 0.07, UP, PAINT, { part: 'body', near: v.onto(body, UP, 40), stroke: false });
  const skull = v.lathe([0.42, 0, 0.38], [0.52, 0, 0.02], [[0, 0.2], [0.35, 0.27], [0.75, 0.2], [1, 0.08]], NEWT, { part: 'head', flat: 0.72 });
  v.lathe([0.5, 0, 0.29], [0.42, 0, 0.0], [[0, 0.16], [0.4, 0.2], [1, 0.06]], NEWT_BELLY, { part: 'head', flat: 0.4, near: v.onto(skull, [0.6, 0, -0.5], 20) });
  for (const y of SIDES) {
    v.eye(skull, [0.62, 0.2 * y, 0.52], [0.5, 0.75 * y, 0.45], 0.085, { part: 'head', white: '#ffb347' });
    // the ember it is about to spit lights its cheeks
    v.glow([0.8, 0.17 * y, 0.36], 0.17, '#ff7a1a', { part: 'ember', near: v.onto(skull, [0.4, y, 0], 25) });
  }
  const wag = (t: number, a: number): Track => v.track('tail', t, [{ t: 0, roll: -a, move: [0, 0.05, 0] }, { t: 0.5, roll: a, move: [0, -0.05, 0] }, { t: 1, roll: -a, move: [0, 0.05, 0] }]);
  const spit = throb('ember', 0.9, 1.5);
  return walkClips(v, { period: 0.34, stride: 0.12, parts: ['tail', 'ember'], idle: [wag(2.2, 5), spit], move: [wag(0.34, 9)], attack: [v.track('head', 0.8, [{ t: 0, move: [0, 0, 0] }, { t: 0.3, move: [-0.1, 0, 0.08] }, { t: 0.42, move: [0.16, 0, 0] }, { t: 1, move: [0, 0, 0] }]), throb('ember', 0.8, 2)] });
}

function crocArt(v: View): Clips {
  legs(v, [[[0.36, 0.28, 0.4], [0.46, 0.56, 0.05]], [[-0.36, 0.28, 0.4], [-0.38, 0.58, 0.05]]], 0.13, CROC);
  v.tube([[-0.5, 0, 0.42], [-0.92, 0, 0.32], [-1.3, 0.12, 0.22], [-1.6, -0.02, 0.2]], [0.32, 0.22, 0.13, 0.03], CROC, { part: 'tail' });
  for (const [x, z, h] of [[-0.72, 0.62, 0.15], [-0.98, 0.5, 0.13], [-1.24, 0.38, 0.1]] as const) v.face([[x - 0.1, 0, z], [x + 0.1, 0, z + 0.02], [x - 0.08, 0, z + h]], BONE, { part: 'tail', both: true, near: v.near([x, 0, z]) + 0.12 });
  const body = v.mass([{ at: [-0.26, 0, 0.46], r: [0.46, 0.4, 0.34] }, { at: [0.24, 0, 0.5], r: [0.44, 0.42, 0.34] }], CROC, { part: 'body' });
  for (const x of [0.34, 0.06, -0.22, -0.5]) for (const y of SIDES) v.lathe([x, 0.15 * y, 0.76], [-0.08, 0.04 * y, 0.18], [[0, 0.075], [1, 0.005]], BONE, { part: 'body', near: v.onto(body, [0, y * 0.3, 1], 40), width: 0.02 });
  v.blade([-0.5, 0.26, 0.72], [0.4, 0.26, 0.78], 0.07, [0, 0.8, 0.8], PAINT, { part: 'body', near: v.onto(body, [0, 0.8, 0.8], 30), stroke: false });
  v.blade([-0.5, -0.26, 0.72], [0.4, -0.26, 0.78], 0.07, [0, -0.8, 0.8], PAINT, { part: 'body', near: v.onto(body, [0, -0.8, 0.8], 30), stroke: false });
  // jaws: the lower one drops, the upper one lifts
  const low = v.lathe([0.52, 0, 0.4], [0.86, 0, -0.08], [[0, 0.24], [0.3, 0.22], [0.85, 0.15], [1, 0.07]], CROC_BELLY, { part: 'jaw', flat: 0.45 });
  const top = v.lathe([0.46, 0, 0.58], [0.98, 0, -0.04], [[0, 0.28], [0.22, 0.3], [0.5, 0.18], [0.88, 0.17], [1, 0.08]], CROC, { part: 'head', flat: 0.55, near: Math.max(low + 0.01, v.near([0.95, 0, 0.6])) });
  for (const y of SIDES) {
    for (const x of [0.86, 1.04, 1.22]) v.face([[x - 0.05, 0.17 * y, 0.5], [x + 0.05, 0.16 * y, 0.5], [x, 0.17 * y, 0.37]], BONE, { part: 'head', both: true, near: v.onto(top, [0.2, y, 0], 10), width: 0.012 });
    const brow = v.mass([{ at: [0.66, 0.19 * y, 0.78], r: 0.12 }], CROC, { part: 'head', near: v.onto(top, [0, y * 0.4, 1], 20) });
    v.eye(brow, [0.74, 0.24 * y, 0.81], [0.7, 0.7 * y, 0.25], 0.07, { part: 'head', white: '#f7d23e' });
    v.disc([1.36, 0.06 * y, 0.65], [0.5, 0, 1], 0.03, INK, { part: 'head', near: v.onto(top, UP, 20) });
  }
  const snap: Track[] = [
    v.track('head', 0.7, [{ t: 0, move: [0, 0, 0], pitch: 0 }, { t: 0.28, move: [0.02, 0, 0.14], pitch: 24 }, { t: 0.42, move: [0.24, 0, 0], pitch: -4 }, { t: 1, move: [0, 0, 0], pitch: 0 }]),
    v.track('jaw', 0.7, [{ t: 0, move: [0, 0, 0], pitch: 0 }, { t: 0.28, move: [0.02, 0, -0.08], pitch: -16 }, { t: 0.42, move: [0.24, 0, 0], pitch: 0 }, { t: 1, move: [0, 0, 0], pitch: 0 }]),
  ];
  return walkClips(v, { period: 0.5, stride: 0.13, parts: ['jaw', 'tail'], idle: [bob3(v, 'jaw', 1.8, 0.01), sway('tail', 2.6, 4)], move: [bob3(v, 'jaw', 0.25, 0.04), sway('tail', 0.5, 7)], attack: snap });
}

function axolotlArt(v: View): Clips {
  // it glides on a ripple of its own water
  for (const [r, c] of [[0.72, '#7fe0ea50'], [0.5, '#b9f6f470']] as const) v.disc([-0.08, 0, 0.02], UP, r, c, { part: 'pool', near: -9 });
  v.tube([[-0.3, 0, 0.42], [-0.66, 0, 0.44], [-1.0, 0.04, 0.56], [-1.2, 0, 0.74]], [0.2, 0.17, 0.1, 0.02], AXO, { part: 'tail' });
  v.blade([-0.4, 0, 0.56], [-1.16, 0, 0.86], 0.15, [0, 1, 0], '#ffc3d2b0', { part: 'tail', near: v.near([-0.7, 0, 0.6]) + 0.1 });
  const body = v.mass([{ at: [-0.12, 0, 0.46], r: [0.36, 0.26, 0.24] }], AXO, { part: 'body' });
  for (const y of SIDES) v.tube([[0.1, 0.2 * y, 0.38], [0.24, 0.42 * y, 0.32], [0.34, 0.46 * y, 0.22]], [0.07, 0.06, 0.05], AXO, { part: 'body', width: 0.02 });
  v.blade([-0.42, 0, 0.68], [0.12, 0, 0.74], 0.09, UP, PAINT, { part: 'body', near: v.onto(body, UP, 30), stroke: false });
  const skull = v.mass([{ at: [0.38, 0, 0.66], r: [0.36, 0.42, 0.31] }], AXO, { part: 'head' });
  for (const y of SIDES) {
    const part = y > 0 ? 'gill-r' : 'gill-l';
    [[0.02, 0.86, 1.18], [-0.14, 0.9, 0.86], [-0.06, 0.8, 0.52]].forEach(([x, w, z]) => {
      const tip: V3 = [x!, w! * y, z!];
      v.blade([0.24, 0.34 * y, 0.7], tip, 0.12, [1, 0, 0.2], GILL, { part, near: v.near([0.05, 0.6 * y, 0.7]) });
      v.glow(tip, 0.13, '#ffd1ea', { part, near: v.near([0.05, 0.6 * y, 0.7]) + 0.01 });
    });
    v.disc([0.66, 0.24 * y, 0.72], [0.8, 0.55 * y, 0.15], 0.07, INK, { part: 'head', near: v.onto(skull, [0.8, 0.55 * y, 0.15], 20) });
    v.disc([0.68, 0.24 * y, 0.75], [0.8, 0.55 * y, 0.15], 0.024, '#ffffff', { part: 'head', near: v.onto(skull, [0.8, 0.55 * y, 0.15], 21) });
    v.disc([0.62, 0.34 * y, 0.6], [0.6, 0.8 * y, -0.1], 0.06, '#ff9fb8', { part: 'head', near: v.onto(skull, [0.6, 0.8 * y, -0.1], 20) });
  }
  if (v.sees([1, 0, 0]) > 0) v.curve([[0.7, 0.16, 0.58], [0.76, 0, 0.53], [0.7, -0.16, 0.58]], INK, 0.026, { part: 'head', near: v.onto(skull, [1, 0, 0], 20) });
  const flutter = (t: number, a: number): Track[] => SIDES.map((y) => v.swivel(y > 0 ? 'gill-r' : 'gill-l', [0.24, 0.34 * y, 0.7], [-0.1, 0.9 * y, 0.86], UP, t, [[0, -a * y], [0.5, a * y], [1, -a * y]]));
  const cast = v.track('head', 0.9, [{ t: 0, pitch: 0, move: [0, 0, 0] }, { t: 0.35, pitch: 16, move: [0, 0, 0.12] }, { t: 1, pitch: 0, move: [0, 0, 0] }]);
  return driftClips(v, ['body', 'head', 'tail'], { period: 2.2, up: 0.06, parts: ['gill-r', 'gill-l', 'pool'], idle: [...flutter(1.6, 9), throb('pool', 2.2, 1.12)], move: [...flutter(0.7, 14), throb('pool', 0.8, 1.15)], attack: [cast, ...flutter(0.45, 20)] });
}

function tortoiseArt(v: View): Clips {
  legs(v, [[[0.5, 0.44, 0.3], [0.62, 0.62, 0.06]], [[-0.5, 0.44, 0.3], [-0.58, 0.62, 0.06]]], 0.17, SKIN);
  v.tube([[-0.72, 0, 0.34], [-0.92, 0, 0.26], [-1.06, 0, 0.16]], [0.12, 0.08, 0.02], SKIN, { part: 'body' });
  // the shell is a small hill: rock, moss, a crooked tree
  const rim = v.lathe([0, 0, 0.3], [0, 0, 0.26], [[0, 0.8], [0.5, 0.92], [1, 0.84]], ['#8f8674', '#433e35'], { part: 'shell' });
  const dome = v.lathe([0, 0, 0.44], [0, 0, 0.74], [[0, 0.84], [0.35, 0.78], [0.7, 0.54], [1, 0.16]], ROCK, { part: 'shell', near: rim + 0.05 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.5;
    const [c, s] = [dcos(a), dsin(a)];
    v.disc([c * 0.62, s * 0.62, 0.82], [c, s, 0.75], 0.21, i % 2 ? '#958b78' : '#a79c86', { part: 'shell', near: v.onto(dome, [c, s, 0.75], 10), stroke: '#4c463b', width: 0.03 });
    if (i % 3 === 0) v.disc([c * 0.63, s * 0.63, 0.83], [c, s, 0.75], 0.1, 'team', { part: 'shell', near: v.onto(dome, [c, s, 0.75], 11) });
  }
  v.mass([{ at: [-0.1, 0.05, 1.12], r: [0.42, 0.4, 0.13] }, { at: [0.2, -0.2, 1.05], r: [0.24, 0.22, 0.1] }, { at: [-0.36, 0.24, 0.98], r: [0.2, 0.2, 0.1] }], MOSS, { part: 'shell', near: dome + 0.02 });
  v.tube([[-0.14, 0, 1.12], [-0.2, 0.04, 1.4], [-0.06, 0, 1.62]], [0.08, 0.055, 0.035], ['#9b7447', '#523619'], { part: 'tree', near: dome + 0.03 });
  v.mass([{ at: [0.02, 0, 1.74], r: [0.27, 0.27, 0.19] }, { at: [-0.24, 0.1, 1.62], r: [0.21, 0.2, 0.15] }, { at: [0.2, -0.12, 1.6], r: [0.17, 0.17, 0.12] }], MOSS, { part: 'tree', near: dome + 0.04 });
  v.tube([[0.66, 0, 0.42], [0.9, 0, 0.46], [1.0, 0, 0.6]], [0.19, 0.16, 0.16], SKIN, { part: 'head', near: v.near([0.86, 0, 0.42]) });
  const skull = v.mass([{ at: [1.08, 0, 0.66], r: [0.28, 0.23, 0.22] }], SKIN, { part: 'head' });
  v.lathe([1.22, 0, 0.64], [0.2, 0, -0.1], [[0, 0.13], [1, 0.01]], BONE, { part: 'head', near: v.onto(skull, [1, 0, 0], 20) });
  for (const y of SIDES) {
    v.eye(skull, [1.16, 0.18 * y, 0.74], [0.6, 0.8 * y, 0.2], 0.075, { part: 'head', white: '#f3e6b0' });
    v.line([1.06, 0.19 * y, 0.86], [1.28, 0.17 * y, 0.8], ROCK[1], 0.05, { part: 'head', near: v.onto(skull, [0.6, 0.8 * y, 0.2], 30) });
  }
  const slam = (part: string): Track => v.track(part, 1.2, [{ t: 0, move: [0, 0, 0], pitch: 0 }, { t: 0.35, move: [-0.08, 0, 0.18], pitch: 14 }, { t: 0.5, move: [0.12, 0, -0.03], pitch: -5 }, { t: 1, move: [0, 0, 0], pitch: 0 }]);
  return walkClips(v, { period: 0.9, stride: 0.12, parts: ['shell', 'tree'], idle: [bob3(v, 'shell', 2.8, 0.015), sway('tree', 3.2, 3)], move: [bob3(v, 'shell', 0.45, 0.03), sway('tree', 0.9, 5)], attack: [slam('shell'), slam('head'), slam('tree'), slam('body')] });
}

function basiliskArt(v: View): Clips {
  legs(v, [[[0.44, 0.3, 0.56], [0.6, 0.68, 0.05]], [[0, 0.32, 0.54], [0, 0.74, 0.05]], [[-0.44, 0.3, 0.5], [-0.56, 0.68, 0.05]]], 0.13, BASIL);
  v.tube([[-0.6, 0, 0.52], [-1.05, 0.1, 0.4], [-1.45, -0.12, 0.34], [-1.8, 0.1, 0.62]], [0.31, 0.22, 0.14, 0.03], BASIL, { part: 'tail' });
  for (const [x, y, z] of [[-1.72, 0.06, 0.56], [-1.62, 0.0, 0.46]] as const) for (const k of SIDES) v.lathe([x, y, z], [-0.12, 0.2 * k, 0.16], [[0, 0.055], [1, 0.005]], BONE, { part: 'tail', near: v.near([x, y, z]) + 0.05, width: 0.02 });
  const body = v.mass([{ at: [-0.38, 0, 0.58], r: [0.44, 0.38, 0.34] }, { at: [0.0, 0, 0.62], r: [0.44, 0.42, 0.36] }, { at: [0.38, 0, 0.68], r: [0.36, 0.38, 0.35] }], BASIL, { part: 'body' });
  for (const [i, x] of [0.46, 0.2, -0.06, -0.32, -0.58].entries()) v.blade([x + 0.1, 0, 0.9 - i * 0.02], [x - 0.12, 0, 1.36 - i * 0.07], 0.12, [0, 1, 0], ['#ffb84a', '#c4471d'], { part: 'crest', near: v.near([x, 0, 0.95]) + 0.02 });
  for (const y of SIDES) v.blade([-0.6, 0.3 * y, 0.72], [0.4, 0.32 * y, 0.84], 0.08, [0, 0.85 * y, 0.6], PAINT, { part: 'body', near: v.onto(body, [0, 0.85 * y, 0.6], 30), stroke: false });
  v.tube([[0.5, 0, 0.72], [0.76, 0, 0.96], [0.86, 0, 1.18]], [0.31, 0.25, 0.22], BASIL, { part: 'head', near: v.near([0.7, 0, 0.8]) });
  v.lathe([0.86, 0, 1.06], [0.62, 0, -0.14], [[0, 0.2], [0.5, 0.18], [1, 0.06]], BASIL_BELLY, { part: 'head', flat: 0.5, near: v.near([1.1, 0, 1.0]) });
  const skull = v.lathe([0.74, 0, 1.24], [0.82, 0, -0.14], [[0, 0.24], [0.25, 0.29], [0.6, 0.19], [1, 0.07]], BASIL, { part: 'head', flat: 0.7 });
  for (const y of SIDES) {
    v.lathe([0.78, 0.16 * y, 1.4], [-0.3, 0.16 * y, 0.38], [[0, 0.1], [0.5, 0.07], [1, 0.005]], BONE, { part: 'head', near: v.onto(skull, [-0.4, 0.5 * y, 1], 20) });
    const n: V3 = [0.72, 0.66 * y, 0.25];
    v.glow([1.02, 0.22 * y, 1.3], 0.3, '#ffe14a', { part: 'gaze', near: v.onto(skull, n, 25) });
    v.disc([1.0, 0.21 * y, 1.3], n, 0.1, '#fff4a0', { part: 'head', near: v.onto(skull, n, 30), stroke: INK, width: 0.03 });
    v.line([1.01, 0.22 * y, 1.23], [1.01, 0.22 * y, 1.37], INK, 0.035, { part: 'head', near: v.onto(skull, n, 31) });
  }
  const steps = walkClips(v, { period: 0.6, stride: 0.12, parts: ['tail', 'crest', 'gaze'], idle: [sway('tail', 2.8, 5), throb('gaze', 1.8, 1.3), bob3(v, 'crest', 1.8, 0.02)], move: [sway('tail', 0.6, 8), bob3(v, 'crest', 0.3, 0.03)] });
  return { ...steps, attack: [v.track('head', 0.9, [{ t: 0, move: [0, 0, 0], pitch: 0 }, { t: 0.3, move: [-0.14, 0, 0.12], pitch: 18 }, { t: 0.44, move: [0.26, 0, -0.06], pitch: -10 }, { t: 1, move: [0, 0, 0], pitch: 0 }]), throb('gaze', 0.9, 1.8)] };
}

const wild = { from: undefined, supply: 1 };

const CREEPS = {
  toad: {
    ...wild, name: 'Mud Toad', desc: 'Sits on its spot and swallows what comes near.', tier: 1, hp: 90, armor: 0, speed: 2.8, sight: 7, size: 'small', attributes: ['light', 'bio'],
    weapons: [{ name: 'Tongue', damage: 9, cooldown: 1.4, range: 1, targets: 'ground', fx: { matter: 'goo', color: '#d86a86' } }],
    art: art(toadArt), sound: { attack: croak, death: croak },
  },
  newt: {
    ...wild, name: 'Ember Newt', desc: 'Spits hot coals from a safe distance.', tier: 1, hp: 60, armor: 0, speed: 3, sight: 7, size: 'small', attributes: ['light', 'bio'],
    weapons: [{ name: 'Coal Spit', damage: 8, cooldown: 1.5, range: 4.5, targets: 'both', projectile: { look: 'firepea', speed: 11 }, fx: { matter: 'embers', color: '#ff7a1a', glow: '#ff7a1a' } }],
    art: art(newtArt), sound: { attack: hiss, death: hiss },
  },
  croc: {
    ...wild, name: 'Old Croc', desc: 'Lies still for hours, then closes its jaws once.', tier: 2, hp: 230, armor: 2, speed: 2.9, sight: 7, size: 'medium', attributes: ['armored', 'bio'],
    weapons: [{ name: 'Jaws', damage: 22, cooldown: 1.6, range: 0.6, targets: 'ground', fx: { matter: 'splinters', color: '#e9e0b4' } }],
    art: art(crocArt), sound: { attack: roar, death: roar },
  },
  axolotl: {
    ...wild, name: 'Pool Axolotl', desc: 'Mends the other guards with spring water.', tier: 2, hp: 110, armor: 0, speed: 2.8, sight: 8, size: 'small', attributes: ['light', 'bio'],
    energy: { max: 100, start: 60 },
    weapons: [{ name: 'Water Bolt', damage: 7, cooldown: 1.6, range: 5, targets: 'both', projectile: { look: 'orb', speed: 10 }, fx: { matter: 'mist', color: '#8fe9f2', glow: '#8fe9f2' } }],
    abilities: { mend: { name: 'Spring Water', desc: 'Heals a friend.', target: 'ally', energy: 25, cooldown: 3, range: 6, autocast: true, effect: { kind: 'heal', amount: 45 }, fx: { matter: 'mist', color: '#8fe9f2', glow: '#8fe9f2' } } },
    art: art(axolotlArt), sound: { attack: chime, death: chime },
  },
  tortoise: {
    ...wild, name: 'Hill Tortoise', desc: 'Old enough to have a tree. Its steps shake the ground.', tier: 3, hp: 620, armor: 4, speed: 1.8, sight: 7, size: 'large', attributes: ['armored', 'bio'],
    weapons: [{ name: 'Ground Slam', damage: 34, cooldown: 2.2, range: 0.8, targets: 'ground', splash: { radius: 1.6 }, fx: { matter: 'dust', color: '#a79c86' } }],
    art: art(tortoiseArt), sound: { attack: roar, death: roar },
  },
  basilisk: {
    ...wild, name: 'Crowned Basilisk', desc: 'Holds one enemy still with its stare.', tier: 3, hp: 700, armor: 2, speed: 2.6, sight: 8, size: 'large', attributes: ['bio'],
    energy: { max: 100, start: 75 },
    weapons: [{ name: 'Venom', damage: 30, cooldown: 1.5, range: 5, targets: 'both', projectile: { look: 'spit', speed: 12 }, fx: { matter: 'goo', color: '#ffe14a', glow: '#ffe14a' } }],
    abilities: { gaze: { name: 'Stone Stare', desc: 'Stuns an enemy.', target: 'enemy', only: { units: true }, energy: 50, cooldown: 9, range: 6, autocast: true, effect: { kind: 'status', status: { stun: true }, duration: 2.5 }, fx: { matter: 'dust', color: '#ffe14a', glow: '#ffe14a' } } },
    art: art(basiliskArt, 0.95), sound: { attack: hiss, death: roar },
  },
} satisfies Record<string, UnitDef>;

type Creep = keyof typeof CREEPS;
export const CREEP_UNITS: Record<string, UnitDef> = CREEPS;

const CAMPS: Record<CampSize, readonly (readonly Creep[])[]> = {
  small: [['toad', 'toad', 'newt'], ['newt', 'newt', 'toad']],
  medium: [['croc', 'toad', 'toad', 'axolotl'], ['croc', 'newt', 'newt', 'axolotl']],
  large: [['basilisk', 'croc', 'axolotl'], ['tortoise', 'croc', 'newt', 'newt']],
};

/** Def ids of the guards of a map's `n`th camp. */
export const campGuards = (size: CampSize, n: number): string[] => CAMPS[size][n % CAMPS[size].length]!.map((c) => `neutral:${c}`);
