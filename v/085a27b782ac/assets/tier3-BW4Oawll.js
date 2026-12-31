const e=`// Tier 3 (Elder Nest): the giants of sky and earth. Eagles grow from hawks, a single
// Stormcrown Roc rules the clouds, and the Ostrich—the flock's lone ground unit—tramples
// enemy armies flat.
import { area, damage, push, sequence, status } from '@slopwar/api';
import { b } from '../ids.ts';
import { bird, boom, flyerAnim, screech, squawkDeath, voice, walkerAnim } from '../art.ts';

export const eagle = b.unit({
  name: 'Skytalon Eagle',
  desc: 'An old hawk grown huge. Rules the air: heavy talons tear flyers apart, and it seizes a single enemy in its grip.',
  tier: 3, morphFrom: 'hawk', requires: ['aerie', 'elder-nest'],
  supply: 3, hp: 520, armor: 2, speed: 3.8, sight: 12, size: 'large', air: true, attributes: ['armored', 'bio'],
  weapons: [
    { name: 'Gripping Talons', damage: 30, cooldown: 1.4, range: 3, targets: 'air', bonus: { armored: 10 }, splash: { radius: 0.75, falloff: 'linear' } },
    { name: 'Beak Tear', damage: 12, cooldown: 1.2, range: 1, targets: 'ground' },
  ],
  abilities: {
    seize: b.ability({
      name: 'Seize', desc: 'Clamp onto one enemy: it is stunned and torn.', target: 'enemy', range: 2, cooldown: 30,
      effect: sequence(status({ stun: true }, 2), damage(50)),
    }),
  },
  art: {
    parts: bird({
      len: 0.75, wid: 0.38, wings: 'spread', span: 1.55, body: 'team-dark', head: '#f4f2ea', headR: 0.3, beak: '#f0c020', beakLen: 0.28, beakW: 0.14,
      wing: '#3f2a18', tail: '#f4f2ea', tailLen: 0.4,
      over: [
        { part: 'wingL', shape: 'poly', points: [[0.15, 0.5], [-0.05, 1.3], [-0.2, 1.3], [-0.1, 0.5]], fill: 'team' },
        { part: 'wingR', shape: 'poly', points: [[0.15, -0.5], [-0.05, -1.3], [-0.2, -1.3], [-0.1, -0.5]], fill: 'team' },
        { part: 'head', shape: 'line', from: [0.85, 0.15], to: [0.65, 0.22], stroke: '#2a2a2a', width: 0.05 },
      ],
    }),
    anim: flyerAnim(0.5, 0.3),
  },
  sound: voice(screech(1500), squawkDeath(1100), screech(1300), { seize: [...screech(1700), { wave: 'noise', duration: 0.2, delay: 0.3, gain: 0.3, filter: { type: 'lowpass', freq: 800 } }] }),
});

export const ostrich = b.unit({
  name: 'Ostrich',
  desc: 'The only ground unit in the flock—and its heaviest juggernaut. Built like a living battering ram on thunderous legs, it sprints into enemy lines and kicks whole ranks flat.',
  tier: 3, from: 'stomping-ground',
  supply: 6, hp: 1100, armor: 3, speed: 3.7, sight: 10, size: 'massive', attributes: ['armored', 'bio', 'massive'],
  weapons: [{ name: 'Thunder Kick', damage: 50, cooldown: 1.3, range: 1, targets: 'ground', bonus: { armored: 12 }, splash: { radius: 0.85, falloff: 'linear' } }],
  abilities: {
    trample: b.ability({
      name: 'Trample', desc: 'A thunderous stamp: nearby enemies are crushed and flung back.', target: 'self', cooldown: 20,
      effect: area(2, 'enemies', sequence(damage(35), push(2))),
    }),
    dustKick: b.ability({
      name: 'Dust Kick', desc: 'Kicks up a blinding cloud of grit that slows nearby enemies.', target: 'self', cooldown: 28,
      effect: area(3, 'enemies', status({ speed: -0.4 }, 3)),
    }),
  },
  art: {
    parts: bird({
      len: 0.78, wid: 0.58, body: '#1a1a20', head: '#e6c2a8', headR: 0.22, headX: 1.1, beak: '#d99840', beakLen: 0.22, beakW: 0.1,
      wing: '#26262e', tail: '#f0ece4', tailLen: 0.42, tailW: 0.42,
      under: [
        { part: 'head', shape: 'rect', x: 0.52, y: -0.1, w: 0.58, h: 0.2, round: 0.5, fill: '#e6c2a8', stroke: '#b58a6c', width: 0.03 },
      ],
      over: [
        { part: 'body', shape: 'ellipse', x: -0.08, y: 0, rx: 0.52, ry: 0.34, fill: 'team' },
        { part: 'wingL', shape: 'ellipse', x: -0.25, y: 0.42, rx: 0.32, ry: 0.14, fill: '#f2eee6' },
        { part: 'wingR', shape: 'ellipse', x: -0.25, y: -0.42, rx: 0.32, ry: 0.14, fill: '#f2eee6' },
      ],
    }),
    anim: {
      ...walkerAnim(1.1, 0.3),
      attack: [{ part: 'body', period: 0.45, keys: [{ t: 0, dx: 0 }, { t: 0.3, dx: 0.22 }, { t: 1, dx: 0 }] },
        { part: 'head', period: 0.45, keys: [{ t: 0, dx: 0 }, { t: 0.3, dx: 0.26 }, { t: 1, dx: 0 }] }],
    },
  },
  sound: voice(boom(90), [...boom(70), ...squawkDeath(300)], boom(110), {
    trample: boom(60),
    dustKick: [...boom(50), { wave: 'noise', duration: 0.45, gain: 0.35, filter: { type: 'bandpass', freq: 900 } }],
  }),
});

export const roc = b.unit({
  name: 'Stormcrown Roc',
  desc: 'The flock\\'s living storm. Only one can exist. Its wingbeats hurl armies aside, its cry stuns them, and it calls flying murmurations down from the sky.',
  tier: 3, from: 'sky-throne', limit: 1,
  supply: 8, hp: 1000, armor: 3, speed: 2.8, sight: 13, size: 'massive', air: true, attributes: ['armored', 'bio', 'massive'],
  energy: { max: 200, start: 100 },
  weapons: [
    { name: 'Thunder Talons', damage: 40, cooldown: 1.8, range: 2, targets: 'ground', splash: { radius: 1.2, falloff: 'linear' } },
    { name: 'Gale Feathers', damage: 18, hits: 2, cooldown: 1.5, range: 6, targets: 'air', projectile: { speed: 16, look: 'feather' } },
  ],
  abilities: {
    murmuration: b.ability({
      name: 'Call the Murmuration', desc: 'Calls down a swirling flock of flitterlings for 20 seconds.', target: 'self', energy: 100,
      effect: b.summon('flitterling', 8, 20),
    }),
    tempest: b.ability({
      name: 'Tempest Wings', desc: 'A hurricane wingbeat that batters and flings back everything in a wide arc.', target: 'point', range: 6, cooldown: 45,
      effect: area(3, 'enemies', sequence(damage(50), push(3))),
    }),
    shriek: b.ability({
      name: 'Thunder Shriek', desc: 'A deafening cry: nearby enemies are stunned.', target: 'self', energy: 75,
      effect: area(3, 'enemies', status({ stun: true }, 2)),
    }),
  },
  art: {
    parts: bird({
      len: 0.95, wid: 0.5, wings: 'spread', span: 1.58, body: 'team', head: 'team-light', headR: 0.34, beak: '#f0d040', beakLen: 0.3, beakW: 0.16,
      wing: '#2c3550', tail: 'team-dark', tailLen: 0.45, tailW: 0.55,
      over: [
        { part: 'wingL', shape: 'line', from: [0.1, 0.55], to: [-0.15, 1.1], stroke: '#9ad8ff', width: 0.06 },
        { part: 'wingL', shape: 'line', from: [-0.15, 1.1], to: [0, 1.35], stroke: '#9ad8ff', width: 0.06 },
        { part: 'wingR', shape: 'line', from: [0.1, -0.55], to: [-0.15, -1.1], stroke: '#9ad8ff', width: 0.06 },
        { part: 'wingR', shape: 'line', from: [-0.15, -1.1], to: [0, -1.35], stroke: '#9ad8ff', width: 0.06 },
        { part: 'crown', shape: 'poly', points: [[0.8, 0.3], [0.65, 0.5], [0.75, 0.2], [0.55, 0.35], [0.7, 0], [0.55, -0.35], [0.75, -0.2], [0.65, -0.5], [0.8, -0.3]], fill: '#f0d040' },
      ],
    }),
    anim: {
      idle: [{ part: 'wingL', period: 1.8, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.8 }, { t: 1, scale: 1 }] },
        { part: 'wingR', period: 1.8, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.8 }, { t: 1, scale: 1 }] },
        { part: 'crown', period: 1.2, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.15 }, { t: 1, scale: 1 }] }],
      move: [{ part: 'wingL', period: 0.9, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.5 }, { t: 1, scale: 1 }] },
        { part: 'wingR', period: 0.9, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.5 }, { t: 1, scale: 1 }] },
        { part: 'head', period: 1.8, keys: [{ t: 0, dx: 0 }, { t: 0.5, dx: 0.05 }, { t: 1, dx: 0 }] }],
      attack: [{ part: 'head', period: 0.6, keys: [{ t: 0, dx: 0 }, { t: 0.3, dx: 0.3 }, { t: 1, dx: 0 }] },
        { part: 'crown', period: 0.6, keys: [{ t: 0, dx: 0 }, { t: 0.3, dx: 0.3 }, { t: 1, dx: 0 }] },
        { part: 'wingL', period: 0.6, keys: [{ t: 0, scale: 1 }, { t: 0.3, scale: 1.15 }, { t: 1, scale: 1 }] },
        { part: 'wingR', period: 0.6, keys: [{ t: 0, scale: 1 }, { t: 0.3, scale: 1.15 }, { t: 1, scale: 1 }] }],
    },
  },
  sound: voice(
    [...screech(700), { wave: 'noise', duration: 0.3, gain: 0.25, filter: { type: 'lowpass', freq: 300 } }],
    [...boom(60), ...screech(500)],
    [...screech(600), ...boom(80)],
    {
      murmuration: Array.from({ length: 6 }, (_, i) => ({ wave: 'sine' as const, freq: [2800 + i * 200, 4200 + i * 150] as [number, number], duration: 0.07, delay: i * 0.09, gain: 0.25 })),
      tempest: [{ wave: 'noise', duration: 1.2, attack: 0.3, gain: 0.5, filter: { type: 'lowpass', freq: 500 } }, ...boom(50)],
      shriek: [...screech(1200), { wave: 'square', freq: [1600, 600], duration: 0.6, gain: 0.2 }],
    },
  ),
});
`;export{e as default};
