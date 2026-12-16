// Bugs buildings: organic chitinous hive structures grown from Grubs on spreading brood ground.
import type { Shape } from '@slopwar/api';
import { b } from './ids.ts';
import { broodEggs, buildingSounds, chitter, hiveMound, pulse, recoil, sway } from './art.ts';

const spine = (x: number, y: number, deg: number, part = 'spines'): Shape =>
  ({ part, shape: 'ellipse', x, y, rx: 0.3, ry: 0.09, rotate: deg, fill: '#d99a32', stroke: '#1c1220', width: 0.03 });

export const hiveHeart = b.building({
  name: 'Hive Heart',
  desc: 'The pulsing brood center of the swarm. Lays eggs that hatch into any unlocked bug and spreads brood ground.',
  role: 'townhall', footprint: 'large', hp: 1500, armor: 1, spread: 10, trains: ['grub'],
  art: {
    scale: 0.68,
    parts: hiveMound(1.45, [...broodEggs(-0.25, 0.15, 1.3), ...broodEggs(0.4, -0.3, 1)]),
    anim: { idle: [sway('eggs', 2.4, 6), pulse('core', 2.6, 1.05)] },
  },
  sound: buildingSounds(1400),
});

export const broodLair = b.building({
  name: 'Brood Lair',
  desc: 'A hardened second-stage chitin hive. Unlocks tier 2.',
  role: 'tech', techLevel: 2, upgradeOf: 'hive-heart', footprint: 'large', hp: 2000, armor: 1, spread: 12,
  art: {
    scale: 0.66,
    parts: hiveMound(1.5, [
      { part: 'rim', shape: 'circle', x: 0, y: 0, r: 1.15, stroke: '#5a3d61', width: 0.1 },
      ...broodEggs(-0.25, 0.15, 1.3), ...broodEggs(0.4, -0.3, 1.1),
      spine(0.95, 0.7, 38), spine(-0.95, -0.7, 38), spine(0.95, -0.7, -38), spine(-0.95, 0.7, -38),
    ]),
    anim: { idle: [sway('eggs', 2.2, 6), pulse('core', 2.6, 1.06)] },
  },
  sound: buildingSounds(1200),
});

export const queenHive = b.building({
  name: 'Queen Hive',
  desc: 'A towering monarch citadel of gold-ribbed chitin. Unlocks tier 3.',
  role: 'tech', techLevel: 3, upgradeOf: 'brood-lair', footprint: 'large', hp: 2500, armor: 2, spread: 14,
  art: {
    scale: 0.66,
    parts: hiveMound(1.5, [
      { part: 'rim', shape: 'circle', x: 0, y: 0, r: 1.2, stroke: '#d99a32', width: 0.12 },
      ...broodEggs(-0.3, 0.2, 1.4), ...broodEggs(0.45, -0.35, 1.2),
      { part: 'crown', shape: 'circle', x: 0, y: 0, r: 0.44, fill: '#ffd466', stroke: '#5a3d61', width: 0.05 },
    ]),
    anim: { idle: [sway('eggs', 2.0, 7), pulse('crown', 2.2, 1.12), pulse('core', 2.6, 1.05)] },
  },
  sound: buildingSounds(950),
});

export const larvaPod = b.building({
  name: 'Larva Pod',
  desc: 'A warm brood incubator that sustains more bugs. Provides supply.',
  role: 'supply', footprint: 'small', hp: 400, armor: 0,
  art: {
    scale: 0.9,
    parts: [
      { part: 'pod', shape: 'circle', x: 0, y: 0, r: 1.1, fill: '#342438', stroke: '#1c1220', width: 0.06 },
      { part: 'sac', shape: 'circle', x: 0, y: 0, r: 0.66, fill: 'team', stroke: '#d99a32', width: 0.05 },
      { part: 'glow', shape: 'circle', x: 0, y: 0, r: 0.28, fill: '#ffd466' },
    ],
    anim: { idle: [pulse('sac', 2.0, 1.07), pulse('glow', 1.4, 1.2)] },
  },
  sound: buildingSounds(1800),
});

export const nectarVat = b.building({
  name: 'Nectar Vat',
  desc: 'A chitinous extractor rooted over a gas vent to harvest royal jelly.',
  role: 'gas', footprint: 'medium', hp: 600, armor: 1,
  art: {
    scale: 0.76,
    parts: [
      { part: 'vat', shape: 'circle', x: 0, y: 0, r: 1.3, fill: '#342438', stroke: '#1c1220', width: 0.06 },
      { part: 'jelly', shape: 'circle', x: 0, y: 0, r: 0.52, fill: '#a6f042' },
      { part: 'band', shape: 'circle', x: 0, y: 0, r: 1.05, stroke: 'team', width: 0.08 },
    ],
    anim: { idle: [pulse('jelly', 1.5, 1.2)] },
  },
  sound: buildingSounds(1500),
});

