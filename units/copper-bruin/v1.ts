import { area, damage, defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'copper-bruin',
  baseRace: 'bears',
  unit: {
    name: 'Copper Bruin',
    desc: 'Copper-armored timber bruiser that cleaves frontlines and slams the earth.',
    tier: 2,
    from: 'bunkhouse',
    requires: ['armory'],
    supply: 2,
    hp: 155,
    armor: 2,
    speed: 3.1,
    sight: 9,
    size: 'medium',
    attributes: ['armored', 'bio'],
    weapons: [
      {
        name: 'Copper Cleaver',
        damage: 18,
        cooldown: 1.05,
        range: 1.2,
        targets: 'ground',
        bonus: { light: 6 },
      },
    ],
    abilities: {
      slam: {
        name: 'Earth Slam',
        desc: 'Smashes the ground around it, damaging nearby foes.',
        target: 'self',
        cooldown: 16,
        effect: area(2.2, 'enemies', damage(24, { armored: 10 })),
      },
      forgeGuard: {
        name: 'Copper Plating',
        desc: 'Locks shoulder plates for +2 armor and brief healing.',
        target: 'self',
        cooldown: 20,
        effect: status({ armor: 2, hot: 5 }, 4),
      },
    },
    art: {
      parts: [
        { part: 'body', shape: 'ellipse', x: -0.1, y: 0, rx: 0.62, ry: 0.56, fill: radialGradient(-0.1, 0, 0.64, ['#d97b43', '#6e3214']), stroke: '#2b1206', width: 0.05 },
        { part: 'plate', shape: 'rect', x: -0.46, y: -0.44, w: 0.62, h: 0.88, round: 0.22, fill: linearGradient([-0.46, 0], [0.16, 0], ['#96451e', '#e38d59']), stroke: '#2b1206', width: 0.04 },
        { part: 'crest', shape: 'rect', x: -0.32, y: -0.16, w: 0.34, h: 0.32, round: 0.08, fill: 'team' },
        { part: 'paw-l', shape: 'circle', x: 0.32, y: -0.46, r: 0.16, fill: '#5c2a12', stroke: '#2b1206', width: 0.03 },
        { part: 'paw-r', shape: 'circle', x: 0.32, y: 0.46, r: 0.16, fill: '#5c2a12', stroke: '#2b1206', width: 0.03 },
        { part: 'axe-haft', shape: 'rect', x: 0.18, y: 0.36, w: 0.82, h: 0.11, round: 0.04, fill: '#472512' },
        { part: 'axe-blade', shape: 'poly', points: [[0.76, 0.22], [1.14, 0.34], [1.06, 0.66], [0.74, 0.52]], fill: linearGradient([0.74, 0.22], [1.14, 0.66], ['#f5b882', '#9e471e']), stroke: '#2b1206', width: 0.04 },
        { part: 'head', shape: 'circle', x: 0.34, y: 0, r: 0.32, fill: '#7d3a18', stroke: '#2b1206', width: 0.04 },
        { part: 'ear-l', shape: 'circle', x: 0.24, y: -0.28, r: 0.11, fill: '#5c2a12' },
        { part: 'ear-r', shape: 'circle', x: 0.24, y: 0.28, r: 0.11, fill: '#5c2a12' },
        { part: 'snout', shape: 'ellipse', x: 0.54, y: 0, rx: 0.16, ry: 0.14, fill: '#d6976c' },
      ],
      anim: {
        idle: [
          { part: 'body', period: 2, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.04 }, { t: 1, scale: 1 }] },
        ],
        move: [
          { part: 'paw-l', period: 0.45, keys: [{ t: 0, dx: -0.08 }, { t: 0.5, dx: 0.08 }, { t: 1, dx: -0.08 }] },
          { part: 'paw-r', period: 0.45, keys: [{ t: 0, dx: 0.08 }, { t: 0.5, dx: -0.08 }, { t: 1, dx: 0.08 }] },
        ],
        attack: [
          { part: 'axe-blade', period: 0.32, keys: [{ t: 0, rotate: -18 }, { t: 0.45, rotate: 24 }, { t: 1, rotate: -18 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [260, 95], duration: 0.16, gain: 0.3, filter: { type: 'lowpass', freq: 900 } }],
      death: [{ wave: 'noise', duration: 0.38, gain: 0.34, filter: { type: 'lowpass', freq: 620 } }],
      ready: [{ wave: 'triangle', freq: [220, 360], duration: 0.2, gain: 0.24 }],
      ability: {
        slam: [{ wave: 'noise', duration: 0.26, gain: 0.32, filter: { type: 'lowpass', freq: 500 } }],
        forgeGuard: [{ wave: 'sine', freq: [280, 560], duration: 0.22, gain: 0.22 }],
      },
    },
  },
});
