// Tier 1: the seedling worker and the root-fresh swarm.
import { b } from '../ids.ts';
import { crawlerAnim, pop, rustle, snap, sprout, voice, witherDeath } from '../art.ts';

export const seedling = b.unit({
  name: 'Seedling',
  desc: 'A brisk little sprout that harvests minerals and sap, and roots itself into the moss to grow new structures.',
  tier: 1, from: 'heartroot', worker: true,
  supply: 1, hp: 40, armor: 0, speed: 3.2, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Vine Lash', damage: 5, cooldown: 1.5, range: 0.5, targets: 'ground' }],
  art: {
    parts: sprout({
      r: 0.4, leaves: 4, leafLen: 0.72, leafW: 0.2, leaf: '#52a340', core: '#d9f285', coreR: 0.2,
    }),
    anim: crawlerAnim(1.2, 0.2),
  },
  sound: voice(rustle(1800), witherDeath(1500), rustle(2200)),
});

export const briarling = b.unit({
  name: 'Briarling',
  desc: 'A thorny runner that sprouts in huge tangles and overwhelms anything on the ground.',
  tier: 1, requires: ['bramble-bed'],
  supply: 0.5, hp: 40, armor: 0, speed: 4.1, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Thorn Scratch', damage: 5, cooldown: 0.6, range: 0.3, targets: 'ground' }],
  art: {
    parts: sprout({
      r: 0.36, leaves: 5, leafLen: 0.78, leafW: 0.16, leaf: '#2d6828', body: 'team', core: '#e6c84a', coreR: 0.16,
      over: [
        { part: 'head', shape: 'poly', points: [[0.3, 0.12], [0.75, 0], [0.3, -0.12]], fill: '#d8c47a' },
      ],
    }),
    anim: crawlerAnim(1.6, 0.25),
  },
  sound: voice(snap(2200), witherDeath(1800), rustle(2600)),
});

export const puffball = b.unit({
  name: 'Puffball',
  desc: 'A briarling swollen with pressurized spore-sap. It rolls into enemy ranks and bursts on contact; it does not survive the burst.',
  tier: 1, morphFrom: 'briarling', requires: ['spore-mound'],
  supply: 0.5, hp: 40, armor: 0, speed: 3.6, sight: 8, size: 'small', attributes: ['bio'],
  weapons: [{
    name: 'Spore Burst', damage: 30, cooldown: 2, range: 0.3, targets: 'ground', suicide: true,
    bonus: { light: 20, structure: 20 }, splash: { radius: 1.5, falloff: 'linear' },
  }],
  art: {
    parts: sprout({
      r: 0.58, leaves: 6, leafLen: 0.8, leafW: 0.14, leaf: '#4b7a2c', body: '#9de05a', core: 'team', coreR: 0.32,
      over: [
        { part: 'body', shape: 'circle', x: 0.18, y: 0.2, r: 0.1, fill: '#e6ff8a' },
        { part: 'body', shape: 'circle', x: -0.2, y: -0.16, r: 0.1, fill: '#e6ff8a' },
        { part: 'body', shape: 'circle', x: -0.15, y: 0.22, r: 0.08, fill: '#e6ff8a' },
      ],
    }),
    anim: {
      idle: [{ part: 'body', period: 1, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.1 }, { t: 1, scale: 1 }] }],
      move: [{ part: 'body', period: 0.35, keys: [{ t: 0, rotate: -8 }, { t: 0.5, rotate: 8 }, { t: 1, rotate: -8 }] }],
      attack: [{ part: 'body', period: 0.3, keys: [{ t: 0, scale: 1 }, { t: 0.7, scale: 1.4 }, { t: 1, scale: 1.6 }] }],
    },
  },
  sound: voice(pop(240), pop(180), pop(320)),
});

export const thornspitter = b.unit({
  name: 'Thornspitter',
  desc: 'A coiled bramble stalker that fires barbed spines at ground and air alike.',
  tier: 1, requires: ['thorn-patch'],
  supply: 1, hp: 80, armor: 0, speed: 3.2, sight: 9, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Barbed Spine', damage: 10, cooldown: 1.1, range: 5, targets: 'both', projectile: { speed: 14, look: 'spike' } }],
  art: {
    parts: sprout({
      r: 0.45, leaves: 6, leafLen: 0.9, leafW: 0.18, leaf: '#336b2c', body: 'team-dark', core: 'team', coreR: 0.24,
      over: [
        { part: 'head', shape: 'poly', points: [[0.35, 0.16], [0.95, 0], [0.35, -0.16]], fill: '#d8c888' },
      ],
    }),
    anim: crawlerAnim(1, 0.18),
  },
  sound: voice(snap(1600), witherDeath(1200), rustle(1400)),
});
