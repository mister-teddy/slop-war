const e=`// Tier 3: the hammerhead siege-breaker, the Brood Whale carrier and the one Worldshell.
import { area, b, barrier, damage, heal, pull, push, sequence, status } from '../ids.ts';
import { area as blast } from '@slopwar/api';
import { bubbleArt, hammerheadArt, oarfishArt, pistolShrimpArt, sounds, turtleArt, whaleArt } from '../art.ts';

export const hammerhead = b.unit({
  name: 'Hammerhead Breaker',
  desc: 'Armoured shark that senses weakness through its wide head. Its sonic lance punches through armour; Hammer Ram knocks a foe back.',
  tier: 3, from: 'abyss-forge',
  supply: 4, hp: 260, shields: 180, armor: 2, speed: 3.15, sight: 10, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Sonic Lance', damage: 30, cooldown: 1.5, range: 6, targets: 'ground', bonus: { armored: 30 } }],
  abilities: {
    ram: {
      name: 'Hammer Ram', desc: 'Slams a nearby enemy, dealing damage and knocking it back 3 tiles.',
      target: 'enemy', range: 2, cooldown: 20, effect: sequence(damage(30), push(3)),
    },
  },
  art: hammerheadArt,
  sound: { attack: sounds.ping(300, 0.35), death: sounds.death(150), ready: sounds.ready(260), ability: { ram: sounds.snap(150) } },
});

export const whale = b.unit({
  name: 'Brood Whale',
  desc: 'Capital glider of the deep. Carries shoals of Glimmer Minnows in its flanks and releases them to swarm its prey.',
  tier: 3, from: 'skyreef', requires: ['leviathan-sanctum'], air: true,
  supply: 6, hp: 350, shields: 250, armor: 2, speed: 2.2, sight: 12, size: 'massive', attributes: ['armored', 'bio', 'massive'],
  weapons: [{ name: 'Sonic Pulse', damage: 12, cooldown: 1.5, range: 7, targets: 'both' }],
  abilities: {
    shoal: {
      name: 'Release Shoal', desc: 'Releases 4 Glimmer Minnows that fight for 20 seconds.',
      target: 'self', cooldown: 20, autocast: true, effect: b.summon('minnow', 4, 20),
    },
    song: {
      name: 'Mending Song', desc: 'A low whale song that restores 40 hp to nearby allies.',
      target: 'self', cooldown: 45, effect: area(4, 'allies', heal(40)),
    },
  },
  art: whaleArt,
  sound: { attack: sounds.ping(500, 0.25), death: sounds.song(90), ready: sounds.song(120), ability: { shoal: sounds.bubbles(1000), song: sounds.song(160) } },
});

export const turtle = b.unit({
  name: 'Worldshell Elder',
  desc: 'Flagship. An ancient sea turtle bearing a tidal cannon; it shelters the fleet and drags the enemy into the deep. Only one may live at a time.',
  tier: 3, from: 'abyss-forge', limit: 1, gas: 'high',
  supply: 8, hp: 500, shields: 350, armor: 3, speed: 2.25, sight: 12, size: 'massive', attributes: ['armored', 'bio', 'massive', 'psionic'],
  weapons: [{ name: 'Tidal Cannon', damage: 30, cooldown: 1.6, range: 8, targets: 'both', splash: { radius: 1, falloff: 'linear' }, projectile: { speed: 12, look: 'orb' } }],
  abilities: {
    sanctuary: {
      name: 'Shell Sanctuary', desc: 'Raises a 100-point barrier on every ally within 4 tiles for 8 seconds.',
      target: 'self', cooldown: 60, effect: area(4, 'allies', barrier(100, 8)),
    },
    undertow: {
      name: 'Undertow', desc: 'A vortex drags enemies 3 tiles toward its centre and slows them for 4 seconds.',
      target: 'point', range: 10, cooldown: 45, effect: area(3, 'enemies', sequence(pull(3), status({ speed: -0.5 }, 4))),
    },
  },
  art: turtleArt,
  sound: { attack: sounds.ping(180, 0.4), death: sounds.song(60), ready: sounds.song(80), ability: { sanctuary: sounds.ping(900), undertow: sounds.song(70) } },
});

export const pistolShrimp = b.unit({
  name: 'Pistol Shrimp',
  desc: 'Unarmed sniper of the reef. Cavitation Snap launches a bubble you steer for 2 seconds; it collapses for 145 damage to everything nearby, your own units too.',
  tier: 3, from: 'abyss-forge', gas: 'high',
  supply: 3, hp: 100, shields: 100, armor: 1, speed: 3.15, sight: 9, size: 'medium', attributes: ['armored', 'bio'],
  abilities: {
    snap: {
      name: 'Cavitation Snap', desc: 'Launches a steerable cavitation bubble that bursts after 2 seconds, hurting friend and foe.',
      target: 'self', cooldown: 21, effect: b.summon('bubble', 1, 2.1),
    },
  },
  art: pistolShrimpArt,
  sound: { death: sounds.death(700), ready: sounds.snap(500), ability: { snap: sounds.snap(260) } },
});

export const bubble = b.unit({
  name: 'Cavitation Bubble',
  desc: 'A collapsing bubble of superheated water. Untouchable; steer it onto enemies before it bursts.',
  tier: 1, invulnerable: true,
  supply: 0, hp: 1, shields: 1, armor: 0, speed: 5.9, sight: 4, size: 'small', attributes: ['light'],
  onDeath: blast(1.5, 'all', damage(145)),
  art: bubbleArt,
  sound: { death: [{ wave: 'noise', duration: 0.5, gain: 0.6, filter: { type: 'lowpass', freq: 900 } }, { wave: 'sine', freq: [600, 80], duration: 0.4, gain: 0.5 }] },
});

export const oarfish = b.unit({
  name: 'Abyssal Oarfish',
  desc: 'Ribbon-long sea serpent gliding high above the reef. Its lightning crest strikes fliers 14 tiles away, hardest on massive ones; a slower bolt hits the ground.',
  tier: 3, from: 'skyreef', requires: ['leviathan-sanctum'], air: true,
  supply: 5, hp: 200, shields: 125, armor: 2, speed: 3.15, sight: 12, size: 'massive', attributes: ['armored', 'bio', 'massive'],
  weapons: [
    { name: 'Crest Lightning', damage: 30, cooldown: 2.36, range: 14, targets: 'air', bonus: { massive: 22 }, projectile: { speed: 30, look: 'beam' } },
    { name: 'Undertow Bolt', damage: 40, cooldown: 2.36, range: 10, targets: 'ground', projectile: { speed: 16, look: 'orb' } },
  ],
  art: oarfishArt,
  sound: { attack: sounds.beam(140), death: sounds.death(120), ready: sounds.song(160) },
});
`;export{e as default};
