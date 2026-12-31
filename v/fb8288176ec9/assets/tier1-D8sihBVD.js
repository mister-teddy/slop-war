const e=`// The programs that open first: the Mouse, the Ping and the Packet.
import { status, type Clips } from '@slopwar/api';
import { add, groove, type Fill, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { beat, chip, core, gape, mark, model, shard, solid, stilt, striking, stutter } from '../model.ts';

// --- Mouse -------------------------------------------------------------------------

function mouseArt(v: View): Clips {
  const body = solid(v, [0, 0, 0.08], [[0.72, 0], [0.74, 0.16], [0.34, 0.5], [-0.34, 0.54], [-0.72, 0.3], [-0.74, 0]], 0.5, T.putty, { part: 'body', ghost: true });
  // its buttons are its ears
  for (const y of [1, -1]) solid(v, [0.12, 0.3 * y, 0.56], [[0.36, 0], [0.24, 0.12], [-0.12, 0.42], [-0.24, 0.32], [-0.14, 0]], 0.17, T.team, { part: 'ears', near: body + 0.02 + 0.01 * v.near([0, y, 0]) });
  v.cyl([0.36, -0.07, 0.56], [0.36, 0.07, 0.56], 0.12, T.graphite, { part: 'body', near: body + 0.05 });
  // the cable
  const cable: V3[] = [[-0.7, 0, 0.24], [-1.0, 0.1, 0.12], [-1.08, -0.26, 0.4], [-1.28, -0.1, 0.62]];
  const near = v.near([-0.9, 0, 0.2]);
  v.curve(cable, C.ink, 0.13, { part: 'tail', near });
  v.curve(cable, T.graphite[0], 0.075, { part: 'tail', near: near + 1e-3 });
  chip(v, [-1.28, -0.1, 0.68], [0.1, 0.13, 0.08], T.team, { part: 'tail', near: near + 2e-3 });
  return groove(v, [{ part: 'ears', at: [0, 0, 0.5], loose: 2.4 }, { part: 'tail', at: [-0.7, 0, 0.24], loose: 4 }], { beat: 1.7, step: 0.26, hop: 0.05, sway: 2, idle: stutter(4.1) });
}

export const mouse = b.unit({
  name: 'Mouse', desc: 'Fetches, clicks and drags whole buildings into place.',
  tier: 1, worker: true, from: 'home',
  supply: 1, hp: 25, shields: 20, armor: 0, speed: 3.94, sight: 8, size: 'small', attributes: ['light', 'mech'],
  weapons: [{ name: 'Left Click', damage: 5, cooldown: 1.5, range: 0.2, targets: 'ground' }],
  art: model(mouseArt),
  sound: { attack: S.click, death: S.off, ready: S.click },
});

// --- Ping --------------------------------------------------------------------------

function pingArt(v: View): Clips {
  // a seed on three needles
  const Z = 0.92;
  for (const [i, a] of [Math.PI, 1.05, -1.05].entries()) {
    const [x, y] = [Math.cos(a), Math.sin(a)];
    stilt(v, [x * 0.12, y * 0.12, Z - 0.12], [x * 0.66, y * 0.66, Z + 0.22], [x * 1.12, y * 1.12, 0], 0.075, i ? (i > 1 ? 'legs-b' : 'legs-a') : 'legs-b', T.bone);
  }
  const near = v.near([0, 0, Z]);
  v.lathe([-0.4, 0, Z], [0.94, 0, 0], [[0, 0.1], [0.3, 0.3], [0.6, 0.26], [1, 0.02]], T.bone, { part: 'body', near });
  core(v, [0.02, 0, Z], 0.26, near + 1e-3);
  for (const y of [1, -1]) solid(v, [0, 0.2 * y, Z], [[0.74, 0], [0.3, 0.32], [-0.3, 0.36], [-0.56, 0.06], [-0.3, -0.3], [0.3, -0.24]], 0.17, T.team, { part: y > 0 ? 'lid-r' : 'lid-l', near: near + 0.02 + 0.03 * v.near([0, y, 0]), k: 0.62, belt: 0.3, ghost: y > 0 });
  mark(v, [-0.5, 0, Z + 0.06], 0.2, near + 0.08);
  const lids = ['lid-r', 'lid-l'].map((part) => ({ part, at: [0, 0, 0] as V3, loose: 0 }));
  return striking(groove(v, lids, { beat: 1.1, step: 0.2, hop: 0.05, sway: 3, force: 0.3, idle: [beat(0.9), ...stutter(2.3)], move: [beat(0.5)] }), gape(v, 0.6, { 'lid-r': [0, 0.26, 0.1], 'lid-l': [0, -0.26, 0.1] }));
}

export const ping = b.unit({
  name: 'Ping', desc: 'Is anybody there? Asked by dozens of them at once.',
  tier: 1, from: 'desktop', gas: 'none',
  supply: 0.5, hp: 34, shields: 8, armor: 0, speed: 4.3, sight: 8, size: 'small', attributes: ['light', 'mech'], openBack: 0.5,
  weapons: [{ name: 'Echo', fx: FX.lime, damage: 4, cooldown: 0.85, range: 3, targets: 'both', projectile: { speed: 20, look: 'bullet' } }],
  art: model(pingArt),
  sound: { attack: S.click, death: S.pop, ready: S.ring },
});

// --- Packet ------------------------------------------------------------------------

function packetArt(v: View): Clips {
  // a long flat crate, and what was shipped alive has pushed its neck out of the lid
  const [l, w, lo, hi]: [number, number, number, number] = [0.74, 0.44, 0.46, 1.06];
  const Z = (lo + hi) / 2;
  for (const x of [1, -1]) for (const y of [1, -1]) stilt(v, [0.4 * x, 0.2 * y, lo + 0.1], [0.72 * x, 0.72 * y, lo + 0.26], [0.92 * x, 0.92 * y, 0], 0.085, x * y > 0 ? 'legs-a' : 'legs-b', T.ox);
  const near = v.near([0, 0, Z]);
  v.mass([{ at: [-0.1, 0, Z - 0.02], r: [0.56, 0.34, 0.27] }], T.ox, { part: 'beast', near });
  const slat = (at: V3, half: V3, fill: Fill): void => { chip(v, at, half, fill, { part: 'body', near: near + 0.4 * v.near([at[0], at[1], at[2] - Z]) }); };
  const t = 0.06;
  for (const y of [1, -1]) for (const [i, z] of [lo, Z, hi].entries()) slat([0, w * y, z], [l + t, t, 0.085], i === 1 ? T.bone : T.team);
  for (const x of [1, -1]) for (const [i, z] of [lo, Z, hi].entries()) slat([l * x, 0, z], [t, w - t, 0.085], i === 1 ? T.bone : T.team);
  mark(v, [-l - 0.08, 0, Z], 0.2, near + 0.4 * v.near([-l, 0, 0]) + 0.02, { n: [-1, 0, 0] });
  const up = near + 0.5;
  v.tube([[-0.16, 0, Z + 0.1], [-0.06, 0, hi + 0.34], [0.3, 0, hi + 0.62], [0.62, 0, hi + 0.5]], [0.27, 0.2, 0.17, 0.2], T.ox, { part: 'neck', near: up });
  const maw: V3 = [0.68, 0, hi + 0.46];
  for (const [i, a] of [0.6, 1.57, 2.54, 4.0, 5.4].entries()) shard(v, add(maw, [-0.06, 0.16 * Math.cos(a), 0.16 * Math.sin(a)]), add(maw, [0.26, 0.32 * Math.cos(a), 0.32 * Math.sin(a)]), 0.09, i % 2 ? T.bone : T.graphite, { part: 'neck', near: up + 0.02 * v.c });
  core(v, maw, 0.13, up + (v.c > -0.2 ? 0.03 : -0.03));
  const spit = v.track('neck', 0.9, [{ t: 0, move: [0, 0, 0] }, { t: 0.14, move: [-0.2, 0, 0.06] }, { t: 0.26, move: [0.2, 0, -0.03] }, { t: 0.52, move: [0, 0, 0] }, { t: 1, move: [0, 0, 0] }]);
  return striking(groove(v, [{ part: 'neck', at: [0, 0, hi], loose: 3.2 }], { beat: 2.1, step: 0.5, hop: 0.05, sway: 2.2, force: 0.3, idle: [beat(), ...stutter(3.9)], move: [beat(0.8)] }), [spit]);
}

export const packet = b.unit({
  name: 'Packet', desc: 'Handle with care. Whatever is in the crate shoots at ground and air.',
  tier: 1, from: 'desktop',
  supply: 2, hp: 100, shields: 25, armor: 1, speed: 3.1, sight: 9, size: 'medium', attributes: ['armored', 'mech'], openBack: 0.5,
  weapons: [{ name: 'Special Delivery', fx: FX.lime, damage: 14, cooldown: 1.15, range: 5, targets: 'both', bonus: { armored: 4 }, projectile: { speed: 19, look: 'orb' } }],
  abilities: { fragile: { name: 'Wrong Address', fx: FX.idle, desc: 'The target walks 40 % slower for 4 seconds.', target: 'enemy', range: 6, cooldown: 14, effect: status({ speed: -0.4 }, 4), research: 'double-tape' } },
  art: model(packetArt),
  sound: { attack: S.pop, death: S.off, ready: S.swoosh, ability: { fragile: S.buffer } },
});
`;export{e as default};
