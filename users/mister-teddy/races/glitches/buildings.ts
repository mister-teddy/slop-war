// The base: a desktop that grew legs. Nothing here touches the floor, and whatever lives inside looks out through the gaps.
import type { Clips, Track } from '@slopwar/api';
import { FRONT, UP, add, flicker, pulse, spin, sway, type Fill, type V3, type View } from '@slopwar/api/kit';
import { b } from './ids.ts';
import { C, FX, S, T } from './art.ts';
import { beat, chip, core, mark, picture, shard, solid, stilt, stutter } from './model.ts';

const SOUTH: V3 = [0, 1, 0.12];
type Spots = readonly (readonly [number, number])[];
const stand = (v: View, spots: Spots, z: number, r: number, skin: Fill): void => {
  for (const [x, y] of spots) stilt(v, [x * 0.6, y * 0.6, z], [x * 0.94, y * 0.9, z + 0.1], [x, y, 0], r, 'stand', skin);
};
const corners = (x: number, y: number): Spots => [[-x, -y], [x, -y], [-x, y], [x, y]];
/** A flat sheet that faces the camera, from its middle. */
const sheet = (v: View, [x, y, z]: V3, w: number, h: number, fill: Fill, near: number, part?: string): number =>
  v.face([[x - w, y, z + h], [x + w, y, z + h], [x + w, y, z - h], [x - w, y, z - h]], fill, { near, out: SOUTH, ...(part ? { part } : {}) });
const breathe = (v: View, part: string, period: number, lift = 0.03): Track => v.track(part, period, [{ t: 0, move: [0, 0, 0] }, { t: 0.5, move: [0, 0, lift] }, { t: 1, move: [0, 0, 0] }]);

// --- Home, and the copies of it ----------------------------------------------------------

function house(v: View, [x, y, z]: V3, s: number, near: number, ghost: boolean): void {
  const P = (px: number, pz: number): readonly [number, number] => [px * s, pz * s];
  v.mass([{ at: [x, y, z], r: [0.5 * s, 0.4 * s, 0.2 * s] }], T.plum, { near: near - 0.02 });
  solid(v, [x, y, z], [P(-0.5, 0), P(-0.5, 0.52), P(0, 1), P(0.5, 0.52), P(0.5, 0)], 0.42 * s, T.putty, { k: 1, near, ghost });
  const front = y + 0.42 * s;
  sheet(v, [x, front, z + 0.24 * s], 0.15 * s, 0.22 * s, C.screen, near + 1e-3);
  core(v, [x, front, z + 0.16 * s], 0.09 * s, near + 2e-3);
  if (ghost) mark(v, [x, front + 0.01, z + 0.66 * s], 0.14 * s, near + 3e-3, { n: SOUTH });
  // the roof does not quite sit on it
  for (const k of [-1, 1]) solid(v, [x, y, z], k < 0 ? [P(-0.74, 0.4), P(-0.02, 1.13), P(-0.02, 0.97), P(-0.62, 0.36)] : [P(0.02, 1.13), P(0.74, 0.4), P(0.62, 0.36), P(0.02, 0.97)], 0.52 * s, T.team, { k: 1, near: near + 0.01, part: k < 0 ? 'roof-l' : 'roof-r' });
}
function homeArt(v: View, age: 1 | 2 | 3): Clips {
  stand(v, [[-0.84, -0.5], [0.84, -0.5], [-0.9, 0.2], [0.9, 0.2], [-0.52, 0.8], [0.52, 0.8]], 0.26, 0.085, T.plum);
  if (age === 3) house(v, [0, -0.34, 0.6], 0.84, v.near([0, -0.6, 0.3]), false);
  house(v, [0, -0.06, 0.24], 1.08, v.near([0, 0, 0.5]), true);
  if (age > 1) house(v, [-0.6, 0.42, 0.16], 0.5, v.near([0, 0.6, 0.6]), false);
  if (age === 3) house(v, [0.62, 0.44, 0.16], 0.44, v.near([0, 0.62, 0.6]), false);
  const lid = (part: string, x: number): Track => v.track(part, 3.4, [{ t: 0, move: [0, 0, 0] }, { t: 0.5, move: [x, 0, 0.05] }, { t: 1, move: [0, 0, 0] }]);
  return { idle: [beat(2.2), lid('roof-l', -0.03), lid('roof-r', 0.03), ...stutter(4.3)] };
}

