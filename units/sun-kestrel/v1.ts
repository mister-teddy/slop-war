import { defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'sun-kestrel',
  baseRace: 'birds',
  unit: {
    name: 'Sun Kestrel',
    desc: 'Agile golden sky-hunter that fires feather darts on the wing and dives with a solar tailwind.',
    tier: 1,
    from: 'roost',
    supply: 1.5,
    air: true,
    hp: 85,
    armor: 0,
    speed: 4.5,
    sight: 11,
    size: 'small',
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Sunburst Darts',
        damage: 9,
        cooldown: 1.0,
        range: 4.5,
        targets: 'both',
        bonus: { light: 3 },
        fireWhileMoving: true,
        projectile: { speed: 22, look: 'feather' },
      },
    ],
    abilities: {
      tailwind: {
        name: 'Solar Tailwind',
        desc: 'Catches a warm thermal for burst flight speed and faster feather volleys.',
        target: 'self',
        cooldown: 14,
        effect: status({ speed: 0.35, attackSpeed: 0.25 }, 3.5),
      },
    },
    art: {
      parts: [
        { part: 'tail', shape: 'poly', points: [[-0.45, 0], [-1.05, -0.28], [-0.92, 0], [-1.05, 0.28]], fill: 'team-dark', stroke: '#4a290c', width: 0.03 },
        { part: 'wing-l', shape: 'poly', points: [[0.18, -0.18], [-0.28, -1.16], [-0.56, -0.96], [-0.22, -0.18]], fill: linearGradient([-0.2, -0.2], [-0.4, -1.1], ['#d9822b', '#f8d26a']), stroke: '#4a290c', width: 0.04 },
        { part: 'wing-r', shape: 'poly', points: [[0.18, 0.18], [-0.28, 1.16], [-0.56, 0.96], [-0.22, 0.18]], fill: linearGradient([-0.2, 0.2], [-0.4, 1.1], ['#d9822b', '#f8d26a']), stroke: '#4a290c', width: 0.04 },
        { part: 'body', shape: 'ellipse', x: 0, y: 0, rx: 0.56, ry: 0.24, fill: linearGradient([-0.5, 0], [0.55, 0], ['#b85c1b', '#f2b144']), stroke: '#4a290c', width: 0.04 },
        { part: 'crest', shape: 'ellipse', x: -0.04, y: 0, rx: 0.28, ry: 0.14, fill: 'team' },
        { part: 'head', shape: 'circle', x: 0.46, y: 0, r: 0.2, fill: radialGradient(0.48, 0, 0.2, ['#fff3c4', '#df9436']), stroke: '#4a290c', width: 0.04 },
        { part: 'beak', shape: 'poly', points: [[0.62, -0.07], [0.88, 0], [0.62, 0.07]], fill: '#332b24' },
        { part: 'eye-l', shape: 'circle', x: 0.52, y: -0.09, r: 0.04, fill: '#1a1410' },
        { part: 'eye-r', shape: 'circle', x: 0.52, y: 0.09, r: 0.04, fill: '#1a1410' },
      ],
      anim: {
        idle: [
          { part: 'wing-l', period: 0.48, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.86 }, { t: 1, scale: 1 }] },
          { part: 'wing-r', period: 0.48, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.86 }, { t: 1, scale: 1 }] },
        ],
        move: [
          { part: 'wing-l', period: 0.28, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.78 }, { t: 1, scale: 1 }] },
          { part: 'wing-r', period: 0.28, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.78 }, { t: 1, scale: 1 }] },
        ],
        attack: [
          { part: 'body', period: 0.24, keys: [{ t: 0, dx: 0 }, { t: 0.35, dx: 0.14 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'triangle', freq: [980, 520], duration: 0.08, gain: 0.2 }],
      death: [{ wave: 'saw', freq: [760, 220], duration: 0.28, gain: 0.24, filter: { type: 'bandpass', freq: 1100 } }],
      ready: [{ wave: 'sine', freq: [720, 1180], duration: 0.14, gain: 0.2 }],
      ability: {
        tailwind: [{ wave: 'noise', duration: 0.22, gain: 0.2, filter: { type: 'bandpass', freq: 1600 } }],
      },
    },
  },
});
