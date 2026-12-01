// Tier 1: the acorn seedling worker, snapping flytrap swarm, spore puffball bomber, and walking cactus.
import { b } from '../ids.ts';
import { cactusArt, pop, puffballArt, rustle, seedlingArt, snap, snaplingArt, voice, witherDeath } from '../art.ts';

export const seedling = b.unit({
  name: 'Acorn Seedling',
  desc: 'A brisk little acorn-capped sprout that harvests minerals and sap, and roots itself into the moss to grow new structures.',
  tier: 1, from: 'heartroot', worker: true,
  supply: 1, hp: 40, armor: 0, speed: 3.2, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Vine Lash', damage: 5, cooldown: 1.5, range: 0.5, targets: 'ground' }],
  art: seedlingArt,
  sound: voice(rustle(1800), witherDeath(1500), rustle(2200)),
});

export const snapling = b.unit({
  name: 'Flytrap Snapling',
  desc: 'A ferocious four-legged Venus flytrap that scampers in huge swarms and snaps at anything on the ground.',
  tier: 1, requires: ['bramble-bed'],
  supply: 0.5, hp: 40, armor: 0, speed: 4.2, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Jaw Snap', damage: 5, cooldown: 0.6, range: 0.3, targets: 'ground' }],
  art: snaplingArt,
  sound: voice(snap(2200), witherDeath(1800), rustle(2600)),
});

export const puffball = b.unit({
  name: 'Spore Puffball',
  desc: 'A snapling swollen into a pressurized toadstool bomb. Bursts on contact in a toxic spore blast; it does not survive the blast.',
  tier: 1, morphFrom: 'snapling', requires: ['spore-mound'],
  supply: 0.5, hp: 40, armor: 0, speed: 3.6, sight: 8, size: 'small', attributes: ['bio'],
  weapons: [{
    name: 'Spore Detonation', damage: 30, cooldown: 2, range: 0.3, targets: 'ground', suicide: true,
    bonus: { light: 20, structure: 20 }, splash: { radius: 1.5, falloff: 'linear' },
  }],
  art: puffballArt,
  sound: voice(pop(240), pop(180), pop(320)),
});

export const cactus = b.unit({
  name: 'Needler Cactus',
  desc: 'A stocky walking saguaro whose twin spiny arms loose rapid paired needle volleys at ground and air alike.',
  tier: 1, requires: ['thorn-patch'],
  supply: 1, hp: 85, armor: 0, speed: 3.1, sight: 9, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Twin Needles', damage: 5, hits: 2, cooldown: 1.05, range: 5, targets: 'both', projectile: { speed: 15, look: 'spike' } }],
  art: cactusArt,
  sound: voice(snap(1600), witherDeath(1200), rustle(1400)),
});
