import { area, damage, defineUnit, linearGradient, radialGradient, sequence, status } from '@slopwar/api';

export default defineUnit({
  id: 'anvil-beetle',
  baseRace: 'bugs',
  unit: {
    name: 'Anvil Beetle',
    desc: 'Heavy chitinous siege beetle with iron-hard jaws and a seismic shell slam.',
    tier: 2,
    requires: ['sand-pit', 'brood-lair'],
    supply: 2,
    hp: 215,
    armor: 3,
    speed: 2.85,
    sight: 9,
    size: 'large',
    attributes: ['armored', 'bio'],
    weapons: [
      {
        name: 'Crushing Jaws',
        damage: 20,
        cooldown: 1.3,
        range: 1,
        targets: 'ground',
        bonus: { armored: 10, structure: 12 },
      },
    ],
    abilities: {
      slam: {
        name: 'Seismic Slam',
        desc: 'Slams its iron-plated carapace into the ground, damaging and slowing nearby enemies.',
        target: 'self',
        cooldown: 18,
        only: { ground: true },
        effect: area(2.2, 'enemies', sequence(damage(14), status({ speed: -0.5 }, 2.5))),
      },
    },
    art: {
      parts: [
        { part: 'leg-fl', shape: 'line', from: [0.32, -0.45], to: [0.68, -0.95], stroke: '#2c3038', width: 0.13 },
        { part: 'leg-fr', shape: 'line', from: [0.32, 0.45], to: [0.68, 0.95], stroke: '#2c3038', width: 0.13 },
        { part: 'leg-ml', shape: 'line', from: [-0.05, -0.52], to: [0.02, -1.04], stroke: '#2c3038', width: 0.13 },
        { part: 'leg-mr', shape: 'line', from: [-0.05, 0.52], to: [0.02, 1.04], stroke: '#2c3038', width: 0.13 },
        { part: 'leg-bl', shape: 'line', from: [-0.42, -0.45], to: [-0.74, -0.92], stroke: '#2c3038', width: 0.13 },
        { part: 'leg-br', shape: 'line', from: [-0.42, 0.45], to: [-0.74, 0.92], stroke: '#2c3038', width: 0.13 },
        { part: 'jaw-l', shape: 'poly', points: [[0.56, -0.26], [1.08, -0.36], [1.18, -0.1], [0.76, -0.06]], fill: '#5d6573', stroke: '#1b1e24', width: 0.04 },
        { part: 'jaw-r', shape: 'poly', points: [[0.56, 0.26], [1.08, 0.36], [1.18, 0.1], [0.76, 0.06]], fill: '#5d6573', stroke: '#1b1e24', width: 0.04 },
        { part: 'abdomen', shape: 'ellipse', x: -0.2, y: 0, rx: 0.72, ry: 0.64, fill: linearGradient([-0.9, 0], [0.5, 0], ['#333944', '#6d7787']), stroke: '#16191f', width: 0.06 },
        { part: 'ridge', shape: 'rect', x: -0.78, y: -0.06, w: 1.08, h: 0.12, round: 0.05, fill: '#22262e' },
        { part: 'crest', shape: 'poly', points: [[-0.55, 0], [-0.15, -0.34], [0.22, 0], [-0.15, 0.34]], fill: 'team', stroke: '#1b1e24', width: 0.04 },
        { part: 'thorax', shape: 'ellipse', x: 0.44, y: 0, rx: 0.36, ry: 0.44, fill: radialGradient(0.48, 0, 0.42, ['#8b95a5', '#3c434f']), stroke: '#16191f', width: 0.05 },
        { part: 'horn', shape: 'poly', points: [[0.64, -0.1], [1.04, 0], [0.64, 0.1]], fill: '#c8a253', stroke: '#2b2210', width: 0.03 },
        { part: 'eye-l', shape: 'circle', x: 0.64, y: -0.24, r: 0.07, fill: '#ff9e2c' },
        { part: 'eye-r', shape: 'circle', x: 0.64, y: 0.24, r: 0.07, fill: '#ff9e2c' },
      ],
      anim: {
        idle: [
          { part: 'horn', period: 2, keys: [{ t: 0, dx: 0 }, { t: 0.5, dx: 0.04 }, { t: 1, dx: 0 }] },
        ],
        move: [
          { part: 'leg-fl', period: 0.38, keys: [{ t: 0, dx: 0.09 }, { t: 0.5, dx: -0.09 }, { t: 1, dx: 0.09 }] },
          { part: 'leg-mr', period: 0.38, keys: [{ t: 0, dx: 0.09 }, { t: 0.5, dx: -0.09 }, { t: 1, dx: 0.09 }] },
          { part: 'leg-bl', period: 0.38, keys: [{ t: 0, dx: 0.09 }, { t: 0.5, dx: -0.09 }, { t: 1, dx: 0.09 }] },
          { part: 'leg-fr', period: 0.38, keys: [{ t: 0, dx: -0.09 }, { t: 0.5, dx: 0.09 }, { t: 1, dx: -0.09 }] },
          { part: 'leg-ml', period: 0.38, keys: [{ t: 0, dx: -0.09 }, { t: 0.5, dx: 0.09 }, { t: 1, dx: -0.09 }] },
          { part: 'leg-br', period: 0.38, keys: [{ t: 0, dx: -0.09 }, { t: 0.5, dx: 0.09 }, { t: 1, dx: -0.09 }] },
        ],
        attack: [
          { part: 'jaw-l', period: 0.3, keys: [{ t: 0, rotate: 0 }, { t: 0.35, rotate: 16 }, { t: 1, rotate: 0 }] },
          { part: 'jaw-r', period: 0.3, keys: [{ t: 0, rotate: 0 }, { t: 0.35, rotate: -16 }, { t: 1, rotate: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [190, 85], duration: 0.16, gain: 0.28, filter: { type: 'lowpass', freq: 850 } }],
      death: [{ wave: 'noise', duration: 0.45, gain: 0.38, filter: { type: 'lowpass', freq: 650 } }],
      ready: [{ wave: 'triangle', freq: [160, 260], duration: 0.18, gain: 0.24, filter: { type: 'lowpass', freq: 900 } }],
      ability: {
        slam: [{ wave: 'noise', duration: 0.28, gain: 0.35, filter: { type: 'lowpass', freq: 520 } }],
      },
    },
  },
});