export const home = b.building({
  name: 'Home', desc: 'Where every Mouse comes back to. Builds Mice.',
  role: 'townhall', footprint: 'large', hp: 1000, shields: 700, armor: 1, trains: ['mouse'],
  art: picture((v) => homeArt(v, 1)),
  sound: { ready: S.hello, death: S.crash },
});
export const home2 = b.building({
  name: 'Home (2)', desc: 'Somebody saved it twice. Opens the second round of programs.',
  role: 'tech', techLevel: 2, upgradeOf: 'home', footprint: 'large', hp: 1200, shields: 850, armor: 1,
  art: picture((v) => homeArt(v, 2)),
  sound: { ready: S.hello, death: S.crash },
});
export const homeFinal = b.building({
  name: 'Home (final)', desc: 'The final version, until the next one. Opens the biggest programs.',
  role: 'tech', techLevel: 3, upgradeOf: 'home-2', footprint: 'large', hp: 1400, shields: 1000, armor: 2,
  art: picture((v) => homeArt(v, 3)),
  sound: { ready: S.hello, death: S.crash },
});

// --- Hotspot -------------------------------------------------------------------------

function hotspotArt(v: View): Clips {
  for (const [x, y] of [[-0.66, 0.36], [0.66, 0.36], [0, -0.7]] as const) stilt(v, [x * 0.2, y * 0.2, 0.5], [x * 0.7, y * 0.7, 0.72], [x, y, 0], 0.1, 'stand', T.moss);
  v.lathe([0, 0, 0.28], [0, 0, 0.62], [[0, 0.06], [0.3, 0.3], [0.7, 0.24], [1, 0.1]], T.moss, { near: 0.2 });
  core(v, [0, 0, 1.02], 0.15, 0.3);
  // one bar, two bars, all the bars
  for (const [i, r] of [0.36, 0.56, 0.76].entries()) {
    const arc = Array.from({ length: 7 }, (_, k): V3 => { const a = (k / 6 - 0.5) * 1.7; return [Math.sin(a) * r, 0, 1.0 + Math.cos(a) * r]; });
    v.curve(arc, C.ink, 0.17, { near: 0.4 + i * 0.01, part: `bar-${i}` });
    v.curve(arc, i === 1 ? T.putty[0] : 'team', 0.1, { near: 0.405 + i * 0.01, part: `bar-${i}` });
  }
  mark(v, [0, 0.27, 0.52], 0.13, 0.5, { n: SOUTH });
  return { idle: [beat(1.5), ...[0, 1, 2].map((i): Track => ({ part: `bar-${i}`, period: 1.8, keys: [{ t: 0, alpha: 0.25 }, { t: 0.15 + i * 0.18, alpha: 0.25 }, { t: 0.2 + i * 0.18, alpha: 1 }, { t: 0.86, alpha: 1 }, { t: 1, alpha: 0.25 }] }))] };
}

export const hotspot = b.building({
  name: 'Hotspot', desc: 'Everybody sits around it. Signal for 8 supply.',
  role: 'supply', footprint: 'small', hp: 220, shields: 200, armor: 0,
  art: picture(hotspotArt),
  sound: { ready: S.ring, death: S.off },
});

// --- Download ------------------------------------------------------------------------

