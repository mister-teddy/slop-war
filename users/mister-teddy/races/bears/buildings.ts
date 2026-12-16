// Timber-country structures at a 3/4 angle: log walls, team roofs, stone and steam. The footprint spans
// -1..1; the ground line sits near y = 0.95 and roofs rise to y = -1.
import { radialGradient, type Shape } from '@slopwar/api';
import { b } from './ids.ts';
import {
  C, FUR, S, bob, burst, flash, gear, glow, hide, pennant, pt, pulse, puffs, recoil, rivets, shade, side, spin, steam, sway, throb, vertical,
} from './art.ts';

const logWall = (x: number, y: number, w: number, h: number, logs = 5): Shape[] => [
  { shape: 'rect', x, y, w, h, fill: vertical(y, y + h, FUR.wood), stroke: C.ink, width: 0.03 },
  ...Array.from({ length: logs - 1 }, (_, i): Shape => ({ shape: 'line', from: pt(x + 0.02, y + (h * (i + 1)) / logs), to: pt(x + w - 0.02, y + (h * (i + 1)) / logs), stroke: C.darkWood, width: 0.02 })),
  ...Array.from({ length: logs }, (_, i): Shape => ({ shape: 'circle', x: x + 0.01, y: y + (h * (i + 0.5)) / logs, r: h / logs / 2, fill: C.plank, stroke: C.darkWood, width: 0.015 })),
];
const seams = (x: number, y: number, w: number, h: number, n: number): Shape[] =>
  Array.from({ length: n }, (_, i): Shape => ({ shape: 'line', from: pt(x + (w * (i + 0.5)) / n, y + 0.02), to: pt(x + (w * (i + 0.5)) / n, y + h - 0.02), stroke: '#00000030', width: 0.015 }));
const stoneBase = (x: number, y: number, w: number, h: number): Shape[] => [
  { shape: 'rect', x, y, w, h, round: 0.1, fill: vertical(y, y + h, [C.stone, C.darkStone]), stroke: C.ink, width: 0.025 },
  ...seams(x, y, w, h, Math.max(2, Math.round(w / 0.3))),
];
const gable = (x0: number, x1: number, y: number, peak: number): Shape[] => [
  { shape: 'poly', points: [pt(x0 - 0.06, y + 0.04), pt((x0 + x1) / 2, peak), pt(x1 + 0.06, y + 0.04)], fill: vertical(peak, y, FUR.team), stroke: C.ink, width: 0.03 },
  { shape: 'line', from: pt(x0 + 0.1, y - 0.06), to: pt((x0 + x1) / 2, peak + 0.1), stroke: '#ffffff40', width: 0.04 },
  { shape: 'line', from: pt(x0 - 0.06, y + 0.04), to: pt(x1 + 0.06, y + 0.04), stroke: 'team-dark', width: 0.05 },
];
const windowLit = (x: number, y: number, w: number, h: number, part = 'windows'): Shape[] => [
  { shape: 'rect', x, y, w, h, round: 0.1, fill: C.darkWood, stroke: C.ink, width: 0.02 },
  { part, shape: 'rect', x: x + 0.025, y: y + 0.025, w: w - 0.05, h: h - 0.05, round: 0.1, fill: radialGradient(x + w / 2, y + h / 2, Math.max(w, h), ['#fff1b0', '#ffb347']) },
  { shape: 'line', from: pt(x + w / 2, y), to: pt(x + w / 2, y + h), stroke: C.darkWood, width: 0.02 },
];
const door = (x: number, y: number, w: number, h: number): Shape[] => [
  { shape: 'curve', start: pt(x, y + h), closed: true, fill: vertical(y, y + h, [C.darkWood, '#3a2412']), stroke: C.ink, width: 0.025,
    segments: [{ cp1: pt(x, y), to: pt(x + w / 2, y) }, { cp1: pt(x + w, y), to: pt(x + w, y + h) }] },
  { shape: 'circle', x: x + w * 0.8, y: y + h * 0.6, r: 0.025, fill: C.brass },
];
const pawSign = (x: number, y: number, r: number): Shape[] => [
  { shape: 'circle', x, y, r, fill: shade(x, y, r, FUR.team), stroke: C.ink, width: 0.02 },
  { shape: 'ellipse', x, y: y + r * 0.2, rx: r * 0.38, ry: r * 0.3, fill: C.canvas },
  ...[-0.42, -0.14, 0.14, 0.42].map((d): Shape => ({ shape: 'circle', x: x + d * r, y: y - r * (0.3 + (Math.abs(d) < 0.2 ? 0.12 : 0)), r: r * 0.13, fill: C.canvas })),
];
const idleSmoke = steam(2, 1.8);
const busySmoke = steam(2, 0.8);

