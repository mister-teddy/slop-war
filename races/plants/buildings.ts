// Plants buildings: a true living turret-garden!
// Only 6 lean core structures (Sunbloom Heart -> Elder Sunbloom -> Solstice Crown, Sunbulb,
// Nectar Well, and one Potting Grove), plus 9 expressive rooted plant defenders (Podspitter,
// Frostpod, Snapmaw, Ironnut Bastion, Thornbed, Needle Cactus, Puffcap, Frostmelon Catapult,
// and Emberstump aura) you plant anywhere across your spreading turf!
import type { Shape } from '@slopwars/api';
import { b } from './ids.ts';
import {
  buildingSounds, chompSound, frostmelonArt, frostpodArt, fumePuff, iceChime, podPlop,
  podspitterArt, puffcapArt, pulse, snapmawArt, sunny, sway, turfBed,
} from './art.ts';

const r2 = (v: number) => Math.round(v * 100) / 100;

const sunPetals = (count: number, dist: number, rx: number, ry: number): Shape[] =>
  Array.from({ length: count }, (_, i): Shape => {
    const a = (i / count) * Math.PI * 2;
    return {
      part: 'petals', shape: 'ellipse',
      x: r2(Math.cos(a) * dist), y: r2(Math.sin(a) * dist),
      rx, ry, rotate: Math.round((a * 180) / Math.PI),
      fill: i % 2 === 0 ? '#ffd838' : '#ffab1c', stroke: '#9c5c0c', width: 0.04,
    };
  });

// ---------------------------------------------------------------------------
// Core Living Garden Economy & Single Production Arbor (6 buildings)
// ---------------------------------------------------------------------------

export const sunbloomHeart = b.building({
  name: 'Sunbloom Heart',
  desc: 'A giant smiling golden blossom at the center of your garden. Trains Sun Sprouts and spreads living green turf around it.',
  role: 'townhall', footprint: 'large', hp: 1500, armor: 1, spread: 11, trains: ['sproutling'],
  art: {
    parts: [
      ...turfBed(1.38),
      ...sunPetals(14, 0.96, 0.44, 0.2),
      { part: 'face', shape: 'circle', x: 0, y: 0, r: 0.68, fill: { kind: 'radial', x: 0, y: -0.1, r: 0.68, stops: ['#a3622a', '#5c2e0e'] }, stroke: 'team', width: 0.1 },
      { part: 'face', shape: 'circle', x: -0.22, y: -0.14, r: 0.13, fill: '#ffffff', stroke: '#141418', width: 0.03 },
      { part: 'face', shape: 'circle', x: 0.22, y: -0.14, r: 0.13, fill: '#ffffff', stroke: '#141418', width: 0.03 },
      { part: 'face', shape: 'circle', x: -0.2, y: -0.14, r: 0.06, fill: '#141418' },
      { part: 'face', shape: 'circle', x: 0.24, y: -0.14, r: 0.06, fill: '#141418' },
      { part: 'face', shape: 'curve', start: [-0.26, 0.18], segments: [{ cp1: [0, 0.42], to: [0.26, 0.18] }], stroke: '#141418', width: 0.06 },
    ],
    anim: { idle: [sway('petals', 2.6, 8), pulse('face', 2.6, 1.05)] },
  },
  sound: buildingSounds(520),
});

export const elderSunbloom = b.building({
  name: 'Elder Sunbloom',
  desc: 'A twin-ringed golden mother-flower spreading wider turf. Unlocks tier 2 units and Puffcap turrets.',
  role: 'tech', techLevel: 2, upgradeOf: 'sunbloom-heart', footprint: 'large', hp: 2000, armor: 1, spread: 13,
  art: {
    parts: [
      ...turfBed(1.42),
      ...sunPetals(16, 1.02, 0.46, 0.2),
      { part: 'ring', shape: 'circle', x: 0, y: 0, r: 0.84, stroke: 'team', width: 0.12 },
      { part: 'face', shape: 'circle', x: 0, y: 0, r: 0.68, fill: { kind: 'radial', x: 0, y: -0.1, r: 0.68, stops: ['#c27834', '#633210'] }, stroke: '#ffd838', width: 0.07 },
      { part: 'face', shape: 'circle', x: -0.22, y: -0.14, r: 0.14, fill: '#ffffff', stroke: '#141418', width: 0.03 },
      { part: 'face', shape: 'circle', x: 0.22, y: -0.14, r: 0.14, fill: '#ffffff', stroke: '#141418', width: 0.03 },
      { part: 'face', shape: 'circle', x: -0.2, y: -0.14, r: 0.07, fill: '#141418' },
      { part: 'face', shape: 'circle', x: 0.24, y: -0.14, r: 0.07, fill: '#141418' },
      { part: 'face', shape: 'curve', start: [-0.28, 0.18], segments: [{ cp1: [0, 0.44], to: [0.28, 0.18] }], stroke: '#141418', width: 0.06 },
    ],
    anim: { idle: [sway('petals', 2.4, 9), pulse('ring', 2.2, 1.06)] },
  },
  sound: buildingSounds(620),
});

