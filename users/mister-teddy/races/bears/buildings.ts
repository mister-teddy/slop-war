// Timber-country structures: log lodges with team-coloured roofs, steam works and gun towers.
// Footprints span -1..1; a working production building puffs harder and spins its gears.
import { linearGradient, radialGradient, type Paint, type PaintColor, type Shape, type Track } from '@slopwar/api';
import { b } from './ids.ts';
import {
  C, FUR, S, bearHead, blink, bob, brass, breathe, flash, gear, glow, hide, metal, muzzle, planks, pulse, puffs, recoil, rivets, spin, steam,
  sway, teamShade,
} from './art.ts';

/** A log-walled yard: plank floor inside a ring of logs with sawn ends at the corners. */
function logBase(e = 0.96): Shape[] {
  const out: Shape[] = [
    { shape: 'rect', x: -e, y: -e, w: e * 2, h: e * 2, round: 0.12, fill: linearGradient([-e, -e], [e, e], [C.wood, C.darkWood]), stroke: C.ink, width: 0.04 },
    { shape: 'rect', x: -e + 0.12, y: -e + 0.12, w: e * 2 - 0.24, h: e * 2 - 0.24, round: 0.06, fill: planks(-e, -e, e * 2, e * 2) },
  ];
  for (let i = 1; i < 6; i++) {
    const y = -e + 0.12 + (i * (e * 2 - 0.24)) / 6;
    out.push({ shape: 'line', from: [-e + 0.12, y], to: [e - 0.12, y], stroke: '#00000022', width: 0.02 });
  }
  for (const [x, y] of [[-e, -e], [e, -e], [-e, e], [e, e]] as const) {
    out.push(
      { shape: 'circle', x: x * 0.88, y: y * 0.88, r: 0.11, fill: radialGradient(x * 0.88, y * 0.88, 0.11, [C.plank, C.wood]), stroke: C.darkWood, width: 0.025 },
      { shape: 'circle', x: x * 0.88, y: y * 0.88, r: 0.05, stroke: C.darkWood, width: 0.015 },
    );
  }
  return out;
}

/** A gable roof seen from above, ridge along x: a lit top slope and a shaded bottom one, with shingle rows. */
function roof(x: number, y: number, w: number, h: number, part = 'roof', paint: readonly [PaintColor, PaintColor] = ['team-light', 'team-dark']): Shape[] {
  const out: Shape[] = [
    { part, shape: 'rect', x: x - 0.04, y: y - 0.04, w: w + 0.08, h: h + 0.08, round: 0.06, fill: '#00000040' },
    { part, shape: 'rect', x, y, w, h: h / 2, round: 0.04, fill: linearGradient([x, y], [x, y + h / 2], [paint[0], 'team']), stroke: C.ink, width: 0.03 },
    { part, shape: 'rect', x, y: y + h / 2, w, h: h / 2, round: 0.04, fill: linearGradient([x, y + h / 2], [x, y + h], ['team', paint[1]]), stroke: C.ink, width: 0.03 },
  ];
  for (let i = 1; i < 4; i++) {
    out.push(
      { part, shape: 'line', from: [x + 0.03, y + (i * h) / 8], to: [x + w - 0.03, y + (i * h) / 8], stroke: '#00000030', width: 0.02 },
      { part, shape: 'line', from: [x + 0.03, y + h / 2 + (i * h) / 8], to: [x + w - 0.03, y + h / 2 + (i * h) / 8], stroke: '#00000040', width: 0.02 },
    );
  }
  out.push({ part, shape: 'line', from: [x, y + h / 2], to: [x + w, y + h / 2], stroke: C.darkWood, width: 0.07 });
  return out;
}

/** A stone chimney with smoke puffs `${prefix}0..2`. */
const chimney = (x: number, y: number, prefix = 'steam'): Shape[] => [
  { shape: 'rect', x: x - 0.11, y: y - 0.11, w: 0.22, h: 0.22, round: 0.03, fill: linearGradient([x - 0.1, y - 0.1], [x + 0.1, y + 0.1], ['#9a948c', '#5a544c']), stroke: C.ink, width: 0.025 },
  { shape: 'rect', x: x - 0.07, y: y - 0.07, w: 0.14, h: 0.14, fill: '#1a1410' },
  ...puffs([[x, y, 0.1], [x, y, 0.13], [x, y, 0.09]], prefix),
];

