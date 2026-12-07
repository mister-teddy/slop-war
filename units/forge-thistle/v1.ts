import { area, barrier, damage, defineUnit, linearGradient, radialGradient, sequence, status } from '@slopwar/api';

export default defineUnit({
  id: 'forge-thistle',
  baseRace: 'plants',
  unit: {
    name: 'Forge Thistle',
    desc: 'Brass-hooped ironwood thistle that fires riveted thorns and vents a scalding steam barrier.',
    tier: 2,
    from: 'potting-grove',
    requires: ['elder-sunbloom'],
    supply: 2,
    hp: 135,
    armor: 2,
    speed: 2.95,
    sight: 10,
    size: 'medium',
    attributes: ['armored', 'mech'],
    weapons: [
      {
        name: 'Rivet Thorns',
        damage: 14,
        cooldown: 1.25,
        range: 5.5,
        targets: 'both',
        bonus: { armored: 5 },
        projectile: { speed: 19, look: 'spike' },
      },
    ],
    abilities: {
      steamVent: {
        name: 'Steam Vent',
        desc: 'Vents pressurized steam to raise a brass barrier and scald nearby ground foes.',
        target: 'self',
        cooldown: 18,
        effect: sequence(barrier(25, 4), area(2.3, 'enemies', damage(16, { light: 6 }))),
      },
    },
    art: {
      parts: [
        { part: 'pot', shape: 'circle', x: 0, y: 0, r: 0.44, fill: radialGradient(0, 0, 0.44, ['#64707d', '#2b313a']), stroke: '#1b2026', width: 0.05 },
        { part: 'hoop', shape: 'circle', x: 0, y: 0, r: 0.38, stroke: '#c9933b', width: 0.06 },
        { part: 'leaf-1', shape: 'poly', points: [[0.15, -0.15], [0.58, -0.45], [0.35, -0.04]], fill: linearGradient([0.1, -0.1], [0.58, -0.45], ['#3f6a2a', '#8aa84f']), stroke: '#203814', width: 0.03 },
        { part: 'leaf-2', shape: 'poly', points: [[0.15, 0.15], [0.58, 0.45], [0.35, 0.04]], fill: linearGradient([0.1, 0.1], [0.58, 0.45], ['#3f6a2a', '#8aa84f']), stroke: '#203814', width: 0.03 },
        { part: 'leaf-3', shape: 'poly', points: [[-0.15, -0.15], [-0.55, -0.42], [-0.32, -0.04]], fill: '#3f6a2a', stroke: '#203814', width: 0.03 },
        { part: 'leaf-4', shape: 'poly', points: [[-0.15, 0.15], [-0.55, 0.42], [-0.32, 0.04]], fill: '#3f6a2a', stroke: '#203814', width: 0.03 },
        { part: 'gear', shape: 'circle', x: 0, y: 0, r: 0.27, fill: '#c9933b', stroke: '#7d551b', width: 0.04 },
        { part: 'bloom', shape: 'circle', x: 0.05, y: 0, r: 0.17, fill: 'team', stroke: '#2b313a', width: 0.03 },
        { part: 'pipe', shape: 'rect', x: 0.18, y: -0.06, w: 0.34, h: 0.12, round: 0.04, fill: '#d6a449', stroke: '#2b313a', width: 0.03 },
      ],
      anim: {
        idle: [
          { part: 'gear', period: 2.4, keys: [{ t: 0, rotate: 0 }, { t: 0.5, rotate: 180 }, { t: 1, rotate: 360 }] },
        ],
        move: [
          { part: 'pot', period: 0.5, keys: [{ t: 0, scale: 0.96 }, { t: 0.5, scale: 1.04 }, { t: 1, scale: 0.96 }] },
        ],
        attack: [
          { part: 'pipe', period: 0.25, keys: [{ t: 0, dx: 0 }, { t: 0.3, dx: -0.08 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [660, 280], duration: 0.11, gain: 0.22 }],
      death: [{ wave: 'noise', duration: 0.38, gain: 0.32, filter: { type: 'lowpass', freq: 780 } }],
      ready: [{ wave: 'triangle', freq: [360, 640], duration: 0.16, gain: 0.22 }],
      ability: {
        steamVent: [{ wave: 'noise', duration: 0.26, gain: 0.26, filter: { type: 'bandpass', freq: 1100 } }],
      },
    },
  },
});
