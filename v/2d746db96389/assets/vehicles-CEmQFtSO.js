const e=`// Steamworks machines: steam bikes, sappers, braced artillery, lock-on buggies and the walking fortress.
import { channel, damage, linearGradient, mode, radialGradient, status, zone, type Shape, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import {
  C, FUR, S, bearAnim, bearHead, blink, bob, brass, breathe, fade, flash, furBody, gear, glow, hide, lunge, metal, muzzle, paws, puffs,
  recoil, rivets, spin, steam, sway, teamShade, topple,
} from '../art.ts';

/** A wheel seen from above: a dark tyre with tread marks. */
const wheel = (x: number, y: number, w: number, h: number, part = 'wheels'): Shape[] => [
  { part, shape: 'rect', x: x - w / 2, y: y - h / 2, w, h, round: 0.35, fill: linearGradient([x, y - h / 2], [x, y + h / 2], ['#4a4440', C.nose]), stroke: C.ink, width: 0.02 },
  ...[-0.3, 0, 0.3].map((f): Shape => ({ part, shape: 'line', from: [x + f * w, y - h / 2], to: [x + f * w, y + h / 2], stroke: '#00000080', width: 0.03 })),
];

export const blazeRider = b.unit({
  name: 'Blaze Rider',
  desc: 'Sloth bear on a steam bike. Its short flamer scorches clumps of light units; very fast. Spills a burning kerosene slick on demand.',
  tier: 1, from: 'steamworks', gas: 'none',
  supply: 2, hp: 110, armor: 0, speed: 5.2, sight: 10, size: 'medium', attributes: ['light', 'mech'],
  weapons: [{
    name: 'Steam Flamer', damage: 8, cooldown: 1.79, range: 2.5, targets: 'ground', bonus: { light: 6 },
    splash: { radius: 0.8, falloff: 'linear' },
  }],
  abilities: {
    slick: {
      name: 'Kerosene Slick', desc: 'Lights a burning slick where the bike stands: 12 damage per second to ground enemies for 5 seconds.',
      target: 'self', cooldown: 20, effect: zone(1.5, 5, 'enemies', status({ dot: 12 }, 0.6)),
    },
  },
  art: {
    parts: [
      ...wheel(-0.8, 0, 0.6, 0.26),
      ...wheel(0.85, 0, 0.6, 0.26),
      { part: 'bike', shape: 'rect', x: -0.85, y: -0.26, w: 1.65, h: 0.52, round: 0.45, fill: teamShade(0, 0, 0.9), stroke: C.ink, width: 0.03 },
      { part: 'bike', shape: 'circle', x: -0.55, y: 0.42, r: 0.22, fill: brass(-0.55, 0.42, 0.22), stroke: C.ink, width: 0.03 },
      { part: 'bike', shape: 'circle', x: -0.55, y: 0.42, r: 0.09, fill: C.darkBrass },
      { part: 'bike', shape: 'rect', x: -1.15, y: -0.42, w: 0.42, h: 0.14, round: 0.4, fill: metal(-0.95, -0.35, 0.25), stroke: C.ink, width: 0.02 },
      { part: 'bike', shape: 'line', from: [0.55, -0.42], to: [0.55, 0.42], stroke: C.iron, width: 0.08 },
      ...puffs([[-1.2, -0.35, 0.13], [-1.2, -0.35, 0.1]]),
      { part: 'flamer', shape: 'poly', points: [[0.45, -0.5], [1.15, -0.56], [1.15, -0.4], [0.45, -0.36]], fill: metal(0.8, -0.48, 0.4), stroke: C.ink, width: 0.02 },
      { part: 'flamer', shape: 'circle', x: 0.5, y: -0.43, r: 0.1, fill: C.copper },
      { part: 'pilot', shape: 'poly', points: [[1.15, -0.48], [1.2, -0.52], [1.2, -0.44]], fill: C.fire },
      { part: 'flame', shape: 'poly', points: [[1.15, -0.5], [1.5, -0.7], [1.4, -0.48], [1.58, -0.3], [1.15, -0.42]], fill: linearGradient([1.15, -0.45], [1.55, -0.45], [C.flame, C.fire]) },
      furBody(-0.15, 0, 0.42, 0.42, FUR.sun, 'rider'),
      { part: 'scarf', shape: 'poly', points: [[-0.3, -0.12], [-0.95, -0.28], [-0.85, -0.05], [-0.3, 0.08]], fill: 'team-light', stroke: C.ink, width: 0.02 },
      { part: 'rider', shape: 'circle', x: 0.28, y: -0.34, r: 0.12, fill: FUR.sun[1] },
      { part: 'rider', shape: 'circle', x: 0.28, y: 0.34, r: 0.12, fill: FUR.sun[1] },
      ...bearHead(0.2, 0, 0.85, FUR.sun, 'goggles'),
    ],
    anim: {
      idle: [bob('bike', 0.35, 0.015), ...steam(2, 1.4, [-0.4, -0.2]), sway('scarf', 1.5, 4), hide('flame'), bob('head', 1.8, 0.02), blink('head', 3.4)],
      move: [bob('bike', 0.18, 0.025), sway('rider', 0.8, 3), sway('scarf', 0.25, 10), ...steam(2, 0.6, [-0.7, 0]), hide('flame'), blink('head', 3.4)],
      attack: [
        { part: 'flame', period: 0.25, keys: [{ t: 0, scale: 0.8 }, { t: 0.5, scale: 1.35 }, { t: 1, scale: 0.8 }] },
        bob('bike', 0.3, 0.015), ...steam(2, 1, [-0.4, -0.2]), sway('scarf', 0.5, 6),
      ],
      death: [topple('bike', 0.55, 65, -0.1), topple('rider', 0.55, -30, 0.35), topple('head', 0.55, -30, 0.35), fade('wheels', 0.5), fade('flamer', 0.5)],
    },
  },
  sound: { attack: S.flame, death: S.crash, ready: S.steam, ability: { slick: S.flame } },
});

const kegWeapon = {
  name: 'Powder Keg', damage: 80, cooldown: 10, range: 5, targets: 'both' as const,
  splash: { radius: 1.75, falloff: 'linear' as const }, projectile: { speed: 16, look: 'shell' as const },
};

const spark = (x: number, y: number): Shape[] => [
  glow(x, y, 0.22, '#ffb347', 'spark'),
  { part: 'spark', shape: 'poly', points: [[x, y - 0.12], [x + 0.04, y - 0.04], [x + 0.12, y], [x + 0.04, y + 0.04], [x, y + 0.12], [x - 0.04, y + 0.04], [x - 0.12, y], [x - 0.04, y - 0.04]], fill: C.flame },
];
const fizz: Track = { part: 'spark', period: 0.25, keys: [{ t: 0, scale: 0.7, rotate: 0 }, { t: 0.5, scale: 1.3, rotate: 45 }, { t: 1, scale: 0.7, rotate: 90 }] };

export const sapper = b.unit({
  name: 'Sapper',
  desc: 'Sun bear with a powder keg. Digs in to hide, then lobs the keg at the first enemy that comes close. Reloads in 10 seconds.',
  tier: 2, from: 'steamworks', requires: ['armory'],
  supply: 2, hp: 90, armor: 0, speed: 3.9, sight: 7, size: 'small', attributes: ['light', 'mech'],
  modes: {
    surface: { name: 'Surface', switchTime: 0.7 },
    'dug-in': {
      name: 'Dug In', switchTime: 2, speed: 0, hidden: true, weapons: [kegWeapon],
      art: {
        parts: [
          { part: 'mound', shape: 'ellipse', x: 0, y: 0, rx: 1.0, ry: 0.85, fill: radialGradient(-0.3, -0.3, 1.2, ['#b07a48', '#5a3a1c']), stroke: '#3e2610', width: 0.04 },
          ...[[-0.6, -0.5], [0.5, -0.55], [-0.7, 0.4], [0.6, 0.5]].map(([x, y]): Shape => ({ part: 'mound', shape: 'poly', points: [[x!, y!], [x! + 0.06, y! - 0.18], [x! + 0.1, y!], [x! + 0.16, y! - 0.14], [x! + 0.2, y!]], fill: C.grass })),
          { part: 'mound', shape: 'ellipse', x: 0.25, y: 0, rx: 0.42, ry: 0.36, fill: '#2a1a0c' },
          ...[-1, 1].flatMap((sy): Shape[] => [
            { part: \`peek-\${sy}\`, shape: 'circle', x: 0.38, y: sy * 0.12, r: 0.08, fill: '#ffffff', stroke: C.ink, width: 0.015 },
            { part: \`peek-\${sy}\`, shape: 'circle', x: 0.4, y: sy * 0.12, r: 0.045, fill: C.nose },
          ]),
          { part: 'keg', shape: 'circle', x: -0.45, y: 0, r: 0.32, fill: radialGradient(-0.55, -0.1, 0.4, [C.wood, C.darkWood]), stroke: C.ink, width: 0.04 },
          { part: 'keg', shape: 'line', from: [-0.45, -0.32], to: [-0.45, 0.32], stroke: 'team', width: 0.08 },
          { part: 'fuse', shape: 'curve', start: [-0.45, 0], segments: [{ cp1: [-0.65, -0.3], cp2: [-0.85, 0.3], to: [-1.0, 0.05] }], stroke: C.ink, width: 0.05 },
          ...spark(-1.0, 0.05),
        ],
        anim: {
          idle: [fizz, ...[-1, 1].map((sy) => ({ part: \`peek-\${sy}\`, period: 3, keys: [{ t: 0, scale: 1, dx: 0 }, { t: 0.45, scale: 1, dx: 0.04 }, { t: 0.5, scale: 0.1 }, { t: 0.55, scale: 1, dx: -0.03 }, { t: 1, scale: 1, dx: 0 }] }))],
          attack: [lunge('keg', 0.5, 0.35), fizz],
        },
      },
    },
  },
  abilities: {
    'dig-in': { name: 'Dig In', desc: 'Dig in and hide until detected; the keg is only thrown while dug in.', target: 'self', effect: mode('dug-in') },
    'dig-out': { name: 'Dig Out', desc: 'Climb out of the hole.', target: 'self', effect: mode('surface') },
  },
  art: {
    parts: [
      { part: 'keg', shape: 'circle', x: -0.6, y: 0, r: 0.38, fill: radialGradient(-0.7, -0.12, 0.45, [C.wood, C.darkWood]), stroke: C.ink, width: 0.04 },
      { part: 'keg', shape: 'circle', x: -0.6, y: 0, r: 0.26, stroke: C.darkSteel, width: 0.05 },
      { part: 'keg', shape: 'line', from: [-0.6, -0.38], to: [-0.6, 0.38], stroke: 'team', width: 0.1 },
      { part: 'fuse', shape: 'curve', start: [-0.6, 0], segments: [{ cp1: [-0.8, -0.22], to: [-1.0, 0.18] }], stroke: C.ink, width: 0.045 },
      ...spark(-1.0, 0.18),
      furBody(-0.15, 0, 0.52, 0.5, FUR.sun),
      ...paws(0.32, 0.42, 0.14, FUR.sun),
      { part: 'shovel', shape: 'line', from: [0.1, 0.55], to: [0.85, 0.55], stroke: C.wood, width: 0.08 },
      { part: 'shovel', shape: 'poly', points: [[0.8, 0.4], [1.15, 0.42], [1.3, 0.55], [1.15, 0.68], [0.8, 0.7]], fill: metal(1.05, 0.55, 0.3), stroke: C.ink, width: 0.02 },
      ...bearHead(0.22, 0, 0.92, FUR.sun, 'helmet'),
    ],
    anim: bearAnim({ idle: [fizz], move: [fizz], attack: [lunge('keg', 0.8, 0.4), fizz] }),
  },
  sound: { attack: S.cannon, death: S.crash, ready: S.dig, ability: { 'dig-in': S.dig, 'dig-out': S.dig } },
});

const kodiakHull = (braced: boolean): Shape[] => [
  furBody(-0.15, 0, 1.0, 0.86, FUR.kodiak),
  { part: 'body', shape: 'rect', x: -0.92, y: -0.7, w: 1.2, h: 1.4, round: 0.3, fill: metal(-0.3, -0.1, 0.9), stroke: C.iron, width: 0.05 },
  { part: 'body', shape: 'rect', x: -0.8, y: -0.7, w: 0.26, h: 1.4, fill: 'team', stroke: C.ink, width: 0.02 },
  ...rivets([[-0.4, -0.6], [-0.4, 0.6], [0.15, -0.6], [0.15, 0.6], [-0.4, 0], [0.15, 0]], 0.045, 'body'),
  { part: 'stack', shape: 'circle', x: -0.75, y: -0.5, r: 0.15, fill: C.iron, stroke: C.brass, width: 0.04 },
  { part: 'stack', shape: 'circle', x: -0.75, y: 0.5, r: 0.15, fill: C.iron, stroke: C.brass, width: 0.04 },
  ...puffs([[-0.75, -0.5, 0.16], [-0.75, 0.5, 0.16], [-0.75, -0.5, 0.12]]),
  { part: 'cannon', shape: 'circle', x: -0.3, y: 0, r: braced ? 0.46 : 0.38, fill: brass(-0.3, 0, 0.45), stroke: C.ink, width: 0.04 },
  { part: 'cannon', shape: 'rect', x: -0.3, y: braced ? -0.17 : -0.13, w: braced ? 1.45 : 1.2, h: braced ? 0.34 : 0.26, fill: linearGradient([0, -0.17], [0, 0.17], [C.darkSteel, C.iron]), stroke: C.ink, width: 0.03 },
  { part: 'cannon', shape: 'rect', x: braced ? 1.05 : 0.85, y: braced ? -0.23 : -0.17, w: 0.2, h: braced ? 0.46 : 0.34, round: 0.15, fill: C.brass, stroke: C.ink, width: 0.02 },
  ...muzzle(braced ? 1.22 : 1.05, 0, 0.8),
];

export const kodiak = b.unit({
  name: 'Kodiak',
  desc: 'Huge steam-plated Kodiak with a cannon on its back. Braces into long-range splash artillery that cannot move.',
  tier: 2, from: 'steamworks', requires: ['armory'],
  supply: 3, hp: 175, armor: 1, speed: 3.15, sight: 11, size: 'large', attributes: ['armored', 'mech'],
  weapons: [{ name: 'Back Cannons', damage: 15, cooldown: 1.04, range: 7, targets: 'ground', bonus: { armored: 10 }, projectile: { speed: 25, look: 'shell' } }],
  modes: {
    mobile: { name: 'Mobile', switchTime: 2.7 },
    braced: {
      name: 'Braced', switchTime: 2.7, speed: 0, armor: 2,
      weapons: [{
        name: 'Boulder Shells', damage: 40, cooldown: 2.14, range: 12, targets: 'ground', bonus: { armored: 25 },
        splash: { radius: 1.25, falloff: 'linear' }, projectile: { speed: 14, look: 'shell' },
      }],
      art: {
        parts: [
          { part: 'brace', shape: 'rect', x: -1.0, y: -1.2, w: 0.34, h: 2.4, round: 0.2, fill: metal(-0.8, 0, 1.2), stroke: C.ink, width: 0.04 },
          { part: 'brace', shape: 'rect', x: 0.35, y: -1.15, w: 0.3, h: 2.3, round: 0.2, fill: metal(0.5, 0, 1.2), stroke: C.ink, width: 0.04 },
          ...rivets([[-0.83, -1.05], [-0.83, 1.05], [0.5, -1.0], [0.5, 1.0]], 0.06, 'brace'),
          ...kodiakHull(true),
          ...bearHead(0.6, 0, 1.1, FUR.kodiak, 'goggles'),
        ],
        anim: {
          idle: [breathe('body', 3.2, 0.02), ...steam(3, 1.8), hide('flash'), blink('head', 4)],
          attack: [recoil('cannon', 2.14, 0.4), flash('flash', 2.14), ...steam(3, 0.9, [-0.7, -0.5]), recoil('body', 2.14, 0.05)],
          death: [topple('cannon', 0.65, 38, -0.4), fade('body', 0.65), fade('brace', 0.65), topple('head', 0.65, -20, 0.2)],
        },
      },
    },
  },
  abilities: {
    brace: { name: 'Brace', desc: 'Lie down and brace: long-range splash artillery, cannot move.', target: 'self', effect: mode('braced') },
    unbrace: { name: 'Unbrace', desc: 'Get back up and walk.', target: 'self', effect: mode('mobile') },
  },
  art: {
    parts: [
      ...paws(0.6, 0.74, 0.24, FUR.kodiak, -0.95),
      ...kodiakHull(false),
      ...bearHead(0.62, 0, 1.2, FUR.kodiak, 'goggles'),
    ],
    anim: bearAnim({
      gait: 0.7, hidden: ['flash'],
      idle: steam(3, 2),
      move: steam(3, 1, [-0.8, -0.1]),
      attack: [recoil('cannon', 1.04, 0.25), flash('flash', 1.04), ...steam(3, 1.2)],
    }),
  },
  sound: { attack: S.boulder, death: S.crash, ready: S.roar, ability: { brace: S.steam, unbrace: S.steam } },
});

export const tracker = b.unit({
  name: 'Tracker',
  desc: 'Brown bear in a steam buggy. Locks onto a target and keeps pounding it for 10 seconds while kiting at speed.',
  tier: 2, from: 'steamworks', requires: ['armory'],
  supply: 3, hp: 160, armor: 1, speed: 4.1, sight: 11, size: 'large', attributes: ['armored', 'mech'],
  weapons: [{ name: 'Paw Cannon', damage: 14, cooldown: 0.8, range: 5, targets: 'both', projectile: { speed: 30, look: 'bullet' } }],
  abilities: {
    'lock-on': {
      name: 'Lock On', desc: 'Locks onto an enemy: 15 damage every second for 10 seconds.',
      target: 'enemy', range: 7, cooldown: 30, effect: channel(10, 1, damage(15)),
    },
  },
  art: {
    parts: [
      ...wheel(-0.62, -0.72, 0.5, 0.3),
      ...wheel(-0.62, 0.72, 0.5, 0.3),
      ...wheel(0.68, -0.72, 0.5, 0.3),
      ...wheel(0.68, 0.72, 0.5, 0.3),
      { part: 'hull', shape: 'poly', points: [[-1.05, -0.58], [0.8, -0.58], [1.15, -0.3], [1.15, 0.3], [0.8, 0.58], [-1.05, 0.58]], fill: teamShade(0, 0, 1.1), stroke: C.ink, width: 0.04 },
      { part: 'hull', shape: 'rect', x: -1.05, y: -0.58, w: 0.3, h: 1.16, fill: metal(-0.9, 0, 0.6), stroke: C.ink, width: 0.02 },
      { part: 'hull', shape: 'line', from: [0.85, -0.45], to: [0.85, 0.45], stroke: 'team-dark', width: 0.06 },
      ...rivets([[-0.65, -0.48], [-0.65, 0.48], [0.6, -0.48], [0.6, 0.48]], 0.04, 'hull'),
      { part: 'stack', shape: 'circle', x: -0.88, y: -0.3, r: 0.13, fill: C.iron, stroke: C.brass, width: 0.04 },
      ...puffs([[-0.88, -0.3, 0.14], [-0.88, -0.3, 0.1]]),
      { part: 'hull', shape: 'circle', x: -0.88, y: 0.3, r: 0.16, fill: brass(-0.88, 0.3, 0.16), stroke: C.ink, width: 0.02 },
      ...bearHead(-0.3, 0, 0.9, FUR.brown, 'goggles'),
      { part: 'turret', shape: 'circle', x: 0.4, y: 0, r: 0.3, fill: metal(0.4, 0, 0.3), stroke: C.ink, width: 0.03 },
      { part: 'turret', shape: 'rect', x: 0.4, y: -0.1, w: 0.85, h: 0.2, fill: linearGradient([0, -0.1], [0, 0.1], [C.steel, C.darkSteel]), stroke: C.ink, width: 0.02 },
      { part: 'turret', shape: 'rect', x: 1.12, y: -0.14, w: 0.14, h: 0.28, fill: C.brass },
      glow(0.72, -0.26, 0.18, '#ff4040', 'scope'),
      { part: 'scope', shape: 'circle', x: 0.72, y: -0.26, r: 0.07, fill: '#ff5050', stroke: C.ink, width: 0.02 },
      ...muzzle(1.32, 0, 0.6),
    ],
    anim: {
      idle: [bob('hull', 1.6, 0.01), { part: 'scope', period: 1, keys: [{ t: 0, scale: 0.8, alpha: 0.6 }, { t: 0.5, scale: 1.3, alpha: 1 }, { t: 1, scale: 0.8, alpha: 0.6 }] }, ...steam(2, 1.5), hide('flash'), blink('head', 3.6)],
      move: [bob('hull', 0.18, 0.02), ...steam(2, 0.6, [-0.8, 0]), hide('flash'), sway('turret', 1.6, 4)],
      attack: [recoil('turret', 0.8, 0.14), flash('flash', 0.8), ...steam(2, 1)],
      death: [topple('turret', 0.6, 70, -0.3), fade('hull'), fade('wheels'), topple('head', 0.6, 20, -0.2)],
    },
  },
  sound: { attack: S.cannon, death: S.crash, ready: S.steam, ability: { 'lock-on': S.whistle } },
});

export const thunderpaw = b.unit({
  name: 'Thunderpaw',
  desc: 'A walking steam fortress worked by a Kodiak crew. Piston fists pound the ground; overhead it fires honey flak at swarms of light fliers, or switches to a harpoon for big ones.',
  tier: 3, from: 'steamworks', requires: ['science-lab'], gas: 'high',
  supply: 6, hp: 400, armor: 1, speed: 2.6, sight: 11, size: 'massive', attributes: ['armored', 'mech', 'massive'],
  weapons: [
    { name: 'Piston Fists', damage: 30, hits: 2, cooldown: 0.91, range: 7, targets: 'ground', projectile: { speed: 22, look: 'shell' } },
    { name: 'Honey Flak', damage: 6, hits: 4, cooldown: 2.14, range: 10, targets: 'air', bonus: { light: 6 }, splash: { radius: 0.5 } },
  ],
  modes: {
    flak: { name: 'Flak', switchTime: 4 },
    harpoon: {
      name: 'Harpoon', switchTime: 4,
      weapons: [
        { name: 'Piston Fists', damage: 30, hits: 2, cooldown: 0.91, range: 7, targets: 'ground', projectile: { speed: 22, look: 'shell' } },
        { name: 'Steam Harpoon', damage: 40, cooldown: 2.14, range: 11, targets: 'air', bonus: { massive: 15 }, projectile: { speed: 26, look: 'spike' } },
      ],
    },
  },
  abilities: {
    harpoon: { name: 'Harpoon Mode', desc: 'Long-range harpoon against big fliers.', target: 'self', effect: mode('harpoon') },
    flak: { name: 'Flak Mode', desc: 'Splash flak against swarms of light fliers.', target: 'self', effect: mode('flak') },
  },
  art: {
    parts: [
      ...(['foot-l', 'foot-r'] as const).flatMap((part, i): Shape[] => {
        const y = i ? -1.05 : 0.6;
        return [
          { part, shape: 'rect', x: -0.6, y, w: 1.0, h: 0.45, round: 0.18, fill: metal(-0.1, y + 0.2, 0.5), stroke: C.ink, width: 0.04 },
          { part, shape: 'rect', x: 0.25, y: y + 0.02, w: 0.25, h: 0.41, round: 0.12, fill: C.iron },
          ...rivets([[-0.45, y + 0.12], [-0.45, y + 0.33], [0.1, y + 0.12], [0.1, y + 0.33]], 0.04, part),
        ];
      }),
      { part: 'hull', shape: 'rect', x: -0.95, y: -0.72, w: 1.6, h: 1.44, round: 0.32, fill: metal(-0.3, -0.2, 1.0), stroke: C.ink, width: 0.05 },
      { part: 'hull', shape: 'rect', x: -0.78, y: -0.72, w: 0.32, h: 1.44, fill: 'team', stroke: C.ink, width: 0.02 },
      { part: 'hull', shape: 'rect', x: -0.3, y: -0.72, w: 0.12, h: 1.44, fill: 'team-dark' },
      ...rivets([[-0.85, -0.6], [-0.85, 0.6], [0.5, -0.6], [0.5, 0.6], [0.1, -0.62], [0.1, 0.62]], 0.05, 'hull'),
      ...gear(-0.62, 0, 0.26, 8, 'gear'),
      ...puffs([[-0.95, -0.45, 0.18], [-0.95, 0.45, 0.18], [-0.95, 0, 0.14]]),
      ...[-1, 1].flatMap((sy): Shape[] => [
        { part: 'flak', shape: 'rect', x: -0.25, y: sy > 0 ? 0.95 : -1.3, w: 0.75, h: 0.35, round: 0.12, fill: brass(0.1, sy * 1.12, 0.4), stroke: C.ink, width: 0.03 },
        ...[0, 0.18].map((d): Shape => ({ part: 'flak', shape: 'line', from: [0.45, sy * (1.05 + d)], to: [0.75, sy * (1.05 + d)], stroke: C.iron, width: 0.07 })),
      ]),
      ...[-1, 1].flatMap((sy): Shape[] => [
        { part: 'fists', shape: 'rect', x: 0.45, y: sy > 0 ? 0.25 : -0.57, w: 0.7, h: 0.32, round: 0.12, fill: metal(0.85, sy * 0.4, 0.45), stroke: C.ink, width: 0.03 },
        { part: 'fists', shape: 'rect', x: 1.05, y: sy > 0 ? 0.2 : -0.62, w: 0.3, h: 0.42, round: 0.2, fill: C.iron, stroke: C.brass, width: 0.04 },
      ]),
      { part: 'cockpit', shape: 'circle', x: 0.15, y: 0, r: 0.42, fill: radialGradient(0.05, -0.12, 0.5, ['#d6f4ff80', '#5aa8c880']), stroke: C.brass, width: 0.05 },
      ...bearHead(0.15, 0, 0.82, FUR.kodiak, 'goggles'),
      ...muzzle(1.38, -0.41, 0.35, 'flash'),
      ...muzzle(1.38, 0.41, 0.35, 'flash'),
    ],
    anim: {
      idle: [breathe('hull', 3, 0.02), spin('gear', 3), ...steam(3, 1.8), hide('flash'), blink('head', 4)],
      move: [
        { part: 'foot-l', period: 0.9, keys: [{ t: 0, dx: 0.25 }, { t: 0.5, dx: -0.25 }, { t: 1, dx: 0.25 }] },
        { part: 'foot-r', period: 0.9, keys: [{ t: 0, dx: -0.25 }, { t: 0.5, dx: 0.25 }, { t: 1, dx: -0.25 }] },
        { part: 'hull', period: 0.45, keys: [{ t: 0, dy: 0, rotate: -2 }, { t: 0.5, dy: 0.03, rotate: 2 }, { t: 1, dy: 0, rotate: -2 }] },
        spin('gear', 1), ...steam(3, 0.8, [-0.8, 0]), hide('flash'),
      ],
      attack: [recoil('fists', 0.91, 0.25), flash('flash', 0.91), recoil('flak', 0.5, 0.08), spin('gear', 0.6), ...steam(3, 0.9)],
      death: [topple('hull', 0.8, 25, -0.2), fade('fists', 0.6), fade('flak', 0.6), fade('foot-l', 0.8), fade('foot-r', 0.8), topple('head', 0.8, -30, 0.3), fade('cockpit', 0.6)],
    },
  },
  sound: { attack: S.cannon, death: S.crash, ready: S.horn, ability: { harpoon: S.steam, flak: S.steam } },
});

`;export{e as default};