/** A pole with a team pennant (part 'flag'). */
const banner = (x: number, y: number): Shape[] => [
  { shape: 'circle', x, y, r: 0.05, fill: brass(x, y, 0.05), stroke: C.ink, width: 0.015 },
  { part: 'flag', shape: 'poly', points: [[x, y - 0.03], [x - 0.45, y - 0.16], [x - 0.36, y], [x - 0.45, y + 0.16], [x, y + 0.03]], fill: 'team', stroke: C.ink, width: 0.02 },
  { part: 'flag', shape: 'circle', x: x - 0.17, y, r: 0.055, fill: C.honey },
];

const flutter = (period = 1.4): Track => ({ part: 'flag', period, keys: [{ t: 0, rotate: -6, scale: 1 }, { t: 0.5, rotate: 6, scale: 0.94 }, { t: 1, rotate: -6, scale: 1 }] });
const lantern = (x: number, y: number, part = 'lamp'): Shape[] => [
  glow(x, y, 0.2, '#ffc23a', part),
  { shape: 'circle', x, y, r: 0.05, fill: C.flame, stroke: C.darkBrass, width: 0.02 },
];

export const grandLodge = b.building({
  name: 'Grand Lodge', desc: 'Main base. Trains Hardhats and accepts resources.',
  role: 'townhall', footprint: 'large', hp: 1500, armor: 1, trains: ['hardhat'],
  art: {
    parts: [
      ...logBase(),
      { shape: 'rect', x: -0.8, y: 0.55, w: 1.6, h: 0.3, round: 0.04, fill: planks(-0.8, 0.55, 1.6, 0.3), stroke: C.darkWood, width: 0.03 },
      ...[-0.6, -0.2, 0.2, 0.6].map((x): Shape => ({ shape: 'circle', x, y: 0.82, r: 0.05, fill: C.darkWood })),
      ...roof(-0.82, -0.82, 1.64, 1.32),
      { shape: 'circle', x: 0, y: -0.16, r: 0.3, fill: brass(0, -0.16, 0.3), stroke: C.ink, width: 0.04 },
      { shape: 'circle', x: 0, y: -0.16, r: 0.22, fill: radialGradient(-0.05, -0.2, 0.25, ['#5a3a24', '#2a1a10']) },
      ...bearHead(-0.04, -0.16, 0.5, FUR.honey, 'none', 'crest'),
      ...chimney(-0.55, -0.55),
      ...lantern(-0.7, 0.7),
      ...banner(0.86, 0.38),
    ],
    anim: {
      idle: [...steam(3, 2.4, [-0.25, -0.35]), pulse('lamp', 2, 0.5), flutter(), bob('crest', 3, 0.01), blink('crest', 4.4)],
      attack: [...steam(3, 1, [-0.3, -0.4]), pulse('lamp', 0.8, 0.6), flutter(0.8), blink('crest', 4.4)],
    },
  },
  sound: { ready: S.horn, death: S.crash },
});

