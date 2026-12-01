// Tier 1 PvZ Plants: Mini Sunflower worker, Peashooter, Snow Pea, Cherry Bomb, and Chomper.
// Plants walk slowly in terracotta pots and rely on range, chill, explosions, and heavy lawn defenses.
import { damage, status } from '@slopwars/api';
import { b } from '../ids.ts';
import {
  cherryBombArt, chomperArt, chompSound, iceChime, kaboom, peaPlop, peashooterArt,
  snowPeaArt, sunny, sunSproutArt, voice, wiltDeath,
} from '../art.ts';

export const sunSprout = b.unit({
  name: 'Mini Sunflower',
  desc: 'A cheerful potted sunflower that gathers sun and minerals, and drops seed packets onto the lawn where buildings grow themselves.',
  tier: 1, from: 'conservatory', worker: true,
  supply: 1, hp: 40, armor: 0, speed: 3.2, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Leaf Slap', damage: 5, cooldown: 1.5, range: 0.5, targets: 'ground' }],
  art: sunSproutArt,
  sound: voice(peaPlop(480), wiltDeath(650), sunny(520)),
});

export const peashooter = b.unit({
  name: 'Peashooter',
  desc: 'The classic lawn defender in a terracotta pot. Steady long-range peas against ground and air, with a rapid Repeater Burst.',
  tier: 1, from: 'seedbed',
  supply: 1, hp: 75, armor: 0, speed: 2.3, sight: 10, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Green Pea', damage: 10, cooldown: 1.15, range: 6, targets: 'both', projectile: { speed: 15, look: 'orb' } }],
  abilities: {
    repeater: b.ability({
      name: 'Repeater Burst', desc: 'Overdrives its stem like a Repeater: +40 % fire rate for 5 seconds.',
      target: 'self', cooldown: 20, research: 'fertilizer',
      effect: status({ attackSpeed: 0.4 }, 5),
    }),
  },
  art: peashooterArt,
  sound: voice(peaPlop(360), wiltDeath(500), sunny(460), { repeater: peaPlop(520) }),
});

export const snowPea = b.unit({
  name: 'Snow Pea',
  desc: 'Chills attackers to a crawl with frozen peas so Peashooters and lawn towers can shred them before they arrive.',
  tier: 1, from: 'seedbed',
  supply: 1.5, hp: 85, armor: 0, speed: 2.2, sight: 10, size: 'small', attributes: ['light', 'bio'],
  weapons: [{
    name: 'Frozen Pea', damage: 9, cooldown: 1.25, range: 6, targets: 'both',
    slow: { amount: 0.35, duration: 2.5 },
    projectile: { speed: 15, look: 'bubble' },
  }],
  art: snowPeaArt,
  sound: voice(iceChime(880), wiltDeath(700), iceChime(1040)),
});

export const cherryBomb = b.unit({
  name: 'Cherry Bomb',
  desc: 'Twin furious cherries with a short fuse. Rolls straight into enemy ranks and blows up in a massive blast; does not survive.',
  tier: 1, from: 'seedbed',
  supply: 1, hp: 45, armor: 0, speed: 3.6, sight: 8, size: 'small', attributes: ['bio'],
  weapons: [{
    name: 'Cherry Kaboom', damage: 50, cooldown: 2, range: 0.4, targets: 'ground', suicide: true,
    bonus: { light: 25, armored: 20, structure: 25 }, splash: { radius: 2.0, falloff: 'linear' },
  }],
  art: cherryBombArt,
  sound: voice(kaboom(190), kaboom(150), sunny(660)),
});

export const chomper = b.unit({
  name: 'Chomper',
  desc: 'A giant toothy purple flytrap that guards the front row and bites huge chunks out of armored foes.',
  tier: 1, from: 'seedbed',
  supply: 2, hp: 200, armor: 1, speed: 2.4, sight: 9, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Fang Chomp', damage: 22, cooldown: 1.45, range: 0.8, targets: 'ground', bonus: { armored: 10 } }],
  abilities: {
    gulp: b.ability({
      name: 'Big Bite', desc: 'Snaps down hard on a single target for heavy crunch damage.',
      target: 'enemy', range: 1.2, cooldown: 16,
      effect: damage(42, { armored: 16 }),
    }),
  },
  art: chomperArt,
  sound: voice(chompSound(260), wiltDeath(320), chompSound(340), { gulp: chompSound(180) }),
});
