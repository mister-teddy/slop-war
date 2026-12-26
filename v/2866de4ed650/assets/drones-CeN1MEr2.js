const e=`// The two that nobody pilots.
import { type Clips } from '@slopwar/api';
import { UP, add, driftClips, flicker, groove, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { lamp, model, plate } from '../model.ts';

function toolboxArt(v: View): Clips {
  for (const [y, part] of [[1, 'legs-a'], [-1, 'legs-b']] as const) {
    const near = v.near([0, 0.4 * y, 0.14]);
    v.box([0, 0.4 * y, 0.17], [0.56, 0.13, 0.16], T.rubber, { part, near });
    if (v.sees([0, y, 0]) > 0.05) for (const x of [-0.36, 0, 0.36]) v.disc([x, 0.535 * y, 0.17], [0, y, 0], 0.1, T.steel[0], { part, near: near + 1e-3, stroke: v.ink, width: 0.03 });
  }
  const body = plate(v, [0, 0, 0.3], [0.52, 0.36], [0.56, 0.4], 0.38, T.team, { part: 'body' });
  plate(v, [0, 0, 0.68], [0.57, 0.41], [0.44, 0.2], 0.16, T.white, { part: 'body', near: body + 0.02 });
  // the handle, for whoever is big enough
  v.tube([[0.26, 0, 0.8], [0.22, 0, 1.0], [-0.22, 0, 1.0], [-0.26, 0, 0.8]], [0.05, 0.05, 0.05, 0.05], T.joint, { part: 'body', near: body + 0.03 });
  // one good eye, one good hand
  const eye: V3 = [0.62, 0, 0.56];
  if (v.sees([1, 0, 0.1]) > 0.02) {
    v.disc(eye, [1, 0, 0.1], 0.2, C.dark, { part: 'body', near: body + 0.05, stroke: T.steel[0], width: 0.055 });
    lamp(v, add(eye, [0.02, 0, 0]), [1, 0, 0.1], 0.1, C.cyan, 'eye', body + 0.06);
  }
  const near = v.near([0.4, 0.5, 0.7]) + 0.03;
  const hand: V3 = [0.92, 0.42, 0.44];
  v.tube([[0.1, 0.44, 0.62], [0.34, 0.6, 1.02], hand], [0.075, 0.065, 0.055], T.steel, { part: 'arm', near });
  v.mass([{ at: [0.34, 0.6, 1.0], r: 0.09 }], T.brass, { part: 'arm', near: near + 1e-3 });
  for (const k of [1, -1]) v.tube([hand, add(hand, [0.12, 0.12 * k, -0.04]), add(hand, [0.24, 0.04 * k, -0.12])], [0.05, 0.05, 0.02], T.brass, { part: 'arm', near: near + 2e-3 });
  v.limb([-0.4, -0.24, 0.76], [-0.46, -0.26, 1.16], 0.02, T.steel, { part: 'body' });
  v.mass([{ at: [-0.46, -0.26, 1.2], r: 0.06 }], [C.lamp, C.signal], { part: 'eye' });
  return groove(v, [{ part: 'arm', at: [0.1, 0.44, 0.62], loose: 3 }], { beat: 2.6, step: 0.3, hop: 0.03, sway: 1.2, hit: 1, idle: [flicker('eye', 2.4)] });
}

export const toolbox = b.unit({
  name: 'Toolbox',
  desc: 'Carries, builds and repairs. The only one here without a pilot, and it is fine with that.',
  tier: 1, worker: true, from: 'mouse-hole',
  supply: 1, hp: 50, armor: 0, speed: 3.5, sight: 8, size: 'small', attributes: ['light', 'mech'],
  art: model(toolboxArt),
  sound: { ready: S.clunk, death: S.clunk },
});

function oddJobArt(v: View): Clips {
  // runs on a ball, steers with a screwdriver
  const ball = v.mass([{ at: [0, 0, 0.34], r: 0.34 }], T.team, { part: 'body' });
  v.hoop([0, 0, 0.34], [0, 1, 0.3], 0.33, T.white[0], 0.06, { part: 'body', near: ball + 1e-3 });
  v.disc([0, 0, 0.66], UP, 0.24, T.joint[1], { part: 'head', near: ball + 0.03 });
  const head = v.lathe([0, 0, 0.66], [0, 0, 0.4], [[0, 0.3], [0.5, 0.28], [0.85, 0.16], [1, 0.03]], T.white, { part: 'head', near: ball + 0.04 });
  lamp(v, [0.25, 0, 0.84], [1, 0, 0.3], 0.12, C.cyan, 'head', head + 1e-3);
  v.limb([-0.05, 0, 1.04], [-0.1, 0, 1.26], 0.018, T.steel, { part: 'head', near: head + 1e-3 });
  v.mass([{ at: [-0.1, 0, 1.28], r: 0.055 }], [C.lamp, C.signal], { part: 'head', near: head + 2e-3 });
  const r: V3 = [0.34, 0.34, 0.62];
  v.tube([[0.02, 0.28, 0.78], r], [0.06, 0.06], T.joint, { part: 'arm', near: v.near(r) });
  v.limb(r, add(r, [0.2, 0, 0.02]), 0.065, T.brass, { part: 'arm', near: v.near(r) + 1e-3 });
  v.limb(add(r, [0.24, 0, 0.02]), add(r, [0.48, 0, 0.05]), 0.028, T.steel, { part: 'arm', near: v.near(r) + 2e-3 });
  return driftClips(v, ['body', 'head', 'arm'], { period: 1.1, up: 0.06 });
}

export const oddJob = b.unit({
  name: 'Odd Job',
  desc: 'Assembled in a hurry from what was left. Shoots screws until it runs out.',
  tier: 1, supply: 1, hp: 90, armor: 0, speed: 3.4, sight: 7, size: 'small', attributes: ['light', 'mech'],
  weapons: [{ name: 'Loose Screws', fx: FX.scrap, damage: 9, cooldown: 1, range: 4, targets: 'both', projectile: { speed: 18, look: 'bullet' } }],
  art: model(oddJobArt),
  sound: { attack: S.rattle, death: S.clunk, ready: S.squeak },
});
`;export{e as default};