function downloadArt(v: View): Clips {
  stand(v, corners(0.88, 0.62), 0.2, 0.09, T.ox);
  // a tray with something hungry in it
  chip(v, [0, -0.46, 0.4], [0.82, 0.08, 0.26], T.putty, { near: -1 });
  for (const x of [-1, 1]) chip(v, [0.78 * x, 0, 0.4], [0.08, 0.46, 0.26], T.putty, { near: -0.9 });
  v.mass([{ at: [0, 0, 0.3], r: [0.7, 0.44, 0.2] }], T.ox, { near: -0.8 });
  v.disc([0, 0, 0.46], UP, 0.44, C.screen, { near: -0.7, stroke: C.ink, width: 0.04 });
  v.glow([0, 0, 0.5], 0.6, C.lime, { near: -0.6, part: 'core' });
  v.disc([0, 0, 0.47], UP, 0.32, C.lime, { near: -0.5, part: 'core' });
  // the arrow falls and falls
  const near = 0;
  solid(v, [0, 0, 1.0], [[-0.18, 0.06], [-0.18, 0.62], [0.18, 0.62], [0.18, 0.06]], 0.18, T.team, { k: 1, part: 'arrow', near });
  solid(v, [0, 0, 1.0], [[-0.46, 0.06], [0.46, 0.06], [0, -0.4]], 0.18, T.team, { k: 1, part: 'arrow', near: near + 1e-3 });
  chip(v, [0, 0.46, 0.36], [0.86, 0.08, 0.2], T.putty, { near: 1 });
  // how far it is
  sheet(v, [0, 0.55, 0.38], 0.66, 0.075, C.screen, 1.1);
  for (let i = 0; i < 6; i++) sheet(v, [-0.53 + i * 0.212, 0.56, 0.38], 0.08, 0.045, C.lime, 1.2, `load-${i}`);
  const fall = v.track('arrow', 1.6, [{ t: 0, move: [0, 0, 0.14] }, { t: 0.5, move: [0, 0, -0.12] }, { t: 0.62, move: [0, 0, -0.12] }, { t: 1, move: [0, 0, 0.14] }]);
  return { idle: [fall, beat(1.6), ...Array.from({ length: 6 }, (_, i): Track => ({ part: `load-${i}`, period: 4.8, keys: [{ t: 0, alpha: 0 }, { t: 0.1 + i * 0.13, alpha: 0 }, { t: 0.11 + i * 0.13, alpha: 1 }, { t: 0.97, alpha: 1 }, { t: 1, alpha: 0 }] }))] };
}

export const download = b.building({
  name: 'Download', desc: 'Four seconds left. It has said that for an hour.',
  role: 'gas', footprint: 'medium', hp: 500, shields: 300, armor: 1,
  art: picture(downloadArt),
  sound: { ready: S.loop, death: S.crash },
});

// --- Desktop -------------------------------------------------------------------------

function desktopArt(v: View): Clips {
  stand(v, [[-0.9, -0.3], [0.9, -0.3], [-0.84, 0.66], [0.84, 0.66]], 0.3, 0.1, T.slate);
  // a neck, and a head that is all screen
  v.tube([[0, -0.1, 0.24], [0, -0.42, 0.5], [0, -0.36, 0.8]], [0.32, 0.2, 0.24], T.slate, { near: -2 });
  const Z = 1.06;
  solid(v, [0, -0.3, Z], [[-0.82, -0.44], [-0.88, 0.4], [-0.74, 0.54], [0.74, 0.54], [0.88, 0.4], [0.82, -0.44]], 0.17, T.team, { k: 0.94, belt: 0.5, near: -1, ghost: true, part: 'head' });
  const y = -0.12;
  sheet(v, [0, y, Z + 0.04], 0.68, 0.38, C.screen, -0.9, 'head');
  // two windows, and somebody is climbing out of the front one
  sheet(v, [-0.26, y + 0.01, Z + 0.14], 0.3, 0.19, T.putty, -0.8, 'head');
  sheet(v, [-0.26, y + 0.02, Z + 0.28], 0.3, 0.05, C.cyan, -0.79, 'head');
  sheet(v, [0.2, y + 0.03, Z - 0.04], 0.34, 0.24, T.putty, -0.7, 'head');
  sheet(v, [0.2, y + 0.04, Z + 0.15], 0.34, 0.05, C.pink, -0.69, 'head');
  sheet(v, [0.2, y + 0.04, Z - 0.09], 0.27, 0.16, C.ink, -0.68, 'head');
  core(v, [0.2, y + 0.06, Z - 0.1], 0.1, -0.6);
  for (const [x, dx] of [[0.02, -0.16], [0.14, -0.06], [0.28, 0.06], [0.4, 0.16]] as const) shard(v, [x, y + 0.06, Z - 0.16], [x + dx, y + 0.34, Z - 0.52], 0.06, T.slate, { near: -0.5, part: 'claws' });
  // a keyboard to stand on
  solid(v, [0, 0.36, 0.26], [[-0.8, 0], [-0.76, 0.14], [0.76, 0.14], [0.8, 0]], 0.34, T.putty, { k: 1, near: 1 });
  for (const [j, ky] of [0.18, 0.42].entries()) for (let i = 0; i < 6; i++) chip(v, [-0.6 + i * 0.24, ky, 0.44], [0.09, 0.085, 0.045], i === 5 && j ? T.brick : i === 0 && !j ? T.team : T.bone, { near: 1.1 + j * 0.1, part: (i + j) % 3 ? 'keys' : 'key' });
  mark(v, [0, 0.71, 0.33], 0.1, 1.4, { n: FRONT });
  const type = v.track('key', 0.7, [{ t: 0, move: [0, 0, 0] }, { t: 0.2, move: [0, 0, -0.04] }, { t: 0.4, move: [0, 0, 0] }, { t: 1, move: [0, 0, 0] }]);
  return { idle: [beat(1.7), type, breathe(v, 'claws', 1.9, 0.05), ...stutter(5.2)] };
}

