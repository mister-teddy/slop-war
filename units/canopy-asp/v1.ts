import { defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'canopy-asp',
  baseRace: 'birds',
  unit: {
    name: 'Canopy Asp',
    desc: 'Venom-fanged emerald glider that sweeps above the treetops, firing toxic darts and darting through flak.',
    tier: 2,
    from: 'aerie',
    requires: ['great-nest'],
    supply: 2,
    hp: 135,
    armor: 0,
    speed: 4.1,
    sight: 11,
    size: 'medium',
    air: true,
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Toxic Fang',
        damage: 13,
        cooldown: 1.15,
        range: 6,
        targets: 'both',
        bonus: { bio: 5 },
        slow: { amount: 0.25, duration: 2 },
        fireWhileMoving: true,
        projectile: { speed: 19, look: 'spike' },
      },
    ],
    abilities: {
      slipstream: {
        name: 'Jungle Slipstream',
        desc: 'Tucks its wings to surge forward with heightened speed and evasion.',
        target: 'self',
        cooldown: 15,
        effect: status({ speed: 0.45, attackSpeed: 0.2 }, 3.5),
      },
    },
    art: {
      parts: [
        { part: 'wing-l', shape: 'poly', points: [[0.1, -0.14], [-0.4, -0.82], [-0.58, -0.35], [-0.15, -0.1]], fill: linearGradient([-0.5, -0.8], [0.1, -0.1], ['#1f5e36', '#5ec76a']), stroke: '#102e19', width: 0.04 },
        { part: 'wing-r', shape: 'poly', points: [[0.1, 0.14], [-0.4, 0.82], [-0.58, 0.35], [-0.15, 0.1]], fill: linearGradient([-0.5, 0.8], [0.1, 0.1], ['#1f5e36', '#5ec76a']), stroke: '#102e19', width: 0.04 },
        { part: 'tail', shape: 'poly', points: [[-0.25, -0.12], [-0.88, 0], [-0.25, 0.12]], fill: '#2a753c', stroke: '#102e19', width: 0.04 },
        { part: 'body', shape: 'ellipse', x: 0.05, y: 0, rx: 0.46, ry: 0.2, fill: radialGradient(0.1, 0, 0.46, ['#8cf279', '#205c33']), stroke: '#102e19', width: 0.04 },
        { part: 'stripe', shape: 'rect', x: -0.15, y: -0.1, w: 0.28, h: 0.2, round: 0.08, fill: 'team' },
        { part: 'crest', shape: 'poly', points: [[0.34, -0.14], [0.68, 0], [0.34, 0.14]], fill: '#d6ff66', stroke: '#1b3822', width: 0.03 },
        { part: 'eye-l', shape: 'circle', x: 0.42, y: -0.08, r: 0.05, fill: '#ffdf4d' },
        { part: 'eye-r', shape: 'circle', x: 0.42, y: 0.08, r: 0.05, fill: '#ffdf4d' },
      ],
      anim: {
        idle: [
          { part: 'wing-l', period: 0.7, keys: [{ t: 0, rotate: 0 }, { t: 0.5, rotate: -14 }, { t: 1, rotate: 0 }] },
          { part: 'wing-r', period: 0.7, keys: [{ t: 0, rotate: 0 }, { t: 0.5, rotate: 14 }, { t: 1, rotate: 0 }] },
        ],
        move: [
          { part: 'wing-l', period: 0.42, keys: [{ t: 0, rotate: -8 }, { t: 0.5, rotate: 16 }, { t: 1, rotate: -8 }] },
          { part: 'wing-r', period: 0.42, keys: [{ t: 0, rotate: 8 }, { t: 0.5, rotate: -16 }, { t: 1, rotate: 8 }] },
        ],
        attack: [
          { part: 'crest', period: 0.25, keys: [{ t: 0, dx: 0 }, { t: 0.35, dx: 0.18 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'triangle', freq: [680, 260], duration: 0.1, gain: 0.22 }],
      death: [{ wave: 'noise', duration: 0.3, gain: 0.28, filter: { type: 'lowpass', freq: 950 } }],
      ready: [{ wave: 'sine', freq: [520, 820], duration: 0.15, gain: 0.2 }],
      ability: {
        slipstream: [{ wave: 'noise', duration: 0.2, gain: 0.22, filter: { type: 'bandpass', freq: 1600 } }],
      },
    },
  },
});
