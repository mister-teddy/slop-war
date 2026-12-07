import { area, damage, defineUnit, linearGradient, radialGradient, sequence, status } from '@slopwar/api';

export default defineUnit({
  id: 'neon-pike',
  baseRace: 'fish',
  unit: {
    name: 'Neon Pike',
    desc: 'Luminous reef hunter that darts through currents firing refracted prism needles.',
    tier: 2,
    from: 'grotto',
    requires: ['tide-archive'],
    supply: 2,
    hp: 90,
    shields: 65,
    armor: 1,
    speed: 3.75,
    sight: 10,
    size: 'medium',
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Prism Needle',
        damage: 11,
        cooldown: 0.9,
        range: 5.5,
        targets: 'both',
        bonus: { armored: 5 },
        projectile: { speed: 22, look: 'spike' },
      },
    ],
    abilities: {
      prismSurge: {
        name: 'Prism Surge',
        desc: 'Releases a dazzling bioluminescent flash that damages and slows nearby enemies.',
        target: 'self',
        cooldown: 16,
        effect: area(2.4, 'enemies', sequence(damage(12), status({ speed: -0.35 }, 2.5))),
      },
    },
    art: {
      parts: [
        { part: 'body', shape: 'ellipse', x: -0.08, y: 0, rx: 0.85, ry: 0.28, fill: linearGradient([-0.9, 0], [0.8, 0], ['#ff6b35', '#ffbe3d']), stroke: '#2b1236', width: 0.04 },
        { part: 'crest', shape: 'poly', points: [[-0.55, 0], [-0.1, -0.38], [0.25, 0]], fill: 'team', stroke: '#2b1236', width: 0.03 },
        { part: 'tail', shape: 'poly', points: [[-0.85, 0], [-1.2, -0.34], [-1.05, 0], [-1.2, 0.34]], fill: radialGradient(-1.0, 0, 0.35, ['#ff8e53', '#8a235e']), stroke: '#2b1236', width: 0.03 },
        { part: 'head', shape: 'poly', points: [[0.55, -0.22], [1.05, 0], [0.55, 0.22]], fill: '#ff9642', stroke: '#2b1236', width: 0.04 },
        { part: 'eye', shape: 'circle', x: 0.72, y: -0.07, r: 0.06, fill: '#7ef9ff' },
        { part: 'core', shape: 'ellipse', x: 0.12, y: 0, rx: 0.28, ry: 0.1, fill: '#7ef9ff' },
      ],
      anim: {
        idle: [{ part: 'core', period: 1.5, keys: [{ t: 0, scale: 0.9 }, { t: 0.5, scale: 1.2 }, { t: 1, scale: 0.9 }] }],
        move: [{ part: 'tail', period: 0.4, keys: [{ t: 0, rotate: -14 }, { t: 0.5, rotate: 14 }, { t: 1, rotate: -14 }] }],
        attack: [{ part: 'body', period: 0.3, keys: [{ t: 0, dx: 0 }, { t: 0.35, dx: 0.16 }, { t: 1, dx: 0 }] }],
      },
    },
    sound: {
      attack: [{ wave: 'triangle', freq: [780, 320], duration: 0.14, gain: 0.22, filter: { type: 'bandpass', freq: 1400 } }],
      death: [{ wave: 'noise', duration: 0.3, gain: 0.26, filter: { type: 'lowpass', freq: 800 } }],
      ready: [{ wave: 'sine', freq: [440, 720], duration: 0.18, gain: 0.2 }],
      ability: {
        prismSurge: [{ wave: 'sine', freq: [900, 360], duration: 0.24, gain: 0.25 }],
      },
    },
  },
});