export const larder = b.building({
  name: 'Larder', desc: 'Stocked with salmon and honey. Provides supply.',
  role: 'supply', footprint: 'small', hp: 400, armor: 1,
  art: {
    parts: [
      ...logBase(),
      ...roof(-0.8, -0.8, 1.6, 0.9),
      { shape: 'line', from: [-0.7, 0.22], to: [0.7, 0.22], stroke: C.darkWood, width: 0.06 },
      ...[-0.45, 0, 0.45].flatMap((x, i): Shape[] => [
        { part: `fish${i}`, shape: 'ellipse', x, y: 0.42, rx: 0.1, ry: 0.2, fill: linearGradient([x - 0.1, 0.3], [x + 0.1, 0.55], ['#ff9a8a', '#c85a4a']), stroke: C.ink, width: 0.02 },
        { part: `fish${i}`, shape: 'poly', points: [[x, 0.58], [x - 0.08, 0.7], [x + 0.08, 0.7]], fill: '#c85a4a' },
      ]),
      glow(0.66, 0.66, 0.3, '#ffc23a', 'honey-glow'),
      { shape: 'circle', x: 0.66, y: 0.66, r: 0.2, fill: brass(0.66, 0.66, 0.2), stroke: C.ink, width: 0.03 },
      { shape: 'circle', x: 0.66, y: 0.66, r: 0.12, fill: C.honey },
      { shape: 'rect', x: -0.85, y: 0.5, w: 0.3, h: 0.3, round: 0.03, fill: planks(-0.85, 0.5, 0.3, 0.3), stroke: C.darkWood, width: 0.03 },
      { shape: 'line', from: [-0.85, 0.5], to: [-0.55, 0.8], stroke: C.darkWood, width: 0.03 },
    ],
    anim: { idle: [sway('fish0', 3, 6), sway('fish1', 2.6, -6), sway('fish2', 3.3, 5), pulse('honey-glow', 2.5, 0.4)] },
  },
  sound: { ready: S.clank },
});

export const refinery = b.building({
  name: 'Refinery', desc: 'Steam still built over a gas geyser so Hardhats can harvest gas.',
  role: 'gas', footprint: 'medium', hp: 500, armor: 1,
  art: {
    parts: [
      { shape: 'rect', x: -0.96, y: -0.96, w: 1.92, h: 1.92, round: 0.14, fill: linearGradient([-1, -1], [1, 1], ['#8a8f96', '#4a4f56']), stroke: C.ink, width: 0.04 },
      ...rivets([[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]], 0.05),
      { shape: 'line', from: [-0.3, -0.1], to: [0.55, -0.1], stroke: C.copper, width: 0.14 },
      { shape: 'line', from: [0.55, -0.1], to: [0.55, 0.6], stroke: C.copper, width: 0.14 },
      { part: 'tank', shape: 'circle', x: -0.32, y: 0.05, r: 0.55, fill: shade3(-0.32, 0.05, 0.55), stroke: C.ink, width: 0.04 },
      { part: 'tank', shape: 'circle', x: -0.32, y: 0.05, r: 0.36, fill: 'team', stroke: C.ink, width: 0.03 },
      ...rivets([[-0.32, -0.42], [-0.32, 0.52], [-0.79, 0.05], [0.15, 0.05]], 0.045, 'tank'),
      { shape: 'circle', x: 0.55, y: 0.62, r: 0.25, fill: brass(0.55, 0.62, 0.25), stroke: C.ink, width: 0.03 },
      { shape: 'circle', x: 0.6, y: -0.55, r: 0.22, fill: '#f4f1ea', stroke: C.brass, width: 0.05 },
      { part: 'needle', shape: 'line', from: [0.6, -0.55], to: [0.72, -0.66], stroke: '#d83d3d', width: 0.035 },
      ...puffs([[-0.32, 0.05, 0.16], [-0.32, 0.05, 0.2], [-0.32, 0.05, 0.14]]),
    ],
    anim: {
      idle: [breathe('tank', 1.6, 0.02), sway('needle', 1.2, 25), ...steam(3, 1.6, [0.2, -0.5])],
      attack: [breathe('tank', 0.6, 0.03), sway('needle', 0.4, 45), ...steam(3, 0.7, [0.3, -0.6])],
    },
  },
  sound: { ready: S.steam },
});

function shade3(x: number, y: number, r: number): Paint {
  return radialGradient(x - r * 0.35, y - r * 0.35, r * 1.35, [C.copper, '#7a3a18']);
}

