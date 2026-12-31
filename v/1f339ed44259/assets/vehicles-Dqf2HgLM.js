const e=`// Steamworks machines: steam bikes, sappers, braced artillery and lock-on buggies.
import { channel, damage, linearGradient, mode, radialGradient } from '@slopwar/api';
import { b } from '../ids.ts';
import { C, S, bearHead, bob, breathe, lunge, paws, recoil, spin, sway, walk } from '../art.ts';

export const blazeRider = b.unit({
  name: 'Blaze Rider',
  desc: 'Sloth bear on a steam bike. Its short flamer scorches clumps of light units; very fast.',
  tier: 1, from: 'steamworks', gas: 'none',
  supply: 2, hp: 110, armor: 0, speed: 5.2, sight: 10, size: 'medium', attributes: ['light', 'mech'],
  weapons: [{
    name: 'Steam Flamer', damage: 8, cooldown: 1.79, range: 2.5, targets: 'ground', bonus: { light: 6 },
    splash: { radius: 0.8, falloff: 'linear' },
  }],
  art: {
    parts: [
      { part: 'wheel', shape: 'ellipse', x: -0.7, y: 0, rx: 0.3, ry: 0.12, fill: C.nose },
      { part: 'wheel', shape: 'ellipse', x: 0.75, y: 0, rx: 0.3, ry: 0.12, fill: C.nose },
      { part: 'bike', shape: 'rect', x: -0.75, y: -0.22, w: 1.5, h: 0.44, round: 0.4, fill: 'team' },
      { part: 'bike', shape: 'circle', x: -0.55, y: 0.35, r: 0.18, fill: C.brass, stroke: C.darkSteel, width: 0.03 },
      { part: 'flamer', shape: 'poly', points: [[0.5, -0.4], [1.2, -0.48], [1.2, -0.32], [0.5, -0.3]], fill: C.darkSteel },
      { part: 'flame', shape: 'poly', points: [[1.2, -0.45], [1.55, -0.6], [1.45, -0.4], [1.55, -0.2], [1.2, -0.35]], fill: linearGradient([1.2, -0.4], [1.55, -0.4], ['#ffe66d', C.fire]) },
      { part: 'rider', shape: 'ellipse', x: -0.15, y: 0, rx: 0.4, ry: 0.4, fill: C.darkBrown },
      { part: 'rider', shape: 'circle', x: 0.25, y: -0.32, r: 0.11, fill: C.darkBrown },
      { part: 'rider', shape: 'circle', x: 0.25, y: 0.32, r: 0.11, fill: C.darkBrown },
      ...bearHead(0.2, 0, 0.85, C.darkBrown, 'head', C.brass),
    ],
    anim: {
      idle: [bob('bike', 0.4, 0.015), bob('head')],
      move: [bob('bike', 0.2, 0.025), sway('rider', 0.8, 3)],
      attack: [{ part: 'flame', period: 0.3, keys: [{ t: 0, scale: 0.8 }, { t: 0.5, scale: 1.3 }, { t: 1, scale: 0.8 }] }],
      death: [
        { part: 'bike', period: 0.55, keys: [{ t: 0, rotate: 0, scale: 1, alpha: 1 }, { t: 1, rotate: 65, scale: 0.7, alpha: 0 }] },
        { part: 'rider', period: 0.55, keys: [{ t: 0, dx: 0, dy: 0, alpha: 1 }, { t: 1, dx: 0.35, dy: -0.25, alpha: 0 }] },
      ],
    },
  },
  sound: { attack: S.flame, death: S.crash, ready: S.steam },
});

const kegWeapon = {
  name: 'Powder Keg', damage: 80, cooldown: 10, range: 5, targets: 'both' as const,
  splash: { radius: 1.75, falloff: 'linear' as const }, projectile: { speed: 16, look: 'shell' as const },
};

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
          { part: 'mound', shape: 'ellipse', x: 0, y: 0, rx: 0.9, ry: 0.75, fill: radialGradient(0, 0, 0.9, [C.wood, C.darkWood]) },
          { part: 'helm', shape: 'circle', x: 0.2, y: 0, r: 0.28, fill: 'team', stroke: C.brass, width: 0.05 },
          { part: 'keg', shape: 'circle', x: -0.35, y: 0, r: 0.3, fill: C.wood, stroke: C.darkWood, width: 0.05 },
          { part: 'fuse', shape: 'curve', start: [-0.35, 0], segments: [{ cp1: [-0.55, -0.25], cp2: [-0.75, 0.25], to: [-0.95, 0.05] }], stroke: C.fire, width: 0.05 },
        ],
        anim: {
          idle: [{ part: 'fuse', period: 0.35, keys: [{ t: 0, scale: 0.9 }, { t: 0.5, scale: 1.2 }, { t: 1, scale: 0.9 }] }],
          attack: [lunge('keg', 0.5, 0.35)],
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
      { part: 'body', shape: 'ellipse', x: -0.15, y: 0, rx: 0.5, ry: 0.45, fill: C.sun },
      { part: 'keg', shape: 'circle', x: -0.5, y: 0, r: 0.32, fill: C.wood, stroke: C.darkWood, width: 0.05 },
      { part: 'keg', shape: 'line', from: [-0.5, -0.32], to: [-0.5, 0.32], stroke: 'team', width: 0.08 },
      { part: 'fuse', shape: 'curve', start: [-0.5, 0], segments: [{ cp1: [-0.68, -0.18], to: [-0.85, 0.2] }], stroke: C.fire, width: 0.04 },
      ...paws(0.3, 0.38, 0.13, C.sun),
      { part: 'shovel', shape: 'poly', points: [[0.35, 0.45], [0.9, 0.45], [1.05, 0.55], [0.9, 0.65], [0.35, 0.55]], fill: C.steel },
      ...bearHead(0.2, 0, 0.9, C.sun, 'head', 'team-light'),
    ],
    anim: {
      idle: [bob('head'), { part: 'fuse', period: 0.3, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.15 }, { t: 1, scale: 1 }] }],
      move: walk(0.4),
      attack: [lunge('keg', 0.8, 0.4)],
    },
  },
  sound: { attack: S.cannon, death: S.crash, ready: S.dig, ability: { 'dig-in': S.dig, 'dig-out': S.dig } },
});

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
          // Deployed outrigger braces
          { part: 'brace', shape: 'rect', x: -0.95, y: -1.15, w: 0.32, h: 2.3, round: 0.2, fill: C.darkSteel, stroke: C.brass, width: 0.04 },
          { part: 'brace', shape: 'rect', x: 0.35, y: -1.1, w: 0.28, h: 2.2, round: 0.2, fill: C.darkSteel, stroke: C.brass, width: 0.04 },
          { part: 'body', shape: 'ellipse', x: -0.15, y: 0, rx: 1.0, ry: 0.85, fill: C.kodiak },
          { part: 'body', shape: 'rect', x: -0.9, y: -0.72, w: 1.2, h: 1.44, round: 0.25, fill: linearGradient([-0.9, 0], [0.3, 0], [C.darkSteel, C.steel]), stroke: C.darkSteel, width: 0.05 },
          { part: 'body', shape: 'rect', x: -0.78, y: -0.72, w: 0.3, h: 1.44, fill: 'team' },
          { part: 'cannon', shape: 'circle', x: -0.35, y: 0, r: 0.42, fill: C.darkSteel, stroke: C.brass, width: 0.04 },
          { part: 'cannon', shape: 'rect', x: -0.35, y: -0.16, w: 1.75, h: 0.32, fill: C.darkSteel, stroke: C.nose, width: 0.03 },
          { part: 'cannon', shape: 'rect', x: 1.28, y: -0.22, w: 0.22, h: 0.44, fill: C.brass },
          ...bearHead(0.55, 0, 1.1, C.kodiak),
        ],
        anim: {
          idle: [breathe('body', 3.2)],
          attack: [recoil('cannon', 0.7, 0.38)],
          death: [
            { part: 'cannon', period: 0.65, keys: [{ t: 0, dx: 0, rotate: 0, alpha: 1 }, { t: 1, dx: -0.4, rotate: 38, alpha: 0 }] },
            { part: 'body', period: 0.65, keys: [{ t: 0, scale: 1, alpha: 1 }, { t: 1, scale: 0.75, alpha: 0 }] },
          ],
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
      ...paws(0.55, 0.7, 0.22, C.kodiak),
      { part: 'body', shape: 'ellipse', x: -0.15, y: 0, rx: 0.95, ry: 0.8, fill: C.kodiak },
      { part: 'body', shape: 'rect', x: -0.85, y: -0.65, w: 1.1, h: 1.3, round: 0.3, fill: C.steel, stroke: C.darkSteel, width: 0.05 },
      { part: 'body', shape: 'rect', x: -0.75, y: -0.65, w: 0.25, h: 1.3, fill: 'team' },
      { part: 'cannon', shape: 'circle', x: -0.3, y: 0, r: 0.35, fill: C.darkSteel },
      { part: 'cannon', shape: 'rect', x: -0.3, y: -0.12, w: 1.5, h: 0.24, fill: C.darkSteel, stroke: C.nose, width: 0.03 },
      { part: 'cannon', shape: 'rect', x: 1.1, y: -0.15, w: 0.15, h: 0.3, fill: C.brass },
      ...bearHead(0.6, 0, 1.2, C.kodiak),
    ],
    anim: {
      idle: [breathe('body', 2.6), bob('head', 2.2)],
      move: walk(0.7, 0.2),
      attack: [recoil('cannon', 0.6, 0.25)],
    },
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
      { part: 'wheels', shape: 'rect', x: -0.85, y: -0.8, w: 0.45, h: 0.22, round: 0.4, fill: C.nose },
      { part: 'wheels', shape: 'rect', x: -0.85, y: 0.58, w: 0.45, h: 0.22, round: 0.4, fill: C.nose },
      { part: 'wheels', shape: 'rect', x: 0.45, y: -0.8, w: 0.45, h: 0.22, round: 0.4, fill: C.nose },
      { part: 'wheels', shape: 'rect', x: 0.45, y: 0.58, w: 0.45, h: 0.22, round: 0.4, fill: C.nose },
      { part: 'hull', shape: 'rect', x: -1.0, y: -0.6, w: 2.0, h: 1.2, round: 0.25, fill: 'team', stroke: C.darkSteel, width: 0.05 },
      { part: 'hull', shape: 'circle', x: -0.75, y: 0.35, r: 0.15, fill: C.brass },
      { part: 'stack', shape: 'circle', x: -0.75, y: -0.35, r: 0.12, fill: C.darkSteel },
      ...bearHead(-0.15, 0, 0.9, C.brown, 'head', C.brass),
      { part: 'turret', shape: 'circle', x: 0.45, y: 0, r: 0.25, fill: C.darkSteel },
      { part: 'turret', shape: 'rect', x: 0.45, y: -0.07, w: 1.0, h: 0.14, fill: C.steel },
      { part: 'scope', shape: 'circle', x: 0.75, y: -0.22, r: 0.07, fill: '#e04040' },
    ],
    anim: {
      idle: [bob('head', 1.8), { part: 'scope', period: 1, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.4 }, { t: 1, scale: 1 }] }],
      move: [bob('hull', 0.2, 0.02), spin('stack', 0.4)],
      attack: [recoil('turret', 0.4, 0.12)],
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
      { part: 'foot-l', shape: 'rect', x: -0.55, y: 0.6, w: 0.9, h: 0.38, round: 0.15, fill: C.darkSteel, stroke: C.brass, width: 0.04 },
      { part: 'foot-r', shape: 'rect', x: -0.55, y: -0.98, w: 0.9, h: 0.38, round: 0.15, fill: C.darkSteel, stroke: C.brass, width: 0.04 },
      { part: 'hull', shape: 'rect', x: -0.85, y: -0.7, w: 1.45, h: 1.4, round: 0.3, fill: linearGradient([-0.85, 0], [0.6, 0], [C.darkSteel, C.steel]), stroke: C.brass, width: 0.05 },
      { part: 'hull', shape: 'rect', x: -0.7, y: -0.7, w: 0.3, h: 1.4, fill: 'team' },
      { part: 'stack', shape: 'circle', x: -0.6, y: 0, r: 0.2, fill: C.nose, stroke: C.brass, width: 0.04 },
      { part: 'flak', shape: 'rect', x: -0.2, y: -1.25, w: 0.7, h: 0.32, round: 0.1, fill: C.honey, stroke: C.darkSteel, width: 0.04 },
      { part: 'flak', shape: 'rect', x: -0.2, y: 0.93, w: 0.7, h: 0.32, round: 0.1, fill: C.honey, stroke: C.darkSteel, width: 0.04 },
      { part: 'fists', shape: 'rect', x: 0.45, y: -0.55, w: 0.95, h: 0.28, fill: C.darkSteel, stroke: C.brass, width: 0.03 },
      { part: 'fists', shape: 'rect', x: 0.45, y: 0.27, w: 0.95, h: 0.28, fill: C.darkSteel, stroke: C.brass, width: 0.03 },
      ...bearHead(0.25, 0, 0.9, C.kodiak),
    ],
    anim: {
      idle: [breathe('hull', 3), { part: 'stack', period: 1.2, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.15 }, { t: 1, scale: 1 }] }],
      move: [
        { part: 'foot-l', period: 0.9, keys: [{ t: 0, dx: 0.2 }, { t: 0.5, dx: -0.2 }, { t: 1, dx: 0.2 }] },
        { part: 'foot-r', period: 0.9, keys: [{ t: 0, dx: -0.2 }, { t: 0.5, dx: 0.2 }, { t: 1, dx: -0.2 }] },
      ],
      attack: [recoil('fists', 0.4, 0.2), recoil('flak', 0.3, 0.1)],
    },
  },
  sound: { attack: S.cannon, death: S.crash, ready: S.horn, ability: { harpoon: S.steam, flak: S.steam } },
});
`;export{e as default};
