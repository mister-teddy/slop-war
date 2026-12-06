import { defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'cobalt-strider',
  baseRace: 'bears',
  unit: {
    name: 'Cobalt Strider',
    desc: 'Swift bipedal rail-walker that pierces heavy armor and triggers overdrive.',
    tier: 2,
    from: 'steamworks',
    requires: ['armory'],
    supply: 2.5,
    hp: 135,
    armor: 1,
    speed: 3.7,
    sight: 10,
    size: 'medium',
    attributes: ['light', 'mech'],
    weapons: [
      {
        name: 'Cobalt Railgun',
        damage: 13,
        cooldown: 1.0,
        range: 6.5,
        targets: 'both',
        bonus: { armored: 7 },
        projectile: { speed: 28, look: 'beam' },
      },
    ],
    abilities: {
      overdrive: {
        name: 'Overdrive',
        desc: 'Surges cobalt capacitors for burst speed and rapid rail fire.',
        target: 'self',
        cooldown: 16,
        effect: status({ speed: 0.35, attackSpeed: 0.3 }, 4),
      },
    },
    art: {
      parts: [
        { part: 'leg-l', shape: 'rect', x: -0.35, y: -0.68, w: 0.52, h: 0.2, round: 0.06, fill: '#2a3444', stroke: '#10151d', width: 0.04 },
        { part: 'leg-r', shape: 'rect', x: -0.35, y: 0.48, w: 0.52, h: 0.2, round: 0.06, fill: '#2a3444', stroke: '#10151d', width: 0.04 },
        { part: 'rail-l', shape: 'rect', x: 0.05, y: -0.52, w: 1.05, h: 0.14, round: 0.04, fill: linearGradient([0.05, 0], [1.1, 0], ['#36475e', '#4dc3ff']), stroke: '#10151d', width: 0.04 },
        { part: 'rail-r', shape: 'rect', x: 0.05, y: 0.38, w: 1.05, h: 0.14, round: 0.04, fill: linearGradient([0.05, 0], [1.1, 0], ['#36475e', '#4dc3ff']), stroke: '#10151d', width: 0.04 },
        { part: 'chassis', shape: 'poly', points: [[-0.52, -0.36], [0.46, -0.44], [0.64, 0], [0.46, 0.44], [-0.52, 0.36]], fill: linearGradient([-0.5, 0], [0.6, 0], ['#1f3a60', '#3876c9']), stroke: '#0d192b', width: 0.05 },
        { part: 'crest', shape: 'poly', points: [[-0.4, -0.22], [0.05, -0.3], [0.2, 0], [0.05, 0.3], [-0.4, 0.22]], fill: 'team', stroke: '#0d192b', width: 0.04 },
        { part: 'visor', shape: 'ellipse', x: 0.32, y: 0, rx: 0.18, ry: 0.22, fill: radialGradient(0.35, 0, 0.2, ['#d8f6ff', '#22a6ff']), stroke: '#0d192b', width: 0.03 },
      ],
      anim: {
        idle: [
          { part: 'visor', period: 1.8, keys: [{ t: 0, scale: 0.92 }, { t: 0.5, scale: 1.15 }, { t: 1, scale: 0.92 }] },
        ],
        move: [
          { part: 'leg-l', period: 0.42, keys: [{ t: 0, dx: 0.12 }, { t: 0.5, dx: -0.12 }, { t: 1, dx: 0.12 }] },
          { part: 'leg-r', period: 0.42, keys: [{ t: 0, dx: -0.12 }, { t: 0.5, dx: 0.12 }, { t: 1, dx: -0.12 }] },
        ],
        attack: [
          { part: 'rail-l', period: 0.32, keys: [{ t: 0, dx: 0 }, { t: 0.25, dx: -0.18 }, { t: 1, dx: 0 }] },
          { part: 'rail-r', period: 0.32, keys: [{ t: 0, dx: 0 }, { t: 0.25, dx: -0.18 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [880, 220], duration: 0.13, gain: 0.24, filter: { type: 'bandpass', freq: 1600 } }],
      death: [{ wave: 'noise', duration: 0.38, gain: 0.34, filter: { type: 'lowpass', freq: 750 } }],
      ready: [{ wave: 'triangle', freq: [340, 620], duration: 0.18, gain: 0.22 }],
      ability: {
        overdrive: [{ wave: 'saw', freq: [260, 720], duration: 0.24, gain: 0.24, filter: { type: 'highpass', freq: 500 } }],
      },
    },
  },
});