export const solsticeCrown = b.building({
  name: 'Solstice Crown',
  desc: 'A blazing golden garden crown brimming with solar vigor. Unlocks tier 3 units and Frostmelon Catapults.',
  role: 'tech', techLevel: 3, upgradeOf: 'elder-sunbloom', footprint: 'large', hp: 2500, armor: 2, spread: 14,
  art: {
    parts: [
      ...turfBed(1.45),
      ...sunPetals(16, 1.06, 0.48, 0.22),
      { part: 'ring', shape: 'circle', x: 0, y: 0, r: 0.88, fill: 'team', stroke: '#fff494', width: 0.1 },
      { part: 'crown', shape: 'poly', points: [[0, 0.72], [0.22, 0.22], [0.72, 0], [0.22, -0.22], [0, -0.72], [-0.22, -0.22], [-0.72, 0], [-0.22, 0.22]], fill: '#fff494', stroke: '#ff9e1c', width: 0.05 },
      { part: 'crown', shape: 'circle', x: 0, y: 0, r: 0.3, fill: '#ffffff' },
    ],
    anim: { idle: [sway('petals', 2.2, 10), pulse('crown', 1.8, 1.15)] },
  },
  sound: buildingSounds(740),
});

export const sunbulb = b.building({
  name: 'Sunbulb',
  desc: 'A cheerful smiling sun-flower that provides supply AND spreads lush green turf outward so you can plant turrets across the map!',
  role: 'supply', footprint: 'small', hp: 400, armor: 0, spread: 7,
  art: {
    parts: [
      ...turfBed(1.02),
      ...sunPetals(10, 0.72, 0.34, 0.16),
      { part: 'face', shape: 'circle', x: 0, y: 0, r: 0.52, fill: '#7a451c', stroke: '#4a2408', width: 0.05 },
      { part: 'face', shape: 'circle', x: -0.17, y: -0.11, r: 0.1, fill: '#ffffff' },
      { part: 'face', shape: 'circle', x: 0.17, y: -0.11, r: 0.1, fill: '#ffffff' },
      { part: 'face', shape: 'circle', x: -0.15, y: -0.11, r: 0.05, fill: '#141418' },
      { part: 'face', shape: 'circle', x: 0.19, y: -0.11, r: 0.05, fill: '#141418' },
      { part: 'face', shape: 'curve', start: [-0.18, 0.14], segments: [{ cp1: [0, 0.3], to: [0.18, 0.14] }], stroke: '#141418', width: 0.05 },
    ],
    anim: { idle: [sway('petals', 2.2, 9), pulse('face', 2.2, 1.05)] },
  },
  sound: buildingSounds(680),
});

export const nectarWell = b.building({
  name: 'Nectar Cup',
  desc: 'A wide blossoming golden flower cupped over a gas vent to harvest shimmering nectar.',
  role: 'gas', footprint: 'medium', hp: 600, armor: 1,
  art: {
    parts: [
      ...turfBed(1.18),
      ...Array.from({ length: 6 }, (_, i): Shape => {
        const a = (i / 6) * Math.PI * 2;
        return {
          part: 'petals', shape: 'ellipse',
          x: r2(Math.cos(a) * 0.72), y: r2(Math.sin(a) * 0.72),
          rx: 0.54, ry: 0.32, rotate: Math.round((a * 180) / Math.PI),
          fill: 'team', stroke: '#5e2c14', width: 0.05,
        };
      }),
      { part: 'nectar', shape: 'circle', x: 0, y: 0, r: 0.58, fill: { kind: 'radial', x: 0, y: 0, r: 0.58, stops: ['#fff8a0', '#ffaa1c'] }, stroke: '#c96b3b', width: 0.07 },
    ],
    anim: { idle: [pulse('nectar', 1.6, 1.15), sway('petals', 3.0, 6)] },
  },
  sound: buildingSounds(600),
});

