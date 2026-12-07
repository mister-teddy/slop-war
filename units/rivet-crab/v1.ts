import { damage, defineUnit, linearGradient, radialGradient, sequence, status } from '@slopwar/api';

export default defineUnit({
  id: 'rivet-crab',
  baseRace: 'fish',
  unit: {
    name: 'Rivet Crab',
    desc: 'Brass-plated reef brawler with twin hydraulic pincers and an armor-crushing clamp.',
    tier: 2,
    from: 'grotto',
    requires: ['tide-archive'],
    supply: 2,
    hp: 105,
    shields: 75,
    armor: 2,
    speed: 2.85,
    sight: 9,
    size: 'medium',
    attributes: ['armored', 'bio'],
    weapons: [
      {
        name: 'Hydraulic Pincer',
        damage: 16,
        cooldown: 1.25,
        range: 1,
        targets: 'ground',
        bonus: { armored: 8 },
      },
    ],
    abilities: {
      clamp: {
        name: 'Armor Clamp',
        desc: 'Locks a nearby enemy in riveted jaws, pinning it and cracking its armor.',
        target: 'enemy',
        range: 1.5,
        cooldown: 16,
        only: { ground: true },
        effect: sequence(damage(12), status({ root: true, armor: -1 }, 2.5)),
      },
    },
    art: {
      parts: [
        { part: 'leg-l1', shape: 'line', from: [-0.2, -0.45], to: [-0.45, -1.02], stroke: '#5c4328', width: 0.14 },
        { part: 'leg-l2', shape: 'line', from: [-0.42, -0.35], to: [-0.82, -0.82], stroke: '#5c4328', width: 0.13 },
        { part: 'leg-r1', shape: 'line', from: [-0.2, 0.45], to: [-0.45, 1.02], stroke: '#5c4328', width: 0.14 },
        { part: 'leg-r2', shape: 'line', from: [-0.42, 0.35], to: [-0.82, 0.82], stroke: '#5c4328', width: 0.13 },
        { part: 'arm-l', shape: 'rect', x: 0.28, y: -0.78, w: 0.62, h: 0.24, round: 0.1, rotate: -18, fill: '#9f7842', stroke: '#2c1e10', width: 0.04 },
        { part: 'arm-r', shape: 'rect', x: 0.28, y: 0.54, w: 0.62, h: 0.24, round: 0.1, rotate: 18, fill: '#9f7842', stroke: '#2c1e10', width: 0.04 },
        { part: 'claw-l', shape: 'poly', points: [[0.76, -0.92], [1.22, -0.78], [1.14, -0.52], [0.76, -0.62]], fill: '#c89b54', stroke: '#2c1e10', width: 0.04 },
        { part: 'claw-r', shape: 'poly', points: [[0.76, 0.92], [1.22, 0.78], [1.14, 0.52], [0.76, 0.62]], fill: '#c89b54', stroke: '#2c1e10', width: 0.04 },
        { part: 'shell', shape: 'ellipse', x: -0.06, y: 0, rx: 0.68, ry: 0.76, fill: linearGradient([-0.7, 0], [0.6, 0], ['#3d5368', '#7d98b3']), stroke: '#192430', width: 0.06 },
        { part: 'plate', shape: 'ellipse', x: 0.02, y: 0, rx: 0.44, ry: 0.5, fill: 'team', stroke: '#192430', width: 0.04 },
        { part: 'core', shape: 'circle', x: 0.04, y: 0, r: 0.18, fill: radialGradient(0.04, 0, 0.18, ['#c8faff', '#2ba4c8']), stroke: '#192430', width: 0.03 },
        { part: 'rivet-1', shape: 'circle', x: -0.44, y: -0.34, r: 0.06, fill: '#e0b868' },
        { part: 'rivet-2', shape: 'circle', x: -0.44, y: 0.34, r: 0.06, fill: '#e0b868' },
        { part: 'eye-l', shape: 'circle', x: 0.52, y: -0.24, r: 0.07, fill: '#ffe066' },
        { part: 'eye-r', shape: 'circle', x: 0.52, y: 0.24, r: 0.07, fill: '#ffe066' },
      ],
      anim: {
        idle: [
          { part: 'core', period: 2, keys: [{ t: 0, scale: 0.92 }, { t: 0.5, scale: 1.12 }, { t: 1, scale: 0.92 }] },
        ],
        move: [
          { part: 'leg-l1', period: 0.45, keys: [{ t: 0, rotate: -10 }, { t: 0.5, rotate: 10 }, { t: 1, rotate: -10 }] },
          { part: 'leg-r1', period: 0.45, keys: [{ t: 0, rotate: 10 }, { t: 0.5, rotate: -10 }, { t: 1, rotate: 10 }] },
        ],
        attack: [
          { part: 'claw-l', period: 0.35, keys: [{ t: 0, dx: 0 }, { t: 0.35, dx: 0.16 }, { t: 1, dx: 0 }] },
          { part: 'claw-r', period: 0.35, keys: [{ t: 0, dx: 0 }, { t: 0.35, dx: 0.16 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [260, 110], duration: 0.14, gain: 0.28, filter: { type: 'lowpass', freq: 1100 } }],
      death: [{ wave: 'noise', duration: 0.4, gain: 0.32, filter: { type: 'lowpass', freq: 720 } }],
      ready: [{ wave: 'triangle', freq: [290, 460], duration: 0.16, gain: 0.22 }],
      ability: {
        clamp: [{ wave: 'square', freq: [340, 140], duration: 0.18, gain: 0.26, filter: { type: 'lowpass', freq: 950 } }],
      },
    },
  },
});
