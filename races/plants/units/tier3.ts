// Tier 3 (Elder Tree): ancient botanical titans.
// Dire Snapdragons evolve from Thistlewings to breathe cones of flame-pollen and drain prey;
// Ironoak Colossi sweep whole ranks and burst into Snaplings on death; Sovereign Worldblooms
// bless the grove, summon storms of undergrowth, and mind-control foes with parasitic spores.
import { area, damage, push, sequence, status, zone } from '@slopwars/api';
import { b } from '../ids.ts';
import { chime, hiss, snap, snapdragonArt, timberBoom, treantArt, voice, witherDeath, worldbloomArt } from '../art.ts';

export const snapdragon = b.unit({
  name: 'Dire Snapdragon',
  desc: 'A Thistlewing evolved into a soaring carnivorous orchid-wyvern. Sweeps enemy flyers with scorching pollen breath and latches on with a draining vine.',
  tier: 3, morphFrom: 'thistlewing', requires: ['wind-canopy', 'elder-tree'],
  supply: 3, hp: 460, armor: 2, speed: 3.7, sight: 12, size: 'large', air: true, attributes: ['armored', 'bio'],
  weapons: [
    { name: 'Pollen Breath', damage: 24, cooldown: 1.5, range: 4, targets: 'air', cone: { arc: 55 }, bonus: { armored: 8 } },
    { name: 'Sap Glob', damage: 14, cooldown: 1.4, range: 3.5, targets: 'ground', projectile: { speed: 14, look: 'spit' } },
  ],
  abilities: {
    leech: b.ability({
      name: 'Parasitic Tendril', desc: 'Channels a thorny siphon into one enemy over 3 seconds, shredding heavy targets.',
      target: 'enemy', range: 5, cooldown: 26,
      effect: { kind: 'channel', duration: 3, every: 0.5, leash: 6.5, effect: damage(14, { armored: 6 }) },
    }),
  },
  art: snapdragonArt,
  sound: voice(hiss(1350), witherDeath(850), snap(1250), { leech: hiss(800) }),
});

export const treant = b.unit({
  name: 'Ironoak Colossus',
  desc: 'A broad-shouldered ancient oak golem. Cleaves whole front lines with timber clubs—and when felled, four enraged Snaplings erupt from its shattered trunk.',
  tier: 3, requires: ['ancient-grove'],
  supply: 6, hp: 1100, armor: 3, speed: 3.1, sight: 9, size: 'massive', attributes: ['armored', 'bio', 'massive'],
  weapons: [{ name: 'Timber Cleave', damage: 44, cooldown: 1.4, range: 1.4, targets: 'ground', cone: { arc: 110 }, bonus: { armored: 10 } }],
  onDeath: b.summon('snapling', 4, 18),
  abilities: {
    uproot: b.ability({
      name: 'Root Quake', desc: 'Slams both timber clubs into the earth, battering and hurling nearby enemies back.', target: 'self', cooldown: 22,
      effect: area(2.2, 'enemies', sequence(damage(36), push(2.5))),
    }),
  },
  art: treantArt,
  sound: voice(timberBoom(90), [...timberBoom(70), ...witherDeath(300)], timberBoom(110), { uproot: timberBoom(60) }),
});

export const worldbloom = b.unit({
  name: 'Sovereign Worldbloom',
  desc: 'A floating living biosphere-island. Only one can exist. Blesses nearby allies with thick bark and speed, summons storms of undergrowth, and hijacks enemy minds with parasitic spores.',
  tier: 3, requires: ['sun-crown'], limit: 1,
  supply: 8, hp: 960, armor: 3, speed: 2.6, sight: 13, size: 'massive', air: true, attributes: ['armored', 'bio', 'massive', 'psionic'],
  energy: { max: 200, start: 100 },
  aura: { radius: 5, affects: 'allies', status: { armor: 1, speed: 0.15 }, only: { attributes: ['bio'] } },
  weapons: [
    { name: 'Thorn Rain', damage: 34, cooldown: 1.8, range: 4.5, targets: 'ground', splash: { radius: 1.1, falloff: 'linear' }, projectile: { speed: 13, look: 'spike' } },
    { name: 'Sunbeam Petals', damage: 16, hits: 2, cooldown: 1.5, range: 6, targets: 'air', projectile: { speed: 16, look: 'orb' } },
  ],
  abilities: {
    sow: b.ability({
      name: 'Seed Rain', desc: 'Rains down six Flytrap Snaplings for 20 seconds.', target: 'self', energy: 80,
      effect: b.summon('snapling', 6, 20),
    }),
    overgrowth: b.ability({
      name: 'Overgrowth Storm', desc: 'Blankets an area in thrashing briars for 5 seconds, damaging and slowing all enemies inside.',
      target: 'point', range: 7, cooldown: 35,
      effect: zone(3.0, 5, 'enemies', sequence(damage(12), status({ speed: -0.45 }, 1.2)), 0.75),
    }),
    mindSpore: b.ability({
      name: 'Mind Spore', desc: 'Channels parasitic neural spores into one enemy, seizing control of it for 4 seconds.',
      target: 'enemy', range: 7, energy: 100,
      effect: { kind: 'channel', duration: 4, every: 0.5, leash: 9, effect: status({ control: true }, 0.8) },
    }),
  },
  art: worldbloomArt,
  sound: voice(chime(500), [...timberBoom(60), ...witherDeath(400)], chime(620), {
    sow: chime(1200),
    overgrowth: [{ wave: 'noise', duration: 1.0, attack: 0.2, gain: 0.42, filter: { type: 'bandpass', freq: 700 } }, ...timberBoom(55)],
    mindSpore: chime(1500),
  }),
});
