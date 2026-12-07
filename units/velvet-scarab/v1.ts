import { area, barrier, defineUnit, linearGradient, radialGradient, sequence, status } from '@slopwar/api';

export default defineUnit({
  id: 'velvet-scarab',
  baseRace: 'bugs',
  unit: {
    name: 'Velvet Scarab',
    desc: 'Plush crimson-shelled reef beetle that spits caustic mist and raises a velvet nacre barrier.',
    tier: 2,
    requires: ['termite-mound', 'brood-lair'],
    supply: 2,
    hp: 145,
    armor: 2,
    speed: 3.15,
    sight: 9,
    size: 'medium',
    attributes: ['armored', 'bio'],
    weapons: [
      {
        name: 'Caustic Spray',
        damage: 13,
        cooldown: 1.3,
        range: 4.5,
        targets: 'ground',
        bonus: { light: 5 },
        projectile: { speed: 15, look: 'spit' },
      },
    ],
    abilities: {
      'velvet-mantle': {
        name: 'Velvet Mantle',
        desc: 'Hardens its plush carapace with a barrier while slowing nearby ground foes.',
        target: 'self',
        cooldown: 16,
        effect: sequence(barrier(30, 5), area(2.2, 'enemies', status({ speed: -0.3 }, 3))),
      },
    },
    art: {
      parts: [
        { part: 'leg-fl', shape: 'line', from: [0.18, -0.3], to: [0.46, -0.62], stroke: '#521024', width: 0.07 },
        { part: 'leg-fr', shape: 'line', from: [0.18, 0.3], to: [0.46, 0.62], stroke: '#521024', width: 0.07 },
        { part: 'leg-ml', shape: 'line', from: [-0.04, -0.34], to: [-0.04, -0.68], stroke: '#521024', width: 0.07 },
        { part: 'leg-mr', shape: 'line', from: [-0.04, 0.34], to: [-0.04, 0.68], stroke: '#521024', width: 0.07 },
        { part: 'leg-bl', shape: 'line', from: [-0.26, -0.3], to: [-0.52, -0.58], stroke: '#521024', width: 0.07 },
        { part: 'leg-br', shape: 'line', from: [-0.26, 0.3], to: [-0.52, 0.58], stroke: '#521024', width: 0.07 },
        { part: 'pincer-l', shape: 'poly', points: [[0.48, -0.1], [0.8, -0.26], [0.64, -0.04]], fill: '#f4a261', stroke: '#3a0a18', width: 0.04 },
        { part: 'pincer-r', shape: 'poly', points: [[0.48, 0.1], [0.8, 0.26], [0.64, 0.04]], fill: '#f4a261', stroke: '#3a0a18', width: 0.04 },
        { part: 'shell', shape: 'ellipse', x: -0.06, y: 0, rx: 0.58, ry: 0.44, fill: radialGradient(0.05, 0, 0.58, ['#c9184a', '#590d22']), stroke: '#2b0510', width: 0.05 },
        { part: 'elytra-l', shape: 'ellipse', x: -0.14, y: -0.18, rx: 0.4, ry: 0.16, fill: linearGradient([-0.5, -0.2], [0.2, -0.1], ['#800f2f', '#ff4d6d']), stroke: '#3a0a18', width: 0.03 },
        { part: 'elytra-r', shape: 'ellipse', x: -0.14, y: 0.18, rx: 0.4, ry: 0.16, fill: linearGradient([-0.5, 0.2], [0.2, 0.1], ['#800f2f', '#ff4d6d']), stroke: '#3a0a18', width: 0.03 },
        { part: 'crest', shape: 'circle', x: 0.18, y: 0, r: 0.17, fill: 'team' },
        { part: 'head', shape: 'ellipse', x: 0.42, y: 0, rx: 0.18, ry: 0.2, fill: '#47091b', stroke: '#2b0510', width: 0.04 },
        { part: 'eye-l', shape: 'circle', x: 0.5, y: -0.11, r: 0.045, fill: '#ffd166' },
        { part: 'eye-r', shape: 'circle', x: 0.5, y: 0.11, r: 0.045, fill: '#ffd166' },
      ],
      anim: {
        idle: [
          { part: 'crest', period: 1.5, keys: [{ t: 0, scale: 0.94 }, { t: 0.5, scale: 1.1 }, { t: 1, scale: 0.94 }] },
        ],
        move: [
          { part: 'leg-fl', period: 0.4, keys: [{ t: 0, rotate: -10 }, { t: 0.5, rotate: 10 }, { t: 1, rotate: -10 }] },
          { part: 'leg-fr', period: 0.4, keys: [{ t: 0, rotate: 10 }, { t: 0.5, rotate: -10 }, { t: 1, rotate: 10 }] },
        ],
        attack: [
          { part: 'pincer-l', period: 0.3, keys: [{ t: 0, rotate: 0 }, { t: 0.4, rotate: 18 }, { t: 1, rotate: 0 }] },
          { part: 'pincer-r', period: 0.3, keys: [{ t: 0, rotate: 0 }, { t: 0.4, rotate: -18 }, { t: 1, rotate: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [520, 220], duration: 0.12, gain: 0.22 }],
      death: [{ wave: 'noise', duration: 0.35, gain: 0.3, filter: { type: 'lowpass', freq: 700 } }],
      ready: [{ wave: 'triangle', freq: [340, 620], duration: 0.16, gain: 0.2 }],
      ability: {
        'velvet-mantle': [{ wave: 'sine', freq: [380, 720], duration: 0.24, gain: 0.22 }],
      },
    },
  },
});
