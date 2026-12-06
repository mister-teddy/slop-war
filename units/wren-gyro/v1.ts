import { defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'wren-gyro',
  baseRace: 'bears',
  unit: {
    name: 'Wren Gyro',
    desc: 'Swift clockwork rotor-scout with twin autocannons and an evasive slipstream boost.',
    tier: 2,
    from: 'airfield',
    requires: ['armory'],
    supply: 2,
    air: true,
    hp: 115,
    armor: 0,
    speed: 4.4,
    sight: 11,
    size: 'medium',
    attributes: ['light', 'mech'],
    weapons: [
      {
        name: 'Twin Rotor Cannons',
        damage: 7,
        hits: 2,
        cooldown: 0.9,
        range: 5.5,
        targets: 'both',
        bonus: { light: 3 },
        projectile: { speed: 24, look: 'bullet' },
      },
    ],
    abilities: {
      slipstream: {
        name: 'Slipstream Surge',
        desc: 'Spins the twin rotors into overdrive for burst speed and rapid fire.',
        target: 'self',
        cooldown: 15,
        effect: status({ speed: 0.35, attackSpeed: 0.25 }, 4),
      },
    },
    art: {
      parts: [
        { part: 'skid-l', shape: 'rect', x: -0.48, y: -0.56, w: 0.92, h: 0.1, round: 0.04, fill: '#3a3f47', stroke: '#1e2228', width: 0.03 },
        { part: 'skid-r', shape: 'rect', x: -0.48, y: 0.46, w: 0.92, h: 0.1, round: 0.04, fill: '#3a3f47', stroke: '#1e2228', width: 0.03 },
        { part: 'tail-boom', shape: 'rect', x: -1.08, y: -0.09, w: 0.65, h: 0.18, round: 0.05, fill: '#7c532d', stroke: '#2c1c0f', width: 0.04 },
        { part: 'tail-fin', shape: 'poly', points: [[-1.12, -0.34], [-0.88, 0], [-1.12, 0.34]], fill: 'team-dark', stroke: '#2c1c0f', width: 0.04 },
        { part: 'wing-l', shape: 'ellipse', x: -0.05, y: -0.62, rx: 0.26, ry: 0.46, rotate: -14, fill: 'team', stroke: '#2c1c0f', width: 0.04 },
        { part: 'wing-r', shape: 'ellipse', x: -0.05, y: 0.62, rx: 0.26, ry: 0.46, rotate: 14, fill: 'team', stroke: '#2c1c0f', width: 0.04 },
        { part: 'hull', shape: 'ellipse', x: 0.04, y: 0, rx: 0.68, ry: 0.38, fill: linearGradient([-0.64, 0], [0.72, 0], ['#966232', '#e09d4d']), stroke: '#2c1c0f', width: 0.05 },
        { part: 'canopy', shape: 'ellipse', x: 0.32, y: 0, rx: 0.28, ry: 0.22, fill: radialGradient(0.36, 0, 0.28, ['#d8f6ff', '#569ec2']), stroke: '#2c1c0f', width: 0.04 },
        { part: 'gun-l', shape: 'rect', x: 0.44, y: -0.32, w: 0.46, h: 0.11, round: 0.03, fill: '#2a2e35', stroke: '#d8a64e', width: 0.02 },
        { part: 'gun-r', shape: 'rect', x: 0.44, y: 0.21, w: 0.46, h: 0.11, round: 0.03, fill: '#2a2e35', stroke: '#d8a64e', width: 0.02 },
        { part: 'rotor-a', shape: 'rect', x: -0.06, y: -0.96, w: 0.12, h: 1.92, round: 0.05, fill: '#d8a64e', stroke: '#3a2810', width: 0.03 },
        { part: 'rotor-b', shape: 'rect', x: -0.96, y: -0.06, w: 1.92, h: 0.12, round: 0.05, fill: '#d8a64e', stroke: '#3a2810', width: 0.03 },
        { part: 'hub', shape: 'circle', x: 0, y: 0, r: 0.16, fill: '#f2c86b', stroke: '#3a2810', width: 0.04 },
      ],
      anim: {
        idle: [
          { part: 'rotor-a', period: 0.22, keys: [{ t: 0, rotate: 0 }, { t: 0.5, rotate: 180 }, { t: 1, rotate: 360 }] },
          { part: 'rotor-b', period: 0.22, keys: [{ t: 0, rotate: 0 }, { t: 0.5, rotate: 180 }, { t: 1, rotate: 360 }] },
        ],
        move: [
          { part: 'rotor-a', period: 0.14, keys: [{ t: 0, rotate: 0 }, { t: 0.5, rotate: 180 }, { t: 1, rotate: 360 }] },
          { part: 'rotor-b', period: 0.14, keys: [{ t: 0, rotate: 0 }, { t: 0.5, rotate: 180 }, { t: 1, rotate: 360 }] },
        ],
        attack: [
          { part: 'gun-l', period: 0.24, keys: [{ t: 0, dx: 0 }, { t: 0.3, dx: -0.12 }, { t: 1, dx: 0 }] },
          { part: 'gun-r', period: 0.24, keys: [{ t: 0, dx: 0 }, { t: 0.3, dx: -0.12 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'square', freq: [520, 180], duration: 0.09, gain: 0.22, filter: { type: 'lowpass', freq: 1600 } }],
      death: [{ wave: 'noise', duration: 0.38, gain: 0.34, filter: { type: 'lowpass', freq: 780 } }],
      ready: [{ wave: 'triangle', freq: [340, 620], duration: 0.16, gain: 0.22 }],
      ability: {
        slipstream: [{ wave: 'noise', duration: 0.24, gain: 0.24, filter: { type: 'bandpass', freq: 1800 } }],
      },
    },
  },
});
