import { barrier, defineUnit, linearGradient, radialGradient, sequence, status } from '@slopwar/api';

export default defineUnit({
  id: 'cobalt-lotus',
  baseRace: 'plants',
  unit: {
    name: 'Cobalt Lotus',
    desc: 'Storm-charged potted bloom that hurls piercing sapphire petals and raises a static petal ward.',
    tier: 2,
    from: 'potting-grove',
    requires: ['elder-sunbloom'],
    supply: 2,
    hp: 150,
    armor: 1,
    speed: 3.35,
    sight: 10,
    size: 'medium',
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Sapphire Petals',
        damage: 13,
        cooldown: 1.05,
        range: 6.0,
        targets: 'both',
        bonus: { armored: 6 },
        projectile: { speed: 24, look: 'orb' },
      },
    ],
    abilities: {
      'gale-bloom': {
        name: 'Gale Bloom',
        desc: 'Surrounds the lotus in a storm barrier and accelerates petal fire.',
        target: 'self',
        cooldown: 16,
        effect: sequence(barrier(30, 4), status({ speed: 0.25, attackSpeed: 0.25 }, 3.5)),
      },
    },
    art: {
      parts: [
        { part: 'pot', shape: 'circle', x: 0, y: 0, r: 0.48, fill: radialGradient(0, 0, 0.48, ['#334155', '#0f172a']), stroke: '#020617', width: 0.05 },
        { part: 'leaf-l', shape: 'ellipse', x: -0.22, y: -0.42, rx: 0.34, ry: 0.16, fill: linearGradient([-0.5, -0.4], [0.1, -0.4], ['#1e3a8a', '#38bdf8']), stroke: '#0f172a', width: 0.04 },
        { part: 'leaf-r', shape: 'ellipse', x: -0.22, y: 0.42, rx: 0.34, ry: 0.16, fill: linearGradient([-0.5, 0.4], [0.1, 0.4], ['#1e3a8a', '#38bdf8']), stroke: '#0f172a', width: 0.04 },
        { part: 'petal-n', shape: 'poly', points: [[0.15, -0.22], [0.68, 0], [0.15, 0.22]], fill: linearGradient([0.15, 0], [0.68, 0], ['#2563eb', '#a5f3fc']), stroke: '#0f285e', width: 0.04 },
        { part: 'petal-w', shape: 'poly', points: [[-0.08, -0.18], [-0.58, -0.34], [-0.24, 0.04]], fill: '#1d4ed8', stroke: '#0f285e', width: 0.04 },
        { part: 'petal-e', shape: 'poly', points: [[-0.08, 0.18], [-0.58, 0.34], [-0.24, -0.04]], fill: '#1d4ed8', stroke: '#0f285e', width: 0.04 },
        { part: 'stripe', shape: 'circle', x: 0, y: 0, r: 0.24, fill: 'team' },
        { part: 'core', shape: 'circle', x: 0.08, y: 0, r: 0.15, fill: radialGradient(0.08, 0, 0.15, ['#ecfeff', '#22d3ee']) },
      ],
      anim: {
        idle: [
          { part: 'core', period: 1.5, keys: [{ t: 0, scale: 0.9 }, { t: 0.5, scale: 1.2 }, { t: 1, scale: 0.9 }] },
          { part: 'petal-n', period: 1.6, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.07 }, { t: 1, scale: 1 }] },
        ],
        move: [
          { part: 'leaf-l', period: 0.5, keys: [{ t: 0, rotate: -6 }, { t: 0.5, rotate: 6 }, { t: 1, rotate: -6 }] },
          { part: 'leaf-r', period: 0.5, keys: [{ t: 0, rotate: 6 }, { t: 0.5, rotate: -6 }, { t: 1, rotate: 6 }] },
        ],
        attack: [
          { part: 'core', period: 0.3, keys: [{ t: 0, scale: 1 }, { t: 0.35, scale: 1.4 }, { t: 1, scale: 1 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'triangle', freq: [960, 460], duration: 0.1, gain: 0.2 }],
      death: [{ wave: 'noise', duration: 0.3, gain: 0.25, filter: { type: 'lowpass', freq: 850 } }],
      ready: [{ wave: 'sine', freq: [540, 920], duration: 0.15, gain: 0.2 }],
      ability: {
        'gale-bloom': [{ wave: 'sine', freq: [600, 1080], duration: 0.22, gain: 0.22 }],
      },
    },
  },
});
