import { defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'viper-mantis',
  baseRace: 'bugs',
  unit: {
    name: 'Viper Mantis',
    desc: 'Emerald ambush stalker whose twin venom scythes slow prey while surging forward in lethal bursts.',
    tier: 2,
    requires: ['mantid-den', 'brood-lair'],
    supply: 2,
    hp: 105,
    armor: 1,
    speed: 3.85,
    sight: 10,
    size: 'medium',
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Venom Scythes',
        damage: 11,
        hits: 2,
        cooldown: 1.0,
        range: 1.3,
        targets: 'ground',
        bonus: { light: 3 },
        slow: { amount: 0.25, duration: 2 },
      },
    ],
    abilities: {
      venomLeap: {
        name: 'Viper Surge',
        desc: 'Coils and lunges with heightened speed and rapid scythe strikes.',
        target: 'self',
        cooldown: 14,
        effect: status({ speed: 0.4, attackSpeed: 0.25 }, 3.5),
      },
    },
    art: {
      parts: [
        { part: 'leg-l1', shape: 'line', from: [0.1, -0.25], to: [-0.28, -0.78], stroke: '#1b3822', width: 0.08 },
        { part: 'leg-r1', shape: 'line', from: [0.1, 0.25], to: [-0.28, 0.78], stroke: '#1b3822', width: 0.08 },
        { part: 'leg-l2', shape: 'line', from: [-0.2, -0.24], to: [-0.66, -0.66], stroke: '#1b3822', width: 0.08 },
        { part: 'leg-r2', shape: 'line', from: [-0.2, 0.24], to: [-0.66, 0.66], stroke: '#1b3822', width: 0.08 },
        { part: 'abdomen', shape: 'ellipse', x: -0.36, y: 0, rx: 0.56, ry: 0.28, fill: linearGradient([-0.9, 0], [0.2, 0], ['#1b4d2e', '#4ab359']), stroke: '#102918', width: 0.04 },
        { part: 'crest', shape: 'poly', points: [[-0.55, 0], [-0.15, -0.2], [0.18, 0], [-0.15, 0.2]], fill: 'team' },
        { part: 'thorax', shape: 'ellipse', x: 0.22, y: 0, rx: 0.28, ry: 0.22, fill: radialGradient(0.22, 0, 0.28, ['#8df078', '#2a753c']), stroke: '#102918', width: 0.04 },
        { part: 'scythe-l', shape: 'poly', points: [[0.28, -0.2], [0.85, -0.52], [1.05, -0.18], [0.72, -0.28]], fill: '#c8ff75', stroke: '#1b3822', width: 0.03 },
        { part: 'scythe-r', shape: 'poly', points: [[0.28, 0.2], [0.85, 0.52], [1.05, 0.18], [0.72, 0.28]], fill: '#c8ff75', stroke: '#1b3822', width: 0.03 },
        { part: 'head', shape: 'poly', points: [[0.42, -0.2], [0.68, 0], [0.42, 0.2]], fill: '#358c47', stroke: '#102918', width: 0.04 },
        { part: 'eye-l', shape: 'circle', x: 0.52, y: -0.11, r: 0.06, fill: '#ffdf4d' },
        { part: 'eye-r', shape: 'circle', x: 0.52, y: 0.11, r: 0.06, fill: '#ffdf4d' },
      ],
      anim: {
        idle: [
          { part: 'scythe-l', period: 1.5, keys: [{ t: 0, rotate: 0 }, { t: 0.5, rotate: -6 }, { t: 1, rotate: 0 }] },
          { part: 'scythe-r', period: 1.5, keys: [{ t: 0, rotate: 0 }, { t: 0.5, rotate: 6 }, { t: 1, rotate: 0 }] },
        ],
        move: [
          { part: 'leg-l1', period: 0.34, keys: [{ t: 0, dx: 0.08 }, { t: 0.5, dx: -0.08 }, { t: 1, dx: 0.08 }] },
          { part: 'leg-r2', period: 0.34, keys: [{ t: 0, dx: 0.08 }, { t: 0.5, dx: -0.08 }, { t: 1, dx: 0.08 }] },
          { part: 'leg-r1', period: 0.34, keys: [{ t: 0, dx: -0.08 }, { t: 0.5, dx: 0.08 }, { t: 1, dx: -0.08 }] },
          { part: 'leg-l2', period: 0.34, keys: [{ t: 0, dx: -0.08 }, { t: 0.5, dx: 0.08 }, { t: 1, dx: -0.08 }] },
        ],
        attack: [
          { part: 'scythe-l', period: 0.26, keys: [{ t: 0, rotate: 0 }, { t: 0.35, rotate: 24 }, { t: 1, rotate: 0 }] },
          { part: 'scythe-r', period: 0.26, keys: [{ t: 0, rotate: 0 }, { t: 0.35, rotate: -24 }, { t: 1, rotate: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [520, 210], duration: 0.1, gain: 0.22, filter: { type: 'bandpass', freq: 1400 } }],
      death: [{ wave: 'noise', duration: 0.3, gain: 0.28, filter: { type: 'lowpass', freq: 880 } }],
      ready: [{ wave: 'triangle', freq: [340, 620], duration: 0.15, gain: 0.22 }],
      ability: {
        venomLeap: [{ wave: 'saw', freq: [360, 740], duration: 0.18, gain: 0.22, filter: { type: 'bandpass', freq: 1200 } }],
      },
    },
  },
});
