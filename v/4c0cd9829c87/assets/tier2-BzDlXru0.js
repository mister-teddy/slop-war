const e=`// Monster tier 2: the commuter, the siren, the power cut, the one you owe money to and the late flight.
import { cone as fan, damage, status, zone, type Clips } from '@slopwar/api';
import { UP, add, bolt, driftClips, fade, flicker, folk, groove, mul, poly, pulse, throb, wings3, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { coral, jaws, model, pylon, seam } from '../model.ts';

// --- Rush Hour ---------------------------------------------------------------------

function rushHourArt(v: View): Clips {
  // six legs, so three can always be late
  for (const y of [1, -1]) for (const [i, x] of [0.52, 0.02, -0.46].entries()) {
    const part = (i % 2 === 0) === (y > 0) ? 'legs-a' : 'legs-b';
    v.tube([[x, 0.2 * y, 0.42], [x + 0.08, 0.44 * y, 0.38], [x + 0.02, 0.46 * y, 0.08]], [0.1, 0.075, 0.055], T.rust, { part });
    v.mass([{ at: [x + 0.09, 0.47 * y, 0.05], r: [0.12, 0.075, 0.05] }], T.rust, { part });
  }
  const body = v.mass([
    { at: [0.5, 0, 0.48], r: [0.28, 0.25, 0.2] },
    { at: [0.0, 0, 0.46], r: [0.44, 0.25, 0.19] },
    { at: [-0.48, 0, 0.46], r: [0.28, 0.22, 0.18] },
    { at: [0.36, 0, 0.36], r: [0.38, 0.19, 0.13], fill: T.belly },
  ], T.rust, { part: 'body' });
  v.tube([[-0.66, 0, 0.48], [-0.98, 0, 0.44], [-1.26, 0, 0.62], [-1.42, 0, 0.94]], [0.15, 0.1, 0.07, 0.03], T.rust, { part: 'tail' });
  // a street light it did not stop for
  v.limb([-1.36, 0, 0.8], [-1.5, 0, 1.24], 0.03, T.steel, { part: 'tail' });
  v.glow([-1.42, 0, 1.26], 0.26, C.lamp, { part: 'tail' });
  v.mass([{ at: [-1.44, 0, 1.25], r: [0.11, 0.06, 0.045] }], [C.lamp, '#d9b35a'], { part: 'tail' });
  // the 8:15, with the fares still in it
  const bus: V3 = [-0.06, 0, 0.88];
  const near = v.box(bus, [0.44, 0.2, 0.22], T.team, { part: 'bus', near: body + 0.06 + v.near(bus) * 0.02 });
  for (const y of [1, -1]) {
    if (v.sees([0, y, 0]) < 0.08) continue;
    v.face([[-0.44, 0.203 * y, 0.9], [0.32, 0.203 * y, 0.9], [0.32, 0.203 * y, 1.04], [-0.44, 0.203 * y, 1.04]], T.glass, { part: 'bus', both: true, near: near + 1e-3 });
    for (const x of [-0.26, -0.06, 0.14]) v.line([x, 0.21 * y, 0.9], [x, 0.21 * y, 1.04], 'team-dark', 0.03, { part: 'bus', near: near + 2e-3 });
    for (const x of [-0.3, 0.22]) v.disc([x, 0.21 * y, 0.68], [0, y, 0], 0.085, T.rubber[1], { part: 'bus', near: near + 3e-3, stroke: T.steel[0], width: 0.026 });
  }
  if (v.sees([1, 0, 0]) > 0.08) {
    v.face([[0.383, 0.16, 0.88], [0.383, -0.16, 0.88], [0.383, -0.16, 1.05], [0.383, 0.16, 1.05]], T.glass, { part: 'bus', both: true, near: near + 1e-3 });
    for (const y of [0.13, -0.13]) v.disc([0.386, y, 0.77], [1, 0, 0], 0.04, C.lamp, { part: 'bus', near: near + 2e-3 });
  }
  for (const x of [-0.28, 0.16]) v.hoop([x, 0, 0.7], [1, 0, 0], 0.4, T.rubber[1], 0.045, { part: 'bus', near: near + 4e-3 });
  for (const [x, y] of [[-0.24, 0.06], [-0.06, -0.05], [0.12, 0.05]] as const) v.mass([{ at: [x, y, 1.12], r: [0.12, 0.1, 0.07] }], T.gold, { part: 'bus', near: near + 5e-3 });
  // all mouth and no brakes
  const h = jaws(v, [0.84, 0, 0.62], { hide: T.rust, s: 0.92, len: 0.36, w: 0.15, h: 0.1, gape: 0.07, teeth: 4, brow: 0.07 });
  for (const [i, x] of [-0.02, -0.14].entries()) coral(v, h.at(x, 0, 0.16), h.at(x - 0.22, 0, 0.4 - i * 0.06), 0.06, { part: 'head', near: h.near + 6e-4 });
  return groove(v, [{ part: 'head', at: [0.62, 0, 0.5], loose: 1.8 }, { part: 'tail', at: [-0.6, 0, 0.48], loose: 3.2 }, { part: 'bus', at: [-0.06, 0, 0.66], loose: 1.6 }], { step: 0.26, hop: 0.07, sway: 2.6, hit: 1.1, force: 1.2 });
}

export const rushHour = b.unit({
  name: 'Rush Hour',
  desc: 'In fast, out rich. Every bite out of a building goes on the bus.',
  tier: 2, from: 'dry-dock', requires: ['broken-quarter'],
  supply: 2, hp: 210, armor: 1, speed: 4.1, sight: 10, size: 'medium', attributes: ['light', 'bio'],
  weapons: [{ name: 'Bite', fx: FX.brick, damage: 18, cooldown: 1.2, range: 1, targets: 'ground', bonus: { structure: 12 }, loot: 3 }],
  abilities: {
    tow: {
      name: 'Tow Cable', fx: FX.rubble, desc: 'Ties one enemy to the spot for 4 seconds, flyers too.',
      target: 'enemy', range: 5, cooldown: 16, autocast: true, only: { units: true }, research: 'tow-cables',
      effect: status({ root: true }, 4),
    },
  },
  art: model(rushHourArt),
  sound: { attack: S.bark, death: S.groan, ready: S.engine, ability: { tow: S.clang } },
});

// --- Foghorn -----------------------------------------------------------------------

function foghornArt(v: View): Clips {
  const f = folk(v, { skin: T.sand, feet: T.belly, hands: T.belly, s: 0.98, hip: 0.46, hunch: 0.42, bulk: 1.12, belly: 1.2, arm: 0.72, reach: 0.6, grip: [[0.42, 0.28, -0.2], [0.42, -0.28, -0.2]] });
  v.mass([{ at: add(f.hips, [0.16, 0, 0.1]), r: [0.24, 0.29, 0.34] }], T.belly, { part: 'body', near: v.onto(f.body, [1, 0, 0], 3), outline: false });
  v.tube([add(f.hips, [-0.18, 0, 0]), add(f.hips, [-0.5, 0, -0.2]), add(f.hips, [-0.86, 0, -0.3])], [0.24, 0.15, 0.04], T.sand, { part: 'tail' });
  for (const [i, k] of [0, 1, 2].entries()) coral(v, add(f.chest, [-0.26 - k * 0.06, 0, 0.12 - k * 0.2]), add(f.chest, [-0.5 - k * 0.08, 0, 0.36 - k * 0.24]), 0.075 - i * 0.008, { near: f.body + (v.sees([-1, 0, 0]) > 0 ? 0.02 : -0.02) });
  // the crest: a ship's horn that grew, or a horn's ship that did not
  const H = add(f.head, [0.06, 0, -0.02]);
  const root = add(H, [-0.02, 0, 0.12]);
  const [m, n, e]: [V3, V3, V3] = [add(root, [-0.36, 0, 0.22]), add(root, [-0.34, 0, 0.62]), add(root, [0.1, 0, 0.78])];
  const horn = v.near(H) - 0.02;
  v.tube([root, m, n, e], [0.13, 0.16, 0.2, 0.31], T.sand, { part: 'horn', near: horn });
  for (const [p, d, r] of [[m, [-0.1, 0, 1], 0.17], [add(n, [0.03, 0, 0.04]), [0.7, 0, 0.8], 0.215]] as const) {
    v.hoop(p, d as unknown as V3, r, v.ink, 0.15, { part: 'horn', near: horn + 1e-3 });
    v.hoop(p, d as unknown as V3, r, 'team', 0.1, { part: 'horn', near: horn + 2e-3 });
  }
  const bell: V3 = [0.94, 0, 0.2];
  if (v.sees(bell) > 0) {
    v.disc(add(e, [0.02, 0, 0]), bell, 0.33, T.sand[0], { part: 'horn', near: horn + 3e-3, stroke: v.ink, width: 0.035 });
    v.disc(add(e, [0.03, 0, 0]), bell, 0.24, C.dark, { part: 'horn', near: horn + 4e-3 });
    v.disc(add(e, [0.035, 0, -0.02]), bell, 0.13, C.glow, { part: 'boom', near: horn + 5e-3 });
  }
  jaws(v, H, { hide: T.sand, s: 1.06, len: 0.18, w: 0.16, h: 0.11, gape: 0.09, teeth: 2, brow: 0.01 });
  v.hoop(add(f.chest, [0.08, 0, 0.16]), [0.4, 0, 1], 0.36, v.ink, 0.16, { part: 'body', near: f.body + 0.1 });
  v.hoop(add(f.chest, [0.08, 0, 0.16]), [0.4, 0, 1], 0.36, 'team', 0.11, { part: 'body', near: f.body + 0.101 });
  const boom = pulse('boom', 0.9, 0.35);
  return groove(v, [{ part: 'head', at: add(f.chest, [0.06, 0, 0.14]), loose: 1.2 }, { part: 'horn', at: add(f.chest, [0.06, 0, 0.14]), loose: 1.7 }, { part: 'tail', at: f.hips, loose: 2.6 }], { beat: 1.8, step: 0.52, hop: 0.05, sway: 3.2, hit: 1.6, idle: [boom], attack: [throb('boom', 0.4, 1.5)] });
}

export const foghorn = b.unit({
  name: 'Foghorn',
  desc: 'Friends who can hear it hit harder. Everyone else would like it to stop.',
  tier: 2, from: 'dry-dock', requires: ['broken-quarter'], gas: 'high',
  supply: 2, hp: 130, armor: 0, speed: 2.8, sight: 9, size: 'medium', attributes: ['light', 'bio'],
  weapons: [{ name: 'Blast', fx: FX.steam, damage: 10, cooldown: 1.6, range: 3.5, targets: 'ground', cone: { arc: 45 } }],
  aura: { radius: 5, affects: 'allies', status: { damage: 0.12 }, fx: FX.warm },
  abilities: {
    tide: {
      name: 'High Tide', fx: FX.brine, desc: 'Allies close by move 30 % faster for 6 seconds.',
      target: 'self', cooldown: 25, autocast: true,
      effect: { kind: 'area', radius: 4, affects: 'allies', effect: status({ speed: 0.3 }, 6) },
    },
  },
  art: model(foghornArt),
  sound: { attack: S.horn, death: S.groan, ready: S.horn, ability: { tide: S.horn } },
});

// --- Blackout ----------------------------------------------------------------------

function blackoutArt(v: View): Clips {
  // a coil to stand on, and the rest of it going up
  const coil = v.mass([{ at: [-0.12, 0, 0.16], r: [0.46, 0.42, 0.17] }], T.eel, { part: 'body', near: v.near([-0.12, 0, 0.1]) - 0.1 });
  v.hoop([-0.12, 0, 0.2], UP, 0.36, T.eel[1], 0.04, { part: 'body', near: coil + 1e-3 });
  v.tube([[-0.36, -0.3, 0.12], [-0.72, -0.12, 0.1], [-0.92, 0.12, 0.2]], [0.13, 0.1, 0.02], T.eel, { part: 'body' });
  const spine: V3[] = [[-0.24, 0, 0.26], [-0.26, 0, 0.62], [-0.02, 0, 0.98], [0.14, 0, 1.26]];
  const body = v.tube(spine, [0.27, 0.25, 0.24, 0.18], T.eel, { part: 'body', near: v.near([-0.1, 0, 0.7]) });
  if (v.sees([1, 0, 0]) > 0) v.tube([[0.0, 0, 0.36], [0.02, 0, 0.66], [0.2, 0, 0.98]], [0.13, 0.15, 0.12], T.belly, { part: 'body', near: body + 1e-3, width: 0.001 });
  for (const y of [1, -1]) {
    const n: V3 = [0.1, y, 0];
    if (v.sees(n) > 0.1) for (const [x, z, r] of [[-0.24, 0.42, 0.045], [-0.2, 0.64, 0.055], [-0.06, 0.86, 0.05]] as const) v.disc([x, 0.24 * y, z], n, r, C.glow, { part: 'spark', near: body + 4e-3, stroke: C.hot, width: 0.016 });
  }
  // a frill that goes up when the lights go down
  const frill: V3 = [0.08, 0, 1.16];
  for (const y of [1, -1]) for (const [k, z] of [[0.34, 0.34], [0.5, 0.06], [0.38, -0.22]] as const) v.blade(add(frill, [0, 0.1 * y, 0]), add(frill, [-0.16, (k + 0.1) * y, z]), 0.13, [1, -0.3 * y, 0.1], T.team, { part: 'head', at: 0.6, near: v.near(frill) - 0.02 });
  const H: V3 = [0.24, 0, 1.36];
  const h = jaws(v, H, { hide: T.eel, s: 0.92, len: 0.2, w: 0.17, h: 0.11, gape: 0.05, teeth: 3, brow: 0.05, belly: T.eel });
  v.curve([h.at(0.0, 0, 0.2), h.at(0.16, 0, 0.48), h.at(0.44, 0, 0.44)], T.eel[0], 0.04, { part: 'head', near: h.near + 9e-4 });
  v.glow(h.at(0.46, 0, 0.42), 0.17, C.glow, { part: 'spark', near: h.near + 9.4e-4 });
  v.mass([{ at: h.at(0.46, 0, 0.42), r: 0.07 }], [C.hot, C.glow], { part: 'spark', near: h.near + 9.8e-4 });
  // it took the pylon with it
  const [r, l]: [V3, V3] = [[0.34, 0.48, 0.72], [0.42, -0.34, 0.96]];
  const near = v.near(r) + 0.05;
  v.tube([[0.04, 0.2, 1.0], [0.12, 0.44, 0.82], r], [0.11, 0.08, 0.075], T.eel, { part: 'arm-r', near: near + 1e-2 });
  const [a, z]: [V3, V3] = [add(r, [-0.04, 0.02, -0.68]), add(r, [0.06, 0.04, 1.02])];
  pylon(v, a, z, 0.15, 'arm-r', near - 1e-2);
  v.mass([{ at: r, r: 0.105 }], T.eel, { part: 'arm-r', near: near + 2e-2 });
  v.glow(add(z, [0, 0, 0.05]), 0.24, C.glow, { part: 'spark', near: near + 3e-3 });
  const [x0, y0] = v.at(add(r, [0.05, -0.24, 0.72]));
  const [x1, y1] = v.at(add(r, [0.05, 0.3, 0.76]));
  v.paint(near + 4e-3, bolt(x0, y0, x1, y1, 'arc', C.hot));
  v.tube([[0.04, -0.2, 1.0], [0.2, -0.36, 0.9], l], [0.11, 0.08, 0.07], T.eel, { part: 'arm-l' });
  v.mass([{ at: l, r: 0.095 }], T.eel, { part: 'arm-l', near: v.near(l) + 0.02 });
  const arc = [flicker('arc', 0.5), pulse('spark', 0.9, 0.5)];
  return groove(v, [{ part: 'head', at: [0.0, 0, 1.0], loose: 1.8 }, { part: 'arm-r', at: [0.04, 0.2, 1.0], loose: 1.3 }, { part: 'arm-l', at: [0.04, -0.2, 1.0], loose: 2.4 }], { beat: 2.4, step: 0.8, hop: 0.02, sway: 4, hit: 1.6, force: 0.8, idle: arc, move: arc, attack: arc });
}

export const blackout = b.unit({
  name: 'Blackout',
  desc: 'Pulled the plug on a whole district and is still holding it. Charges up friends, or empties it on you.',
  tier: 2, from: 'substation', requires: ['broken-quarter'], gas: 'high',
  supply: 2, hp: 85, armor: 0, speed: 2.7, sight: 9, size: 'medium', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 50 },
  weapons: [{ name: 'Loose Wire', fx: FX.volt, damage: 9, cooldown: 1.6, range: 5.5, targets: 'both', projectile: { speed: 17, look: 'orb' } }],
  abilities: {
    surge: {
      name: 'Power Surge', fx: FX.volt, desc: 'An ally attacks 40 % faster and moves 25 % faster for 12 seconds.',
      target: 'ally', range: 6, energy: 45, cooldown: 1.5, autocast: true, only: { attributes: ['bio'] },
      effect: status({ attackSpeed: 0.4, speed: 0.25 }, 12),
    },
    outage: {
      name: 'Outage', fx: FX.volt, desc: 'Lightning fans out ahead: 40 damage to everything in it.',
      target: 'point', range: 5, energy: 90, cooldown: 5, autocast: true,
      effect: fan(5.5, 40, 'enemies', damage(40)),
    },
  },
  art: model(blackoutArt),
  sound: { attack: S.zap, death: S.squelch, ready: S.zap, ability: { surge: S.zap, outage: S.zap } },
});

// --- Landlady ----------------------------------------------------------------------

/** An egg on its own, \`r\` wide, standing on \`at\`. */
function egg(v: View, at: V3, r: number, part: string, near: number, warm = true): void {
  const c = add(at, [0, 0, r * 1.15]);
  v.mass([{ at: c, r: [r, r, r * 1.28] }], warm ? [C.hot, '#e0557f'] : ['#cfe07a', '#5d7a2a'], { part, near });
  for (const [x, y, z] of [[1, 0.3, 0.3], [0.5, 1, -0.2], [0.4, -1, 0.35], [-0.8, 0.5, 0.1], [-0.6, -0.7, -0.3]] as const) {
    const n: V3 = [x, y, z];
    if (v.sees(n) > 0.3) v.disc(add(c, mul(n, r * 0.82)), n, r * 0.17, warm ? '#b52a55' : '#3d5418', { part, near: near + 1e-3 });
  }
}

function landladyArt(v: View): Clips {
  const f = folk(v, { skin: T.plum, feet: T.belly, hands: T.plum, s: 0.96, hip: 0.4, hunch: 0.5, bulk: 1.18, belly: 1.22, arm: 0.86, grip: [[0.4, 0.5, -0.12], [0.46, -0.34, 0.06]] });
  v.mass([{ at: add(f.hips, [0.17, 0, 0.12]), r: [0.24, 0.31, 0.32] }], T.belly, { part: 'body', near: v.onto(f.body, [1, 0, 0], 3), outline: false });
  // scales like roof tiles, and a nursery on top
  for (const [i, [x, z]] of ([[-0.2, 0.02], [-0.3, -0.18], [-0.32, -0.4]] as const).entries()) for (const y of [0.24, 0, -0.24]) {
    const n: V3 = [-1, y * 1.6, 0.4];
    if (v.sees(n) > 0) v.blade(add(f.chest, [x + 0.06, y, z + 0.16]), add(f.chest, [x - 0.12, y * 1.15, z - 0.1]), 0.17, n, i % 2 ? T.plum : ['#a88ab8', '#4b3862'], { part: 'body', at: 0.6, near: v.onto(f.body, n, 5) + (2 - i) * 1e-3 });
  }
  const nest = add(f.chest, [-0.24, 0, 0.3]);
  const ring = v.near(nest) + 0.06;
  for (const [i, [x, y, r]] of ([[-0.1, 0.13, 0.13], [-0.1, -0.13, 0.13], [0.09, 0, 0.14]] as const).entries()) egg(v, add(nest, [x, y, -0.02]), r, 'eggs', ring + v.near([x, y, 0]) * 0.05 + i * 1e-4);
  v.hoop(nest, [-0.25, 0, 1], 0.29, v.ink, 0.23, { part: 'body', near: ring + 0.05 });
  v.hoop(nest, [-0.25, 0, 1], 0.29, T.rubber[0], 0.18, { part: 'body', near: ring + 0.051 });
  // a shawl, because it is drafty with the roof off
  v.hoop(add(f.chest, [0.03, 0, 0.12]), [0.45, 0, 1], 0.41, v.ink, 0.25, { part: 'body', near: f.body + 0.09 });
  v.hoop(add(f.chest, [0.03, 0, 0.12]), [0.45, 0, 1], 0.41, 'team', 0.19, { part: 'body', near: f.body + 0.091 });
  const h = jaws(v, add(f.head, [0.08, 0, -0.02]), { hide: T.plum, s: 1.0, len: 0.16, w: 0.15, h: 0.1, gape: 0.02, teeth: 1, brow: 0.03, eye: 0.07 });
  // reading glasses, two traffic mirrors
  for (const y of [1, -1]) if (v.sees([0.8, 0.5 * y, 0.3]) > 0.05) v.disc(h.at(0.24, 0.135 * y, 0.08), [0.85, 0.45 * y, 0.25], 0.098, '#b9ecf555', { part: 'head', near: h.on([0.7, 0.6 * y, 0.3], 12), stroke: T.gold[1], width: 0.03 });
  v.mass([{ at: h.at(-0.12, 0, 0.22), r: [0.15, 0.15, 0.13] }], T.silver, { part: 'head', near: h.near + 5e-4 });
  // the keys to everywhere
  const [r] = f.hands;
  const near = f.near[0] + 3e-3;
  v.disc(add(r, [0.04, 0.02, -0.12]), [0.6, 1, 0], 0.13, C.dark, { part: 'arm-r', near, both: true, stroke: T.gold[0], width: 0.045 });
  for (const [x, l] of [[-0.08, 0.24], [0.03, 0.3], [0.13, 0.22]] as const) {
    v.line(add(r, [x + 0.04, 0.03, -0.22]), add(r, [x + 0.04, 0.03, -0.22 - l]), v.ink, 0.075, { part: 'arm-r', near: near + 1e-3 });
    v.line(add(r, [x + 0.04, 0.03, -0.22]), add(r, [x + 0.04, 0.03, -0.22 - l]), T.gold[0], 0.045, { part: 'arm-r', near: near + 2e-3 });
  }
  const warm = throb('eggs', 1.6, 1.06);
  return groove(v, [{ part: 'head', at: add(f.chest, [0.08, 0, 0.12]), loose: 1.4 }, { part: 'arm-r', at: f.shoulders[0], loose: 3 }, { part: 'arm-l', at: f.shoulders[1], loose: 2 }], { beat: 2.6, step: 0.5, hop: 0.04, sway: 3.2, hit: 1.5, force: 0.8, idle: [warm], attack: [warm] });
}

export const landlady = b.unit({
  name: 'Landlady',
  desc: 'Lets rooms to eggs. One clutch keeps you warm, the other keeps you there.',
  tier: 2, from: 'substation', requires: ['broken-quarter'], gas: 'high',
  supply: 2, hp: 80, armor: 0, speed: 2.9, sight: 9, size: 'medium', attributes: ['light', 'bio'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Final Notice', fx: FX.brick, damage: 9, cooldown: 1.5, range: 5, targets: 'both', projectile: { speed: 15, look: 'stone' } }],
  abilities: {
    warm: {
      name: 'Warm Clutch', fx: FX.warm, desc: 'Lays eggs for 30 seconds. Allies near them heal.',
      target: 'self', energy: 75, cooldown: 8, autocast: true,
      effect: b.summon('warm-clutch', 1, 30),
    },
    sticky: {
      name: 'Sticky Clutch', fx: FX.brine, desc: 'Lays eggs for 30 seconds. Enemies near them crawl, and nothing hides from them.',
      target: 'self', energy: 75, cooldown: 8, autocast: true,
      effect: b.summon('sticky-clutch', 1, 30),
    },
  },
  art: model(landladyArt),
  sound: { attack: S.bark, death: S.groan, ready: S.bark, ability: { warm: S.squelch, sticky: S.squelch } },
});

function clutch(v: View, warm: boolean): Clips {
  // three to a tyre
  const c = warm ? C.glow : '#b9d84a';
  v.glow([0, 0, 0.4], 0.8, c, { part: 'light', near: -9 });
  v.disc([0, 0, 0.12], UP, 0.42, C.dark, { part: 'body', near: v.near([0, 0, 0]) - 0.3 });
  for (const [i, [x, y, r]] of ([[-0.16, -0.16, 0.19], [-0.14, 0.18, 0.18], [0.14, 0.0, 0.23]] as const).entries()) egg(v, [x, y, 0.12], r, 'eggs', v.near([x, y, 0.3]) + i * 1e-4, warm);
  v.hoop([0, 0, 0.14], UP, 0.44, v.ink, 0.28, { part: 'body', near: 0.9 });
  v.hoop([0, 0, 0.14], UP, 0.44, T.rubber[0], 0.22, { part: 'body', near: 0.901 });
  v.hoop([0, 0, 0.17], UP, 0.445, 'team', 0.08, { part: 'body', near: 0.902 });
  if (!warm) for (const g of [0.4, 1.7, 2.9, 4.2, 5.3]) v.mass([{ at: [Math.cos(g) * 0.54, Math.sin(g) * 0.54, 0.06], r: [0.13, 0.1, 0.05] }], ['#d9ee86', '#7a9a35'], { part: 'body', near: v.near([Math.cos(g), Math.sin(g), 0]) > 0 ? 0.95 : -8 });
  return { idle: [throb('eggs', warm ? 1.4 : 0.9, 1.07), pulse('light', 1.4, 0.45)], death: ['body', 'eggs', 'light'].map((part) => v.track(part, 0.7, [{ t: 0, alpha: 1 }, { t: 1, move: [0, 0, -0.1], alpha: 0 }])) };
}

export const warmClutch = b.unit({
  name: 'Warm Clutch',
  desc: 'Heals every ally close by, a little at a time.',
  tier: 2, supply: 0.5, hp: 90, armor: 1, speed: 0, sight: 6, size: 'small', attributes: ['bio'],
  aura: { radius: 4.5, affects: 'allies', status: { hot: 3 }, fx: FX.warm },
  art: model((v) => clutch(v, true)),
  sound: { death: S.squelch, ready: S.squelch },
});

export const stickyClutch = b.unit({
  name: 'Sticky Clutch',
  desc: 'Slows every enemy close by and sees what hides.',
  tier: 2, supply: 0.5, hp: 90, armor: 1, speed: 0, sight: 9, size: 'small', attributes: ['bio'], detector: true,
  aura: { radius: 4.5, affects: 'enemies', status: { speed: -0.35 }, fx: FX.brine },
  art: model((v) => clutch(v, false)),
  sound: { death: S.squelch, ready: S.squelch },
});

// --- Jet Lag -----------------------------------------------------------------------

function jetLagArt(v: View): Clips {
  const z = 0.86;
  const body = v.mass([
    { at: [0.26, 0, z + 0.04], r: [0.34, 0.24, 0.21] },
    { at: [-0.18, 0, z], r: [0.4, 0.19, 0.17] },
    { at: [0.24, 0, z - 0.07], r: [0.3, 0.17, 0.13], fill: T.belly },
  ], T.moss, { part: 'body' });
  v.tube([[-0.5, 0, z], [-0.9, 0, z + 0.02], [-1.34, 0, z + 0.12]], [0.13, 0.08, 0.03], T.moss, { part: 'tail' });
  // a rudder somebody will be missing
  v.face([[-1.14, 0, z + 0.06], [-1.44, 0, z + 0.12], [-1.62, 0, z + 0.52], [-1.44, 0, z + 0.54]], T.team, { part: 'tail', both: true });
  for (const y of [1, -1]) v.face([[-1.2, 0.04 * y, z + 0.1], [-1.4, 0.04 * y, z + 0.12], [-1.54, 0.42 * y, z + 0.16], [-1.42, 0.42 * y, z + 0.16]], T.team, { part: 'tail', both: true });
  // skin stretched on long ribs
  const [root, tip]: [V3, V3] = [[0.2, 0.2, z + 0.08], [0.1, 1.58, z + 0.3]];
  for (const y of [1, -1]) {
    const part = y > 0 ? 'wing-r' : 'wing-l';
    const P = (x: number, w: number, h: number): V3 => [x, w * y, z + h];
    const ribs: V3[] = [P(0.62, 1.12, 0.3), P(0.3, 1.52, 0.32), P(-0.12, 1.5, 0.26), P(-0.48, 1.14, 0.18)];
    const near = v.near(P(0.1, 0.8, 0.2));
    v.face([P(0.44, 0.16, 0.08), ribs[0]!, P(0.42, 1.24, 0.28), ribs[1]!, P(0.08, 1.38, 0.26), ribs[2]!, P(-0.26, 1.2, 0.2), ribs[3]!, P(-0.4, 0.6, 0.1), P(-0.46, 0.12, 0.02)], [C.hot, '#c23a68'], { part, both: true, near, width: 0.03 });
    poly(v, [P(0.44, 0.16, 0.08), P(0.55, 0.7, 0.2), P(0.26, 0.92, 0.23), P(-0.1, 0.9, 0.2), P(-0.42, 0.7, 0.12), P(-0.46, 0.12, 0.02)], fade(v, P(0.44, 0.16, 0.08), P(-0.1, 0.9, 0.2), T.team), { part, near: near + 1e-3, stroke: false });
    for (const [i, rib] of ribs.entries()) v.tube([P(0.34 - i * 0.2, 0.16, 0.08), add(mul(add(P(0.34 - i * 0.2, 0.16, 0.08), rib), 0.5), [0, 0, 0.06]), rib], [0.05, 0.036, 0.014], T.moss, { part, near: near + 2e-3, width: 0.018 });
  }
  seam(v, [[0.4, 0, z + 0.25], [0.1, 0.05, z + 0.23], [-0.16, -0.04, z + 0.18], [-0.44, 0, z + 0.16]], 0.05, body + 0.03);
  // hand luggage
  const drum: V3 = [-0.02, 0, z - 0.42];
  for (const y of [1, -1]) v.tube([[0.0, 0.12 * y, z - 0.08], [0.06, 0.2 * y, z - 0.26], [0.0, 0.16 * y, z - 0.38]], [0.075, 0.05, 0.045], T.moss, { part: 'drum' });
  const d = v.cyl(add(drum, [-0.26, 0, 0]), add(drum, [0.26, 0, 0]), 0.19, ['#ff7a50', '#a3231c'], { part: 'drum', cap: T.steel[0] });
  for (const x of [-0.1, 0.1]) v.hoop(add(drum, [x, 0, 0]), [1, 0, 0], 0.195, v.ink, 0.03, { part: 'drum', near: d + 1e-3 });
  v.face([add(drum, [-0.07, 0.192, 0.09]), add(drum, [0.07, 0.192, 0.09]), add(drum, [0, 0.192, -0.05])], C.road, { part: 'drum', both: true, near: v.onto(d, [0, 1, 0], 3) });
  const h = jaws(v, [0.68, 0, z + 0.12], { hide: T.moss, s: 0.92, len: 0.2, w: 0.15, h: 0.1, gape: 0.04, teeth: 2, brow: -0.02, eye: 0.075 });
  for (const y of [1, -1]) v.blade(h.at(-0.08, 0.12 * y, 0.14), h.at(-0.46, 0.26 * y, 0.3), 0.09, [0, y, 1], [C.hot, '#c23a68'], { part: 'head', at: 0.5 });
  const flap = (p: number, a: number) => wings3(v, root, tip, p, a);
  return driftClips(v, ['body', 'head', 'drum', 'tail'], { period: 1.8, up: 0.06, parts: ['wing-r', 'wing-l'], idle: flap(1.8, 11), move: flap(1.2, 13), attack: [...flap(1.2, 14), v.track('drum', 1.9, [{ t: 0, move: [0, 0, 0], alpha: 1 }, { t: 0.1, move: [0.1, 0, -0.5], alpha: 0 }, { t: 0.5, move: [0, 0, 0.1], alpha: 0 }, { t: 0.62, move: [0, 0, 0], alpha: 1 }, { t: 1, move: [0, 0, 0], alpha: 1 }])] });
}

export const jetLag = b.unit({
  name: 'Jet Lag',
  desc: 'Has not landed since Tuesday. Lets go of its luggage over somebody else\\'s house.',
  tier: 2, from: 'demolition-site', requires: ['broken-quarter'],
  air: true, supply: 2, hp: 125, armor: 0, speed: 3.5, sight: 10, size: 'medium', attributes: ['light', 'bio'],
  weapons: [{ name: 'Fuel Drum', fx: FX.fuel, damage: 21, cooldown: 1.9, range: 3, targets: 'ground', splash: { radius: 1.2, falloff: 'linear' }, bonus: { structure: 9 }, projectile: { speed: 9, look: 'firepot' } }],
  abilities: {
    spill: {
      name: 'Fuel Spill', fx: FX.fuel, desc: 'Sets the ground on fire for 6 seconds.',
      target: 'point', range: 4, cooldown: 22, autocast: true, only: { ground: true }, research: 'leaky-drums',
      effect: zone(1.6, 6, 'enemies', damage(5)),
    },
  },
  art: model(jetLagArt),
  sound: { attack: S.hiss, death: S.bark, ready: S.engine, ability: { spill: S.hiss } },
});
`;export{e as default};
