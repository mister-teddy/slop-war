const a=`// The middle sky: a small nova, dark eel, void octopus, moon jelly, skimmer, starry manta, pulsar and a chain of stars.
import { area, barrier, damage, status, zone, type Clips, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import { UP, add, along, driftClips, fade, falls, flash, flicker, lunge3, mid, mul, poly, pulse, sub, sway, throb, unit, wings3, type Profile, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from '../art.ts';
import { NIGHT, eye, globe, hover, model, nebula, ring, sparkle, starfield, strew, swimmer, trail } from '../model.ts';

// --- Nova Puffer -------------------------------------------------------------------

function pufferArt(v: View): Clips {
  hover(v, 1.05, C.gold);
  const c: V3 = [0, 0, 0.98];
  const r = 0.68;
  v.glow(c, 1.24, '#ff9a3c', { part: 'aura', near: -5 });
  const ball: Profile = [[0, 0.12 * r], [0.14, 0.7 * r], [0.5, r], [0.86, 0.7 * r], [1, 0.12 * r]];
  const base: V3 = [0, 0, c[2] - r];
  const host = v.lathe(base, [0, 0, 2 * r], ball, T.sun, { part: 'body' });
  // solar flares all round
  for (const [z, n, turn] of [[-0.55, 5, 0], [0.0, 8, 0.5], [0.55, 6, 0], [0.96, 1, 0]] as const) for (let i = 0; i < n; i++) {
    const g = ((i + turn) / n) * Math.PI * 2;
    const q = Math.sqrt(1 - z * z);
    const d: V3 = [Math.cos(g) * q, Math.sin(g) * q, z];
    if (z < 0.5 && d[0] > 0.8) continue;
    v.lathe(add(c, mul(d, r * 0.88)), mul(d, 0.42), [[0, 0.13], [0.4, 0.08], [1, 0.005]], T.ember, { part: 'flares', near: v.onto(host, d, 8), width: 0.022 });
  }
  v.gores(base, [0, 0, 2 * r], ball, 8, [T.team, null], { part: 'body', near: host + 2e-3, from: 0.2, to: 0.94, stroke: C.ink });
  for (const y of [1, -1]) {
    eye(v, host + 3e-3, [0.58, 0.27 * y, 1.16], [0.8, 0.45 * y, 0.3], 0.14, C.cyan);
    v.blade([0.1, 0.6 * y, 0.9], [-0.3, 1.08 * y, 0.78], 0.2, [0.7, 0.3 * y, 0.6], T.team, { part: 'fins', vein: C.gold });
  }
  v.mass([{ at: [0.68, 0, 0.88], r: [0.07, 0.13, 0.08] }], C.void, { part: 'body', near: v.onto(host + 3e-3, [1, 0, 0], 4) });
  v.blade([-0.6, 0, 0.98], [-1.14, 0, 1.24], 0.2, [0, 1, 0], T.team, { part: 'tail', at: 0.7 });
  v.blade([-0.6, 0, 0.98], [-1.14, 0, 0.72], 0.2, [0, 1, 0], T.team, { part: 'tail', at: 0.7 });
  return driftClips(v, ['body', 'flares', 'fins'], { period: 2.2, parts: ['tail', 'aura'], idle: [throb('aura', 1.6, 1.12), sway('tail', 1.4, 7)], move: [throb('aura', 0.8, 1.1), sway('tail', 0.5, 12)], attack: [throb('body', 0.6, 1.08), throb('flares', 0.45, 1.16), throb('aura', 0.45, 1.25)] });
}

export const puffer = b.unit({
  name: 'Nova Puffer',
  desc: 'A small sun with fins, always about to go off. Throws its flares at ground troops.',
  tier: 2, from: 'grotto', requires: ['tide-archive'],
  supply: 3, hp: 120, shields: 80, armor: 1, speed: 2.9, sight: 10, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Solar Flares', fx: FX.solar, damage: 14, cooldown: 1.8, range: 5, targets: 'ground', splash: { radius: 1, falloff: 'linear' }, projectile: { speed: 10, look: 'spike' } }],
  abilities: {
    inflate: {
      name: 'Go Nova', fx: FX.solar, desc: 'Swells up and fires flares in every direction.',
      target: 'self', cooldown: 25,
      effect: area(1.5, 'enemies', damage(25)),
    },
  },
  art: model(pufferArt),
  sound: { attack: S.flares, death: S.nova, ready: S.flares, ability: { inflate: S.nova } },
});

// --- Dark Eel ----------------------------------------------------------------------

function eelArt(v: View): Clips {
  hover(v, 0.75, C.violet);
  const back: V3[] = [[-1.25, 0.2, 0.42], [-0.74, -0.26, 0.4], [-0.2, 0.2, 0.62], [0.36, 0, 0.84]];
  const mid2 = along(back, 0.5);
  const host = v.tube(back, [0.03, 0.17, 0.22, 0.2], T.dark, { part: 'body', near: v.near(mid2) });
  const frill = (t: number): V3 => add(along(back, t), [-0.16 * t, 0, 0.12 + 0.34 * Math.sin(t * Math.PI) ** 0.7]);
  const at = Array.from({ length: 11 }, (_, i) => 0.05 + i * 0.085);
  poly(v, [...at.map((t) => along(back, t)), ...[...at].reverse().map(frill)], fade(v, [0, 0, 0.5], [0, 0, 1.2], ['team-dark', 'team-light']), { part: 'body', near: host - 2e-3 });
  // the charge running along it
  v.curve([0.06, 0.24, 0.42, 0.6, 0.78, 0.96].map((t) => add(along(back, t), [v.s * 0.1, v.c * 0.1, 0.02])), C.pink, 0.05, { part: 'charge', near: host + 2e-3 });
  v.curve([0.06, 0.24, 0.42, 0.6, 0.78, 0.96].map((t) => add(along(back, t), [v.s * 0.1, v.c * 0.1, 0.02])), C.white, 0.018, { part: 'charge', near: host + 3e-3 });
  const skull = v.lathe([0.22, 0, 0.82], [0.66, 0, 0.06], [[0, 0.17], [0.35, 0.24], [0.75, 0.2], [1, 0.08]], T.dark, { part: 'head' });
  v.lathe([0.38, 0, 0.7], [0.46, 0, -0.04], [[0, 0.1], [0.5, 0.13], [1, 0.04]], T.nebula, { part: 'jaw', near: skull - 1e-3 });
  for (const y of [1, -1]) {
    eye(v, skull, [0.6, 0.17 * y, 0.95], [0.5, 0.75 * y, 0.4], 0.1, C.pink, 'head');
    v.curve([[0.8, 0.12 * y, 0.84], [1.0, 0.24 * y, 0.72], [0.96, 0.32 * y, 0.5]], C.pink, 0.028, { part: 'jaw' });
  }
  v.glow([0.98, 0, 0.8], 0.36, C.pink, { part: 'flash', near: 8 });
  return driftClips(v, ['body', 'head', 'jaw'], { period: 1.5, parts: ['charge'], hidden: ['flash'], idle: [pulse('charge', 0.7, 0.3)], move: [pulse('charge', 0.35, 0.4)], attack: [lunge3(v, 'head', 0.6, 0.24), lunge3(v, 'jaw', 0.6, 0.18), pulse('charge', 0.12, 0.2), flash('flash', 0.6)] });
}

export const eel = b.unit({
  name: 'Dark Eel',
  desc: 'As black as the space between stars. Hidden until it bites.',
  tier: 2, from: 'grotto', requires: ['tide-archive'], gas: 'high',
  cloaked: true, supply: 2, hp: 40, shields: 70, armor: 0, speed: 3.94, sight: 8, size: 'small', attributes: ['light', 'bio', 'psionic'],
  weapons: [{ name: 'Static Bite', fx: FX.ion, damage: 34, cooldown: 1.8, range: 0.5, targets: 'ground' }],
  art: model(eelArt),
  sound: { attack: S.zap, death: S.zap, ready: S.hum },
});

// --- Void Octopus ------------------------------------------------------------------

function octopusArt(v: View): Clips {
  hover(v, 0.85, C.violet);
  for (let i = 0; i < 8; i++) {
    const g = ((i + 0.5) / 8) * Math.PI * 2;
    const [c, s] = [Math.cos(g), Math.sin(g)];
    const curl = i % 2 ? 0.16 : -0.16;
    v.tube([[c * 0.24, s * 0.24, 0.66], [c * 0.6, s * 0.6, 0.44], [c * 0.84 - s * curl, s * 0.84 + c * curl, 0.3], [c * 0.8 - s * curl * 2.4, s * 0.8 + c * curl * 2.4, 0.5]], [0.12, 0.095, 0.06, 0.02], T.nebula, { part: i % 2 ? 'legs-a' : 'legs-b', near: v.near([c * 0.55, s * 0.55, 0.4]) });
    v.mass([{ at: [c * 0.8 - s * curl * 2.4, s * 0.8 + c * curl * 2.4, 0.5], r: 0.05 }], i % 2 ? C.pink : C.cyan, { part: i % 2 ? 'legs-a' : 'legs-b', near: v.near([c * 0.55, s * 0.55, 0.4]) + 1e-3, outline: false });
  }
  v.mass([{ at: [0.06, 0, 0.74], r: [0.36, 0.38, 0.24] }], T.nebula, { part: 'body' });
  // the mantle: a night sky with an edge
  const [base, axis]: [V3, V3] = [[0.0, 0, 0.78], [-0.34, 0, 0.92]];
  const dome: Profile = [[0, 0.36], [0.3, 0.5], [0.65, 0.44], [0.92, 0.2], [1, 0.05]];
  const host = v.lathe(base, axis, dome, T.team, { part: 'head', near: v.near([-0.1, 0, 1.1]) + 0.05 });
  v.disc([0.2, 0, 1.36], [0.8, 0, 0.6], 0.25, C.void, { part: 'head', near: v.onto(host, [0.8, 0, 0.6], 2), stroke: C.gold, width: 0.03 });
  for (const [y, z, q] of [[0.1, 1.44, 0.03], [-0.1, 1.3, 0.025], [0.02, 1.36, 0.045], [-0.12, 1.42, 0.02], [0.14, 1.32, 0.02]] as const) v.disc([0.24 - (z - 1.36) * 0.75, y, z], [0.8, 0, 0.6], q, C.star, { part: 'stars', near: v.onto(host, [0.8, 0, 0.6], 3) });
  for (const [x, y, z, q] of [[-0.3, 0.42, 1.2, 0.07], [-0.44, 0.34, 1.42, 0.05], [-0.3, -0.42, 1.2, 0.07], [-0.44, -0.34, 1.42, 0.05], [-0.62, 0, 1.3, 0.08]] as const) v.disc([x, y, z], unit([x + 0.15, y, z - 1.1]), q, C.cyan, { part: 'head', near: v.onto(host, [x + 0.15, y, z - 1.1], 2) });
  for (const y of [1, -1]) eye(v, host + 1e-2, [0.38, 0.24 * y, 0.94], [0.8, 0.5 * y, 0.1], 0.13, C.gold, 'head');
  return driftClips(v, ['body', 'head', 'stars'], { period: 2, parts: ['legs-a', 'legs-b'], idle: [sway('legs-a', 2, 4), sway('legs-b', 2, -4), throb('head', 2, 1.03)], move: [throb('legs-a', 0.7, 0.86), throb('legs-b', 0.7, 0.86)], attack: [throb('head', 0.6, 1.12), pulse('stars', 0.3, 0.2)] });
}

export const octopus = b.unit({
  name: 'Void Octopus',
  desc: 'There is a hole in its head, and the night looks out. Blinds enemy guns and shields friends.',
  tier: 2, from: 'grotto', requires: ['tide-archive'], gas: 'high',
  supply: 2, hp: 40, shields: 40, armor: 0, speed: 2.75, sight: 10, size: 'small', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 50 },
  abilities: {
    ink: {
      name: 'Dark Matter', fx: FX.dark, desc: 'Floods an area with darkness: enemies inside can only fight at melee range.',
      target: 'point', range: 9, energy: 75,
      effect: area(2, 'enemies', status({ blind: true }, 6)),
    },
    ward: {
      name: 'Halo', fx: FX.star, desc: 'Nearby allies get a 50-point barrier for 10 seconds.',
      target: 'point', range: 7, energy: 50,
      effect: area(2, 'allies', barrier(50, 10)),
    },
  },
  art: model(octopusArt),
  sound: { death: S.fade, ready: S.swoop, ability: { ink: S.vortex, ward: S.chime } },
});

// --- Moon Jelly --------------------------------------------------------------------

function jellyArt(v: View): Clips {
  const c: V3 = [0, 0, 1.0];
  v.glow(c, 1.0, C.star, { part: 'aura', near: -5 });
  for (let i = 0; i < 6; i++) {
    const g = ((i + 0.5) / 6) * Math.PI * 2;
    const [x, y] = [Math.cos(g) * 0.32, Math.sin(g) * 0.32];
    v.tube([[x, y, 0.8], [x * 1.3, y * 1.3, 0.56], [x * 0.9, y * 0.9, 0.34], [x * 1.2, y * 1.2, 0.1]], [0.05, 0.045, 0.035, 0.01], i % 2 ? T.team : C.cyan, { part: i % 2 ? 'legs-a' : 'legs-b', width: 0.02 });
  }
  const host = v.lathe([0, 0, 0.72], [0, 0, 0.34], [[0, 0.66], [0.4, 0.62], [1, 0.4]], T.team, { part: 'body' });
  for (let i = 0; i < 9; i++) {
    const g = ((i + 0.5) / 9) * Math.PI * 2;
    v.disc([Math.cos(g) * 0.63, Math.sin(g) * 0.63, 0.74], [Math.cos(g), Math.sin(g), 0.1], 0.075, C.cyan, { part: 'body', near: v.onto(host, [Math.cos(g), Math.sin(g), 0.1], 3), stroke: C.ink, width: 0.016 });
  }
  // the moon it wears
  const moon = v.lathe([0, 0, 0.84], [0, 0, 0.62], [[0, 0.52], [0.35, 0.52], [0.7, 0.38], [0.94, 0.16], [1, 0.05]], T.moon, { part: 'body', near: host + 1e-2 });
  for (const [x, y, z, q] of [[0.5, 0.5, 0.5, 0.12], [0.1, 0.8, 0.4, 0.09], [-0.5, 0.5, 0.6, 0.11], [0.7, -0.3, 0.5, 0.1], [-0.2, -0.7, 0.6, 0.12], [0.1, 0.1, 1, 0.1], [-0.8, -0.1, 0.4, 0.09]] as const) {
    const n = unit([x, y, z]);
    v.disc(add([0, 0, 0.9], [n[0] * 0.53, n[1] * 0.53, n[2] * 0.54]), n, q, '#c4b5e6', { part: 'body', near: v.onto(moon, n, 2) });
  }
  ring(v, moon + 0.02, [0, 0, 1.14], [0.2, 0.1, 1], 0.84, 0.05, [C.star, C.cyan], 'ring');
  return driftClips(v, ['body', 'ring'], { period: 2.6, up: 0.08, parts: ['legs-a', 'legs-b', 'aura'], idle: [sway('legs-a', 2.6, 4), sway('legs-b', 2.6, -4), throb('aura', 2.6, 1.12)], move: [throb('legs-a', 1.1, 0.88), throb('legs-b', 1.1, 0.88), throb('aura', 1.1, 1.1)] });
}

export const jelly = b.unit({
  name: 'Moon Jelly',
  desc: 'A drifting little moon. Hidden enemies show up in its light.',
  tier: 2, from: 'skyreef', gas: 'low',
  air: true, cloaked: true, detector: true, supply: 1, hp: 40, shields: 20, armor: 0, speed: 2.6, sight: 11, size: 'small', attributes: ['light', 'bio'],
  art: model(jellyArt),
  sound: { death: S.fade, ready: S.choir },
});

// --- Meteor Skimmer ----------------------------------------------------------------

function flyingfishArt(v: View): Clips {
  const z = 0.9;
  for (const y of [1, -1]) {
    const part = y > 0 ? 'wing-r' : 'wing-l';
    v.blade([0.2, 0.16 * y, z + 0.04], [-0.62, 1.34 * y, z + 0.4], 0.24, [0.1, -0.3 * y, 1], T.team, { part, at: 0.5, bend: [0.2, 0, 0], vein: C.star });
    v.blade([-0.34, 0.12 * y, z], [-0.96, 0.78 * y, z + 0.14], 0.15, [0.1, -0.2 * y, 1], T.team, { part, at: 0.5, vein: C.star });
  }
  trail(v, [-0.7, 0, z], [-1.62, 0, z - 0.04], 0.14, C.cyan);
  const host = swimmer(v, { tail: [-0.84, 0, z], nose: [0.86, 0, z + 0.04], r: 0.26, fill: T.rose, fluke: 1.25, tailPart: 'tail', eye: 1.35, stars: 4 });
  v.lathe([0.7, 0, z + 0.03], [0.56, 0, 0.05], [[0, 0.08], [0.4, 0.04], [1, 0.004]], T.ice, { part: 'body' });
  v.blade([0.2, 0, z + 0.22], [-0.38, 0, z + 0.6], 0.16, [0, 1, 0], T.team, { part: 'body', at: 0.45, near: v.onto(host, UP, 5), vein: C.star });
  for (const y of [1, -1]) v.blade([0.3, 0.56 * y, z + 0.3], [0.92, 0.56 * y, z + 0.3], 0.06, UP, T.ice, { part: 'flash', near: 8 });
  const flap = (t: number, d: number): Track[] => wings3(v, [0.1, 0, z], [-0.4, 1.1, z + 0.3], t, d);
  return driftClips(v, ['body'], { period: 1.7, parts: ['tail', 'wing-r', 'wing-l', 'trail'], hidden: ['flash'], idle: [...flap(1.7, 9), sway('tail', 1.2, 7), flicker('trail', 0.5)], move: [...flap(0.5, 16), sway('tail', 0.4, 10), flicker('trail', 0.3)], attack: [v.track('flash', 0.6, [{ t: 0, alpha: 1, move: [0, 0, 0] }, { t: 0.4, alpha: 0, move: [0.6, 0, 0] }, { t: 1, alpha: 0 }]), ...flap(0.6, 6)] });
}

export const flyingfish = b.unit({
  name: 'Meteor Skimmer',
  desc: 'Skims the edge of the sky. Hunts anything that flies.',
  tier: 2, from: 'skyreef',
  air: true, supply: 2, hp: 90, shields: 60, armor: 0, speed: 5.2, sight: 10, size: 'medium', attributes: ['light', 'bio'],
  weapons: [{ name: 'Fin Darts', damage: 5, hits: 2, cooldown: 0.9, range: 5, targets: 'air', bonus: { light: 5 }, projectile: { speed: 22, look: 'spike' } }],
  abilities: {
    spout: {
      name: 'Orbit Lock', fx: FX.dark, desc: 'Spins a target in a tight orbit for 3 seconds. It cannot move or attack.',
      target: 'enemy', range: 6, cooldown: 20,
      effect: status({ stun: true }, 3),
    },
  },
  art: model(flyingfishArt),
  sound: { attack: S.dart, death: S.fade, ready: S.swoop, ability: { spout: S.vortex } },
});

// --- Night Manta -------------------------------------------------------------------

/** One wing from above: its front edge from the shoulder out to the tip, and its hollow rear edge back in to the tail. */
const FRONT: V3[] = [[0.52, 0.28, 0.1], [0.38, 0.62, 0.09], [0.28, 0.98, 0.09], [0.1, 1.36, 0.14], [-0.18, 1.68, 0.24], [-0.5, 1.84, 0.34]];
const REAR: V3[] = [[-0.5, 1.84, 0.34], [-0.3, 1.5, 0.16], [-0.3, 1.14, 0.08], [-0.48, 0.78, 0.04], [-0.7, 0.44, 0.04], [-0.9, 0.12, 0.06]];
/** Half of its back: broad flat head, eyes at the corners, and two small fins by the tail. */
const BACK: [number, number][] = [[0.8, 0.18], [0.77, 0.33], [0.62, 0.46], [0.42, 0.47], [0.1, 0.42], [-0.35, 0.33], [-0.75, 0.23], [-1.02, 0.22], [-1.12, 0.12], [-1.02, 0.03]];
function mantaArt(v: View): Clips {
  const z = 0.92;
  const side = (p: V3, y: number): V3 => [p[0], p[1] * y, p[2] + z];
  const row = (n: number, at: (k: number) => V3, size: (k: number) => number): [V3, number][] => Array.from({ length: n }, (_, i) => [at(i / (n - 1)), size(i / (n - 1)) * (0.75 + 0.5 * strew(i, 2))]);
  const host = v.near([0, 0, z]) + 0.12;
  const line = { stroke: 'team-light', width: 0.035 } as const;
  const tail: V3[] = [[-0.98, 0, z + 0.06], [-1.4, 0.13, z + 0.08], [-1.85, 0.05, z + 0.1], [-2.25, -0.2, z + 0.12]];
  v.tube(tail, [0.06, 0.035, 0.012], NIGHT, { part: 'tail', near: host - 0.03, ...line, width: 0.025 });
  starfield(v, row(12, (k) => along(tail, k), (k) => 0.034 - 0.018 * k), host - 0.02, 'tail', [C.white, 'team-light']);
  for (const y of [1, -1]) {
    const part = y > 0 ? 'wing-r' : 'wing-l';
    const [front, rear] = [(k: number): V3 => side(along(FRONT, k), y), (k: number): V3 => side(along(REAR, k), y)];
    const within = (k: number, q: number): V3 => add(front(k), mul(sub(rear(1 - k), front(k)), q));
    for (const [k, r, color] of [[0.34, 0.95, '#4f6dff'], [0.72, 0.8, '#5a5dff']] as const) nebula(v, within(k, 0.5), r, color, -4, part);
    const rim = [0, 0.12, 0.25, 0.38, 0.5, 0.62, 0.74, 0.87, 1];
    v.paint(host - 0.05, [{ part, shape: 'poly', points: [...rim.map(front), ...rim.slice(1).map(rear), [-0.8, 0, z + 0.05] as V3, [0.4, 0, z + 0.1] as V3].map((p) => v.at(p)), fill: fade(v, [0, 0.3 * y, z], [-0.1, 0.95 * y, z], ['#1a2566', 'team-dark']), ...line }]);
    starfield(v, Array.from({ length: 24 }, (_, i): [V3, number] => [within(0.14 + 0.72 * strew(i, 0), 0.14 + 0.72 * strew(i, 1)), 0.014 + 0.016 * strew(i, 2)]), host - 0.049, part, [C.white, C.cyan, C.white, C.pink]);
    for (const [edge, n] of [[front, 24], [rear, 20]] as const) starfield(v, row(n, (k) => edge(0.08 + 0.92 * k), () => 0.032), host - 0.048, part, ['team-light', 'team-light', C.white]);
    sparkle(v, within(0.5, 0.45), 0.13, host - 0.047, part);
    // the paddles it steers food with, rolled in at the ends
    const paddle: V3[] = [[0.62, 0.36 * y, z + 0.08], [0.88, 0.43 * y, z + 0.08], [1.06, 0.37 * y, z + 0.03], [1.08, 0.23 * y, z - 0.03]];
    v.tube(paddle, [0.1, 0.12, 0.11, 0.05], NIGHT, { part: 'body', near: host - 0.02, ...line });
    starfield(v, row(8, (k) => along(paddle, 0.25 + 0.7 * k), () => 0.024), host - 0.019, 'body');
  }
  const back = [...BACK.map(([x, y]): V3 => [x, y, z + 0.1]), ...BACK.map(([x, y]): V3 => [x, -y, z + 0.1]).reverse()].map((p) => v.at(p));
  if (v.sees([1, 0, 0]) > 0) v.paint(host - 0.01, [{ part: 'body', shape: 'poly', points: ([[0.8, 0.34, z + 0.1], [0.72, 0.36, z - 0.1], [0.66, 0, z - 0.16], [0.72, -0.36, z - 0.1], [0.8, -0.34, z + 0.1]] as V3[]).map((p) => v.at(p)), fill: '#03061c', ...line }]);
  v.paint(host - 0.06, [{ part: 'body', shape: 'poly', points: back, fill: NIGHT[1], ...line, width: 0.07 }]);
  v.paint(host, [{ part: 'body', shape: 'poly', points: back, fill: fade(v, [0.5, 0, z], [-1.1, 0, z], [NIGHT[0], '#0d1546']) }]);
  nebula(v, [0.2, 0, z + 0.1], 0.42, '#a63be0', host + 5e-4, 'body');
  nebula(v, [-0.4, 0, z + 0.08], 0.3, '#2f6bff', host + 5e-4, 'body');
  for (const y of [1, -1]) {
    // the pale hooks on its shoulders
    v.paint(host + 6e-4, [{ part: 'body', shape: 'poly', points: ([[0.52, 0.1 * y, 0.1], [0.56, 0.36 * y, 0.1], [0.36, 0.42 * y, 0.1], [0.12, 0.38 * y, 0.1], [0.32, 0.3 * y, 0.1], [0.42, 0.18 * y, 0.1]] as V3[]).map(([a, b, c]) => v.at([a, b, c + z])), fill: '#c4d2ff66' }]);
    starfield(v, row(8, (k) => side(along([[0.8, 0.02, 0.1], [0.78, 0.32, 0.1], [0.62, 0.46, 0.1], [0.46, 0.47, 0.1]], k), y), () => 0.03), host + 2e-3, 'body', ['team-light', C.white]);
    starfield(v, row(4, (k) => side(along([[-0.86, 0.22, 0.1], [-1.04, 0.21, 0.1], [-1.12, 0.12, 0.1]], k), y), () => 0.026), host + 2e-3, 'body', ['team-light']);
    if (v.sees([0.5, 0.8 * y, 0.35]) > 0) {
      v.glow([0.62, 0.44 * y, z + 0.1], 0.15, C.cyan, { part: 'body', near: host + 3e-3 });
      sparkle(v, [0.62, 0.44 * y, z + 0.1], 0.1, host + 4e-3, 'body');
    }
  }
  starfield(v, Array.from({ length: 16 }, (_, i): [V3, number] => { const x = 0.6 - 1.4 * strew(i, 0); return [[x, (0.36 + 0.16 * x) * (1.6 * strew(i, 1) - 0.8), z + 0.1], 0.016 + 0.012 * strew(i, 2)]; }), host + 1e-3);
  sparkle(v, [-0.02, 0, z + 0.12], 0.2, host + 0.01, 'stars');
  v.glow([1.12, 0, z + 0.04], 0.34, C.cyan, { part: 'charge', near: host + 0.2 });
  sparkle(v, [1.12, 0, z + 0.04], 0.24, host + 0.21, 'charge');
  const flap = (t: number, d: number): Track[] => wings3(v, [0, 0, z], [-0.4, 1.5, z + 0.2], t, d);
  const wag = (t: number, a: number): Track => v.dance('tail', [-0.98, 0, z], t, [{ t: 0.15, turn: a }, { t: 0.65, turn: -a }]);
  return driftClips(v, ['body', 'stars'], { period: 3, parts: ['wing-r', 'wing-l', 'tail'], hidden: ['charge'], idle: [...flap(3, 9), wag(3, 5), throb('stars', 1.5, 1.04)], move: [...flap(1.3, 18), wag(1.3, 8)], attack: [flash('charge', 0.6), ...flap(1.2, 5)] });
}

export const manta = b.unit({
  name: 'Night Manta',
  desc: 'A piece of the night sky that learned to fly. It charges a beam between its horns.',
  tier: 2, from: 'skyreef',
  air: true, supply: 3, hp: 130, shields: 100, armor: 0, speed: 3.5, sight: 10, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Starlight Beam', fx: FX.nebula, damage: 7, cooldown: 0.6, range: 6, targets: 'both', bonus: { armored: 5 } }],
  abilities: {
    surge: {
      name: 'Supercharge', fx: FX.nebula, desc: 'Its beam deals 40 % more damage for 8 seconds.',
      target: 'self', cooldown: 40,
      effect: status({ damage: 0.4 }, 8),
    },
  },
  art: model(mantaArt),
  sound: { attack: S.zap, death: S.fade, ready: S.hum, ability: { surge: S.hum } },
});

// --- Pulsar Ray --------------------------------------------------------------------

function torpedoRayArt(v: View): Clips {
  hover(v, 0.8, C.cyan);
  const z = 0.56;
  // a pulsar's beam, straight through it
  const beam = (a: number, b: number, near: number): void => {
    v.tube([[-0.06, 0, a], [-0.06, 0, (a + b) / 2], [-0.06, 0, b]], [0.09, 0.07, 0.02], fade(v, [-0.06, 0, a], [-0.06, 0, b], [\`\${C.cyan}f0\`, \`\${C.cyan}00\`]), { part: 'beam', stroke: false, near });
    v.tube([[-0.06, 0, a], [-0.06, 0, (a + b) / 2], [-0.06, 0, b]], [0.035, 0.03, 0.01], fade(v, [-0.06, 0, a], [-0.06, 0, b], ['#ffffffff', '#ffffff00']), { part: 'beam', stroke: false, near: near + 1e-3 });
  };
  v.tube([[-0.56, 0, z], [-0.98, 0.12, z + 0.06], [-1.22, -0.06, z + 0.26]], [0.09, 0.05, 0.03], T.nebula, { part: 'tail' });
  v.mass([{ at: [-1.24, -0.07, z + 0.3], r: 0.09 }], T.ice, { part: 'tail' });
  const host = v.lathe([0, 0, z - 0.1], [0, 0, 0.32], [[0, 0.44], [0.35, 0.8], [0.6, 0.76], [1, 0.2]], T.team, { part: 'body' });
  for (const y of [1, -1]) v.blade([-0.42, 0.3 * y, z], [-0.72, 0.62 * y, z - 0.04], 0.13, UP, T.team, { part: 'tail' });
  for (const [r, w, color] of [[0.62, 0.035, C.cyan], [0.44, 0.045, C.pink], [0.26, 0.05, C.cyan]] as const) {
    const h = z + 0.12 + (0.7 - r) * 0.16;
    for (const far of [true, false]) v.hoop([-0.06, 0, h], UP, r, color, w, { part: 'rings', near: host + 2e-3, far });
  }
  v.mass([{ at: [-0.06, 0, z + 0.22], r: [0.16, 0.16, 0.1] }], T.ice, { part: 'body', near: host + 4e-3 });
  for (const y of [1, -1]) eye(v, host + 5e-3, [0.6, 0.24 * y, z + 0.12], [0.5, 0.35 * y, 0.8], 0.1, C.gold);
  beam(z + 0.28, z + 1.24, host + 0.02);
  return driftClips(v, ['body', 'rings'], { period: 2, parts: ['tail', 'beam'], idle: [sway('tail', 1.6, 7), pulse('beam', 0.8, 0.35), pulse('rings', 0.8, 0.5)], move: [sway('tail', 0.5, 12), pulse('beam', 0.5, 0.35)], attack: [throb('beam', 0.4, 1.3), pulse('rings', 0.2, 0.3)] });
}

export const torpedoRay = b.unit({
  name: 'Pulsar Ray',
  desc: 'Ticks like a pulsar. Drains casters and electrifies the ground.',
  tier: 2, from: 'grotto', requires: ['tide-archive'], gas: 'high',
  supply: 2, hp: 40, shields: 40, armor: 0, speed: 2.6, sight: 10, size: 'small', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 50 },
  abilities: {
    storm: {
      name: 'Ion Storm', fx: FX.ion, desc: 'Everything inside the area, yours too, takes about 80 damage over 3 seconds.',
      target: 'point', range: 9, energy: 75,
      effect: zone(1.5, 2.85, 'all', damage(14), 0.5),
    },
    feedback: {
      name: 'Blackout', fx: FX.dark, desc: 'Drains all energy from an enemy and deals half of it as damage.',
      target: 'enemy', range: 10, energy: 50,
      effect: { kind: 'energy', amount: -200, damage: 0.5 },
    },
  },
  art: model(torpedoRayArt),
  sound: { death: S.zap, ready: S.pulsar, ability: { storm: S.zap, feedback: S.zap } },
});

// --- Star Chain --------------------------------------------------------------------

function siphonophoreArt(v: View): Clips {
  hover(v, 1.15, C.pink);
  const at: V3[] = [[-1.12, 0.16, 0.74], [-0.66, -0.22, 1.24], [-0.1, 0.2, 0.98], [0.42, -0.14, 1.42], [0.92, 0, 1.0]];
  const size = [0.2, 0.25, 0.28, 0.27, 0.34];
  at.slice(1).forEach((b, i) => {
    const a = at[i]!;
    const near = Math.min(v.near(a), v.near(b)) - 0.05;
    v.tube([a, add(mid(a, b), [0, 0, 0.06]), b], [0.07, 0.05, 0.07], T.nebula, { part: \`s\${i + 1}\`, near });
    v.line(a, b, C.star, 0.025, { part: \`s\${i + 1}\`, near: near + 1e-3 });
  });
  at.forEach((p, i) => {
    const part = \`s\${i}\`;
    const r = size[i]!;
    const near = v.near(p);
    for (const [k, y] of [[0.5, 0.4], [-0.3, -0.5], [-0.5, 0.5]] as const) v.tube([add(p, [k * r, y * r, -r * 0.7]), add(p, [k * r * 1.6, y * r * 1.3, -r * 1.7]), add(p, [k * r * 0.7, y * r * 0.8, -r * 2.5])], [0.035, 0.03, 0.008], i % 2 ? C.pink : C.cyan, { part, near: near - 0.01, width: 0.016 });
    v.glow(p, r * 2, i % 2 ? C.pink : C.cyan, { part, near: near - 0.02 });
    globe(v, p, r, T.team, [], part, near);
    // a star in every bell
    const s = r * 1.5;
    for (const d of [[0, 0, s], [v.c * s, -v.s * s, 0]] as V3[]) v.blade(sub(p, d), add(p, d), r * 0.2, [v.s, v.c, 0.6], C.star, { part, near: near + 2e-3, stroke: false });
    v.mass([{ at: p, r: r * 0.36 }], C.white, { part, near: near + 3e-3, outline: false });
  });
  const head = v.near(at[4]!) + 4e-3;
  for (const y of [1, -1]) eye(v, head, add(at[4]!, [0.2, 0.22 * y, 0.16]), [0.6, 0.7 * y, 0.4], 0.1, C.gold, 's4');
  const wave = (t: number, h: number): Track[] => at.map((_, i) => v.track(\`s\${i}\`, t, [0, 0.25, 0.5, 0.75, 1].map((k) => ({ t: k, move: [0, 0, h * Math.sin((k + i * 0.16) * Math.PI * 2)] as V3 }))));
  return { idle: wave(2.4, 0.06), move: wave(1, 0.08), attack: at.map((_, i) => throb(\`s\${i}\`, 0.5, 1.12 + i * 0.02)), death: falls(v, at.map((_, i) => \`s\${i}\`), {}) };
}

export const siphonophore = b.unit({
  name: 'Star Chain',
  desc: 'Five stars, one creature. Its lash hits everything close by.',
  tier: 2,
  supply: 4, hp: 10, shields: 350, armor: 0, speed: 3.9, sight: 9, size: 'large', attributes: ['psionic'],
  mergeFrom: ['torpedo-ray', 'torpedo-ray'],
  weapons: [{ name: 'Star Lash', damage: 25, cooldown: 1.25, range: 3, targets: 'both', bonus: { bio: 10 }, splash: { radius: 1, falloff: 'linear' }, projectile: { speed: 30, look: 'beam' } }],
  art: model(siphonophoreArt),
  sound: { attack: S.choir, death: S.fade, ready: S.choir },
});
`;export{a as default};
