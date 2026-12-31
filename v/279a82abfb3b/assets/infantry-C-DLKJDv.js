const e=`// Bunkhouse bears: the worker, riflemen, medics and armored grizzlies.
import { area, damage, delay, drain, heal, sequence, shields, status } from '@slopwar/api';
import { b } from '../ids.ts';
import { C, S, bearHead, bob, breathe, lunge, paws, recoil, walk } from '../art.ts';

export const hardhat = b.unit({
  name: 'Hardhat',
  desc: 'Young brown bear in a hard hat. Gathers, constructs buildings (staying until they are done) and repairs machines with a blowtorch.',
  tier: 1, from: 'grand-lodge', worker: true,
  supply: 1, hp: 45, armor: 0, speed: 3.9, sight: 8, size: 'small', attributes: ['light', 'bio', 'mech'],
  weapons: [{ name: 'Blowtorch', damage: 5, cooldown: 1.07, range: 0.5, targets: 'ground' }],
  art: {
    parts: [
      { part: 'body', shape: 'ellipse', x: -0.15, y: 0, rx: 0.55, ry: 0.5, fill: C.brown },
      { part: 'body', shape: 'rect', x: -0.45, y: -0.38, w: 0.5, h: 0.76, round: 0.2, fill: 'team-dark' },
      ...paws(0.3, 0.42, 0.14, C.brown),
      { part: 'torch', shape: 'rect', x: 0.35, y: 0.32, w: 0.45, h: 0.1, fill: C.steel },
      { part: 'torch', shape: 'circle', x: 0.85, y: 0.37, r: 0.06, fill: C.fire },
      ...bearHead(0.25, 0, 1, C.brown, 'head', 'team'),
    ],
    anim: {
      idle: [bob('head'), breathe('body')],
      move: walk(0.45),
      attack: [lunge('torch', 0.5, 0.1), bob('head', 0.5, 0.02)],
    },
  },
  sound: { attack: S.torch, death: S.growl, ready: S.clank },
});

export const ranger = b.unit({
  name: 'Ranger',
  desc: 'Black bear rifleman. Hits ground and air. Honey Rush (researched): a sugar burst of speed and fire rate.',
  tier: 1, from: 'bunkhouse',
  supply: 1, hp: 45, armor: 0, speed: 3.15, sight: 9, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Bramble Rifle', damage: 6, cooldown: 0.61, range: 5, targets: 'both' }],
  abilities: {
    'honey-rush': {
      name: 'Honey Rush', desc: 'Gulps a honey flask: +40 % attack speed and +40 % movement speed for 6 seconds.',
      target: 'self', cooldown: 30, research: 'honey-rush',
      effect: status({ attackSpeed: 0.4, speed: 0.4 }, 6),
    },
  },
  art: {
    parts: [
      { part: 'body', shape: 'ellipse', x: -0.15, y: 0, rx: 0.55, ry: 0.5, fill: C.black },
      { part: 'body', shape: 'rect', x: -0.5, y: -0.4, w: 0.55, h: 0.8, round: 0.25, fill: 'team' },
      ...paws(0.3, 0.42, 0.14, C.black),
      { part: 'rifle', shape: 'rect', x: 0.1, y: -0.48, w: 0.95, h: 0.1, fill: C.darkWood },
      { part: 'rifle', shape: 'rect', x: 0.75, y: -0.47, w: 0.45, h: 0.06, fill: C.darkSteel },
      ...bearHead(0.25, 0, 0.95, C.black, 'head', 'team-light'),
    ],
    anim: {
      idle: [bob('head'), breathe('body')],
      move: walk(0.45),
      attack: [recoil('rifle', 0.3, 0.1)],
    },
  },
  sound: { attack: S.rifle, death: S.growl, ready: S.whistle, ability: { 'honey-rush': S.heal } },
});

export const honeyMedic = b.unit({
  name: 'Honey Medic',
  desc: 'Sun bear field medic. Automatically patches up nearby allies with honey bandages (costs energy).',
  tier: 1, from: 'bunkhouse', requires: ['workshop'],
  supply: 1, hp: 60, armor: 1, speed: 3.15, sight: 9, size: 'small', attributes: ['light', 'bio'],
  energy: { max: 200, start: 50 },
  abilities: {
    bandage: {
      name: 'Honey Bandage', desc: 'Heals an ally for 20.', target: 'ally', range: 4, energy: 10, autocast: true,
      effect: heal(20),
    },
  },
  art: {
    parts: [
      { part: 'body', shape: 'ellipse', x: -0.15, y: 0, rx: 0.55, ry: 0.5, fill: C.sun },
      { part: 'body', shape: 'rect', x: -0.5, y: -0.4, w: 0.55, h: 0.8, round: 0.25, fill: '#f4f1ea' },
      { part: 'body', shape: 'rect', x: -0.3, y: -0.06, w: 0.2, h: 0.12, fill: 'team' },
      { part: 'body', shape: 'rect', x: -0.26, y: -0.1, w: 0.12, h: 0.2, fill: 'team' },
      ...paws(0.3, 0.42, 0.14, C.sun),
      { part: 'jar', shape: 'circle', x: 0.55, y: 0.45, r: 0.16, fill: C.honey, stroke: C.darkWood, width: 0.03 },
      ...bearHead(0.25, 0, 0.95, C.sun, 'head', 'team-light'),
    ],
    anim: {
      idle: [bob('head'), breathe('body')],
      move: walk(0.45),
      attack: [lunge('jar', 0.8, 0.12)],
    },
  },
  sound: { death: S.growl, ready: S.heal, ability: { bandage: S.heal } },
});

export const grizzly = b.unit({
  name: 'Grizzly',
  desc: 'Armored grizzly with a sap launcher. Sticky shells slow their targets; strong against armored ground. Roars to slow everything nearby.',
  tier: 2, from: 'bunkhouse', requires: ['armory'],
  supply: 2, hp: 125, armor: 1, speed: 3.15, sight: 10, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{
    name: 'Sap Launcher', damage: 10, cooldown: 1.07, range: 6, targets: 'ground', bonus: { armored: 10 },
    slow: { amount: 0.5, duration: 1.07 }, projectile: { speed: 22, look: 'spit' },
  }],
  abilities: {
    roar: {
      name: 'Timber Roar', desc: 'Enemies within 3 tiles are slowed by 40 % for 3 seconds.',
      target: 'self', cooldown: 25, effect: area(3, 'enemies', status({ speed: -0.4 }, 3)),
    },
  },
  art: {
    parts: [
      { part: 'body', shape: 'ellipse', x: -0.2, y: 0, rx: 0.75, ry: 0.65, fill: C.grizzly },
      { part: 'body', shape: 'poly', points: [[-0.7, -0.5], [0.05, -0.55], [0.05, 0.55], [-0.7, 0.5]], fill: C.steel, stroke: C.darkSteel, width: 0.04 },
      { part: 'body', shape: 'rect', x: -0.55, y: -0.15, w: 0.5, h: 0.3, fill: 'team' },
      ...paws(0.35, 0.55, 0.18, C.grizzly),
      { part: 'launcher', shape: 'rect', x: -0.1, y: 0.45, w: 1.1, h: 0.2, round: 0.3, fill: C.darkSteel },
      { part: 'launcher', shape: 'circle', x: 1.0, y: 0.55, r: 0.1, fill: C.honey },
      ...bearHead(0.35, 0, 1.15, C.grizzly),
    ],
    anim: {
      idle: [bob('head', 2), breathe('body', 2.4)],
      move: walk(0.55, 0.18),
      attack: [recoil('launcher', 0.5, 0.15)],
    },
  },
  sound: { attack: S.sap, death: S.growl, ready: S.roar, ability: { roar: S.roar } },
});

export const spiritBear = b.unit({
  name: 'Spirit Bear',
  desc: 'White-furred ghost of the rainforest. Fades from sight, lines up a bio target for one deadly shot, and its Static Pulse strips shields and drains energy.',
  tier: 3, from: 'bunkhouse', requires: ['science-lab'], gas: 'high',
  supply: 3, hp: 100, armor: 0, speed: 3.94, sight: 11, size: 'medium', attributes: ['bio'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Spirit Rifle', damage: 10, cooldown: 1.07, range: 6, targets: 'both', bonus: { light: 10 } }],
  abilities: {
    shroud: {
      name: 'Spirit Shroud', desc: 'Fades from sight for 12 seconds.', target: 'self', energy: 50,
      effect: status({ cloak: true }, 12),
    },
    'steady-shot': {
      name: 'Steady Shot', desc: 'Aims for 1.5 seconds, then deals 170 damage to a bio unit.',
      target: 'enemy', range: 10, energy: 50, only: { attributes: ['bio'] }, effect: delay(1.5, damage(170)),
    },
    'static-pulse': {
      name: 'Static Pulse', desc: 'Everything in the area, yours too, loses up to 100 shields and 100 energy.',
      target: 'point', range: 10, energy: 75, effect: area(1.5, 'all', sequence(shields(-100), drain(100))),
    },
  },
  art: {
    parts: [
      { part: 'body', shape: 'ellipse', x: -0.15, y: 0, rx: 0.58, ry: 0.52, fill: C.canvas },
      { part: 'body', shape: 'rect', x: -0.55, y: -0.4, w: 0.5, h: 0.8, round: 0.25, fill: 'team' },
      ...paws(0.3, 0.44, 0.14, C.canvas),
      { part: 'rifle', shape: 'rect', x: 0.05, y: -0.5, w: 1.15, h: 0.09, fill: C.darkSteel },
      { part: 'rifle', shape: 'rect', x: 0.35, y: -0.56, w: 0.32, h: 0.06, fill: C.glass },
      ...bearHead(0.25, 0, 0.95, C.canvas, 'head', 'team-dark'),
    ],
    anim: {
      idle: [bob('head'), breathe('body')],
      move: walk(0.42),
      attack: [recoil('rifle', 0.35, 0.12)],
    },
  },
  sound: { attack: S.rifle, death: S.growl, ready: S.whistle, ability: { shroud: S.steam, 'steady-shot': S.cannon, 'static-pulse': S.sap } },
});
`;export{e as default};
