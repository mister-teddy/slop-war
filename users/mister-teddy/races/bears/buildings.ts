// Timber-country structures: log lodges, steam workshops and gun towers.
import type { Paint, Shape } from '@slopwar/api';
import { b } from './ids.ts';
import { C, S, bearHead, bob, breathe, recoil, spin, sway } from './art.ts';

/** Log-cabin base: plank floor, log walls, a team-coloured roof ridge. */
const cabin = (w: number, roof: Paint = C.darkWood): Shape[] => [
  { part: 'base', shape: 'rect', x: -w, y: -w, w: 2 * w, h: 2 * w, round: 0.08, fill: C.wood, stroke: C.darkWood, width: 0.06 },
  { part: 'base', shape: 'line', from: [-w, -w / 2], to: [w, -w / 2], stroke: C.darkWood, width: 0.03 },
  { part: 'base', shape: 'line', from: [-w, w / 2], to: [w, w / 2], stroke: C.darkWood, width: 0.03 },
  { part: 'roof', shape: 'poly', points: [[-w * 0.85, -w * 0.85], [w * 0.85, -w * 0.85], [w * 0.85, w * 0.85], [-w * 0.85, w * 0.85]], fill: roof },
  { part: 'roof', shape: 'rect', x: -w * 0.85, y: -0.08, w: w * 1.7, h: 0.16, fill: 'team' },
];
const smoke = (x: number, y: number): Shape[] => [
  { part: 'chimney', shape: 'rect', x: x - 0.12, y: y - 0.12, w: 0.24, h: 0.24, fill: C.darkSteel },
  { part: 'smoke', shape: 'circle', x: x + 0.1, y: y - 0.05, r: 0.14, fill: '#b8b8b8' },
];
const puff = { part: 'smoke', period: 2, keys: [{ t: 0, dx: 0, scale: 0.7 }, { t: 1, dx: 0.4, scale: 1.4 }] };

export const grandLodge = b.building({
  name: 'Grand Lodge', desc: 'Main base. Trains Hardhats and accepts resources.',
  role: 'townhall', footprint: 'large', hp: 1500, armor: 1, trains: ['hardhat'],
  art: {
    scale: 0.66,
    parts: [
      ...cabin(1.5),
      ...smoke(-0.9, -0.9),
      { part: 'sign', shape: 'circle', x: 0, y: 0, r: 0.55, fill: 'team-dark', stroke: C.brass, width: 0.06 },
      ...bearHead(-0.05, 0, 1.0, C.brown, 'sign'),
    ],
    anim: { idle: [puff] },
  },
  sound: { ready: S.horn, death: S.crash },
});

export const larder = b.building({
  name: 'Larder', desc: 'Stocked with salmon and honey. Provides supply.',
  role: 'supply', footprint: 'small', hp: 400, armor: 1,
  art: {
    parts: [
      ...cabin(0.9),
      { part: 'jar', shape: 'circle', x: 0.35, y: 0.35, r: 0.25, fill: C.honey, stroke: C.darkWood, width: 0.04 },
      { part: 'fish', shape: 'ellipse', x: -0.3, y: -0.35, rx: 0.35, ry: 0.12, fill: '#e07a6a' },
      { part: 'fish', shape: 'poly', points: [[-0.65, -0.35], [-0.8, -0.48], [-0.8, -0.22]], fill: '#e07a6a' },
    ],
    anim: { idle: [sway('fish', 3, 5)] },
  },
  sound: { ready: S.clank },
});

export const refinery = b.building({
  name: 'Refinery', desc: 'Steam still built over a gas geyser so Hardhats can harvest gas.',
  role: 'gas', footprint: 'medium', hp: 500, armor: 1,
  art: {
    scale: 0.83,
    parts: [
      { part: 'base', shape: 'rect', x: -1.2, y: -1.2, w: 2.4, h: 2.4, round: 0.1, fill: C.darkSteel, stroke: C.nose, width: 0.05 },
      { part: 'tank', shape: 'circle', x: -0.3, y: 0, r: 0.75, fill: C.steel, stroke: C.darkSteel, width: 0.06 },
      { part: 'tank', shape: 'circle', x: -0.3, y: 0, r: 0.3, fill: 'team' },
      { part: 'pipe', shape: 'line', from: [0.45, 0], to: [1.1, 0], stroke: C.brass, width: 0.15 },
      ...smoke(0.8, -0.7),
    ],
    anim: { idle: [puff, breathe('tank', 1.5)] },
  },
  sound: { ready: S.steam },
});

