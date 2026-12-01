// Tier 2 PvZ Plants (Glasshouse): Rootable defensive specialists!
// Wall-nuts plant into armored barricades that shield nearby plants; Fume-shrooms plant to
// blast piercing spore lines; Hypno-shrooms raise pumpkin walls & blind enemies; Cattails
// glide on lily pads firing homing spikes; Planterns banish fog and reveal cloaked foes.
import { area, mode, reveal, status, wall } from '@slopwars/api';
import { b } from '../ids.ts';
import {
  cattailArt, chompSound, fumePuff, fumeShroomArt, fumeShroomPlantedArt, hypnoShroomArt,
  peaPlop, planternArt, sunny, voice, wallNutArt, wallNutPlantedArt, wiltDeath,
} from '../art.ts';

export const wallNut = b.unit({
  name: 'Wall-nut',
  desc: 'Sturdy armored shield-plant whose protective aura grants +1 armor to nearby allies. Roots itself into the lawn for heavy armor.',
  tier: 2, from: 'nursery',
  supply: 2, hp: 360, armor: 2, speed: 2.1, sight: 9, size: 'medium', attributes: ['armored', 'bio'],
  aura: { radius: 3.5, affects: 'allies', status: { armor: 1 }, only: { attributes: ['bio'] } },
  weapons: [{ name: 'Nut Bowl', damage: 11, cooldown: 1.4, range: 0.5, targets: 'ground' }],
  modes: {
    planted: {
      name: 'Planted', switchTime: 1.2, speed: 0, armor: 4,
      weapons: [{ name: 'Rooted Bash', damage: 14, cooldown: 1.3, range: 1.0, targets: 'ground' }],
      art: wallNutPlantedArt,
    },
    potted: { name: 'Potted', switchTime: 1.0 },
  },
  abilities: {
    plant: b.ability({ name: 'Plant in Lawn', desc: 'Root firmly into the soil: immobile, +2 armor, holding the line.', target: 'self', effect: mode('planted') }),
    pot: b.ability({ name: 'Pot Up', desc: 'Hop back into a flower pot to advance.', target: 'self', effect: mode('potted') }),
  },
  art: wallNutArt,
  sound: voice(chompSound(180), wiltDeath(280), sunny(360), { plant: fumePuff(450), pot: peaPlop(420) }),
});

export const fumeShroom = b.unit({
  name: 'Fume-shroom',
  desc: 'Sprays wide piercing purple fumes straight through enemy formations. Plants into the soil for extra range and armor.',
  tier: 2, from: 'nursery',
  supply: 2, hp: 165, armor: 0, speed: 2.1, sight: 10, size: 'medium', attributes: ['bio'],
  weapons: [{ name: 'Spore Puff', damage: 14, cooldown: 1.5, range: 4.5, targets: 'ground', line: { width: 0.9 } }],
  modes: {
    planted: {
      name: 'Planted', switchTime: 1.3, speed: 0, armor: 2,
      weapons: [{ name: 'Deep Fume Jet', damage: 22, cooldown: 1.45, range: 6.2, targets: 'ground', line: { width: 1.1 }, bonus: { armored: 6 } }],
      art: fumeShroomPlantedArt,
    },
    potted: { name: 'Potted', switchTime: 1.0 },
  },
  abilities: {
    plant: b.ability({ name: 'Plant in Lawn', desc: 'Root into the lawn: immobile, +2 armor, longer piercing fume jets.', target: 'self', effect: mode('planted') }),
    pot: b.ability({ name: 'Pot Up', desc: 'Hop back into a flower pot to relocate.', target: 'self', effect: mode('potted') }),
  },
  art: fumeShroomArt,
  sound: voice(fumePuff(680), wiltDeath(480), fumePuff(820), { plant: fumePuff(420), pot: peaPlop(460) }),
});

export const hypnoShroom = b.unit({
  name: 'Hypno-shroom',
  desc: 'A swirling psychedelic caster. Raises impassable Pumpkin Walls to stall pushes and clouds enemies in blinding Hypno Mist.',
  tier: 2, from: 'nursery', requires: ['mycelium-lab'],
  supply: 2, hp: 120, armor: 0, speed: 2.4, sight: 11, size: 'medium', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Spore Flick', damage: 6, cooldown: 1.5, range: 2, targets: 'ground' }],
  abilities: {
    pumpkinWall: b.ability({
      name: 'Pumpkin Wall', desc: 'Grows an impassable wall of giant pumpkins for 8 seconds to block attackers.',
      target: 'point', range: 8, energy: 60,
      effect: wall(1.5, 8),
    }),
    hypnoMist: b.ability({
      name: 'Hypno Mist', desc: 'Confuses enemies in an area: slowed and blinded to melee range for 5 seconds.', research: 'psychedelic-spores',
      target: 'point', range: 8, energy: 80,
      effect: area(2.4, 'enemies', status({ blind: true, speed: -0.4 }, 5)),
    }),
  },
  art: hypnoShroomArt,
  sound: voice(sunny(720), wiltDeath(620), sunny(880), { pumpkinWall: chompSound(240), hypnoMist: fumePuff(1200) }),
});

export const cattail = b.unit({
  name: 'Cattail',
  desc: 'A cat-eared reed cruising on a flying lily pad. Fires twin homing spikes at air and ground while gliding without stopping.',
  tier: 2, from: 'lily-pond',
  supply: 2, hp: 150, armor: 0, speed: 3.9, sight: 11, size: 'medium', air: true, attributes: ['light', 'bio'],
  weapons: [{
    name: 'Homing Spikes', damage: 6, hits: 2, cooldown: 1.1, range: 6, targets: 'both',
    fireWhileMoving: true, projectile: { speed: 18, look: 'spike' },
  }],
  art: cattailArt,
  sound: voice(peaPlop(720), wiltDeath(780), sunny(840)),
});

export const plantern = b.unit({
  name: 'Plantern',
  desc: 'A glowing pumpkin lantern on a drifting lily pad. Sees through all cloaks and banishes fog over wide areas.',
  tier: 2, from: 'lily-pond',
  supply: 1, hp: 130, armor: 1, speed: 3.3, sight: 13, size: 'small', air: true, attributes: ['bio'],
  detector: true, gas: 'low',
  abilities: {
    glow: b.ability({ name: 'Lantern Glow', desc: 'Illuminates a huge area and exposes hidden enemies for 12 seconds.', target: 'point', range: 12, cooldown: 28, effect: reveal(12, 12) }),
  },
  art: planternArt,
  sound: voice(sunny(920), wiltDeath(650), sunny(960), { glow: sunny(1150) }),
});
