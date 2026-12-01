// Tier 3 PvZ Super-Plants (Botanical Dome): Winter Melon-pult siege ice artillery,
// Gloom-shroom 360-degree fume fortress, and the iconic Cob Cannon flagship!
import { area, barrier, damage, delay, heal, mode, sequence, status, zone } from '@slopwars/api';
import { b } from '../ids.ts';
import {
  cobCannonArt, fumePuff, gloomShroomArt, iceChime, kaboom, peaPlop, sunny, voice,
  wiltDeath, winterMelonArt, winterMelonPlantedArt,
} from '../art.ts';

export const winterMelon = b.unit({
  name: 'Winter Melon-pult',
  desc: 'Slow potted ice catapult that roots into the lawn to lob massive frozen watermelons from 9.5 tiles, splashing and chilling whole armies.',
  tier: 3, from: 'orchard',
  supply: 4, hp: 340, armor: 1, speed: 1.9, sight: 11, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{
    name: 'Chilled Melon', damage: 24, cooldown: 2.2, range: 6.5, targets: 'ground',
    splash: { radius: 1.2, falloff: 'linear' }, slow: { amount: 0.35, duration: 2.5 },
    projectile: { speed: 11, look: 'shell' },
  }],
  modes: {
    planted: {
      name: 'Planted', switchTime: 2.0, speed: 0, armor: 3,
      weapons: [{
        name: 'Siege Winter Melon', damage: 46, cooldown: 2.3, range: 9.5, minRange: 2, targets: 'ground',
        bonus: { armored: 14 }, splash: { radius: 1.7, falloff: 'linear' }, slow: { amount: 0.45, duration: 3 },
        projectile: { speed: 11, look: 'shell' },
      }],
      art: winterMelonPlantedArt,
    },
    potted: { name: 'Potted', switchTime: 1.5 },
  },
  abilities: {
    plant: b.ability({ name: 'Plant Catapult', desc: 'Anchor into the lawn: immobile, +2 armor, 9.5-tile freezing siege melons.', target: 'self', effect: mode('planted') }),
    pot: b.ability({ name: 'Pot Up', desc: 'Uproot into a giant pot to move forward.', target: 'self', effect: mode('potted') }),
  },
  art: winterMelonArt,
  sound: voice(iceChime(520), wiltDeath(380), iceChime(660), { plant: fumePuff(380), pot: peaPlop(360) }),
});

export const gloomShroom = b.unit({
  name: 'Gloom-shroom',
  desc: 'A Fume-shroom upgraded into an eight-nozzle armored fortress. Shreds every enemy nearby with rapid 360° gloom bursts and lingering spore clouds.',
  tier: 3, morphFrom: 'fume-shroom', requires: ['orchard'],
  supply: 6, hp: 580, armor: 3, speed: 2.0, sight: 10, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{
    name: '8-Way Gloom', damage: 24, hits: 2, cooldown: 1.2, range: 2.8, targets: 'both',
    splash: { radius: 2.2, falloff: 'none' },
  }],
  abilities: {
    gloomCloud: b.ability({
      name: 'Gloom Cloud', desc: 'Blankets the area in dense purple fumes for 5 seconds, melting all nearby enemies.',
      target: 'self', cooldown: 22,
      effect: zone(2.8, 5, 'enemies', damage(13), 0.5),
    }),
  },
  art: gloomShroomArt,
  sound: voice(fumePuff(420), wiltDeath(300), fumePuff(520), { gloomCloud: fumePuff(340) }),
});

export const cobCannon = b.unit({
  name: 'Cob Cannon',
  desc: 'The lawn\'s ultimate superweapon. Only one can exist. Launches delayed Corn-Cob Nukes across 13 tiles, unleashes Plant Food shields and healing on allies, and mind-controls foes with Hypno-Corn.',
  tier: 3, from: 'orchard', limit: 1,
  supply: 8, hp: 840, armor: 3, speed: 1.6, sight: 13, size: 'massive', attributes: ['armored', 'bio', 'massive'],
  energy: { max: 200, start: 100 },
  weapons: [
    { name: 'Kernel Barrage', damage: 30, cooldown: 1.8, range: 8.5, targets: 'ground', splash: { radius: 1.2, falloff: 'linear' }, projectile: { speed: 13, look: 'shell' } },
    { name: 'Popcorn Flak', damage: 15, hits: 2, cooldown: 1.4, range: 7, targets: 'air', projectile: { speed: 17, look: 'orb' } },
  ],
  abilities: {
    cobStrike: b.ability({
      name: 'Cob Strike', desc: 'Fires a colossal buttered Corn-Cob missile that crashes down 1.8s later for catastrophic splash damage.',
      target: 'point', range: 13, cooldown: 48,
      effect: delay(1.8, area(2.8, 'enemies', damage(110, { structure: 75 }))),
    }),
    plantFood: b.ability({
      name: 'Plant Food', desc: 'Showers nearby allied plants in glowing green Plant Food: heals 40 HP and grants a 60-point leaf barrier for 8 seconds!',
      target: 'self', cooldown: 55,
      effect: area(3.5, 'allies', sequence(heal(40), barrier(60, 8))),
    }),
    hypnoCorn: b.ability({
      name: 'Hypno-Corn', desc: 'Channels glowing hypnotic butter-spores into an enemy, seizing control of it for 4 seconds.',
      target: 'enemy', range: 7.5, energy: 100,
      effect: { kind: 'channel', duration: 4, every: 0.5, leash: 9, effect: status({ control: true }, 0.8) },
    }),
  },
  art: cobCannonArt,
  sound: voice(kaboom(240), kaboom(120), sunny(420), {
    cobStrike: kaboom(140),
    plantFood: sunny(780),
    hypnoCorn: sunny(1100),
  }),
});
