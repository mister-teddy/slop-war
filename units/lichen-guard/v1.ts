import { defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'lichen-guard',
  baseRace: 'plants',
  unit: {
    name: 'Lichen Guard',
    desc: 'Moss-armored bastion sprout wielding a thorn halberd and hardening bark to hold the front line.',
    tier: 2,
    from: 'potting-grove',
    requires: ['elder-sunbloom'],
    supply: 2.5,
    hp: 175,
    armor: 2,
    speed: 2.6,
    sight: 9,
    size: 'medium',
    attributes: ['armored', 'bio'],
    weapons: [
      {
        name: 'Thorn Halberd',
        damage: 14,
        cooldown: 1.05,
        range: 1.6,
        targets: 'ground',
        bonus: { armored: 6 },
      },
    ],
    abilities: {
      barkShield: {
        name: 'Lichen Bark',
        desc: 'Thickens its mossy carapace for extra armor and a steady advance.',
        target: 'self',
        cooldown: 16,
        effect: status({ armor: 2, speed: 0.2 }, 4.5),
      },
    },
    art: {
      parts: [
        { part: 'pot', shape: 'circle', x: 0, y: 0, r: 0.46, fill: linearGradient([-0.4, -0.4], [0.4, 0.4], ['#5b7342', '#2f4222']), stroke: '#1b2912', width: 0.05 },
        { part: 'moss', shape: 'circle', x: -0.04, y: 0, r: 0.5, fill: radialGradient(0, 0, 0.5, ['#a6d96a', '#487a2a']), stroke: '#223d14', width: 0.04 },
        { part: 'pauldron-l', shape: 'ellipse', x: 0.05, y: -0.44, rx: 0.24, ry: 0.16, rotate: -20, fill: 'team', stroke: '#1b2912', width: 0.04 },
        { part: 'pauldron-r', shape: 'ellipse', x: 0.05, y: 0.44, rx: 0.24, ry: 0.16, rotate: 20, fill: 'team', stroke: '#1b2912', width: 0.04 },
        { part: 'halberd', shape: 'line', from: [0.1, 0.36], to: [0.88, 0.2], stroke: '#6b4726', width: 0.08 },
        { part: 'blade', shape: 'poly', points: [[0.78, 0.06], [1.06, 0.18], [0.84, 0.36]], fill: '#d6e89c', stroke: '#3e5c1f', width: 0.03 },
        { part: 'head', shape: 'circle', x: 0.14, y: 0, r: 0.26, fill: '#7db34b', stroke: '#223d14', width: 0.04 },
        { part: 'eye-l', shape: 'circle', x: 0.28, y: -0.1, r: 0.05, fill: '#fff3a1' },
        { part: 'eye-r', shape: 'circle', x: 0.28, y: 0.1, r: 0.05, fill: '#fff3a1' },
      ],
      anim: {
        idle: [
          { part: 'moss', period: 2.0, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.05 }, { t: 1, scale: 1 }] },
        ],
        move: [
          { part: 'pauldron-l', period: 0.45, keys: [{ t: 0, dx: 0.06 }, { t: 0.5, dx: -0.06 }, { t: 1, dx: 0.06 }] },
          { part: 'pauldron-r', period: 0.45, keys: [{ t: 0, dx: -0.06 }, { t: 0.5, dx: 0.06 }, { t: 1, dx: -0.06 }] },
        ],
        attack: [
          { part: 'halberd', period: 0.3, keys: [{ t: 0, dx: 0 }, { t: 0.35, dx: 0.2 }, { t: 1, dx: 0 }] },
          { part: 'blade', period: 0.3, keys: [{ t: 0, dx: 0 }, { t: 0.35, dx: 0.2 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'triangle', freq: [340, 140], duration: 0.12, gain: 0.26 }],
      death: [{ wave: 'noise', duration: 0.35, gain: 0.3, filter: { type: 'lowpass', freq: 750 } }],
      ready: [{ wave: 'sine', freq: [380, 620], duration: 0.16, gain: 0.22 }],
      ability: {
        barkShield: [{ wave: 'triangle', freq: [260, 440], duration: 0.2, gain: 0.24 }],
      },
    },
  },
});
