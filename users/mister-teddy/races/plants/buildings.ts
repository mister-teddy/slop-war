// Plants buildings: 6 core structures (Sunbloom Heart -> Elder Sunbloom -> Solstice Crown,
// Sunbulb, Nectar Cup, Potting Grove) and 5 rooted defenders (Podspitter, Frostpod, Ironnut
// Bastion, Frostmelon Catapult, Emberstump aura) planted anywhere on the spreading turf.
import type { Color, Shape, TopSprite } from '@slopwar/api';
import { b } from './ids.ts';
import {
  buildingSounds, frostmelonArt, frostpodArt, iceChime, podPlop, podspitterArt, pulse, sunny, sway, turfBed,
} from './art.ts';

const r2 = (v: number) => Math.round(v * 100) / 100;

const ring = (part: string, count: number, dist: number, rx: number, ry: number, fills: readonly Color[], spin = 0): Shape[] =>
  Array.from({ length: count }, (_, i): Shape => {
    const a = ((i + spin) / count) * Math.PI * 2;
    return {
      part, shape: 'ellipse',
      x: r2(Math.cos(a) * dist), y: r2(Math.sin(a) * dist),
      rx, ry, rotate: Math.round((a * 180) / Math.PI),
      fill: fills[i % fills.length]!, stroke: '#9c5c0c', width: 0.035,
    };
  });

const sunPetals = (count: number, dist: number, rx: number, ry: number): Shape[] => ring('petals', count, dist, rx, ry, ['#ffd838', '#ffab1c']);

/** Sunflower seed head: golden-angle spiral of seeds. */
const seedHead = (r: number, seeds: number, light: Color, dark: Color): Shape[] => [
  { part: 'disc', shape: 'circle', x: 0, y: 0, r, fill: { kind: 'radial', x: 0, y: 0, r, stops: [light, dark] }, stroke: 'team', width: 0.09 },
  ...Array.from({ length: seeds }, (_, i): Shape => {
    const a = i * 2.39996;
    const d = r * 0.88 * Math.sqrt((i + 0.5) / seeds);
    return { part: 'disc', shape: 'circle', x: r2(Math.cos(a) * d), y: r2(Math.sin(a) * d), r: r2(r * 0.07), fill: i % 3 ? '#3d1f08' : '#ffcf4a' };
  }),
];

/** The townhall line grows one petal ring per tier: Heart (1), Elder (2), Crown (3). */
const hallArt = (tier: 1 | 2 | 3): TopSprite => {
  const parts: Shape[] = [...turfBed(1.38 + tier * 0.03)];
  if (tier >= 2) parts.push(...ring('leaves', 6, 1.1, 0.42, 0.16, ['#6bd138', '#3b9636'], 0.5));
  if (tier >= 3) {
    parts.push(...ring('rays', 8, 1.2, 0.32, 0.08, ['#fff494'], 0.5));
    parts.push(...ring('outer', 12, 1.0, 0.4, 0.17, ['#ff7a1c', '#ff9e1c']));
  }
  parts.push(...ring('petals', [14, 16, 12][tier - 1]!, tier >= 3 ? 0.86 : tier === 2 ? 0.96 : 0.94, 0.42, 0.19, ['#ffd838', '#ffab1c'], tier >= 3 ? 0.5 : 0));
  if (tier >= 2) parts.push(...ring('inner', tier >= 3 ? 8 : 10, tier >= 3 ? 0.64 : 0.7, 0.26, 0.13, ['#fff066', '#ffd838'], 0.5));
  parts.push(...seedHead(tier >= 2 ? 0.5 : 0.6, tier >= 3 ? 10 : 21, tier >= 3 ? '#e07a1c' : '#a3622a', '#4a240a'));
  if (tier >= 3) {
    parts.push({ part: 'crown', shape: 'poly', points: [[0, -0.34], [0.1, -0.1], [0.34, 0], [0.1, 0.1], [0, 0.34], [-0.1, 0.1], [-0.34, 0], [-0.1, -0.1]], fill: '#fff494', stroke: '#ff9e1c', width: 0.04 });
    parts.push({ part: 'crown', shape: 'circle', x: 0, y: 0, r: 0.1, fill: '#ffffff' });
  }
  const idle = [sway('petals', 2.8 - tier * 0.2, 6 + tier)];
  if (tier >= 2) idle.push(sway('inner', 2.2, -8), sway('leaves', 3.2, 4));
  if (tier >= 3) idle.push(sway('outer', 3.0, 5), pulse('rays', 1.6, 1.12), pulse('crown', 1.8, 1.15));
  return { parts, anim: { idle } };
};

