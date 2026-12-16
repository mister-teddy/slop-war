// Birds buildings: nests and eyries woven anywhere on the map by flying Gleaners.
// Unlike classic egg-laying swarms, Birds train directly from specialized perches and aeries.
import type { Shape } from '@slopwar/api';
import { b } from './ids.ts';
import { buildingSounds, chirp, eggs, hoot, mound, pulse, recoil, wobble } from './art.ts';

const feather = (x: number, y: number, deg: number, part = 'feathers'): Shape =>
  ({ part, shape: 'ellipse', x, y, rx: 0.28, ry: 0.08, rotate: deg, fill: 'team-light', stroke: '#00000044', width: 0.02 });

export const nest = b.building({
  name: 'Nest',
  desc: 'The heart of the flock. Trains flying Gleaners and receives harvested resources.',
  role: 'townhall', footprint: 'large', hp: 1500, armor: 1, trains: ['gleaner'],
  art: {
    scale: 0.68,
    parts: mound(1.45, [...eggs(-0.25, 0.15, 1.3), ...eggs(0.4, -0.3, 1)]),
    anim: { idle: [wobble('eggs', 2.6, 6), pulse('lining', 3, 1.03)] },
  },
  sound: buildingSounds(2400),
});

export const greatNest = b.building({
  name: 'Great Nest',
  desc: 'The Nest woven twice as high. Unlocks tier 2.',
  role: 'tech', techLevel: 2, upgradeOf: 'nest', footprint: 'large', hp: 2000, armor: 1,
  art: {
    scale: 0.66,
    parts: mound(1.5, [
      { part: 'rim', shape: 'circle', x: 0, y: 0, r: 1.15, stroke: '#b08a52', width: 0.1 },
      ...eggs(-0.25, 0.15, 1.3), ...eggs(0.4, -0.3, 1.1),
      feather(0.9, 0.7, 40), feather(-0.9, -0.7, 40), feather(0.9, -0.7, -40), feather(-0.9, 0.7, -40),
    ]),
    anim: { idle: [wobble('eggs', 2.4, 6), wobble('feathers', 3.2, 4), pulse('lining', 3, 1.04)] },
  },
  sound: buildingSounds(2000),
});

export const elderNest = b.building({
  name: 'Elder Nest',
  desc: 'An ancient eyrie of storm-bleached branches. Unlocks tier 3.',
  role: 'tech', techLevel: 3, upgradeOf: 'great-nest', footprint: 'large', hp: 2500, armor: 2,
  art: {
    scale: 0.66,
    parts: mound(1.5, [
      { part: 'rim', shape: 'circle', x: 0, y: 0, r: 1.15, stroke: '#d8d0c0', width: 0.12 },
      { part: 'rim', shape: 'line', from: [-1.5, 0], to: [1.5, 0], stroke: '#d8d0c0', width: 0.08 },
      { part: 'rim', shape: 'line', from: [0, -1.5], to: [0, 1.5], stroke: '#d8d0c0', width: 0.08 },
      ...eggs(-0.3, 0.2, 1.4), ...eggs(0.45, -0.35, 1.2),
      { part: 'crown', shape: 'poly', points: [[0, 0.6], [0.15, 0.25], [0.6, 0.3], [0.25, 0], [0.6, -0.3], [0.15, -0.25], [0, -0.6], [-0.15, -0.25], [-0.6, -0.3], [-0.25, 0], [-0.6, 0.3], [-0.15, 0.25]], fill: '#f0d040', stroke: '#8a6a10', width: 0.03 },
    ]),
    anim: { idle: [wobble('eggs', 2.2, 7), pulse('crown', 2.5, 1.1), pulse('lining', 3, 1.05)] },
  },
  sound: { ready: [...hoot(300), ...chirp(2000)], death: buildingSounds(1500).death! },
});