export const desktop = b.building({
  name: 'Desktop', desc: 'Too many windows are open, and things climb out of them. Builds everything that walks.',
  role: 'production', footprint: 'medium', hp: 560, shields: 440, armor: 1,
  trains: ['ping', 'packet', 'worm', 'hotkey', 'web-crawler', 'debugger', 'lag', 'pop-up'],
  art: picture(desktopArt),
  sound: { ready: S.hello, death: S.crash },
});

// --- Folder --------------------------------------------------------------------------

function folderArt(v: View): Clips {
  stand(v, [[-0.94, -0.2], [0.94, -0.2], [-0.8, 0.7], [0.8, 0.7]], 0.24, 0.12, T.flesh);
  // the back cover with its tab
  solid(v, [0, -0.42, 0.22], [[-0.86, 0], [-0.86, 1.12], [-0.74, 1.26], [-0.2, 1.26], [-0.08, 1.1], [0.86, 1.1], [0.86, 0]], 0.07, T.team, { k: 1, near: -3, ghost: true });
  // what was filed under it is not dead
  for (const [i, [x, z, dz]] of ([[-0.42, 1.08, 0.3], [0.1, 1.16, 0.36], [0.52, 0.98, 0.26]] as const).entries()) {
    sheet(v, [x, -0.2 + i * 0.03, z], 0.28, dz, T.paper, -2.5 + i * 0.1, 'papers');
    for (const k of [0.1, 0.02]) v.line([x - 0.18, -0.18 + i * 0.03, z + dz - 0.1 - k], [x + 0.14, -0.18 + i * 0.03, z + dz - 0.1 - k], T.storm[0], 0.035, { near: -2.45 + i * 0.1, part: 'papers' });
  }
  v.mass([{ at: [0, 0.02, 0.56], r: [0.78, 0.26, 0.38] }], T.flesh, { near: -2 });
  core(v, [0, 0.1, 0.84], 0.24, -1.9);
  for (const [i, x] of [-0.66, -0.4, 0.4, 0.66].entries()) shard(v, [x, 0.04, 0.74], [x * 1.18, 0.2, 1.2 - Math.abs(x) * 0.3], 0.09, i % 2 ? T.bone : T.graphite, { near: -1.8, part: i < 2 ? 'claws' : 'claws-b' });
  // the front cover leans out
  v.face([[-0.94, 0.52, 0.82], [0.94, 0.52, 0.82], [0.82, 0.36, 0.2], [-0.82, 0.36, 0.2]], T.team, { near: 0, out: [0, 1, -0.1], part: 'cover' });
  v.face([[-0.94, 0.52, 0.82], [0.94, 0.52, 0.82], [0.92, 0.44, 0.86], [-0.92, 0.44, 0.86]], T.putty, { near: -0.01, out: UP, part: 'cover' });
  mark(v, [0, 0.5, 0.54], 0.21, 0.1, { n: SOUTH, part: 'cover' });
  const gape = v.track('cover', 3, [{ t: 0, move: [0, 0, 0] }, { t: 0.4, move: [0, 0.05, -0.03] }, { t: 0.55, move: [0, 0.05, -0.03] }, { t: 1, move: [0, 0, 0] }]);
  return { idle: [beat(2.4), gape, breathe(v, 'papers', 3, 0.05), sway('claws', 2.1, 3), sway('claws-b', 2.6, -3), ...stutter(4.6)] };
}

export const folder = b.building({
  name: 'New Folder', desc: 'Nobody knows what is in it, and it is very heavy. Builds Rollback and Legacy System.',
  role: 'production', footprint: 'medium', hp: 620, shields: 520, armor: 1, requires: ['home-2'],
  trains: ['rollback', 'legacy-system'],
  art: picture(folderArt),
  sound: { ready: S.thud, death: S.crash },
});