export const pottingGrove = b.building({
  name: 'Potting Grove',
  desc: 'A bustling vine-draped arbor that pots all mobile Plants—from Volley Sprouts and Blastberries to Reedpaws, Duskcaps, and the Maize Mortar—and researches garden upgrades.',
  role: 'production', footprint: 'medium', hp: 1100, armor: 1,
  trains: ['tumblepea', 'blastberry', 'shellnut', 'cinderpod', 'reedpaw', 'dreamcap', 'glowgourd', 'duskcap', 'maize-mortar'],
  art: {
    parts: [
      ...turfBed(1.26),
      { part: 'pot', shape: 'circle', x: 0, y: 0, r: 0.96, fill: '#c96b3b', stroke: '#7a3b1a', width: 0.08 },
      { part: 'soil', shape: 'circle', x: 0, y: 0, r: 0.74, fill: '#4a311c' },
      { part: 'sprouts', shape: 'circle', x: -0.34, y: -0.26, r: 0.28, fill: '#6bd138', stroke: '#337a1a', width: 0.05 },
      { part: 'sprouts', shape: 'circle', x: 0.34, y: -0.24, r: 0.26, fill: '#d91e36', stroke: '#750c19', width: 0.05 },
      { part: 'sprouts', shape: 'circle', x: -0.28, y: 0.32, r: 0.26, fill: '#ff5eb8', stroke: '#4a1c6e', width: 0.05 },
      { part: 'sprouts', shape: 'circle', x: 0.3, y: 0.3, r: 0.28, fill: '#ffe047', stroke: '#d49a16', width: 0.05 },
      { part: 'rim', shape: 'circle', x: 0, y: 0, r: 0.96, stroke: 'team', width: 0.09 },
    ],
    anim: { idle: [pulse('sprouts', 1.8, 1.12)] },
  },
  sound: buildingSounds(540),
});

// ---------------------------------------------------------------------------
// 9 Living Attacking & Fortifying Garden Turrets!
// ---------------------------------------------------------------------------

export const podspitter = b.building({
  name: 'Podspitter',
  desc: 'A cheerful green rooted turret firing steady seed-pods at ground and air attackers.',
  role: 'defense', footprint: 'small', hp: 420, armor: 1,
  weapons: [{ name: 'Seed Pod', damage: 14, cooldown: 1.15, range: 7.5, targets: 'both', projectile: { speed: 17, look: 'orb' } }],
  art: podspitterArt,
  sound: { attack: podPlop(400), ...buildingSounds(520) },
});

export const frostpod = b.building({
  name: 'Frostpod',
  desc: 'A special crystal-blue turret grown from pure gas (0 minerals) whose chilled pods slow ground and air attackers.',
  role: 'defense', footprint: 'small', hp: 420, armor: 1, gas: 'only',
  weapons: [{
    name: 'Chilled Pod', damage: 11, cooldown: 1.2, range: 7.5, targets: 'both',
    slow: { amount: 0.35, duration: 2.5 }, projectile: { speed: 16, look: 'bubble' },
  }],
  art: frostpodArt,
  sound: { attack: iceChime(860), ...buildingSounds(780) },
});

export const snapmaw = b.building({
  name: 'Snapmaw',
  desc: 'A huge purple toothed flytrap rooted in the front row. Devastates heavy armor and melee rushers up close.',
  role: 'defense', footprint: 'small', hp: 620, armor: 2,
  weapons: [{ name: 'Crushing Bite', damage: 38, cooldown: 1.35, range: 2.4, targets: 'ground', bonus: { armored: 20 } }],
  art: snapmawArt,
  sound: { attack: chompSound(240), ...buildingSounds(380) },
});

export const ironnut = b.building({
  name: 'Ironnut Bastion',
  desc: 'A towering armored nut-barricade that holds the front row and garrisons up to 4 mobile plants inside to fire safely!',
  role: 'defense', footprint: 'small', hp: 780, armor: 3, cargo: 4,
  art: {
    parts: [
      ...turfBed(1.06),
      { part: 'shell', shape: 'ellipse', x: 0, y: 0, rx: 0.88, ry: 1.08, fill: { kind: 'radial', x: 0.15, y: -0.15, r: 1.08, stops: ['#e6b775', '#a66d2e'] }, stroke: '#5e3b14', width: 0.1 },
      { part: 'shell', shape: 'rect', x: -0.76, y: -0.24, w: 1.52, h: 0.26, round: 0.3, fill: 'team', stroke: '#5e3b14', width: 0.04 },
      { part: 'shell', shape: 'circle', x: -0.28, y: 0.24, r: 0.18, fill: '#ffffff', stroke: '#141418', width: 0.04 },
      { part: 'shell', shape: 'circle', x: 0.28, y: 0.24, r: 0.18, fill: '#ffffff', stroke: '#141418', width: 0.04 },
      { part: 'shell', shape: 'circle', x: -0.24, y: 0.24, r: 0.08, fill: '#141418' },
      { part: 'shell', shape: 'circle', x: 0.32, y: 0.24, r: 0.08, fill: '#141418' },
    ],
    anim: { idle: [pulse('shell', 2.8, 1.03)] },
  },
  sound: buildingSounds(320),
});

