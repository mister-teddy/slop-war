const e=`// Tier 1: the shrimp worker, the crab frontline, the archerfish skirmisher, and the
// summon-only minnow released by the Brood Whale.
import { b, blink } from '../ids.ts';
import { archerArt, crabArt, minnowArt, shrimpArt, sounds } from '../art.ts';

export const shrimp = b.unit({
  name: 'Glass Shrimp',
  desc: 'Translucent artisan. Taps a pearl and a building begins to grow itself, then scuttles back to the vents.',
  tier: 1, from: 'throne', worker: true,
  supply: 1, hp: 20, shields: 20, armor: 0, speed: 3.94, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Pincer Tap', damage: 5, cooldown: 1.5, range: 0.2, targets: 'ground' }],
  art: shrimpArt,
  sound: { attack: sounds.snap(900), death: sounds.death(700), ready: sounds.bubbles(600) },
});

export const crab = b.unit({
  name: 'Reefguard Crab',
  desc: 'Armoured frontliner. Twin claws crack shells while its nacre shield soaks the first blows.',
  tier: 1, from: 'grotto', gas: 'none',
  supply: 2, hp: 120, shields: 60, armor: 1, speed: 3.15, sight: 9, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Twin Claws', damage: 9, hits: 2, cooldown: 1.1, range: 0.2, targets: 'ground' }],
  art: crabArt,
  sound: { attack: sounds.snap(500), death: sounds.death(300), ready: sounds.ready(440) },
});

export const archer = b.unit({
  name: 'Archerfish Lancer',
  desc: 'Ranged skirmisher. Spits pressurised water bolts at ground and air; with Riptide Leap it rides a current a short distance.',
  tier: 1, from: 'grotto',
  supply: 2, hp: 80, shields: 70, armor: 1, speed: 3.9, sight: 10, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{
    name: 'Water Bolt', damage: 12, cooldown: 1.4, range: 6, targets: 'both', bonus: { armored: 4 },
    projectile: { speed: 18, look: 'bubble' },
  }],
  abilities: {
    leap: {
      name: 'Riptide Leap', desc: 'Rides a sudden current to a nearby point.',
      target: 'point', range: 8, cooldown: 10, effect: blink(8), research: 'riptide-leap',
    },
  },
  art: archerArt,
  sound: { attack: sounds.jet(500), death: sounds.death(500), ready: sounds.ready(620), ability: { leap: sounds.bubbles(800) } },
});

export const minnow = b.unit({
  name: 'Glimmer Minnow',
  desc: 'Tiny glowing fish released in shoals by a Brood Whale. Darts in, nips, and fades when the whale calls it back.',
  tier: 1, air: true,
  supply: 0.5, hp: 20, shields: 15, armor: 0, speed: 5, sight: 7, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Nip', damage: 4, cooldown: 1, range: 2, targets: 'both' }],
  art: minnowArt,
  sound: { attack: sounds.bubbles(1400), death: [{ wave: 'sine', freq: [1600, 2400], duration: 0.08, gain: 0.2 }] },
});
`;export{e as default};
