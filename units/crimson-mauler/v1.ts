import { area, damage, defineUnit, linearGradient, radialGradient, sequence, status } from '@slopwar/api';

export default defineUnit({
  id: 'crimson-mauler',
  baseRace: 'bears',
  unit: {
    name: 'Crimson Mauler',
    desc: 'Heavy crimson-plated bear bruiser wielding a slag hammer that sunders armor.',
    tier: 2,
    from: 'bunkhouse',
    requires: ['armory'],
    supply: 2.5,
    hp: 215,
    armor: 2,
    speed: 3.15,
    sight: 9,
    size: 'medium',
    attributes: ['armored', 'bio'],
    weapons: [
      {
        name: 'Slag Hammer',
        damage: 18,
        cooldown: 1.05,
        range: 1.5,
        targets: 'ground',
        bonus: { armored: 8 },
      },
    ],
    abilities: {
      sunder: {
        name: 'Crimson Slam',
        desc: 'Slams the ground to damage and slow nearby ground enemies.',
        target: 'self',
        cooldown: 15,
        only: { ground: true },
        effect: area(2.5, 'enemies', sequence(damage(14), status({ speed: -0.3 }, 2.5))),
      },
    },
    art: {
      parts: [
        { part: 'body', shape: 'ellipse', x: -0.08, y: 0, rx: 0.68, ry: 0.62, fill: radialGradient(-0.08, 0, 0.7, ['#b8293d', '#5c0e1c']), stroke: '#2b0710', width: 0.05 },
        { part: 'pauldron-l', shape: 'ellipse', x: 0.08, y: -0.52, rx: 0.34, ry: 0.24, rotate: -18, fill: linearGradient([-0.2, -0.5], [0.4, -0.5], ['#7a1324', '#df2b45']), stroke: '#2b0710', width: 0.04 },
        { part: 'pauldron-r', shape: 'ellipse', x: 0.08, y: 0.52, rx: 0.34, ry: 0.24, rotate: 18, fill: linearGradient([-0.2, 0.5], [0.4, 0.5], ['#7a1324', '#df2b45']), stroke: '#2b0710', width: 0.04 },
        { part: 'crest', shape: 'rect', x: -0.42, y: -0.24, w: 0.24, h: 0.48, round: 0.06, fill: 'team', stroke: '#2b0710', width: 0.03 },
        { part: 'head', shape: 'circle', x: 0.42, y: 0, r: 0.3, fill: '#9c2c38', stroke: '#2b0710', width: 0.04 },
        { part: 'ear-l', shape: 'circle', x: 0.36, y: -0.26, r: 0.11, fill: '#7a1c28', stroke: '#2b0710', width: 0.03 },
        { part: 'ear-r', shape: 'circle', x: 0.36, y: 0.26, r: 0.11, fill: '#7a1c28', stroke: '#2b0710', width: 0.03 },
        { part: 'snout', shape: 'ellipse', x: 0.62, y: 0, rx: 0.16, ry: 0.14, fill: '#d89b96', stroke: '#2b0710', width: 0.03 },
        { part: 'eye-l', shape: 'circle', x: 0.55, y: -0.11, r: 0.05, fill: '#ffe875' },
        { part: 'eye-r', shape: 'circle', x: 0.55, y: 0.11, r: 0.05, fill: '#ffe875' },
        { part: 'haft', shape: 'rect', x: 0.22, y: 0.42, w: 0.72, h: 0.1, round: 0.03, fill: '#54301c', stroke: '#2b0710', width: 0.03 },
        { part: 'hammer', shape: 'rect', x: 0.78, y: 0.22, w: 0.28, h: 0.52, round: 0.06, fill: '#e85d4a', stroke: '#2b0710', width: 0.04 },
      ],
      anim: {
        idle: [{ part: 'body', period: 1.8, keys: [{ t: 0, scale: 0.98 }, { t: 0.5, scale: 1.03 }, { t: 1, scale: 0.98 }] }],
        move: [{ part: 'body', period: 0.45, keys: [{ t: 0, rotate: -5 }, { t: 0.5, rotate: 5 }, { t: 1, rotate: -5 }] }],
        attack: [
          { part: 'haft', period: 0.34, keys: [{ t: 0, rotate: 0 }, { t: 0.35, rotate: -35 }, { t: 1, rotate: 0 }] },
          { part: 'hammer', period: 0.34, keys: [{ t: 0, dx: 0 }, { t: 0.35, dx: 0.18 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [
        { wave: 'saw', freq: [210, 80], duration: 0.18, gain: 0.28, filter: { type: 'lowpass', freq: 950 } },
        { wave: 'noise', duration: 0.12, gain: 0.2, filter: { type: 'bandpass', freq: 700 } },
      ],
      death: [{ wave: 'noise', duration: 0.36, gain: 0.32, filter: { type: 'lowpass', freq: 750 } }],
      ready: [{ wave: 'triangle', freq: [320, 560], duration: 0.18, gain: 0.22 }],
      ability: {
        sunder: [{ wave: 'saw', freq: [160, 60], duration: 0.26, gain: 0.3, filter: { type: 'lowpass', freq: 850 } }],
      },
    },
  },
});