// --- Uplink --------------------------------------------------------------------------

function uplinkArt(v: View): Clips {
  stand(v, [[-0.8, -0.44], [0.8, -0.44], [-0.8, 0.52], [0.8, 0.52]], 0.34, 0.1, T.hide);
  solid(v, [0, 0, 0.3], [[-0.56, 0], [-0.5, 0.26], [0.5, 0.26], [0.56, 0]], 0.46, T.team, { k: 0.86, near: 0 });
  mark(v, [0, 0.46, 0.42], 0.13, 0.1, { n: SOUTH });
  v.tube([[0, -0.04, 0.5], [-0.16, -0.06, 0.78], [-0.04, -0.12, 1.02]], [0.24, 0.15, 0.17], T.hide, { near: 0.2, part: 'dish' });
  // a dish in eight plates
  const at: V3 = [0, -0.08, 1.14];
  const n: V3 = [0.36, 0.62, 0.7];
  const l = Math.hypot(...n);
  const [nx, ny, nz] = [n[0] / l, n[1] / l, n[2] / l];
  const h = Math.hypot(nx, ny);
  const [u, w]: [V3, V3] = [[-ny / h, nx / h, 0], [(-nz * nx) / h, (-nz * ny) / h, h]];
  const rim = (a: number, r: number, out: number): V3 => add(at, [0, 1, 2].map((k) => (u[k]! * Math.cos(a) + w[k]! * Math.sin(a)) * r + [nx, ny, nz][k]! * out) as unknown as V3);
  for (let i = 0; i < 8; i++) {
    const [a, c] = [(i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2];
    const tilt = rim((a + c) / 2, -1, 0.5);
    v.face([rim(a, 0.7, 0.2), rim(c, 0.7, 0.2), rim(c, 0.2, 0), rim(a, 0.2, 0)], i % 2 ? T.putty : T.team, { near: 0.3, both: true, out: add(tilt, [-at[0], -at[1], -at[2]]), part: 'dish' });
  }
  v.disc(rim(0, 0, 0.01), n, 0.2, C.screen, { near: 0.31, part: 'dish', stroke: C.ink, width: 0.04 });
  v.limb(rim(0, 0, 0.02), rim(0, 0, 0.5), 0.04, T.graphite, { near: 0.32, part: 'dish' });
  core(v, rim(0, 0, 0.54), 0.1, 0.33);
  for (const i of [0, 1]) v.disc(rim(0, 0, 0.7 + i * 0.2), n, 0.2 + i * 0.12, '#00000000', { near: 0.4 + i, stroke: C.lime, width: 0.045, part: `wave-${i}` });
  return { idle: [beat(1.2), sway('dish', 5, 3), ...[0, 1].map((i): Track => ({ part: `wave-${i}`, period: 1.4, keys: [{ t: 0, alpha: 0 }, { t: 0.2 + i * 0.25, alpha: 0 }, { t: 0.3 + i * 0.25, alpha: 0.9 }, { t: 0.7 + i * 0.25, alpha: 0 }, { t: 1, alpha: 0 }] }))] };
}

export const uplink = b.building({
  name: 'Uplink', desc: 'Whatever goes up does not have to come down. Builds everything that flies.',
  role: 'production', footprint: 'medium', hp: 520, shields: 480, armor: 1, requires: ['home-2'],
  trains: ['junk-mail', 'cloud', 'airplane-mode'],
  art: picture(uplinkArt),
  sound: { ready: S.ring, death: S.crash },
});

// --- Settings ------------------------------------------------------------------------

function settingsArt(v: View): Clips {
  stand(v, corners(0.88, 0.6), 0.2, 0.09, T.olive);
  // a cog that chews
  const at: V3 = [-0.12, -0.2, 0.92];
  core(v, add(at, [0, 0.2, 0]), 0.17, 0.03);
  const teeth = 8;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const P = (d: number, r: number, y: number): V3 => add(at, [Math.cos(a + d) * r, y, Math.sin(a + d) * r]);
    v.face([P(-0.4, 0.24, 0.16), P(-0.4, 0.5, 0.16), P(-0.2, 0.54, 0.16), P(-0.13, 0.72, 0.16), P(0.13, 0.72, 0.16), P(0.2, 0.54, 0.16), P(0.4, 0.5, 0.16), P(0.4, 0.24, 0.16)], i % 2 ? T.putty : T.team, { near: 0, out: SOUTH, part: 'cog' });
  }
  v.disc(add(at, [0, -0.02, 0.02]), FRONT, 0.6, T.graphite[1], { near: -0.1, stroke: C.ink, width: 0.05 });
  // sliders, one of them always too far
  solid(v, [0.08, 0.36, 0.2], [[-0.84, 0], [-0.8, 0.3], [0.8, 0.3], [0.84, 0]], 0.26, T.team, { k: 1, near: 1, ghost: true });
  for (const [i, y] of [0.2, 0.36, 0.52].entries()) {
    v.line([-0.54, y, 0.51], [0.42, y, 0.51], C.ink, 0.07, { near: 1.1 + i * 0.1 });
    chip(v, [-0.36 + i * 0.3, y, 0.55], [0.07, 0.05, 0.06], i === 1 ? T.brick : T.bone, { near: 1.15 + i * 0.1, part: `knob-${i}` });
  }
  mark(v, [0.62, 0.63, 0.35], 0.11, 1.5, { n: SOUTH });
  v.mass([{ at: [0.72, -0.34, 0.5], r: [0.22, 0.2, 0.4] }], T.olive, { near: -1 });
  shard(v, [0.72, -0.34, 0.7], [0.86, -0.34, 1.34], 0.1, T.bone, { near: -0.9 });
  const slide = (i: number, x: number, period: number): Track => v.track(`knob-${i}`, period, [{ t: 0, move: [0, 0, 0] }, { t: 0.3, move: [x, 0, 0] }, { t: 0.6, move: [x, 0, 0] }, { t: 1, move: [0, 0, 0] }]);
  return { idle: [spin('cog', 9), beat(2), slide(0, 0.5, 4.1), slide(1, -0.3, 3.3), slide(2, 0.12, 2.7), ...stutter(6.1)] };
}

