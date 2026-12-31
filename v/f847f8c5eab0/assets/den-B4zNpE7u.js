const t=`// Bears on foot: the builder, the Den's fighters and its two casters.
import { area, blink as leap, damage, delay, energy, shields, status, type Shape } from '@slopwar/api';
import { b } from '../ids.ts';
import {
  C, FUR, S, bearAnim, bolt, bob, drift, flash, glow, lunge, paw, pt, pulse, quadBear, recoil, shade, side, standBear, strike, sway, throb,
  vertical,
} from '../art.ts';

// --- Hardhat -----------------------------------------------------------------------

const overalls: Shape[] = [
  { shape: 'curve', start: pt(-0.38, -0.06), closed: true, fill: vertical(-0.1, 0.56, ['#5b8fd6', '#2c4f86']), stroke: C.ink, width: 0.025,
    segments: [{ cp1: pt(0, -0.14), to: pt(0.42, -0.07) }, { cp1: pt(0.48, 0.3), cp2: pt(0.3, 0.57), to: pt(0, 0.57) }, { cp1: pt(-0.38, 0.57), cp2: pt(-0.46, 0.3), to: pt(-0.38, -0.06) }] },
  { shape: 'line', from: pt(-0.22, -0.08), to: pt(-0.12, -0.46), stroke: '#2c4f86', width: 0.06 },
  { shape: 'line', from: pt(0.28, -0.08), to: pt(0.22, -0.44), stroke: '#2c4f86', width: 0.06 },
  { shape: 'rect', x: 0.04, y: 0.04, w: 0.22, h: 0.16, round: 0.2, fill: 'team', stroke: C.ink, width: 0.015 },
  { shape: 'rect', x: -0.46, y: 0.3, w: 0.9, h: 0.08, fill: C.darkWood },
  { shape: 'rect', x: 0.02, y: 0.28, w: 0.1, h: 0.12, round: 0.2, fill: C.brass, stroke: C.ink, width: 0.012 },
  { shape: 'rect', x: -0.38, y: 0.34, w: 0.1, h: 0.2, round: 0.3, fill: C.darkSteel, stroke: C.ink, width: 0.012 },
];
const [hx, hy] = paw('forward');
const wrench: Shape[] = [
  { shape: 'line', from: pt(hx - 0.04, hy + 0.12), to: pt(hx + 0.2, hy - 0.36), stroke: C.ink, width: 0.1 },
  { shape: 'line', from: pt(hx - 0.04, hy + 0.12), to: pt(hx + 0.2, hy - 0.36), stroke: C.steel, width: 0.06 },
  { shape: 'poly', points: [pt(hx + 0.1, hy - 0.36), pt(hx + 0.08, hy - 0.52), pt(hx + 0.15, hy - 0.6), pt(hx + 0.19, hy - 0.48), pt(hx + 0.27, hy - 0.46), pt(hx + 0.32, hy - 0.56), pt(hx + 0.37, hy - 0.46), pt(hx + 0.3, hy - 0.32)], fill: shade(hx + 0.2, hy - 0.45, 0.15, FUR.steel), stroke: C.ink, width: 0.02 },
];

export const hardhat = b.unit({
  name: 'Hardhat',
  desc: 'Builder bear. Gathers, stays on site until a building is done and repairs machines and buildings.',
  tier: 1, from: 'lodge', worker: true,
  supply: 1, hp: 45, armor: 0, speed: 3.9, sight: 8, size: 'small', attributes: ['light', 'bio', 'mech'],
  weapons: [{ name: 'Big Wrench', damage: 5, cooldown: 1.07, range: 0.5, targets: 'ground' }],
  art: side({
    parts: standBear({ fur: FUR.brown, hat: 'hardhat', arm: 'forward', outfit: overalls, hold: wrench }),
    anim: bearAnim('stride', { attack: [strike('arm', 0.55, -45, 35)] }),
  }),
  sound: { attack: S.clank, death: S.growl, ready: S.whistle },
});

// --- Slinger -----------------------------------------------------------------------

const SL = 0.92;
const [sfx, sfy] = paw('forward', SL, true);
const slingOutfit: Shape[] = [
  { shape: 'line', from: pt(-0.3, -0.36), to: pt(0.3, 0.3), stroke: C.darkWood, width: 0.05 },
  { shape: 'ellipse', x: -0.3, y: 0.28, rx: 0.17, ry: 0.14, fill: shade(-0.3, 0.28, 0.17, FUR.wood), stroke: C.ink, width: 0.02 },
  { shape: 'circle', x: -0.36, y: 0.2, r: 0.045, fill: C.darkStone },
  { shape: 'circle', x: -0.27, y: 0.19, r: 0.04, fill: C.stone },
  { shape: 'ellipse', x: 0.12, y: -0.42, rx: 0.3, ry: 0.1, fill: 'team', stroke: C.ink, width: 0.02 },
  { part: 'scarf', shape: 'poly', points: [pt(-0.14, -0.44), pt(-0.42, -0.32), pt(-0.34, -0.26), pt(-0.12, -0.36)], fill: 'team-dark', stroke: C.ink, width: 0.015 },
];
const slingshot: Shape[] = [
  { shape: 'line', from: pt(sfx, sfy + 0.16), to: pt(sfx, sfy - 0.06), stroke: C.darkWood, width: 0.06 },
  { shape: 'line', from: pt(sfx, sfy - 0.06), to: pt(sfx - 0.08, sfy - 0.24), stroke: C.darkWood, width: 0.05 },
  { shape: 'line', from: pt(sfx, sfy - 0.06), to: pt(sfx + 0.08, sfy - 0.24), stroke: C.darkWood, width: 0.05 },
];

export const slinger = b.unit({
  name: 'Slinger',
  desc: 'Young black bear with a slingshot and a bag of river stones. Hits ground and air. Honey Rush (researched): a sugar burst of speed and fire rate.',
  tier: 1, from: 'den',
  supply: 1, hp: 45, armor: 0, speed: 3.15, sight: 9, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'River Stone', damage: 6, cooldown: 0.61, range: 5, targets: 'both', projectile: { speed: 20, look: 'shell' } }],
  abilities: {
    'honey-rush': {
      name: 'Honey Rush', desc: 'Gulps a honey flask: +40 % attack speed and +40 % movement speed for 6 seconds. Costs 10 hp.',
      target: 'self', cooldown: 30, hp: 10, research: 'honey-rush',
      effect: status({ attackSpeed: 0.4, speed: 0.4 }, 6),
    },
  },
  art: side({
    parts: [
      ...standBear({
        fur: FUR.black, s: SL, hat: 'cap', farArm: 'forward', arm: 'forward', outfit: slingOutfit, holdFar: slingshot,
        hold: [
          { shape: 'line', from: pt(sfx - 0.08, sfy - 0.24), to: pt(0.34, -0.2), stroke: C.pink, width: 0.02 },
          { shape: 'line', from: pt(sfx + 0.08, sfy - 0.24), to: pt(0.34, -0.2), stroke: C.pink, width: 0.02 },
        ],
      }),
      { part: 'stone', shape: 'circle', x: sfx + 0.2, y: sfy - 0.2, r: 0.05, fill: C.stone, stroke: C.ink, width: 0.012 },
    ],
    anim: bearAnim('stride', {
      hidden: ['stone'],
      idle: [sway('scarf', 1.6, 8)],
      move: [sway('scarf', 0.5, 14)],
      attack: [recoil('arm', 0.61, 0.1), flash('stone', 0.61), recoil('body', 0.61, 0.03)],
    }),
  }),
  sound: { attack: S.sling, death: S.growl, ready: S.whistle, ability: { 'honey-rush': S.heal } },
});

// --- Timberjack --------------------------------------------------------------------

const plaid: Shape[] = [
  { shape: 'curve', start: pt(-0.4, -0.3), closed: true, fill: vertical(-0.4, 0.5, FUR.team), stroke: C.ink, width: 0.025,
    segments: [{ cp1: pt(-0.1, -0.5), cp2: pt(0.3, -0.5), to: pt(0.42, -0.28) }, { cp1: pt(0.5, 0.1), to: pt(0.42, 0.34) }, { cp1: pt(0, 0.42), to: pt(-0.44, 0.32) }, { cp1: pt(-0.5, 0), to: pt(-0.4, -0.3) }] },
  ...[-0.24, 0.02, 0.26].map((x): Shape => ({ shape: 'line', from: pt(x, -0.42), to: pt(x, 0.38), stroke: '#00000040', width: 0.05 })),
  ...[-0.12, 0.14].map((y): Shape => ({ shape: 'line', from: pt(-0.44, y), to: pt(0.46, y), stroke: '#00000040', width: 0.05 })),
  { shape: 'rect', x: -0.46, y: 0.3, w: 0.92, h: 0.09, fill: C.darkWood },
  { shape: 'poly', points: [pt(-0.36, 0.3), pt(-0.22, 0.3), pt(-0.18, 0.52), pt(-0.4, 0.5)], fill: shade(-0.3, 0.4, 0.12, FUR.steel), stroke: C.ink, width: 0.015 },
];
const [tx, ty] = paw('up');
const hatchet: Shape[] = [
  { shape: 'line', from: pt(tx - 0.04, ty + 0.14), to: pt(tx + 0.02, ty - 0.34), stroke: C.ink, width: 0.08 },
  { shape: 'line', from: pt(tx - 0.04, ty + 0.14), to: pt(tx + 0.02, ty - 0.34), stroke: C.wood, width: 0.05 },
  { shape: 'curve', start: pt(tx, ty - 0.36), closed: true, fill: shade(tx + 0.12, ty - 0.3, 0.16, FUR.steel), stroke: C.ink, width: 0.02,
    segments: [{ cp1: pt(tx + 0.16, ty - 0.44), to: pt(tx + 0.26, ty - 0.34) }, { cp1: pt(tx + 0.3, ty - 0.24), to: pt(tx + 0.22, ty - 0.14) }, { cp1: pt(tx + 0.12, ty - 0.2), to: pt(tx, ty - 0.2) }] },
];

export const timberjack = b.unit({
  name: 'Timberjack',
  desc: 'Burly grizzly in plaid who hurls hatchets. Bonus against armored; each hit slows.',
  tier: 1, from: 'den', requires: ['workshop'], gas: 'low',
  supply: 2, hp: 125, armor: 1, speed: 3.15, sight: 10, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{
    name: 'Hatchet Throw', damage: 10, cooldown: 1.07, range: 6, targets: 'ground', bonus: { armored: 10 },
    slow: { amount: 0.5, duration: 1.07 }, projectile: { speed: 18, look: 'spike' },
  }],
  art: side({
    parts: standBear({ fur: FUR.grizzly, s: 1.06, hat: 'beanie', arm: 'up', outfit: plaid, hold: hatchet }),
    anim: bearAnim('stride', { period: 0.56, attack: [strike('arm', 1.07, -25, 80), lunge('body', 1.07, 0.05)] }),
  }),
  sound: { attack: S.chop, death: S.growl, ready: S.growl },
});

// --- Prowler -----------------------------------------------------------------------

const [px, py] = paw('forward');
const [pfx, pfy] = paw('forward', 1, true);
const claws = (x: number, y: number): Shape[] =>
  [-0.07, 0, 0.07].map((d): Shape => ({ shape: 'line', from: pt(x + 0.06, y + d), to: pt(x + 0.36, y + d * 2.2 - 0.04), stroke: C.steel, width: 0.03 }));

export const prowler = b.unit({
  name: 'Prowler',
  desc: 'Lean sun bear with steel claws. Fast; Pounce leaps 6 tiles, over cliffs too. Hunts workers.',
  tier: 1, from: 'den', gas: 'low',
  supply: 1, hp: 60, armor: 0, speed: 4.7, sight: 9, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Steel Claws', damage: 4, hits: 2, cooldown: 0.75, range: 0.5, targets: 'ground', bonus: { light: 2 } }],
  abilities: {
    pounce: { name: 'Pounce', desc: 'Leaps up to 6 tiles to a point, over cliffs and walls.', target: 'point', range: 6, cooldown: 10, effect: leap(6) },
  },
  art: side({
    parts: standBear({
      fur: FUR.sun, s: 0.94, hat: 'bandana', arm: 'forward', farArm: 'forward', hold: claws(px, py), holdFar: claws(pfx, pfy),
      outfit: [{ shape: 'curve', start: pt(-0.06, -0.3), segments: [{ cp1: pt(0.2, -0.14), cp2: pt(0.36, -0.22), to: pt(0.36, -0.36) }], stroke: '#f2d48a', width: 0.07 }],
    }),
    anim: bearAnim('stride', {
      period: 0.36,
      idle: [sway('head-tails', 1.4, 10)],
      move: [sway('head-tails', 0.3, 16)],
      attack: [lunge('arm', 0.38, 0.18), lunge('arm-f', 0.38, -0.08), lunge('body', 0.38, 0.05)],
    }),
  }),
  sound: { attack: S.slash, death: S.growl, ready: S.growl, ability: { pounce: S.whistle } },
});

// --- Bruin -------------------------------------------------------------------------

const bee = (x: number, y: number, part: string): Shape[] => [
  { part, shape: 'ellipse', x: x - 0.01, y: y - 0.06, rx: 0.05, ry: 0.035, fill: '#ffffffb0' },
  { part, shape: 'ellipse', x, y, rx: 0.06, ry: 0.045, fill: C.honey, stroke: C.ink, width: 0.012 },
  { part, shape: 'line', from: pt(x - 0.01, y - 0.04), to: pt(x - 0.01, y + 0.04), stroke: C.ink, width: 0.018 },
];

export const bruin = b.unit({
  name: 'Bruin',
  desc: 'A wild bear, just a bear. Tough and hungry; its Roar frightens nearby enemies into slowing down. Usually chased by the bees of its last raid.',
  tier: 1, from: 'den', requires: ['workshop'], gas: 'none',
  supply: 2, hp: 200, armor: 1, speed: 3.6, sight: 8, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Maul', damage: 14, cooldown: 1.1, range: 0.5, targets: 'ground' }],
  abilities: {
    roar: {
      name: 'Roar', desc: 'Enemies within 3 tiles are slowed by 40 % for 3 seconds.',
      target: 'self', cooldown: 25, effect: area(3, 'enemies', status({ speed: -0.4 }, 3)),
    },
  },
  art: side({
    parts: quadBear({
      fur: FUR.kodiak,
      back: [
        { shape: 'curve', start: pt(-0.62, -0.5), segments: [{ cp1: pt(-0.4, -0.62), to: pt(-0.16, -0.58) }], stroke: '#e6b37a', width: 0.05 },
        { shape: 'ellipse', x: 0.12, y: -0.7, rx: 0.1, ry: 0.05, fill: C.leaf, stroke: C.ink, width: 0.012, rotate: -20 },
      ],
      face: [
        { shape: 'rect', x: 0.84, y: -0.6, w: 0.08, h: 0.1, round: 0.3, fill: 'team', stroke: C.ink, width: 0.012 },
        { shape: 'curve', start: pt(1.02, 0.0), closed: true, fill: C.honey, stroke: C.darkBrass, width: 0.012, segments: [{ cp1: pt(1.12, 0.04), to: pt(1.1, 0.16) }, { cp1: pt(1.06, 0.1), to: pt(1.02, 0.0) }] },
        ...bee(0.62, -0.78, 'bee0'),
        ...bee(1.18, -0.6, 'bee1'),
      ],
    }),
    anim: bearAnim('trot', {
      period: 0.56,
      idle: [drift('bee0', 0.8, 0.12), bob('bee1', 0.6, 0.1), sway('tail', 1.2, 10)],
      move: [drift('bee0', 0.5, -0.2), bob('bee1', 0.4, 0.14)],
      attack: [lunge('head', 1.1, 0.14), lunge('legs-a', 1.1, 0.12), drift('bee0', 0.5, 0.15), bob('bee1', 0.4, 0.12)],
    }),
  }),
  sound: { attack: S.whack, death: S.growl, ready: S.roar, ability: { roar: S.roar } },
});

// --- Shaman ------------------------------------------------------------------------

const [kx, ky] = paw('forward');
const staffTop: [number, number] = [kx + 0.04, ky - 0.66];
const poncho: Shape[] = [
  { shape: 'curve', start: pt(-0.06, -0.52), closed: true, fill: vertical(-0.5, 0.5, FUR.team), stroke: C.ink, width: 0.025,
    segments: [{ cp1: pt(0.36, -0.5), cp2: pt(0.56, 0.0), to: pt(0.5, 0.38) }, { cp1: pt(0.1, 0.46), cp2: pt(-0.3, 0.46), to: pt(-0.5, 0.36) }, { cp1: pt(-0.52, -0.1), cp2: pt(-0.34, -0.5), to: pt(-0.06, -0.52) }] },
  { shape: 'poly', points: [pt(-0.48, 0.18), pt(-0.34, 0.06), pt(-0.2, 0.18), pt(-0.06, 0.06), pt(0.08, 0.18), pt(0.22, 0.06), pt(0.36, 0.18), pt(0.5, 0.06)], stroke: C.canvas, width: 0.05 },
  ...[-0.12, 0.02, 0.16, 0.3].map((x, i): Shape => ({ shape: 'circle', x, y: -0.4 + Math.abs(i - 1.5) * 0.03, r: 0.045, fill: i % 2 ? C.canvas : C.spirit, stroke: C.ink, width: 0.01 })),
];

export const shaman = b.unit({
  name: 'Shaman',
  desc: 'Elder bear who calls the storm. Lightning jumps between enemies. Frenzy sends an ally into a battle rage; Purge slows an enemy hard and drains its energy and shields.',
  tier: 2, from: 'den', requires: ['armory'], gas: 'high',
  supply: 2, hp: 80, armor: 0, speed: 3.15, sight: 10, size: 'small', attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 50 },
  weapons: [{
    name: 'Chain Lightning', damage: 8, cooldown: 1.4, range: 5, targets: 'both',
    bounce: { count: 2, range: 3 }, projectile: { speed: 22, look: 'orb' },
  }],
  abilities: {
    frenzy: {
      name: 'Frenzy', desc: 'An ally fights in a rage: +40 % attack speed and +25 % movement speed for 20 seconds.',
      target: 'ally', range: 7, energy: 40, autocast: true, only: { units: true },
      effect: status({ attackSpeed: 0.4, speed: 0.25 }, 20),
    },
    purge: {
      name: 'Purge', desc: 'An enemy is slowed by 70 % for 3 seconds and loses 60 energy and 60 shields.',
      target: 'enemy', range: 7, energy: 75, only: { units: true },
      effect: { kind: 'sequence', effects: [status({ speed: -0.7 }, 3), energy(-60), shields(-60)] },
    },
  },
  art: side({
    parts: [
      ...standBear({
        fur: FUR.elder, hat: 'headdress', arm: 'forward', outfit: poncho,
        face: [
          { shape: 'line', from: pt(0.04, -0.92), to: pt(0.14, -0.82), stroke: 'team', width: 0.035 },
          { shape: 'line', from: pt(0.02, -0.82), to: pt(0.12, -0.72), stroke: 'team', width: 0.035 },
        ],
        hold: [
          { shape: 'line', from: pt(kx + 0.04, ky + 0.66), to: pt(...staffTop), stroke: C.ink, width: 0.08 },
          { shape: 'line', from: pt(kx + 0.04, ky + 0.66), to: pt(...staffTop), stroke: C.wood, width: 0.05 },
          { shape: 'poly', points: [pt(staffTop[0] - 0.1, staffTop[1] + 0.1), pt(staffTop[0] - 0.14, staffTop[1] - 0.06), pt(staffTop[0], staffTop[1] + 0.02), pt(staffTop[0] + 0.14, staffTop[1] - 0.06), pt(staffTop[0] + 0.1, staffTop[1] + 0.1)], fill: C.canvas, stroke: C.ink, width: 0.015 },
          { shape: 'line', from: pt(staffTop[0] - 0.02, staffTop[1] + 0.2), to: pt(staffTop[0] - 0.16, staffTop[1] + 0.42), stroke: 'team', width: 0.03 },
        ],
      }),
      glow(staffTop[0], staffTop[1] - 0.1, 0.26, C.spirit, 'orb-glow'),
      { part: 'orb', shape: 'circle', x: staffTop[0], y: staffTop[1] - 0.1, r: 0.09, fill: shade(staffTop[0], staffTop[1] - 0.1, 0.09, [C.white, C.spirit]), stroke: C.ink, width: 0.015 },
      ...bolt(staffTop[0] + 0.08, staffTop[1] - 0.06, 1.2, -0.55, 'zap'),
    ],
    anim: bearAnim('stride', {
      hidden: ['zap'],
      idle: [pulse('orb-glow', 1.6, 0.3), throb('orb', 1.6, 1.15)],
      move: [pulse('orb-glow', 0.8, 0.3)],
      attack: [flash('zap', 1.4), flash('orb-glow', 1.4), lunge('arm', 1.4, 0.06), lunge('orb', 1.4, 0.06)],
    }),
  }),
  sound: { attack: S.zap, death: S.growl, ready: S.drum, ability: { frenzy: S.drum, purge: S.hush } },
});

// --- Shade -------------------------------------------------------------------------

const suit: Shape[] = [
  { shape: 'curve', start: pt(-0.42, -0.32), closed: true, fill: vertical(-0.4, 0.5, FUR.night), stroke: C.ink, width: 0.025,
    segments: [{ cp1: pt(-0.1, -0.52), cp2: pt(0.3, -0.52), to: pt(0.42, -0.3) }, { cp1: pt(0.52, 0.12), to: pt(0.42, 0.38) }, { cp1: pt(0, 0.44), to: pt(-0.44, 0.34) }, { cp1: pt(-0.52, 0), to: pt(-0.42, -0.32) }] },
  { shape: 'line', from: pt(-0.4, 0.12), to: pt(0.46, 0.06), stroke: 'team', width: 0.04 },
  { shape: 'rect', x: -0.44, y: 0.26, w: 0.9, h: 0.08, fill: C.iron },
  ...[-0.3, -0.14, 0.02].map((x): Shape => ({ shape: 'rect', x, y: 0.22, w: 0.1, h: 0.16, round: 0.2, fill: '#3e4560', stroke: C.ink, width: 0.012 })),
];
const [cx, cy] = paw('forward', 1.04);
const crossbow: Shape[] = [
  { shape: 'line', from: pt(cx - 0.42, cy + 0.06), to: pt(cx + 0.46, cy - 0.04), stroke: C.ink, width: 0.1 },
  { shape: 'line', from: pt(cx - 0.42, cy + 0.06), to: pt(cx + 0.46, cy - 0.04), stroke: C.darkWood, width: 0.065 },
  { shape: 'curve', start: pt(cx + 0.34, cy - 0.3), segments: [{ cp1: pt(cx + 0.5, cy - 0.04), to: pt(cx + 0.34, cy + 0.22) }], stroke: C.iron, width: 0.05 },
  { shape: 'line', from: pt(cx + 0.34, cy - 0.3), to: pt(cx + 0.08, cy - 0.02), stroke: C.canvas, width: 0.012 },
  { shape: 'line', from: pt(cx + 0.34, cy + 0.22), to: pt(cx + 0.08, cy - 0.02), stroke: C.canvas, width: 0.012 },
  { shape: 'rect', x: cx - 0.12, y: cy - 0.2, w: 0.32, h: 0.08, round: 0.4, fill: C.iron, stroke: C.ink, width: 0.012 },
  { shape: 'circle', x: cx + 0.2, y: cy - 0.16, r: 0.045, fill: 'team-light', stroke: C.ink, width: 0.012 },
];

export const shadeAgent = b.unit({
  name: 'Shade',
  desc: 'Black bear covert agent with a silent crossbow. Vanish cloaks it; Snipe lands a slow, deadly shot on a living target; Moonfall calls a falling star down on a spot after 10 seconds.',
  tier: 3, from: 'den', requires: ['observatory'], gas: 'high',
  supply: 3, hp: 100, armor: 0, speed: 3.94, sight: 11, size: 'medium', attributes: ['bio', 'psionic'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Silent Crossbow', damage: 10, cooldown: 1.07, range: 6, targets: 'both', bonus: { light: 10 }, projectile: { speed: 30, look: 'feather' } }],
  abilities: {
    vanish: {
      name: 'Vanish', desc: 'Cloaks for 15 seconds: unseen without a detector.',
      target: 'self', energy: 50, effect: status({ cloak: true }, 15),
    },
    snipe: {
      name: 'Snipe', desc: 'Aims for 1.2 seconds, then deals 150 damage to a living (bio) target.',
      target: 'enemy', range: 10, energy: 50, only: { attributes: ['bio'] },
      effect: delay(1.2, damage(150)),
    },
    moonfall: {
      name: 'Moonfall', desc: 'Marks a spot; 10 seconds later a falling star deals 120 damage (+150 to buildings) within 2.5 tiles.',
      target: 'point', range: 12, energy: 125,
      effect: delay(10, area(2.5, 'enemies', damage(120, { structure: 150 }))),
    },
  },
  art: side({
    parts: standBear({
      fur: FUR.black, s: 1.04, hat: 'hood', arm: 'forward', farArm: 'forward', outfit: suit, hold: crossbow,
      face: [
        { part: 'visor', shape: 'rect', x: 0.08, y: -0.9, w: 0.3, h: 0.07, round: 0.5, fill: 'team-light', stroke: C.ink, width: 0.012 },
        glow(0.3, -0.865, 0.12, '#ffffff', 'visor'),
      ],
    }),
    anim: bearAnim('stride', {
      idle: [pulse('visor', 2, 0.55)],
      move: [pulse('visor', 1, 0.55)],
      attack: [recoil('arm', 1.07, 0.08), recoil('arm-f', 1.07, 0.06), pulse('visor', 0.3, 0.6)],
    }),
  }),
  sound: { attack: S.bolt, death: S.growl, ready: S.hush, ability: { vanish: S.hush, snipe: S.bolt, moonfall: S.aurora } },
});
`;export{t as default};
