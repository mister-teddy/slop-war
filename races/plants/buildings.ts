// Plants vs. Zombies buildings: Sunflowers spread the green Lawn across the map,
// greenhouses train potted units, and a full defensive suite (Gatling Pea, Tall-nut Bunker,
// Cactus Anti-Air, Spikeweed Traps, and flaming Torchwood Aura) fortifies every inch!
import type { Shape } from '@slopwars/api';
import { b } from './ids.ts';
import { buildingSounds, chompSound, peaPlop, pulse, recoil, sunny, sway } from './art.ts';

const r2 = (v: number) => Math.round(v * 100) / 100;

export const conservatory = b.building({
  name: 'Garden Conservatory',
  desc: 'The sunlit greenhouse heart of the lawn. Trains Mini Sunflowers and spreads lush green lawn around it.',
  role: 'townhall', footprint: 'large', hp: 1500, armor: 1, spread: 11, trains: ['sun-sprout'],
  art: {
    parts: [
      { part: 'base', shape: 'rect', x: -1.4, y: -1.4, w: 2.8, h: 2.8, round: 0.25, fill: '#3b9636', stroke: '#1d591b', width: 0.08 },
      { part: 'glass', shape: 'rect', x: -1.05, y: -1.05, w: 2.1, h: 2.1, round: 0.2, fill: { kind: 'radial', x: 0, y: 0, r: 1.2, stops: ['#e6ffcf', '#7dd8a0'] }, stroke: 'team', width: 0.1 },
      { part: 'ribs', shape: 'line', from: [-1.05, 0], to: [1.05, 0], stroke: '#ffffffaa', width: 0.07 },
      { part: 'ribs', shape: 'line', from: [0, -1.05], to: [0, 1.05], stroke: '#ffffffaa', width: 0.07 },
      { part: 'sun', shape: 'circle', x: 0, y: 0, r: 0.42, fill: '#ffd838', stroke: '#ff9e1c', width: 0.06 },
    ],
    anim: { idle: [pulse('sun', 2.4, 1.1)] },
  },
  sound: buildingSounds(520),
});

export const glasshouse = b.building({
  name: 'Grand Glasshouse',
  desc: 'A gleaming sun-drenched conservatory. Unlocks tier 2 and spreads wider lawn.',
  role: 'tech', techLevel: 2, upgradeOf: 'conservatory', footprint: 'large', hp: 2000, armor: 1, spread: 13,
  art: {
    parts: [
      { part: 'base', shape: 'circle', x: 0, y: 0, r: 1.48, fill: '#3b9636', stroke: '#1d591b', width: 0.08 },
      { part: 'glass', shape: 'circle', x: 0, y: 0, r: 1.18, fill: { kind: 'radial', x: 0, y: 0, r: 1.18, stops: ['#ffffff', '#8ee6b0'] }, stroke: 'team', width: 0.12 },
      { part: 'sun', shape: 'circle', x: 0, y: 0, r: 0.52, fill: '#ffd838', stroke: '#ff9e1c', width: 0.08 },
    ],
    anim: { idle: [pulse('sun', 2.2, 1.12)] },
  },
  sound: buildingSounds(620),
});

export const botanicalDome = b.building({
  name: 'Botanical Dome',
  desc: 'A radiant crystal dome brimming with Plant Food energy. Unlocks tier 3.',
  role: 'tech', techLevel: 3, upgradeOf: 'glasshouse', footprint: 'large', hp: 2500, armor: 2, spread: 14,
  art: {
    parts: [
      { part: 'base', shape: 'circle', x: 0, y: 0, r: 1.5, fill: '#2c7a2a', stroke: '#ffd838', width: 0.1 },
      { part: 'dome', shape: 'circle', x: 0, y: 0, r: 1.2, fill: { kind: 'radial', x: 0, y: 0, r: 1.2, stops: ['#fff6a8', '#52e078'] }, stroke: 'team', width: 0.12 },
      { part: 'crown', shape: 'poly', points: [[0, 0.72], [0.22, 0.22], [0.72, 0], [0.22, -0.22], [0, -0.72], [-0.22, -0.22], [-0.72, 0], [-0.22, 0.22]], fill: '#ffd838', stroke: '#ffffff', width: 0.04 },
    ],
    anim: { idle: [pulse('crown', 2.0, 1.15)] },
  },
  sound: buildingSounds(740),
});

