import { defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'scarlet-hornet',
  baseRace: 'bugs',
  unit: {
    name: 'Scarlet Hornet',
    desc: 'Crimson aerial hunter that dives in fast bursts and injects crippling sting venom.',
    tier: 2,
    requires: ['wasp-spire'],
    supply: 2,
    air: true,
    hp: 95,
    armor: 0,
    speed: 4.5,
    sight: 10,
    size: 'medium',
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Scarlet Stinger',
        damage: 10,
        cooldown: 0.72,
        range: 5,
        targets: 'both',
        bonus: { light: 4 },
        slow: { amount: 0.2, duration: 1.5 },
        fireWhileMoving: true,
        projectile: { speed: 22, look: 'spike' },
      },
    ],
    abilities: {
      frenzy: {
        name: 'Wing Frenzy',
        desc: 'Surges flight and attack speed for a rapid strafing pass.',
        target: 'self',
        cooldown: 16,
        effect: status({ speed: 0.35, attackSpeed: 0.3 }, 4),
      },
    },
    art: {
      parts: [
        { part: 'wing-l', shape: 'ellipse', x: -0.1, y: -0.58, rx: 0.56, ry: 0.24, rotate: -28, fill: '#ffd8d8', stroke: '#b8293d', width: 0.03 },
        { part: 'wing-r', shape: 'ellipse', x: -0.1, y: 0.58, rx: 0.56, ry: 0.24, rotate: 28, fill: '#ffd8d8', stroke: '#b8293d', width: 0.03 },
        { part: 'abdomen', shape: 'ellipse', x: -0.45, y: 0, rx: 0.54, ry: 0.3, fill: linearGradient([-0.95, 0], [0.05, 0], ['#7a0f22', '#e0243c']), stroke: '#2b0710', width: 0.05 },
        { part: 'stripe', shape: 'rect', x: -0.66, y: -0.22, w: 0.14, h: 0.44, round: 0.04, fill: 'team' },
        { part: 'stinger', shape: 'poly', points: [[-0.95, -0.08], [-1.32, 0], [-0.95, 0.08]], fill: '#ffcf5c' },
        { part: 'thorax', shape: 'ellipse', x: 0.16, y: 0, rx: 0.32, ry: 0.28, fill: radialGradient(0.16, 0, 0.32, ['#ff4f5e', '#8f1326']), stroke: '#2b0710', width: 0.04 },
        { part: 'head', shape: 'circle', x: 0.52, y: 0, r: 0.22, fill: '#b3182e', stroke: '#2b0710', width: 0.04 },
        { part: 'eye-l', shape: 'circle', x: 0.62, y: -0.11, r: 0.08, fill: '#ffe875' },
        { part: 'eye-r', shape: 'circle', x: 0.62, y: 0.11, r: 0.08, fill: '#ffe875' },
      ],
      anim: {
        idle: [
          { part: 'wing-l', period: 0.14, keys: [{ t: 0, rotate: -14 }, { t: 0.5, rotate: 14 }, { t: 1, rotate: -14 }] },
          { part: 'wing-r', period: 0.14, keys: [{ t: 0, rotate: 14 }, { t: 0.5, rotate: -14 }, { t: 1, rotate: 14 }] },
        ],
        move: [
          { part: 'wing-l', period: 0.1, keys: [{ t: 0, rotate: -20 }, { t: 0.5, rotate: 20 }, { t: 1, rotate: -20 }] },
          { part: 'wing-r', period: 0.1, keys: [{ t: 0, rotate: 20 }, { t: 0.5, rotate: -20 }, { t: 1, rotate: 20 }] },
        ],
        attack: [
          { part: 'abdomen', period: 0.28, keys: [{ t: 0, dx: 0 }, { t: 0.4, dx: 0.16 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [920, 380], duration: 0.1, gain: 0.22, filter: { type: 'bandpass', freq: 1700 } }],
      death: [{ wave: 'noise', duration: 0.3, gain: 0.28, filter: { type: 'lowpass', freq: 950 } }],
      ready: [{ wave: 'triangle', freq: [580, 960], duration: 0.16, gain: 0.2 }],
      ability: {
        frenzy: [{ wave: 'saw', freq: [440, 880], duration: 0.22, gain: 0.24, filter: { type: 'bandpass', freq: 1400 } }],
      },
    },
  },
});