// --- Lodge & Fortress -------------------------------------------------------------

function lodgeArt(): Shape[] {
  return [
    { shape: 'rect', x: 0.42, y: -0.86, w: 0.24, h: 0.5, fill: vertical(-0.86, -0.36, [C.stone, C.darkStone]), stroke: C.ink, width: 0.025 },
    ...puffs(0.54, -0.84, 2),
    ...gable(-0.92, 0.92, -0.18, -0.92),
    ...logWall(-0.86, -0.16, 1.72, 0.9, 6),
    ...stoneBase(-0.96, 0.72, 1.92, 0.24),
    ...door(-0.16, 0.28, 0.32, 0.46),
    ...pawSign(0, 0.08, 0.14),
    ...windowLit(-0.66, 0.1, 0.3, 0.3),
    ...windowLit(0.36, 0.1, 0.3, 0.3),
    ...pennant(-0.7, -0.24, 0.44),
  ];
}

export const lodge = b.building({
  name: 'Lodge',
  desc: 'Timber headquarters. Trains Hardhats and stores what they gather.',
  role: 'townhall', footprint: 'large', hp: 1500, armor: 1, trains: ['hardhat'],
  art: side({
    parts: lodgeArt(),
    anim: { idle: [...idleSmoke, sway('flag', 2.4, 10), pulse('windows', 3, 0.7)], attack: [...busySmoke, sway('flag', 1, 14), pulse('windows', 1, 0.7)] },
  }),
  sound: { ready: S.horn, death: S.crash },
});

function fortressArt(): Shape[] {
  return [
    { part: 'cannon', shape: 'rect', x: -0.1, y: -0.84, w: 0.74, h: 0.18, round: 0.3, fill: vertical(-0.84, -0.66, FUR.iron), stroke: C.ink, width: 0.03 },
    { part: 'cannon', shape: 'rect', x: 0.58, y: -0.88, w: 0.12, h: 0.26, round: 0.3, fill: C.iron, stroke: C.ink, width: 0.02 },
    { part: 'cannon', shape: 'line', from: pt(0.0, -0.75), to: pt(0.56, -0.75), stroke: C.brass, width: 0.025 },
    { shape: 'curve', start: pt(-0.46, -0.52), closed: true, fill: shade(-0.1, -0.8, 0.5, FUR.steel), stroke: C.ink, width: 0.03,
      segments: [{ cp1: pt(-0.42, -0.94), cp2: pt(0.3, -0.96), to: pt(0.34, -0.52) }] },
    ...rivets([[-0.3, -0.62], [-0.06, -0.76], [0.18, -0.62]], 0.03),
    ...stoneBase(-0.92, -0.56, 1.84, 0.22),
    ...[-0.86, -0.46, -0.06, 0.34, 0.7].map((x): Shape => ({ shape: 'rect', x, y: -0.68, w: 0.18, h: 0.14, fill: C.stone, stroke: C.ink, width: 0.02 })),
    ...logWall(-0.86, -0.34, 1.72, 1.06, 6),
    { shape: 'rect', x: -0.9, y: -0.36, w: 0.14, h: 1.1, fill: vertical(-0.36, 0.74, [C.stone, C.darkStone]), stroke: C.ink, width: 0.02 },
    { shape: 'rect', x: 0.76, y: -0.36, w: 0.14, h: 1.1, fill: vertical(-0.36, 0.74, [C.stone, C.darkStone]), stroke: C.ink, width: 0.02 },
    ...stoneBase(-0.96, 0.72, 1.92, 0.24),
    ...door(-0.18, 0.26, 0.36, 0.48),
    ...pawSign(0, 0.0, 0.16),
    ...windowLit(-0.62, -0.06, 0.24, 0.3),
    ...windowLit(0.38, -0.06, 0.24, 0.3),
    ...burst(0.76, -0.75, 0.5),
  ];
}

export const fortress = b.building({
  name: 'Fortress Lodge',
  desc: 'The Lodge armored in stone with a boulder cannon on the roof. Still trains Hardhats and takes resources.',
  role: 'defense', upgradeOf: 'lodge', requires: ['workshop'], footprint: 'large', hp: 1500, armor: 3, gas: 'low',
  weapons: [{ name: 'Roof Cannon', damage: 40, cooldown: 2, range: 6, targets: 'ground', splash: { radius: 1.25, falloff: 'linear' }, projectile: { speed: 16, look: 'shell' } }],
  art: side({
    parts: fortressArt(),
    anim: {
      idle: [pulse('windows', 3, 0.7), hide('flash')],
      attack: [recoil('cannon', 2, 0.12), flash('flash', 2), pulse('windows', 1, 0.7)],
    },
  }),
  sound: { attack: S.mortar, ready: S.horn, death: S.crash },
});