export const perch = b.building({
  name: 'Perch',
  desc: 'A crooked branch where the flock rests. Provides supply.',
  role: 'supply', footprint: 'small', hp: 400, armor: 0,
  art: {
    scale: 0.83,
    parts: [
      { part: 'branch', shape: 'rect', x: -1.2, y: -0.12, w: 2.4, h: 0.24, round: 0.5, fill: '#6b4a2b', rotate: -15 },
      { part: 'branch', shape: 'line', from: [0.2, 0], to: [0.7, 0.6], stroke: '#6b4a2b', width: 0.12 },
      { part: 'leaves', shape: 'circle', x: 0.75, y: 0.65, r: 0.25, fill: '#4f7a30' },
      { part: 'roosters', shape: 'circle', x: -0.5, y: 0.1, r: 0.22, fill: 'team' },
      { part: 'roosters', shape: 'circle', x: 0.35, y: -0.15, r: 0.22, fill: 'team' },
      { part: 'roosters', shape: 'circle', x: -0.05, y: 0, r: 0.2, fill: 'team-light' },
    ],
    anim: { idle: [{ part: 'roosters', period: 1.8, keys: [{ t: 0, dy: 0 }, { t: 0.5, dy: 0.05 }, { t: 1, dy: 0 }] }, wobble('leaves', 3, 8)] },
  },
  sound: buildingSounds(3000),
});

export const sapWell = b.building({
  name: 'Sap Well',
  desc: 'A hollow stump tapped over a gas vent; the sap it sweats is the flock\'s gas.',
  role: 'gas', footprint: 'medium', hp: 600, armor: 1,
  art: {
    scale: 0.76,
    parts: [
      { part: 'stump', shape: 'circle', x: 0, y: 0, r: 1.3, fill: '#5a3d22', stroke: '#3d2914', width: 0.06 },
      { part: 'rings', shape: 'circle', x: 0, y: 0, r: 0.9, stroke: '#8a6a42', width: 0.05 },
      { part: 'rings', shape: 'circle', x: 0, y: 0, r: 0.5, stroke: '#8a6a42', width: 0.05 },
      { part: 'sap', shape: 'circle', x: 0, y: 0, r: 0.35, fill: '#9de05a' },
      { part: 'band', shape: 'circle', x: 0, y: 0, r: 1.15, stroke: 'team', width: 0.08 },
    ],
    anim: { idle: [pulse('sap', 1.6, 1.2)] },
  },
  sound: buildingSounds(1800),
});

export const roost = b.building({
  name: 'Murmur Roost',
  desc: 'A bustling tree-roost that trains Flitterlings, Glint Magpies, and (at tier 2) Sentinel Crows.',
  role: 'production', footprint: 'medium', hp: 1000, armor: 1, trains: ['flitterling', 'magpie', 'crow'],
  art: {
    scale: 0.76,
    parts: mound(1.3, [
      { part: 'chicks', shape: 'circle', x: -0.3, y: 0.2, r: 0.16, fill: 'team-light' },
      { part: 'chicks', shape: 'circle', x: 0.2, y: 0.3, r: 0.16, fill: 'team-light' },
      { part: 'chicks', shape: 'circle', x: 0.25, y: -0.25, r: 0.16, fill: 'team-light' },
      { part: 'chicks', shape: 'circle', x: -0.2, y: -0.3, r: 0.16, fill: 'team-light' },
    ]),
    anim: { idle: [{ part: 'chicks', period: 0.5, keys: [{ t: 0, dx: 0 }, { t: 0.5, dx: 0.04 }, { t: 1, dx: 0 }] }] },
  },
  sound: { ready: chirp(3600), death: buildingSounds(3000).death! },
});

export const dovecote = b.building({
  name: 'Swelling Dovecote',
  desc: 'A sap-soaked pigeon loft. Lets Flitterlings swell into Blastdoves.',
  role: 'utility', footprint: 'small', hp: 600, armor: 1, requires: ['roost'],
  art: {
    scale: 0.9,
    parts: [
      { part: 'loft', shape: 'rect', x: -1.1, y: -1.1, w: 2.2, h: 2.2, round: 0.25, fill: '#8a6a42', stroke: '#3d2914', width: 0.06 },
      { part: 'roof', shape: 'poly', points: [[0, 1.1], [1.1, 0], [0, -1.1], [-1.1, 0]], fill: 'team-dark' },
      { part: 'sacs', shape: 'circle', x: 0.4, y: 0.4, r: 0.22, fill: '#9de05a' },
      { part: 'sacs', shape: 'circle', x: -0.4, y: -0.4, r: 0.22, fill: '#9de05a' },
      { part: 'sacs', shape: 'circle', x: 0.4, y: -0.4, r: 0.18, fill: '#9de05a' },
    ],
    anim: { idle: [pulse('sacs', 1.2, 1.2)] },
  },
  sound: buildingSounds(900),
});

