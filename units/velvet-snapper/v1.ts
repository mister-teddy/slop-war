import { area, defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'velvet-snapper',
  baseRace: 'fish',
  unit: {
    name: 'Velvet Snapper',
    desc: 'Armored reef duelist with crushing pincers and a tidal shockwave.',
    tier: 2,
    from: 'grotto',
    requires: ['tide-archive'],
    supply: 2,
    hp: 90,
    shields: 75,
    armor: 1,
    speed: 3.1,
    sight: 9,
    size: 'medium',
    attributes: ['armored', 'bio'],
    weapons: [
      {
        name: 'Velvet Pincers',
        damage: 17,
        cooldown: 1.15,
        range: 0.9,
        targets: 'ground',
        bonus: { armored: 8 },
      },
    ],
    abilities: {
      surge: {
        name: 'Tidal Snap',
        desc: 'Slams the reef, slowing nearby ground and air foes.',
        target: 'self',
        cooldown: 18,
        effect: area(2, 'enemies', status({ speed: -0.45 }, 3)),
      },
    },
    art: {
      parts: [
        { part: 'leg-l', shape: 'line', from: [-0.25, -0.45], to: [-0.65, -0.9], stroke: '#7a1930', width: 0.12 },
        { part: 'leg-r', shape: 'line', from: [-0.25, 0.45], to: [-0.65, 0.9], stroke: '#7a1930', width: 0.12 },
        { part: 'leg-l', shape: 'line', from: [0.05, -0.5], to: [-0.25, -1.0], stroke: '#7a1930', width: 0.12 },
        { part: 'leg-r', shape: 'line', from: [0.05, 0.5], to: [-0.25, 1.0], stroke: '#7a1930', width: 0.12 },
        { part: 'shell', shape: 'ellipse', x: -0.1, y: 0, rx: 0.65, ry: 0.72, fill: radialGradient(-0.1, 0, 0.72, ['#c42b4f', '#5e0f24']), stroke: '#3a0815', width: 0.06 },
        { part: 'crest', shape: 'poly', points: [[-0.45, 0], [-0.1, -0.35], [0.25, 0], [-0.1, 0.35]], fill: 'team' },
        { part: 'lclaw', shape: 'ellipse', x: 0.68, y: -0.52, rx: 0.38, ry: 0.24, rotate: -18, fill: linearGradient([0.35, -0.5], [1.0, -0.5], ['#a61e3e', '#ff6384']), stroke: '#3a0815', width: 0.05 },
        { part: 'rclaw', shape: 'ellipse', x: 0.68, y: 0.52, rx: 0.38, ry: 0.24, rotate: 18, fill: linearGradient([0.35, 0.5], [1.0, 0.5], ['#a61e3e', '#ff6384']), stroke: '#3a0815', width: 0.05 },
        { part: 'eye', shape: 'circle', x: 0.45, y: -0.22, r: 0.1, fill: '#aef7ff' },
        { part: 'eye', shape: 'circle', x: 0.45, y: 0.22, r: 0.1, fill: '#aef7ff' },
      ],
      anim: {
        idle: [
          { part: 'shell', period: 2.2, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.04 }, { t: 1, scale: 1 }] },
        ],
        move: [
          { part: 'leg-l', period: 0.35, keys: [{ t: 0, dx: -0.06 }, { t: 0.5, dx: 0.08 }, { t: 1, dx: -0.06 }] },
          { part: 'leg-r', period: 0.35, keys: [{ t: 0, dx: 0.08 }, { t: 0.5, dx: -0.06 }, { t: 1, dx: 0.08 }] },
        ],
        attack: [
          { part: 'lclaw', period: 0.4, keys: [{ t: 0, dx: 0 }, { t: 0.4, dx: 0.22 }, { t: 1, dx: 0 }] },
          { part: 'rclaw', period: 0.4, keys: [{ t: 0, dx: 0 }, { t: 0.4, dx: 0.22 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'square', freq: [340, 120], duration: 0.14, gain: 0.25, filter: { type: 'lowpass', freq: 1400 } }],
      death: [{ wave: 'noise', duration: 0.35, gain: 0.32, filter: { type: 'lowpass', freq: 800 } }],
      ready: [{ wave: 'sine', freq: [480, 720], duration: 0.18, gain: 0.22 }],
      ability: {
        surge: [{ wave: 'saw', freq: [260, 90], duration: 0.28, gain: 0.3, filter: { type: 'lowpass', freq: 950 } }],
      },
    },
  },
});