// --- economy ------------------------------------------------------------------------

export const cellar = b.building({
  name: 'Honey Cellar',
  desc: 'A root cellar stocked with honey pots. Feeds 8 more supply.',
  role: 'supply', footprint: 'small', hp: 400, armor: 1,
  art: side({
    parts: [
      { shape: 'curve', start: pt(-0.96, 0.9), closed: true, fill: shade(-0.2, -0.3, 1.1, [C.moss, '#3f6424']), stroke: C.ink, width: 0.03,
        segments: [{ cp1: pt(-0.96, -0.6), cp2: pt(0.96, -0.6), to: pt(0.96, 0.9) }] },
      ...[[-0.5, -0.1], [0.3, -0.24], [0.62, 0.2]].map(([x, y]): Shape => ({ shape: 'ellipse', x: x!, y: y!, rx: 0.1, ry: 0.05, fill: C.leaf })),
      { shape: 'circle', x: 0.0, y: 0.44, r: 0.42, fill: shade(0, 0.44, 0.42, [C.stone, C.darkStone]), stroke: C.ink, width: 0.025 },
      { shape: 'circle', x: 0.0, y: 0.48, r: 0.32, fill: vertical(0.16, 0.8, FUR.team), stroke: C.ink, width: 0.025 },
      { shape: 'line', from: pt(-0.3, 0.48), to: pt(0.3, 0.48), stroke: 'team-dark', width: 0.02 },
      { shape: 'circle', x: 0.18, y: 0.5, r: 0.04, fill: C.brass },
      ...[[-0.78, 0.66], [-0.6, 0.72], [0.66, 0.7]].map(([x, y]): Shape => ({ shape: 'ellipse', x: x!, y: y!, rx: 0.12, ry: 0.15, fill: shade(x!, y!, 0.15, [C.honey, C.darkBrass]), stroke: C.ink, width: 0.02 })),
      ...[[-0.78, 0.5], [-0.6, 0.56], [0.66, 0.54]].map(([x, y]): Shape => ({ shape: 'rect', x: x! - 0.08, y: y!, w: 0.16, h: 0.06, fill: C.canvas, stroke: C.ink, width: 0.012 })),
      { shape: 'rect', x: 0.4, y: -0.66, w: 0.1, h: 0.3, fill: C.darkWood, stroke: C.ink, width: 0.015 },
      ...puffs(0.45, -0.68, 1),
    ],
    anim: { idle: steam(1, 2.4) },
  }),
  sound: { ready: S.whack, death: S.crash },
});

export const sapTap = b.building({
  name: 'Sap Tap',
  desc: 'A pump rig that draws amber gas sap from a vent.',
  role: 'gas', footprint: 'medium', hp: 500, armor: 1,
  art: side({
    parts: [
      ...stoneBase(-0.92, 0.66, 1.84, 0.28),
      ...[[-0.7, 0.66, -0.4, -0.7], [0.1, 0.66, -0.2, -0.7]].map(([x0, y0, x1, y1]): Shape => ({ shape: 'line', from: pt(x0!, y0!), to: pt(x1!, y1!), stroke: C.darkWood, width: 0.07 })),
      { shape: 'line', from: pt(-0.6, 0.0), to: pt(0.0, 0.0), stroke: C.darkWood, width: 0.05 },
      ...gear(-0.3, -0.72, 0.22, 6, 'gear'),
      { shape: 'rect', x: 0.2, y: -0.46, w: 0.66, h: 1.12, round: 0.3, fill: vertical(-0.46, 0.66, FUR.copper), stroke: C.ink, width: 0.03 },
      ...[-0.2, 0.2].map((y): Shape => ({ shape: 'line', from: pt(0.22, y), to: pt(0.84, y), stroke: C.darkCopper, width: 0.04 })),
      ...rivets([[0.3, -0.2], [0.76, -0.2], [0.3, 0.2], [0.76, 0.2]]),
      { shape: 'rect', x: 0.36, y: -0.06, w: 0.34, h: 0.14, round: 0.3, fill: 'team', stroke: C.ink, width: 0.015 },
      { shape: 'line', from: pt(-0.3, -0.5), to: pt(-0.3, 0.5), stroke: C.iron, width: 0.06 },
      { shape: 'line', from: pt(-0.3, 0.5), to: pt(0.2, 0.5), stroke: C.iron, width: 0.06 },
      { part: 'drip', shape: 'curve', start: pt(-0.36, 0.52), closed: true, fill: C.honey, stroke: C.darkBrass, width: 0.012,
        segments: [{ cp1: pt(-0.3, 0.6), to: pt(-0.3, 0.66) }, { cp1: pt(-0.42, 0.6), to: pt(-0.36, 0.52) }] },
      ...puffs(0.53, -0.5, 2),
    ],
    anim: {
      idle: [spin('gear', 3), bob('drip', 1.4, 0.06), ...idleSmoke],
      attack: [spin('gear', 1), bob('drip', 0.6, 0.08), ...busySmoke],
    },
  }),
  sound: { ready: S.steam, death: S.crash },
});

