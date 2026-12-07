import { area, defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'bog-puff',
  baseRace: 'plants',
  unit: {
    name: 'Bog Puff',
    desc: 'Buoyant marsh puffball drifting over the canopy, firing acid spores and venting slowing mist.',
    tier: 2,
    from: 'potting-grove',
    requires: ['elder-sunbloom'],
    supply: 2,
    hp: 145,
    armor: 0,
    speed: 3.7,
    sight: 11,
    size: 'medium',
    air: true,
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Acid Spore',
        damage: 14,
        cooldown: 1.25,
        range: 6,
        targets: 'both',
        bonus: { armored: 6 },
        fireWhileMoving: true,
        projectile: { speed: 17, look: 'spit' },
      },
    ],
    abilities: {
      sporeHaze: {
        name: 'Peat Haze',
        desc: 'Releases a clinging bog cloud that slows nearby foes.',
        target: 'self',
        cooldown: 18,
        effect: area(2.2, 'enemies', status({ speed: -0.35 }, 3.5)),
      },
    },
    art: {
      parts: [
        { part: 'frond-l', shape: 'ellipse', x: -0.22, y: -0.44, rx: 0.34, ry: 0.14, rotate: -35, fill: '#4f8f38', stroke: '#214518', width: 0.04 },
        { part: 'frond-r', shape: 'ellipse', x: -0.22, y: 0.44, rx: 0.34, ry: 0.14, rotate: 35, fill: '#4f8f38', stroke: '#214518', width: 0.04 },
        { part: 'sac', shape: 'circle', x: 0, y: 0, r: 0.52, fill: radialGradient(-0.1, -0.1, 0.52, ['#c4eb6b', '#4d7a2b']), stroke: '#233b14', width: 0.05 },
        { part: 'band', shape: 'ellipse', x: -0.05, y: 0, rx: 0.24, ry: 0.46, fill: 'team', stroke: '#233b14', width: 0.04 },
        { part: 'pore-1', shape: 'circle', x: 0.24, y: -0.18, r: 0.1, fill: '#e8ff7a' },
        { part: 'pore-2', shape: 'circle', x: 0.24, y: 0.18, r: 0.1, fill: '#e8ff7a' },
        { part: 'nozzle', shape: 'ellipse', x: 0.48, y: 0, rx: 0.18, ry: 0.13, fill: linearGradient([0.3, 0], [0.66, 0], ['#7db34b', '#d9ff66']), stroke: '#233b14', width: 0.03 },
      ],
      anim: {
        idle: [
          { part: 'sac', period: 2.0, keys: [{ t: 0, scale: 0.96 }, { t: 0.5, scale: 1.06 }, { t: 1, scale: 0.96 }] },
          { part: 'frond-l', period: 1.4, keys: [{ t: 0, rotate: -6 }, { t: 0.5, rotate: 6 }, { t: 1, rotate: -6 }] },
          { part: 'frond-r', period: 1.4, keys: [{ t: 0, rotate: 6 }, { t: 0.5, rotate: -6 }, { t: 1, rotate: 6 }] },
        ],
        attack: [
          { part: 'nozzle', period: 0.35, keys: [{ t: 0, scale: 1 }, { t: 0.35, scale: 1.28 }, { t: 1, scale: 1 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'triangle', freq: [520, 220], duration: 0.12, gain: 0.22 }],
      death: [{ wave: 'noise', duration: 0.32, gain: 0.28, filter: { type: 'lowpass', freq: 900 } }],
      ready: [{ wave: 'sine', freq: [440, 680], duration: 0.16, gain: 0.2 }],
      ability: {
        sporeHaze: [{ wave: 'noise', duration: 0.26, gain: 0.24, filter: { type: 'bandpass', freq: 700 } }],
      },
    },
  },
});