export const settings = b.building({
  name: 'Settings', desc: 'It is in there somewhere. Researches upgrades.',
  role: 'research', footprint: 'medium', hp: 500, shields: 400, armor: 1,
  art: picture(settingsArt),
  sound: { ready: S.click, death: S.crash },
});

// --- Firewall ------------------------------------------------------------------------

function firewallArt(v: View): Clips {
  stand(v, corners(0.76, 0.42), 0.16, 0.09, T.ox);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 3 - (row % 2 ? 1 : 0); i++) chip(v, [(i - (row % 2 ? 0.5 : 1)) * 0.46, 0, 0.26 + row * 0.23], [0.215, 0.2, 0.105], (row + i) % 3 ? T.brick : T.team, { near: row * 0.1, ...(row === 3 ? { part: 'top' } : {}) });
  for (const [row, x] of [[1, -0.58], [1, 0.58], [3, -0.58], [3, 0.58]] as const) chip(v, [x, 0, 0.26 + row * 0.23], [0.1, 0.2, 0.105], T.brick, { near: row * 0.1 });
  mark(v, [0, 0.21, 0.6], 0.17, 0.5, { n: SOUTH });
  // and it burns
  v.glow([0, 0, 1.2], 0.7, C.orange, { near: 0.35, part: 'fire' });
  for (const [i, [x, h]] of ([[-0.42, 0.42], [0.42, 0.4], [-0.2, 0.6], [0.2, 0.56], [0, 0.76]] as const).entries()) {
    const part = i % 2 ? 'flame-a' : 'flame-b';
    v.lathe([x, 0, 1.04], [i % 2 ? 0.06 : -0.06, 0, h], [[0, 0.1], [0.3, 0.17], [0.65, 0.09], [1, 0.01]], [C.amber, C.orange], { near: 0.4 + i * 0.01, part });
  }
  v.lathe([0, 0.04, 1.04], [0, 0, 0.36], [[0, 0.06], [0.35, 0.1], [1, 0.01]], [C.white, C.amber], { near: 0.5, part: 'flame-a', stroke: false });
  const lick = (part: string, period: number): Track => v.track(part, period, [{ t: 0, stretch: 1 }, { t: 0.3, stretch: 1.12 }, { t: 0.6, stretch: 0.92 }, { t: 1, stretch: 1 }]);
  return { idle: [lick('flame-a', 0.7), lick('flame-b', 0.9), flicker('fire', 1.1), beat(1.4)], attack: [lick('flame-a', 0.3), lick('flame-b', 0.36), pulse('fire', 0.4, 0.5)] };
}