export const sunflower = b.building({
  name: 'Sunflower',
  desc: 'Classic PvZ Sunflower! Provides supply AND spreads lush green lawn outward so you can plant defenses forward.',
  role: 'supply', footprint: 'small', hp: 400, armor: 0, spread: 6,
  art: {
    parts: [
      { part: 'leaves', shape: 'circle', x: 0, y: 0, r: 1.15, fill: '#3b9636', stroke: 'team', width: 0.08 },
      ...Array.from({ length: 12 }, (_, i): Shape => {
        const a = (i / 12) * Math.PI * 2;
        return {
          part: 'petals', shape: 'ellipse',
          x: r2(Math.cos(a) * 0.75), y: r2(Math.sin(a) * 0.75),
          rx: 0.36, ry: 0.16, rotate: Math.round((a * 180) / Math.PI),
          fill: i % 2 === 0 ? '#ffd838' : '#ffb020', stroke: '#9c5c0c', width: 0.03,
        };
      }),
      { part: 'face', shape: 'circle', x: 0, y: 0, r: 0.55, fill: '#7a451c', stroke: '#4a2408', width: 0.05 },
      { part: 'face', shape: 'circle', x: -0.18, y: -0.12, r: 0.1, fill: '#ffffff' },
      { part: 'face', shape: 'circle', x: 0.18, y: -0.12, r: 0.1, fill: '#ffffff' },
      { part: 'face', shape: 'circle', x: -0.16, y: -0.12, r: 0.05, fill: '#141418' },
      { part: 'face', shape: 'circle', x: 0.2, y: -0.12, r: 0.05, fill: '#141418' },
      { part: 'face', shape: 'curve', start: [-0.2, 0.14], segments: [{ cp1: [0, 0.32], to: [0.2, 0.14] }], stroke: '#141418', width: 0.05 },
    ],
    anim: { idle: [sway('petals', 2.2, 9), pulse('face', 2.2, 1.05)] },
  },
  sound: buildingSounds(680),
});

export const sunWell = b.building({
  name: 'Twin Sun-Collector',
  desc: 'A gleaming solar vat tapped over a gas vent to distill golden Plant Food gas.',
  role: 'gas', footprint: 'medium', hp: 600, armor: 1,
  art: {
    parts: [
      { part: 'vat', shape: 'circle', x: 0, y: 0, r: 1.3, fill: '#c96b3b', stroke: '#7a3b1a', width: 0.07 },
      { part: 'sun', shape: 'circle', x: 0, y: 0, r: 0.72, fill: { kind: 'radial', x: 0, y: 0, r: 0.72, stops: ['#fff8a0', '#ffaa1c'] }, stroke: 'team', width: 0.1 },
    ],
    anim: { idle: [pulse('sun', 1.6, 1.15)] },
  },
  sound: buildingSounds(600),
});

export const seedbed = b.building({
  name: 'Garden Seedbed',
  desc: 'Rows of terracotta flower pots. Trains Peashooters, Snow Peas, Cherry Bombs, and Chompers.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1,
  trains: ['peashooter', 'snow-pea', 'cherry-bomb', 'chomper'],
  art: {
    parts: [
      { part: 'bed', shape: 'rect', x: -1.35, y: -1.15, w: 2.7, h: 2.3, round: 0.2, fill: '#4a311c', stroke: '#c96b3b', width: 0.12 },
      { part: 'pots', shape: 'circle', x: -0.62, y: -0.42, r: 0.36, fill: '#6bd138', stroke: 'team', width: 0.07 },
      { part: 'pots', shape: 'circle', x: 0.62, y: -0.42, r: 0.36, fill: '#5cd6f5', stroke: 'team', width: 0.07 },
      { part: 'pots', shape: 'circle', x: -0.62, y: 0.42, r: 0.36, fill: '#d91e36', stroke: 'team', width: 0.07 },
      { part: 'pots', shape: 'circle', x: 0.62, y: 0.42, r: 0.36, fill: '#7c349c', stroke: 'team', width: 0.07 },
    ],
    anim: { idle: [pulse('pots', 2.0, 1.08)] },
  },
  sound: buildingSounds(540),
});

