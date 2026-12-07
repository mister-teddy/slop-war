import { defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'tidal-lancer',
  baseRace: 'fish',
  unit: {
    name: 'Tidal Lancer',
    desc: 'Swift reef skimmer firing pressurized hydro-lances that shred light skirmishers.',
    tier: 2,
    from: 'grotto',
    requires: ['tide-archive'],
    supply: 2,
    hp: 75,
    shields: 65,
    armor: 1,
    speed: 3.6,
    sight: 10,
    size: 'medium',
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Hydro Lance',
        damage: 14,
        cooldown: 1.1,
        range: 5.5,
        targets: 'ground',
        bonus: { light: 6 },
        projectile: { speed: 24, look: 'spike' },
      },
    ],
    abilities: {
      cobaltAegis: {
        name: 'Cobalt Aegis',
        desc: 'Hardens nacre scales for +2 armor and +25% surge speed.',
        target: 'self',
        cooldown: 18,
        effect: status({ armor: 2, speed: 0.25 }, 4),
      },
    },
    art: {
      parts: [
        { part: 'tail', shape: 'poly', points: [[-0.5, -0.15], [-1.05, -0.45], [-0.88, 0], [-1.05, 0.45], [-0.5, 0.15]], fill: linearGradient([-0.5, 0], [-1.05, 0], ['#1b5ca8', '#52d6ff']), stroke: '#0c2340', width: 0.04 },
        { part: 'fin-l', shape: 'poly', points: [[0.08, -0.26], [-0.36, -0.78], [-0.46, -0.22]], fill: '#2c82d8', stroke: '#0c2340', width: 0.04 },
        { part: 'fin-r', shape: 'poly', points: [[0.08, 0.26], [-0.36, 0.78], [-0.46, 0.22]], fill: '#2c82d8', stroke: '#0c2340', width: 0.04 },
        { part: 'body', shape: 'ellipse', x: 0, y: 0, rx: 0.62, ry: 0.3, fill: radialGradient(0.15, 0, 0.62, ['#6be7ff', '#164c8f']), stroke: '#0c2340', width: 0.04 },
        { part: 'crest', shape: 'poly', points: [[-0.3, -0.14], [0.22, -0.18], [0.42, 0], [0.22, 0.18], [-0.3, 0.14]], fill: 'team', stroke: '#0c2340', width: 0.03 },
        { part: 'lance', shape: 'poly', points: [[0.35, -0.11], [1.16, 0], [0.35, 0.11]], fill: linearGradient([0.35, 0], [1.16, 0], ['#246fc4', '#bdf4ff']), stroke: '#0c2340', width: 0.04 },
        { part: 'visor', shape: 'circle', x: 0.36, y: 0, r: 0.11, fill: '#d6fbff', stroke: '#0c2340', width: 0.03 },
      ],
      anim: {
        idle: [
          { part: 'tail', period: 1.4, keys: [{ t: 0, rotate: -0.1 }, { t: 0.5, rotate: 0.1 }, { t: 1, rotate: -0.1 }] },
          { part: 'visor', period: 1.8, keys: [{ t: 0, scale: 0.92 }, { t: 0.5, scale: 1.14 }, { t: 1, scale: 0.92 }] },
        ],
        move: [
          { part: 'tail', period: 0.38, keys: [{ t: 0, rotate: -0.22 }, { t: 0.5, rotate: 0.22 }, { t: 1, rotate: -0.22 }] },
          { part: 'fin-l', period: 0.38, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.82 }, { t: 1, scale: 1 }] },
          { part: 'fin-r', period: 0.38, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.82 }, { t: 1, scale: 1 }] },
        ],
        attack: [
          { part: 'lance', period: 0.28, keys: [{ t: 0, dx: 0 }, { t: 0.3, dx: 0.22 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'triangle', freq: [920, 340], duration: 0.11, gain: 0.22, filter: { type: 'bandpass', freq: 1400 } }],
      death: [{ wave: 'noise', duration: 0.32, gain: 0.28, filter: { type: 'lowpass', freq: 720 } }],
      ready: [{ wave: 'sine', freq: [440, 880], duration: 0.16, gain: 0.2 }],
      ability: {
        cobaltAegis: [{ wave: 'sine', freq: [520, 1040], duration: 0.22, gain: 0.22 }],
      },
    },
  },
});
