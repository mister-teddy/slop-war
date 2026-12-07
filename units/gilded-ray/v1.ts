import { barrier, defineUnit, linearGradient, radialGradient, sequence, status } from '@slopwar/api';

export default defineUnit({
  id: 'gilded-ray',
  baseRace: 'fish',
  unit: {
    name: 'Gilded Ray',
    desc: 'Sun-winged skyreef glider that strafes targets with twin golden bolts and raises a prism barrier.',
    tier: 2,
    from: 'skyreef',
    requires: ['tide-archive'],
    supply: 2,
    air: true,
    hp: 85,
    shields: 65,
    armor: 0,
    speed: 4.1,
    sight: 11,
    size: 'medium',
    attributes: ['light', 'bio'],
    weapons: [
      {
        name: 'Suncrest Bolts',
        damage: 7,
        hits: 2,
        cooldown: 1.05,
        range: 5.2,
        targets: 'both',
        bonus: { light: 3 },
        fireWhileMoving: true,
        projectile: { speed: 22, look: 'orb' },
      },
    ],
    abilities: {
      prismGlide: {
        name: 'Prism Glide',
        desc: 'Projects a shimmering barrier and catches a bright updraft for burst speed.',
        target: 'self',
        cooldown: 18,
        effect: sequence(barrier(30, 4), status({ speed: 0.3 }, 3.5)),
      },
    },
    art: {
      parts: [
        { part: 'tail', shape: 'line', from: [-0.35, 0], to: [-1.15, 0], stroke: '#a86518', width: 0.09 },
        { part: 'wing-l', shape: 'poly', points: [[0.32, -0.15], [-0.15, -1.05], [-0.52, -0.56], [-0.28, -0.15]], fill: linearGradient([0, -0.15], [-0.2, -1.0], ['#d4841c', '#ffe270']), stroke: '#4d2b07', width: 0.04 },
        { part: 'wing-r', shape: 'poly', points: [[0.32, 0.15], [-0.15, 1.05], [-0.52, 0.56], [-0.28, 0.15]], fill: linearGradient([0, 0.15], [-0.2, 1.0], ['#d4841c', '#ffe270']), stroke: '#4d2b07', width: 0.04 },
        { part: 'body', shape: 'ellipse', x: 0.05, y: 0, rx: 0.62, ry: 0.28, fill: linearGradient([-0.5, 0], [0.6, 0], ['#b56514', '#f7be43']), stroke: '#4d2b07', width: 0.04 },
        { part: 'stripe', shape: 'ellipse', x: -0.02, y: 0, rx: 0.34, ry: 0.15, fill: 'team' },
        { part: 'crest', shape: 'circle', x: 0.38, y: 0, r: 0.16, fill: radialGradient(0.4, 0, 0.16, ['#fff8cc', '#ffae2b']) },
        { part: 'horn-l', shape: 'poly', points: [[0.52, -0.14], [0.84, -0.22], [0.64, -0.05]], fill: '#ffdf78', stroke: '#4d2b07', width: 0.03 },
        { part: 'horn-r', shape: 'poly', points: [[0.52, 0.14], [0.84, 0.22], [0.64, 0.05]], fill: '#ffdf78', stroke: '#4d2b07', width: 0.03 },
        { part: 'eye-l', shape: 'circle', x: 0.44, y: -0.13, r: 0.04, fill: '#1c1205' },
        { part: 'eye-r', shape: 'circle', x: 0.44, y: 0.13, r: 0.04, fill: '#1c1205' },
      ],
      anim: {
        idle: [
          { part: 'wing-l', period: 1.1, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.9 }, { t: 1, scale: 1 }] },
          { part: 'wing-r', period: 1.1, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.9 }, { t: 1, scale: 1 }] },
        ],
        move: [
          { part: 'wing-l', period: 0.55, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.82 }, { t: 1, scale: 1 }] },
          { part: 'wing-r', period: 0.55, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.82 }, { t: 1, scale: 1 }] },
        ],
        attack: [
          { part: 'crest', period: 0.28, keys: [{ t: 0, scale: 1 }, { t: 0.35, scale: 1.35 }, { t: 1, scale: 1 }] },
        ],
      },
    },
    sound: {
      attack: [{ wave: 'triangle', freq: [880, 420], duration: 0.1, gain: 0.2 }],
      death: [{ wave: 'saw', freq: [640, 180], duration: 0.3, gain: 0.26, filter: { type: 'bandpass', freq: 950 } }],
      ready: [{ wave: 'sine', freq: [620, 1080], duration: 0.15, gain: 0.2 }],
      ability: {
        prismGlide: [{ wave: 'sine', freq: [520, 960], duration: 0.22, gain: 0.22 }],
      },
    },
  },
});