export const nursery = b.building({
  name: 'Zen Nursery',
  desc: 'A fortified potting greenhouse. Trains Wall-nuts, Fume-shrooms, and (with a Mycelium Lab) Hypno-shrooms.',
  role: 'production', footprint: 'medium', hp: 1100, armor: 1, requires: ['glasshouse'],
  trains: ['wall-nut', 'fume-shroom', 'hypno-shroom'],
  art: {
    parts: [
      { part: 'base', shape: 'rect', x: -1.3, y: -1.3, w: 2.6, h: 2.6, round: 0.25, fill: '#c98e4b', stroke: '#754c1e', width: 0.08 },
      { part: 'roof', shape: 'circle', x: 0, y: 0, r: 0.92, fill: 'team-dark', stroke: 'team', width: 0.1 },
      { part: 'sprouts', shape: 'circle', x: -0.35, y: 0, r: 0.28, fill: '#e6b775' },
      { part: 'sprouts', shape: 'circle', x: 0.35, y: 0, r: 0.28, fill: '#8844b8' },
    ],
    anim: { idle: [pulse('sprouts', 2.2, 1.1)] },
  },
  sound: buildingSounds(480),
});

export const myceliumLab = b.building({
  name: 'Mycelium Lab',
  desc: 'A glowing midnight mushroom hut. Unlocks Hypno-shrooms and researches Psychedelic Spores & Deep Chill.',
  role: 'research', footprint: 'medium', hp: 900, armor: 1, requires: ['glasshouse'],
  art: {
    parts: [
      { part: 'cap', shape: 'circle', x: 0, y: 0, r: 1.3, fill: '#8844b8', stroke: '#4a1c6e', width: 0.08 },
      { part: 'swirl', shape: 'circle', x: 0, y: 0, r: 0.78, stroke: '#ff5eb8', width: 0.1 },
      { part: 'swirl', shape: 'circle', x: 0, y: 0, r: 0.4, fill: '#36f0d8', stroke: 'team', width: 0.08 },
    ],
    anim: { idle: [pulse('swirl', 1.6, 1.15)] },
  },
  sound: buildingSounds(780),
});

export const lilyPond = b.building({
  name: 'Lily Pond',
  desc: 'A sparkling backyard pool lined with giant pads. Trains floating Cattails and Planterns.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1, requires: ['glasshouse'],
  trains: ['cattail', 'plantern'],
  art: {
    parts: [
      { part: 'pool', shape: 'ellipse', x: 0, y: 0, rx: 1.4, ry: 1.18, fill: '#3aa8d8', stroke: '#c96b3b', width: 0.1 },
      { part: 'pads', shape: 'circle', x: -0.45, y: -0.2, r: 0.45, fill: '#3b9636', stroke: 'team', width: 0.06 },
      { part: 'pads', shape: 'circle', x: 0.48, y: 0.22, r: 0.42, fill: '#6bd138', stroke: 'team', width: 0.06 },
    ],
    anim: { idle: [sway('pads', 2.8, 6)] },
  },
  sound: buildingSounds(640),
});

