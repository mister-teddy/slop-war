const e=`// Tier 1: the flying gleaner worker and the airborne early flock.
import { b } from '../ids.ts';
import { bird, burst, caw, chirp, flyerAnim, squawkDeath, voice } from '../art.ts';

export const gleaner = b.unit({
  name: 'Gleaner',
  desc: 'A swift little finch that flutters between mineral patches and sap wells, starting new nests on the wing.',
  tier: 1, from: 'nest', worker: true,
  supply: 1, hp: 40, armor: 0, speed: 3.2, sight: 8, size: 'small', air: true, attributes: ['light', 'bio'],
  weapons: [{ name: 'Seed Peck', damage: 5, cooldown: 1.5, range: 0.5, targets: 'ground' }],
  art: {
    parts: bird({
      len: 0.5, wid: 0.34, wings: 'spread', span: 1.05, headR: 0.25, beakLen: 0.16, beakW: 0.12, beak: '#c9a227', tailLen: 0.25,
      over: [{ part: 'body', shape: 'circle', x: -0.12, y: 0, r: 0.12, fill: '#d9c39a' }],
    }),
    anim: flyerAnim(0.32, 0.18),
  },
  sound: voice(chirp(2600), squawkDeath(2200), chirp(3200)),
});

export const flitterling = b.unit({
  name: 'Flitterling',
  desc: 'A darting starling that wheels in tight murmurations and swoops down to mob ground targets.',
  tier: 1, from: 'roost',
  supply: 0.5, hp: 35, armor: 0, speed: 4.0, sight: 8, size: 'small', air: true, attributes: ['light', 'bio'],
  weapons: [{ name: 'Swoop Peck', damage: 5, cooldown: 0.7, range: 0.5, targets: 'ground' }],
  art: {
    parts: bird({
      len: 0.46, wid: 0.28, wings: 'spread', span: 1.0, headR: 0.22, beakLen: 0.18, beakW: 0.08, beak: '#f0d040', tailLen: 0.22, head: 'team-dark',
      over: [
        { part: 'body', shape: 'circle', x: 0.08, y: 0.1, r: 0.05, fill: '#ffffffaa' },
        { part: 'body', shape: 'circle', x: -0.14, y: -0.08, r: 0.05, fill: '#ffffffaa' },
      ],
    }),
    anim: flyerAnim(0.24, 0.22),
  },
  sound: voice(chirp(3400), squawkDeath(3000), chirp(3800)),
});

export const blastdove = b.unit({
  name: 'Blastdove',
  desc: 'A flitterling gorged on volatile sap until it barely stays aloft. It dives and bursts on impact; it does not survive the burst.',
  tier: 1, morphFrom: 'flitterling', requires: ['dovecote'],
  supply: 0.5, hp: 35, armor: 0, speed: 3.5, sight: 8, size: 'small', air: true, attributes: ['bio'],
  weapons: [{
    name: 'Sap Dive', damage: 28, cooldown: 2, range: 0.5, targets: 'ground', suicide: true,
    bonus: { light: 18, structure: 18 }, splash: { radius: 1.4, falloff: 'linear' },
  }],
  art: {
    parts: bird({
      len: 0.58, wid: 0.48, wings: 'spread', span: 1.15, headR: 0.24, beakLen: 0.12, beakW: 0.08, beak: '#e0a0a0', head: '#8c93a8', tailLen: 0.22,
      over: [
        { part: 'body', shape: 'ellipse', x: 0.08, y: 0, rx: 0.28, ry: 0.36, fill: '#9de05a', stroke: '#4f8a1f', width: 0.04 },
      ],
    }),
    anim: {
      ...flyerAnim(0.35, 0.25),
      attack: [{ part: 'body', period: 0.3, keys: [{ t: 0, scale: 1 }, { t: 0.7, scale: 1.35 }, { t: 1, scale: 1.55 }] }],
    },
  },
  sound: voice(burst(220), burst(160), [{ wave: 'sine', freq: [500, 420], duration: 0.3, gain: 0.4 }, { wave: 'sine', freq: [420, 500], duration: 0.3, delay: 0.3, gain: 0.35 }]),
});

export const magpie = b.unit({
  name: 'Glint Magpie',
  desc: 'A sharp-eyed sky-skirmisher that flicks stolen shards at anything on the ground or in the air.',
  tier: 1, from: 'roost',
  supply: 1, hp: 70, armor: 0, speed: 3.3, sight: 9, size: 'small', air: true, attributes: ['light', 'bio'],
  weapons: [{ name: 'Shard Flick', damage: 9, cooldown: 1.15, range: 5, targets: 'both', projectile: { speed: 14, look: 'spike' } }],
  art: {
    parts: bird({
      len: 0.56, wid: 0.32, wings: 'spread', span: 1.25, head: '#1b1b22', headR: 0.23, beak: '#2a2a2a', beakLen: 0.22, tail: '#1d2a48', tailLen: 0.6, tailW: 0.18,
      wing: '#f2f2f2',
      over: [{ part: 'wingL', shape: 'ellipse', x: -0.15, y: 0.65, rx: 0.22, ry: 0.12, fill: '#2b4a8f' }, { part: 'wingR', shape: 'ellipse', x: -0.15, y: -0.65, rx: 0.22, ry: 0.12, fill: '#2b4a8f' }],
    }),
    anim: flyerAnim(0.36, 0.18),
  },
  sound: voice(caw(1400, 3), squawkDeath(1200), caw(1600, 2)),
});
`;export{e as default};
