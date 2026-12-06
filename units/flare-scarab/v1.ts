import { area, damage, defineUnit, linearGradient, radialGradient, sequence, status } from '@slopwar/api';

export default defineUnit({
  id: 'flare-scarab',
  baseRace: 'bugs',
  unit: {
    name: 'Flare Scarab',
    desc: 'Sun-chitin mortar beetle that lobs searing plasma globs and flares to slow pursuers.',
    tier: 2,
    requires: ['termite-mound', 'brood-lair'],
    supply: 2.5,
    hp: 155,
    armor: 2,
    speed: 2.75,
    sight: 9,
    size: 'medium',
    attributes: ['armored', 'bio'],
    weapons: [
      {
        name: 'Solar Glob',
        damage: 17,
        cooldown: 1.55,
        range: 6,
        targets: 'ground',
        bonus: { light: 6 },
        splash: { radius: 0.9, falloff: 'linear' },
        projectile: { speed: 14, look: 'spit' },
      },
    ],
    abilities: {
      flare: {
        name: 'Solar Flare',
        desc: 'Erupts a blinding heat ring around its shell, scorching and slowing nearby foes.',
        target: 'self',
        cooldown: 18,
        only: { ground: true },
        effect: area(2.4, 'enemies', sequence(damage(10), status({ speed: -0.35 }, 3))),
      },
    },
    art: {
      parts: [
        { part: 'leg-fl', shape: 'line', from: [0.28, -0.4], to: [0.6, -0.84], stroke: '#331d12', width: 0.11 },
        { part: 'leg-fr', shape: 'line', from: [0.28, 0.4], to: [0.6, 0.84], stroke: '#331d12', width: 0.11 },
        { part: 'leg-ml', shape: 'line', from: [-0.08, -0.46], to: [-0.02, -0.92], stroke: '#331d12', width: 0.11 },
        { part: 'leg-mr', shape: 'line', from: [-0.08, 0.46], to: [-0.02, 0.92], stroke: '#331d12', width: 0.11 },
        { part: 'leg-bl', shape: 'line', from: [-0.42, -0.4], to: [-0.72, -0.82], stroke: '#331d12', width: 0.11 },
        { part: 'leg-br', shape: 'line', from: [-0.42, 0.4], to: [-0.72, 0.82], stroke: '#331d12', width: 0.11 },
        { part: 'shell', shape: 'ellipse', x: -0.1, y: 0, rx: 0.68, ry: 0.54, fill: linearGradient([-0.75, 0], [0.55, 0], ['#6e2814', '#e06624']), stroke: '#291208', width: 0.05 },
        { part: 'crest', shape: 'poly', points: [[-0.55, 0], [-0.12, -0.3], [0.24, 0], [-0.12, 0.3]], fill: 'team', stroke: '#291208', width: 0.04 },
        { part: 'core', shape: 'circle', x: -0.18, y: 0, r: 0.22, fill: radialGradient(-0.18, 0, 0.22, ['#fff3b0', '#ff7b00']) },
        { part: 'head', shape: 'ellipse', x: 0.56, y: 0, rx: 0.26, ry: 0.32, fill: '#471b0d', stroke: '#291208', width: 0.04 },
        { part: 'pincer-l', shape: 'poly', points: [[0.7, -0.18], [1.02, -0.26], [0.95, -0.05]], fill: '#ff9e3b' },
        { part: 'pincer-r', shape: 'poly', points: [[0.7, 0.18], [1.02, 0.26], [0.95, 0.05]], fill: '#ff9e3b' },
      ],
      anim: {
        idle: [
          { part: 'core', period: 1.6, keys: [{ t: 0, scale: 0.9 }, { t: 0.5, scale: 1.2 }, { t: 1, scale: 0.9 }] },
        ],
        move: [
          { part: 'leg-fl', period: 0.4, keys: [{ t: 0, dx: 0.08 }, { t: 0.5, dx: -0.08 }, { t: 1, dx: 0.08 }] },
          { part: 'leg-mr', period: 0.4, keys: [{ t: 0, dx: 0.08 }, { t: 0.5, dx: -0.08 }, { t: 1, dx: 0.08 }] },
          { part: 'leg-bl', period: 0.4, keys: [{ t: 0, dx: 0.08 }, { t: 0.5, dx: -0.08 }, { t: 1, dx: 0.08 }] },
          { part: 'leg-fr', period: 0.4, keys: [{ t: 0, dx: -0.08 }, { t: 0.5, dx: 0.08 }, { t: 1, dx: -0.08 }] },
          { part: 'leg-ml', period: 0.4, keys: [{ t: 0, dx: -0.08 }, { t: 0.5, dx: 0.08 }, { t: 1, dx: -0.08 }] },
          { part: 'leg-br', period: 0.4, keys: [{ t: 0, dx: -0.08 }, { t: 0.5, dx: 0.08 }, { t: 1, dx: -0.08 }] },
        ],
        attack: [
          { part: 'core', period: 0.35, keys: [{ t: 0, scale: 1 }, { t: 0.3, scale: 1.45 }, { t: 1, scale: 1 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [320, 120], duration: 0.2, gain: 0.26, filter: { type: 'lowpass', freq: 950 } }],
      death: [{ wave: 'noise', duration: 0.4, gain: 0.35, filter: { type: 'lowpass', freq: 700 } }],
      ready: [{ wave: 'triangle', freq: [220, 380], duration: 0.16, gain: 0.22 }],
      ability: {
        flare: [{ wave: 'noise', duration: 0.26, gain: 0.3, filter: { type: 'bandpass', freq: 1100 } }],
      },
    },
  },
});