export const orchard = b.building({
  name: 'Super Orchard',
  desc: 'Crazy Dave\'s heavy-ordnance orchard. Trains Winter Melon-pults and the Cob Cannon, and unlocks Gloom-shrooms.',
  role: 'production', footprint: 'large', hp: 1700, armor: 2, requires: ['botanical-dome'],
  trains: ['winter-melon', 'cob-cannon'],
  art: {
    parts: [
      { part: 'earth', shape: 'circle', x: 0, y: 0, r: 1.46, fill: '#4a311c', stroke: 'team', width: 0.12 },
      { part: 'melon', shape: 'circle', x: -0.5, y: 0.32, r: 0.44, fill: '#5cd6f5', stroke: '#1c789c', width: 0.06 },
      { part: 'cob', shape: 'ellipse', x: 0.45, y: -0.25, rx: 0.58, ry: 0.32, rotate: -25, fill: '#ffe047', stroke: '#d49a16', width: 0.06 },
    ],
    anim: { idle: [pulse('cob', 2.0, 1.08), pulse('melon', 2.2, 1.08)] },
  },
  sound: buildingSounds(420),
});

// ---------------------------------------------------------------------------
// Iconic PvZ Defensive Lawn Structures!
// ---------------------------------------------------------------------------

export const gatlingPea = b.building({
  name: 'Gatling Pea',
  desc: 'A helmeted rooted pea-turret firing rapid 3-pea bursts at ground and air attackers.',
  role: 'defense', footprint: 'small', hp: 460, armor: 1, requires: ['seedbed'],
  weapons: [{ name: 'Gatling Peas', damage: 6, hits: 3, cooldown: 1.15, range: 7.5, targets: 'both', projectile: { speed: 17, look: 'orb' } }],
  art: {
    parts: [
      { part: 'base', shape: 'circle', x: 0, y: 0, r: 1.15, fill: '#3b9636', stroke: '#1d591b', width: 0.07 },
      { part: 'barrel', shape: 'rect', x: 0.25, y: -0.34, w: 0.95, h: 0.68, round: 0.2, fill: '#337a1a', stroke: '#141418', width: 0.05 },
      { part: 'barrel', shape: 'circle', x: 1.2, y: -0.15, r: 0.14, fill: '#141418' },
      { part: 'barrel', shape: 'circle', x: 1.2, y: 0.15, r: 0.14, fill: '#141418' },
      { part: 'helmet', shape: 'circle', x: -0.05, y: 0, r: 0.72, fill: '#4a6834', stroke: 'team', width: 0.1 },
      { part: 'helmet', shape: 'line', from: [-0.5, 0], to: [0.4, 0], stroke: '#ffd838', width: 0.08 },
    ],
    anim: { idle: [pulse('helmet', 2.4, 1.04)], attack: [recoil('barrel', 0.28, -0.22)] },
  },
  sound: { attack: peaPlop(420), ...buildingSounds(520) },
});

export const tallNut = b.building({
  name: 'Tall-nut Bunker',
  desc: 'An immensely tough rooted Tall-nut barricade that garrisons up to 4 potted plants inside to fire safely from behind its shell!',
  role: 'defense', footprint: 'small', hp: 780, armor: 3, cargo: 4, requires: ['seedbed'],
  art: {
    parts: [
      { part: 'base', shape: 'circle', x: 0, y: 0, r: 1.18, fill: '#3b9636', stroke: '#1d591b', width: 0.06 },
      { part: 'shell', shape: 'ellipse', x: 0, y: 0, rx: 0.9, ry: 1.12, fill: { kind: 'radial', x: 0.15, y: -0.15, r: 1.1, stops: ['#e6b775', '#a66d2e'] }, stroke: '#5e3b14', width: 0.1 },
      { part: 'shell', shape: 'rect', x: -0.78, y: -0.25, w: 1.56, h: 0.28, round: 0.3, fill: 'team', stroke: '#5e3b14', width: 0.04 },
      { part: 'shell', shape: 'circle', x: -0.28, y: 0.24, r: 0.18, fill: '#ffffff', stroke: '#141418', width: 0.04 },
      { part: 'shell', shape: 'circle', x: 0.28, y: 0.24, r: 0.18, fill: '#ffffff', stroke: '#141418', width: 0.04 },
      { part: 'shell', shape: 'circle', x: -0.24, y: 0.24, r: 0.08, fill: '#141418' },
      { part: 'shell', shape: 'circle', x: 0.32, y: 0.24, r: 0.08, fill: '#141418' },
    ],
    anim: { idle: [pulse('shell', 2.8, 1.03)] },
  },
  sound: buildingSounds(320),
});

