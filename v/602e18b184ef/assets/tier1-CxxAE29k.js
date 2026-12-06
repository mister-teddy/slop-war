const e=`// Tier 1: the Worker Grub and the early egg-hatched swarm.
import { b } from '../ids.ts';
import { bombardierArt, chitter, grubArt, hiss, mantidArt, pop, spitterArt, squishDeath, voice } from '../art.ts';

export const grub = b.unit({
  name: 'Worker Grub',
  desc: 'A plump hive larva that harvests minerals and nectar, and morphs itself into living hive structures on brood ground.',
  tier: 1, from: 'hive-heart', worker: true,
  supply: 1, hp: 40, armor: 0, speed: 3.2, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Mandible Nip', damage: 5, cooldown: 1.5, range: 0.5, targets: 'ground' }],
  art: grubArt,
  sound: voice(chitter(1800), squishDeath(1500), chitter(2200)),
});

export const mantid = b.unit({
  name: 'Scythe Mantid',
  desc: 'A razor-fast praying mantis swarmer that hatches in swarms and shreds anything on the ground.',
  tier: 1, requires: ['mantid-den'],
  supply: 0.5, hp: 40, armor: 0, speed: 4.3, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Raptorial Scythes', damage: 5, cooldown: 0.6, range: 0.3, targets: 'ground' }],
  art: mantidArt,
  sound: voice(chitter(2600), squishDeath(2000), chitter(3000)),
});

export const bombardier = b.unit({
  name: 'Bombardier Beetle',
  desc: 'A Mantid morphed into a volatile acid sac. Rolls into enemy clusters and detonates on contact; it does not survive the blast.',
  tier: 1, morphFrom: 'mantid', requires: ['acid-nest'],
  supply: 0.5, hp: 40, armor: 0, speed: 3.6, sight: 8, size: 'small', attributes: ['bio'],
  weapons: [{
    name: 'Acid Rupture', damage: 30, cooldown: 2, range: 0.3, targets: 'ground', suicide: true,
    bonus: { light: 20, structure: 20 }, splash: { radius: 1.5, falloff: 'linear' },
  }],
  art: bombardierArt,
  sound: voice(pop(240), pop(170), pop(320)),
});

export const spitter = b.unit({
  name: 'Acid Termite',
  desc: 'A crested soldier termite firing corrosive spines rapidly at ground and air alike.',
  tier: 1, requires: ['termite-mound'],
  supply: 1, hp: 85, armor: 0, speed: 3.2, sight: 9, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Venom Spine', damage: 10, cooldown: 1.05, range: 5, targets: 'both', projectile: { speed: 15, look: 'spit' } }],
  art: spitterArt,
  sound: voice(hiss(1700), squishDeath(1300), chitter(1500)),
});
`;export{e as default};