export const bunkhouse = b.building({
  name: 'Bunkhouse', desc: 'Barracks for the clan. Trains Rangers, Lumberjacks, Honey Medics, Beekeepers, Mossbacks, Grizzlies and Spirit Bears.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1, requires: ['larder'],
  trains: ['ranger', 'lumberjack', 'honey-medic', 'beekeeper', 'mossback', 'grizzly', 'spirit-bear'],
  art: {
    parts: [
      ...logBase(),
      ...roof(-0.82, -0.82, 1.64, 1.2),
      ...[-0.5, 0, 0.5].flatMap((x): Shape[] => [
        { shape: 'rect', x: x - 0.12, y: -0.36, w: 0.24, h: 0.2, round: 0.03, fill: C.flame, stroke: C.darkWood, width: 0.04 },
        { shape: 'line', from: [x, -0.36], to: [x, -0.16], stroke: C.darkWood, width: 0.03 },
      ]),
      { shape: 'rect', x: -0.25, y: 0.42, w: 0.5, h: 0.45, round: 0.04, fill: planks(-0.25, 0.42, 0.5, 0.45), stroke: C.darkWood, width: 0.03 },
      { shape: 'line', from: [-0.15, 0.56], to: [0.15, 0.56], stroke: C.darkWood, width: 0.06 },
      { shape: 'line', from: [-0.15, 0.72], to: [0.15, 0.72], stroke: C.darkWood, width: 0.06 },
      ...chimney(-0.6, 0.15),
      ...banner(0.86, 0.6),
      ...lantern(0.55, 0.62),
    ],
    anim: {
      idle: [...steam(3, 2.2, [-0.2, -0.4]), flutter(), pulse('lamp', 2, 0.5)],
      attack: [...steam(3, 0.9, [-0.25, -0.5]), flutter(0.7), pulse('lamp', 0.6, 0.5)],
    },
  },
  sound: { ready: S.whistle },
});

export const steamworks = b.building({
  name: 'Steamworks', desc: 'Builds steam bikes, sappers, Kodiaks, Trackers and the Thunderpaw.',
  role: 'production', footprint: 'large', hp: 1250, armor: 1, requires: ['bunkhouse'],
  trains: ['blaze-rider', 'sapper', 'kodiak', 'tracker', 'thunderpaw'],
  art: {
    parts: [
      { shape: 'rect', x: -0.96, y: -0.96, w: 1.92, h: 1.92, round: 0.1, fill: linearGradient([-1, -1], [1, 1], ['#7a7f86', '#3a3f46']), stroke: C.ink, width: 0.04 },
      ...[-0.85, -0.45, -0.05].flatMap((y): Shape[] => [
        { shape: 'rect', x: -0.85, y, w: 1.15, h: 0.2, fill: linearGradient([0, y], [0, y + 0.2], ['team-light', 'team']), stroke: C.ink, width: 0.025 },
        { shape: 'rect', x: -0.85, y: y + 0.2, w: 1.15, h: 0.18, fill: linearGradient([0, y + 0.2], [0, y + 0.38], [C.glass, '#4a8aa8']), stroke: C.ink, width: 0.025 },
      ]),
      { shape: 'rect', x: -0.85, y: 0.42, w: 1.7, h: 0.4, round: 0.05, fill: '#2a2622', stroke: C.ink, width: 0.03 },
      ...[-0.7, -0.4, -0.1, 0.2, 0.5].map((x, i): Shape => ({ part: `belt${i % 2}`, shape: 'rect', x, y: 0.5, w: 0.18, h: 0.24, round: 0.03, fill: C.darkSteel })),
      ...gear(0.62, -0.25, 0.32, 10, 'gear'),
      ...gear(0.62, 0.22, 0.16, 7, 'gear2', metal(0.62, 0.22, 0.16)),
      { shape: 'circle', x: 0.68, y: -0.78, r: 0.16, fill: C.iron, stroke: C.brass, width: 0.05 },
      ...puffs([[0.68, -0.78, 0.13], [0.68, -0.78, 0.16], [0.68, -0.78, 0.11]]),
      ...rivets([[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]], 0.05),
    ],
    anim: {
      idle: [spin('gear', 6), { ...spin('gear2', 3), keys: [{ t: 0, rotate: 0 }, { t: 1, rotate: -360 }] }, ...steam(3, 2, [-0.3, -0.25])],
      attack: [
        spin('gear', 1.4), { ...spin('gear2', 0.7), keys: [{ t: 0, rotate: 0 }, { t: 1, rotate: -360 }] }, ...steam(3, 0.8, [-0.35, -0.3]),
        { part: 'belt0', period: 0.5, keys: [{ t: 0, dx: 0 }, { t: 1, dx: 0.15 }] }, { part: 'belt1', period: 0.5, keys: [{ t: 0, dx: 0 }, { t: 1, dx: 0.15 }] },
      ],
    },
  },
  sound: { ready: S.steam },
});

