import { defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'iron-hound',
  baseRace: 'bears',
  unit: {
    name: 'Iron Hound',
    desc: 'Steam-driven armored war-hound with twin flak repeaters and a sprint overdrive.',
    tier: 2,
    from: 'steamworks',
    requires: ['armory'],
    supply: 2,
    hp: 140,
    armor: 2,
    speed: 3.5,
    sight: 10,
    size: 'medium',
    attributes: ['armored', 'mech'],
    weapons: [
      {
        name: 'Twin Flak Repeaters',
        damage: 8,
        hits: 2,
        cooldown: 0.95,
        range: 5,
        targets: 'both',
        bonus: { light: 3 },
        projectile: { speed: 24, look: 'bullet' },
      },
    ],
    abilities: {
      overdrive: {
        name: 'Boiler Overdrive',
        desc: 'Vents superheated steam to boost movement and fire rate.',
        target: 'self',
        cooldown: 16,
        effect: status({ speed: 0.35, attackSpeed: 0.25 }, 4),
      },
    },
    art: {
      parts: [
        { part: 'leg-fl', shape: 'rect', x: 0.18, y: -0.66, w: 0.34, h: 0.22, round: 0.06, fill: '#4e545c', stroke: '#22262b', width: 0.04 },
        { part: 'leg-fr', shape: 'rect', x: 0.18, y: 0.44, w: 0.34, h: 0.22, round: 0.06, fill: '#4e545c', stroke: '#22262b', width: 0.04 },
        { part: 'leg-bl', shape: 'rect', x: -0.56, y: -0.64, w: 0.34, h: 0.22, round: 0.06, fill: '#4e545c', stroke: '#22262b', width: 0.04 },
        { part: 'leg-br', shape: 'rect', x: -0.56, y: 0.42, w: 0.34, h: 0.22, round: 0.06, fill: '#4e545c', stroke: '#22262b', width: 0.04 },
        { part: 'chassis', shape: 'rect', x: -0.66, y: -0.44, w: 1.12, h: 0.88, round: 0.22, fill: linearGradient([-0.66, 0], [0.46, 0], ['#454c57', '#7b8594']), stroke: '#1f2329', width: 0.05 },
        { part: 'saddle', shape: 'rect', x: -0.35, y: -0.34, w: 0.48, h: 0.68, round: 0.1, fill: 'team' },
        { part: 'gun-l', shape: 'rect', x: 0.1, y: -0.5, w: 0.68, h: 0.16, round: 0.04, fill: '#2c3138', stroke: '#c79a4b', width: 0.03 },
        { part: 'gun-r', shape: 'rect', x: 0.1, y: 0.34, w: 0.68, h: 0.16, round: 0.04, fill: '#2c3138', stroke: '#c79a4b', width: 0.03 },
        { part: 'head', shape: 'poly', points: [[0.35, -0.26], [0.82, -0.14], [0.82, 0.14], [0.35, 0.26]], fill: radialGradient(0.55, 0, 0.35, ['#9aa4b2', '#4c535e']), stroke: '#1f2329', width: 0.05 },
        { part: 'visor', shape: 'rect', x: 0.58, y: -0.12, w: 0.16, h: 0.24, round: 0.04, fill: '#ffbe3b' },
      ],
      anim: {
        idle: [
          { part: 'visor', period: 1.8, keys: [{ t: 0, alpha: 0.75 }, { t: 0.5, alpha: 1 }, { t: 1, alpha: 0.75 }] },
        ],
        move: [
          { part: 'leg-fl', period: 0.36, keys: [{ t: 0, dx: 0.08 }, { t: 0.5, dx: -0.08 }, { t: 1, dx: 0.08 }] },
          { part: 'leg-br', period: 0.36, keys: [{ t: 0, dx: 0.08 }, { t: 0.5, dx: -0.08 }, { t: 1, dx: 0.08 }] },
          { part: 'leg-fr', period: 0.36, keys: [{ t: 0, dx: -0.08 }, { t: 0.5, dx: 0.08 }, { t: 1, dx: -0.08 }] },
          { part: 'leg-bl', period: 0.36, keys: [{ t: 0, dx: -0.08 }, { t: 0.5, dx: 0.08 }, { t: 1, dx: -0.08 }] },
        ],
        attack: [
          { part: 'gun-l', period: 0.25, keys: [{ t: 0, dx: 0 }, { t: 0.3, dx: -0.14 }, { t: 1, dx: 0 }] },
          { part: 'gun-r', period: 0.25, keys: [{ t: 0, dx: 0 }, { t: 0.3, dx: -0.14 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'square', freq: [420, 140], duration: 0.1, gain: 0.24, filter: { type: 'lowpass', freq: 1400 } }],
      death: [{ wave: 'noise', duration: 0.42, gain: 0.36, filter: { type: 'lowpass', freq: 720 } }],
      ready: [{ wave: 'saw', freq: [260, 440], duration: 0.16, gain: 0.22, filter: { type: 'lowpass', freq: 1100 } }],
      ability: {
        overdrive: [{ wave: 'noise', duration: 0.22, gain: 0.26, filter: { type: 'bandpass', freq: 1500 } }],
      },
    },
  },
});
