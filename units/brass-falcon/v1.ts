import { defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'brass-falcon',
  baseRace: 'birds',
  unit: {
    name: 'Brass Falcon',
    desc: 'Rivet-winged sky predator that harries air fleets and locks brass plates for diving runs.',
    tier: 2,
    from: 'aerie',
    requires: ['great-nest'],
    supply: 2,
    air: true,
    hp: 150,
    armor: 2,
    speed: 3.9,
    sight: 10,
    size: 'medium',
    attributes: ['armored', 'bio'],
    weapons: [
      {
        name: 'Brass Quill Volley',
        damage: 10,
        hits: 2,
        cooldown: 1.05,
        range: 5,
        targets: 'both',
        bonus: { armored: 4 },
        fireWhileMoving: true,
        projectile: { speed: 22, look: 'spike' },
      },
    ],
    abilities: {
      brassPlating: {
        name: 'Brass Plating',
        desc: 'Locks riveted wing plates for +2 armor and +25% speed.',
        target: 'self',
        cooldown: 18,
        effect: status({ armor: 2, speed: 0.25 }, 4),
      },
    },
    art: {
      parts: [
        { part: 'wing-l', shape: 'poly', points: [[0.18, -0.16], [-0.48, -1.1], [-0.66, -0.28]], fill: linearGradient([0.1, -0.2], [-0.6, -1.0], ['#d49b3b', '#754d12']), stroke: '#2b1b04', width: 0.04 },
        { part: 'wing-r', shape: 'poly', points: [[0.18, 0.16], [-0.48, 1.1], [-0.66, 0.28]], fill: linearGradient([0.1, 0.2], [-0.6, 1.0], ['#d49b3b', '#754d12']), stroke: '#2b1b04', width: 0.04 },
        { part: 'tail', shape: 'poly', points: [[-0.45, -0.18], [-1.05, 0], [-0.45, 0.18]], fill: '#5c3c0e', stroke: '#2b1b04', width: 0.04 },
        { part: 'body', shape: 'ellipse', x: 0, y: 0, rx: 0.58, ry: 0.27, fill: radialGradient(0.1, 0, 0.58, ['#f2c86b', '#875a16']), stroke: '#2b1b04', width: 0.04 },
        { part: 'plate', shape: 'rect', x: -0.24, y: -0.16, w: 0.42, h: 0.32, round: 0.08, fill: 'team' },
        { part: 'head', shape: 'circle', x: 0.52, y: 0, r: 0.22, fill: '#b88228', stroke: '#2b1b04', width: 0.04 },
        { part: 'beak', shape: 'poly', points: [[0.69, -0.09], [0.98, 0], [0.69, 0.09]], fill: '#cfd6de', stroke: '#2b3038', width: 0.03 },
        { part: 'eye-l', shape: 'circle', x: 0.58, y: -0.1, r: 0.06, fill: '#ff9c33' },
        { part: 'eye-r', shape: 'circle', x: 0.58, y: 0.1, r: 0.06, fill: '#ff9c33' },
      ],
      anim: {
        idle: [
          { part: 'wing-l', period: 0.4, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.88 }, { t: 1, scale: 1 }] },
          { part: 'wing-r', period: 0.4, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.88 }, { t: 1, scale: 1 }] },
        ],
        move: [
          { part: 'wing-l', period: 0.26, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.74 }, { t: 1, scale: 1 }] },
          { part: 'wing-r', period: 0.26, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.74 }, { t: 1, scale: 1 }] },
        ],
        attack: [
          { part: 'body', period: 0.24, keys: [{ t: 0, dx: 0 }, { t: 0.35, dx: 0.14 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [840, 410], duration: 0.1, gain: 0.2, filter: { type: 'bandpass', freq: 1400 } }],
      death: [{ wave: 'saw', freq: [660, 180], duration: 0.3, gain: 0.26, filter: { type: 'lowpass', freq: 950 } }],
      ready: [{ wave: 'triangle', freq: [520, 960], duration: 0.16, gain: 0.22 }],
      ability: {
        brassPlating: [{ wave: 'sine', freq: [340, 680], duration: 0.2, gain: 0.22 }],
      },
    },
  },
});