export const airfield = b.building({
  name: 'Airfield', desc: 'Hangar and runway. Builds Barnstormers, Bearloons, Hoverbears and the Iron Mama.',
  role: 'production', footprint: 'large', hp: 1300, armor: 1, requires: ['steamworks'],
  trains: ['barnstormer', 'bearloon', 'hoverbear', 'iron-mama'],
  art: {
    parts: [
      { shape: 'rect', x: -0.96, y: -0.96, w: 1.92, h: 1.92, round: 0.1, fill: linearGradient([-1, -1], [1, 1], ['#7ab85a', '#4a8a3a']), stroke: C.ink, width: 0.04 },
      { shape: 'rect', x: -0.9, y: 0.32, w: 1.8, h: 0.5, round: 0.06, fill: '#4a4744', stroke: C.ink, width: 0.03 },
      ...[-0.7, -0.3, 0.1, 0.5].map((x, i): Shape => ({ part: `strip${i}`, shape: 'rect', x, y: 0.54, w: 0.22, h: 0.06, fill: '#f4f1ea' })),
      { shape: 'rect', x: -0.85, y: -0.85, w: 1.2, h: 1.05, round: 0.45, fill: linearGradient([0, -0.85], [0, 0.2], ['team-light', 'team-dark']), stroke: C.ink, width: 0.04 },
      ...[-0.6, -0.35, -0.1, 0.15].map((x): Shape => ({ shape: 'line', from: [x, -0.83], to: [x, 0.18], stroke: '#00000035', width: 0.03 })),
      { shape: 'rect', x: 0.25, y: -0.55, w: 0.12, h: 0.45, fill: '#1a1410' },
      { shape: 'circle', x: 0.72, y: -0.62, r: 0.06, fill: C.darkSteel },
      { part: 'sock', shape: 'poly', points: [[0.72, -0.66], [0.32, -0.74], [0.3, -0.62], [0.72, -0.58]], fill: '#ff8a3a', stroke: C.ink, width: 0.02 },
      { part: 'sock', shape: 'line', from: [0.5, -0.71], to: [0.5, -0.6], stroke: '#ffffff', width: 0.04 },
      glow(0.75, 0.15, 0.2, '#ff4040', 'beacon'),
      { shape: 'circle', x: 0.75, y: 0.15, r: 0.06, fill: '#ff5050', stroke: C.ink, width: 0.02 },
    ],
    anim: {
      idle: [sway('sock', 1.6, 12), pulse('beacon', 1.2, 0.2)],
      attack: [sway('sock', 0.7, 18), pulse('beacon', 0.4, 0.2), ...[0, 1, 2, 3].map((i): Track => ({ part: `strip${i}`, period: 0.8, keys: [{ t: 0, alpha: 1 }, { t: 0.05 + 0.22 * i, alpha: 1 }, { t: 0.17 + 0.22 * i, alpha: 0.3 }, { t: 1, alpha: 1 }] }))],
    },
  },
  sound: { ready: S.horn },
});

