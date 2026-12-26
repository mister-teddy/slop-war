const e=`// Bunkhouse bears: the worker, riflemen, axemen, medics, beekeepers, armored grizzlies and spirit snipers.
import { area, damage, delay, heal, line, linearGradient, radialGradient, sequence, status, zone, type Shape, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import { C, FUR, S, bearAnim, bearHead, brass, flash, furBody, glow, lunge, metal, muzzle, paws, pulse, recoil, rivets, sway } from '../art.ts';

export const hardhat = b.unit({
  name: 'Hardhat',
  desc: 'Young brown bear in a hard hat. Gathers, constructs buildings (staying until they are done) and repairs machines with a blowtorch.',
  tier: 1, from: 'grand-lodge', worker: true,
  supply: 1, hp: 45, armor: 0, speed: 3.9, sight: 8, size: 'small', attributes: ['light', 'bio', 'mech'],
  weapons: [{ name: 'Blowtorch', damage: 5, cooldown: 1.07, range: 0.5, targets: 'ground' }],
  art: {
    parts: [
      { part: 'body', shape: 'rect', x: -0.95, y: -0.38, w: 0.42, h: 0.76, round: 0.18, fill: linearGradient([-0.95, -0.4], [-0.5, 0.4], [C.wood, C.darkWood]), stroke: C.ink, width: 0.03 },
      { part: 'body', shape: 'line', from: [-0.9, -0.2], to: [-0.58, -0.2], stroke: C.darkWood, width: 0.04 },
      furBody(-0.2, 0, 0.62, 0.6, FUR.brown),
      { part: 'body', shape: 'rect', x: -0.6, y: -0.56, w: 0.5, h: 1.12, round: 0.2, fill: 'team-dark', stroke: C.ink, width: 0.02 },
      { part: 'body', shape: 'line', from: [-0.35, -0.56], to: [-0.35, 0.56], stroke: C.honey, width: 0.06 },
      ...paws(0.35, 0.5, 0.16, FUR.brown),
      { part: 'torch', shape: 'rect', x: 0.3, y: 0.42, w: 0.6, h: 0.12, round: 0.3, fill: metal(0.6, 0.48, 0.3), stroke: C.ink, width: 0.02 },
      { part: 'torch', shape: 'rect', x: 0.3, y: 0.38, w: 0.16, h: 0.2, round: 0.2, fill: C.copper },
      { part: 'spark', shape: 'poly', points: [[0.9, 0.48], [1.25, 0.36], [1.05, 0.48], [1.3, 0.6]], fill: C.flame, stroke: C.fire, width: 0.03 },
      ...bearHead(0.32, 0, 1.05, FUR.brown, 'hardhat'),
    ],
    anim: bearAnim({
      hidden: ['spark'],
      attack: [lunge('torch', 0.5, 0.1), { part: 'spark', period: 0.12, keys: [{ t: 0, scale: 0.7, alpha: 1 }, { t: 0.5, scale: 1.3, alpha: 0.7 }, { t: 1, scale: 0.7, alpha: 1 }] }],
    }),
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
      { part: 'body', shape: 'rect', x: -0.98, y: -0.32, w: 0.4, h: 0.64, round: 0.2, fill: linearGradient([-1, -0.3], [-0.6, 0.3], ['#7d8f4a', '#4a5a28']), stroke: C.ink, width: 0.03 },
      { part: 'body', shape: 'circle', x: -0.78, y: 0.42, r: 0.13, fill: C.honey, stroke: C.darkBrass, width: 0.03 },
      furBody(-0.2, 0, 0.6, 0.58, FUR.black),
      { part: 'body', shape: 'rect', x: -0.62, y: -0.54, w: 0.52, h: 1.08, round: 0.22, fill: 'team', stroke: C.ink, width: 0.02 },
      { part: 'body', shape: 'line', from: [-0.5, -0.54], to: [-0.5, 0.54], stroke: 'team-dark', width: 0.05 },
      { part: 'body', shape: 'line', from: [-0.3, -0.54], to: [-0.3, 0.54], stroke: 'team-dark', width: 0.05 },
      { part: 'body', shape: 'line', from: [-0.62, -0.2], to: [-0.1, -0.2], stroke: 'team-light', width: 0.04 },
      { part: 'body', shape: 'line', from: [-0.62, 0.2], to: [-0.1, 0.2], stroke: 'team-light', width: 0.04 },
      ...paws(0.32, 0.48, 0.15, FUR.black),
      { part: 'rifle', shape: 'rect', x: -0.05, y: -0.58, w: 0.85, h: 0.14, round: 0.3, fill: linearGradient([0, -0.58], [0, -0.44], [C.wood, C.darkWood]), stroke: C.ink, width: 0.02 },
      { part: 'rifle', shape: 'rect', x: 0.6, y: -0.55, w: 0.6, h: 0.08, fill: C.iron },
      { part: 'rifle', shape: 'rect', x: 0.25, y: -0.65, w: 0.35, h: 0.07, round: 0.5, fill: brass(0.42, -0.62, 0.2) },
      ...muzzle(1.22, -0.51, 0.5),
      ...bearHead(0.3, 0, 1, FUR.black, 'ranger'),
    ],
    anim: bearAnim({ hidden: ['flash'], attack: [recoil('rifle', 0.61, 0.12), flash('flash', 0.61)] }),
  },
  sound: { attack: S.rifle, death: S.growl, ready: S.whistle, ability: { 'honey-rush': S.heal } },
});

export const lumberjack = b.unit({
  name: 'Lumberjack',
  desc: 'Burly axe bear in a team plaid shirt. Chops buildings fast and fells a whole tree on a line of foes.',
  tier: 1, from: 'bunkhouse', requires: ['workshop'], gas: 'low',
  supply: 2, hp: 110, armor: 0, speed: 3.6, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Double Axe', damage: 11, cooldown: 1.1, range: 0.5, targets: 'ground', bonus: { structure: 9 } }],
  abilities: {
    timber: {
      name: 'Timber!', desc: 'Fells a tree on a 5-tile line: 30 damage and roots enemies for 1.5 seconds.',
      target: 'point', range: 5, cooldown: 22,
      effect: line(5, 1, 'enemies', sequence(damage(30), status({ root: true }, 1.5))),
    },
  },
  art: {
    parts: [
      furBody(-0.2, 0, 0.66, 0.64, FUR.grizzly),
      { part: 'body', shape: 'rect', x: -0.68, y: -0.6, w: 0.6, h: 1.2, round: 0.24, fill: 'team', stroke: C.ink, width: 0.02 },
      ...[-0.45, -0.15, 0.15, 0.45].map((y): Shape => ({ part: 'body', shape: 'line', from: [-0.68, y], to: [-0.08, y], stroke: 'team-dark', width: 0.07 })),
      ...[-0.55, -0.3].map((x): Shape => ({ part: 'body', shape: 'line', from: [x, -0.6], to: [x, 0.6], stroke: '#00000040', width: 0.06 })),
      { part: 'body', shape: 'line', from: [-0.62, -0.5], to: [-0.12, 0.5], stroke: C.darkWood, width: 0.08 },
      ...paws(0.36, 0.52, 0.17, FUR.grizzly),
      { part: 'axe', shape: 'rect', x: 0.0, y: 0.52, w: 1.05, h: 0.1, round: 0.4, fill: linearGradient([0, 0.52], [0, 0.62], [C.plank, C.darkWood]), stroke: C.ink, width: 0.02 },
      { part: 'axe', shape: 'poly', points: [[0.85, 0.32], [1.2, 0.26], [1.28, 0.57], [1.2, 0.88], [0.85, 0.82]], fill: metal(1.05, 0.57, 0.35), stroke: C.ink, width: 0.03 },
      { part: 'axe', shape: 'line', from: [1.22, 0.3], to: [1.22, 0.84], stroke: '#ffffff', width: 0.04 },
      ...bearHead(0.32, 0, 1.08, FUR.grizzly, 'cap'),
      { part: 'head', shape: 'curve', start: [0.6, -0.12], segments: [{ cp1: [0.72, 0], to: [0.6, 0.12] }], stroke: '#6a3e1c', width: 0.07 },
    ],
    anim: bearAnim({
      attack: [
        { part: 'axe', period: 1.1, keys: [{ t: 0, rotate: 40, dx: -0.1 }, { t: 0.3, rotate: -50, dx: 0.15 }, { t: 1, rotate: 40, dx: -0.1 }] },
        lunge('body', 1.1, 0.06),
      ],
    }),
  },
  sound: { attack: S.chop, death: S.growl, ready: S.roar, ability: { timber: S.timber } },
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
      { part: 'body', shape: 'rect', x: -0.98, y: -0.34, w: 0.42, h: 0.68, round: 0.2, fill: linearGradient([-1, -0.3], [-0.6, 0.3], ['#ffffff', '#cfcfcf']), stroke: C.ink, width: 0.03 },
      { part: 'body', shape: 'rect', x: -0.83, y: -0.05, w: 0.12, h: 0.1, fill: 'team' },
      { part: 'body', shape: 'rect', x: -0.81, y: -0.12, w: 0.08, h: 0.24, fill: 'team' },
      furBody(-0.2, 0, 0.6, 0.58, FUR.sun),
      { part: 'body', shape: 'rect', x: -0.62, y: -0.55, w: 0.52, h: 1.1, round: 0.24, fill: linearGradient([-0.6, -0.5], [-0.1, 0.5], ['#ffffff', '#dcdcdc']), stroke: C.ink, width: 0.02 },
      { part: 'body', shape: 'rect', x: -0.45, y: -0.1, w: 0.2, h: 0.2, round: 0.1, fill: 'team' },
      ...paws(0.32, 0.48, 0.15, FUR.sun),
      glow(0.62, 0.5, 0.42, '#ffc23a', 'aura'),
      { part: 'jar', shape: 'circle', x: 0.62, y: 0.5, r: 0.2, fill: brass(0.62, 0.5, 0.2), stroke: C.darkWood, width: 0.03 },
      { part: 'jar', shape: 'rect', x: 0.5, y: 0.28, w: 0.24, h: 0.08, round: 0.3, fill: C.darkWood },
      { part: 'jar', shape: 'circle', x: 0.56, y: 0.44, r: 0.05, fill: '#ffffffaa' },
      ...bearHead(0.3, 0, 1, FUR.sun, 'nurse'),
    ],
    anim: bearAnim({ idle: [pulse('aura', 1.8, 0.2)], move: [pulse('aura', 1, 0.2)], attack: [lunge('jar', 0.8, 0.12), pulse('aura', 0.4, 0.5)] }),
  },
  sound: { death: S.growl, ready: S.heal, ability: { bandage: S.heal } },
});

export const beekeeper = b.unit({
  name: 'Beekeeper',
  desc: 'Veiled honey bear with a smoker and a hive pack. Its bees sniff out hidden enemies; it looses stinging swarms and smokes foes half-blind.',
  tier: 2, from: 'bunkhouse', requires: ['armory'], gas: 'high',
  supply: 2, hp: 85, armor: 0, speed: 3.4, sight: 11, size: 'small', attributes: ['light', 'bio'],
  energy: { max: 200, start: 50 }, detector: true,
  abilities: {
    swarm: {
      name: 'Bee Swarm', desc: 'A buzzing cloud for 6 seconds: 10 damage per second, and enemies in it attack 25 % slower.',
      target: 'point', range: 7, energy: 75,
      effect: zone(2, 6, 'enemies', status({ dot: 10, attackSpeed: -0.25 }, 0.6)),
    },
    smoke: {
      name: 'Smoke Out', desc: 'A smoke puff that blinds enemies within 2.5 tiles for 4 seconds: they can only hit what is next to them.',
      target: 'point', range: 8, energy: 50,
      effect: area(2.5, 'enemies', status({ blind: true }, 4)),
    },
  },
  art: {
    parts: [
      { part: 'hive', shape: 'rect', x: -1.05, y: -0.42, w: 0.5, h: 0.84, round: 0.12, fill: linearGradient([-1.05, -0.4], [-0.55, 0.4], [C.honey, '#c98a1c']), stroke: C.ink, width: 0.03 },
      ...[-0.2, 0, 0.2].map((y): Shape => ({ part: 'hive', shape: 'line', from: [-1.05, y], to: [-0.55, y], stroke: '#8a5a12', width: 0.04 })),
      furBody(-0.2, 0, 0.6, 0.58, FUR.honey),
      { part: 'body', shape: 'rect', x: -0.62, y: -0.55, w: 0.52, h: 1.1, round: 0.24, fill: linearGradient([-0.6, -0.5], [-0.1, 0.5], [C.canvas, '#c9b88a']), stroke: C.ink, width: 0.02 },
      { part: 'body', shape: 'line', from: [-0.62, 0], to: [-0.1, 0], stroke: 'team', width: 0.08 },
      ...paws(0.32, 0.48, 0.15, [C.canvas, '#c9b88a']),
      { part: 'smoker', shape: 'rect', x: 0.4, y: 0.36, w: 0.4, h: 0.28, round: 0.3, fill: metal(0.6, 0.5, 0.25), stroke: C.ink, width: 0.02 },
      { part: 'smoker', shape: 'poly', points: [[0.8, 0.42], [1.0, 0.46], [1.0, 0.54], [0.8, 0.58]], fill: C.darkSteel },
      { part: 'smoke0', shape: 'circle', x: 1.1, y: 0.5, r: 0.12, fill: '#d8d8d8c0' },
      { part: 'smoke1', shape: 'circle', x: 1.1, y: 0.5, r: 0.1, fill: '#d8d8d8a0' },
      ...bearHead(0.3, 0, 1, FUR.honey, 'beekeeper'),
      ...[[-0.95, -0.75], [-0.55, 0.85], [0.6, -0.8]].flatMap(([x, y], i): Shape[] => [
        { part: \`bee\${i}\`, shape: 'ellipse', x: x!, y: y!, rx: 0.1, ry: 0.07, fill: C.honey, stroke: C.ink, width: 0.02 },
        { part: \`bee\${i}\`, shape: 'line', from: [x!, y! - 0.07], to: [x!, y! + 0.07], stroke: C.ink, width: 0.03 },
        { part: \`bee\${i}\`, shape: 'ellipse', x: x! - 0.02, y: y! - 0.1, rx: 0.06, ry: 0.04, fill: '#ffffffb0' },
      ]),
    ],
    anim: (() => {
      const bees = [0, 1, 2].map((i) => ({
        part: \`bee\${i}\`, period: 1.3 + i * 0.4,
        keys: [{ t: 0, dx: 0, dy: 0 }, { t: 0.25, dx: 0.15, dy: -0.1 }, { t: 0.5, dx: 0.05, dy: 0.15 }, { t: 0.75, dx: -0.15, dy: 0.05 }, { t: 1, dx: 0, dy: 0 }],
      }));
      const smoke = [0, 1].map((i) => ({ part: \`smoke\${i}\`, period: 1.4 + i * 0.5, keys: [{ t: 0, dx: 0, dy: 0, scale: 0.5, alpha: 0.9 }, { t: 1, dx: 0.3, dy: -0.4 + i * 0.6, scale: 1.8, alpha: 0 }] }));
      return bearAnim({ idle: [...bees, ...smoke], move: bees, attack: [...bees, ...smoke, lunge('smoker', 0.6, 0.1)] });
    })(),
  },
  sound: { death: S.growl, ready: S.buzz, ability: { swarm: S.buzz, smoke: S.steam } },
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
      furBody(-0.2, 0, 0.82, 0.74, FUR.grizzly),
      { part: 'body', shape: 'poly', points: [[-0.85, -0.58], [-0.05, -0.68], [0.1, 0], [-0.05, 0.68], [-0.85, 0.58]], fill: metal(-0.4, 0, 0.7), stroke: C.iron, width: 0.04 },
      { part: 'body', shape: 'rect', x: -0.7, y: -0.14, w: 0.62, h: 0.28, fill: 'team', stroke: C.ink, width: 0.02 },
      ...rivets([[-0.75, -0.45], [-0.75, 0.45], [-0.15, -0.55], [-0.15, 0.55], [-0.45, -0.5], [-0.45, 0.5]], 0.04, 'body'),
      ...paws(0.42, 0.6, 0.2, FUR.grizzly),
      { part: 'launcher', shape: 'rect', x: -0.2, y: 0.5, w: 1.2, h: 0.26, round: 0.3, fill: metal(0.4, 0.63, 0.6), stroke: C.ink, width: 0.03 },
      { part: 'launcher', shape: 'circle', x: -0.15, y: 0.63, r: 0.2, fill: brass(-0.15, 0.63, 0.2), stroke: C.ink, width: 0.02 },
      { part: 'launcher', shape: 'circle', x: -0.15, y: 0.63, r: 0.09, fill: C.honey },
      { part: 'launcher', shape: 'rect', x: 0.92, y: 0.48, w: 0.14, h: 0.3, round: 0.2, fill: C.brass },
      ...muzzle(1.15, 0.63, 0.8),
      ...bearHead(0.42, 0, 1.18, FUR.grizzly, 'helmet'),
    ],
    anim: bearAnim({ gait: 0.55, hidden: ['flash'], attack: [recoil('launcher', 1.07, 0.16), flash('flash', 1.07)] }),
  },
  sound: { attack: S.sap, death: S.growl, ready: S.roar, ability: { roar: S.roar } },
});

export const spiritBear = b.unit({
  name: 'Spirit Bear',
  desc: 'White-furred ghost of the rainforest. Fades from sight, lines up one deadly shot, and calls down the Aurora.',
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
    aurora: {
      name: 'Aurora Strike', desc: 'Calls the northern lights down on a spot: after 7 seconds, 160 damage (+100 to structures) to everything within 2.5 tiles, yours too.',
      target: 'point', range: 12, energy: 150, cooldown: 60,
      effect: delay(7, area(2.5, 'all', damage(160, { structure: 100 }))),
    },
  },
  art: {
    parts: [
      glow(-0.1, 0, 1.25, '#8ff5d8', 'spirit'),
      { part: 'body', shape: 'curve', start: [-0.1, -0.62], segments: [{ cp1: [-1.3, -0.7], cp2: [-1.3, 0.7], to: [-0.1, 0.62] }], closed: true, fill: linearGradient([-1, 0], [0, 0], ['team-dark', 'team']), stroke: C.ink, width: 0.03 },
      furBody(-0.15, 0, 0.58, 0.54, FUR.spirit),
      ...paws(0.32, 0.46, 0.15, FUR.spirit),
      { part: 'rifle', shape: 'rect', x: -0.1, y: -0.6, w: 1.25, h: 0.1, fill: C.iron, stroke: C.ink, width: 0.02 },
      { part: 'rifle', shape: 'rect', x: 0.3, y: -0.7, w: 0.42, h: 0.1, round: 0.5, fill: C.darkSteel },
      { part: 'rifle', shape: 'circle', x: 0.72, y: -0.65, r: 0.06, fill: '#8ff5d8' },
      ...muzzle(1.2, -0.55, 0.5),
      ...bearHead(0.28, 0, 0.98, FUR.spirit, 'hood'),
    ],
    anim: bearAnim({
      hidden: ['flash'],
      idle: [pulse('spirit', 2.4, 0.25)],
      move: [pulse('spirit', 1.2, 0.25), sway('body', 0.8, 3)],
      attack: [pulse('spirit', 0.5, 0.6), recoil('rifle', 1.07, 0.14), flash('flash', 1.07)],
    }),
  },
  sound: { attack: S.rifle, death: S.growl, ready: S.whistle, ability: { shroud: S.steam, 'steady-shot': S.cannon, aurora: S.aurora } },
});

export const mossback = b.unit({
  name: 'Mossback',
  desc: 'An old wild bear the clan never tamed, moss and ferns on its back and bees in its fur. Mauls up close, crushes one foe in a hug, and naps through any wound.',
  tier: 2, from: 'bunkhouse', requires: ['armory'], gas: 'low',
  supply: 3, hp: 240, armor: 1, speed: 3.6, sight: 9, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Maul', damage: 16, cooldown: 1.2, range: 0.5, targets: 'ground', splash: { radius: 0.6, falloff: 'linear' } }],
  abilities: {
    hug: {
      name: 'Bear Hug', desc: 'Grabs an enemy: 30 damage and it is stunned for 2 seconds.',
      target: 'enemy', range: 1, cooldown: 18, effect: sequence(damage(30), status({ stun: true }, 2)),
    },
    hibernate: {
      name: 'Hibernate', desc: 'Curls up for 5 seconds: cannot move, +4 armor and heals 18 per second.',
      target: 'self', cooldown: 45, effect: status({ root: true, armor: 4, hot: 18 }, 5),
    },
  },
  art: {
    parts: [
      furBody(-0.1, 0, 1.1, 0.82, FUR.grizzly),
      { part: 'body', shape: 'ellipse', x: -0.15, y: -0.05, rx: 0.55, ry: 0.42, fill: radialGradient(-0.3, -0.2, 0.6, ['#7fb04a', '#3e6a24']), stroke: '#2a4a18', width: 0.025 },
      ...[[-0.45, -0.35], [0.1, -0.3], [-0.5, 0.3], [0.05, 0.32]].map(([x, y]): Shape => ({ part: 'body', shape: 'curve', start: [x!, y!], segments: [{ cp1: [x! + 0.1, y! - 0.25 * Math.sign(y!)], to: [x! + 0.25, y! + 0.1 * Math.sign(y!)] }], stroke: '#5a9a32', width: 0.05 })),
      { part: 'body', shape: 'circle', x: -0.35, y: 0.05, r: 0.12, fill: '#e0483a', stroke: C.ink, width: 0.02 },
      ...[[-0.39, 0.02], [-0.3, 0.09], [-0.34, -0.02]].map(([x, y]): Shape => ({ part: 'body', shape: 'circle', x: x!, y: y!, r: 0.025, fill: '#ffffff' })),
      { part: 'body', shape: 'line', from: [0.35, -0.55], to: [0.5, -0.35], stroke: FUR.grizzly[1], width: 0.04 },
      { part: 'body', shape: 'line', from: [0.42, -0.58], to: [0.57, -0.38], stroke: FUR.grizzly[1], width: 0.04 },
      { part: 'body', shape: 'curve', start: [0.5, -0.62], segments: [{ cp1: [0.3, 0], to: [0.5, 0.62] }], stroke: 'team', width: 0.12 },
      ...paws(0.72, 0.62, 0.22, FUR.grizzly, -0.9),
      ...bearHead(0.72, 0, 1.3, FUR.grizzly),
      { part: 'head', shape: 'curve', start: [1.15, -0.06], segments: [{ cp1: [1.22, 0.1], to: [1.12, 0.2] }], stroke: C.honey, width: 0.05 },
      { part: 'head', shape: 'circle', x: 1.12, y: 0.22, r: 0.04, fill: C.honey },
      ...[[-0.6, -0.95], [0.3, 0.98]].flatMap(([x, y], i): Shape[] => [
        { part: \`bee\${i}\`, shape: 'ellipse', x: x!, y: y!, rx: 0.1, ry: 0.07, fill: C.honey, stroke: C.ink, width: 0.02 },
        { part: \`bee\${i}\`, shape: 'line', from: [x!, y! - 0.07], to: [x!, y! + 0.07], stroke: C.ink, width: 0.03 },
        { part: \`bee\${i}\`, shape: 'ellipse', x: x! - 0.02, y: y! - 0.1, rx: 0.06, ry: 0.04, fill: '#ffffffb0' },
      ]),
    ],
    anim: (() => {
      const bees = [0, 1].map((i): Track => ({
        part: \`bee\${i}\`, period: 1.4 + i * 0.5,
        keys: [{ t: 0, dx: 0, dy: 0 }, { t: 0.25, dx: 0.18, dy: 0.1 }, { t: 0.5, dx: 0.05, dy: -0.15 }, { t: 0.75, dx: -0.15, dy: 0.05 }, { t: 1, dx: 0, dy: 0 }],
      }));
      return bearAnim({
        gait: 0.6,
        idle: [...bees, { part: 'head', period: 3, keys: [{ t: 0, rotate: 0 }, { t: 0.4, rotate: 12 }, { t: 0.6, rotate: -10 }, { t: 1, rotate: 0 }] }],
        move: bees,
        attack: [...bees, { part: 'paw-l', period: 1.2, keys: [{ t: 0, dx: 0, dy: 0 }, { t: 0.25, dx: 0.35, dy: 0.15 }, { t: 1, dx: 0, dy: 0 }] }, lunge('head', 1.2, 0.18)],
      });
    })(),
  },
  sound: { attack: S.roar, death: S.growl, ready: S.roar, ability: { hug: S.growl, hibernate: S.heal } },
});
`;export{e as default};
