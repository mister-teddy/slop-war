const e=`// Tier 2 (Great Nest): airborne specialists. Every unit flies: woodpeckers hover to drill walls,
// herons cloak in high mist to spear prey, owls hush and snare armies, hawks raid, pelicans ferry
// ground titans and crows keep watch.
import { area, blink, damage, heal, mode, reveal, sequence, status } from '@slopwar/api';
import { b } from '../ids.ts';
import { bird, caw, chirp, drum, flyerAnim, hoot, screech, squawkDeath, voice } from '../art.ts';

export const woodpecker = b.unit({
  name: 'Drummer Woodpecker',
  desc: 'Hovers beside walls and hammers through them. Ruinous to buildings and heavy armour.',
  tier: 2, from: 'aerie',
  supply: 2, hp: 200, armor: 1, speed: 3.1, sight: 8, size: 'medium', air: true, attributes: ['armored', 'bio'],
  weapons: [{ name: 'Drill Beak', damage: 13, hits: 2, cooldown: 1.2, range: 0.8, targets: 'ground', bonus: { armored: 6, structure: 10 } }],
  abilities: {
    hammer: b.ability({
      name: 'Hammer Drum', desc: 'A furious burst of drilling on one target, splitting armour and timber.',
      target: 'enemy', range: 1.5, cooldown: 20, effect: sequence(damage(40, { structure: 60, armored: 20 }), status({ armor: -2 }, 8)),
    }),
  },
  art: {
    parts: bird({
      len: 0.66, wid: 0.34, wings: 'spread', span: 1.3, head: '#f4f1e8', headR: 0.26, beak: '#3a3a3a', beakLen: 0.42, beakW: 0.07, tail: '#202020', tailLen: 0.4, tailW: 0.18,
      wing: '#1e1e1e',
      over: [
        { part: 'head', shape: 'ellipse', x: 0.58, y: 0, rx: 0.2, ry: 0.12, fill: '#d0242a' },
        { part: 'wingL', shape: 'line', from: [0.05, 0.4], to: [-0.2, 1.1], stroke: '#f4f1e8', width: 0.06 },
        { part: 'wingR', shape: 'line', from: [0.05, -0.4], to: [-0.2, -1.1], stroke: '#f4f1e8', width: 0.06 },
      ],
    }),
    anim: {
      ...flyerAnim(0.28, 0.2),
      attack: [{ part: 'head', period: 0.12, keys: [{ t: 0, dx: 0 }, { t: 0.5, dx: 0.22 }, { t: 1, dx: 0 }] }],
    },
  },
  sound: voice(drum(320), squawkDeath(900), [...drum(380).slice(0, 3), ...chirp(1800)], { hammer: drum(260) }),
});

export const heron = b.unit({
  name: 'Mistwing Heron',
  desc: 'Glides silently overhead, or hovers motionless in high mist—invisible—to spear ground targets from afar.',
  tier: 2, from: 'aerie',
  supply: 2, hp: 145, armor: 0, speed: 3.3, sight: 10, size: 'medium', air: true, attributes: ['light', 'bio'],
  weapons: [{ name: 'Beak Jab', damage: 11, cooldown: 1.3, range: 1.5, targets: 'ground' }],
  modes: {
    stalking: {
      name: 'Mist Hover', switchTime: 1.5, speed: 0, hidden: true,
      weapons: [{ name: 'Sky Spear', damage: 30, cooldown: 1.6, range: 5, targets: 'ground', bonus: { light: 10 } }],
      art: {
        parts: [
          ...bird({
            len: 0.5, wid: 0.26, wings: 'spread', span: 1.35, head: 'team-light', headR: 0.2, headX: 0.85, beak: '#d9a520', beakLen: 0.45, beakW: 0.06, wing: '#6f8090', tailLen: 0.2,
          }),
          { part: 'mist', shape: 'circle', x: 0, y: 0, r: 1.2, stroke: '#b8d8e8', width: 0.05 },
        ],
        anim: {
          idle: [{ part: 'mist', period: 2.6, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.06 }, { t: 1, scale: 1 }] }],
          attack: [{ part: 'head', period: 0.25, keys: [{ t: 0, dx: -0.1 }, { t: 0.3, dx: 0.45 }, { t: 1, dx: 0 }] }],
        },
      },
    },
    gliding: { name: 'Gliding', switchTime: 1 },
  },
  abilities: {
    stalk: b.ability({ name: 'Mist Hover', desc: 'Hang motionless in the mist: hidden, stationary, and spearing from 5 tiles.', target: 'self', effect: mode('stalking') }),
    glide: b.ability({ name: 'Glide', desc: 'Break cover and fly again.', target: 'self', effect: mode('gliding') }),
  },
  art: {
    parts: bird({
      len: 0.55, wid: 0.28, wings: 'spread', span: 1.4, head: 'team-light', headR: 0.2, headX: 0.95, beak: '#d9a520', beakLen: 0.4, beakW: 0.06, wing: '#8a98a8', tailLen: 0.25,
      under: [{ part: 'head', shape: 'rect', x: 0.4, y: -0.06, w: 0.5, h: 0.12, round: 0.5, fill: '#c9d2dc' }],
      over: [{ part: 'head', shape: 'line', from: [0.95, 0.05], to: [0.58, 0.18], stroke: '#1a1a1a', width: 0.05 }],
    }),
    anim: flyerAnim(0.55, 0.35),
  },
  sound: voice(caw(500, 1), squawkDeath(450), caw(420, 2), {
    stalk: [{ wave: 'noise', duration: 0.5, gain: 0.15, filter: { type: 'bandpass', freq: 900 } }],
    glide: [{ wave: 'noise', duration: 0.3, gain: 0.2, filter: { type: 'lowpass', freq: 700 } }, { wave: 'sine', freq: [300, 520], duration: 0.2, gain: 0.2 }],
  }),
});

export const owl = b.unit({
  name: 'Hushwing Owl',
  desc: 'A silent caster. Its screech deadens the legs of whole armies; its talons pin the strongest in place.',
  tier: 2, from: 'aerie', requires: ['owlery'],
  supply: 2, hp: 150, armor: 0, speed: 3, sight: 11, size: 'medium', air: true, attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Talon Rake', damage: 7, cooldown: 1.5, range: 1, targets: 'ground' }],
  abilities: {
    hush: b.ability({
      name: 'Hushing Screech', desc: 'A soundless shriek over an area: enemies slow to half speed and swing slower.',
      target: 'point', range: 8, energy: 75, effect: area(2.5, 'enemies', status({ speed: -0.5, attackSpeed: -0.2 }, 3)),
    }),
    snare: b.ability({
      name: 'Night Snare', desc: 'Shadows grip the ground: enemies in the area are rooted.', research: 'night-eyes',
      target: 'point', range: 7, energy: 100, effect: area(1.5, 'enemies', status({ root: true }, 3)),
    }),
  },
  art: {
    parts: bird({
      len: 0.55, wid: 0.5, wings: 'spread', span: 1.35, head: 'team-light', headR: 0.42, headX: 0.45, beak: '#4a4030', beakLen: 0.1, beakW: 0.06, tailLen: 0.2,
      wing: '#7a6248',
      over: [
        { part: 'head', shape: 'circle', x: 0.6, y: 0.2, r: 0.16, fill: '#f5e9c8' },
        { part: 'head', shape: 'circle', x: 0.6, y: -0.2, r: 0.16, fill: '#f5e9c8' },
        { part: 'head', shape: 'circle', x: 0.64, y: 0.2, r: 0.08, fill: '#f0a020' },
        { part: 'head', shape: 'circle', x: 0.64, y: -0.2, r: 0.08, fill: '#f0a020' },
        { part: 'head', shape: 'poly', points: [[0.3, 0.3], [0.45, 0.55], [0.5, 0.32]], fill: 'team-dark' },
        { part: 'head', shape: 'poly', points: [[0.3, -0.3], [0.45, -0.55], [0.5, -0.32]], fill: 'team-dark' },
      ],
    }),
    anim: {
      ...flyerAnim(0.5, 0.1),
      idle: [{ part: 'head', period: 3, keys: [{ t: 0, rotate: 0 }, { t: 0.3, rotate: 50 }, { t: 0.6, rotate: -50 }, { t: 1, rotate: 0 }] },
        { part: 'wingL', period: 1.6, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.9 }, { t: 1, scale: 1 }] },
        { part: 'wingR', period: 1.6, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.9 }, { t: 1, scale: 1 }] }],
    },
  },
  sound: voice(hoot(380), [{ wave: 'sine', freq: [360, 120], duration: 0.8, gain: 0.4 }], hoot(420), {
    hush: [{ wave: 'noise', duration: 0.9, attack: 0.2, gain: 0.25, filter: { type: 'highpass', freq: 5000 } }, { wave: 'sine', freq: [6000, 3000], duration: 0.9, gain: 0.08 }],
    snare: [...hoot(250), { wave: 'triangle', freq: [180, 90], duration: 0.6, gain: 0.3 }],
  }),
});

export const hawk = b.unit({
  name: 'Stoopfang Hawk',
  desc: 'A fast raider that dives from height onto stragglers, workers and other flyers.',
  tier: 2, from: 'aerie',
  supply: 2, hp: 170, armor: 0, speed: 4.6, sight: 11, size: 'medium', air: true, attributes: ['light', 'bio'],
  weapons: [{ name: 'Raking Talons', damage: 12, cooldown: 1.3, range: 2.5, targets: 'both', bonus: { light: 4 } }],
  abilities: {
    stoop: b.ability({
      name: 'Stoop', desc: 'Fold the wings and drop onto a point, striking the target hard on arrival.',
      target: 'point', range: 5, cooldown: 25, effect: sequence(blink(5), area(0.5, 'enemies', damage(30))),
    }),
  },
  art: {
    parts: bird({
      len: 0.6, wid: 0.3, wings: 'spread', span: 1.45, head: 'team-light', headR: 0.24, beak: '#e8c020', beakLen: 0.18, beakW: 0.1, tail: '#8a4a28', tailLen: 0.4,
      wing: '#6b3f22',
      over: [
        { part: 'wingL', shape: 'line', from: [0.05, 0.5], to: [-0.25, 1.2], stroke: 'team-dark', width: 0.05 },
        { part: 'wingR', shape: 'line', from: [0.05, -0.5], to: [-0.25, -1.2], stroke: 'team-dark', width: 0.05 },
        { part: 'head', shape: 'line', from: [0.6, 0.12], to: [0.75, 0.2], stroke: '#1a1a1a', width: 0.04 },
      ],
    }),
    anim: flyerAnim(0.3, 0.25),
  },
  sound: voice(screech(2200), squawkDeath(1800), screech(2600), { stoop: [{ wave: 'noise', duration: 0.6, attack: 0.3, gain: 0.3, filter: { type: 'bandpass', freq: 1500 } }, ...screech(2400)] }),
});

export const pelican = b.unit({
  name: 'Pouchbill Pelican',
  desc: 'A soaring flock tender whose pouch brims with restorative sap. Patches up wounded birds mid-flight.',
  tier: 2, from: 'aerie',
  supply: 2, hp: 200, armor: 1, speed: 3.1, sight: 10, size: 'large', air: true, attributes: ['armored', 'bio'],
  energy: { max: 150, start: 60 },
  gas: 'low',
  abilities: {
    mend: b.ability({
      name: 'Sap Mend', desc: 'Tosses a restorative draught to heal a wounded allied bird.',
      target: 'ally', range: 5, energy: 25, autocast: true, only: { attributes: ['bio'] },
      effect: heal(35),
    }),
  },
  art: {
    parts: bird({
      len: 0.7, wid: 0.45, wings: 'spread', span: 1.55, body: '#f1efe8', head: '#f1efe8', headR: 0.28, headX: 0.7,
      beak: '#e9a23b', beakLen: 0.55, beakW: 0.12, wing: 'team', tail: '#d8d4c8', tailLen: 0.2,
      over: [
        { part: 'head', shape: 'ellipse', x: 1.15, y: 0, rx: 0.3, ry: 0.13, fill: '#f0b860', stroke: '#b07020', width: 0.03 },
        { part: 'wingL', shape: 'poly', points: [[-0.05, 1.5], [-0.3, 1.48], [-0.25, 1.1]], fill: '#222222' },
        { part: 'wingR', shape: 'poly', points: [[-0.05, -1.5], [-0.3, -1.48], [-0.25, -1.1]], fill: '#222222' },
      ],
    }),
    anim: flyerAnim(0.7, 0.05),
  },
  sound: voice([{ wave: 'saw', freq: 180, duration: 0.2, gain: 0.3 }], squawkDeath(400), [{ wave: 'saw', freq: [200, 160], duration: 0.35, gain: 0.35, filter: { type: 'lowpass', freq: 800 } }, { wave: 'saw', freq: [210, 170], duration: 0.3, delay: 0.4, gain: 0.3, filter: { type: 'lowpass', freq: 800 } }]),
});

export const crow = b.unit({
  name: 'Sentinel Crow',
  desc: 'A watchful crow that circles over the flock. It sees through cloaks and hidden things, and its alarm call lights up a wide area.',
  tier: 2, from: 'roost', requires: ['great-nest'],
  supply: 1, hp: 120, armor: 1, speed: 3.8, sight: 12, size: 'small', air: true, attributes: ['bio'],
  detector: true, gas: 'low',
  abilities: {
    alarm: b.ability({ name: 'Alarm Call', desc: 'Reveals a wide area for a while.', target: 'point', range: 12, cooldown: 30, effect: reveal(10, 10) }),
  },
  art: {
    parts: bird({
      len: 0.55, wid: 0.3, wings: 'spread', span: 1.2, body: '#1c1c22', head: '#26262e', headR: 0.24, beak: '#111111', beakLen: 0.25, beakW: 0.1,
      wing: 'team-dark', tail: '#1c1c22', tailLen: 0.35,
      over: [{ part: 'body', shape: 'circle', x: 0, y: 0, r: 0.15, fill: 'team' }, { part: 'head', shape: 'circle', x: 0.6, y: 0.13, r: 0.04, fill: '#e8e0a0' }, { part: 'head', shape: 'circle', x: 0.6, y: -0.13, r: 0.04, fill: '#e8e0a0' }],
    }),
    anim: flyerAnim(0.45, 0.1),
  },
  sound: voice(caw(900, 1), squawkDeath(800), caw(850, 3), { alarm: caw(1100, 3) }),
});
`;export{e as default};