export const workshop = b.building({
  name: 'Workshop', desc: 'Tinker shed. Researches Honey Rush, Long Scopes and Thick Fur; required for Honey Medics and Lumberjacks.',
  role: 'research', footprint: 'medium', hp: 850, armor: 1, requires: ['grand-lodge'],
  art: {
    parts: [
      ...logBase(),
      ...roof(-0.82, -0.82, 1.64, 0.7),
      { shape: 'rect', x: -0.8, y: 0.0, w: 0.75, h: 0.35, round: 0.04, fill: planks(-0.8, 0, 0.75, 0.35), stroke: C.darkWood, width: 0.03 },
      ...gear(-0.6, 0.18, 0.12, 6, 'cog'),
      { shape: 'rect', x: -0.3, y: 0.08, w: 0.2, h: 0.08, fill: C.steel },
      { shape: 'poly', points: [[0.15, 0.45], [0.75, 0.45], [0.65, 0.6], [0.6, 0.8], [0.3, 0.8], [0.25, 0.6]], fill: metal(0.45, 0.6, 0.35), stroke: C.ink, width: 0.03 },
      glow(0.45, 0.45, 0.25, '#ff8a3a', 'hot'),
      { part: 'hammer', shape: 'line', from: [0.45, 0.15], to: [0.85, 0.15], stroke: C.wood, width: 0.07 },
      { part: 'hammer', shape: 'rect', x: 0.32, y: 0.05, w: 0.18, h: 0.22, round: 0.03, fill: metal(0.4, 0.15, 0.15), stroke: C.ink, width: 0.02 },
      ...lantern(-0.7, 0.75),
    ],
    anim: {
      idle: [spin('cog', 4), pulse('hot', 2.5, 0.2), pulse('lamp', 2, 0.5)],
      attack: [
        { part: 'hammer', period: 0.6, keys: [{ t: 0, dy: -0.12, rotate: -20 }, { t: 0.3, dy: 0.18, rotate: 15 }, { t: 1, dy: -0.12, rotate: -20 }] },
        pulse('hot', 0.6, 0.4), spin('cog', 1), pulse('lamp', 1, 0.5),
      ],
    },
  },
  sound: { ready: S.clank },
});

export const armory = b.building({
  name: 'Armory', desc: 'Tech level 2. Unlocks Grizzlies, Beekeepers, Sappers, Kodiaks, Trackers and aircraft; researches Steam Plating.',
  role: 'tech', techLevel: 2, footprint: 'medium', hp: 1000, armor: 1, requires: ['bunkhouse'],
  art: {
    parts: [
      { shape: 'rect', x: -0.96, y: -0.96, w: 1.92, h: 1.92, round: 0.12, fill: linearGradient([-1, -1], [1, 1], ['#a29a90', '#5c564e']), stroke: C.ink, width: 0.04 },
      ...[-0.6, -0.2, 0.2, 0.6].flatMap((y, i): Shape[] => [0, 1, 2].map((j): Shape => ({ shape: 'rect', x: Math.max(-0.92, -0.9 + j * 0.6 + (i % 2) * 0.3 - 0.15), y: y - 0.18, w: 0.5, h: 0.36, round: 0.04, stroke: '#00000030', width: 0.025 }))),
      { shape: 'rect', x: -0.6, y: -0.6, w: 1.2, h: 1.2, round: 0.12, fill: metal(0, -0.2, 0.9), stroke: C.ink, width: 0.04 },
      ...rivets([[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]], 0.05),
      { shape: 'poly', points: [[0, -0.4], [0.32, -0.28], [0.3, 0.12], [0, 0.42], [-0.3, 0.12], [-0.32, -0.28]], fill: teamShade(0, 0, 0.4), stroke: C.ink, width: 0.035 },
      { part: 'axes', shape: 'line', from: [-0.32, -0.32], to: [0.32, 0.32], stroke: C.wood, width: 0.07 },
      { part: 'axes', shape: 'line', from: [0.32, -0.32], to: [-0.32, 0.32], stroke: C.wood, width: 0.07 },
      { part: 'axes', shape: 'poly', points: [[-0.42, -0.2], [-0.2, -0.42], [-0.15, -0.3], [-0.3, -0.15]], fill: C.steel, stroke: C.ink, width: 0.02 },
      { part: 'axes', shape: 'poly', points: [[0.42, -0.2], [0.2, -0.42], [0.15, -0.3], [0.3, -0.15]], fill: C.steel, stroke: C.ink, width: 0.02 },
      ...[-0.75, -0.6, -0.45].map((x): Shape => ({ part: 'shells', shape: 'circle', x, y: 0.78, r: 0.07, fill: brass(x, 0.78, 0.07), stroke: C.ink, width: 0.015 })),
      ...banner(0.86, -0.75),
    ],
    anim: { idle: [breathe('shells', 2, 0.06), flutter(), breathe('axes', 3, 0.03)] },
  },
  sound: { ready: S.clank },
});