// --- production ---------------------------------------------------------------------

function denArt(): Shape[] {
  return [
    ...gable(-0.9, 0.62, -0.3, -0.96),
    ...logWall(-0.86, -0.28, 1.44, 1.0, 6),
    ...stoneBase(-0.94, 0.7, 1.6, 0.24),
    ...door(-0.42, 0.22, 0.38, 0.5),
    ...windowLit(0.12, 0.02, 0.32, 0.28),
    { shape: 'line', from: pt(-0.36, -0.42), to: pt(0.06, -0.1), stroke: C.darkWood, width: 0.06 },
    { shape: 'line', from: pt(0.06, -0.42), to: pt(-0.36, -0.1), stroke: C.darkWood, width: 0.06 },
    { shape: 'poly', points: [pt(-0.4, -0.48), pt(-0.26, -0.5), pt(-0.28, -0.36)], fill: C.steel, stroke: C.ink, width: 0.015 },
    { shape: 'poly', points: [pt(0.1, -0.48), pt(-0.04, -0.5), pt(-0.02, -0.36)], fill: C.steel, stroke: C.ink, width: 0.015 },
    { shape: 'line', from: pt(0.74, 0.94), to: pt(0.74, 0.2), stroke: C.darkWood, width: 0.06 },
    { part: 'dummy', shape: 'line', from: pt(0.58, 0.3), to: pt(0.9, 0.3), stroke: C.darkWood, width: 0.05 },
    { part: 'dummy', shape: 'ellipse', x: 0.74, y: 0.36, rx: 0.12, ry: 0.18, fill: shade(0.74, 0.36, 0.18, [C.flame, C.darkBrass]), stroke: C.ink, width: 0.02 },
    { part: 'dummy', shape: 'circle', x: 0.74, y: 0.1, r: 0.1, fill: shade(0.74, 0.1, 0.1, [C.flame, C.darkBrass]), stroke: C.ink, width: 0.02 },
    { part: 'dummy', shape: 'circle', x: 0.74, y: 0.36, r: 0.05, fill: 'team', stroke: C.ink, width: 0.012 },
    ...pennant(-0.86, -0.3, 0.5),
  ];
}

export const den = b.building({
  name: 'Den',
  desc: 'Log barracks. Trains Slingers, Timberjacks, Prowlers, Bruins, Shamans and Shades.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1, requires: ['cellar'],
  trains: ['slinger', 'timberjack', 'prowler', 'bruin', 'shaman', 'shade'],
  art: side({
    parts: denArt(),
    anim: { idle: [sway('flag', 2.4, 10), pulse('windows', 3, 0.7)], attack: [sway('flag', 1, 14), sway('dummy', 0.5, 12), pulse('windows', 1, 0.7)] },
  }),
  sound: { ready: S.drum, death: S.crash },
});

function foundryArt(): Shape[] {
  return [
    { shape: 'rect', x: -0.78, y: -0.86, w: 0.18, h: 0.5, fill: vertical(-0.86, -0.36, FUR.iron), stroke: C.ink, width: 0.02 },
    { shape: 'rect', x: -0.46, y: -0.8, w: 0.18, h: 0.42, fill: vertical(-0.8, -0.38, FUR.iron), stroke: C.ink, width: 0.02 },
    ...puffs(-0.69, -0.84, 2),
    ...puffs(-0.37, -0.78, 2, 'smoke'),
    { shape: 'poly', points: [pt(-0.98, -0.36), pt(-0.6, -0.56), pt(0.98, -0.56), pt(0.98, -0.36)], fill: vertical(-0.56, -0.36, FUR.team), stroke: C.ink, width: 0.03 },
    { shape: 'rect', x: -0.94, y: -0.38, w: 1.88, h: 1.12, fill: vertical(-0.38, 0.74, ['#c4664a', '#7a3424']), stroke: C.ink, width: 0.03 },
    ...[-0.1, 0.18, 0.46].map((y): Shape => ({ shape: 'line', from: pt(-0.92, y), to: pt(0.92, y), stroke: '#00000028', width: 0.015 })),
    { shape: 'rect', x: -0.2, y: 0.0, w: 0.92, h: 0.74, fill: vertical(0, 0.74, FUR.iron), stroke: C.ink, width: 0.03 },
    ...[0.03, 0.26, 0.49].map((x): Shape => ({ shape: 'line', from: pt(x, 0.02), to: pt(x, 0.72), stroke: '#00000040', width: 0.02 })),
    glow(0.26, 0.5, 0.5, '#ff8a3a', 'forge'),
    { shape: 'rect', x: -0.18, y: -0.02, w: 0.88, h: 0.06, fill: 'team-dark' },
    ...gear(-0.58, 0.12, 0.26, 6, 'gear'),
    ...gear(-0.36, 0.42, 0.14, 4, 'gear2', shade(-0.36, 0.42, 0.14, FUR.steel)),
    ...stoneBase(-0.96, 0.72, 1.92, 0.24),
  ];
}

