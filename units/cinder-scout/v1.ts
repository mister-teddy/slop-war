import { defineUnit, linearGradient, radialGradient } from '@slopwar/api';

export default defineUnit({
  id: 'cinder-scout',
  baseRace: 'bears',
  unit: {
    name: 'Cinder Scout',
    desc: 'Nimble timber-runner with an ember carbine that slows light raiders.',
    tier: 1,
    from: 'bunkhouse',
    supply: 1.5,
    hp: 75,
    armor: 0,
    speed: 3.9,
    sight: 10,
    size: 'small',
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Ember Carbine',
        damage: 8,
        cooldown: 0.78,
        range: 5.5,
        targets: 'both',
        bonus: { light: 4 },
        slow: { amount: 0.25, duration: 1.5 },
        projectile: { speed: 24, look: 'bullet' },
      },
    ],
    art: {
      parts: [
        { part: 'cape', shape: 'poly', points: [[-0.2, -0.34], [-0.95, -0.45], [-0.8, 0], [-0.95, 0.45], [-0.2, 0.34]], fill: 'team' },
        { part: 'body', shape: 'ellipse', x: -0.05, y: 0, rx: 0.44, ry: 0.36, fill: radialGradient(0, 0, 0.45, ['#e87a3d', '#9e3e14']) },
        { part: 'gun', shape: 'rect', x: 0.1, y: 0.16, w: 0.85, h: 0.16, round: 0.06, fill: linearGradient([0.1, 0.24], [0.95, 0.24], ['#353842', '#ff8b3d']) },
        { part: 'head', shape: 'circle', x: 0.2, y: 0, r: 0.28, fill: '#d96b27', stroke: '#592308', width: 0.04 },
        { part: 'ear', shape: 'poly', points: [[0.1, -0.2], [0.0, -0.46], [0.28, -0.25]], fill: '#f08b49' },
        { part: 'ear', shape: 'poly', points: [[0.1, 0.2], [0.0, 0.46], [0.28, 0.25]], fill: '#f08b49' },
        { part: 'visor', shape: 'circle', x: 0.32, y: 0, r: 0.12, fill: '#ffe07d' },
      ],
      anim: {
        idle: [
          { part: 'cape', period: 1.8, keys: [{ t: 0, rotate: -4 }, { t: 0.5, rotate: 4 }, { t: 1, rotate: -4 }] },
        ],
        move: [
          { part: 'cape', period: 0.45, keys: [{ t: 0, dx: -0.05, rotate: -8 }, { t: 0.5, dx: 0.04, rotate: 8 }, { t: 1, dx: -0.05, rotate: -8 }] },
          { part: 'body', period: 0.45, keys: [{ t: 0, dy: -0.04 }, { t: 0.5, dy: 0.04 }, { t: 1, dy: -0.04 }] },
        ],
        attack: [
          { part: 'gun', period: 0.3, keys: [{ t: 0, dx: 0 }, { t: 0.25, dx: -0.14 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [760, 240], duration: 0.11, gain: 0.22, filter: { type: 'bandpass', freq: 1400 } }],
      death: [{ wave: 'noise', duration: 0.3, gain: 0.3, filter: { type: 'lowpass', freq: 900 } }],
      ready: [{ wave: 'triangle', freq: [520, 780], duration: 0.16, gain: 0.22 }],
    },
  },
});