export const cactusTower = b.building({
  name: 'Cactus Spire',
  desc: 'A tall balloon-popping PvZ Cactus turret. Detects cloaked enemies and snipes flyers out of the sky from 8.5 tiles.',
  role: 'defense', footprint: 'small', hp: 420, armor: 1, detector: true, requires: ['seedbed'],
  weapons: [{ name: 'Balloon Spine', damage: 12, hits: 2, cooldown: 1.05, range: 8.5, targets: 'air', bonus: { light: 6 }, projectile: { speed: 20, look: 'spike' } }],
  art: {
    parts: [
      { part: 'arms', shape: 'rect', x: -1.18, y: -0.26, w: 2.36, h: 0.52, round: 0.4, fill: '#3b9636', stroke: '#1d591b', width: 0.06 },
      { part: 'body', shape: 'circle', x: 0, y: 0, r: 0.85, fill: '#6bd138', stroke: '#1d591b', width: 0.07 },
      { part: 'flower', shape: 'circle', x: 0, y: 0, r: 0.4, fill: 'team', stroke: '#ffd838', width: 0.06 },
    ],
    anim: { idle: [sway('arms', 2.8, 5)], attack: [pulse('flower', 0.3, 1.25)] },
  },
  sound: { attack: peaPlop(780), ...buildingSounds(620) },
});

export const spikeweed = b.building({
  name: 'Spikerock Patch',
  desc: 'Razor-sharp rooted bramble spikes that shred and slow ground enemies marching across your lawn.',
  role: 'defense', footprint: 'small', hp: 520, armor: 2, requires: ['seedbed'],
  weapons: [{ name: 'Ground Spikes', damage: 13, cooldown: 1.0, range: 3.8, targets: 'ground', splash: { radius: 1.4, falloff: 'linear' }, slow: { amount: 0.35, duration: 2 } }],
  art: {
    parts: [
      { part: 'mat', shape: 'circle', x: 0, y: 0, r: 1.15, fill: '#335e28', stroke: 'team', width: 0.08 },
      ...[[0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5], [0, 0]].map(([x, y]): Shape => ({
        part: 'spikes', shape: 'poly', points: [[x! - 0.2, y!], [x!, y! - 0.32], [x! + 0.2, y!], [x!, y! + 0.2]], fill: '#dce4ec', stroke: '#4a5568', width: 0.04,
      })),
    ],
    anim: { idle: [pulse('spikes', 2.2, 1.05)], attack: [pulse('spikes', 0.3, 1.24)] },
  },
  sound: { attack: chompSound(420), ...buildingSounds(460) },
});

export const torchwood = b.building({
  name: 'Torchwood',
  desc: 'Classic flaming PvZ stump! Ignites the attacks of all nearby allied plants, granting +20 % damage.',
  role: 'utility', footprint: 'small', hp: 550, armor: 1, requires: ['seedbed'],
  aura: { radius: 4, affects: 'allies', status: { damage: 0.2 }, only: { attributes: ['bio'] } },
  art: {
    parts: [
      { part: 'stump', shape: 'circle', x: 0, y: 0, r: 1.1, fill: '#754c1e', stroke: '#4a2e0e', width: 0.08 },
      { part: 'flame', shape: 'circle', x: 0, y: 0, r: 0.82, fill: { kind: 'radial', x: 0, y: 0, r: 0.82, stops: ['#fff066', '#ff701c'] }, stroke: 'team', width: 0.08 },
      { part: 'flame', shape: 'circle', x: 0, y: 0, r: 0.38, fill: '#ffffff' },
    ],
    anim: { idle: [pulse('flame', 0.7, 1.18)] },
  },
  sound: { ready: sunny(500), death: buildingSounds(400).death! },
});