export const foundry = b.building({
  name: 'Foundry',
  desc: 'Brick machine works. Builds Firecarts, Snaptraps, Siege Crawlers, Harpooners and the Iron Kodiak.',
  role: 'production', footprint: 'large', hp: 1250, armor: 1, requires: ['den'],
  trains: ['firecart', 'snaptrap', 'crawler', 'harpooner', 'iron-kodiak'],
  art: side({
    parts: foundryArt(),
    anim: {
      idle: [spin('gear', 6), spin('gear2', 3.4), pulse('forge', 2.4, 0.3), ...steam(2, 1.8), ...steam(2, 2.2, [-0.2, -0.5], 'smoke')],
      attack: [spin('gear', 1.6), spin('gear2', 0.9), pulse('forge', 0.5, 0.5), ...steam(2, 0.7), ...steam(2, 0.9, [-0.2, -0.5], 'smoke')],
    },
  }),
  sound: { ready: S.clank, death: S.crash },
});

function aerieArt(): Shape[] {
  return [
    { part: 'balloon', shape: 'line', from: pt(0.62, -0.5), to: pt(0.72, -0.1), stroke: C.darkWood, width: 0.015 },
    { part: 'balloon', shape: 'circle', x: 0.6, y: -0.72, r: 0.24, fill: shade(0.6, -0.72, 0.24, FUR.team), stroke: C.ink, width: 0.025 },
    { part: 'balloon', shape: 'line', from: pt(0.6, -0.96), to: pt(0.6, -0.48), stroke: C.canvas, width: 0.03 },
    ...[[-0.7, 0.94, -0.46, -0.5], [-0.06, 0.94, -0.3, -0.5], [0.34, 0.94, 0.56, 0.06], [0.98, 0.94, 0.76, 0.06]].map(([x0, y0, x1, y1]): Shape => ({ shape: 'line', from: pt(x0!, y0!), to: pt(x1!, y1!), stroke: C.darkWood, width: 0.07 })),
    ...[0.5, 0.06].map((y): Shape => ({ shape: 'line', from: pt(-0.64, y), to: pt(-0.1, y), stroke: C.darkWood, width: 0.04 })),
    { shape: 'rect', x: 0.3, y: 0.04, w: 0.7, h: 0.1, fill: planksFill(0.04, 0.14), stroke: C.ink, width: 0.02 },
    { shape: 'rect', x: -0.98, y: -0.56, w: 0.98, h: 0.12, fill: planksFill(-0.56, -0.44), stroke: C.ink, width: 0.025 },
    { shape: 'poly', points: [pt(-0.9, -0.56), pt(-0.5, -0.9), pt(-0.1, -0.56)], fill: vertical(-0.9, -0.56, FUR.team), stroke: C.ink, width: 0.025 },
    { shape: 'line', from: pt(-0.04, -0.56), to: pt(-0.04, -0.96), stroke: C.iron, width: 0.03 },
    { part: 'sock', shape: 'poly', points: [pt(-0.04, -0.96), pt(0.36, -0.92), pt(0.36, -0.84), pt(-0.04, -0.82)], fill: 'team', stroke: C.ink, width: 0.015 },
    { part: 'sock', shape: 'line', from: pt(0.14, -0.94), to: pt(0.14, -0.83), stroke: C.white, width: 0.04 },
    ...windowLit(-0.62, -0.38, 0.22, 0.18),
    { shape: 'rect', x: -0.72, y: 0.6, w: 0.7, h: 0.36, fill: planksFill(0.6, 0.96), stroke: C.ink, width: 0.025 },
    ...door(-0.5, 0.66, 0.26, 0.3),
    ...rivets([[0.36, 0.09], [0.94, 0.09]]),
  ];
}
function planksFill(y0: number, y1: number) {
  return vertical(y0, y1, FUR.wood);
}

