import { defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'crimson-nautilus',
  baseRace: 'fish',
  unit: {
    name: 'Crimson Nautilus',
    desc: 'Armored spiral-shell artillery that fires pressurized brine bolts and braces behind nacre.',
    tier: 2,
    from: 'grotto',
    requires: ['tide-archive'],
    supply: 2,
    hp: 95,
    shields: 70,
    armor: 1,
    speed: 3.1,
    sight: 10,
    size: 'medium',
    attributes: ['armored', 'bio'],
    weapons: [
      {
        name: 'Brine Cannon',
        damage: 15,
        cooldown: 1.35,
        range: 6.5,
        targets: 'ground',
        bonus: { armored: 8 },
        projectile: { speed: 20, look: 'bubble' },
      },
    ],
    abilities: {
      brace: {
        name: 'Nacre Brace',
        desc: 'Tucks inside its spiral shell for +3 armor and rapid shield recovery.',
        target: 'self',
        cooldown: 16,
        effect: status({ armor: 3, hot: 6 }, 4),
      },
    },
    art: {
      parts: [
        { part: 'tent-t', shape: 'curve', start: [0.35, -0.2], segments: [{ cp1: [0.75, -0.5], to: [1.05, -0.32] }], stroke: '#e85d75', width: 0.1 },
        { part: 'tent-m', shape: 'curve', start: [0.4, 0], segments: [{ cp1: [0.8, -0.08], to: [1.12, 0.04] }], stroke: '#ff7a8a', width: 0.11 },
        { part: 'tent-b', shape: 'curve', start: [0.35, 0.2], segments: [{ cp1: [0.75, 0.5], to: [1.05, 0.32] }], stroke: '#e85d75', width: 0.1 },
        { part: 'mantle', shape: 'ellipse', x: 0.28, y: 0, rx: 0.34, ry: 0.3, fill: '#b82542', stroke: '#3a0b16', width: 0.04 },
        { part: 'shell', shape: 'circle', x: -0.22, y: 0, r: 0.68, fill: radialGradient(-0.3, -0.1, 0.72, ['#ff6b7a', '#7c1026']), stroke: '#3a0b16', width: 0.05 },
        { part: 'crest', shape: 'ellipse', x: -0.1, y: 0, rx: 0.42, ry: 0.52, fill: 'team', stroke: '#3a0b16', width: 0.03 },
        { part: 'spiral-outer', shape: 'circle', x: -0.34, y: 0, r: 0.34, fill: linearGradient([-0.68, 0], [0, 0], ['#ffd2b3', '#c9344c']), stroke: '#3a0b16', width: 0.04 },
        { part: 'spiral-core', shape: 'circle', x: -0.38, y: 0, r: 0.14, fill: '#fff1d6', stroke: '#7c1026', width: 0.03 },
        { part: 'nozzle', shape: 'rect', x: 0.44, y: -0.12, w: 0.48, h: 0.24, round: 0.08, fill: '#3d1522', stroke: '#ff96a3', width: 0.03 },
        { part: 'eye', shape: 'circle', x: 0.42, y: -0.22, r: 0.1, fill: '#ffe885', stroke: '#3a0b16', width: 0.03 },
      ],
      anim: {
        idle: [
          { part: 'tent-t', period: 1.6, keys: [{ t: 0, rotate: -6 }, { t: 0.5, rotate: 8 }, { t: 1, rotate: -6 }] },
          { part: 'tent-b', period: 1.6, keys: [{ t: 0, rotate: 6 }, { t: 0.5, rotate: -8 }, { t: 1, rotate: 6 }] },
        ],
        move: [
          { part: 'shell', period: 0.6, keys: [{ t: 0, dx: 0 }, { t: 0.5, dx: -0.08 }, { t: 1, dx: 0 }] },
          { part: 'tent-m', period: 0.5, keys: [{ t: 0, rotate: -10 }, { t: 0.5, rotate: 10 }, { t: 1, rotate: -10 }] },
        ],
        attack: [
          { part: 'nozzle', period: 0.35, keys: [{ t: 0, dx: 0 }, { t: 0.3, dx: -0.16 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'triangle', freq: [480, 160], duration: 0.16, gain: 0.28, filter: { type: 'lowpass', freq: 1100 } }],
      death: [{ wave: 'noise', duration: 0.35, gain: 0.3, filter: { type: 'lowpass', freq: 650 } }],
      ready: [{ wave: 'sine', freq: [360, 580], duration: 0.18, gain: 0.22 }],
      ability: {
        brace: [{ wave: 'sine', freq: [300, 720], duration: 0.24, gain: 0.24 }],
      },
    },
  },
});
