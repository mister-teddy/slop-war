import { defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'crimson-shrike',
  baseRace: 'birds',
  unit: {
    name: 'Crimson Shrike',
    desc: 'Swift crimson interceptor that shreds enemy flyers and dives on light ground troops.',
    tier: 2,
    from: 'aerie',
    requires: ['great-nest'],
    supply: 2,
    air: true,
    hp: 135,
    armor: 0,
    speed: 4.4,
    sight: 10,
    size: 'medium',
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Talon Dart',
        damage: 9,
        hits: 2,
        cooldown: 0.95,
        range: 5.5,
        targets: 'both',
        bonus: { light: 4 },
        fireWhileMoving: true,
        projectile: { speed: 24, look: 'spike' },
      },
    ],
    abilities: {
      dive: {
        name: 'Crimson Dive',
        desc: 'Tucks wings to surge speed and fire rate for rapid interception.',
        target: 'self',
        cooldown: 16,
        effect: status({ speed: 0.35, attackSpeed: 0.3 }, 4),
      },
    },
    art: {
      parts: [
        { part: 'wing-l', shape: 'poly', points: [[0.15, -0.15], [-0.45, -1.05], [-0.62, -0.3]], fill: '#a61c31', stroke: '#33060e', width: 0.04 },
        { part: 'wing-r', shape: 'poly', points: [[0.15, 0.15], [-0.45, 1.05], [-0.62, 0.3]], fill: '#a61c31', stroke: '#33060e', width: 0.04 },
        { part: 'tail', shape: 'poly', points: [[-0.45, -0.16], [-1.05, 0], [-0.45, 0.16]], fill: '#4f0a17', stroke: '#24040a', width: 0.04 },
        { part: 'body', shape: 'ellipse', x: 0, y: 0, rx: 0.56, ry: 0.25, fill: linearGradient([-0.5, 0], [0.5, 0], ['#851226', '#e63950']), stroke: '#2b060d', width: 0.04 },
        { part: 'crest', shape: 'ellipse', x: -0.05, y: 0, rx: 0.24, ry: 0.16, fill: 'team' },
        { part: 'head', shape: 'circle', x: 0.52, y: 0, r: 0.21, fill: radialGradient(0.54, 0, 0.22, ['#ff7082', '#9e192e']), stroke: '#2b060d', width: 0.04 },
        { part: 'beak', shape: 'poly', points: [[0.68, -0.08], [0.96, 0], [0.68, 0.08]], fill: '#f2b84b', stroke: '#332006', width: 0.03 },
        { part: 'eye-l', shape: 'circle', x: 0.58, y: -0.1, r: 0.06, fill: '#fff1a8' },
        { part: 'eye-r', shape: 'circle', x: 0.58, y: 0.1, r: 0.06, fill: '#fff1a8' },
      ],
      anim: {
        idle: [
          { part: 'wing-l', period: 0.36, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.86 }, { t: 1, scale: 1 }] },
          { part: 'wing-r', period: 0.36, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.86 }, { t: 1, scale: 1 }] },
        ],
        move: [
          { part: 'wing-l', period: 0.24, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.72 }, { t: 1, scale: 1 }] },
          { part: 'wing-r', period: 0.24, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.72 }, { t: 1, scale: 1 }] },
        ],
        attack: [
          { part: 'body', period: 0.24, keys: [{ t: 0, dx: 0 }, { t: 0.35, dx: 0.14 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'triangle', freq: [960, 480], duration: 0.09, gain: 0.2 }],
      death: [{ wave: 'saw', freq: [780, 210], duration: 0.28, gain: 0.24, filter: { type: 'bandpass', freq: 1150 } }],
      ready: [{ wave: 'sine', freq: [700, 1140], duration: 0.15, gain: 0.2 }],
      ability: {
        dive: [{ wave: 'noise', duration: 0.2, gain: 0.2, filter: { type: 'bandpass', freq: 1550 } }],
      },
    },
  },
});
