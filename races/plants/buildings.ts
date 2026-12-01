// Plants buildings: living roots, canopies and spore mounds that grow on spreading moss.
// In an eggs race only the Heartroot sprouts pods; every other structure is an unlock (listed
// in units' `requires`), a tech level, research, or a defense.
import type { Shape } from '@slopwars/api';
import { b } from './ids.ts';
import { buildingSounds, chime, pods, pulse, recoil, rootBed, rustle, sway } from './art.ts';

const leaf = (x: number, y: number, deg: number, part = 'foliage'): Shape =>
  ({ part, shape: 'ellipse', x, y, rx: 0.34, ry: 0.14, rotate: deg, fill: '#489a38', stroke: '#1d4218', width: 0.02 });

export const heartroot = b.building({
  name: 'Heartroot',
  desc: 'The living root-heart of the grove. Sprouts seed pods for any unlocked plant and spreads living moss around it.',
  role: 'townhall', footprint: 'large', hp: 1500, armor: 1, spread: 10, trains: ['seedling'],
  art: {
    parts: rootBed(1.45, [...pods(-0.25, 0.15, 1.3), ...pods(0.4, -0.3, 1)]),
    anim: { idle: [sway('pods', 2.6, 6), pulse('heart', 3, 1.04)] },
  },
  sound: buildingSounds(1800),
});

export const greatRoot = b.building({
  name: 'Great Root',
  desc: 'Deepened taproots bursting with sap. Unlocks tier 2.',
  role: 'tech', techLevel: 2, upgradeOf: 'heartroot', footprint: 'large', hp: 2000, armor: 1, spread: 12,
  art: {
    parts: rootBed(1.5, [
      { part: 'rim', shape: 'circle', x: 0, y: 0, r: 1.15, stroke: '#5fa844', width: 0.1 },
      ...pods(-0.25, 0.15, 1.3), ...pods(0.4, -0.3, 1.1),
      leaf(0.95, 0.7, 35), leaf(-0.95, -0.7, 35), leaf(0.95, -0.7, -35), leaf(-0.95, 0.7, -35),
    ]),
    anim: { idle: [sway('pods', 2.4, 6), sway('foliage', 3.2, 5), pulse('heart', 3, 1.05)] },
  },
  sound: buildingSounds(1500),
});

export const elderTree = b.building({
  name: 'Elder Tree',
  desc: 'An ancient golden-crowned mother tree. Unlocks tier 3.',
  role: 'tech', techLevel: 3, upgradeOf: 'great-root', footprint: 'large', hp: 2500, armor: 2, spread: 14,
  art: {
    parts: rootBed(1.5, [
      { part: 'rim', shape: 'circle', x: 0, y: 0, r: 1.2, stroke: '#c8e068', width: 0.12 },
      ...pods(-0.3, 0.2, 1.4), ...pods(0.45, -0.35, 1.2),
      { part: 'crown', shape: 'circle', x: 0, y: 0, r: 0.45, fill: '#f0d040', stroke: '#8a6a10', width: 0.04 },
    ]),
    anim: { idle: [sway('pods', 2.2, 7), pulse('crown', 2.5, 1.1), pulse('heart', 3, 1.05)] },
  },
  sound: { ready: chime(420), death: buildingSounds(1200).death! },
});

export const mossPod = b.building({
  name: 'Moss Pod',
  desc: 'A sunlit nutrient bulb that sustains more plants. Provides supply.',
  role: 'supply', footprint: 'small', hp: 400, armor: 0,
  art: {
    parts: [
      { part: 'pad', shape: 'circle', x: 0, y: 0, r: 1.15, fill: '#3a7a30', stroke: '#1d4218', width: 0.05 },
      { part: 'bulb', shape: 'circle', x: 0, y: 0, r: 0.65, fill: 'team', stroke: 'team-light', width: 0.06 },
      { part: 'glow', shape: 'circle', x: 0, y: 0, r: 0.3, fill: '#d8f880' },
    ],
    anim: { idle: [pulse('bulb', 2.2, 1.07), pulse('glow', 1.6, 1.18)] },
  },
  sound: buildingSounds(2200),
});

export const sapTap = b.building({
  name: 'Sap Tap',
  desc: 'Twining roots sunk deep into a gas vent to draw volatile amber sap.',
  role: 'gas', footprint: 'medium', hp: 600, armor: 1,
  art: {
    parts: [
      { part: 'roots', shape: 'circle', x: 0, y: 0, r: 1.3, fill: '#4f3b26', stroke: '#2c1e10', width: 0.06 },
      { part: 'sap', shape: 'circle', x: 0, y: 0, r: 0.5, fill: '#9de05a' },
      { part: 'band', shape: 'circle', x: 0, y: 0, r: 1.05, stroke: 'team', width: 0.08 },
    ],
    anim: { idle: [pulse('sap', 1.6, 1.2)] },
  },
  sound: buildingSounds(1600),
});