export const mantidDen = b.building({
  name: 'Mantid Den',
  desc: 'A spawning pool of amber slime. Unlocks Scythe Mantids.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1,
  art: {
    scale: 0.76,
    parts: hiveMound(1.3, [
      { part: 'pool', shape: 'ellipse', x: 0, y: 0, rx: 0.72, ry: 0.56, fill: '#a6f042', stroke: '#342438', width: 0.05 },
      { part: 'ripples', shape: 'circle', x: 0.15, y: -0.1, r: 0.24, stroke: '#dcff80', width: 0.04 },
    ]),
    anim: { idle: [pulse('pool', 1.8, 1.08), pulse('ripples', 1.2, 1.3)] },
  },
  sound: { ready: chitter(2200), death: buildingSounds(1800).death! },
});

export const acidNest = b.building({
  name: 'Acid Nest',
  desc: 'A pressurized venom sac hive. Lets Mantids morph into Bombardier Beetles.',
  role: 'production', footprint: 'small', hp: 600, armor: 1, requires: ['mantid-den'],
  art: {
    scale: 0.86,
    parts: [
      { part: 'nest', shape: 'circle', x: 0, y: 0, r: 1.15, fill: '#342438', stroke: '#1c1220', width: 0.06 },
      { part: 'dome', shape: 'circle', x: 0, y: 0, r: 0.72, fill: 'team-dark' },
      { part: 'sacs', shape: 'circle', x: 0.34, y: 0.34, r: 0.24, fill: '#a6f042' },
      { part: 'sacs', shape: 'circle', x: -0.34, y: -0.34, r: 0.24, fill: '#a6f042' },
    ],
    anim: { idle: [pulse('sacs', 1.1, 1.22)] },
  },
  sound: buildingSounds(900),
});

export const termiteMound = b.building({
  name: 'Termite Mound',
  desc: 'A ridged spire of hardened clay. Unlocks Acid Termites, and at tier 2 Armored Scarabs and Lantern Fireflies.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1,
  art: {
    scale: 0.76,
    parts: hiveMound(1.3, [
      { part: 'vents', shape: 'circle', x: 0.42, y: 0.42, r: 0.22, fill: '#1c1220', stroke: '#d99a32', width: 0.04 },
      { part: 'vents', shape: 'circle', x: -0.42, y: -0.35, r: 0.22, fill: '#1c1220', stroke: '#d99a32', width: 0.04 },
      { part: 'vents', shape: 'circle', x: 0.32, y: -0.45, r: 0.18, fill: '#1c1220', stroke: '#d99a32', width: 0.04 },
    ]),
    anim: { idle: [pulse('vents', 1.8, 1.1)] },
  },
  sound: buildingSounds(1300),
});

export const sandPit = b.building({
  name: 'Antlion Pit',
  desc: 'A funnelled ambush crater lined with chitin spines. Unlocks Burrowing Antlions.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1, requires: ['brood-lair'],
  art: {
    scale: 0.74,
    parts: [
      { part: 'crater', shape: 'circle', x: 0, y: 0, r: 1.35, fill: '#523b2a', stroke: 'team', width: 0.08 },
      { part: 'crater', shape: 'circle', x: 0, y: 0, r: 0.85, fill: '#332218' },
      { part: 'jaws', shape: 'poly', points: [[-0.5, 0.25], [0.5, 0.55], [0.1, 0], [0.5, -0.55], [-0.5, -0.25]], fill: '#d99a32' },
    ],
    anim: { idle: [pulse('jaws', 1.6, 1.12)] },
  },
  sound: buildingSounds(800),
});

export const resinChamber = b.building({
  name: 'Resin Chamber',
  desc: 'A humming amber cocoon. Unlocks Brood Cicadas and researches Parasitic Web.',
  role: 'research', footprint: 'medium', hp: 900, armor: 1, requires: ['brood-lair'],
  art: {
    scale: 0.76,
    parts: hiveMound(1.3, [
      { part: 'amber', shape: 'circle', x: 0, y: 0, r: 0.58, fill: '#d99a32', stroke: '#ffd466', width: 0.06 },
      { part: 'amber', shape: 'circle', x: 0, y: 0, r: 0.24, fill: '#dcff80' },
    ]),
    anim: { idle: [pulse('amber', 2.0, 1.14)] },
  },
  sound: buildingSounds(720),
});