export const aerie = b.building({
  name: 'Aerie',
  desc: 'A launch tower with a mooring mast. Builds Ambulloons, Flapjacks, Nightgliders, Lookouts and Ursa Major.',
  role: 'production', footprint: 'large', hp: 1300, armor: 1, requires: ['foundry'],
  trains: ['ambulloon', 'flapjack', 'nightglider', 'lookout', 'ursa-major'],
  art: side({
    parts: aerieArt(),
    anim: { idle: [sway('sock', 2, 8), bob('balloon', 2.6, 0.05), pulse('windows', 3, 0.7)], attack: [sway('sock', 0.8, 14), bob('balloon', 1.2, 0.08), pulse('windows', 1, 0.7)] },
  }),
  sound: { ready: S.prop, death: S.crash },
});

// --- tech & research ----------------------------------------------------------------

export const workshop = b.building({
  name: 'Workshop',
  desc: 'Tinkers improve gear: Honey Rush and Thick Hide for Slingers.',
  role: 'research', footprint: 'medium', hp: 850, armor: 1, requires: ['lodge'],
  art: side({
    parts: [
      { shape: 'poly', points: [pt(-0.94, -0.2), pt(-0.94, -0.56), pt(-0.32, -0.2), pt(-0.32, -0.56), pt(0.3, -0.2), pt(0.3, -0.56), pt(0.94, -0.2)], fill: vertical(-0.56, -0.2, FUR.team), stroke: C.ink, width: 0.03 },
      ...logWall(-0.88, -0.2, 1.76, 0.92, 5),
      ...stoneBase(-0.94, 0.7, 1.88, 0.24),
      { shape: 'rect', x: -0.3, y: 0.12, w: 0.9, h: 0.6, fill: C.darkWood, stroke: C.ink, width: 0.025 },
      { shape: 'rect', x: -0.24, y: 0.44, w: 0.78, h: 0.08, fill: C.plank, stroke: C.ink, width: 0.015 },
      { part: 'saw', shape: 'circle', x: 0.36, y: 0.32, r: 0.12, fill: shade(0.36, 0.32, 0.12, FUR.steel), stroke: C.ink, width: 0.015 },
      { shape: 'rect', x: -0.12, y: 0.24, w: 0.06, h: 0.2, fill: C.wood },
      { shape: 'rect', x: -0.17, y: 0.2, w: 0.16, h: 0.06, fill: C.iron },
      ...gear(-0.62, 0.12, 0.2, 6, 'gear'),
      { shape: 'rect', x: 0.62, y: -0.76, w: 0.12, h: 0.32, fill: vertical(-0.76, -0.44, FUR.iron), stroke: C.ink, width: 0.02 },
      ...puffs(0.68, -0.78, 2),
    ],
    anim: { idle: [spin('gear', 5), ...idleSmoke], attack: [spin('gear', 1.2), spin('saw', 0.3), ...busySmoke] },
  }),
  sound: { ready: S.clank, death: S.crash },
});

export const armory = b.building({
  name: 'Armory',
  desc: 'Stone smithy. Unlocks tier 2 and plates the Siege Crawler.',
  role: 'tech', techLevel: 2, footprint: 'medium', hp: 1000, armor: 1, requires: ['den'],
  art: side({
    parts: [
      { shape: 'rect', x: 0.5, y: -0.86, w: 0.22, h: 0.4, fill: vertical(-0.86, -0.46, [C.stone, C.darkStone]), stroke: C.ink, width: 0.02 },
      ...puffs(0.61, -0.84, 2),
      { shape: 'poly', points: [pt(-0.96, -0.3), pt(-0.7, -0.66), pt(0.96, -0.66), pt(0.96, -0.3)], fill: vertical(-0.66, -0.3, FUR.team), stroke: C.ink, width: 0.03 },
      { shape: 'rect', x: -0.9, y: -0.32, w: 1.8, h: 1.06, fill: vertical(-0.32, 0.74, [C.stone, C.darkStone]), stroke: C.ink, width: 0.03 },
      ...[-0.06, 0.24, 0.5].map((y): Shape => ({ shape: 'line', from: pt(-0.88, y), to: pt(0.88, y), stroke: '#00000030', width: 0.015 })),
      { shape: 'curve', start: pt(0.0, 0.74), closed: true, fill: '#2a1a10', stroke: C.ink, width: 0.025, segments: [{ cp1: pt(0.0, 0.04), to: pt(0.36, 0.04) }, { cp1: pt(0.72, 0.04), to: pt(0.72, 0.74) }] },
      glow(0.36, 0.5, 0.36, '#ff8a3a', 'forge'),
      { shape: 'poly', points: [pt(0.14, 0.62), pt(0.58, 0.62), pt(0.5, 0.7), pt(0.22, 0.7)], fill: C.iron, stroke: C.ink, width: 0.015 },
      { shape: 'line', from: pt(-0.7, -0.14), to: pt(-0.18, 0.38), stroke: C.darkWood, width: 0.06 },
      { shape: 'line', from: pt(-0.18, -0.14), to: pt(-0.7, 0.38), stroke: C.darkWood, width: 0.06 },
      { shape: 'rect', x: -0.8, y: -0.22, w: 0.22, h: 0.14, round: 0.2, fill: C.iron, stroke: C.ink, width: 0.015 },
      { shape: 'poly', points: [pt(-0.26, -0.22), pt(-0.08, -0.2), pt(-0.12, -0.04)], fill: C.steel, stroke: C.ink, width: 0.015 },
      ...pawSign(-0.44, 0.12, 0.13),
      ...stoneBase(-0.96, 0.72, 1.92, 0.24),
    ],
    anim: { idle: [pulse('forge', 2.2, 0.4), ...idleSmoke], attack: [pulse('forge', 0.4, 0.5), ...busySmoke] },
  }),
  sound: { ready: S.clank, death: S.crash },
});

