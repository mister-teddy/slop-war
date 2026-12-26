const e=`// Programs too big to close: a rolling tank, a mind that drifts, a ray nobody can reach and the giant everything runs on.
import { area, channel, damage, mode, sequence, status, zone, type Clips, type Track } from '@slopwar/api';
import { UP, add, groove, hide, wings3, type Fill, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { beat, chip, core, gape, mark, model, shard, solid, stilt, striking, stutter } from '../model.ts';

// --- Rollback --------------------------------------------------------------------------

function rollbackArt(v: View): Clips {
  // plates over a soft back: it stands up to shoot and curls up to leave
  for (const x of [1, -1]) for (const y of [1, -1]) stilt(v, [0.4 * x, 0.3 * y, 0.62], [0.62 * x, 0.76 * y, 0.62], [0.78 * x, 0.9 * y, 0], 0.11, x * y > 0 ? 'legs-a' : 'legs-b', T.slate);
  const mid = v.near([0, 0, 0.8]);
  v.mass([{ at: [0, 0, 0.72], r: [0.86, 0.46, 0.36] }], T.slate, { part: 'body', near: mid - 0.06 });
  core(v, [0, 0, 0.94], 0.42, mid - 0.04);
  for (const [i, [x, k]] of ([[-0.7, 0.84], [-0.27, 1.04], [0.2, 1.08], [0.62, 0.86]] as const).entries())
    solid(v, [x, 0, 0.5], [[0.24 * k, -0.02], [0.27 * k, 0.42 * k], [0.04, 0.74 * k], [-0.2 * k, 0.66 * k], [-0.3 * k, 0.1]], 0.7 * k, i % 2 ? T.bone : T.team, { part: i < 2 ? 'lid-b' : 'lid-f', k: 0.6, belt: 0.42, near: mid + 0.1 * v.near([x, 0, 0]), ghost: i === 2 });
  mark(v, [-1.0, 0, 0.8], 0.25, mid + 0.1 * v.near([-0.7, 0, 0]) + 0.01, { part: 'lid-b' });
  v.tube([[-0.8, 0, 0.6], [-1.3, 0, 0.44], [-1.8, 0, 0.6]], [0.17, 0.1, 0.03], T.slate, { part: 'tail', near: mid - 0.12 * v.c });
  v.lathe([0.72, 0, 0.72], [0.82, 0, -0.34], [[0, 0.2], [0.3, 0.27], [0.7, 0.16], [1, 0.05]], T.slate, { part: 'head', near: mid + 0.12 * v.c });
  const lids = ['lid-b', 'lid-f'].map((part) => ({ part, at: [0, 0, 0] as V3, loose: 0 }));
  return striking(groove(v, [...lids, { part: 'head', at: [0.7, 0, 0.7], loose: 2.4 }, { part: 'tail', at: [-0.8, 0, 0.5], loose: 4 }], { beat: 2.6, step: 0.6, hop: 0.04, sway: 1.8, force: 0.2, idle: [beat()], move: [] }), gape(v, 1.4, { 'lid-b': [-0.34, 0, 0.12], 'lid-f': [0.34, 0, 0.12] }));
}
function rollingArt(v: View): Clips {
  // two drawings of the same wheel take turns, so it rolls whichever way you look at it
  const N = 12;
  const at: V3 = [0, 0, 1];
  const rim = Array.from({ length: N }, (_, i) => [Math.cos((i / N) * Math.PI * 2), Math.sin((i / N) * Math.PI * 2)] as const);
  const near = v.near(at);
  for (const [part, shift] of [['spin-a', 0], ['spin-b', 2]] as const) {
    const pale: Record<number, Fill> = {};
    for (const i of [0, 1, 4, 5, 8, 9]) pale[(i + shift) % N] = T.bone;
    solid(v, at, rim, 0.46, T.team, { part, near: near + shift * 1e-3, k: 0.74, belt: 0.6, flank: T.slate, edges: pale });
  }
  // the plates close like a fan
  for (const y of [1, -1]) if (v.sees([0, y, 0.12]) > 0.05) {
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; shard(v, [0, 0.47 * y, 1], [Math.cos(a) * 0.68, 0.47 * y, 1 + Math.sin(a) * 0.68], 0.1, i % 2 ? T.bone : T.team, { part: 'body', near: near + 0.02, belly: 0.6 }); }
    core(v, [0, 0.48 * y, 1], 0.1, near + 0.03);
  }
  v.glow(at, 1.2, C.lime, { part: 'core', near: near - 0.05 });
  const flip = (period: number): Track[] => (['spin-a', 'spin-b'] as const).map((part, i) => ({ part, period, keys: i ? [{ t: 0, alpha: 0 }, { t: 0.5, alpha: 0 }, { t: 0.501, alpha: 1 }, { t: 1, alpha: 1 }] : [{ t: 0, alpha: 1 }, { t: 0.5, alpha: 1 }, { t: 0.501, alpha: 0 }, { t: 1, alpha: 0 }] }));
  return { idle: [...flip(1.6), beat()], move: [...flip(0.16), beat(0.5)], death: ['spin-a', 'spin-b', 'core', 'body'].map((part) => ({ part, period: 0.9, keys: [{ t: 0, alpha: 1 }, { t: 0.4, dx: 0.1, rotate: 20, alpha: 1 }, { t: 1, dx: 0.2, rotate: 40, alpha: 0 }] })) };
}

export const rollback = b.unit({
  name: 'Rollback', desc: 'Curled up it rolls over the map. Unrolled, its beam goes through whole lines.',
  tier: 3, from: 'folder', requires: ['home-final'],
  supply: 5, hp: 370, shields: 120, armor: 3, speed: 1.9, sight: 10, size: 'large', attributes: ['armored', 'mech'], openBack: 0.5,
  weapons: [{ name: 'Undo', fx: FX.lime, damage: 46, cooldown: 2, range: 6.5, targets: 'ground', bonus: { armored: 14 }, line: { width: 1.1 } }],
  modes: {
    rolling: { name: 'Rolling', switchTime: 0.9, speed: 5, armor: 5, weapons: [], art: model(rollingArt) },
    open: { name: 'Unrolled', switchTime: 0.9 },
  },
  abilities: {
    roll: { name: 'Curl Up', desc: 'Rolls fast behind thicker plates, and cannot shoot.', target: 'self', effect: mode('rolling') },
    unroll: { name: 'Unroll', desc: 'Stands up to fire its beam.', target: 'self', effect: mode('open') },
  },
  art: model(rollbackArt),
  sound: { attack: S.crash, death: S.crash, ready: S.loop, ability: { roll: S.loop, unroll: S.pop } },
});

// --- The Cloud -------------------------------------------------------------------------

function cloudArt(v: View): Clips {
  // a small storm, and everything it is plugged into
  const Z = 1.5;
  const mid = v.near([0, 0, Z]);
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * Math.PI * 2;
    const [x, y, len] = [Math.cos(a), Math.sin(a), 0.75 + ((i * 5) % 9) / 14];
    const part = i % 2 ? 'arms-a' : 'arms-b';
    const near = mid - 0.1 + 0.05 * v.near([x, y, 0]);
    const pts: V3[] = [[x * 0.36, y * 0.36, Z - 0.2], [x * 0.62, y * 0.62, Z - 0.6 * len], [x * 0.44, y * 0.44, Z - 1.1 * len], [x * 0.6, y * 0.6, Z - 1.55 * len]];
    v.curve(pts, C.ink, 0.085, { part, near });
    v.curve(pts, i % 3 ? T.storm[0] : 'team', 0.045, { part, near: near + 1e-3 });
    if (i % 3 === 0) chip(v, add(pts[3]!, [0, 0, -0.08]), [0.07, 0.07, 0.1], T.team, { part, near: near + 2e-3 });
  }
  core(v, [0, 0, Z - 0.16], 0.4, mid - 0.06, C.pink);
  v.lathe([0, 0, Z - 0.16], [0, 0, 0.16], [[0, 0.5], [0.5, 0.74], [1, 0.72]], T.team, { part: 'body', near: mid - 0.02, sharp: true });
  v.mass([{ at: [0, 0, Z + 0.28], r: [0.74, 0.74, 0.36] }, { at: [0.62, 0.02, Z + 0.12], r: 0.27 }, { at: [0.08, 0.66, Z + 0.12], r: 0.3 }, { at: [0, -0.68, Z + 0.12], r: 0.27 }, { at: [0.46, 0.3, Z + 0.24], r: 0.34 }, { at: [0.36, -0.36, Z + 0.24], r: 0.38 }, { at: [-0.44, 0.34, Z + 0.24], r: 0.4 }, { at: [-0.5, -0.24, Z + 0.2], r: 0.36 }, { at: [-0.04, 0.08, Z + 0.62], r: 0.42 }], T.storm, { part: 'body', near: mid });
  mark(v, [-0.1, 0, Z + 1.0], 0.24, mid + 0.01, { n: [-0.3, 0, 1] });
  // lightning finds its way through
  for (const [i, y] of [-0.34, 0.3].entries()) v.curve([[0.72, y, Z + 0.4], [0.82, y + 0.1, Z + 0.22], [0.76, y - 0.04, Z + 0.14], [0.84, y + 0.06, Z - 0.1]], i ? C.white : C.pink, 0.05, { part: 'bolt', near: mid + 0.02 });
  const strike: Track = { part: 'bolt', period: 2.7, keys: [{ t: 0, alpha: 0 }, { t: 0.4, alpha: 0 }, { t: 0.42, alpha: 1 }, { t: 0.46, alpha: 0.2 }, { t: 0.49, alpha: 1 }, { t: 0.54, alpha: 0 }, { t: 1, alpha: 0 }] };
  return groove(v, [{ part: 'arms-a', at: [0, 0, Z], loose: 3 }, { part: 'arms-b', at: [0, 0, Z], loose: -2 }], { beat: 2.8, step: 1.6, air: Z, sway: 3, idle: [beat(2.2), strike], move: [beat(1), strike], attack: [{ ...strike, period: 0.8 }] });
}

export const cloud = b.unit({
  name: 'The Cloud', desc: 'Somebody else\\'s computer. Soon yours is, too.',
  tier: 3, from: 'uplink', requires: ['home-final'], gas: 'high', air: true,
  supply: 4, hp: 170, shields: 160, armor: 0, speed: 2.6, sight: 11, size: 'large', attributes: ['mech', 'psionic'], detector: true,
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Data Leak', fx: FX.error, damage: 11, cooldown: 1, range: 6, targets: 'both', projectile: { speed: 16, look: 'orb' } }],
  abilities: {
    sync: { name: 'Sync', fx: FX.error, desc: 'Plugs into an enemy and takes over while it holds on. 4 seconds.', target: 'enemy', range: 7, energy: 100, cooldown: 20, effect: { ...channel(4, 0.5, status({ control: true }, 0.8)), leash: 9 } },
    drain: { name: 'Low Battery', fx: FX.signal, desc: 'Enemies in the area do 30 % less damage for 6 seconds.', target: 'point', range: 8, energy: 50, effect: area(2.2, 'enemies', status({ damage: -0.3 }, 6)) },
  },
  art: model(cloudArt),
  sound: { attack: S.paste, death: S.crash, ready: S.hello, ability: { sync: S.ring, drain: S.off } },
});

// --- Airplane Mode ---------------------------------------------------------------------

function airplaneArt(v: View): Clips {
  const near = v.near([0, 0, 0.5]);
  // a ray, folded from one sheet
  for (const y of [1, -1]) {
    const part = y > 0 ? 'wing-r' : 'wing-l';
    const n = near + (v.near([0, y, 0]) > 0 ? 0.03 : -0.03);
    const [nose, hip, tip, tail]: [V3, V3, V3, V3] = [[0.96, 0.16 * y, 0.44], [0.2, 0.2 * y, 0.6], [-0.62, 1.62 * y, 0.62], [-0.86, 0.14 * y, 0.5]];
    v.face([nose, [0.12, 0.92 * y, 0.5], hip], T.team, { part, near: n, both: true, out: [0.3, 0.5 * y, 1] });
    v.face([[0.12, 0.92 * y, 0.5], tip, hip], T.night, { part, near: n, both: true, out: [0.1, 0.2 * y, 1] });
    v.face([hip, tip, [-0.56, 0.72 * y, 0.52]], T.team, { part, near: n, both: true, out: [-0.4, -0.1 * y, 1] });
    v.face([hip, [-0.56, 0.72 * y, 0.52], tail], T.night, { part, near: n, both: true, out: [-0.6, 0.1 * y, 1] });
  }
  const body = solid(v, [0, 0, 0.5], [[1.12, -0.06], [0.7, 0.14], [0, 0.26], [-0.86, 0.1], [-0.9, -0.04], [0.3, -0.16]], 0.24, T.night, { part: 'body', near: near + 0.05, k: 0.4, belt: 0.3, edges: { 1: T.team }, ghost: true });
  mark(v, [-0.06, 0, 0.78], 0.2, body, { n: [-0.1, 0, 1] });
  // the paper tail of a kite
  const tail: V3[] = [[-0.86, 0, 0.5], [-1.2, 0.08, 0.46], [-1.6, -0.08, 0.5], [-2.0, 0.04, 0.54]];
  v.curve(tail, C.ink, 0.08, { part: 'tail', near: near - 0.01 });
  for (const p of tail.slice(1)) for (const y of [1, -1]) v.face([p, add(p, [0.12, 0.2 * y, 0]), add(p, [-0.12, 0.2 * y, 0])], T.team, { part: 'tail', near, both: true, out: UP });
  const flap = wings3(v, [0, 0.16, 0.55], [-0.4, 1.6, 0.6], 2.2, 10, -14);
  const fast = wings3(v, [0, 0.16, 0.55], [-0.4, 1.6, 0.6], 1.1, 14, -18);
  return groove(v, [{ part: 'tail', at: [-0.8, 0, 0.5], loose: 5 }], { beat: 2.2, step: 1.1, air: 0.5, sway: 2.4, idle: [...flap, beat(2), ...stutter(5.3)], move: [...fast, beat()] });
}

export const airplaneMode = b.unit({
  name: 'Airplane Mode', desc: 'No signal, so nobody sees it. It drops what it carries on whoever is below.',
  tier: 3, from: 'uplink', requires: ['home-final'], gas: 'high', air: true, cloaked: true,
  supply: 4, hp: 170, shields: 110, armor: 0, speed: 3.6, sight: 9, size: 'large', attributes: ['armored', 'mech'],
  weapons: [{ name: 'Drop', fx: FX.fire, damage: 48, cooldown: 2.4, range: 2, targets: 'ground', bonus: { structure: 26 }, splash: { radius: 1.2, falloff: 'linear' }, projectile: { speed: 9, look: 'firepot' } }],
  abilities: { trail: { name: 'Carpet Update', fx: FX.fire, desc: 'Leaves a burning field for 5 seconds.', target: 'point', range: 3, cooldown: 30, effect: zone(1.8, 5, 'enemies', damage(7), 0.5) } },
  art: model(airplaneArt),
  sound: { attack: S.swoosh, death: S.crash, ready: S.swoosh, ability: { trail: S.crash } },
});

// --- Legacy System -----------------------------------------------------------------------

function legacyArt(v: View): Clips {
  // a slab with arms, older than heads
  for (const [y, part] of [[1, 'legs-a'], [-1, 'legs-b']] as const) {
    const near = v.near([0, 0.4 * y, 0.3]);
    v.limb([-0.06, 0.34 * y, 1.2], [0.02, 0.44 * y, 0.3], 0.13, T.graphite, { part, near: near - 1e-3 });
    solid(v, [0.08, 0.46 * y, 0], [[0.42, 0], [0.32, 0.22], [-0.26, 0.26], [-0.36, 0]], 0.26, T.graphite, { part, near, k: 0.8 });
  }
  const Z = 1.06;
  const near = v.near([0, 0, 2]);
  const trunk = solid(v, [0, 0, Z], [[0.36, 0], [0.56, 0.7], [0.5, 1.7], [0.2, 2.0], [-0.36, 1.94], [-0.56, 1.2], [-0.4, 0.06]], 0.86, T.beige, { part: 'body', k: 0.84, belt: 0.7, near, ghost: true });
  if (v.sees([1, 0, 0.1]) > 0.08) {
    // the only thing it has to say is that it is waiting for you
    const P = (y: number, z: number): V3 => [0.565 - Math.max(0, z - 0.7) * 0.06, y, Z + z];
    v.face([P(-0.5, 1.5), P(0.5, 1.5), P(0.5, 0.84), P(-0.5, 0.84)], T.graphite, { part: 'body', near: trunk + 2e-3, out: [1, 0, 0.1] });
    v.face([P(-0.42, 1.43), P(0.42, 1.43), P(0.42, 0.91), P(-0.42, 0.91)], C.screen, { part: 'body', near: trunk + 3e-3, out: [1, 0, 0.1] });
    v.face([P(-0.32, 1.33), P(-0.18, 1.33), P(-0.18, 1.08), P(-0.32, 1.08)], C.lime, { part: 'cursor', near: trunk + 4e-3, out: [1, 0, 0.1] });
    v.face([P(-0.56, 0.62), P(0.56, 0.62), P(0.5, 0.36), P(-0.5, 0.36)], T.team, { part: 'body', near: trunk + 2e-3, out: [1, 0, -0.1] });
    for (const y of [-0.3, -0.1, 0.1, 0.3]) v.line(P(y, 0.56), P(y, 0.42), C.ink, 0.06, { part: 'body', near: trunk + 3e-3 });
  }
  mark(v, [-0.6, 0, Z + 1.24], 0.42, trunk);
  // moss has moved in on top
  v.mass([{ at: [-0.06, 0.52, Z + 1.94], r: [0.3, 0.26, 0.07] }, { at: [-0.02, 0.2, Z + 1.98], r: [0.3, 0.3, 0.08] }, { at: [0.26, 0.4, Z + 1.88], r: [0.16, 0.24, 0.08] }], T.moss, { part: 'body', near: trunk + 5e-3 });
  // arms down to the ground
  for (const y of [1, -1]) {
    const part = y > 0 ? 'arm-r' : 'arm-l';
    const k = y > 0 ? 1.22 : 0.9;
    const [shoulder, elbow]: [V3, V3] = [[0, 1.0 * y, Z + 1.5], [0.2, 1.62 * y, Z + 0.86]];
    const n = near + 0.35 * v.near([0.4, 1.3 * y, 0]);
    v.limb([0, 0.8 * y, Z + 1.5], elbow, 0.13, T.graphite, { part, near: n });
    v.limb(elbow, [0.3, 1.56 * y, 1.2 * k], 0.13, T.graphite, { part, near: n + 5e-4 });
    solid(v, shoulder, [[0.34, -0.2], [0.26, 0.3], [-0.26, 0.34], [-0.36, -0.16]], 0.3, T.team, { part, near: n + 1e-3, k: 0.74 });
    solid(v, [0.44, 1.56 * y, 0.08], [[0.34 * k, 0], [0.42 * k, 0.6], [0.2, 1.36 * k], [-0.3, 1.4 * k], [-0.4 * k, 0.56], [-0.3 * k, 0]], 0.33 * k, T.beige, { part, near: n + 2e-3, k: 0.78, edges: { 1: T.team } });
  }
  const type: Track = { part: 'cursor', period: 1.1, keys: [{ t: 0, alpha: 1 }, { t: 0.5, alpha: 1 }, { t: 0.501, alpha: 0 }, { t: 1, alpha: 0 }] };
  return groove(v, [{ part: 'arm-r', at: [0, 1.0, Z + 1.5], loose: 3.4 }, { part: 'arm-l', at: [0, -1.0, Z + 1.5], loose: 3 }], { beat: 3.6, step: 1.1, hop: 0.05, sway: 1.5, hit: 1.1, force: 1.1, topples: true, idle: [beat(2.4), type, ...stutter(5.1)], move: [type], attack: [hide('cursor')] });
}

export const legacySystem = b.unit({
  name: 'Legacy System', desc: 'Older than anyone here. Nobody dares to switch it off, though the switch is right there on its back.',
  tier: 3, from: 'folder', requires: ['home-final'], limit: 3,
  supply: 8, hp: 1150, shields: 220, armor: 3, speed: 2.2, sight: 10, size: 'massive', attributes: ['armored', 'mech', 'massive'], openBack: 1,
  weapons: [{ name: 'Hard Drive', fx: FX.pixel, damage: 78, cooldown: 1.9, range: 1.2, targets: 'ground', splash: { radius: 1.4, falloff: 'linear' } }],
  abilities: { reboot: { name: 'Have You Tried Turning It Off', fx: FX.error, desc: 'Slams the ground: 40 damage and a 1.5 second stun close by.', target: 'self', cooldown: 30, effect: area(3, 'enemies', sequence(damage(40), status({ stun: true }, 1.5))) } },
  art: model(legacyArt),
  sound: { attack: S.thud, death: S.crash, ready: S.thud, ability: { reboot: S.crash } },
});
`;export{e as default};
