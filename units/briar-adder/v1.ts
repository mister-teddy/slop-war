import { damage, defineUnit, linearGradient, radialGradient, zone } from '@slopwar/api';

export default defineUnit({
  id: 'briar-adder',
  baseRace: 'plants',
  unit: {
    name: 'Briar Adder',
    desc: 'A coiled thorn-vine serpent rooted in a glazed pot. Fires slowing venom fangs and pools caustic sap beneath advancing squads.',
    tier: 2,
    from: 'potting-grove',
    requires: ['elder-sunbloom'],
    supply: 2,
    hp: 180,
    armor: 1,
    speed: 3.25,
    sight: 10,
    size: 'medium',
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Venom Fang',
        damage: 13,
        cooldown: 1.05,
        range: 5,
        targets: 'both',
        bonus: { bio: 5 },
        slow: { amount: 0.25, duration: 2 },
        projectile: { speed: 17, look: 'spit' },
      },
    ],
    abilities: {
      sapPool: {
        name: 'Caustic Sap',
        desc: 'Spits a bubbling emerald venom slick that burns enemies standing inside for 4.5 seconds.',
        target: 'point',
        range: 6.5,
        cooldown: 20,
        effect: zone(1.8, 4.5, 'enemies', damage(6), 0.5),
      },
    },
    art: {
      parts: [
        { part: 'pot', shape: 'circle', x: 0, y: 0, r: 0.36, fill: linearGradient([-0.3, -0.3], [0.3, 0.3], ['#3a6e4c', '#183823']), stroke: '#0c1f12', width: 0.05 },
        { part: 'soil', shape: 'circle', x: 0, y: 0, r: 0.25, fill: '#2c1f14' },
        { part: 'coil-b', shape: 'ellipse', x: -0.08, y: 0, rx: 0.38, ry: 0.28, fill: radialGradient(0, 0, 0.38, ['#57cc68', '#1f5e32']), stroke: '#0d2916', width: 0.04 },
        { part: 'stripe', shape: 'rect', x: -0.22, y: -0.1, w: 0.26, h: 0.2, round: 0.08, fill: 'team' },
        { part: 'neck', shape: 'poly', points: [[0.08, -0.12], [0.46, -0.06], [0.46, 0.06], [0.08, 0.12]], fill: '#3aa853', stroke: '#0d2916', width: 0.04 },
        { part: 'hood', shape: 'poly', points: [[0.34, -0.24], [0.66, 0], [0.34, 0.24], [0.26, 0]], fill: '#82f279', stroke: '#0d2916', width: 0.04 },
        { part: 'tongue', shape: 'poly', points: [[0.64, -0.02], [0.84, -0.07], [0.74, 0], [0.84, 0.07], [0.64, 0.02]], fill: '#ff5268' },
        { part: 'eye-l', shape: 'circle', x: 0.48, y: -0.09, r: 0.05, fill: '#ffe14d' },
        { part: 'eye-r', shape: 'circle', x: 0.48, y: 0.09, r: 0.05, fill: '#ffe14d' },
      ],
      anim: {
        idle: [
          { part: 'hood', period: 1.2, keys: [{ t: 0, rotate: 0 }, { t: 0.5, rotate: 7 }, { t: 1, rotate: 0 }] },
          { part: 'tongue', period: 0.9, keys: [{ t: 0, dx: 0 }, { t: 0.4, dx: 0.07 }, { t: 1, dx: 0 }] },
        ],
        move: [
          { part: 'coil-b', period: 0.45, keys: [{ t: 0, rotate: -6 }, { t: 0.5, rotate: 6 }, { t: 1, rotate: -6 }] },
          { part: 'hood', period: 0.45, keys: [{ t: 0, rotate: 8 }, { t: 0.5, rotate: -8 }, { t: 1, rotate: 8 }] },
        ],
        attack: [
          { part: 'hood', period: 0.28, keys: [{ t: 0, dx: 0 }, { t: 0.35, dx: 0.18 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [760, 290], duration: 0.1, gain: 0.22, filter: { type: 'bandpass', freq: 1500 } }],
      death: [{ wave: 'noise', duration: 0.32, gain: 0.28, filter: { type: 'lowpass', freq: 900 } }],
      ready: [{ wave: 'triangle', freq: [420, 740], duration: 0.14, gain: 0.2 }],
      ability: {
        sapPool: [{ wave: 'saw', freq: [520, 220], duration: 0.22, gain: 0.22, filter: { type: 'bandpass', freq: 1100 } }],
      },
    },
  },
});
