import { area, damage, defineUnit, linearGradient, radialGradient, status } from '@slopwar/api';

export default defineUnit({
  id: 'flare-bramble',
  baseRace: 'plants',
  unit: {
    name: 'Flare Bramble',
    desc: 'Scorched ember-briar in a cracked clay pot that lobs blazing thorns and ignites nearby foes.',
    tier: 2,
    from: 'potting-grove',
    requires: ['elder-sunbloom'],
    supply: 2,
    hp: 95,
    armor: 1,
    speed: 3.1,
    sight: 10,
    size: 'medium',
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Blazing Thorns',
        damage: 9,
        hits: 2,
        cooldown: 1.15,
        range: 5.5,
        targets: 'both',
        bonus: { light: 3 },
        projectile: { speed: 20, look: 'spike' },
      },
    ],
    abilities: {
      cinderBurst: {
        name: 'Cinder Burst',
        desc: 'Erupts a ring of burning petals that scorches and slows nearby ground foes.',
        target: 'self',
        cooldown: 18,
        effect: area(2.4, 'enemies', damage(24, { light: 10 })),
      },
      sunSprint: {
        name: 'Sun Sprint',
        desc: 'Draws solar heat to surge movement and attack speed.',
        target: 'self',
        cooldown: 16,
        effect: status({ speed: 0.3, attackSpeed: 0.25 }, 4),
      },
    },
    art: {
      parts: [
        { part: 'pot', shape: 'circle', x: 0, y: 0, r: 0.44, fill: linearGradient([-0.4, -0.4], [0.4, 0.4], ['#c86b3c', '#7a3719']), stroke: '#451d0b', width: 0.05 },
        { part: 'rim', shape: 'circle', x: 0, y: 0, r: 0.48, stroke: '#e08b58', width: 0.06 },
        { part: 'leaf-l', shape: 'ellipse', x: -0.15, y: -0.45, rx: 0.34, ry: 0.16, rotate: -35, fill: '#4fa832', stroke: '#235914', width: 0.04 },
        { part: 'leaf-r', shape: 'ellipse', x: -0.15, y: 0.45, rx: 0.34, ry: 0.16, rotate: 35, fill: '#4fa832', stroke: '#235914', width: 0.04 },
        { part: 'petal-1', shape: 'poly', points: [[0.1, -0.32], [0.55, -0.46], [0.35, -0.1]], fill: '#ff7a29', stroke: '#9c2c0c', width: 0.03 },
        { part: 'petal-2', shape: 'poly', points: [[0.1, 0.32], [0.55, 0.46], [0.35, 0.1]], fill: '#ff7a29', stroke: '#9c2c0c', width: 0.03 },
        { part: 'crown', shape: 'circle', x: 0.05, y: 0, r: 0.32, fill: radialGradient(0.05, 0, 0.34, ['#ffe36e', '#e8491d']), stroke: 'team', width: 0.06 },
        { part: 'core', shape: 'circle', x: 0.16, y: 0, r: 0.13, fill: '#fff8c9' },
      ],
      anim: {
        idle: [
          { part: 'crown', period: 1.8, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.07 }, { t: 1, scale: 1 }] },
        ],
        move: [
          { part: 'leaf-l', period: 0.4, keys: [{ t: 0, rotate: -25 }, { t: 0.5, rotate: -45 }, { t: 1, rotate: -25 }] },
          { part: 'leaf-r', period: 0.4, keys: [{ t: 0, rotate: 25 }, { t: 0.5, rotate: 45 }, { t: 1, rotate: 25 }] },
        ],
        attack: [
          { part: 'crown', period: 0.28, keys: [{ t: 0, dx: 0 }, { t: 0.3, dx: 0.14 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [680, 260], duration: 0.11, gain: 0.22, filter: { type: 'bandpass', freq: 1300 } }],
      death: [{ wave: 'noise', duration: 0.34, gain: 0.28, filter: { type: 'lowpass', freq: 820 } }],
      ready: [{ wave: 'triangle', freq: [480, 760], duration: 0.16, gain: 0.22 }],
      ability: {
        cinderBurst: [{ wave: 'noise', duration: 0.25, gain: 0.28, filter: { type: 'bandpass', freq: 900 } }],
        sunSprint: [{ wave: 'sine', freq: [420, 840], duration: 0.18, gain: 0.2 }],
      },
    },
  },
});
