import { area, damage, defineUnit, linearGradient, radialGradient, sequence, status } from '@slopwar/api';

export default defineUnit({
  id: 'crimson-sapper',
  baseRace: 'bears',
  unit: {
    name: 'Crimson Sapper',
    desc: 'Agile scarlet skirmisher armed with an incendiary carbine and blinding flare charges.',
    tier: 1,
    from: 'bunkhouse',
    supply: 1.5,
    hp: 90,
    armor: 0,
    speed: 3.65,
    sight: 9,
    size: 'small',
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Ember Carbine',
        damage: 7,
        cooldown: 0.72,
        range: 5,
        targets: 'both',
        bonus: { light: 4 },
        projectile: { speed: 22, look: 'bullet' },
      },
    ],
    abilities: {
      flareCharge: {
        name: 'Flare Charge',
        desc: 'Tosses a scarlet flare charge that scorches foes and slows their attack speed.',
        target: 'point',
        range: 5.5,
        cooldown: 16,
        effect: area(1.8, 'enemies', sequence(damage(10), status({ attackSpeed: -0.25 }, 3))),
      },
    },
    art: {
      parts: [
        { part: 'body', shape: 'ellipse', x: -0.1, y: 0, rx: 0.54, ry: 0.48, fill: radialGradient(-0.1, 0, 0.56, ['#c93848', '#5e111d']), stroke: '#29080f', width: 0.04 },
        { part: 'pack', shape: 'rect', x: -0.52, y: -0.28, w: 0.3, h: 0.56, round: 0.08, fill: linearGradient([-0.5, 0], [-0.2, 0], ['#3b1219', '#8a1e2e']), stroke: '#29080f', width: 0.03 },
        { part: 'scarf', shape: 'rect', x: 0.05, y: -0.34, w: 0.22, h: 0.68, round: 0.08, fill: 'team', stroke: '#29080f', width: 0.03 },
        { part: 'head', shape: 'circle', x: 0.34, y: 0, r: 0.24, fill: '#a6333f', stroke: '#29080f', width: 0.04 },
        { part: 'goggles', shape: 'rect', x: 0.42, y: -0.16, w: 0.14, h: 0.32, round: 0.05, fill: '#ffcf5c', stroke: '#29080f', width: 0.03 },
        { part: 'barrel', shape: 'rect', x: 0.16, y: 0.32, w: 0.72, h: 0.11, round: 0.03, fill: '#3a3033', stroke: '#1c1215', width: 0.03 },
        { part: 'muzzle', shape: 'circle', x: 0.88, y: 0.375, r: 0.07, fill: '#ff7a45' },
      ],
      anim: {
        idle: [{ part: 'body', period: 1.6, keys: [{ t: 0, scale: 0.98 }, { t: 0.5, scale: 1.03 }, { t: 1, scale: 0.98 }] }],
        move: [{ part: 'body', period: 0.38, keys: [{ t: 0, rotate: -6 }, { t: 0.5, rotate: 6 }, { t: 1, rotate: -6 }] }],
        attack: [{ part: 'barrel', period: 0.28, keys: [{ t: 0, dx: 0 }, { t: 0.3, dx: -0.12 }, { t: 1, dx: 0 }] }],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [420, 180], duration: 0.12, gain: 0.22, filter: { type: 'bandpass', freq: 1200 } }],
      death: [{ wave: 'noise', duration: 0.28, gain: 0.28, filter: { type: 'lowpass', freq: 850 } }],
      ready: [{ wave: 'triangle', freq: [380, 620], duration: 0.16, gain: 0.2 }],
      ability: {
        flareCharge: [{ wave: 'noise', duration: 0.22, gain: 0.26, filter: { type: 'bandpass', freq: 1400 } }],
      },
    },
  },
});
