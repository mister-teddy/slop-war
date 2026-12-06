const e=`// Airfield craft: biplanes, balloons, gunships and the Iron Mama flagship.
import { area, damage, delay, mode, status } from '@slopwar/api';
import { b } from '../ids.ts';
import { C, S, bearHead, bob, breathe, recoil, spin, sway } from '../art.ts';

export const barnstormer = b.unit({
  name: 'Barnstormer',
  desc: 'Bear ace in a biplane. Long-range rockets against air; strafes ground targets.',
  tier: 2, from: 'airfield', requires: ['armory'],
  supply: 2, hp: 135, armor: 0, speed: 3.85, sight: 10, size: 'medium', air: true, attributes: ['armored', 'mech'],
  weapons: [
    { name: 'Prop Rockets', damage: 10, hits: 2, cooldown: 2, range: 9, targets: 'air', bonus: { armored: 4 }, projectile: { speed: 16, look: 'spike' } },
    { name: 'Strafing Guns', damage: 12, cooldown: 1.4, range: 5, targets: 'ground' },
  ],
  art: {
    parts: [
      { part: 'wing', shape: 'rect', x: -0.2, y: -1.3, w: 0.55, h: 2.6, round: 0.3, fill: 'team', stroke: C.darkWood, width: 0.04 },
      { part: 'wing', shape: 'line', from: [0.05, -1.2], to: [0.05, 1.2], stroke: C.darkWood, width: 0.03 },
      { part: 'tail', shape: 'poly', points: [[-1.2, -0.45], [-0.85, 0], [-1.2, 0.45], [-1.05, 0]], fill: 'team-dark' },
      { part: 'fuselage', shape: 'ellipse', x: -0.15, y: 0, rx: 1.05, ry: 0.25, fill: C.wood, stroke: C.darkWood, width: 0.04 },
      ...bearHead(-0.25, 0, 0.6, C.brown, 'head', C.darkBrown),
      { part: 'goggles', shape: 'line', from: [-0.17, -0.1], to: [-0.17, 0.1], stroke: C.glass, width: 0.06 },
      { part: 'prop', shape: 'rect', x: 0.9, y: -0.45, w: 0.06, h: 0.9, fill: C.darkSteel },
      { part: 'nose', shape: 'circle', x: 0.93, y: 0, r: 0.08, fill: C.brass },
    ],
    anim: {
      idle: [spin('prop', 0.15), bob('fuselage', 1.4, 0.03)],
      move: [spin('prop', 0.1), sway('wing', 1.2, 4)],
      attack: [spin('prop', 0.1), recoil('fuselage', 0.4, 0.06)],
    },
  },
  sound: { attack: S.rockets, death: S.crash, ready: S.horn },
});

export const bearloon = b.unit({
  name: 'Bearloon',
  desc: 'Bear-shaped hot-air balloon with a roomy basket. Carries 8 slots: infantry take 1, bikes 2, Kodiaks 4.',
  tier: 2, from: 'airfield', requires: ['armory'], gas: 'low',
  supply: 2, hp: 150, armor: 1, speed: 3.5, sight: 8, size: 'large', air: true, attributes: ['armored', 'mech'],
  cargo: 8,
  art: {
    parts: [
      { part: 'basket', shape: 'rect', x: -0.55, y: -0.45, w: 0.9, h: 0.9, round: 0.15, fill: C.wood, stroke: C.darkWood, width: 0.05 },
      { part: 'balloon', shape: 'circle', x: -0.35, y: -0.88, r: 0.28, fill: 'team-dark' },
      { part: 'balloon', shape: 'circle', x: -0.35, y: 0.88, r: 0.28, fill: 'team-dark' },
      { part: 'balloon', shape: 'circle', x: -0.1, y: 0, r: 1.0, fill: 'team', stroke: C.nose, width: 0.04 },
      { part: 'balloon', shape: 'line', from: [-1.05, 0], to: [0.85, 0], stroke: 'team-light', width: 0.05 },
      { part: 'balloon', shape: 'ellipse', x: 0.55, y: 0, rx: 0.35, ry: 0.28, fill: C.muzzle },
      { part: 'balloon', shape: 'circle', x: 0.85, y: 0, r: 0.1, fill: C.nose },
      { part: 'balloon', shape: 'circle', x: 0.3, y: -0.3, r: 0.08, fill: C.nose },
      { part: 'balloon', shape: 'circle', x: 0.3, y: 0.3, r: 0.08, fill: C.nose },
    ],
    anim: {
      idle: [bob('balloon', 2.5, 0.06), breathe('balloon', 3)],
      move: [sway('balloon', 2, 4)],
    },
  },
  sound: { death: S.crash, ready: S.steam },
});

const anchorCannon = { name: 'Anchor Cannon', damage: 60, cooldown: 1.14, range: 9, targets: 'ground' as const, projectile: { speed: 30, look: 'shell' as const } };

export const hoverbear = b.unit({
  name: 'Hoverbear',
  desc: 'Twin-rotor gunship. Flak pods shred groups of flyers; anchors over a zone to pound ground units with its cannon.',
  tier: 3, from: 'airfield', requires: ['science-lab'],
  supply: 4, hp: 320, armor: 1, speed: 4.7, sight: 10, size: 'large', air: true, attributes: ['armored', 'mech'],
  weapons: [{ name: 'Flak Pods', damage: 6, hits: 2, cooldown: 1.29, range: 6, targets: 'air', splash: { radius: 1.2 }, projectile: { speed: 18, look: 'spike' } }],
  modes: {
    flying: { name: 'Flying', switchTime: 1.8 },
    anchored: { name: 'Anchored', switchTime: 1.8, speed: 0, armor: 2, weapons: [anchorCannon] },
  },
  abilities: {
    anchor: { name: 'Anchor Down', desc: 'Hover in place and pound ground targets; cannot move or hit air.', target: 'self', effect: mode('anchored') },
    'lift-anchor': { name: 'Lift Anchor', desc: 'Pull the anchor up and fly again.', target: 'self', effect: mode('flying') },
  },
  art: {
    parts: [
      { part: 'hull', shape: 'ellipse', x: 0, y: 0, rx: 0.95, ry: 0.5, fill: 'team', stroke: C.darkSteel, width: 0.05 },
      { part: 'hull', shape: 'rect', x: -1.3, y: -0.1, w: 0.5, h: 0.2, fill: C.darkSteel },
      { part: 'pods', shape: 'rect', x: -0.3, y: -0.75, w: 0.6, h: 0.2, round: 0.5, fill: C.darkSteel },
      { part: 'pods', shape: 'rect', x: -0.3, y: 0.55, w: 0.6, h: 0.2, round: 0.5, fill: C.darkSteel },
      ...bearHead(0.45, 0, 0.8, C.grizzly, 'head', C.brass),
      { part: 'rotor-front', shape: 'line', from: [0.4, -0.8], to: [0.4, 0.8], stroke: C.steel, width: 0.07 },
      { part: 'rotor-back', shape: 'line', from: [-0.6, -0.8], to: [-0.6, 0.8], stroke: C.steel, width: 0.07 },
    ],
    anim: {
      idle: [spin('rotor-front', 0.12), spin('rotor-back', 0.14), bob('hull', 1.2, 0.03)],
      move: [spin('rotor-front', 0.1), spin('rotor-back', 0.11)],
      attack: [spin('rotor-front', 0.12), recoil('pods', 0.4, 0.08)],
    },
  },
  sound: { attack: S.rockets, death: S.crash, ready: S.steam, ability: { anchor: S.clank, 'lift-anchor': S.clank } },
});

export const ironMama = b.unit({
  name: 'Iron Mama',
  desc: 'Armored flagship with a mama bear figurehead. Broadside batteries hit ground and air; the Grand Cannon (researched) obliterates one target; the Rally Horn spurs nearby bears on.',
  tier: 3, from: 'airfield', requires: ['science-lab'], limit: 1, gas: 'high',
  supply: 8, hp: 820, armor: 3, speed: 2.6, sight: 12, size: 'massive', air: true, attributes: ['armored', 'mech', 'massive'],
  energy: { max: 200, start: 50 },
  weapons: [{ name: 'Broadside Batteries', damage: 8, cooldown: 0.25, range: 6, targets: 'both' }],
  abilities: {
    'grand-cannon': {
      name: 'Grand Cannon', desc: 'After a 1.5 second charge, deals 240 damage to one target.',
      target: 'enemy', range: 10, energy: 125, research: 'grand-cannon',
      effect: delay(1.5, damage(240)),
    },
    'rally-horn': {
      name: 'Rally Horn', desc: 'Allies within 4 tiles deal 20 % more damage for 8 seconds.',
      target: 'self', cooldown: 45, effect: area(4, 'allies', status({ damage: 0.2 }, 8)),
    },
  },
  art: {
    parts: [
      { part: 'hull', shape: 'poly', points: [[1.5, 0], [0.9, -0.75], [-1.3, -0.8], [-1.5, 0], [-1.3, 0.8], [0.9, 0.75]], fill: C.darkSteel, stroke: C.nose, width: 0.05 },
      { part: 'hull', shape: 'rect', x: -1.2, y: -0.55, w: 1.9, h: 1.1, round: 0.2, fill: 'team' },
      { part: 'hull', shape: 'line', from: [-1.2, 0], to: [0.7, 0], stroke: 'team-dark', width: 0.06 },
      { part: 'stacks', shape: 'circle', x: -0.8, y: -0.3, r: 0.16, fill: C.nose },
      { part: 'stacks', shape: 'circle', x: -0.8, y: 0.3, r: 0.16, fill: C.nose },
      { part: 'guns', shape: 'rect', x: -0.9, y: -0.95, w: 0.18, h: 0.2, fill: C.brass },
      { part: 'guns', shape: 'rect', x: -0.4, y: -0.95, w: 0.18, h: 0.2, fill: C.brass },
      { part: 'guns', shape: 'rect', x: 0.1, y: -0.95, w: 0.18, h: 0.2, fill: C.brass },
      { part: 'guns', shape: 'rect', x: -0.9, y: 0.75, w: 0.18, h: 0.2, fill: C.brass },
      { part: 'guns', shape: 'rect', x: -0.4, y: 0.75, w: 0.18, h: 0.2, fill: C.brass },
      { part: 'guns', shape: 'rect', x: 0.1, y: 0.75, w: 0.18, h: 0.2, fill: C.brass },
      { part: 'grand-cannon', shape: 'rect', x: -0.3, y: -0.12, w: 1.4, h: 0.24, fill: C.nose },
      { part: 'grand-cannon', shape: 'circle', x: -0.3, y: 0, r: 0.3, fill: C.steel, stroke: C.nose, width: 0.04 },
      ...bearHead(1.0, 0, 0.9, C.brass, 'figurehead'),
    ],
    anim: {
      idle: [bob('hull', 3, 0.04), breathe('stacks', 1.2), bob('figurehead', 3, 0.04)],
      move: [bob('hull', 2, 0.05), breathe('stacks', 0.6), bob('figurehead', 2, 0.05)],
      attack: [recoil('guns', 0.25, 0.05), recoil('grand-cannon', 1, 0.2)],
    },
  },
  sound: { attack: S.guns, death: S.crash, ready: S.horn, ability: { 'grand-cannon': S.boulder, 'rally-horn': S.horn } },
});
`;export{e as default};
