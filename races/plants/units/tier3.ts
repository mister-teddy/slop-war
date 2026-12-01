// Tier 3 (Elder Tree): the ancient flora. Snapdragons grow from dandelions, treants trample
// ground lines, and a single Worldbloom crowns the canopy.
import { area, damage, push, sequence, status } from '@slopwars/api';
import { b } from '../ids.ts';
import { chime, crawlerAnim, drifterAnim, snap, sprout, timberBoom, voice, witherDeath } from '../art.ts';

export const snapdragon = b.unit({
  name: 'Sky Snapdragon',
  desc: 'A dandelion drake grown into a soaring carnivorous blossom. Tears flyers apart and clamps onto prey.',
  tier: 3, morphFrom: 'dandelion', requires: ['wind-canopy', 'elder-tree'],
  supply: 3, hp: 520, armor: 2, speed: 3.8, sight: 12, size: 'large', air: true, attributes: ['armored', 'bio'],
  weapons: [
    { name: 'Pollen Volley', damage: 30, cooldown: 1.4, range: 3, targets: 'air', bonus: { armored: 10 }, splash: { radius: 0.75, falloff: 'linear' } },
    { name: 'Petal Bite', damage: 12, cooldown: 1.2, range: 1, targets: 'ground' },
  ],
  abilities: {
    clamp: b.ability({
      name: 'Jaw Clamp', desc: 'Snap shut on one enemy: stunned and bitten hard.', target: 'enemy', range: 2, cooldown: 30,
      effect: sequence(status({ stun: true }, 2), damage(50)),
    }),
  },
  art: {
    parts: sprout({
      r: 0.56, leaves: 6, leafLen: 1.45, leafW: 0.3, leaf: '#c23a5a', body: 'team-dark', core: '#f2d048', coreR: 0.3,
      over: [
        { part: 'head', shape: 'poly', points: [[0.4, 0.34], [1.15, 0.12], [0.55, 0], [1.15, -0.12], [0.4, -0.34]], fill: 'team' },
      ],
    }),
    anim: drifterAnim(0.55, 0.3),
  },
  sound: voice(snap(1200), witherDeath(900), snap(1400), { clamp: [...snap(900), ...timberBoom(150)] }),
});

export const treant = b.unit({
  name: 'Ancient Treant',
  desc: 'A walking oak colossus. Sweeps whole ranks with timber limbs and shakes the earth beneath it.',
  tier: 3, requires: ['ancient-grove'],
  supply: 6, hp: 1150, armor: 3, speed: 3.3, sight: 9, size: 'massive', attributes: ['armored', 'bio', 'massive'],
  weapons: [{ name: 'Bough Cleave', damage: 52, cooldown: 1.3, range: 1, targets: 'ground', bonus: { armored: 12 }, splash: { radius: 0.8, falloff: 'linear' } }],
  abilities: {
    uproot: b.ability({
      name: 'Root Quake', desc: 'A heavy slam that batters and throws back nearby enemies.', target: 'self', cooldown: 20,
      effect: area(2, 'enemies', sequence(damage(35), push(2))),
    }),
    tremor: b.ability({
      name: 'Canopy Roar', desc: 'A deep creaking tremor that slows nearby enemies.', target: 'self', cooldown: 30,
      effect: area(3, 'enemies', status({ speed: -0.4 }, 3)),
    }),
  },
  art: {
    parts: sprout({
      r: 0.78, leaves: 8, leafLen: 1.48, leafW: 0.34, leaf: '#2d6828', body: '#5c4024', core: 'team', coreR: 0.44,
      over: [
        { part: 'head', shape: 'ellipse', x: 0.65, y: 0, rx: 0.36, ry: 0.28, fill: '#3c7a34', stroke: '#1d4218', width: 0.04 },
      ],
    }),
    anim: crawlerAnim(0.8, 0.3),
  },
  sound: voice(timberBoom(90), [...timberBoom(70), ...witherDeath(300)], timberBoom(110), { uproot: timberBoom(60), tremor: timberBoom(50) }),
});

export const worldbloom = b.unit({
  name: 'Worldbloom',
  desc: 'The grove\'s living crown. Only one can exist. It sheds briarling sprouts, hurls enemies with gale-petals, and stuns with a solar burst.',
  tier: 3, requires: ['sun-crown'], limit: 1,
  supply: 8, hp: 1000, armor: 3, speed: 2.8, sight: 13, size: 'massive', air: true, attributes: ['armored', 'bio', 'massive'],
  energy: { max: 200, start: 100 },
  weapons: [
    { name: 'Thorn Rain', damage: 40, cooldown: 1.8, range: 2, targets: 'ground', splash: { radius: 1.2, falloff: 'linear' } },
    { name: 'Sunbeam Petals', damage: 18, hits: 2, cooldown: 1.5, range: 6, targets: 'air', projectile: { speed: 16, look: 'orb' } },
  ],
  abilities: {
    sow: b.ability({
      name: 'Sow the Swarm', desc: 'Drops a burst of eight briarlings for 20 seconds.', target: 'self', energy: 100,
      effect: b.summon('briarling', 8, 20),
    }),
    gale: b.ability({
      name: 'Petal Tempest', desc: 'A whirling gust of razor petals that hurts and flings enemies back.', target: 'point', range: 6, cooldown: 45,
      effect: area(3, 'enemies', sequence(damage(50), push(3))),
    }),
    flare: b.ability({
      name: 'Solar Burst', desc: 'A blinding flash of canopy light that stuns nearby enemies.', target: 'self', energy: 75,
      effect: area(3, 'enemies', status({ stun: true }, 2)),
    }),
  },
  art: {
    parts: sprout({
      r: 0.72, leaves: 8, leafLen: 1.54, leafW: 0.34, leaf: 'team', body: 'team-dark', core: '#f8e058', coreR: 0.42,
      over: [
        { part: 'crown', shape: 'circle', x: 0, y: 0, r: 0.25, fill: '#ffffff', stroke: '#f0b820', width: 0.05 },
      ],
    }),
    anim: {
      ...drifterAnim(0.9, 0.25),
      idle: [
        { part: 'leaves', period: 3, keys: [{ t: 0, rotate: 0 }, { t: 0.5, rotate: 12 }, { t: 1, rotate: 0 }] },
        { part: 'crown', period: 1.4, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.2 }, { t: 1, scale: 1 }] },
      ],
    },
  },
  sound: voice(chime(500), [...timberBoom(60), ...witherDeath(400)], chime(620), {
    sow: chime(1200),
    gale: [{ wave: 'noise', duration: 1.0, attack: 0.2, gain: 0.45, filter: { type: 'bandpass', freq: 700 } }, ...timberBoom(55)],
    flare: chime(1600),
  }),
});
