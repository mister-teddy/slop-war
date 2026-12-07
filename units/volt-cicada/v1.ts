import { area, damage, defineUnit, linearGradient, radialGradient, sequence, status } from '@slopwar/api';

export default defineUnit({
  id: 'volt-cicada',
  baseRace: 'bugs',
  unit: {
    name: 'Volt Cicada',
    desc: 'Cobalt-armored storm bug whose wing coils discharge arcing bolts and slow nearby armor.',
    tier: 2,
    requires: ['brood-lair', 'resin-chamber'],
    supply: 2,
    hp: 145,
    armor: 1,
    speed: 3.6,
    sight: 10,
    size: 'medium',
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Arc Discharge',
        damage: 13,
        cooldown: 1.05,
        range: 5.5,
        targets: 'both',
        bonus: { armored: 6 },
        projectile: { speed: 24, look: 'beam' },
      },
    ],
    abilities: {
      'static-burst': {
        name: 'Static Burst',
        desc: 'Releases an electric shockwave that damages and slows nearby foes.',
        target: 'self',
        cooldown: 15,
        effect: area(2.4, 'enemies', sequence(damage(15, { armored: 8 }), status({ speed: -0.35 }, 2.5))),
      },
    },
    art: {
      parts: [
        { part: 'wing-l', shape: 'ellipse', x: -0.25, y: -0.45, rx: 0.56, ry: 0.22, fill: linearGradient([-0.7, -0.5], [0.2, -0.3], ['#1d4ed8', '#67e8f9']), stroke: '#0f285e', width: 0.04 },
        { part: 'wing-r', shape: 'ellipse', x: -0.25, y: 0.45, rx: 0.56, ry: 0.22, fill: linearGradient([-0.7, 0.5], [0.2, 0.3], ['#1d4ed8', '#67e8f9']), stroke: '#0f285e', width: 0.04 },
        { part: 'leg-l', shape: 'line', from: [0.1, -0.24], to: [0.38, -0.52], stroke: '#1e3a8a', width: 0.06 },
        { part: 'leg-r', shape: 'line', from: [0.1, 0.24], to: [0.38, 0.52], stroke: '#1e3a8a', width: 0.06 },
        { part: 'thorax', shape: 'ellipse', x: -0.1, y: 0, rx: 0.55, ry: 0.34, fill: radialGradient(0, 0, 0.55, ['#3b82f6', '#172554']), stroke: '#0b1638', width: 0.05 },
        { part: 'stripe', shape: 'rect', x: -0.32, y: -0.16, w: 0.3, h: 0.32, round: 0.1, fill: 'team' },
        { part: 'coil', shape: 'circle', x: 0.08, y: 0, r: 0.16, fill: '#67e8f9', stroke: '#1d4ed8', width: 0.04 },
        { part: 'head', shape: 'ellipse', x: 0.42, y: 0, rx: 0.22, ry: 0.24, fill: '#1e40af', stroke: '#0b1638', width: 0.04 },
        { part: 'eye-l', shape: 'circle', x: 0.52, y: -0.13, r: 0.06, fill: '#a5f3fc' },
        { part: 'eye-r', shape: 'circle', x: 0.52, y: 0.13, r: 0.06, fill: '#a5f3fc' },
      ],
      anim: {
        idle: [
          { part: 'coil', period: 1.4, keys: [{ t: 0, scale: 0.85 }, { t: 0.5, scale: 1.2 }, { t: 1, scale: 0.85 }] },
          { part: 'wing-l', period: 0.9, keys: [{ t: 0, rotate: 0 }, { t: 0.5, rotate: -6 }, { t: 1, rotate: 0 }] },
          { part: 'wing-r', period: 0.9, keys: [{ t: 0, rotate: 0 }, { t: 0.5, rotate: 6 }, { t: 1, rotate: 0 }] },
        ],
        move: [
          { part: 'wing-l', period: 0.32, keys: [{ t: 0, rotate: -10 }, { t: 0.5, rotate: 12 }, { t: 1, rotate: -10 }] },
          { part: 'wing-r', period: 0.32, keys: [{ t: 0, rotate: 10 }, { t: 0.5, rotate: -12 }, { t: 1, rotate: 10 }] },
        ],
        attack: [
          { part: 'coil', period: 0.25, keys: [{ t: 0, scale: 1 }, { t: 0.4, scale: 1.45 }, { t: 1, scale: 1 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [920, 340], duration: 0.11, gain: 0.22 }],
      death: [{ wave: 'noise', duration: 0.3, gain: 0.28, filter: { type: 'lowpass', freq: 900 } }],
      ready: [{ wave: 'triangle', freq: [500, 860], duration: 0.16, gain: 0.2 }],
      ability: {
        'static-burst': [{ wave: 'saw', freq: [640, 220], duration: 0.24, gain: 0.26 }],
      },
    },
  },
});