export const thornbed = b.building({
  name: 'Thornbed',
  desc: 'A bristling steel-spiked bramble patch that shreds and slows ground enemies marching across your turf.',
  role: 'defense', footprint: 'small', hp: 520, armor: 2,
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

export const needleCactus = b.building({
  name: 'Needle Cactus',
  desc: 'A tall grinning cactus spire. Detects cloaked enemies and snipes flyers out of the sky from 8.5 tiles.',
  role: 'defense', footprint: 'small', hp: 420, armor: 1, detector: true,
  weapons: [{ name: 'Sky Needles', damage: 12, hits: 2, cooldown: 1.05, range: 8.5, targets: 'air', bonus: { light: 6 }, projectile: { speed: 20, look: 'spike' } }],
  art: {
    parts: [
      ...turfBed(0.95),
      { part: 'arms', shape: 'rect', x: -1.18, y: -0.26, w: 2.36, h: 0.52, round: 0.4, fill: '#3b9636', stroke: '#1d591b', width: 0.06 },
      { part: 'body', shape: 'circle', x: 0, y: 0, r: 0.82, fill: '#6bd138', stroke: '#1d591b', width: 0.07 },
      { part: 'flower', shape: 'circle', x: 0, y: -0.35, r: 0.34, fill: 'team', stroke: '#ffd838', width: 0.06 },
      { part: 'body', shape: 'circle', x: -0.24, y: 0.16, r: 0.14, fill: '#ffffff', stroke: '#141418', width: 0.03 },
      { part: 'body', shape: 'circle', x: 0.24, y: 0.16, r: 0.14, fill: '#ffffff', stroke: '#141418', width: 0.03 },
      { part: 'body', shape: 'circle', x: -0.22, y: 0.16, r: 0.06, fill: '#141418' },
      { part: 'body', shape: 'circle', x: 0.26, y: 0.16, r: 0.06, fill: '#141418' },
    ],
    anim: { idle: [sway('arms', 2.8, 5)], attack: [pulse('flower', 0.3, 1.25)] },
  },
  sound: { attack: podPlop(780), ...buildingSounds(620) },
});

export const puffcap = b.building({
  name: 'Puffcap',
  desc: 'A grumpy violet mushroom turret that blasts wide piercing lines of purple spores straight through dense ground armies.',
  role: 'defense', footprint: 'small', hp: 540, armor: 2, requires: ['elder-sunbloom'],
  weapons: [{ name: 'Piercing Fumes', damage: 24, cooldown: 1.4, range: 6.5, targets: 'ground', line: { width: 1.2 }, bonus: { armored: 8 } }],
  art: puffcapArt,
  sound: { attack: fumePuff(640), ...buildingSounds(480) },
});

export const frostmelon = b.building({
  name: 'Frostmelon Catapult',
  desc: 'A massive striped icy melon rooted into a leafy sling. Lobs freezing splash artillery 10 tiles across the battlefield!',
  role: 'defense', footprint: 'medium', hp: 820, armor: 2, requires: ['solstice-crown'],
  weapons: [{
    name: 'Frostmelon Lob', damage: 46, cooldown: 2.2, range: 10, minRange: 2, targets: 'ground',
    bonus: { armored: 14 }, splash: { radius: 1.8, falloff: 'linear' }, slow: { amount: 0.45, duration: 3 },
    projectile: { speed: 11, look: 'shell' },
  }],
  art: frostmelonArt,
  sound: { attack: iceChime(500), ...buildingSounds(420) },
});

export const emberstump = b.building({
  name: 'Emberstump',
  desc: 'A grinning flaming stump! Ignites the shots of all nearby allied plants, granting +20 % damage.',
  role: 'utility', footprint: 'small', hp: 550, armor: 1,
  aura: { radius: 4, affects: 'allies', status: { damage: 0.2 }, only: { attributes: ['bio'] } },
  art: {
    parts: [
      ...turfBed(1.0),
      { part: 'stump', shape: 'circle', x: 0, y: 0, r: 0.98, fill: '#754c1e', stroke: '#4a2e0e', width: 0.08 },
      { part: 'flame', shape: 'circle', x: 0, y: 0, r: 0.78, fill: { kind: 'radial', x: 0, y: 0, r: 0.78, stops: ['#fff066', '#ff701c'] }, stroke: 'team', width: 0.08 },
      { part: 'flame', shape: 'circle', x: -0.22, y: -0.1, r: 0.13, fill: '#ffffff', stroke: '#141418', width: 0.03 },
      { part: 'flame', shape: 'circle', x: 0.22, y: -0.1, r: 0.13, fill: '#ffffff', stroke: '#141418', width: 0.03 },
      { part: 'flame', shape: 'circle', x: -0.2, y: -0.1, r: 0.06, fill: '#141418' },
      { part: 'flame', shape: 'circle', x: 0.24, y: -0.1, r: 0.06, fill: '#141418' },
    ],
    anim: { idle: [pulse('flame', 0.7, 1.16)] },
  },
  sound: { ready: sunny(500), death: buildingSounds(400).death! },
});
