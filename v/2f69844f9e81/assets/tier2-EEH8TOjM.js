const e=`// Tier 2 (Brood Lair): swarm specialists.
// Scarabs dissolve armor with acid bile; Antlions burrow to fire piercing spine lines;
// Cicadas web and root armies; Wasps bounce stingers while flying; June-bugs ferry; Fireflies detect.
import { area, damage, mode, reveal, sequence, status, zone } from '@slopwar/api';
import { b } from '../ids.ts';
import {
  antlionArt, antlionBurrowedArt, buzz, chitter, cicadaArt, cricketArt, fireflyArt, hiss, juneBugArt,
  locustArt, pop, scarabArt, squishDeath, thud, voice, waspArt,
} from '../art.ts';

export const scarab = b.unit({
  name: 'Armored Scarab',
  desc: 'A thick-plated beetle that lobs corrosive bile and floods the battlefield with sizzling acid pools.',
  tier: 2, requires: ['termite-mound', 'brood-lair'],
  supply: 2, hp: 205, armor: 2, speed: 3.0, sight: 9, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{
    name: 'Corrosive Bile', damage: 16, cooldown: 1.5, range: 5, targets: 'ground',
    bonus: { armored: 8, structure: 10 }, projectile: { speed: 13, look: 'spit' },
  }],
  abilities: {
    bile: b.ability({
      name: 'Acid Pool', desc: 'Belches a corrosive puddle that melts enemies standing in it for 5 seconds.',
      target: 'point', range: 6.5, cooldown: 22,
      effect: zone(2.0, 5, 'enemies', damage(7), 0.5),
    }),
  },
  art: scarabArt,
  sound: voice(hiss(1100), squishDeath(700), thud(200), { bile: hiss(850) }),
});

export const antlion = b.unit({
  name: 'Burrowing Antlion',
  desc: 'Scuttles into position, then burrows unseen beneath the chitin to launch piercing spine lines through entire enemy columns.',
  tier: 2, requires: ['sand-pit'],
  supply: 2, hp: 175, armor: 1, speed: 3.2, sight: 10, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Mandible Bite', damage: 12, cooldown: 1.3, range: 1, targets: 'ground' }],
  modes: {
    burrowed: {
      name: 'Burrowed', switchTime: 1.4, speed: 0, hidden: true,
      weapons: [{ name: 'Chitin Spikes', damage: 22, cooldown: 1.6, range: 5.5, targets: 'ground', line: { width: 0.7 }, bonus: { light: 6 } }],
      art: antlionBurrowedArt,
    },
    surfaced: { name: 'Surfaced', switchTime: 1 },
  },
  abilities: {
    burrow: b.ability({ name: 'Burrow', desc: 'Dig unseen beneath the ground: hidden, rooted, and piercing whole columns.', target: 'self', effect: mode('burrowed') }),
    unburrow: b.ability({ name: 'Unburrow', desc: 'Erupt from the ground and move again.', target: 'self', effect: mode('surfaced') }),
  },
  art: antlionArt,
  sound: voice(chitter(900), squishDeath(650), chitter(750), {
    burrow: [{ wave: 'noise', duration: 0.45, gain: 0.25, filter: { type: 'lowpass', freq: 600 } }],
    unburrow: [{ wave: 'noise', duration: 0.3, gain: 0.25, filter: { type: 'bandpass', freq: 900 } }],
  }),
});

export const cicada = b.unit({
  name: 'Brood Cicada',
  desc: 'A psionic hive caster. Drapes enemy armies in slowing resin and roots clumps in parasitic webbing.',
  tier: 2, requires: ['resin-chamber'],
  supply: 2, hp: 145, armor: 0, speed: 3.0, sight: 11, size: 'medium', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Proboscis Sting', damage: 7, cooldown: 1.5, range: 1, targets: 'ground' }],
  abilities: {
    miasma: b.ability({
      name: 'Miasma Cloud', desc: 'Chokes an area with hive fumes: enemies slow to half speed and attack slower.',
      target: 'point', range: 8, energy: 75,
      effect: area(2.5, 'enemies', status({ speed: -0.5, attackSpeed: -0.2 }, 3.5)),
    }),
    web: b.ability({
      name: 'Parasitic Web', desc: 'Pins enemies in sticky resinous silk, rooting and burning them.', research: 'parasitic-web',
      target: 'point', range: 7.5, energy: 90,
      effect: area(1.8, 'enemies', sequence(damage(16), status({ root: true }, 3))),
    }),
  },
  art: cicadaArt,
  sound: voice(buzz(620), squishDeath(800), buzz(740), { miasma: hiss(1500), web: buzz(460) }),
});

export const wasp = b.unit({
  name: 'Glaive Wasp',
  desc: 'A fast stinging raider that fires bouncing stinger-glaives while flying without stopping to turn.',
  tier: 2, requires: ['wasp-spire'],
  supply: 2, hp: 150, armor: 0, speed: 4.5, sight: 11, size: 'medium', air: true, attributes: ['light', 'bio'],
  weapons: [{
    name: 'Glaive Stinger', damage: 9, cooldown: 1.4, range: 3.5, targets: 'both',
    bounce: { count: 2, range: 3.2, decay: 0.65 }, fireWhileMoving: true,
    projectile: { speed: 17, look: 'spike' },
  }],
  abilities: {
    dart: b.ability({
      name: 'Wing Dart', desc: 'Surges forward at +40 % speed for 4 seconds.',
      target: 'self', cooldown: 18,
      effect: status({ speed: 0.4 }, 4),
    }),
  },
  art: waspArt,
  sound: voice(buzz(950), squishDeath(1400), buzz(1150), { dart: buzz(1400) }),
});

export const juneBug = b.unit({
  name: 'Balloon Beetle',
  desc: 'A wide-winged hive ferry that carries eight slots of ground bugs over cliffs and water.',
  tier: 2, requires: ['wasp-spire'],
  supply: 1, hp: 200, armor: 1, speed: 2.8, sight: 9, size: 'large', air: true, attributes: ['armored', 'bio'],
  cargo: 8, gas: 'low',
  art: juneBugArt,
  sound: voice(buzz(280), squishDeath(450), buzz(320)),
});

export const firefly = b.unit({
  name: 'Lantern Firefly',
  desc: 'A glowing night-beetle that spots cloaked enemies and flares bright pheromones over wide areas.',
  tier: 2, requires: ['termite-mound', 'brood-lair'],
  supply: 1, hp: 120, armor: 1, speed: 3.8, sight: 12, size: 'small', air: true, attributes: ['bio'],
  detector: true, gas: 'low',
  abilities: {
    flare: b.ability({ name: 'Lantern Flare', desc: 'Illuminates a wide area for 12 seconds.', target: 'point', range: 12, cooldown: 30, effect: reveal(10, 12) }),
  },
  art: fireflyArt,
  sound: voice(chitter(1200), squishDeath(900), pop(520), { flare: pop(720) }),
});

export const cricket = b.unit({
  name: 'Swarm Cricket',
  desc: 'A brood cricket bloated with eggs. It never fights itself: every so often its sac bursts and two Locusts hop out to fight for 18 seconds.',
  tier: 2, requires: ['resin-chamber'],
  supply: 3, hp: 160, armor: 1, speed: 3.15, sight: 10, size: 'medium', attributes: ['armored', 'bio'],
  abilities: {
    locusts: b.ability({
      name: 'Release Locusts', desc: 'Two Locusts hatch and fight for 18 seconds.',
      target: 'self', cooldown: 43, autocast: true, effect: b.summon('locust', 2, 18),
    }),
  },
  art: cricketArt,
  sound: voice(chitter(520), squishDeath(420), chitter(600), { locusts: pop(700) }),
});

export const locust = b.unit({
  name: 'Locust',
  desc: 'A short-lived acid-spitting hopper released by a Swarm Cricket.',
  tier: 1,
  supply: 0.5, hp: 50, armor: 0, speed: 3.6, sight: 6, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Acid Spit', damage: 10, cooldown: 0.6, range: 3, targets: 'ground', projectile: { speed: 14, look: 'spit' } }],
  art: locustArt,
  sound: voice(hiss(1800), squishDeath(900), chitter(1400)),
});
`;export{e as default};