export const observatory = b.building({
  name: 'Observatory',
  desc: 'Star-gazers\' tower. Unlocks tier 3 and charts the Big Dipper.',
  role: 'tech', techLevel: 3, footprint: 'medium', hp: 1100, armor: 1, requires: ['armory'],
  art: side({
    parts: [
      ...[[-0.8, -0.86, 0.05], [0.7, -0.92, 0.06], [0.86, -0.4, 0.04]].map(([x, y, r]): Shape => ({ part: 'stars', shape: 'circle', x: x!, y: y!, r: r!, fill: C.flame })),
      { part: 'scope', shape: 'poly', points: [pt(0.02, -0.5), pt(0.66, -0.98), pt(0.76, -0.86), pt(0.12, -0.38)], fill: shade(0.4, -0.7, 0.4, FUR.brass), stroke: C.ink, width: 0.025 },
      { part: 'scope', shape: 'circle', x: 0.71, y: -0.92, r: 0.07, fill: C.glass, stroke: C.darkBrass, width: 0.015 },
      { shape: 'curve', start: pt(-0.62, -0.3), closed: true, fill: shade(-0.15, -0.6, 0.6, FUR.steel), stroke: C.ink, width: 0.03,
        segments: [{ cp1: pt(-0.6, -0.96), cp2: pt(0.42, -0.96), to: pt(0.44, -0.3) }] },
      { shape: 'line', from: pt(-0.1, -0.9), to: pt(-0.1, -0.3), stroke: C.darkSteel, width: 0.05 },
      { shape: 'rect', x: -0.7, y: -0.32, w: 1.22, h: 0.08, fill: 'team', stroke: C.ink, width: 0.02 },
      { shape: 'rect', x: -0.64, y: -0.26, w: 1.1, h: 1.0, fill: vertical(-0.26, 0.74, [C.stone, C.darkStone]), stroke: C.ink, width: 0.03 },
      ...[0.04, 0.34].map((y): Shape => ({ shape: 'line', from: pt(-0.62, y), to: pt(0.44, y), stroke: '#00000030', width: 0.015 })),
      ...windowLit(-0.24, -0.12, 0.24, 0.34),
      ...door(-0.26, 0.38, 0.3, 0.36),
      ...logWall(0.48, 0.2, 0.46, 0.54, 3),
      { shape: 'poly', points: [pt(0.44, 0.22), pt(0.98, 0.22), pt(0.98, 0.1)], fill: 'team-dark', stroke: C.ink, width: 0.02 },
      ...stoneBase(-0.96, 0.72, 1.92, 0.24),
    ],
    anim: { idle: [pulse('stars', 1.6, 0.2), sway('scope', 8, 4), pulse('windows', 3, 0.7)], attack: [pulse('stars', 0.6, 0.2), sway('scope', 3, 6), pulse('windows', 1, 0.7)] },
  }),
  sound: { ready: S.chime, death: S.crash },
});

// --- defense ------------------------------------------------------------------------

