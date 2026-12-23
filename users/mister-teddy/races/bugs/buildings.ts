// The hive, modelled in 3D and drawn once from the south: ribbed shells, bone, egg sacs, teeth and slime.
import { radialGradient, type Clips, type Track } from '@slopwar/api';
import { b } from './ids.ts';
import { UP, bob3, puffs, pulse, steam, sway, throb, type Fill, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from './art.ts';
import { eyes, maw, nest, picture, ribs, sac, spike } from './model.ts';

// --- Hive Heart --------------------------------------------------------------------

/** The hive in its three ages: taller, more towers, more teeth. */
function hive(v: View, age: 1 | 2 | 3): Clips {
  nest(v, 1, 0.42);
  const top = [1.2, 1.5, 1.66][age - 1]!;
  if (age === 3) for (const y of [1, -1]) {
    v.blade([0.3 * y, -0.4, 0.9], [1.12 * y, -0.5, 1.96], 0.34, [0, 1, 0.2], T.flesh, { near: 0, at: 0.6, part: 'wings' });
    for (const k of [-0.12, 0.1]) v.line([0.36 * y, -0.38, 0.96], [(1.0 + k) * y, -0.48, 1.76 - k * y], C.ink, 0.02, { near: 0.01, part: 'wings' });
  }
  if (age > 1) for (const y of [1, -1]) {
    ribs(v, [[0.66 * y, -0.2, 0.2], [0.76 * y, -0.2, 0.66], [0.66 * y, -0.2, 1.12]], [0.3, 0.26, 0.13], 5, T.team, { near: 1, belly: T.chitin });
    spike(v, [0.66 * y, -0.2, 1.08], [0.56 * y, -0.2, 1.52], 0.12, { near: 1.1 });
  }
  // great horns curl over it from behind
  for (const y of [1, -1]) for (const [x, z] of age === 3 ? [[0.62, top + 0.36], [0.3, top + 0.5]] as const : [[0.5, top + 0.26]] as const) v.tube([[x * 0.8 * y, -0.3, 0.6], [x * 1.5 * y, -0.3, z * 0.72], [x * 0.5 * y, -0.2, z]], [0.14, 0.12, 0.01], T.bone, { near: 1.5 });
  ribs(v, [[0, 0, 0.18], [0, 0, 0.62], [0, 0, top - 0.24], [0, 0, top]], [0.78, 0.74, 0.5, 0.2], 6 + age, T.team, { near: 2 });
  // the heart beats behind its teeth
  const n: V3 = [0, 1, 0.12];
  v.glow([0, 0.7, 0.62], 0.62, '#ff6a5a', { near: 2.5, part: 'heart' });
  v.disc([0, 0.72, 0.6], n, 0.43, C.maw, { near: 3, stroke: C.ink, width: 0.04 });
  v.mass([{ at: [-0.1, 0.72, 0.66], r: 0.19 }, { at: [0.11, 0.72, 0.68], r: 0.18 }, { at: [0, 0.72, 0.5], r: 0.18 }], T.flesh, { near: 3.1, part: 'heart' });
  for (let i = 0; i < 9; i++) {
    const g = ((i + 0.5) / 9) * Math.PI * 2;
    spike(v, [Math.cos(g) * 0.46, 0.76, 0.6 + Math.sin(g) * 0.46], [Math.cos(g) * 0.24, 0.8, 0.6 + Math.sin(g) * 0.24], 0.075, { near: 3.2 });
  }
  const watch = [[-0.2, top - 0.2, 0.075], [0.2, top - 0.2, 0.075], [-0.34, top - 0.36, 0.055], [0.34, top - 0.36, 0.055], [0, top - 0.12, 0.06]] as const;
  eyes(v, 3.3, watch.slice(0, age + 2).map(([x, z, r]): [V3, V3, number] => [[x, 0.5, z], [x, 1, 0.3], r]), { part: 'eyes' });
  for (const [i, [x, z, r]] of ([[-0.78, 0.26, 0.17], [-0.56, 0.2, 0.12], [0.8, 0.26, 0.16], [0.58, 0.2, 0.12]] as const).entries()) sac(v, [x, 0.6, z], [r, r, r * 1.2], { near: 4 + i * 0.1, fill: T.amber, part: 'eggs' });
  return { idle: [{ part: 'heart', period: 1.3, keys: [{ t: 0, scale: 1 }, { t: 0.12, scale: 1.12 }, { t: 0.26, scale: 1 }, { t: 0.38, scale: 1.08 }, { t: 0.56, scale: 1 }, { t: 1, scale: 1 }] }, { part: 'eyes', period: 4.2, keys: [{ t: 0, alpha: 1 }, { t: 0.9, alpha: 1 }, { t: 0.94, alpha: 0.1 }, { t: 1, alpha: 1 }] }, throb('eggs', 2.1, 1.03), sway('wings', 3.4, 1.5)] };
}
const hiveHeartArt = (v: View): Clips => hive(v, 1);

export const hiveHeart = b.building({
  name: 'Hive Heart',
  desc: 'It beats, it bites, and its eggs hatch into anything you have unlocked. Living ground spreads around it.',
  role: 'townhall',
  footprint: 'large', hp: 1500, armor: 1, spread: 10,
  trains: ['grub'],
  art: picture(hiveHeartArt),
  sound: { ready: S.roar, death: S.crunch },
});

// --- Deep Hive ---------------------------------------------------------------------

const broodLairArt = (v: View): Clips => hive(v, 2);

export const broodLair = b.building({
  name: 'Deep Hive',
  desc: 'More towers, more teeth. Unlocks tier 2.',
  role: 'tech', upgradeOf: 'hive-heart',
  techLevel: 2, footprint: 'large', hp: 2000, armor: 1, spread: 12,
  art: picture(broodLairArt),
  sound: { ready: S.roar, death: S.crunch },
});

// --- Elder Hive --------------------------------------------------------------------

const queenHiveArt = (v: View): Clips => hive(v, 3);

export const queenHive = b.building({
  name: 'Elder Hive',
  desc: 'It has started to grow wings. Unlocks tier 3.',
  role: 'tech', upgradeOf: 'brood-lair',
  techLevel: 3, footprint: 'large', hp: 2500, armor: 2, spread: 14,
  art: picture(queenHiveArt),
  sound: { ready: S.roar, death: S.crunch },
});

// --- Egg Sac -----------------------------------------------------------------------

function larvaPodArt(v: View): Clips {
  nest(v, 0.7, 0.26);
  for (const [x, z] of [[-0.62, 1.16], [0.62, 1.16], [0, 1.5]] as const) v.tube([[x * 0.6, -0.28, 0.2], [x * 1.25, -0.3, z * 0.55], [x * 0.7, -0.1, z]], [0.2, 0.19, 0.01], T.team, { near: 0 });
  const at: V3 = [0, 0, 0.8];
  v.glow(at, 0.86, C.amber, { near: 1, part: 'egg' });
  // somebody is curled up in there
  v.mass([{ at, r: [0.44, 0.4, 0.58] }], T.amber, { near: 2, part: 'egg' });
  v.curve([[-0.14, 0.4, 1.06], [0.16, 0.4, 1.0], [0.2, 0.4, 0.74], [0.0, 0.4, 0.56], [-0.18, 0.4, 0.66]], '#8a3412', 0.17, { near: 2.1, part: 'grub' });
  v.disc([-0.14, 0.42, 1.06], [0, 1, 0.1], 0.14, '#8a3412', { near: 2.2, part: 'grub' });
  v.disc([-0.17, 0.44, 1.08], [0, 1, 0.1], 0.045, C.slime, { near: 2.3, part: 'grub' });
  v.curve([[-0.28, 0.36, 1.0], [-0.24, 0.36, 1.16], [-0.12, 0.36, 1.26]], '#ffffffb0', 0.05, { near: 2.4, part: 'egg' });
  for (const [x, z] of [[-0.5, 0.86], [0.5, 0.86], [-0.2, 0.62], [0.2, 0.62]] as const) v.tube([[x * 1.1, 0.4, 0.14], [x * 1.5, 0.5, z * 0.6], [x * 0.9, 0.46, z]], [0.17, 0.15, 0.01], T.team, { near: 3 + Math.abs(x) });
  return { idle: [throb('egg', 1.8, 1.04), { part: 'grub', period: 1.8, keys: [{ t: 0, rotate: -4 }, { t: 0.5, rotate: 5, dy: -0.02 }, { t: 1, rotate: -4 }] }] };
}

export const larvaPod = b.building({
  name: 'Egg Sac',
  desc: 'Somebody is curled up inside. Provides supply.',
  role: 'supply',
  footprint: 'small', hp: 400, armor: 0,
  art: picture(larvaPodArt),
  sound: { ready: S.hatch, death: S.squish },
});

// --- Gas Gullet --------------------------------------------------------------------

function nectarVatArt(v: View): Clips {
  nest(v, 0.98, 0.3);
  const lips = Array.from({ length: 10 }, (_, i) => ((i + 0.5) / 10) * Math.PI * 2);
  const tooth = (g: number): void => {
    const [c, s] = [Math.cos(g), Math.sin(g)];
    v.tube([[c * 0.6, s * 0.56, 0.7], [c * 0.86, s * 0.8, 1.0], [c * 0.66, s * 0.62, 1.34]], [0.13, 0.11, 0.01], T.bone, { near: s > 0 ? 3 + s : 1 + s, part: s > 0 ? 'front' : 'back' });
  };
  lips.filter((g) => Math.sin(g) < 0).forEach(tooth);
  ribs(v, [[0, 0, 0.12], [0, 0, 0.5], [0, 0, 0.94]], [0.84, 0.66, 0.76], 5, T.team, { near: 2 });
  const [x, y] = v.at([0, 0, 0.98]);
  v.disc([0, 0, 0.98], UP, 0.68, T.flesh[0], { near: 2.5, stroke: C.ink, width: 0.03 });
  v.disc([0, 0, 0.98], UP, 0.54, radialGradient(x, y, 0.54, [C.slime, C.gut]), { near: 2.6, stroke: C.gut, width: 0.04, part: 'gas' });
  v.paint(2.7, puffs(x, y - 0.1, 3, 'gas', 0.13).map((s) => ({ ...s, fill: '#c8ff4aa0' })));
  lips.filter((g) => Math.sin(g) >= 0).sort((a, b) => Math.sin(a) - Math.sin(b)).forEach(tooth);
  for (const [px, r] of [[-0.5, 0.13], [0.52, 0.12], [0, 0.1]] as const) sac(v, [px, 0.72, 0.3], r, { near: 5, part: 'sacs' });
  return { idle: [throb('front', 2.2, 0.97), throb('back', 2.2, 0.97), pulse('gas', 1.1, 0.75), throb('sacs', 1.4, 1.1), ...steam(3, 2.4, [0.06, -0.5], 'gas')] };
}

export const nectarVat = b.building({
  name: 'Gas Gullet',
  desc: 'Swallows a vent and burps up gas.',
  role: 'gas',
  footprint: 'medium', hp: 600, armor: 1,
  art: picture(nectarVatArt),
  sound: { ready: S.gurgle, death: S.burst },
});

// --- Bone Den ----------------------------------------------------------------------

function mantidDenArt(v: View): Clips {
  nest(v, 0.96, 0.32);
  // two scythes crossed over the ribs of something large
  for (const y of [1, -1]) v.tube([[-0.5 * y, -0.4, 0.3], [0.2 * y, -0.4, 1.3], [0.62 * y, -0.4, 1.72], [1.02 * y, -0.4, 1.34]], [0.09, 0.12, 0.13, 0.01], T.bone, { near: 0.5 + y * 0.01, part: y > 0 ? 'scythe-r' : 'scythe-l' });
  v.lathe([0, -0.06, 0.2], [0, 0, 0.98], [[0, 0.72], [0.4, 0.7], [0.75, 0.48], [1, 0.12]], T.team, { near: 1 });
  v.disc([0, 0.5, 0.56], [0, 1, 0.05], 0.42, C.maw, { near: 2, stroke: C.ink, width: 0.03 });
  eyes(v, 2.1, [[-0.13, 0.66], [0.13, 0.66], [-0.22, 0.52], [0.22, 0.52]].map(([x, z], i): [V3, V3, number] => [[x!, 0.52, z!], [0, 1, 0], i < 2 ? 0.065 : 0.045]), { part: 'eyes' });
  for (const [x, z] of [[0.86, 0.72], [0.62, 0.96], [0.38, 1.14]] as const) for (const y of [1, -1]) v.tube([[x * y, 0.28, 0.16], [x * 1.1 * y, 0.5, z * 0.66], [x * 0.5 * y, 0.5, z], [0.04 * y, 0.42, z + 0.06]], [0.085, 0.08, 0.06, 0.03], T.bone, { near: 3 - x });
  ribs(v, [[0, 0.44, 0.78], [0, 0.3, 1.04], [0, -0.04, 1.26]], [0.1, 0.12, 0.13], 4, T.bone, { near: 4 });
  return { idle: [sway('scythe-r', 3, 2), sway('scythe-l', 3, -2), { part: 'eyes', period: 3.7, keys: [{ t: 0, alpha: 1 }, { t: 0.45, alpha: 1 }, { t: 0.49, alpha: 0 }, { t: 0.55, alpha: 1 }, { t: 1, alpha: 1 }] }] };
}

export const mantidDen = b.building({
  name: 'Bone Den',
  desc: 'Unlocks Scythes.',
  role: 'production',
  footprint: 'medium', hp: 1000, armor: 1,
  art: picture(mantidDenArt),
  sound: { ready: S.slash, death: S.crunch },
});

// --- Bile Nest ---------------------------------------------------------------------

function acidNestArt(v: View): Clips {
  nest(v, 0.8, 0.28);
  v.lathe([0, -0.05, 0.14], [0, 0, 0.5], [[0, 0.68], [0.6, 0.66], [1, 0.5]], T.team, { near: 0 });
  v.glow([0, 0, 0.9], 0.95, C.acid, { near: 0.5, part: 'glow' });
  for (const [i, [x, y, z, r]] of ([[-0.34, -0.24, 0.88, 0.3], [0.36, -0.2, 0.84, 0.28], [0, -0.1, 1.12, 0.36], [-0.26, 0.24, 0.68, 0.27], [0.28, 0.26, 0.66, 0.29]] as const).entries()) sac(v, [x, y, z], r, { near: 1 + i * 0.1, part: i % 2 ? 'sac-a' : 'sac-b' });
  for (const [x, z] of [[-0.62, 0.86], [-0.24, 0.62], [0.2, 0.6], [0.62, 0.84]] as const) v.tube([[x * 0.9, 0.5, 0.16], [x * 1.2, 0.62, z * 0.55], [x * 0.92, 0.56, z]], [0.13, 0.11, 0.01], T.team, { near: 3 });
  const drops = [[-0.44, 0.34], [0.46, 0.3], [0.02, 0.36]] as const;
  drops.forEach(([x, z], i) => v.mass([{ at: [x, 0.62, z], r: [0.055, 0.055, 0.09] }], T.slime, { near: 4, part: `drip${i}` }));
  return { idle: [throb('sac-a', 1.5, 1.05), throb('sac-b', 1.9, 0.96), throb('glow', 1.7, 1.1), ...drops.map((_, i): Track => ({ part: `drip${i}`, period: 1.7 + i * 0.5, keys: [{ t: 0, dy: 0, scale: 0.4, alpha: 1 }, { t: 0.5, dy: 0, scale: 1, alpha: 1 }, { t: 0.8, dy: 0.2, scale: 0.9, alpha: 1 }, { t: 0.9, dy: 0.24, scale: 1.2, alpha: 0 }, { t: 1, dy: 0, scale: 0.4, alpha: 0 }] }))] };
}

export const acidNest = b.building({
  name: 'Bile Nest',
  desc: 'Lets Scythes swell into Bile Bags.',
  role: 'production', requires: ['mantid-den'],
  footprint: 'small', hp: 600, armor: 1,
  art: picture(acidNestArt),
  sound: { ready: S.gurgle, death: S.burst },
});

// --- Spitter Mound -----------------------------------------------------------------

function termiteMoundArt(v: View): Clips {
  nest(v, 0.96, 0.36);
  const spire = (x: number, y: number, h: number, r: number, near: number, lean: number): void => {
    ribs(v, [[x, y, 0.16], [x + lean * 0.4, y, h * 0.55], [x + lean, y, h]], [r, r * 0.78, r * 0.34], 6, T.team, { near, belly: T.mud });
    v.disc([x + lean, y + 0.02, h + 0.03], [lean, 0.5, 1], r * 0.28, C.maw, { near: near + 0.02, stroke: C.slime, width: 0.03 });
    for (const [k, q] of [[0.36, 0.24], [0.62, -0.18]] as const) {
      const at: V3 = [x + lean * k + q * r, y + r * 0.86, h * k + 0.12];
      v.disc(at, [q, 1, 0.1], r * 0.24, C.maw, { near: near + 0.03, stroke: C.ink, width: 0.02 });
      v.disc(at, [q, 1, 0.1], r * 0.13, C.slime, { near: near + 0.04, part: 'holes' });
    }
  };
  spire(-0.5, -0.24, 1.26, 0.36, 0, -0.14);
  spire(0.54, -0.2, 1.08, 0.36, 0.2, 0.16);
  spire(0.02, 0, 1.68, 0.46, 0.5, 0.05);
  spire(-0.42, 0.4, 0.7, 0.26, 1, -0.08);
  spire(0.42, 0.42, 0.62, 0.25, 1.2, 0.08);
  // one head keeps watch
  const at: V3 = [0.08, 0.1, 1.84];
  const skull = v.mass([{ at, r: [0.2, 0.18, 0.18] }], T.chitin, { near: 2, part: 'guard' });
  maw(v, skull, [0.08, 0.28, 1.8], [0, 1, 0], 0.12, { part: 'guard', teeth: 5 });
  eyes(v, skull, [[[-0.04, 0.2, 1.94], [-0.4, 0.8, 0.5], 0.05], [[0.2, 0.2, 1.94], [0.4, 0.8, 0.5], 0.05]], { part: 'guard' });
  return { idle: [pulse('holes', 1.9, 0.35), { part: 'guard', period: 3.2, keys: [{ t: 0, dx: -0.05, rotate: -8 }, { t: 0.4, dx: 0.05, rotate: 8 }, { t: 0.7, dx: 0.02, dy: 0.08 }, { t: 1, dx: -0.05, rotate: -8 }] }] };
}

export const termiteMound = b.building({
  name: 'Spitter Mound',
  desc: 'Unlocks Spitters, and at tier 2 Tar Rollers and Glow Eyes.',
  role: 'production',
  footprint: 'medium', hp: 1000, armor: 1,
  art: picture(termiteMoundArt),
  sound: { ready: S.spit, death: S.crunch },
});

// --- Sinkhole ----------------------------------------------------------------------

function sandPitArt(v: View): Clips {
  v.lathe([0, 0, 0], [0, 0, 0.42], [[0, 1], [0.5, 0.94], [1, 0.8]], T.mud, { near: -5 });
  const ring3 = (r: number, z: number, fill: Fill, near: number): number => v.disc([0, 0, z], UP, r, Array.isArray(fill) ? fill[1] : (fill as `#${string}`), { near, stroke: C.ink, width: 0.03 });
  ring3(0.8, 0.42, T.mud, -4.5);
  ring3(0.62, 0.36, '#3a2016', -4.4);
  v.disc([0, 0.02, 0.3], UP, 0.44, C.maw, { near: -4.3 });
  for (let i = 0; i < 11; i++) {
    const g = ((i + 0.5) / 11) * Math.PI * 2;
    const [c, s] = [Math.cos(g), Math.sin(g)];
    const h = s > 0.2 ? 0.3 : 1;
    v.tube([[c * 0.86, s * 0.8, 0.3], [c * 1.0, s * 0.92, 0.3 + 0.32 * h], [c * (0.88 - 0.1 * h), s * 0.82, 0.3 + 0.7 * h]], [0.15, 0.13, 0.01], i % 2 ? T.team : T.bone, { near: s > 0 ? 4 + s : -4 + s });
  }
  const skull = v.mass([{ at: [0, -0.1, 0.56], r: [0.38, 0.28, 0.28] }], T.chitin, { near: 0, part: 'warden' });
  eyes(v, skull, [[-0.14, 0.7, 0.085], [0.14, 0.7, 0.085], [-0.27, 0.6, 0.055], [0.27, 0.6, 0.055]].map(([x, z, r]): [V3, V3, number] => [[x!, 0.1, z!], [x!, 1, 0.4], r!]), { part: 'warden' });
  for (const y of [1, -1]) {
    v.tube([[0.26 * y, 0.02, 0.44], [0.6 * y, 0.2, 0.44], [0.46 * y, 0.5, 0.4], [0.05 * y, 0.6, 0.42]], [0.1, 0.13, 0.1, 0.01], T.bone, { near: 1, part: y > 0 ? 'jaw-r' : 'jaw-l' });
    spike(v, [0.46 * y, 0.46, 0.44], [0.26 * y, 0.4, 0.52], 0.06, { near: 1.1, part: y > 0 ? 'jaw-r' : 'jaw-l' });
  }
  return { idle: [{ part: 'jaw-r', period: 2.6, keys: [{ t: 0, rotate: 0 }, { t: 0.4, rotate: 9 }, { t: 0.5, rotate: -7 }, { t: 0.65, rotate: 0 }, { t: 1, rotate: 0 }] }, { part: 'jaw-l', period: 2.6, keys: [{ t: 0, rotate: 0 }, { t: 0.4, rotate: -9 }, { t: 0.5, rotate: 7 }, { t: 0.65, rotate: 0 }, { t: 1, rotate: 0 }] }, bob3(v, 'warden', 2.6, 0.04)] };
}

export const sandPit = b.building({
  name: 'Sinkhole',
  desc: 'Watch your step. Unlocks Pit Maws.',
  role: 'production', requires: ['brood-lair'],
  footprint: 'medium', hp: 1000, armor: 1,
  art: picture(sandPitArt),
  sound: { ready: S.dig, death: S.crunch },
});

// --- Drone Chamber -----------------------------------------------------------------

function resinChamberArt(v: View): Clips {
  nest(v, 0.96, 0.34);
  // throats of every size, and skin stretched to hum
  const pipe = (x: number, y: number, h: number, r: number, near: number, part: string): void => {
    ribs(v, [[x * 0.7, y, 0.18], [x * 0.95, y, h * 0.6], [x, y + 0.04, h]], [r * 0.9, r * 0.62, r * 0.9], 5, T.team, { near, part, belly: T.chitin });
    const n: V3 = [x * 0.4, 0.9, 1];
    v.disc([x, y + 0.06, h + 0.05], n, r * 0.98, T.flesh[0], { near: near + 0.02, part, stroke: C.ink, width: 0.028 });
    v.disc([x, y + 0.06, h + 0.05], n, r * 0.7, C.gut, { near: near + 0.03, part });
    v.disc([x, y + 0.06, h + 0.05], n, r * 0.34, C.amber, { near: near + 0.04, part });
  };
  pipe(-0.62, -0.2, 1.0, 0.24, 0, 'pipe-a');
  pipe(0.66, -0.2, 1.16, 0.25, 0.1, 'pipe-b');
  pipe(-0.2, -0.3, 1.52, 0.28, 0.2, 'pipe-b');
  pipe(0.26, -0.26, 1.32, 0.24, 0.3, 'pipe-a');
  v.lathe([0, 0.12, 0.16], [0, 0, 0.46], [[0, 0.78], [0.6, 0.72], [1, 0.52]], T.team, { near: 1 });
  for (const [x, r] of [[-0.42, 0.24], [0.44, 0.24], [0, 0.32]] as const) {
    const n: V3 = [x * 0.5, 1, 0.45];
    v.disc([x, 0.74, 0.44], n, r, C.flesh, { near: 2 + r, part: 'drum', stroke: C.bone, width: 0.06 });
    for (const k of [0.66, 0.34]) v.disc([x, 0.75, 0.44], n, r * k, '#ffffff00', { near: 2.01 + r, part: 'drum', stroke: '#a83a58', width: 0.03 });
  }
  return { idle: [throb('pipe-a', 0.9, 1.03), throb('pipe-b', 1.2, 1.03), throb('drum', 0.3, 1.04)] };
}

export const resinChamber = b.building({
  name: 'Drone Chamber',
  desc: 'Unlocks Shriekers and researches Sticky Web.',
  role: 'research', requires: ['brood-lair'],
  footprint: 'medium', hp: 900, armor: 1,
  art: picture(resinChamberArt),
  sound: { ready: S.drone, death: S.crunch },
});

// --- Sting Spire -------------------------------------------------------------------

function waspSpireArt(v: View): Clips {
  nest(v, 0.92, 0.32);
  for (const y of [1, -1]) {
    v.blade([0.16 * y, -0.2, 0.86], [1.06 * y, -0.3, 1.5], 0.22, [0, 1, 0.2], ['#ffe0b8d0', '#d88a5ac0'], { near: 0, part: y > 0 ? 'wing-r' : 'wing-l' });
    for (const k of [-0.1, 0, 0.1]) v.line([0.2 * y, -0.18, 0.9], [0.92 * y, -0.28, 1.4 + k], C.ink, 0.018, { near: 0.01, part: y > 0 ? 'wing-r' : 'wing-l' });
  }
  ribs(v, [[0, 0, 0.14], [0.1, 0, 0.6], [-0.08, 0, 1.06], [0, 0, 1.5]], [0.6, 0.46, 0.34, 0.2], 9, T.team, { near: 1, belly: T.chitin });
  v.lathe([0, 0, 1.44], [0.04, 0, 0.72], [[0, 0.17], [0.3, 0.12], [1, 0.005]], T.bone, { near: 2, part: 'sting' });
  v.mass([{ at: [0.04, 0, 2.18], r: [0.05, 0.05, 0.07] }], T.slime, { near: 2.1, part: 'venom' });
  // paper cells, some of them busy
  const cell = (x: number, z: number, busy: boolean): void => {
    const at = (k: number): V3[] => Array.from({ length: 6 }, (_, i): V3 => [x + Math.cos((i / 6) * Math.PI * 2 + 0.52) * 0.15 * k, 0.62, z + Math.sin((i / 6) * Math.PI * 2 + 0.52) * 0.15 * k]);
    v.face(at(1), T.amber, { near: 3, both: true });
    v.face(at(0.72), busy ? T.bone : [C.maw, C.gut], { near: 3.1, both: true, stroke: C.ink, width: 0.016 });
    if (busy) for (const k of [-0.04, 0.04]) v.disc([x + k, 0.64, z + 0.02], [0, 1, 0], 0.024, C.maw, { near: 3.2, part: 'eyes' });
  };
  for (const [x, z, busy] of [[-0.39, 0.34, false], [-0.13, 0.34, true], [0.13, 0.34, false], [0.39, 0.34, true], [-0.26, 0.565, true], [0, 0.565, false], [0.26, 0.565, false], [-0.13, 0.79, false], [0.13, 0.79, true]] as const) cell(x, z, busy);
  return { idle: [sway('wing-r', 0.5, 5), sway('wing-l', 0.5, -5), { part: 'venom', period: 2, keys: [{ t: 0, scale: 0.3 }, { t: 0.7, scale: 1.2 }, { t: 0.9, scale: 1, dy: 0.3, alpha: 0 }, { t: 1, scale: 0.3, alpha: 0 }] }, { part: 'eyes', period: 3, keys: [{ t: 0, alpha: 1 }, { t: 0.5, alpha: 1 }, { t: 0.54, alpha: 0 }, { t: 0.6, alpha: 1 }, { t: 1, alpha: 1 }] }] };
}

export const waspSpire = b.building({
  name: 'Sting Spire',
  desc: 'Unlocks Stingers and Hollow Husks. At tier 3 a Stinger can grow into a Razorwing.',
  role: 'production', requires: ['brood-lair'],
  footprint: 'medium', hp: 1100, armor: 1,
  art: picture(waspSpireArt),
  sound: { ready: S.wings, death: S.crunch },
});

// --- Colossus Cavern ---------------------------------------------------------------

function beetleCavernArt(v: View): Clips {
  nest(v, 1, 0.36);
  // the shell of an older one, and another one inside
  ribs(v, [[0, -0.62, 0.36], [0, -0.3, 0.72], [0, 0.2, 0.74]], [0.7, 0.96, 0.98], 6, T.team, { near: 0, flat: 0.98, spine: 0.2 });
  v.disc([0, 0.62, 0.56], [0, 1, 0.05], 0.72, C.maw, { near: 1, stroke: C.ink, width: 0.04 });
  v.glow([0, 0.64, 0.4], 0.56, '#ff6a2a', { near: 1.1, part: 'breath' });
  eyes(v, 1.2, [[-0.24, 0.62, 0.1], [0.24, 0.62, 0.1], [-0.4, 0.5, 0.06], [0.4, 0.5, 0.06], [-0.12, 0.8, 0.05], [0.12, 0.8, 0.05]].map(([x, z, r]): [V3, V3, number] => [[x!, 0.66, z!], [0, 1, 0], r!]), { part: 'eyes' });
  for (const [x, len] of [[-0.44, 0.3], [-0.16, 0.36], [0.14, 0.36], [0.42, 0.3]] as const) spike(v, [x, 0.7, 1.14 - Math.abs(x) * 0.4], [x * 0.9, 0.72, 1.14 - Math.abs(x) * 0.4 - len], 0.1, { near: 2 });
  for (const [x, len] of [[-0.56, 0.34], [-0.26, 0.22], [0.24, 0.22], [0.54, 0.34]] as const) spike(v, [x, 0.76, 0.06], [x * 0.96, 0.76, 0.06 + len], 0.1, { near: 2 });
  for (const y of [1, -1]) v.tube([[0.72 * y, 0.5, 0.2], [1.06 * y, 0.6, 0.86], [0.86 * y, 0.62, 1.5], [0.36 * y, 0.6, 1.72]], [0.17, 0.17, 0.12, 0.01], T.bone, { near: 3 });
  v.tube([[0, 0.5, 1.2], [0, 0.72, 1.56], [0, 0.6, 2.0]], [0.17, 0.14, 0.01], T.bone, { near: 3.1 });
  return { idle: [throb('breath', 2.6, 1.25), { part: 'eyes', period: 4.6, keys: [{ t: 0, alpha: 1 }, { t: 0.6, alpha: 1 }, { t: 0.64, alpha: 0 }, { t: 0.72, alpha: 0 }, { t: 0.76, alpha: 1 }, { t: 1, alpha: 1 }] }] };
}

export const beetleCavern = b.building({
  name: 'Colossus Cavern',
  desc: 'The shell of an older one. Unlocks Horned Colossi.',
  role: 'production', requires: ['queen-hive'],
  footprint: 'large', hp: 1600, armor: 2,
  art: picture(beetleCavernArt),
  sound: { ready: S.slam, death: S.crunch },
});

// --- Mother's Cocoon ---------------------------------------------------------------

function royalCocoonArt(v: View): Clips {
  nest(v, 0.98, 0.34);
  for (const y of [1, -1]) {
    v.tube([[0.7 * y, -0.1, 0.16], [1.02 * y, -0.1, 0.9], [0.7 * y, -0.06, 1.62], [0.12 * y, 0, 1.94]], [0.2, 0.18, 0.13, 0.03], T.team, { near: 0 });
    for (const [x, z, k] of [[1.0, 0.7, 0.3], [0.96, 1.14, 0.3], [0.72, 1.54, 0.26]] as const) spike(v, [x * y, -0.06, z], [(x + k) * y, -0.06, z + 0.2], 0.09, { near: 0.1 });
    for (const [z, q] of [[0.72, 0.62], [1.1, 0.98], [1.46, 1.36]] as const) v.curve([[0.92 * y * (1.4 - z * 0.3), -0.02, z + 0.12], [0.5 * y, 0, q + 0.02], [0.2 * y, 0.1, q]], '#fff2cfd0', 0.028, { near: 0.5 });
  }
  const at: V3 = [0, 0, 1.02];
  v.glow(at, 1.05, C.amber, { near: 1, part: 'glow' });
  v.lathe([0, 0, 0.32], [0, 0, 1.5], [[0, 0.12], [0.2, 0.42], [0.45, 0.52], [0.72, 0.36], [1, 0.05]], ['#ffe6a0e8', '#c8501ee0'], { near: 2, part: 'cocoon' });
  // she is nearly ready
  for (const y of [1, -1]) v.blade([0.03 * y, 0.4, 1.28], [0.3 * y, 0.44, 0.62], 0.13, [0, 1, 0], ['#8a2a14', '#6a1a10'], { near: 2.1, part: 'cocoon', stroke: false });
  v.lathe([0, 0.44, 0.58], [0, 0, 0.76], [[0, 0.02], [0.4, 0.12], [1, 0.05]], ['#7a2412', '#5a1610'], { near: 2.2, part: 'cocoon', stroke: false });
  v.disc([0, 0.46, 1.36], [0, 1, 0], 0.12, '#6a1a10', { near: 2.2, part: 'cocoon' });
  eyes(v, 2.3, [[-0.05, 0.034], [0.05, 0.034]].map(([x, r]): [V3, V3, number] => [[x!, 0.48, 1.37], [0, 1, 0], r!]), { part: 'cocoon' });
  for (const z of [0.56, 0.84, 1.14, 1.42]) {
    const q = 0.52 - Math.abs(z - 0.98) * 0.5;
    v.curve([[-q, 0.1, z + 0.08], [0, 0.5, z - 0.06], [q, 0.1, z + 0.1]], '#fff2cf90', 0.035, { near: 2.4, part: 'cocoon' });
  }
  for (const [i, [x, r]] of ([[-0.6, 0.15], [0.62, 0.15], [-0.34, 0.12], [0.36, 0.12]] as const).entries()) sac(v, [x, 0.6, 0.24], [r, r, r * 1.2], { near: 3 + i * 0.1, fill: T.amber, part: 'eggs' });
  return { idle: [throb('glow', 1.5, 1.1), v.dance('cocoon', [0, 0, 1.86], 1.5, [{ t: 0, stretch: 1, turn: -1.5 }, { t: 0.5, stretch: 1.03, turn: 1.5 }]), throb('eggs', 2, 1.06)] };
}

export const royalCocoon = b.building({
  name: 'Mother\'s Cocoon',
  desc: 'Where the one and only Brood Mother hatches.',
  role: 'production', requires: ['queen-hive'],
  footprint: 'large', hp: 1800, armor: 2,
  art: picture(royalCocoonArt),
  sound: { ready: S.spores, death: S.burst },
});

// --- Spike Stalk -------------------------------------------------------------------

function spikeStalkArt(v: View): Clips {
  nest(v, 0.62, 0.24);
  for (const [x, z] of [[-0.44, 0.62], [0.46, 0.58]] as const) spike(v, [x * 0.8, 0.1, 0.12], [x * 1.3, 0.14, z], 0.12, { near: 0 });
  ribs(v, [[0, 0, 0.12], [-0.12, 0, 0.5], [0.04, 0, 0.98]], [0.32, 0.24, 0.2], 6, T.team, { near: 1 });
  // three long bones that shoot out of it
  for (const [x, z, k] of [[-0.66, 1.72, -0.24], [0.7, 1.68, 0.28], [0.03, 2.0, 0.04]] as const) v.tube([[k * 0.6, -0.06, 0.98], [k * 1.7, -0.06, 1.34], [x, -0.04, z]], [0.1, 0.11, 0.005], T.bone, { near: 2, part: 'bones' });
  const at: V3 = [0.02, 0, 1.12];
  const head = v.mass([{ at, r: [0.36, 0.32, 0.3] }], T.team, { near: 3, part: 'head' });
  v.disc([0.02, 0.28, 1.14], [0, 1, 0.15], 0.21, C.slime, { near: v.onto(head, [0, 1, 0.15], 4), part: 'head', stroke: C.ink, width: 0.035 });
  v.lathe([0.02, 0.34, 1.0], [0, 0, 0.3], [[0, 0.004], [0.5, 0.055], [1, 0.004]], C.maw, { near: v.onto(head, [0, 1, 0.15], 6), part: 'slit', stroke: false });
  for (const y of [1, -1]) sac(v, [0.36 * y, 0.32, 0.26], 0.12, { near: 4, part: 'sacs' });
  return { idle: [sway('bones', 2.6, 3), { part: 'slit', period: 3, keys: [{ t: 0, dx: -0.05 }, { t: 0.4, dx: 0.05 }, { t: 0.7, dx: 0.05 }, { t: 1, dx: -0.05 }] }, throb('sacs', 1.5, 1.08)], attack: [{ part: 'bones', period: 0.8, keys: [{ t: 0, stretch: 1 }, { t: 0.14, stretch: 0.8, dy: 0.06 }, { t: 0.26, stretch: 1.3, dy: -0.14 }, { t: 0.7, stretch: 1 }] }, throb('head', 0.8, 1.06)] };
}

export const spikeStalk = b.building({
  name: 'Spike Stalk',
  desc: 'Three long bones that shoot out at ground attackers.',
  role: 'defense', requires: ['mantid-den'],
  footprint: 'small', hp: 400, armor: 1,
  weapons: [{ name: 'Bone Thrust', damage: 16, cooldown: 1.2, range: 7, targets: 'ground', bonus: { armored: 6 }, projectile: { speed: 15, look: 'spike' } }],
  art: picture(spikeStalkArt),
  sound: { attack: S.sting, ready: S.slash, death: S.crunch },
});

// --- Venom Chimney -----------------------------------------------------------------

function venomChimneyArt(v: View): Clips {
  nest(v, 0.64, 0.26);
  for (const y of [1, -1]) sac(v, [0.38 * y, 0.06, 0.44], [0.24, 0.24, 0.28], { near: 0, part: 'sacs' });
  ribs(v, [[0, 0, 0.12], [0.06, 0, 0.6], [-0.02, 0, 1.12], [0, 0, 1.42]], [0.42, 0.32, 0.26, 0.36], 8, T.team, { near: 1, belly: T.chitin });
  const [x, y] = v.at([0, 0, 1.5]);
  v.disc([0, 0, 1.5], UP, 0.35, T.flesh[0], { near: 2, stroke: C.ink, width: 0.03 });
  v.disc([0, 0, 1.5], UP, 0.25, C.acid, { near: 2.1, part: 'fire', stroke: C.gut, width: 0.05 });
  v.paint(2.2, puffs(x, y - 0.12, 3, 'smoke', 0.17).map((s) => ({ ...s, fill: '#b6f05aa8' })));
  // it keeps an eye on every side
  for (const [i, [ex, ez, r]] of ([[-0.16, 0.86, 0.13], [0.17, 0.66, 0.11], [0.1, 1.1, 0.09]] as const).entries()) {
    const n: V3 = [ex, 1, 0.2];
    v.disc([ex, 0.34, ez], n, r, C.bone, { near: 3 + i * 0.1, stroke: C.ink, width: 0.028 });
    v.disc([ex, 0.36, ez], n, r * 0.62, C.amber, { near: 3.01 + i * 0.1, part: 'gaze' });
    v.disc([ex, 0.38, ez], n, r * 0.3, C.maw, { near: 3.02 + i * 0.1, part: 'gaze' });
  }
  return { idle: [...steam(3, 2.2, [0.12, -0.6], 'smoke'), pulse('fire', 0.9, 0.6), throb('sacs', 1.3, 1.07), { part: 'gaze', period: 3.4, keys: [{ t: 0, dx: -0.025 }, { t: 0.45, dx: 0.025 }, { t: 0.75, dy: -0.02 }, { t: 1, dx: -0.025 }] }], attack: [throb('fire', 0.5, 1.5), throb('sacs', 0.5, 0.82), ...steam(3, 0.8, [0.1, -0.9], 'smoke')] };
}

export const venomChimney = b.building({
  name: 'Venom Chimney',
  desc: 'Its fumes reveal hidden units and burn anything in the air.',
  role: 'defense', requires: ['mantid-den'],
  footprint: 'small', hp: 400, armor: 0, detector: true,
  weapons: [{ name: 'Venom Cloud', fx: FX.bile, damage: 9, hits: 2, cooldown: 1, range: 7, targets: 'air', bonus: { light: 4 }, projectile: { speed: 18, look: 'spit' } }],
  art: picture(venomChimneyArt),
  sound: { attack: S.spit, ready: S.spores, death: S.burst },
});
