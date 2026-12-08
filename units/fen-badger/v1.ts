import { area, damage, defineUnit, linearGradient, radialGradient, sequence, status } from '@slopwar/api';

export default defineUnit({
  id: 'fen-badger',
  baseRace: 'bears',
  unit: {
    name: 'Fen Badger',
    desc: 'Moss-backed bog badger wearing timber bracers. Cleaves front lines with heavy claws and splashes mire to bog down squads.',
    tier: 2,
    from: 'bunkhouse',
    requires: ['armory'],
    supply: 2.5,
    hp: 215,
    armor: 2,
    speed: 3.1,
    sight: 9,
    size: 'medium',
    attributes: ['armored', 'bio'],
    weapons: [
      {
        name: 'Briar Claws',
        damage: 13,
        hits: 2,
        cooldown: 1.15,
        range: 0.9,
        targets: 'ground',
        bonus: { light: 4 },
      },
    ],
    abilities: {
      mireSlam: {
        name: 'Mire Slam',
        desc: 'Pounds the bog floor, damaging and slowing nearby ground foes for 3.5 seconds.',
        target: 'self',
        cooldown: 18,
        effect: area(2.2, 'enemies', sequence(damage(16), status({ speed: -0.35 }, 3.5))),
      },
    },
    art: {
      parts: [
        { part: 'body', shape: 'ellipse', x: -0.1, y: 0, rx: 0.56, ry: 0.48, fill: linearGradient([-0.55, 0], [0.45, 0], ['#3c4f2b', '#6d8a45']), stroke: '#1b2612', width: 0.05 },
        { part: 'vest', shape: 'rect', x: -0.4, y: -0.34, w: 0.46, h: 0.68, round: 0.18, fill: 'team', stroke: '#1b2612', width: 0.04 },
        { part: 'stripe', shape: 'rect', x: -0.45, y: -0.09, w: 0.72, h: 0.18, round: 0.08, fill: '#dfe8c5' },
        { part: 'paw-l', shape: 'ellipse', x: 0.34, y: -0.4, rx: 0.2, ry: 0.14, fill: '#4e5940', stroke: '#1b2612', width: 0.04 },
        { part: 'paw-r', shape: 'ellipse', x: 0.34, y: 0.4, rx: 0.2, ry: 0.14, fill: '#4e5940', stroke: '#1b2612', width: 0.04 },
        { part: 'claw-l', shape: 'poly', points: [[0.48, -0.48], [0.76, -0.4], [0.48, -0.3]], fill: '#dce3cc', stroke: '#2c3621', width: 0.03 },
        { part: 'claw-r', shape: 'poly', points: [[0.48, 0.3], [0.76, 0.4], [0.48, 0.48]], fill: '#dce3cc', stroke: '#2c3621', width: 0.03 },
        { part: 'head', shape: 'ellipse', x: 0.34, y: 0, rx: 0.28, ry: 0.26, fill: radialGradient(0.36, 0, 0.28, ['#59694a', '#2c3621']), stroke: '#161c10', width: 0.04 },
        { part: 'snout', shape: 'poly', points: [[0.46, -0.14], [0.72, 0], [0.46, 0.14]], fill: '#e6edd5', stroke: '#1b2612', width: 0.03 },
        { part: 'eye-l', shape: 'circle', x: 0.42, y: -0.12, r: 0.05, fill: '#ffe066' },
        { part: 'eye-r', shape: 'circle', x: 0.42, y: 0.12, r: 0.05, fill: '#ffe066' },
      ],
      anim: {
        idle: [
          { part: 'body', period: 1.9, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.04 }, { t: 1, scale: 1 }] },
        ],
        move: [
          { part: 'paw-l', period: 0.4, keys: [{ t: 0, dx: 0.08 }, { t: 0.5, dx: -0.08 }, { t: 1, dx: 0.08 }] },
          { part: 'paw-r', period: 0.4, keys: [{ t: 0, dx: -0.08 }, { t: 0.5, dx: 0.08 }, { t: 1, dx: -0.08 }] },
        ],
        attack: [
          { part: 'claw-l', period: 0.28, keys: [{ t: 0, dx: 0 }, { t: 0.35, dx: 0.18 }, { t: 1, dx: 0 }] },
          { part: 'claw-r', period: 0.28, keys: [{ t: 0, dx: 0 }, { t: 0.35, dx: 0.18 }, { t: 1, dx: 0 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'saw', freq: [290, 110], duration: 0.12, gain: 0.25, filter: { type: 'lowpass', freq: 950 } }],
      death: [{ wave: 'noise', duration: 0.35, gain: 0.3, filter: { type: 'lowpass', freq: 720 } }],
      ready: [{ wave: 'triangle', freq: [240, 420], duration: 0.16, gain: 0.22 }],
      ability: {
        mireSlam: [{ wave: 'noise', duration: 0.28, gain: 0.28, filter: { type: 'lowpass', freq: 520 } }],
      },
    },
  },
});
