const n=`// First light: the krill, the meteor crab, the comet archer, loose sparks and a dead star you can steer.
import { area, blink, damage, type Clips } from '@slopwar/api';
import { b } from '../ids.ts';
import { UP, add, bob3, driftClips, flash, flicker, hide, lunge3, pulse, recoil3, sway, throb, unit, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from '../art.ts';
import { eye, globe, hover, model, ring, swimmer, trail } from '../model.ts';

// --- Star Krill --------------------------------------------------------------------

function shrimpArt(v: View): Clips {
  hover(v, 0.62);
  const back: V3[] = [[-0.62, 0, 0.36], [-0.62, 0, 0.82], [-0.1, 0, 1.08], [0.4, 0, 0.86]];
  for (const y of [1, -1]) {
    v.blade([-0.6, 0, 0.42], [-0.34, 0.34 * y, 0.16], 0.12, UP, T.team, { part: 'tail', vein: C.cyan });
    for (const [i, x] of [-0.3, -0.06, 0.16].entries()) v.curve([[x, 0.1 * y, 0.72], [x + 0.06, 0.2 * y, 0.5], [x - 0.12, 0.2 * y, 0.32]], i % 2 ? C.pink : C.cyan, 0.045, { part: i % 2 ? 'legs-a' : 'legs-b' });
  }
  const host = v.tube(back, [0.12, 0.24, 0.31, 0.24], T.nebula, { part: 'body' });
  // shell plates
  v.tube([[-0.62, 0, 0.98], [-0.2, 0, 1.24], [0.24, 0, 1.08]], [0.07, 0.17, 0.08], T.team, { part: 'body', near: v.onto(host, UP, 2) });
  for (const [at, r] of [[[-0.44, 0, 0.96], 0.25], [[-0.12, 0, 1.0], 0.28], [[0.16, 0, 0.96], 0.26]] as [V3, number][]) v.hoop(at, [0.8, 0, at[0] * -0.6], r, '#ffffff60', 0.03, { part: 'body', near: v.onto(host, UP, 3) });
  for (const y of [1, -1]) {
    eye(v, host, [0.42, 0.2 * y, 0.98], [0.6, 0.75 * y, 0.3], 0.115);
    v.curve([[0.5, 0.08 * y, 1.02], [0.9, 0.24 * y, 1.42], [0.5, 0.5 * y, 1.56], [0.0, 0.56 * y, 1.4]], C.pink, 0.035, { part: 'head' });
    const arm = y > 0 ? 'arm-r' : 'arm-l';
    v.tube([[0.34, 0.2 * y, 0.72], [0.62, 0.36 * y, 0.62], [0.82, 0.2 * y, 0.62]], [0.06, 0.055, 0.07], T.nebula, { part: arm });
    v.mass([{ at: [0.88, 0.18 * y, 0.62], r: [0.13, 0.075, 0.09] }], T.team, { part: arm });
  }
  // the pinch of starlight it carries
  v.glow([0.98, 0, 0.66], 0.24, C.gold, { part: 'mote', near: v.near([0.98, 0, 0.66]) + 0.1 });
  v.mass([{ at: [0.98, 0, 0.66], r: 0.075 }], T.sun, { part: 'mote', near: v.near([0.98, 0, 0.66]) + 0.11 });
  return driftClips(v, ['body', 'head', 'arm-r', 'arm-l'], { period: 1.8, parts: ['tail', 'mote'], idle: [throb('mote', 1.2, 1.25), throb('hover', 1.8, 0.88), sway('tail', 1.4, 6)], move: [sway('tail', 0.3, 14), throb('mote', 0.6, 1.2)], attack: [lunge3(v, 'arm-r', 0.5, 0.2), lunge3(v, 'arm-l', 0.5, 0.2), lunge3(v, 'mote', 0.5, 0.2)] });
}

export const shrimp = b.unit({
  name: 'Star Krill',
  desc: 'Sweeps up starlight and plants seeds of buildings that grow on their own.',
  tier: 1, from: 'throne', worker: true,
  supply: 1, hp: 20, shields: 20, armor: 0, speed: 3.94, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Pinch', damage: 5, cooldown: 1.5, range: 0.2, targets: 'ground' }],
  art: model(shrimpArt),
  sound: { attack: S.pinch, death: S.fade, ready: S.twinkle },
});

// --- Meteor Crab -------------------------------------------------------------------

function crabArt(v: View): Clips {
  hover(v, 0.95, C.pink);
  // the shell is a meteorite, still hot inside
  const host = v.mass([{ at: [-0.16, 0, 0.92], r: [0.6, 0.64, 0.5] }, { at: [-0.42, 0.22, 1.12], r: 0.34 }, { at: [-0.1, -0.24, 1.22], r: 0.32 }], T.rock, { part: 'body' });
  for (const [n, s] of [[[0.2, 0.7, 0.7], 0.15], [[-0.5, 0.6, 0.6], 0.12], [[0.3, -0.7, 0.6], 0.14], [[-0.6, -0.5, 0.6], 0.11], [[0.1, 0.05, 1], 0.13]] as [V3, number][]) {
    const at = add([-0.16, 0, 0.94], [unit(n)[0] * 0.56, unit(n)[1] * 0.6, unit(n)[2] * 0.52]);
    v.disc(at, n, s, '#3a2c58', { part: 'body', near: v.onto(host, n, 3) });
    v.disc(add(at, [0, 0, -0.02]), n, s * 0.6, C.pink, { part: 'glow', near: v.onto(host, n, 4) });
  }
  for (const y of [1, -1]) {
    v.curve([[0.32, 0.3 * y, 1.0], [0.1, 0.52 * y, 0.98], [-0.14, 0.5 * y, 1.12], [-0.4, 0.62 * y, 0.94]], C.gold, 0.045, { part: 'glow', near: v.onto(host, [0.1, y, 0.3], 4) });
    for (const [i, x] of [0.12, -0.22, -0.52].entries()) v.tube([[x, 0.42 * y, 0.6], [x * 1.3, 0.92 * y, 0.62], [x * 1.4, 0.94 * y, 0.22]], [0.09, 0.075, 0.02], T.nebula, { part: (i + (y > 0 ? 1 : 0)) % 2 ? 'legs-a' : 'legs-b' });
  }
  // face
  v.mass([{ at: [0.42, 0, 0.72], r: [0.26, 0.4, 0.24] }], T.nebula, { part: 'head' });
  for (const y of [1, -1]) {
    v.tube([[0.52, 0.16 * y, 0.86], [0.62, 0.2 * y, 1.02], [0.64, 0.22 * y, 1.16]], [0.05, 0.045, 0.05], T.nebula, { part: 'head' });
    const e = v.mass([{ at: [0.64, 0.22 * y, 1.2], r: 0.12 }], C.cyan, { part: 'head', near: v.near([0.64, 0.22 * y, 1.2]) + 0.05 });
    v.disc([0.74, 0.24 * y, 1.23], [1, 0.2 * y, 0.3], 0.06, C.void, { part: 'head', near: v.onto(e, [1, 0.2 * y, 0.3], 2) });
    // claws
    const arm = y > 0 ? 'arm-r' : 'arm-l';
    v.tube([[0.36, 0.4 * y, 0.66], [0.66, 0.78 * y, 0.62], [0.9, 0.66 * y, 0.72]], [0.13, 0.12, 0.12], T.nebula, { part: arm });
    const c = v.near([1.1, 0.54 * y, 0.8]) + 0.06;
    v.tube([[0.88, 0.7 * y, 0.74], [1.12, 0.78 * y, 0.86], [1.42, 0.46 * y, 0.92]], [0.2, 0.22, 0.03], T.team, { part: arm, near: c });
    v.tube([[0.92, 0.6 * y, 0.68], [1.14, 0.48 * y, 0.62], [1.38, 0.36 * y, 0.74]], [0.13, 0.12, 0.03], T.team, { part: arm, near: c + 1e-3 });
  }
  // pebbles in orbit
  for (const [at, r] of [[[-0.86, 0.5, 1.42], 0.1], [[-0.7, -0.62, 1.5], 0.08], [[0.2, 0.1, 1.86], 0.09]] as [V3, number][]) v.mass([{ at, r }], T.rock, { part: 'orbit' });
  return driftClips(v, ['body', 'head', 'arm-r', 'arm-l'], { period: 2.2, up: 0.04, parts: ['glow', 'legs-a', 'legs-b', 'orbit'], idle: [bob3(v, 'orbit', 1.6, 0.1), pulse('glow', 1.6, 0.5)], move: [bob3(v, 'orbit', 0.8, 0.12), sway('legs-a', 0.4, 6), sway('legs-b', 0.4, -6), bob3(v, 'glow', 0.99, 0.052)], attack: [lunge3(v, 'arm-r', 0.8, 0.28), lunge3(v, 'arm-l', 0.8, 0.12), pulse('glow', 0.4, 0.4)] });
}

export const crab = b.unit({
  name: 'Meteor Crab',
  desc: 'Moved into a fallen star. The rock is still warm.',
  tier: 1, from: 'grotto', gas: 'none',
  supply: 2, hp: 145, shields: 60, armor: 2, speed: 3.15, sight: 9, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Crater Claws', damage: 9, hits: 2, cooldown: 1.1, range: 0.2, targets: 'ground' }],
  art: model(crabArt),
  sound: { attack: S.rock, death: S.fade, ready: S.rock },
});

// --- Comet Archer ------------------------------------------------------------------

function archerArt(v: View): Clips {
  hover(v, 0.8, C.gold);
  const [tail, nose]: [V3, V3] = [[-0.62, 0, 0.62], [0.62, 0, 1.12]];
  trail(v, [-0.62, 0, 0.62], [-1.36, 0, 0.34], 0.16, C.gold);
  const host = swimmer(v, { tail, nose, r: 0.37, fill: T.teal, fluke: 1.1, tailPart: 'tail', eye: 1.25, light: C.gold });
  v.tube([[0.52, 0, 1.08], [0.8, 0, 1.2]], [0.15, 0.1], T.teal, { part: 'body', near: v.near([0.7, 0, 1.16]) + 0.02 });
  v.disc([0.82, 0, 1.21], [0.92, 0, 0.38], 0.085, C.void, { part: 'body', near: v.near([0.7, 0, 1.16]) + 0.03, stroke: C.ink, width: 0.02 });
  // a sail of a dorsal fin and two wide side fins
  v.tube([[0.18, 0, 1.24], [-0.2, 0, 1.72]], [0.09, 0.012], T.team, { part: 'body', near: v.onto(host, UP, 6) });
  v.blade([0.24, 0, 1.2], [-0.48, 0, 1.78], 0.3, [0, 1, 0], T.team, { part: 'body', at: 0.4, near: v.onto(host, UP, 7), vein: C.gold });
  for (const y of [1, -1]) v.blade([0.14, 0.3 * y, 0.84], [-0.42, 0.98 * y, 0.6], 0.2, [0.3, 0.2 * y, 1], T.team, { part: y > 0 ? 'fin-r' : 'fin-l', vein: C.gold });
  ring(v, host + 0.02, [-0.06, 0, 0.86], [1, 0, 0.42], 0.6, 0.06, [C.gold, C.pink], 'ring');
  v.glow([1.0, 0, 1.28], 0.36, C.gold, { part: 'flash', near: 8 });
  v.mass([{ at: [1.0, 0, 1.28], r: 0.13 }], T.sun, { part: 'flash', near: 8.1 });
  return driftClips(v, ['body', 'ring'], { period: 1.9, parts: ['tail', 'fin-r', 'fin-l', 'trail'], hidden: ['flash'], idle: [sway('tail', 1.4, 7), throb('ring', 1.9, 1.06)], move: [sway('tail', 0.4, 12), sway('fin-r', 0.4, 8), sway('fin-l', 0.4, -8)], attack: [recoil3(v, 'body', 1.4, 0.14), recoil3(v, 'ring', 1.4, 0.1), flash('flash', 1.4)] });
}

export const archer = b.unit({
  name: 'Comet Archer',
  desc: 'Spits comets that splash on ground and air alike.',
  tier: 1, from: 'grotto',
  supply: 2, hp: 90, shields: 70, armor: 1, speed: 3.3, sight: 9, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Comet Shot', fx: FX.comet, damage: 15, cooldown: 1.4, range: 6, targets: 'both', bonus: { armored: 4, light: 4 }, projectile: { speed: 18, look: 'bubble' }, splash: { radius: 0.8, falloff: 'linear' } }],
  abilities: {
    leap: {
      name: 'Slingshot', fx: FX.comet, desc: 'Swings around its own gravity to a nearby point.',
      target: 'point', range: 8, cooldown: 14, research: 'riptide-leap',
      effect: blink(8),
    },
  },
  art: model(archerArt),
  sound: { attack: S.comet, death: S.fade, ready: S.twinkle, ability: { leap: S.swoop } },
});

// --- Spark Minnow ------------------------------------------------------------------

function minnowArt(v: View): Clips {
  trail(v, [-0.3, 0, 0.8], [-1.2, 0, 0.86], 0.2, C.pink);
  trail(v, [-0.3, 0, 0.8], [-0.96, 0, 0.84], 0.1, C.star);
  const host = swimmer(v, { tail: [-0.56, 0, 0.8], nose: [0.6, 0, 0.8], r: 0.32, fill: T.team, fin: T.sun, fluke: 0.9, eye: 1.5, light: C.gold, stars: 2, tailPart: 'tail' });
  v.blade([0.1, 0, 1.08], [-0.36, 0, 1.36], 0.13, [0, 1, 0], T.sun, { part: 'body', near: v.onto(host, UP, 4) });
  return driftClips(v, ['body'], { period: 1.1, parts: ['tail', 'trail'], idle: [sway('tail', 0.3, 12), flicker('trail', 0.4)], move: [sway('tail', 0.2, 16), flicker('trail', 0.25)], attack: [lunge3(v, 'body', 0.5, 0.25)] });
}

export const minnow = b.unit({
  name: 'Spark Minnow',
  desc: 'A loose spark from a Star Whale. Burns bright, then burns out.',
  tier: 1,
  air: true, supply: 0.5, hp: 20, shields: 15, armor: 0, speed: 5, sight: 7, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Spark Nip', fx: FX.ion, damage: 5, cooldown: 1, range: 2, targets: 'both' }],
  art: model(minnowArt),
  sound: { attack: S.pinch, death: S.twinkle, ready: S.twinkle },
});

// --- Neutron Pearl -----------------------------------------------------------------

function pearlArt(v: View): Clips {
  hover(v, 0.8, C.violet);
  const at: V3 = [0, 0, 0.74];
  v.glow(at, 0.82, C.violet, { part: 'aura', near: -5 });
  const host = globe(v, at, 0.36, T.team, [], 'core');
  v.mass([{ at: [0, 0, 0.74], r: 0.24 }], [C.white, C.cyan], { part: 'core', outline: false, near: host + 1e-3 });
  ring(v, host + 0.01, at, [0.5, 0.2, 1], 0.6, 0.06, [C.star, C.violet], 'ring-a');
  ring(v, host + 0.02, at, [-0.6, 0.4, 0.7], 0.52, 0.045, [C.cyan, C.pink], 'ring-b');
  return { idle: [throb('core', 0.4, 1.12), throb('aura', 0.4, 1.2), throb('ring-a', 0.6, 0.86), throb('ring-b', 0.5, 1.1)], death: [{ part: 'core', period: 0.4, keys: [{ t: 0, scale: 1, alpha: 1 }, { t: 1, scale: 2.2, alpha: 0 }] }, hide('ring-a'), hide('ring-b')] };
}

export const pearl = b.unit({
  name: 'Neutron Pearl',
  desc: 'A dead star you steer. It bursts after 2 seconds, on whoever is there.',
  tier: 1,
  invulnerable: true, supply: 0, hp: 1, shields: 1, armor: 0, speed: 5.9, sight: 4, size: 'small', attributes: ['light'],
  onDeath: area(1.5, 'all', damage(145)),
  art: model(pearlArt),
  sound: { death: S.nova, ready: S.hum },
});
`;export{n as default};
