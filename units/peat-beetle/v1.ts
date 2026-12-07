import { defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'peat-beetle',
  baseRace: 'bugs',
  unit: {
    name: 'Peat Beetle',
    desc: 'Moss-shelled mire beetle that darts along bog edges firing spore darts and hardening its carapace.',
    tier: 1,
    requires: ['mantid-den'],
    supply: 1.5,
    hp: 105,
    armor: 1,
    speed: 3.4,
    sight: 9,
    size: 'small',
    attributes: ['armored', 'bio'],
    weapons: [
      {
        name: 'Peat Spine',
        damage: 9,
        cooldown: 1.0,
        range: 3.8,
        targets: 'ground',
        bonus: { light: 4 },
        projectile: { speed: 18, look: 'spit' },
      },
    ],
    abilities: {
      mossShell: {
        name: 'Peat Carapace',
        desc: 'Tucks into damp bog armor for extra plating and steady footing.',
        target: 'self',
        cooldown: 15,
        effect: status({ armor: 2, speed: 0.25 }, 4),
      },
    },
    art: {
      parts: [
        { part: 'leg-fl', shape: 'line', from: [0.22, -0.34], to: [0.52, -0.74], stroke: '#233616', width: 0.1 },
        { part: 'leg-fr', shape: 'line', from: [0.22, 0.34], to: [0.52, 0.74], stroke: '#233616', width: 0.1 },
        { part: 'leg-ml', shape: 'line', from: [-0.08, -0.38], to: [-0.04, -0.82], stroke: '#233616', width: 0.1 },
        { part: 'leg-mr', shape: 'line', from: [-0.08, 0.38], to: [-0.04, 0.82], stroke: '#233616', width: 0.1 },
        { part: 'leg-bl', shape: 'line', from: [-0.36, -0.34], to: [-0.64, -0.72], stroke: '#233616', width: 0.1 },
        { part: 'leg-br', shape: 'line', from: [-0.36, 0.34], to: [-0.64, 0.72], stroke: '#233616', width: 0.1 },
        { part: 'shell', shape: 'ellipse', x: -0.06, y: 0, rx: 0.54, ry: 0.44, fill: linearGradient([-0.55, 0], [0.45, 0], ['#365923', '#7ab849']), stroke: '#1c2e12', width: 0.05 },
        { part: 'crest', shape: 'poly', points: [[-0.42, 0], [-0.06, -0.24], [0.22, 0], [-0.06, 0.24]], fill: 'team', stroke: '#1c2e12', width: 0.04 },
        { part: 'glow', shape: 'circle', x: -0.12, y: 0, r: 0.15, fill: radialGradient(-0.12, 0, 0.15, ['#ebffa8', '#78b83a']) },
        { part: 'head', shape: 'ellipse', x: 0.46, y: 0, rx: 0.2, ry: 0.26, fill: '#2c471b', stroke: '#1c2e12', width: 0.04 },
        { part: 'mandible-l', shape: 'poly', points: [[0.58, -0.14], [0.84, -0.22], [0.78, -0.04]], fill: '#a9e35d' },
        { part: 'mandible-r', shape: 'poly', points: [[0.58, 0.14], [0.84, 0.22], [0.78, 0.04]], fill: '#a9e35d' },
      ],
      anim: {
        idle: [
          { part: 'glow', period: 1.8, keys: [{ t: 0, scale: 0.92 }, { t: 0.5, scale: 1.15 }, { t: 1, scale: 0.92 }] },
        ],
        move: [
          { part: 'leg-fl', period: 0.38, keys: [{ t: 0, dx: 0.07 }, { t: 0.5, dx: -0.07 }, { t: 1, dx: 0.07 }] },
          { part: 'leg-mr', period: 0.38, keys: [{ t: 0, dx: 0.07 }, { t: 0.5, dx: -0.07 }, { t: 1, dx: 0.07 }] },
          { part: 'leg-bl', period: 0.38, keys: [{ t: 0, dx: 0.07 }, { t: 0.5, dx: -0.07 }, { t: 1, dx: 0.07 }] },
          { part: 'leg-fr', period: 0.38, keys: [{ t: 0, dx: -0.07 }, { t: 0.5, dx: 0.07 }, { t: 1, dx: -0.07 }] },
          { part: 'leg-ml', period: 0.38, keys: [{ t: 0, dx: -0.07 }, { t: 0.5, dx: 0.07 }, { t: 1, dx: -0.07 }] },
          { part: 'leg-br', period: 0.38, keys: [{ t: 0, dx: -0.07 }, { t: 0.5, dx: 0.07 }, { t: 1, dx: -0.07 }] },
        ],
        attack: [
          { part: 'head', period: 0.26, keys: [{ t: 0, dx: 0 }, { t: 0.35, dx: 0.12 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'triangle', freq: [460, 180], duration: 0.1, gain: 0.22 }],
      death: [{ wave: 'noise', duration: 0.3, gain: 0.28, filter: { type: 'lowpass', freq: 820 } }],
      ready: [{ wave: 'sine', freq: [340, 560], duration: 0.14, gain: 0.2 }],
      ability: {
        mossShell: [{ wave: 'triangle', freq: [240, 420], duration: 0.18, gain: 0.22 }],
      },
    },
  },
});