export const firewall = b.building({
  name: 'Firewall', desc: 'A wall, and it is on fire. The name was clear enough.',
  role: 'defense', footprint: 'small', hp: 260, shields: 260, armor: 1,
  weapons: [{ name: 'Access Denied', fx: FX.fire, damage: 19, cooldown: 1.1, range: 7, targets: 'both', projectile: { speed: 17, look: 'firepot' } }],
  art: picture(firewallArt),
  sound: { attack: S.swoosh, ready: S.off, death: S.crash },
});

// --- Search Bar ----------------------------------------------------------------------

function searchBarArt(v: View): Clips {
  stand(v, corners(0.86, 0.36), 0.52, 0.08, T.bone);
  v.mass([{ at: [0, 0, 0.5], r: [0.6, 0.2, 0.16] }], T.bone, { near: -0.5 });
  solid(v, [0, 0, 0.72], [[-0.9, 0.02], [-0.76, 0.19], [0.76, 0.19], [0.9, 0.02], [0.76, -0.17], [-0.76, -0.17]], 0.2, T.team, { k: 0.94, near: 0, ghost: true });
  sheet(v, [-0.1, 0.21, 0.74], 0.62, 0.11, T.paper, 0.1);
  sheet(v, [-0.58, 0.22, 0.74], 0.02, 0.075, C.ink, 0.2, 'cursor');
  for (const [i, x] of [-0.42, -0.2, 0.02].entries()) v.line([x, 0.22, 0.73], [x + 0.13, 0.22, 0.73], T.storm[0], 0.05, { near: 0.2, part: `word-${i}` });
  mark(v, [0.68, 0.21, 0.74], 0.11, 0.2, { n: SOUTH });
  // it looks around while you type
  const lens: V3 = [0, 0, 1.3];
  v.limb([0, 0, 0.88], [0, 0, 1.06], 0.06, T.graphite, { near: 0.3, part: 'lens' });
  v.disc(lens, SOUTH, 0.3, '#bff6ff88', { near: 0.4, part: 'lens', stroke: C.ink, width: 0.17 });
  v.disc(lens, SOUTH, 0.3, '#ffffff20', { near: 0.41, part: 'lens', stroke: 'team', width: 0.09 });
  v.glow(lens, 0.34, C.lime, { near: 0.39, part: 'lens' });
  v.line(add(lens, [-0.14, 0.02, 0.06]), add(lens, [-0.04, 0.02, 0.16]), C.white, 0.05, { near: 0.42, part: 'lens' });
  const scan = v.track('lens', 4.4, [{ t: 0, move: [0, 0, 0] }, { t: 0.22, move: [-0.4, 0, 0] }, { t: 0.4, move: [-0.4, 0, 0] }, { t: 0.7, move: [0.4, 0, 0] }, { t: 0.84, move: [0.4, 0, 0] }, { t: 1, move: [0, 0, 0] }]);
  const blink: Track = { part: 'cursor', period: 1, keys: [{ t: 0, alpha: 1 }, { t: 0.5, alpha: 1 }, { t: 0.501, alpha: 0 }, { t: 1, alpha: 0 }] };
  return { idle: [scan, beat(2), blink, ...[0, 1, 2].map((i): Track => ({ part: `word-${i}`, period: 4.4, keys: [{ t: 0, alpha: 0 }, { t: 0.2 + i * 0.16, alpha: 0 }, { t: 0.21 + i * 0.16, alpha: 1 }, { t: 0.95, alpha: 1 }, { t: 1, alpha: 0 }] }))] };
}

export const searchBar = b.building({
  name: 'Search Bar', desc: 'Finds whatever hides nearby and patches everyone who waits around it.',
  role: 'utility', footprint: 'small', hp: 220, shields: 220, armor: 0, detector: true,
  aura: { radius: 5, affects: 'allies', status: { hot: 3 }, fx: FX.lime },
  art: picture(searchBarArt),
  sound: { ready: S.paste, death: S.off },
});