export const scienceLab = b.building({
  name: 'Science Lab', desc: 'Tech level 3. Unlocks Spirit Bears, the Thunderpaw, Hoverbears and the Iron Mama; researches the Grand Cannon.',
  role: 'tech', techLevel: 3, footprint: 'medium', hp: 1100, armor: 1, requires: ['armory'],
  art: {
    parts: [
      ...logBase(),
      { shape: 'circle', x: -0.1, y: -0.05, r: 0.72, fill: metal(-0.1, -0.05, 0.72), stroke: 'team', width: 0.08 },
      { part: 'dome', shape: 'circle', x: -0.1, y: -0.05, r: 0.58, fill: radialGradient(-0.3, -0.25, 0.7, ['#e0f6ff', '#4a90b8']), stroke: C.brass, width: 0.05 },
      { part: 'dome', shape: 'line', from: [-0.68, -0.05], to: [0.48, -0.05], stroke: C.darkBrass, width: 0.03 },
      { part: 'dome', shape: 'line', from: [-0.1, -0.63], to: [-0.1, 0.53], stroke: C.darkBrass, width: 0.03 },
      { part: 'scope', shape: 'rect', x: -0.1, y: -0.1, w: 0.75, h: 0.18, round: 0.3, fill: brass(0.25, 0, 0.4), stroke: C.ink, width: 0.03 },
      { part: 'scope', shape: 'circle', x: 0.62, y: -0.01, r: 0.1, fill: C.glass, stroke: C.ink, width: 0.02 },
      { part: 'scope', shape: 'circle', x: -0.1, y: -0.01, r: 0.14, fill: C.iron, stroke: C.brass, width: 0.03 },
      glow(0.7, 0.7, 0.28, '#8ff5d8', 'coil'),
      { shape: 'circle', x: 0.7, y: 0.7, r: 0.13, fill: C.copper, stroke: C.ink, width: 0.03 },
      { shape: 'circle', x: 0.7, y: 0.7, r: 0.06, fill: '#d6fff2' },
      { part: 'bolt', shape: 'poly', points: [[0.7, 0.7], [0.45, 0.55], [0.5, 0.48], [0.3, 0.35]], stroke: '#8ff5d8', width: 0.03 },
    ],
    anim: {
      idle: [{ part: 'scope', period: 8, keys: [{ t: 0, rotate: -40 }, { t: 0.5, rotate: 60 }, { t: 1, rotate: -40 }] }, pulse('coil', 1.4, 0.3), { part: 'bolt', period: 1.4, keys: [{ t: 0, alpha: 0 }, { t: 0.45, alpha: 0 }, { t: 0.5, alpha: 1 }, { t: 0.6, alpha: 0 }, { t: 1, alpha: 0 }] }],
    },
  },
  sound: { ready: S.whistle },
});

/** A ring of sandbags around a small emplacement. */
const sandbags = (r: number): Shape[] =>
  Array.from({ length: 10 }, (_, i): Shape => {
    const a = (i / 10) * Math.PI * 2;
    return { shape: 'ellipse', x: Math.cos(a) * r, y: Math.sin(a) * r, rx: 0.2, ry: 0.13, rotate: ((a * 180) / Math.PI + 90) % 360, fill: radialGradient(Math.cos(a) * r - 0.05, Math.sin(a) * r - 0.05, 0.22, ['#d8c494', '#9a8458']), stroke: C.ink, width: 0.02 };
  });