export const bunkhouse = b.building({
  name: 'Bunkhouse', desc: 'Barracks for the clan. Trains Rangers, Honey Medics and Grizzlies.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1, requires: ['larder'],
  trains: ['ranger', 'honey-medic', 'grizzly', 'spirit-bear'],
  art: {
    scale: 0.8,
    parts: [
      ...cabin(1.2),
      { part: 'flag', shape: 'line', from: [0.8, 0.8], to: [0.8, 0.2], stroke: C.darkSteel, width: 0.05 },
      { part: 'flag', shape: 'poly', points: [[0.8, 0.2], [1.25, 0.35], [0.8, 0.5]], fill: 'team' },
      { part: 'door', shape: 'rect', x: 0.9, y: -0.3, w: 0.3, h: 0.6, fill: C.darkBrown },
    ],
    anim: { idle: [sway('flag', 1.5, 8)] },
  },
  sound: { ready: S.whistle },
});

export const steamworks = b.building({
  name: 'Steamworks', desc: 'Builds steam bikes, sappers, Kodiaks and Trackers.',
  role: 'production', footprint: 'large', hp: 1250, armor: 1, requires: ['bunkhouse'],
  trains: ['blaze-rider', 'sapper', 'kodiak', 'tracker', 'thunderpaw'],
  art: {
    scale: 0.66,
    parts: [
      { part: 'base', shape: 'rect', x: -1.5, y: -1.5, w: 3, h: 3, round: 0.1, fill: C.darkSteel, stroke: C.nose, width: 0.06 },
      { part: 'roof', shape: 'rect', x: -1.3, y: -1.3, w: 2.0, h: 2.6, fill: C.steel },
      { part: 'roof', shape: 'rect', x: -1.3, y: -1.3, w: 0.3, h: 2.6, fill: 'team' },
      { part: 'gear', shape: 'circle', x: 1.05, y: 0.6, r: 0.35, fill: C.brass, stroke: C.darkWood, width: 0.08 },
      { part: 'gear', shape: 'line', from: [0.7, 0.6], to: [1.4, 0.6], stroke: C.darkWood, width: 0.08 },
      ...smoke(1.0, -0.8),
    ],
    anim: { idle: [spin('gear', 2), puff] },
  },
  sound: { ready: S.steam },
});

export const airfield = b.building({
  name: 'Airfield', desc: 'Hangar and runway. Builds Barnstormers, Bearloons, Hoverbears and the Iron Mama.',
  role: 'production', footprint: 'large', hp: 1300, armor: 1, requires: ['steamworks'],
  trains: ['barnstormer', 'bearloon', 'hoverbear', 'iron-mama'],
  art: {
    scale: 0.66,
    parts: [
      { part: 'base', shape: 'rect', x: -1.5, y: -1.5, w: 3, h: 3, fill: '#6f7a5a' },
      { part: 'runway', shape: 'rect', x: -1.5, y: 0.5, w: 3, h: 0.7, fill: C.darkSteel },
      { part: 'runway', shape: 'line', from: [-1.3, 0.85], to: [1.3, 0.85], stroke: '#f4f1ea', width: 0.05 },
      { part: 'hangar', shape: 'rect', x: -1.3, y: -1.3, w: 1.8, h: 1.5, round: 0.5, fill: C.steel, stroke: C.darkSteel, width: 0.05 },
      { part: 'hangar', shape: 'rect', x: -1.3, y: -0.7, w: 1.8, h: 0.25, fill: 'team' },
      { part: 'sock', shape: 'poly', points: [[0.9, -1.0], [1.4, -0.9], [1.4, -0.75], [0.9, -0.8]], fill: '#ff8c2a' },
    ],
    anim: { idle: [sway('sock', 2, 10)] },
  },
  sound: { ready: S.horn },
});

export const workshop = b.building({
  name: 'Workshop', desc: 'Tinker shed. Researches Honey Rush, Long Scopes and Thick Fur; required for Honey Medics.',
  role: 'research', footprint: 'medium', hp: 850, armor: 1, requires: ['grand-lodge'],
  art: {
    scale: 0.83,
    parts: [
      ...cabin(1.2, C.darkSteel),
      { part: 'anvil', shape: 'rect', x: 0.3, y: 0.3, w: 0.5, h: 0.3, fill: C.nose },
      { part: 'hammer', shape: 'line', from: [0.2, -0.6], to: [0.8, -0.2], stroke: C.wood, width: 0.08 },
      { part: 'hammer', shape: 'rect', x: 0.7, y: -0.35, w: 0.2, h: 0.3, fill: C.steel },
    ],
    anim: { idle: [sway('hammer', 0.8, 15)] },
  },
  sound: { ready: S.clank },
});

