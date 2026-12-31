const e=`// Tier 3 (Queen Hive): Dread Dragonflies morph from Wasps, Goliath Rhino Beetles smash
// front lines and burst into Mantids on death, and the Sovereign Hive Moth rules the swarm.
import { area, damage, push, sequence, status, zone } from '@slopwar/api';
import { b } from '../ids.ts';
import { buzz, chitter, dragonflyArt, hiss, mothQueenArt, rhinoArt, squishDeath, thud, voice } from '../art.ts';

export const dragonfly = b.unit({
  name: 'Dread Dragonfly',
  desc: 'A Wasp morphed into a four-winged apex hunter. Tears air squadrons with sweeping wing-scythes and channels a chitin-melting siphon.',
  tier: 3, morphFrom: 'wasp', requires: ['wasp-spire', 'queen-hive'],
  supply: 3, hp: 460, armor: 2, speed: 3.8, sight: 12, size: 'large', air: true, attributes: ['armored', 'bio'],
  weapons: [
    { name: 'Mandible Sweep', damage: 24, cooldown: 1.5, range: 4, targets: 'air', cone: { arc: 55 }, bonus: { armored: 8 } },
    { name: 'Venom Glob', damage: 14, cooldown: 1.4, range: 3.5, targets: 'ground', projectile: { speed: 14, look: 'spit' } },
  ],
  abilities: {
    siphon: b.ability({
      name: 'Acid Siphon', desc: 'Channels a corrosive beam into one enemy over 3 seconds, shredding heavy armor.',
      target: 'enemy', range: 5, cooldown: 26,
      effect: { kind: 'channel', duration: 3, every: 0.5, leash: 6.5, effect: damage(14, { armored: 6 }) },
    }),
  },
  art: dragonflyArt,
  sound: voice(buzz(520), squishDeath(850), buzz(640), { siphon: hiss(900) }),
});

export const rhino = b.unit({
  name: 'Goliath Rhino Beetle',
  desc: 'A colossal horned juggernaut. Sweeps entire ranks with its crescent horn—and when killed, four furious Mantids burst from its shell.',
  tier: 3, requires: ['beetle-cavern'],
  supply: 6, hp: 1120, armor: 3, speed: 3.3, sight: 9, size: 'massive', attributes: ['armored', 'bio', 'massive'],
  weapons: [{ name: 'Horn Cleave', damage: 45, cooldown: 1.35, range: 1.3, targets: 'ground', cone: { arc: 110 }, bonus: { armored: 10 } }],
  onDeath: b.summon('mantid', 4, 18),
  abilities: {
    stampede: b.ability({
      name: 'Horn Charge', desc: 'Slams its massive horn, battering and hurling nearby enemies back.', target: 'self', cooldown: 22,
      effect: area(2.2, 'enemies', sequence(damage(36), push(2.5))),
    }),
  },
  art: rhinoArt,
  sound: voice(thud(95), [...thud(70), ...squishDeath(300)], thud(115), { stampede: thud(60) }),
});

export const mothQueen = b.unit({
  name: 'Sovereign Hive Moth',
  desc: 'The hive\\'s winged monarch. Only one can exist. Empowers nearby bio bugs with pheromones, drops Mantid swarms, unleashes venom storms, and seizes enemy minds.',
  tier: 3, requires: ['royal-cocoon'], limit: 1,
  supply: 8, hp: 960, armor: 3, speed: 2.7, sight: 13, size: 'massive', air: true, attributes: ['armored', 'bio', 'massive', 'psionic'],
  energy: { max: 200, start: 100 },
  aura: { radius: 5, affects: 'allies', status: { armor: 1, speed: 0.15 }, only: { attributes: ['bio'] } },
  weapons: [
    { name: 'Venom Scales', damage: 34, cooldown: 1.8, range: 4.5, targets: 'ground', splash: { radius: 1.1, falloff: 'linear' }, projectile: { speed: 13, look: 'spit' } },
    { name: 'Wing Needles', damage: 16, hits: 2, cooldown: 1.5, range: 6, targets: 'air', projectile: { speed: 16, look: 'spike' } },
  ],
  abilities: {
    spawnSwarm: b.ability({
      name: 'Spawn Mantids', desc: 'Drops six Scythe Mantids to swarm the battlefield for 20 seconds.', target: 'self', energy: 80,
      effect: b.summon('mantid', 6, 20),
    }),
    venomStorm: b.ability({
      name: 'Venom Cloud', desc: 'Drenches an area in caustic moth scales for 5 seconds, damaging and slowing all enemies inside.',
      target: 'point', range: 7, cooldown: 35,
      effect: zone(3.0, 5, 'enemies', sequence(damage(12), status({ speed: -0.45 }, 1.2)), 0.75),
    }),
    parasite: b.ability({
      name: 'Hive Parasite', desc: 'Channels a neural parasite into one enemy, hijacking control of it for 4 seconds.',
      target: 'enemy', range: 7, energy: 100,
      effect: { kind: 'channel', duration: 4, every: 0.5, leash: 9, effect: status({ control: true }, 0.8) },
    }),
  },
  art: mothQueenArt,
  sound: voice(buzz(360), [...thud(65), ...squishDeath(420)], chitter(600), {
    spawnSwarm: chitter(1400),
    venomStorm: hiss(700),
    parasite: buzz(900),
  }),
});
`;export{e as default};
