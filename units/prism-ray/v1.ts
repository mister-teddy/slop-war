import { barrier, defineUnit, linearGradient, radialGradient } from '@slopwar/api';

export default defineUnit({
  id: 'prism-ray',
  baseRace: 'fish',
  unit: {
    name: 'Prism Ray',
    desc: 'Gliding reef manta whose refracted beam chains across targets and raises a nacre barrier.',
    tier: 2,
    from: 'skyreef',
    requires: ['tide-archive'],
    supply: 2.5,
    air: true,
    hp: 85,
    shields: 75,
    armor: 1,
    speed: 3.6,
    sight: 10,
    size: 'medium',
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Prism Lance',
        damage: 14,
        cooldown: 1.25,
        range: 6,
        targets: 'both',
        bounce: { count: 2, range: 3.5, decay: 0.65 },
        projectile: { speed: 24, look: 'beam' },
      },
    ],
    abilities: {
      aegis: {
        name: 'Nacre Shell',
        desc: 'Wraps the ray in a shimmering tidal barrier that absorbs incoming fire.',
        target: 'self',
        cooldown: 18,
        effect: barrier(55, 5),
      },
    },
    art: {
      parts: [
        { part: 'tail', shape: 'line', from: [-0.45, 0], to: [-1.25, 0], stroke: '#52e3ff', width: 0.08 },
        { part: 'wings', shape: 'poly', points: [[0.55, 0], [0.05, -0.95], [-0.55, -0.35], [-0.35, 0], [-0.55, 0.35], [0.05, 0.95]], fill: linearGradient([-0.5, 0], [0.5, 0], ['#1b4f72', '#48c9b0']), stroke: '#aef7ff', width: 0.04 },
        { part: 'stripe', shape: 'poly', points: [[0.25, 0], [-0.1, -0.45], [-0.28, 0], [-0.1, 0.45]], fill: 'team' },
        { part: 'core', shape: 'circle', x: 0.2, y: 0, r: 0.2, fill: radialGradient(0.2, 0, 0.2, ['#ffffff', '#52e3ff']) },
      ],
      anim: {
        idle: [
          { part: 'wings', period: 2.0, keys: [{ t: 0, scale: 0.97 }, { t: 0.5, scale: 1.04 }, { t: 1, scale: 0.97 }] },
          { part: 'tail', period: 1.6, keys: [{ t: 0, rotate: -8 }, { t: 0.5, rotate: 8 }, { t: 1, rotate: -8 }] },
        ],
        move: [
          { part: 'wings', period: 0.7, keys: [{ t: 0, scale: 0.92 }, { t: 0.5, scale: 1.08 }, { t: 1, scale: 0.92 }] },
          { part: 'tail', period: 0.5, keys: [{ t: 0, rotate: -14 }, { t: 0.5, rotate: 14 }, { t: 1, rotate: -14 }] },
        ],
        attack: [
          { part: 'core', period: 0.3, keys: [{ t: 0, scale: 1 }, { t: 0.3, scale: 1.4 }, { t: 1, scale: 1 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'sine', freq: [1100, 520], duration: 0.14, gain: 0.22 }],
      death: [{ wave: 'noise', duration: 0.32, gain: 0.28, filter: { type: 'lowpass', freq: 1100 } }],
      ready: [{ wave: 'sine', freq: [540, 860], duration: 0.2, gain: 0.2 }],
      ability: {
        aegis: [{ wave: 'triangle', freq: [420, 740], duration: 0.25, gain: 0.24 }],
      },
    },
  },
});