export const gunTower = b.building({
  name: 'Gun Tower', desc: 'Log watchtower with a heavy autogun. Fires on ground units.',
  role: 'defense', footprint: 'small', hp: 400, armor: 1, requires: ['bunkhouse'],
  weapons: [{ name: 'Heavy Autogun', damage: 12, cooldown: 0.9, range: 7, targets: 'ground' }],
  art: {
    parts: [
      ...logBase(0.82),
      ...[[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].map(([x, y]): Shape => ({ shape: 'circle', x: x!, y: y!, r: 0.14, fill: radialGradient(x! - 0.04, y! - 0.04, 0.16, [C.plank, C.darkWood]), stroke: C.ink, width: 0.025 })),
      { part: 'gun', shape: 'circle', x: 0, y: 0, r: 0.38, fill: teamShade(0, 0, 0.38), stroke: C.ink, width: 0.04 },
      { part: 'gun', shape: 'rect', x: 0, y: -0.2, w: 0.85, h: 0.13, fill: C.iron, stroke: C.ink, width: 0.02 },
      { part: 'gun', shape: 'rect', x: 0, y: 0.07, w: 0.85, h: 0.13, fill: C.iron, stroke: C.ink, width: 0.02 },
      { part: 'gun', shape: 'circle', x: 0, y: 0, r: 0.18, fill: brass(0, 0, 0.18), stroke: C.ink, width: 0.02 },
      ...muzzle(0.85, -0.14, 0.3, 'flash'),
      ...muzzle(0.85, 0.14, 0.3, 'flash'),
    ],
    anim: {
      idle: [sway('gun', 4, 35), hide('flash')],
      attack: [recoil('gun', 0.3, 0.08), { part: 'flash', period: 0.3, keys: [{ t: 0, alpha: 1, scale: 1.2 }, { t: 0.3, alpha: 0 }, { t: 1, alpha: 0 }] }],
    },
  },
  sound: { attack: S.guns, death: S.crash, ready: S.clank },
});

export const flakTurret = b.building({
  name: 'Flak Turret', desc: 'Anti-air rocket turret with a spyglass that detects hidden units.',
  role: 'defense', footprint: 'small', hp: 400, armor: 1, requires: ['workshop'], detector: true,
  weapons: [{ name: 'Flak Rockets', damage: 12, hits: 2, cooldown: 0.86, range: 7, targets: 'air', projectile: { speed: 18, look: 'spike' } }],
  art: {
    parts: [
      { shape: 'circle', x: 0, y: 0, r: 0.95, fill: radialGradient(-0.2, -0.2, 1.0, ['#8a7a58', '#5a4a30']), stroke: C.ink, width: 0.03 },
      ...sandbags(0.75),
      { part: 'rack', shape: 'rect', x: -0.38, y: -0.38, w: 0.76, h: 0.76, round: 0.12, fill: metal(0, 0, 0.5), stroke: C.ink, width: 0.03 },
      ...[-0.22, 0, 0.22].flatMap((y): Shape[] => [
        { part: 'rack', shape: 'rect', x: -0.3, y: y - 0.07, w: 0.62, h: 0.14, round: 0.4, fill: 'team', stroke: C.ink, width: 0.02 },
        { part: 'rack', shape: 'poly', points: [[0.32, y - 0.07], [0.45, y], [0.32, y + 0.07]], fill: '#d83d3d', stroke: C.ink, width: 0.015 },
      ]),
      { part: 'spyglass', shape: 'rect', x: -0.05, y: -0.05, w: 0.5, h: 0.1, round: 0.4, fill: brass(0.2, 0, 0.25), stroke: C.ink, width: 0.02 },
      { part: 'spyglass', shape: 'circle', x: 0.45, y: 0, r: 0.06, fill: C.glass },
      ...muzzle(0.55, 0, 0.6, 'flash'),
    ],
    anim: {
      idle: [spin('spyglass', 6), bob('rack', 2, 0.02), hide('flash')],
      attack: [recoil('rack', 0.86, 0.1), flash('flash', 0.86), spin('spyglass', 6)],
    },
  },
  sound: { attack: S.rockets, death: S.crash, ready: S.clank },
});
