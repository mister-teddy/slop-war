const e=`// Tier 1 mobile Plants: Sun Sprout worker, Volley Sprout shooter, Blastberry bomber, and Shellnut Roller tank.
import { area, status } from '@slopwar/api';
import { b } from '../ids.ts';
import {
  blastberryArt, chompSound, kaboom, podPlop, shellnutArt, sproutlingArt, sunny, tumblepeaArt, voice, wiltDeath,
} from '../art.ts';

export const sproutling = b.unit({
  name: 'Sun Sprout',
  desc: 'A cheerful potted blossom that gathers minerals and nectar, and plants seed packets onto the turf where living garden structures grow themselves.',
  tier: 1, from: 'sunbloom-heart', worker: true,
  supply: 1, hp: 40, armor: 0, speed: 3.2, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Leaf Slap', damage: 5, cooldown: 1.5, range: 0.5, targets: 'ground' }],
  art: sproutlingArt,
  sound: voice(podPlop(480), wiltDeath(650), sunny(520)),
});

export const tumblepea = b.unit({
  name: 'Volley Sprout',
  desc: 'A fragile, long-range potted archer that fires twin seed-pods across 12 tiles from behind Shellnuts or inside an Ironnut Bastion, but wilts quickly if caught.',
  tier: 1, from: 'potting-grove', gas: 'low',
  supply: 1, hp: 30, armor: 0, speed: 2.8, sight: 13, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Twin Seed Pods', damage: 5, hits: 2, cooldown: 1.25, range: 12, targets: 'both', projectile: { speed: 18, look: 'orb' } }],
  abilities: {
    volley: b.ability({
      name: 'Rapid Volley', desc: 'Overdrives its stem for +40 % fire rate for 5 seconds.',
      target: 'self', cooldown: 20, research: 'rapid-volley',
      effect: status({ attackSpeed: 0.4 }, 5),
    }),
  },
  art: tumblepeaArt,
  sound: voice(podPlop(360), wiltDeath(500), sunny(460), { volley: podPlop(520) }),
});

export const blastberry = b.unit({
  name: 'Blastberry',
  desc: 'Twin furious crimson berries on a short fuse. Rolls straight into enemy ranks and detonates in a huge splash blast; does not survive.',
  tier: 1, from: 'potting-grove',
  supply: 1, hp: 45, armor: 0, speed: 3.7, sight: 8, size: 'small', attributes: ['bio'],
  weapons: [{
    name: 'Berry Blast', damage: 50, cooldown: 2, range: 0.4, targets: 'ground', suicide: true,
    bonus: { light: 25, armored: 20, structure: 25 }, splash: { radius: 2.0, falloff: 'linear' },
  }],
  art: blastberryArt,
  sound: voice(kaboom(190), kaboom(150), sunny(660)),
});

export const shellnut = b.unit({
  name: 'Shellnut Roller',
  desc: 'A heavy rolling chestnut that never attacks. It taunts nearby enemies into hitting its shell and gives nearby allied plants +1 armor.',
  tier: 1, from: 'potting-grove', gas: 'none',
  supply: 2, hp: 260, armor: 2, speed: 2.8, sight: 9, size: 'medium', attributes: ['armored', 'bio'],
  aura: { radius: 3.5, affects: 'allies', status: { armor: 1 }, only: { attributes: ['bio'] } },
  abilities: {
    taunt: b.ability({
      name: 'Shell Taunt', desc: 'Nearby enemies must attack this Shellnut for 3 seconds.',
      target: 'self', cooldown: 15, autocast: true,
      effect: area(3, 'enemies', status({ taunt: true }, 3)),
    }),
  },
  art: shellnutArt,
  sound: voice(chompSound(190), wiltDeath(280), sunny(360), { taunt: chompSound(140) }),
});
`;export{e as default};