export const armory = b.building({
  name: 'Armory', desc: 'Tech level 2. Unlocks Grizzlies, Sappers, Kodiaks, Trackers and aircraft; researches Steam Plating.',
  role: 'tech', techLevel: 2, footprint: 'medium', hp: 1000, armor: 1, requires: ['bunkhouse'],
  art: {
    scale: 0.83,
    parts: [
      { part: 'base', shape: 'rect', x: -1.2, y: -1.2, w: 2.4, h: 2.4, round: 0.1, fill: C.steel, stroke: C.darkSteel, width: 0.06 },
      { part: 'roof', shape: 'rect', x: -1.0, y: -1.0, w: 2.0, h: 2.0, fill: 'team-dark' },
      { part: 'shells', shape: 'circle', x: -0.4, y: -0.4, r: 0.22, fill: C.brass },
      { part: 'shells', shape: 'circle', x: 0.1, y: -0.4, r: 0.22, fill: C.brass },
      { part: 'shells', shape: 'circle', x: -0.15, y: 0.05, r: 0.22, fill: C.brass },
      { part: 'plate', shape: 'poly', points: [[0.3, 0.2], [0.9, 0.2], [0.9, 0.8], [0.6, 0.95], [0.3, 0.8]], fill: C.darkSteel, stroke: 'team', width: 0.05 },
    ],
    anim: { idle: [breathe('shells', 2)] },
  },
  sound: { ready: S.clank },
});

export const scienceLab = b.building({
  name: 'Science Lab', desc: 'Tech level 3. Unlocks Hoverbears and the Iron Mama; researches the Grand Cannon.',
  role: 'tech', techLevel: 3, footprint: 'medium', hp: 1100, armor: 1, requires: ['armory'],
  art: {
    scale: 0.83,
    parts: [
      { part: 'base', shape: 'rect', x: -1.2, y: -1.2, w: 2.4, h: 2.4, round: 0.15, fill: C.darkSteel, stroke: C.nose, width: 0.05 },
      { part: 'dome', shape: 'circle', x: 0, y: 0, r: 0.9, fill: C.glass, stroke: 'team', width: 0.1 },
      { part: 'scope', shape: 'rect', x: -0.1, y: -0.12, w: 1.1, h: 0.24, round: 0.3, fill: C.brass },
      { part: 'dish', shape: 'circle', x: -0.75, y: 0.75, r: 0.25, fill: C.steel },
    ],
    anim: { idle: [sway('scope', 4, 25), spin('dish', 3)] },
  },
  sound: { ready: S.whistle },
});

export const gunTower = b.building({
  name: 'Gun Tower', desc: 'Log watchtower with a heavy autogun. Fires on ground units.',
  role: 'defense', footprint: 'small', hp: 400, armor: 1, requires: ['bunkhouse'],
  weapons: [{ name: 'Heavy Autogun', damage: 12, cooldown: 0.9, range: 7, targets: 'ground' }],
  art: {
    parts: [
      { part: 'base', shape: 'rect', x: -0.9, y: -0.9, w: 1.8, h: 1.8, round: 0.1, fill: C.wood, stroke: C.darkWood, width: 0.06 },
      { part: 'base', shape: 'circle', x: 0, y: 0, r: 0.6, fill: 'team', stroke: C.darkWood, width: 0.05 },
      { part: 'gun', shape: 'circle', x: 0, y: 0, r: 0.3, fill: C.darkSteel },
      { part: 'gun', shape: 'rect', x: 0, y: -0.08, w: 1.0, h: 0.16, fill: C.steel },
    ],
    anim: { idle: [sway('gun', 3, 30)], attack: [recoil('gun', 0.3, 0.1)] },
  },
  sound: { attack: S.guns, death: S.crash, ready: S.clank },
});

export const flakTurret = b.building({
  name: 'Flak Turret', desc: 'Anti-air rocket turret with a spyglass that detects hidden units.',
  role: 'defense', footprint: 'small', hp: 400, armor: 1, requires: ['workshop'], detector: true,
  weapons: [{ name: 'Flak Rockets', damage: 12, hits: 2, cooldown: 0.86, range: 7, targets: 'air', projectile: { speed: 18, look: 'spike' } }],
  art: {
    parts: [
      { part: 'base', shape: 'rect', x: -0.9, y: -0.9, w: 1.8, h: 1.8, round: 0.3, fill: C.darkSteel, stroke: C.nose, width: 0.05 },
      { part: 'base', shape: 'circle', x: 0, y: 0, r: 0.65, fill: 'team-dark' },
      { part: 'rack', shape: 'rect', x: -0.3, y: -0.45, w: 0.9, h: 0.25, round: 0.5, fill: C.steel },
      { part: 'rack', shape: 'rect', x: -0.3, y: 0.2, w: 0.9, h: 0.25, round: 0.5, fill: C.steel },
      { part: 'spyglass', shape: 'rect', x: -0.6, y: -0.06, w: 0.5, h: 0.12, fill: C.brass },
      { part: 'spyglass', shape: 'circle', x: -0.6, y: 0, r: 0.1, fill: C.glass },
    ],
    anim: { idle: [spin('spyglass', 6), bob('rack', 2, 0.02)], attack: [recoil('rack', 0.4, 0.1)] },
  },
  sound: { attack: S.rockets, death: S.crash, ready: S.clank },
});