export const brambleBed = b.building({
  name: 'Flytrap Bed',
  desc: 'A snapping thicket of crimson jaws. Unlocks Flytrap Snaplings.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1,
  art: {
    parts: rootBed(1.3, [
      { part: 'maws', shape: 'ellipse', x: -0.35, y: 0.3, rx: 0.32, ry: 0.16, rotate: 35, fill: '#b82542', stroke: '#e4d59c', width: 0.04 },
      { part: 'maws', shape: 'ellipse', x: 0.38, y: -0.28, rx: 0.32, ry: 0.16, rotate: -35, fill: '#b82542', stroke: '#e4d59c', width: 0.04 },
      { part: 'maws', shape: 'ellipse', x: 0.28, y: 0.38, rx: 0.28, ry: 0.14, rotate: 75, fill: '#b82542', stroke: '#e4d59c', width: 0.04 },
    ]),
    anim: { idle: [pulse('maws', 1.4, 1.12)] },
  },
  sound: { ready: rustle(2400), death: buildingSounds(2000).death! },
});

export const sporeMound = b.building({
  name: 'Spore Mound',
  desc: 'A bulbous fungal hillock. Lets Snaplings swell into Spore Puffballs.',
  role: 'production', footprint: 'small', hp: 600, armor: 1, requires: ['bramble-bed'],
  art: {
    parts: [
      { part: 'mound', shape: 'circle', x: 0, y: 0, r: 1.15, fill: '#5a6e32', stroke: '#2c3d14', width: 0.06 },
      { part: 'cap', shape: 'circle', x: 0, y: 0, r: 0.72, fill: 'team-dark' },
      { part: 'sacs', shape: 'circle', x: 0.35, y: 0.35, r: 0.22, fill: '#b8f05a' },
      { part: 'sacs', shape: 'circle', x: -0.35, y: -0.35, r: 0.22, fill: '#b8f05a' },
    ],
    anim: { idle: [pulse('sacs', 1.2, 1.2)] },
  },
  sound: buildingSounds(900),
});

export const thornPatch = b.building({
  name: 'Thorn Patch',
  desc: 'A bristling cactus-and-vine nursery. Unlocks Needler Cacti, and at tier 2 Strangler Vines and Lantern Glowcaps.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1,
  art: {
    parts: rootBed(1.3, [
      { part: 'thorns', shape: 'poly', points: [[0.5, 0.6], [0.9, 0.85], [0.75, 0.35]], fill: '#e4d59c' },
      { part: 'thorns', shape: 'poly', points: [[-0.5, -0.6], [-0.9, -0.85], [-0.75, -0.35]], fill: '#e4d59c' },
      { part: 'thorns', shape: 'poly', points: [[0.5, -0.6], [0.9, -0.85], [0.75, -0.35]], fill: '#e4d59c' },
    ]),
    anim: { idle: [pulse('thorns', 1.8, 1.1)] },
  },
  sound: buildingSounds(1400),
});

export const bogPit = b.building({
  name: 'Acid Bog',
  desc: 'A steaming digestive pit brimming with chartreuse enzymes. Unlocks Acid Pitchers.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1, requires: ['great-root'],
  art: {
    parts: [
      { part: 'pool', shape: 'ellipse', x: 0, y: 0, rx: 1.35, ry: 1.1, fill: '#2c5838', stroke: 'team', width: 0.08 },
      { part: 'vat', shape: 'ellipse', x: 0, y: 0, rx: 0.85, ry: 0.68, fill: { kind: 'radial', x: 0.1, y: 0, r: 0.85, stops: ['#dcff78', '#5aa81c'] }, stroke: '#b82542', width: 0.06 },
      { part: 'bubbles', shape: 'circle', x: -0.3, y: 0.2, r: 0.16, fill: '#f6f5ee' },
      { part: 'bubbles', shape: 'circle', x: 0.32, y: -0.18, r: 0.13, fill: '#f6f5ee' },
    ],
    anim: { idle: [pulse('vat', 1.8, 1.07), pulse('bubbles', 1.1, 1.35)] },
  },
  sound: buildingSounds(750),
});

export const bloomGlade = b.building({
  name: 'Mandrake Hollow',
  desc: 'A whispering ring of spectral roots. Unlocks Screaming Mandrakes and researches Mandrake Wail.',
  role: 'research', footprint: 'medium', hp: 900, armor: 1, requires: ['great-root'],
  art: {
    parts: rootBed(1.3, [
      { part: 'bloom', shape: 'circle', x: 0, y: 0, r: 0.56, fill: '#4e3521', stroke: '#66f0d2', width: 0.07 },
      { part: 'bloom', shape: 'circle', x: 0, y: 0, r: 0.24, fill: '#b8fff0' },
    ]),
    anim: { idle: [pulse('bloom', 2.0, 1.14)] },
  },
  sound: { ready: chime(680), death: buildingSounds(700).death! },
});