export const waspSpire = b.building({
  name: 'Wasp Spire',
  desc: 'A hexagonal paper-wasp tower. Unlocks Glaive Wasps and Balloon Beetles; at tier 3, Wasps morph into Dread Dragonflies.',
  role: 'production', footprint: 'medium', hp: 1100, armor: 1, requires: ['brood-lair'],
  art: {
    scale: 0.8,
    parts: [
      ...hiveMound(1.25),
      spine(0.85, 0.55, 32, 'cells'), spine(-0.85, -0.55, 32, 'cells'),
      spine(0.85, -0.55, -32, 'cells'), spine(-0.85, 0.55, -32, 'cells'),
    ],
    anim: { idle: [sway('cells', 2.2, 8)] },
  },
  sound: buildingSounds(1150),
});

export const beetleCavern = b.building({
  name: 'Beetle Cavern',
  desc: 'A vast ribbed carapace vault. Unlocks Goliath Rhino Beetles.',
  role: 'production', footprint: 'large', hp: 1600, armor: 2, requires: ['queen-hive'],
  art: {
    scale: 0.68,
    parts: [
      { part: 'vault', shape: 'circle', x: 0, y: 0, r: 1.45, fill: '#342438', stroke: 'team', width: 0.1 },
      { part: 'vault', shape: 'circle', x: 0, y: 0, r: 0.95, stroke: '#d99a32', width: 0.08 },
      { part: 'horn', shape: 'poly', points: [[-0.3, 0.35], [0.85, 0], [-0.3, -0.35]], fill: '#ffd466' },
    ],
    anim: { idle: [pulse('horn', 2.2, 1.09)] },
  },
  sound: buildingSounds(550),
});

export const royalCocoon = b.building({
  name: 'Royal Cocoon',
  desc: 'A gilded silk shrine where a single Sovereign Hive Moth may hatch.',
  role: 'production', footprint: 'large', hp: 1800, armor: 2, requires: ['queen-hive'],
  art: {
    scale: 0.66,
    parts: [
      { part: 'silk', shape: 'poly', points: [[0, 1.5], [0.55, 0.55], [1.5, 0], [0.55, -0.55], [0, -1.5], [-0.55, -0.55], [-1.5, 0], [-0.55, 0.55]], fill: '#5a3d61', stroke: '#1c1220', width: 0.06 },
      { part: 'core', shape: 'circle', x: 0, y: 0, r: 0.65, fill: 'team', stroke: '#ffd466', width: 0.08 },
      { part: 'gem', shape: 'circle', x: 0, y: 0, r: 0.28, fill: '#ffd466' },
    ],
    anim: { idle: [pulse('gem', 2.0, 1.15), sway('silk', 4, 5)] },
  },
  sound: buildingSounds(500),
});

export const spikeStalk = b.building({
  name: 'Spike Stalk',
  desc: 'A rooted chitin tendril that impales ground attackers from afar.',
  role: 'defense', footprint: 'small', hp: 400, armor: 1, requires: ['mantid-den'],
  weapons: [{ name: 'Impaler Tendril', damage: 16, cooldown: 1.2, range: 7, targets: 'ground', bonus: { armored: 6 }, projectile: { speed: 15, look: 'spike' } }],
  art: {
    scale: 0.86,
    parts: [
      { part: 'body', shape: 'circle', x: 0, y: 0, r: 1.05, fill: '#342438', stroke: '#1c1220', width: 0.06 },
      { part: 'spike', shape: 'poly', points: [[-0.2, 0.3], [1.15, 0], [-0.2, -0.3]], fill: 'team', stroke: '#d99a32', width: 0.05 },
    ],
    anim: { idle: [pulse('body', 2.2, 1.04)], attack: [recoil('spike', 0.4, -0.22)] },
  },
  sound: { attack: chitter(1400), ...buildingSounds(1000) },
});

export const venomChimney = b.building({
  name: 'Venom Chimney',
  desc: 'A bulbous hive launcher that detects cloaked foes and blasts air attackers with acid spores.',
  role: 'defense', footprint: 'small', hp: 400, armor: 0, detector: true, requires: ['mantid-den'],
  weapons: [{ name: 'Acid Spores', damage: 9, hits: 2, cooldown: 1.0, range: 7, targets: 'air', bonus: { light: 4 }, projectile: { speed: 18, look: 'spit' } }],
  art: {
    parts: [
      { part: 'base', shape: 'circle', x: 0, y: 0, r: 1.0, fill: '#342438', stroke: '#1c1220', width: 0.06 },
      { part: 'sac', shape: 'circle', x: 0, y: 0, r: 0.68, fill: '#a6f042', stroke: 'team', width: 0.08 },
      { part: 'core', shape: 'circle', x: 0, y: 0, r: 0.3, fill: 'team-dark' },
    ],
    anim: { idle: [pulse('sac', 2.0, 1.08)], attack: [pulse('sac', 0.3, 1.2), recoil('core', 0.3, -0.1)] },
  },
  sound: { attack: chitter(2000), ...buildingSounds(1800) },
});