export const owlery = b.building({
  name: 'Hollow Owlery',
  desc: 'A hollow oak where owls learn silence. Unlocks Hushwing Owls and researches Night Snare.',
  role: 'research', footprint: 'medium', hp: 900, armor: 1, requires: ['great-nest'],
  art: {
    scale: 0.76,
    parts: [
      { part: 'trunk', shape: 'circle', x: 0, y: 0, r: 1.3, fill: '#4a3420', stroke: '#2a1a0c', width: 0.06 },
      { part: 'hollow', shape: 'ellipse', x: 0.2, y: 0, rx: 0.55, ry: 0.7, fill: '#120c06' },
      { part: 'eyes', shape: 'circle', x: 0.3, y: 0.2, r: 0.12, fill: '#f0a020' },
      { part: 'eyes', shape: 'circle', x: 0.3, y: -0.2, r: 0.12, fill: '#f0a020' },
      { part: 'band', shape: 'circle', x: 0, y: 0, r: 1.15, stroke: 'team', width: 0.08 },
    ],
    anim: { idle: [{ part: 'eyes', period: 4, keys: [{ t: 0, scale: 1 }, { t: 0.9, scale: 1 }, { t: 0.95, scale: 0.5 }, { t: 1, scale: 1 }] }] },
  },
  sound: { ready: hoot(400), death: buildingSounds(700).death! },
});

export const aerie = b.building({
  name: 'Cliff Aerie',
  desc: 'A crag of raptor nests. Trains Woodpeckers, Herons, Owls, Hawks and Pelicans; at tier 3, Hawks can grow into Skytalon Eagles.',
  role: 'production', footprint: 'medium', hp: 1100, armor: 1, requires: ['great-nest'],
  trains: ['woodpecker', 'heron', 'owl', 'hawk', 'pelican'],
  art: {
    scale: 0.76,
    parts: [
      { part: 'crag', shape: 'poly', points: [[-1.3, -0.9], [-0.4, -1.3], [0.9, -1.0], [1.3, 0.2], [0.6, 1.3], [-0.8, 1.0], [-1.3, 0.2]], fill: '#7a7468', stroke: '#4a453c', width: 0.06 },
      ...mound(0.75),
      feather(0.9, 0.2, 70), feather(-0.6, -0.9, 20),
    ],
    anim: { idle: [wobble('feathers', 2.6, 10)] },
  },
  sound: { ready: [{ wave: 'saw', freq: [2600, 1800], duration: 0.4, gain: 0.25, filter: { type: 'highpass', freq: 1200 } }], death: buildingSounds(1200).death! },
});

export const stompingGround = b.building({
  name: 'Stomping Ground',
  desc: 'Trampled earth where the flock\'s only ground titan is raised. Trains Ostriches.',
  role: 'production', footprint: 'large', hp: 1600, armor: 2, requires: ['elder-nest'], trains: ['ostrich'],
  art: {
    scale: 0.68,
    parts: [
      { part: 'earth', shape: 'circle', x: 0, y: 0, r: 1.45, fill: '#9a7a52', stroke: 'team', width: 0.1 },
      ...[[0.6, 0.5], [-0.5, 0.6], [-0.6, -0.4], [0.5, -0.6], [0, 0]].map(([x, y]): Shape => ({
        part: 'tracks', shape: 'poly', points: [[x! - 0.15, y! - 0.15], [x! + 0.25, y!], [x! - 0.15, y! + 0.15], [x! - 0.05, y!]], fill: '#4f3a22',
      })),
      { part: 'plume', shape: 'ellipse', x: 0, y: 0, rx: 0.34, ry: 0.16, fill: '#f2eee6' },
    ],
    anim: { idle: [pulse('tracks', 1.2, 1.08)] },
  },
  sound: { ready: [{ wave: 'sine', freq: [80, 50], duration: 0.5, gain: 0.6 }], death: buildingSounds(500).death! },
});

