import { area, damage, defineUnit, linearGradient, radialGradient, sequence, status } from '@slopwar/api';

export default defineUnit({
  id: 'scarlet-thorn',
  baseRace: 'plants',
  unit: {
    name: 'Scarlet Thorn',
    desc: 'Swift crimson briar-runner that fires barbed thorns on the move and lashes nearby foes.',
    tier: 2,
    from: 'potting-grove',
    requires: ['elder-sunbloom'],
    supply: 2,
    hp: 155,
    armor: 1,
    speed: 3.55,
    sight: 10,
    size: 'medium',
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Barbed Thorns',
        damage: 9,
        hits: 2,
        cooldown: 1.05,
        range: 5.5,
        targets: 'both',
        fireWhileMoving: true,
        bonus: { light: 3 },
        projectile: { speed: 22, look: 'spike' },
      },
    ],
    abilities: {
      lash: {
        name: 'Briar Lash',
        desc: 'Whips a ring of crimson thorns around itself, damaging and slowing nearby ground foes.',
        target: 'self',
        cooldown: 16,
        only: { ground: true },
        effect: area(2.4, 'enemies', sequence(damage(12), status({ speed: -0.35 }, 2.5))),
      },
    },
    art: {
      parts: [
        { part: 'pot', shape: 'circle', x: 0, y: 0, r: 0.56, fill: linearGradient([-0.5, 0], [0.5, 0], ['#964526', '#c96b3b']), stroke: '#4d2010', width: 0.05 },
        { part: 'soil', shape: 'circle', x: 0, y: 0, r: 0.42, fill: '#3d2514' },
        { part: 'vine-l', shape: 'curve', start: [-0.1, -0.25], segments: [{ cp1: [-0.45, -0.78], to: [0.18, -0.82] }], stroke: '#4a8c2a', width: 0.1 },
        { part: 'vine-r', shape: 'curve', start: [-0.1, 0.25], segments: [{ cp1: [-0.45, 0.78], to: [0.18, 0.82] }], stroke: '#4a8c2a', width: 0.1 },
        { part: 'petal-tl', shape: 'ellipse', x: -0.26, y: -0.34, rx: 0.34, ry: 0.16, rotate: -38, fill: '#d91e36', stroke: '#590814', width: 0.04 },
        { part: 'petal-bl', shape: 'ellipse', x: -0.26, y: 0.34, rx: 0.34, ry: 0.16, rotate: 38, fill: '#d91e36', stroke: '#590814', width: 0.04 },
        { part: 'petal-tr', shape: 'ellipse', x: 0.26, y: -0.34, rx: 0.34, ry: 0.16, rotate: 38, fill: '#ff4757', stroke: '#590814', width: 0.04 },
        { part: 'petal-br', shape: 'ellipse', x: 0.26, y: 0.34, rx: 0.34, ry: 0.16, rotate: -38, fill: '#ff4757', stroke: '#590814', width: 0.04 },
        { part: 'core', shape: 'circle', x: 0.04, y: 0, r: 0.36, fill: radialGradient(0.1, 0, 0.38, ['#ff6b7a', '#8c1022']), stroke: '#450610', width: 0.04 },
        { part: 'crest', shape: 'ellipse', x: -0.14, y: 0, rx: 0.2, ry: 0.28, fill: 'team', stroke: '#450610', width: 0.03 },
        { part: 'thorn-nose', shape: 'poly', points: [[0.34, -0.1], [0.76, 0], [0.34, 0.1]], fill: '#ffe8a3', stroke: '#590814', width: 0.03 },
        { part: 'eye-l', shape: 'circle', x: 0.22, y: -0.15, r: 0.07, fill: '#fff59d', stroke: '#450610', width: 0.025 },
        { part: 'eye-r', shape: 'circle', x: 0.22, y: 0.15, r: 0.07, fill: '#fff59d', stroke: '#450610', width: 0.025 },
      ],
      anim: {
        idle: [
          { part: 'vine-l', period: 1.5, keys: [{ t: 0, rotate: -8 }, { t: 0.5, rotate: 8 }, { t: 1, rotate: -8 }] },
          { part: 'vine-r', period: 1.5, keys: [{ t: 0, rotate: 8 }, { t: 0.5, rotate: -8 }, { t: 1, rotate: 8 }] },
        ],
        move: [
          { part: 'pot', period: 0.4, keys: [{ t: 0, rotate: -6 }, { t: 0.5, rotate: 6 }, { t: 1, rotate: -6 }] },
          { part: 'thorn-nose', period: 0.4, keys: [{ t: 0, dx: 0 }, { t: 0.5, dx: 0.06 }, { t: 1, dx: 0 }] },
        ],
        attack: [
          { part: 'thorn-nose', period: 0.26, keys: [{ t: 0, dx: 0 }, { t: 0.35, dx: 0.18 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [760, 320], duration: 0.09, gain: 0.2, filter: { type: 'bandpass', freq: 1500 } }],
      death: [{ wave: 'noise', duration: 0.32, gain: 0.26, filter: { type: 'lowpass', freq: 800 } }],
      ready: [{ wave: 'triangle', freq: [480, 780], duration: 0.15, gain: 0.2 }],
      ability: {
        lash: [{ wave: 'saw', freq: [360, 820], duration: 0.2, gain: 0.24, filter: { type: 'bandpass', freq: 1300 } }],
      },
    },
  },
});
