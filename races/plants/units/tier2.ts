// Tier 2 (Great Root): carnivorous, fungal and vine specialists.
// Acid Pitchers melt armies with corrosive ground zones; Strangler Vines yank targets or
// burrow to pierce whole lines; Mandrakes raise thorn walls and unleash sonic shrieks;
// Thistlewings ricochet razor-seeds on the move; Lotus Airships ferry & mend; Glowcaps detect.
import { cone, damage, mode, reveal, sequence, status, wall, zone } from '@slopwars/api';
import { b } from '../ids.ts';
import {
  chime, glowcapArt, hiss, lotusPodArt, mandrakeArt, pitcherArt, pop, rustle, shriek, snap,
  stranglerArt, stranglerRootedArt, thistlewingArt, voice, witherDeath,
} from '../art.ts';

export const pitcher = b.unit({
  name: 'Acid Pitcher',
  desc: 'A slithering Nepenthes jug that lobs corrosive acid globs and floods choke points with bubbling digestive pools.',
  tier: 2, requires: ['bog-pit'],
  supply: 2, hp: 185, armor: 1, speed: 2.7, sight: 10, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{
    name: 'Acid Lob', damage: 15, cooldown: 1.7, range: 6.5, targets: 'ground',
    bonus: { armored: 8, structure: 10 }, splash: { radius: 0.9, falloff: 'linear' },
    projectile: { speed: 11, look: 'spit' },
  }],
  abilities: {
    pool: b.ability({
      name: 'Digestive Pool', desc: 'Spits a persistent pool of sizzling acid that damages enemies standing in it for 5 seconds.',
      target: 'point', range: 7, cooldown: 22,
      effect: zone(2.0, 5, 'enemies', damage(7), 0.5),
    }),
  },
  art: pitcherArt,
  sound: voice(hiss(1200), witherDeath(750), pop(340), { pool: hiss(900) }),
});

export const strangler = b.unit({
  name: 'Strangler Vine',
  desc: 'A coiled vine-serpent whose barbed lashes slow fleeing prey, or roots unseen in the moss to slice straight through whole enemy lines.',
  tier: 2, requires: ['thorn-patch', 'great-root'],
  supply: 2, hp: 170, armor: 0, speed: 3.3, sight: 10, size: 'medium', attributes: ['light', 'bio'],
  weapons: [{ name: 'Thorn Lash', damage: 13, cooldown: 1.25, range: 2.2, targets: 'ground', onHit: { status: { speed: -0.35 }, duration: 2 } }],
  modes: {
    rooted: {
      name: 'Rooted', switchTime: 1.4, speed: 0, hidden: true,
      weapons: [{ name: 'Piercing Whip', damage: 22, cooldown: 1.6, range: 5.5, targets: 'ground', line: { width: 0.65 }, bonus: { light: 6 } }],
      art: stranglerRootedArt,
    },
    uprooted: { name: 'Uprooted', switchTime: 1 },
  },
  abilities: {
    root: b.ability({ name: 'Take Root', desc: 'Coil unseen into the moss: hidden, stationary, and whipping straight through enemy lines.', target: 'self', effect: mode('rooted') }),
    uproot: b.ability({ name: 'Uproot', desc: 'Uncoil from the moss and slither again.', target: 'self', effect: mode('uprooted') }),
  },
  art: stranglerArt,
  sound: voice(snap(1150), witherDeath(700), rustle(950), {
    root: [{ wave: 'noise', duration: 0.45, gain: 0.2, filter: { type: 'lowpass', freq: 650 } }],
    uproot: [{ wave: 'noise', duration: 0.3, gain: 0.25, filter: { type: 'bandpass', freq: 900 } }],
  }),
});

export const mandrake = b.unit({
  name: 'Screaming Mandrake',
  desc: 'A gnarled root-mage. Raises impassable walls of living briars to trap armies and unleashes a wailing sonic shriek.',
  tier: 2, requires: ['bloom-glade'],
  supply: 2, hp: 110, armor: 0, speed: 3.0, sight: 11, size: 'medium', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Root Scratch', damage: 6, cooldown: 1.5, range: 1, targets: 'ground' }],
  abilities: {
    briarWall: b.ability({
      name: 'Bramble Wall', desc: 'Erupts a dense wall of impassable thorns for 8 seconds, splitting enemy armies.',
      target: 'point', range: 8, energy: 60,
      effect: wall(1.4, 7),
    }),
    wail: b.ability({
      name: 'Mandrake Wail', desc: 'A piercing cone of sonic agony that hurts and slows enemies ahead.', research: 'shriek-bloom',
      target: 'point', range: 6, energy: 80,
      effect: cone(5.0, 60, 'enemies', sequence(damage(16), status({ speed: -0.4, attackSpeed: -0.2 }, 3.5))),
    }),
  },
  art: mandrakeArt,
  sound: voice(shriek(850), shriek(520), chime(680), { briarWall: rustle(900), wail: shriek(1200) }),
});

export const thistlewing = b.unit({
  name: 'Thistlewing',
  desc: 'A swift maple-seed glider that fires bouncing razor-seeds while moving without stopping to turn.',
  tier: 2, requires: ['wind-canopy'],
  supply: 2, hp: 150, armor: 0, speed: 4.4, sight: 11, size: 'medium', air: true, attributes: ['light', 'bio'],
  weapons: [{
    name: 'Ricochet Seed', damage: 9, cooldown: 1.4, range: 3.5, targets: 'both',
    bounce: { count: 2, range: 3.2, decay: 0.65 }, fireWhileMoving: true,
    projectile: { speed: 17, look: 'spike' },
  }],
  abilities: {
    tailwind: b.ability({
      name: 'Tailwind Burst', desc: 'Catches a sharp updraft: +40 % flight speed for 4 seconds.',
      target: 'self', cooldown: 18,
      effect: status({ speed: 0.4 }, 4),
    }),
  },
  art: thistlewingArt,
  sound: voice(snap(2100), witherDeath(1600), rustle(2400), { tailwind: [{ wave: 'noise', duration: 0.4, gain: 0.28, filter: { type: 'bandpass', freq: 1800 } }] }),
});

export const lotusPod = b.unit({
  name: 'Lotus Airship',
  desc: 'A buoyant waterlily dirigible that ferries eight slots of ground plants and drifts soothing healing pollen over nearby allies.',
  tier: 2, requires: ['wind-canopy'],
  supply: 2, hp: 210, armor: 1, speed: 2.9, sight: 10, size: 'large', air: true, attributes: ['armored', 'bio'],
  cargo: 8, gas: 'low',
  aura: { radius: 4, affects: 'allies', status: { hot: 4 }, only: { attributes: ['bio'] } },
  art: lotusPodArt,
  sound: voice(pop(300), witherDeath(500), chime(440)),
});

export const glowcap = b.unit({
  name: 'Lantern Glowcap',
  desc: 'A bioluminescent floating mushroom that reveals cloaked foes and showers wide areas in glowing spores.',
  tier: 2, requires: ['thorn-patch', 'great-root'],
  supply: 1, hp: 120, armor: 1, speed: 3.8, sight: 12, size: 'small', air: true, attributes: ['bio'],
  detector: true, gas: 'low',
  abilities: {
    flare: b.ability({ name: 'Spore Glow', desc: 'Lights up a wide area with drifting luminescent spores.', target: 'point', range: 12, cooldown: 30, effect: reveal(10, 12) }),
  },
  art: glowcapArt,
  sound: voice(chime(900), witherDeath(900), chime(1100), { flare: chime(1350) }),
});