export const skyThrone = b.building({
  name: 'Sky Throne',
  desc: 'A storm-wreathed pinnacle where a single Stormcrown Roc may be trained.',
  role: 'production', footprint: 'large', hp: 1800, armor: 2, requires: ['elder-nest'], trains: ['roc'],
  art: {
    scale: 0.66,
    parts: [
      { part: 'spire', shape: 'poly', points: [[0, 1.5], [0.5, 0.5], [1.5, 0], [0.5, -0.5], [0, -1.5], [-0.5, -0.5], [-1.5, 0], [-0.5, 0.5]], fill: '#5a6478', stroke: '#2c3550', width: 0.06 },
      { part: 'throne', shape: 'circle', x: 0, y: 0, r: 0.6, fill: 'team', stroke: '#f0d040', width: 0.08 },
      { part: 'egg', shape: 'ellipse', x: 0, y: 0, rx: 0.32, ry: 0.24, fill: '#e8f0ff' },
      { part: 'bolt', shape: 'poly', points: [[0.9, 0.5], [1.1, 0.8], [1.0, 0.75], [1.2, 1.1], [0.95, 0.85], [1.05, 0.88]], fill: '#9ad8ff' },
    ],
    anim: { idle: [pulse('egg', 2, 1.1), { part: 'bolt', period: 3, keys: [{ t: 0, scale: 0.5 }, { t: 0.1, scale: 1.3 }, { t: 0.2, scale: 0.5 }, { t: 1, scale: 0.5 }] }] },
  },
  sound: { ready: [...hoot(200), { wave: 'noise', duration: 0.6, gain: 0.3, filter: { type: 'lowpass', freq: 400 } }], death: buildingSounds(500).death! },
});

export const thornbriar = b.building({
  name: 'Thornbriar',
  desc: 'A woven thorn turret guarding the rookery. Shoots barbed spines at ground attackers.',
  role: 'defense', footprint: 'small', hp: 400, armor: 1, requires: ['roost'],
  weapons: [{ name: 'Thorn Spit', damage: 16, cooldown: 1.2, range: 7, targets: 'ground', bonus: { armored: 6 }, projectile: { speed: 15, look: 'spike' } }],
  art: {
    scale: 0.71,
    parts: [
      { part: 'bush', shape: 'circle', x: 0, y: 0, r: 1.1, fill: '#3f6a2a', stroke: '#24401a', width: 0.06 },
      ...[0, 60, 120, 180, 240, 300].map((deg): Shape => {
        const a = (deg * Math.PI) / 180;
        return { part: 'thorns', shape: 'poly', points: [[Math.round(Math.cos(a) * 85) / 100, Math.round(Math.sin(a) * 85) / 100], [Math.round(Math.cos(a) * 140) / 100, Math.round(Math.sin(a) * 140) / 100], [Math.round(Math.cos(a + 0.3) * 90) / 100, Math.round(Math.sin(a + 0.3) * 90) / 100]], fill: '#d8c890' };
      }),
      { part: 'mouth', shape: 'circle', x: 0.3, y: 0, r: 0.35, fill: 'team', stroke: '#24401a', width: 0.04 },
    ],
    anim: { idle: [pulse('bush', 2.2, 1.04)], attack: [recoil('mouth', 0.4, -0.2), pulse('thorns', 0.4, 1.1)] },
  },
  sound: { attack: [{ wave: 'noise', duration: 0.1, gain: 0.35, filter: { type: 'highpass', freq: 2500 } }, { wave: 'triangle', freq: [900, 300], duration: 0.12, gain: 0.25 }], ...buildingSounds(1000) },
});

export const quillSpire = b.building({
  name: 'Quill Spire',
  desc: 'A bristling spire of hardened flight feathers that volleys quills at anything in the air.',
  role: 'defense', footprint: 'small', hp: 400, armor: 0, requires: ['roost'],
  weapons: [{ name: 'Quill Volley', damage: 9, hits: 2, cooldown: 1.0, range: 7, targets: 'air', bonus: { light: 4 }, projectile: { speed: 18, look: 'feather' } }],
  art: {
    scale: 0.83,
    parts: [
      { part: 'base', shape: 'circle', x: 0, y: 0, r: 1.0, fill: '#6b4a2b', stroke: '#3d2914', width: 0.06 },
      ...[0, 45, 90, 135, 180, 225, 270, 315].map((deg): Shape => ({ part: 'quills', shape: 'ellipse', x: 0, y: 0, rx: 1.2, ry: 0.1, rotate: deg / 2, fill: 'team-light', stroke: '#00000044', width: 0.02 })),
      { part: 'core', shape: 'circle', x: 0, y: 0, r: 0.35, fill: 'team' },
    ],
    anim: { idle: [wobble('quills', 3, 6)], attack: [pulse('quills', 0.3, 1.12), recoil('core', 0.3, -0.1)] },
  },
  sound: { attack: [{ wave: 'noise', duration: 0.15, gain: 0.3, filter: { type: 'bandpass', freq: 3000 } }, { wave: 'sine', freq: [3000, 4500], duration: 0.08, gain: 0.2 }], ...buildingSounds(2200) },
});
