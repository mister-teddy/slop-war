const e=`// Tier 2 mobile Plants (Elder Sunbloom): floating Reedpaws, Dreamcap casters, Glowgourd detectors and Snapmaw biters.
import { area, reveal, status, wall } from '@slopwar/api';
import { b } from '../ids.ts';
import {
  chompSound, cinderpodArt, dreamcapArt, fumePuff, glowgourdArt, kaboom, podPlop, reedpawArt, snapmawArt, sunny, voice, wiltDeath,
} from '../art.ts';

export const cinderpod = b.unit({
  name: 'Emberpod',
  desc: 'A blazing flame-crested shooter in a clay pot. Lobs scorching ember-pods that splash clustered ground and air armies.',
  tier: 2, from: 'potting-grove', requires: ['elder-sunbloom'],
  supply: 2, hp: 165, armor: 1, speed: 2.8, sight: 10, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{
    name: 'Scorching Pod', damage: 18, cooldown: 1.4, range: 6.5, targets: 'both',
    bonus: { light: 6 }, splash: { radius: 0.9, falloff: 'linear' },
    projectile: { speed: 15, look: 'orb' },
  }],
  art: cinderpodArt,
  sound: voice(kaboom(320), wiltDeath(500), sunny(580)),
});

export const reedpaw = b.unit({
  name: 'Reedpaw',
  desc: 'A cat-eared marsh reed cruising across the sky on a floating lily pad. Fires twin homing thorns at air and ground without stopping.',
  tier: 2, from: 'potting-grove', requires: ['elder-sunbloom'],
  supply: 2, hp: 155, armor: 0, speed: 3.9, sight: 11, size: 'medium', air: true, attributes: ['light', 'bio'],
  weapons: [{
    name: 'Homing Thorns', damage: 6, hits: 2, cooldown: 1.1, range: 6, targets: 'both',
    fireWhileMoving: true, projectile: { speed: 18, look: 'spike' },
  }],
  art: reedpawArt,
  sound: voice(podPlop(720), wiltDeath(780), sunny(840)),
});

export const dreamcap = b.unit({
  name: 'Dreamcap',
  desc: 'A swirling neon mushroom caster. Raises impassable Gourd Walls to block attackers and clouds enemies in blinding Daze Mist.',
  tier: 2, from: 'potting-grove', requires: ['elder-sunbloom'],
  supply: 2, hp: 125, armor: 0, speed: 2.6, sight: 11, size: 'medium', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Spore Flick', damage: 6, cooldown: 1.5, range: 2, targets: 'ground' }],
  abilities: {
    gourdWall: b.ability({
      name: 'Gourd Wall', desc: 'Erupts an impassable wall of giant pumpkins for 8 seconds to split enemy armies.',
      target: 'point', range: 8, energy: 60,
      effect: wall(1.5, 8),
    }),
    dazeMist: b.ability({
      name: 'Daze Mist', desc: 'Confuses enemies in an area: slowed and blinded to melee range for 5 seconds.', research: 'daze-spores',
      target: 'point', range: 8, energy: 80,
      effect: area(2.4, 'enemies', status({ blind: true, speed: -0.4 }, 5)),
    }),
  },
  art: dreamcapArt,
  sound: voice(sunny(720), wiltDeath(620), sunny(880), { gourdWall: chompSound(240), dazeMist: fumePuff(1200) }),
});

export const glowgourd = b.unit({
  name: 'Glowgourd',
  desc: 'A glowing wooden-framed pumpkin lantern drifting on a lily pad. Sees through all cloaks and banishes darkness over wide areas.',
  tier: 2, from: 'potting-grove', requires: ['elder-sunbloom'],
  supply: 1, hp: 130, armor: 1, speed: 3.4, sight: 13, size: 'small', air: true, attributes: ['bio'],
  detector: true, gas: 'low',
  abilities: {
    flare: b.ability({ name: 'Lantern Flare', desc: 'Illuminates a wide area and reveals hidden foes for 12 seconds.', target: 'point', range: 12, cooldown: 28, effect: reveal(12, 12) }),
  },
  art: glowgourdArt,
  sound: voice(sunny(920), wiltDeath(650), sunny(960), { flare: sunny(1150) }),
});

export const snapmaw = b.unit({
  name: 'Snapmaw',
  desc: 'A purple flytrap hopping along in its pot. Its crushing bite devastates heavy armor up close.',
  tier: 2, from: 'potting-grove', requires: ['elder-sunbloom'],
  supply: 2, hp: 260, armor: 1, speed: 3.0, sight: 8, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Crushing Bite', damage: 26, cooldown: 1.3, range: 0.6, targets: 'ground', bonus: { armored: 16 } }],
  art: snapmawArt,
  sound: voice(chompSound(240), wiltDeath(380), sunny(420)),
});
`;export{e as default};
