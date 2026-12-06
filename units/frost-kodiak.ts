// Sample standalone custom unit: attaches to Bears (`baseRace: 'bears'`) and can be checked,
// auto-priced, counter-simulated (`slop duel units/frost-kodiak.ts`), and played in matches.

import { defineUnit, linearGradient, radialGradient } from '@slopwar/api';
import type bears from '../users/mister-teddy/races/bears/index.ts';

export default defineUnit<typeof bears>({
  id: 'frost-kodiak',
  baseRace: 'bears',
  unit: {
    name: 'Frost Kodiak',
    desc: 'Arctic-plated steam tank that fires cryo-shells, slowing armored formations in a frost blast.',
    tier: 2,
    from: 'steamworks',
    requires: ['armory'],
    supply: 3,
    hp: 195,
    armor: 2,
    speed: 2.9,
    sight: 10,
    size: 'large',
    attributes: ['armored', 'mech'],
    weapons: [
      {
        name: 'Cryo Mortar',
        damage: 24,
        cooldown: 1.5,
        range: 8,
        targets: 'ground',
        bonus: { armored: 12 },
        splash: { radius: 1.1, falloff: 'linear' },
        slow: { amount: 0.35, duration: 2.5 },
        projectile: { speed: 18, look: 'shell' },
      },
    ],
    art: {
      parts: [
        { part: 'hull', shape: 'ellipse', x: -0.1, y: 0, rx: 0.95, ry: 0.78, fill: radialGradient(0, 0, 0.95, ['#e2f1ff', '#7ca7cc']) },
        { part: 'armor', shape: 'rect', x: -0.82, y: -0.62, w: 1.15, h: 1.24, round: 0.25, fill: linearGradient([-0.8, 0], [0.3, 0], ['#2b4a68', '#5f8bb3']), stroke: '#1b3044', width: 0.05 },
        { part: 'stripe', shape: 'rect', x: -0.68, y: -0.62, w: 0.28, h: 1.24, fill: 'team' },
        { part: 'turret', shape: 'circle', x: -0.25, y: 0, r: 0.38, fill: '#355c7d', stroke: '#9cd6ff', width: 0.05 },
        { part: 'barrel', shape: 'rect', x: -0.25, y: -0.14, w: 1.45, h: 0.28, round: 0.1, fill: '#1e3a52', stroke: '#8be0ff', width: 0.04 },
        { part: 'cryo', shape: 'circle', x: 1.18, y: 0, r: 0.16, fill: '#7ce8ff' },
      ],
      anim: {
        idle: [{ part: 'cryo', period: 1.8, keys: [{ t: 0, scale: 0.9 }, { t: 0.5, scale: 1.25 }, { t: 1, scale: 0.9 }] }],
        attack: [{ part: 'barrel', period: 0.5, keys: [{ t: 0, dx: 0 }, { t: 0.25, dx: -0.25 }, { t: 1, dx: 0 }] }],
      },
    },
    sound: {
      attack: [
        { wave: 'saw', freq: [220, 75], duration: 0.28, gain: 0.35, filter: { type: 'lowpass', freq: 900 } },
        { wave: 'noise', duration: 0.2, delay: 0.04, gain: 0.22, filter: { type: 'highpass', freq: 1800 } },
      ],
      death: [{ wave: 'noise', duration: 0.45, gain: 0.4, filter: { type: 'lowpass', freq: 650 } }],
    },
  },
});