export const stockade = b.building({
  name: 'Stockade',
  desc: 'A log fort for 4 bears: they fire out with +1 range and cannot be hit while inside.',
  role: 'defense', footprint: 'medium', hp: 600, armor: 1, requires: ['den'], cargo: 4,
  art: side({
    parts: [
      ...Array.from({ length: 9 }, (_, i): Shape => {
        const x = -0.9 + i * 0.225;
        return { shape: 'poly', points: [pt(x - 0.1, 0.9), pt(x - 0.1, -0.24 - (i % 2) * 0.08), pt(x, -0.4 - (i % 2) * 0.08), pt(x + 0.1, -0.24 - (i % 2) * 0.08), pt(x + 0.1, 0.9)], fill: vertical(-0.4, 0.9, FUR.wood), stroke: C.ink, width: 0.02 };
      }),
      { shape: 'rect', x: -0.98, y: -0.04, w: 1.96, h: 0.08, fill: C.darkWood },
      { shape: 'rect', x: -0.98, y: 0.5, w: 1.96, h: 0.08, fill: C.darkWood },
      ...[-0.56, 0.0, 0.56].map((x): Shape => ({ shape: 'rect', x: x - 0.12, y: 0.14, w: 0.24, h: 0.08, round: 0.4, fill: '#1a100a' })),
      ...[-0.56, 0.0, 0.56].map((x): Shape => ({ part: 'muzzles', shape: 'circle', x, y: 0.18, r: 0.07, fill: C.flame })),
      ...stoneBase(-0.98, 0.72, 1.96, 0.22),
      ...pennant(0.0, -0.36, 0.5),
    ],
    anim: { idle: [sway('flag', 2.4, 10), hide('muzzles')], attack: [sway('flag', 1, 14), flash('muzzles', 0.6)] },
  }),
  sound: { ready: S.whack, death: S.crash },
});

export const hiveTower = b.building({
  name: 'Hive Tower',
  desc: 'A beehive on a lookout pole. Its bees sting air units and spot cloaked ones.',
  role: 'defense', footprint: 'small', hp: 400, armor: 1, requires: ['workshop'], detector: true,
  weapons: [{ name: 'Stinger Volley', damage: 12, hits: 2, cooldown: 0.86, range: 7, targets: 'air', projectile: { speed: 18, look: 'spike' } }],
  art: side({
    parts: [
      ...[[-0.5, 0.94, -0.12, -0.1], [0.5, 0.94, 0.12, -0.1]].map(([x0, y0, x1, y1]): Shape => ({ shape: 'line', from: pt(x0!, y0!), to: pt(x1!, y1!), stroke: C.darkWood, width: 0.08 })),
      { shape: 'line', from: pt(-0.36, 0.5), to: pt(0.36, 0.5), stroke: C.darkWood, width: 0.05 },
      { shape: 'line', from: pt(-0.26, 0.2), to: pt(0.26, 0.2), stroke: C.darkWood, width: 0.05 },
      { shape: 'rect', x: -0.5, y: -0.16, w: 1.0, h: 0.1, fill: vertical(-0.16, -0.06, FUR.wood), stroke: C.ink, width: 0.02 },
      { part: 'hive', shape: 'curve', start: pt(-0.42, -0.14), closed: true, fill: shade(-0.1, -0.6, 0.5, [C.honey, C.darkBrass]), stroke: C.ink, width: 0.03,
        segments: [{ cp1: pt(-0.5, -0.9), cp2: pt(0.5, -0.9), to: pt(0.42, -0.14) }] },
      ...[-0.34, -0.52].map((y): Shape => ({ part: 'hive', shape: 'line', from: pt(-0.4, y), to: pt(0.4, y), stroke: C.darkBrass, width: 0.025 })),
      { part: 'hive', shape: 'rect', x: -0.36, y: -0.48, w: 0.72, h: 0.06, fill: 'team' },
      { part: 'hive', shape: 'ellipse', x: 0.12, y: -0.24, rx: 0.08, ry: 0.06, fill: C.ink },
      glow(0.0, -0.8, 0.16, C.glass, 'eye'),
      { part: 'eye', shape: 'circle', x: 0.0, y: -0.8, r: 0.06, fill: C.glass, stroke: C.darkBrass, width: 0.02 },
      ...[[0.5, -0.5], [-0.56, -0.3], [0.3, -0.92]].flatMap(([x, y], i): Shape[] => [
        { part: `bee${i}`, shape: 'ellipse', x: x!, y: y!, rx: 0.05, ry: 0.035, fill: C.honey, stroke: C.ink, width: 0.012 },
        { part: `bee${i}`, shape: 'ellipse', x: x! - 0.01, y: y! - 0.04, rx: 0.04, ry: 0.025, fill: '#ffffffb0' },
      ]),
    ],
    anim: {
      idle: [pulse('eye', 1.6, 0.4), bob('bee0', 0.6, 0.12), bob('bee1', 0.7, -0.1), bob('bee2', 0.5, 0.1)],
      attack: [throb('hive', 0.43, 1.06), pulse('eye', 0.4, 0.4), bob('bee0', 0.3, 0.16), bob('bee1', 0.3, -0.14), bob('bee2', 0.3, 0.14)],
    },
  }),
  sound: { attack: S.sting, ready: S.buzz, death: S.crash },
});
