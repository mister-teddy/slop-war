const e=`// Tier 2: splash, stealth, spells, detection and the first gliders.
import { drain, zone } from '@slopwar/api';
import { area, b, barrier, damage, status } from '../ids.ts';
import { eelArt, flyingfishArt, jellyArt, mantaArt, octopusArt, pufferArt, siphonophoreArt, sounds, torpedoRayArt } from '../art.ts';

export const puffer = b.unit({
  name: 'Spinepuffer',
  desc: 'Lobs volleys of venom spines that burst over clumped ground troops. Inflates to shred anything that gets close.',
  tier: 2, from: 'grotto', requires: ['tide-archive'],
  supply: 3, hp: 120, shields: 80, armor: 1, speed: 2.9, sight: 10, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{
    name: 'Spine Volley', damage: 14, cooldown: 1.8, range: 5, targets: 'ground',
    splash: { radius: 1, falloff: 'linear' }, projectile: { speed: 10, look: 'spike' },
  }],
  abilities: {
    inflate: {
      name: 'Inflate', desc: 'Puffs up, firing spines in every direction.',
      target: 'self', cooldown: 25, effect: area(1.5, 'enemies', damage(25)),
    },
  },
  art: pufferArt,
  sound: { attack: sounds.bubbles(350), death: sounds.death(250), ready: sounds.ready(330), ability: { inflate: sounds.bubbles(200) } },
});

export const eel = b.unit({
  name: 'Shade Eel',
  desc: 'Permanently cloaked assassin from the abyss. Its electric bite kills light units in one or two jolts.',
  tier: 2, from: 'grotto', requires: ['tide-archive'], cloaked: true, gas: 'high',
  supply: 2, hp: 40, shields: 70, armor: 0, speed: 3.94, sight: 8, size: 'small', attributes: ['light', 'bio', 'psionic'],
  weapons: [{ name: 'Volt Bite', damage: 40, cooldown: 1.6, range: 0.5, targets: 'ground' }],
  art: eelArt,
  sound: { attack: [{ wave: 'saw', freq: [1800, 300], duration: 0.12, gain: 0.2, filter: { type: 'lowpass', freq: 3000 } }], death: sounds.death(200) },
});

export const octopus = b.unit({
  name: 'Inkweaver Octopus',
  desc: 'Support caster. Ink Cloud blinds enemies to melee range; Nacre Ward wraps allies in a temporary shield.',
  tier: 2, from: 'grotto', requires: ['tide-archive'], gas: 'high',
  supply: 2, hp: 40, shields: 40, armor: 0, speed: 2.75, sight: 10, size: 'small', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 50 },
  abilities: {
    ink: {
      name: 'Ink Cloud', desc: 'Floods an area with ink: enemies inside can only fight at melee range.',
      target: 'point', range: 9, energy: 75, effect: area(2, 'enemies', status({ blind: true }, 6)),
    },
    ward: {
      name: 'Nacre Ward', desc: 'Grants nearby allies a 50-point barrier for 10 seconds.',
      target: 'point', range: 7, energy: 50, effect: area(2, 'allies', barrier(50, 10)),
    },
  },
  art: octopusArt,
  sound: { death: sounds.death(400), ready: sounds.ready(520), ability: { ink: [{ wave: 'noise', duration: 0.5, gain: 0.3, filter: { type: 'lowpass', freq: 600 } }], ward: sounds.ping(1100) } },
});

export const jelly = b.unit({
  name: 'Ghostglass Jelly',
  desc: 'Drifting, invisible detector. Its lantern core reveals cloaked and submerged enemies nearby.',
  tier: 2, from: 'skyreef', air: true, cloaked: true, detector: true, gas: 'low',
  supply: 1, hp: 40, shields: 20, armor: 0, speed: 2.6, sight: 11, size: 'small', attributes: ['light', 'bio'],
  art: jellyArt,
  sound: { death: sounds.death(900), ready: sounds.ping(1400, 0.2) },
});

export const flyingfish = b.unit({
  name: 'Gale Flyingfish',
  desc: 'Fast glider that hunts other fliers with paired spine darts. Can snare a target in a waterspout.',
  tier: 2, from: 'skyreef', air: true,
  supply: 2, hp: 90, shields: 60, armor: 0, speed: 5.2, sight: 10, size: 'medium', attributes: ['light', 'bio'],
  weapons: [{ name: 'Spine Darts', damage: 5, hits: 2, cooldown: 0.9, range: 5, targets: 'air', bonus: { light: 5 }, projectile: { speed: 22, look: 'spike' } }],
  abilities: {
    spout: {
      name: 'Waterspout', desc: 'Traps a target in a spinning column of water: it cannot move or attack for 3 seconds.',
      target: 'enemy', range: 6, cooldown: 20, effect: status({ stun: true }, 3),
    },
  },
  art: flyingfishArt,
  sound: { attack: sounds.jet(700), death: sounds.death(650), ready: sounds.ready(780), ability: { spout: sounds.bubbles(300) } },
});

export const manta = b.unit({
  name: 'Stormray Manta',
  desc: 'Gliding gunship that channels a crackling beam through its horns; best against armoured targets.',
  tier: 2, from: 'skyreef', air: true,
  supply: 3, hp: 130, shields: 100, armor: 0, speed: 3.5, sight: 10, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Storm Beam', damage: 7, cooldown: 0.6, range: 6, targets: 'both', bonus: { armored: 5 } }],
  abilities: {
    surge: {
      name: 'Static Surge', desc: 'Overcharges its beam: +40 % damage for 8 seconds.',
      target: 'self', cooldown: 40, effect: status({ damage: 0.4 }, 8),
    },
  },
  art: mantaArt,
  sound: { attack: sounds.beam(220), death: sounds.death(350), ready: sounds.ready(400), ability: { surge: sounds.beam(440) } },
});

export const torpedoRay = b.unit({
  name: 'Torpedo Ray',
  desc: 'Electric caster. Ion Storm shocks everything in an area, friend or foe; Feedback Shock drains an enemy caster and burns it with its own energy. Two rays fuse into a Storm Siphonophore.',
  tier: 2, from: 'grotto', requires: ['tide-archive'], gas: 'high',
  supply: 2, hp: 40, shields: 40, armor: 0, speed: 2.6, sight: 10, size: 'small', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 50 },
  abilities: {
    storm: {
      name: 'Ion Storm', desc: 'Charges the water over an area: everything inside, yours too, takes about 80 damage over 3 seconds.',
      target: 'point', range: 9, energy: 75, effect: zone(1.5, 2.85, 'all', damage(14), 0.5),
    },
    feedback: {
      name: 'Feedback Shock', desc: 'Drains all energy from an enemy and deals half of it as damage.',
      target: 'enemy', range: 10, energy: 50, effect: drain(200, 0.5),
    },
  },
  art: torpedoRayArt,
  sound: { death: sounds.death(520), ready: sounds.ready(620), ability: { storm: sounds.beam(180), feedback: sounds.beam(520) } },
});

export const siphonophore = b.unit({
  name: 'Storm Siphonophore',
  desc: 'Two Torpedo Rays fused into one colony of stinging zooids. Almost all shield; its charged lashes arc through clumps, hardest on bio.',
  tier: 2, mergeFrom: ['torpedo-ray', 'torpedo-ray'],
  supply: 4, hp: 10, shields: 350, armor: 0, speed: 3.9, sight: 9, size: 'large', attributes: ['psionic'],
  weapons: [{
    name: 'Charged Lash', damage: 25, cooldown: 1.25, range: 3, targets: 'both', bonus: { bio: 10 },
    splash: { radius: 1, falloff: 'linear' }, projectile: { speed: 30, look: 'beam' },
  }],
  art: siphonophoreArt,
  sound: { attack: sounds.beam(260), death: sounds.death(300), ready: sounds.song(300) },
});
`;export{e as default};
