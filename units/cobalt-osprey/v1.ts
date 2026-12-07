import { area, damage, defineUnit, linearGradient, radialGradient, sequence, status } from '@slopwar/api';

export default defineUnit({
  id: 'cobalt-osprey',
  baseRace: 'birds',
  unit: {
    name: 'Cobalt Osprey',
    desc: 'Sleek storm-winged bird of prey that lances targets with arc-charged talons.',
    tier: 2,
    from: 'aerie',
    requires: ['great-nest'],
    supply: 2,
    air: true,
    hp: 130,
    armor: 1,
    speed: 4.35,
    sight: 11,
    size: 'medium',
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Arc Plumes',
        damage: 11,
        cooldown: 0.92,
        range: 5.5,
        targets: 'both',
        bonus: { light: 5 },
        projectile: { speed: 22, look: 'feather' },
      },
    ],
    abilities: {
      staticSquall: {
        name: 'Static Squall',
        desc: 'Unleashes a crackling downdraft that damages and slows nearby foes.',
        target: 'self',
        cooldown: 16,
        effect: area(2.4, 'enemies', sequence(damage(12), status({ speed: -0.35 }, 2.5))),
      },
    },
    art: {
      parts: [
        { part: 'wing-l', shape: 'poly', points: [[0.1, 0], [-0.45, -1.05], [-0.72, -0.45], [-0.35, 0]], fill: linearGradient([-0.4, -1.0], [0.1, 0], ['#1d5cd6', '#5cb8ff']), stroke: '#0c214d', width: 0.04 },
        { part: 'wing-r', shape: 'poly', points: [[0.1, 0], [-0.45, 1.05], [-0.72, 0.45], [-0.35, 0]], fill: linearGradient([-0.4, 1.0], [0.1, 0], ['#1d5cd6', '#5cb8ff']), stroke: '#0c214d', width: 0.04 },
        { part: 'tail', shape: 'poly', points: [[-0.35, 0], [-0.95, -0.28], [-0.82, 0], [-0.95, 0.28]], fill: '#1947a8', stroke: '#0c214d', width: 0.03 },
        { part: 'body', shape: 'ellipse', x: -0.05, y: 0, rx: 0.56, ry: 0.24, fill: radialGradient(0, 0, 0.56, ['#7ad8ff', '#1d5cd6']), stroke: '#0c214d', width: 0.04 },
        { part: 'crest', shape: 'rect', x: -0.26, y: -0.14, w: 0.3, h: 0.28, round: 0.06, fill: 'team', stroke: '#0c214d', width: 0.03 },
        { part: 'head', shape: 'circle', x: 0.46, y: 0, r: 0.19, fill: '#9ee6ff', stroke: '#0c214d', width: 0.04 },
        { part: 'beak', shape: 'poly', points: [[0.58, -0.07], [0.86, 0], [0.58, 0.07]], fill: '#ffd15c', stroke: '#0c214d', width: 0.03 },
        { part: 'eye', shape: 'circle', x: 0.52, y: -0.07, r: 0.045, fill: '#081b38' },
      ],
      anim: {
        idle: [
          { part: 'wing-l', period: 1.1, keys: [{ t: 0, rotate: -6 }, { t: 0.5, rotate: 8 }, { t: 1, rotate: -6 }] },
          { part: 'wing-r', period: 1.1, keys: [{ t: 0, rotate: 6 }, { t: 0.5, rotate: -8 }, { t: 1, rotate: 6 }] },
        ],
        move: [
          { part: 'wing-l', period: 0.55, keys: [{ t: 0, rotate: -14 }, { t: 0.5, rotate: 16 }, { t: 1, rotate: -14 }] },
          { part: 'wing-r', period: 0.55, keys: [{ t: 0, rotate: 14 }, { t: 0.5, rotate: -16 }, { t: 1, rotate: 14 }] },
        ],
        attack: [{ part: 'body', period: 0.3, keys: [{ t: 0, dx: 0 }, { t: 0.35, dx: 0.16 }, { t: 1, dx: 0 }] }],
      },
    },
    sound: {
      attack: [{ wave: 'triangle', freq: [920, 420], duration: 0.13, gain: 0.22, filter: { type: 'bandpass', freq: 1600 } }],
      death: [{ wave: 'noise', duration: 0.28, gain: 0.26, filter: { type: 'lowpass', freq: 900 } }],
      ready: [{ wave: 'sine', freq: [520, 880], duration: 0.16, gain: 0.2 }],
      ability: {
        staticSquall: [{ wave: 'saw', freq: [760, 260], duration: 0.22, gain: 0.24, filter: { type: 'bandpass', freq: 1400 } }],
      },
    },
  },
});