export const windCanopy = b.building({
  name: 'Wind Canopy',
  desc: 'Tall swaying fronds that catch the breeze. Unlocks Thistlewings and Lotus Airships; at tier 3, Thistlewings evolve into Dire Snapdragons.',
  role: 'production', footprint: 'medium', hp: 1100, armor: 1, requires: ['great-root'],
  art: {
    parts: [
      ...rootBed(1.2),
      leaf(0.8, 0.5, 30, 'fronds'), leaf(-0.8, -0.5, 30, 'fronds'), leaf(0.8, -0.5, -30, 'fronds'), leaf(-0.8, 0.5, -30, 'fronds'),
    ],
    anim: { idle: [sway('fronds', 2.2, 10)] },
  },
  sound: buildingSounds(1200),
});

export const ancientGrove = b.building({
  name: 'Ancient Grove',
  desc: 'A circle of petrified oak trunks. Unlocks Ironoak Colossi.',
  role: 'production', footprint: 'large', hp: 1600, armor: 2, requires: ['elder-tree'],
  art: {
    parts: [
      { part: 'earth', shape: 'circle', x: 0, y: 0, r: 1.45, fill: '#4f3b26', stroke: 'team', width: 0.1 },
      { part: 'rings', shape: 'circle', x: 0, y: 0, r: 0.95, stroke: '#7a5a3a', width: 0.08 },
      { part: 'canopy', shape: 'circle', x: 0, y: 0, r: 0.55, fill: '#3c7a34' },
    ],
    anim: { idle: [pulse('canopy', 2.4, 1.07)] },
  },
  sound: buildingSounds(550),
});

export const sunCrown = b.building({
  name: 'Sun Crown',
  desc: 'A radiant canopy spire where a single Sovereign Worldbloom may awaken.',
  role: 'production', footprint: 'large', hp: 1800, armor: 2, requires: ['elder-tree'],
  art: {
    parts: [
      { part: 'petals', shape: 'poly', points: [[0, 1.5], [0.5, 0.5], [1.5, 0], [0.5, -0.5], [0, -1.5], [-0.5, -0.5], [-1.5, 0], [-0.5, 0.5]], fill: '#3c7a34', stroke: '#1d4218', width: 0.06 },
      { part: 'core', shape: 'circle', x: 0, y: 0, r: 0.62, fill: 'team', stroke: '#f8e058', width: 0.08 },
      { part: 'sun', shape: 'circle', x: 0, y: 0, r: 0.28, fill: '#fff4a0' },
    ],
    anim: { idle: [pulse('sun', 2, 1.15), sway('petals', 4, 5)] },
  },
  sound: { ready: chime(520), death: buildingSounds(500).death! },
});

export const spineCactus = b.building({
  name: 'Spine Cactus',
  desc: 'A stout barbed cactus rooted in the moss. Launches heavy spines at ground attackers.',
  role: 'defense', footprint: 'small', hp: 400, armor: 1, requires: ['bramble-bed'],
  weapons: [{ name: 'Cactus Spine', damage: 16, cooldown: 1.2, range: 7, targets: 'ground', bonus: { armored: 6 }, projectile: { speed: 15, look: 'spike' } }],
  art: {
    parts: [
      { part: 'body', shape: 'circle', x: 0, y: 0, r: 1.05, fill: '#3f7a32', stroke: '#204518', width: 0.06 },
      { part: 'mouth', shape: 'circle', x: 0.25, y: 0, r: 0.36, fill: 'team', stroke: '#204518', width: 0.04 },
    ],
    anim: { idle: [pulse('body', 2.2, 1.04)], attack: [recoil('mouth', 0.4, -0.2)] },
  },
  sound: { attack: [{ wave: 'noise', duration: 0.1, gain: 0.35, filter: { type: 'highpass', freq: 2400 } }], ...buildingSounds(1000) },
});

export const burrStalk = b.building({
  name: 'Burr Stalk',
  desc: 'A towering thistle turret that volleys barbed burrs at anything in the sky.',
  role: 'defense', footprint: 'small', hp: 400, armor: 0, requires: ['bramble-bed'],
  weapons: [{ name: 'Burr Volley', damage: 9, hits: 2, cooldown: 1.0, range: 7, targets: 'air', bonus: { light: 4 }, projectile: { speed: 18, look: 'spike' } }],
  art: {
    parts: [
      { part: 'base', shape: 'circle', x: 0, y: 0, r: 1.0, fill: '#4f3b26', stroke: '#2c1e10', width: 0.06 },
      { part: 'burrs', shape: 'circle', x: 0, y: 0, r: 0.72, fill: 'team-light', stroke: '#2d6828', width: 0.06 },
      { part: 'core', shape: 'circle', x: 0, y: 0, r: 0.34, fill: 'team' },
    ],
    anim: { idle: [sway('burrs', 3, 6)], attack: [pulse('burrs', 0.3, 1.14), recoil('core', 0.3, -0.1)] },
  },
  sound: { attack: [{ wave: 'noise', duration: 0.14, gain: 0.3, filter: { type: 'bandpass', freq: 2800 } }], ...buildingSounds(2000) },
});