// ---------------------------------------------------------------------------
// Core Living Garden Economy & Single Production Arbor (6 buildings)
// ---------------------------------------------------------------------------

export const sunbloomHeart = b.building({
  name: 'Sunbloom Heart',
  desc: 'A giant golden blossom at the center of your garden. Trains Sun Sprouts and spreads living green turf around it.',
  role: 'townhall', footprint: 'large', hp: 1500, armor: 1, spread: 11, trains: ['sproutling'],
  art: { ...hallArt(1), scale: 0.66 },
  sound: buildingSounds(520),
});

export const elderSunbloom = b.building({
  name: 'Elder Sunbloom',
  desc: 'A double-ringed golden mother-flower spreading wider turf. Unlocks tier 2 units.',
  role: 'tech', techLevel: 2, upgradeOf: 'sunbloom-heart', footprint: 'large', hp: 2000, armor: 1, spread: 13,
  art: { ...hallArt(2), scale: 0.65 },
  sound: buildingSounds(620),
});

export const solsticeCrown = b.building({
  name: 'Solstice Crown',
  desc: 'A triple-ringed blazing sun-crown. Unlocks tier 3 units and Frostmelon Catapults.',
  role: 'tech', techLevel: 3, upgradeOf: 'elder-sunbloom', footprint: 'large', hp: 2500, armor: 2, spread: 14,
  art: { ...hallArt(3), scale: 0.63 },
  sound: buildingSounds(740),
});

export const sunbulb = b.building({
  name: 'Sunbulb',
  desc: 'A cheerful smiling sun-flower that provides supply AND spreads lush green turf outward so you can plant turrets across the map!',
  role: 'supply', footprint: 'small', hp: 400, armor: 0, spread: 7,
  art: {
    scale: 0.91,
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
    scale: 0.79,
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
  desc: 'A bustling vine-draped arbor that pots every mobile Plant and researches garden upgrades.',
  role: 'production', footprint: 'medium', hp: 1100, armor: 1,
  trains: ['tumblepea', 'blastberry', 'shellnut', 'cinderpod', 'reedpaw', 'dreamcap', 'glowgourd', 'snapmaw', 'duskcap', 'maize-mortar'],
  art: {
    scale: 0.74,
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
// 5 Rooted Garden Defenders
// ---------------------------------------------------------------------------

export const podspitter = b.building({
  name: 'Podspitter',
  desc: 'A cheerful green rooted turret firing steady seed-pods at ground and air attackers.',
  role: 'defense', footprint: 'small', hp: 420, armor: 1,
  weapons: [{ name: 'Seed Pod', damage: 14, cooldown: 1.15, range: 7.5, targets: 'both', projectile: { speed: 17, look: 'orb' } }],
  art: { ...podspitterArt, scale: 0.66 },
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
  art: { ...frostpodArt, scale: 0.66 },
  sound: { attack: iceChime(860), ...buildingSounds(780) },
});

export const ironnut = b.building({
  name: 'Ironnut Bastion',
  desc: 'A towering armored nut-barricade that holds the front row and garrisons up to 4 mobile plants inside to fire safely!',
  role: 'defense', footprint: 'small', hp: 780, armor: 3, cargo: 4,
  art: {
    scale: 0.88,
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

export const frostmelon = b.building({
  name: 'Frostmelon Catapult',
  desc: 'A massive striped icy melon rooted into a leafy sling. Lobs freezing splash artillery 10 tiles across the battlefield!',
  role: 'defense', footprint: 'medium', hp: 820, armor: 2, requires: ['solstice-crown'],
  weapons: [{
    name: 'Frostmelon Lob', damage: 46, cooldown: 2.2, range: 10, minRange: 2, targets: 'ground',
    bonus: { armored: 14 }, splash: { radius: 1.8, falloff: 'linear' }, slow: { amount: 0.45, duration: 3 },
    projectile: { speed: 11, look: 'shell' },
  }],
  art: { ...frostmelonArt, scale: 0.66 },
  sound: { attack: iceChime(500), ...buildingSounds(420) },
});

export const emberstump = b.building({
  name: 'Emberstump',
  desc: 'A grinning flaming stump! Ignites the shots of all nearby allied plants, granting +20 % damage.',
  role: 'utility', footprint: 'small', hp: 550, armor: 1,
  aura: { radius: 4, affects: 'allies', status: { damage: 0.2 }, only: { attributes: ['bio'] } },
  art: {
    scale: 0.93,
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
