const e=`// Foundry machines: a flame kart that stands up, a burrowing jaw trap, siege artillery, a harpoon
// buggy and the walking iron bear.
import { area, damage, mode, sequence, status, type Shape, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import {
  C, FUR, S, blink, bob, breathe, burst, crash, fade, flameJet, flash, flicker, gear, glow, head, hide, lunge, pt, puffs, pulse, recoil,
  rivets, shade, side, spin, steam, stride, sway, throb, topple, vertical, wheel,
} from '../art.ts';

// A dying machine's sprite fades as a whole: tilt its big parts and keep its flashes hidden.
const wreck = (parts: string[], hidden: string[]): Track[] => [...parts.map((p) => topple(p, 0.8, 30, 0.15)), hide('head-lids'), ...hidden.map(hide)];

// --- Firecart ----------------------------------------------------------------------

const boiler = (x: number, y: number): Shape[] => [
  { part: 'hull', shape: 'ellipse', x, y, rx: 0.3, ry: 0.24, fill: shade(x, y, 0.3, FUR.copper), stroke: C.ink, width: 0.03 },
  ...rivets([[x - 0.2, y], [x, y - 0.18], [x + 0.2, y]], 0.025, 'hull'),
  { part: 'hull', shape: 'rect', x: x - 0.06, y: y - 0.52, w: 0.12, h: 0.3, fill: vertical(y - 0.52, y - 0.22, FUR.iron), stroke: C.ink, width: 0.02 },
];

function kart(): Shape[] {
  return [
    ...boiler(-0.48, -0.2),
    ...puffs(-0.48, -0.74, 2),
    { part: 'hull', shape: 'curve', start: pt(-0.86, 0.0), closed: true, fill: vertical(-0.2, 0.4, FUR.team), stroke: C.ink, width: 0.03,
      segments: [{ cp1: pt(-0.4, -0.08), to: pt(0.2, -0.06) }, { cp1: pt(0.6, -0.1), cp2: pt(0.82, 0.0), to: pt(0.84, 0.16) }, { cp1: pt(0.8, 0.34), to: pt(0.4, 0.36) }, { cp1: pt(-0.4, 0.38), cp2: pt(-0.84, 0.36), to: pt(-0.86, 0.0) }] },
    { part: 'hull', shape: 'line', from: pt(-0.7, 0.14), to: pt(0.62, 0.12), stroke: C.brass, width: 0.04 },
    { part: 'hull', shape: 'rect', x: 0.56, y: 0.02, w: 0.36, h: 0.1, round: 0.4, fill: vertical(0, 0.12, FUR.iron), stroke: C.ink, width: 0.02 },
    { part: 'hull', shape: 'circle', x: 0.92, y: 0.07, r: 0.07, fill: C.iron, stroke: C.ink, width: 0.02 },
    ...head(0.06, -0.32, 0.8, FUR.brown, 'goggles'),
    { part: 'scarf', shape: 'poly', points: [pt(-0.1, -0.12), pt(-0.5, -0.18), pt(-0.42, -0.06), pt(-0.08, -0.04)], fill: 'team-dark', stroke: C.ink, width: 0.015 },
    ...wheel(-0.52, 0.44, 0.3, 'wheel-r'),
    ...wheel(0.52, 0.5, 0.24, 'wheel-f'),
    ...flameJet(0.98, 0.07, 0.62),
  ];
}

function walker(): Shape[] {
  const leg = (x: number, part: string, dark: boolean): Shape[] => [
    { part, shape: 'line', from: pt(x, 0.02), to: pt(x + 0.12, 0.4), stroke: C.ink, width: 0.16 },
    { part, shape: 'line', from: pt(x, 0.02), to: pt(x + 0.12, 0.4), stroke: dark ? C.darkSteel : C.steel, width: 0.11 },
    { part, shape: 'line', from: pt(x + 0.12, 0.4), to: pt(x, 0.7), stroke: C.ink, width: 0.14 },
    { part, shape: 'line', from: pt(x + 0.12, 0.4), to: pt(x, 0.7), stroke: dark ? C.iron : C.darkSteel, width: 0.09 },
    { part, shape: 'circle', x: x + 0.12, y: 0.4, r: 0.07, fill: C.brass, stroke: C.ink, width: 0.015 },
    { part, shape: 'rect', x: x - 0.14, y: 0.66, w: 0.34, h: 0.1, round: 0.4, fill: dark ? C.iron : C.darkSteel, stroke: C.ink, width: 0.02 },
  ];
  return [
    ...leg(0.1, 'leg-f', true),
    ...boiler(-0.36, -0.5),
    ...puffs(-0.36, -1.04, 2),
    { part: 'hull', shape: 'rect', x: -0.5, y: -0.36, w: 0.96, h: 0.46, round: 0.25, fill: vertical(-0.36, 0.1, FUR.team), stroke: C.ink, width: 0.03 },
    { part: 'hull', shape: 'line', from: pt(-0.46, -0.06), to: pt(0.42, -0.06), stroke: C.brass, width: 0.04 },
    { part: 'hull', shape: 'rect', x: 0.36, y: -0.2, w: 0.3, h: 0.12, round: 0.4, fill: vertical(-0.2, -0.08, FUR.iron), stroke: C.ink, width: 0.02 },
    ...head(0.06, -0.6, 0.8, FUR.brown, 'goggles'),
    ...leg(-0.24, 'leg-n', false),
    ...flameJet(0.66, -0.14, 0.72),
  ];
}

export const firecart = b.unit({
  name: 'Firecart',
  desc: 'Speedy flame kart: its jet burns everything in a line, best against light units. Stands up on piston legs into a slow, sturdy walker that sweeps flames in a wide arc.',
  tier: 2, from: 'foundry', requires: ['armory'], gas: 'none',
  supply: 2, hp: 90, armor: 0, speed: 5.2, sight: 10, size: 'medium', attributes: ['light', 'mech'],
  weapons: [{ name: 'Flame Jet', damage: 8, cooldown: 1.79, range: 5, targets: 'ground', bonus: { light: 6 }, line: { width: 0.6 } }],
  modes: {
    walker: {
      name: 'Walker', switchTime: 1.5, speed: 3.15, armor: 1,
      weapons: [{ name: 'Flame Sweep', damage: 18, cooldown: 1.43, range: 2, targets: 'ground', bonus: { light: 12 }, cone: { arc: 90 } }],
      art: side({
        parts: walker(),
        anim: {
          idle: [breathe('hull', 1.6, 0.015), blink(), hide('flame'), ...steam(2, 1.4)],
          move: [...stride(0.5, 0.12), bob('hull', 0.25, 0.03), bob('head', 0.25, 0.03), blink(), hide('flame'), ...steam(2, 0.9)],
          attack: [flicker('flame', 0.15), recoil('hull', 1.43, 0.03), blink('head', 5)],
          death: wreck(['hull', 'head'], ['flame']),
        },
      }),
    },
  },
  abilities: {
    'stand-up': { name: 'Stand Up', desc: 'Becomes a slow, armored walker that sweeps flames in a wide arc.', target: 'self', effect: mode('walker') },
    'roll-out': { name: 'Roll Out', desc: 'Back to a fast kart with a long flame jet.', target: 'self', effect: mode('base') },
  },
  art: side({
    parts: kart(),
    anim: {
      idle: [bob('hull', 1.2, 0.015), blink(), hide('flame'), ...steam(2, 1.4), sway('scarf', 1.6, 5)],
      move: [spin('wheel-r', 0.35), spin('wheel-f', 0.28), bob('hull', 0.2, 0.02), blink(), hide('flame'), ...steam(2, 0.6, [-0.45, -0.3]), sway('scarf', 0.3, 12)],
      attack: [flicker('flame', 0.15), recoil('hull', 1.79, 0.03), blink('head', 5)],
      death: wreck(['hull', 'head', 'scarf'], ['flame']),
    },
  }),
  sound: { attack: S.flame, death: S.crash, ready: S.steam, ability: { 'stand-up': S.clank, 'roll-out': S.steam } },
});

// --- Snaptrap ----------------------------------------------------------------------

const jaws = (y: number, open: number, part: string): Shape[] => {
  const top: [number, number][] = [];
  const bot: [number, number][] = [];
  for (let i = 0; i <= 8; i++) {
    const x = -0.5 + i * 0.125;
    top.push(pt(x, y - open - (i % 2 ? 0.12 : 0)));
    bot.push(pt(x, y + (i % 2 ? 0 : -0.12)));
  }
  return [
    { part, shape: 'poly', points: [pt(-0.5, y), ...top, pt(0.5, y)], fill: shade(0, y - open, 0.5, FUR.steel), stroke: C.ink, width: 0.02 },
    { part, shape: 'poly', points: [pt(-0.5, y + 0.06), ...bot, pt(0.5, y + 0.06)], fill: shade(0, y, 0.5, FUR.steel), stroke: C.ink, width: 0.02 },
  ];
};

function trap(): Shape[] {
  const legPart = (x: number, part: string, dark: boolean): Shape[] => [
    { part, shape: 'line', from: pt(x, 0.2), to: pt(x + (x > 0 ? 0.22 : -0.22), 0.36), stroke: dark ? C.iron : C.darkSteel, width: 0.07 },
    { part, shape: 'line', from: pt(x + (x > 0 ? 0.22 : -0.22), 0.36), to: pt(x + (x > 0 ? 0.28 : -0.28), 0.72), stroke: dark ? C.iron : C.darkSteel, width: 0.06 },
  ];
  return [
    ...legPart(0.3, 'leg-f', true),
    ...legPart(-0.3, 'leg-f', true),
    ...gear(-0.62, -0.04, 0.16, 4, 'key', shade(-0.62, -0.04, 0.16, FUR.brass)),
    { part: 'body', shape: 'ellipse', x: 0, y: 0.14, rx: 0.56, ry: 0.32, fill: shade(0, 0.1, 0.56, FUR.iron), stroke: C.ink, width: 0.03 },
    { part: 'body', shape: 'line', from: pt(-0.5, 0.2), to: pt(0.5, 0.2), stroke: 'team', width: 0.06 },
    ...rivets([[-0.36, 0.3], [0, 0.36], [0.36, 0.3]], 0.025, 'body'),
    ...jaws(-0.1, 0.16, 'jaws'),
    glow(0.44, 0.06, 0.14, '#ff5a3a', 'eye'),
    { part: 'eye', shape: 'circle', x: 0.44, y: 0.06, r: 0.05, fill: '#ff5a3a', stroke: C.ink, width: 0.012 },
    ...legPart(0.36, 'leg-n', false),
    ...legPart(-0.36, 'leg-n', false),
  ];
}

function armedTrap(): Shape[] {
  return [
    { shape: 'ellipse', x: 0, y: 0.5, rx: 0.8, ry: 0.28, fill: shade(0, 0.45, 0.8, [C.dirt, '#4e321b']), stroke: C.ink, width: 0.025 },
    ...[[-0.5, 0.42], [0.42, 0.38], [-0.1, 0.62], [0.6, 0.58]].map(([x, y]): Shape => ({ shape: 'circle', x: x!, y: y!, r: 0.05, fill: '#6b4426' })),
    { shape: 'ellipse', x: 0, y: 0.44, rx: 0.56, ry: 0.07, fill: 'team', stroke: C.ink, width: 0.015 },
    ...jaws(0.36, 0.3, 'jaws'),
    glow(0, 0.3, 0.22, '#ff5a3a', 'eye'),
    { part: 'eye', shape: 'circle', x: 0, y: 0.3, r: 0.06, fill: '#ff5a3a', stroke: C.ink, width: 0.012 },
    ...burst(0, 0.1, 1.2),
  ];
}

export const snaptrap = b.unit({
  name: 'Snaptrap',
  desc: 'Clockwork jaw trap. Digs in to arm itself: hidden, it snaps at anything within 5 tiles, ground or air, then rewinds for 29 seconds.',
  tier: 2, from: 'foundry', requires: ['armory'],
  supply: 2, hp: 90, armor: 0, speed: 3.9, sight: 7, size: 'small', attributes: ['light', 'mech'],
  modes: {
    surface: { name: 'Surface', switchTime: 0.7 },
    armed: {
      name: 'Armed', switchTime: 2.2, speed: 0, hidden: true,
      weapons: [{ name: 'Snap', damage: 125, cooldown: 29, range: 5, targets: 'both', splash: { radius: 1.5, falloff: 'linear' } }],
      art: side({
        parts: armedTrap(),
        anim: {
          idle: [pulse('eye', 1.2, 0.3), hide('flash')],
          attack: [throb('jaws', 0.4, 1.25), flash('flash', 0.6), pulse('eye', 0.2, 0.6)],
          death: [fade('jaws'), fade('eye'), hide('flash')],
        },
      }),
    },
  },
  abilities: {
    'dig-in': { name: 'Dig In', desc: 'Burrows and arms: hidden and still, it snaps at enemies within 5 tiles.', target: 'self', effect: mode('armed') },
    'dig-out': { name: 'Dig Out', desc: 'Climbs back out to move.', target: 'self', effect: mode('surface') },
  },
  art: side({
    parts: trap(),
    anim: {
      idle: [spin('key', 2), pulse('eye', 1.4, 0.4), bob('jaws', 1.4, 0.02)],
      move: [...stride(0.24, 0.08), spin('key', 0.5), bob('body', 0.12, 0.02), bob('jaws', 0.12, 0.02)],
      death: [topple('body', 0.6, 40), topple('jaws', 0.6, -40), fade('eye')],
    },
  }),
  sound: { attack: S.snap, death: S.crash, ready: S.tick, ability: { 'dig-in': S.tick, 'dig-out': S.clank } },
});

// --- Siege Crawler -----------------------------------------------------------------

function tracks(y: number, part = 'tracks'): Shape[] {
  return [
    { part, shape: 'rect', x: -0.98, y, w: 1.96, h: 0.4, round: 0.5, fill: '#2b2622', stroke: C.ink, width: 0.03 },
    ...[-0.72, -0.36, 0, 0.36, 0.72].map((x): Shape => ({ part, shape: 'circle', x, y: y + 0.2, r: 0.13, fill: shade(x, y + 0.2, 0.13, FUR.steel), stroke: C.ink, width: 0.02 })),
    ...[-0.72, -0.36, 0, 0.36, 0.72].map((x): Shape => ({ part, shape: 'circle', x, y: y + 0.2, r: 0.04, fill: C.brass })),
  ];
}

function crawlerHull(y: number): Shape[] {
  return [
    { part: 'hull', shape: 'poly', points: [pt(-0.94, y + 0.3), pt(-0.86, y - 0.04), pt(0.7, y - 0.04), pt(0.94, y + 0.18), pt(0.9, y + 0.3)], fill: vertical(y - 0.04, y + 0.3, FUR.team), stroke: C.ink, width: 0.03 },
    { part: 'hull', shape: 'line', from: pt(-0.84, y + 0.08), to: pt(0.78, y + 0.08), stroke: C.brass, width: 0.035 },
    ...rivets([[-0.7, y + 0.2], [-0.3, y + 0.2], [0.1, y + 0.2], [0.5, y + 0.2]], 0.025, 'hull'),
    { part: 'hull', shape: 'rect', x: -0.78, y: y - 0.42, w: 0.12, h: 0.38, fill: vertical(y - 0.42, y, FUR.iron), stroke: C.ink, width: 0.02 },
  ];
}

function crawlerArt(): Shape[] {
  return [
    ...puffs(-0.72, -0.62, 2),
    ...crawlerHull(-0.2),
    { part: 'barrel', shape: 'rect', x: 0.1, y: -0.46, w: 0.98, h: 0.13, round: 0.3, fill: vertical(-0.46, -0.33, FUR.iron), stroke: C.ink, width: 0.025 },
    { part: 'barrel', shape: 'rect', x: 0.98, y: -0.49, w: 0.14, h: 0.19, round: 0.3, fill: C.iron, stroke: C.ink, width: 0.02 },
    { part: 'turret', shape: 'curve', start: pt(-0.46, -0.24), closed: true, fill: shade(-0.1, -0.5, 0.5, FUR.steel), stroke: C.ink, width: 0.03,
      segments: [{ cp1: pt(-0.44, -0.66), cp2: pt(0.3, -0.7), to: pt(0.36, -0.24) }] },
    { part: 'turret', shape: 'rect', x: -0.38, y: -0.32, w: 0.66, h: 0.06, fill: 'team-dark' },
    ...head(-0.08, -0.74, 0.62, FUR.black, 'cap'),
    ...burst(1.2, -0.4, 0.9),
    ...tracks(0.36),
  ];
}

function bracedCrawlerArt(): Shape[] {
  const strut = (x: number, dir: number): Shape[] => [
    { part: 'struts', shape: 'line', from: pt(x, 0.1), to: pt(x + dir * 0.3, 0.68), stroke: C.ink, width: 0.13 },
    { part: 'struts', shape: 'line', from: pt(x, 0.1), to: pt(x + dir * 0.3, 0.68), stroke: C.darkSteel, width: 0.08 },
    { part: 'struts', shape: 'rect', x: x + dir * 0.3 - 0.14, y: 0.64, w: 0.28, h: 0.1, round: 0.4, fill: C.iron, stroke: C.ink, width: 0.02 },
  ];
  return [
    ...strut(-0.7, -1),
    ...strut(0.7, 1),
    ...puffs(-0.72, -0.62, 2),
    ...crawlerHull(-0.2),
    { part: 'barrel', shape: 'poly', points: [pt(-0.06, -0.42), pt(0.66, -1.1), pt(0.84, -0.94), pt(0.18, -0.24)], fill: vertical(-1.1, -0.24, FUR.iron), stroke: C.ink, width: 0.03 },
    { part: 'barrel', shape: 'poly', points: [pt(0.6, -1.16), pt(0.76, -1.3), pt(0.98, -1.06), pt(0.84, -0.94)], fill: C.iron, stroke: C.ink, width: 0.02 },
    { part: 'barrel', shape: 'line', from: pt(0.06, -0.38), to: pt(0.7, -0.98), stroke: C.brass, width: 0.03 },
    { part: 'turret', shape: 'curve', start: pt(-0.46, -0.24), closed: true, fill: shade(-0.1, -0.5, 0.5, FUR.steel), stroke: C.ink, width: 0.03,
      segments: [{ cp1: pt(-0.44, -0.66), cp2: pt(0.3, -0.7), to: pt(0.36, -0.24) }] },
    ...head(-0.2, -0.72, 0.62, FUR.black, 'goggles'),
    ...burst(0.88, -1.22, 1.1),
    ...tracks(0.3),
  ];
}

export const crawler = b.unit({
  name: 'Siege Crawler',
  desc: 'Steam tank with a cannon, strong against armored. Braced, it plants its struts and lobs boulders 13 tiles that splash on impact; it cannot hit anything closer than 2 tiles.',
  tier: 2, from: 'foundry', requires: ['armory'],
  supply: 3, hp: 175, armor: 1, speed: 3.15, sight: 11, size: 'large', attributes: ['armored', 'mech'],
  weapons: [{ name: 'Steam Cannon', damage: 15, cooldown: 1.04, range: 7, targets: 'ground', bonus: { armored: 10 }, projectile: { speed: 25, look: 'shell' } }],
  modes: {
    braced: {
      name: 'Braced', switchTime: 2.7, speed: 0,
      weapons: [{
        name: 'Boulder Mortar', damage: 40, cooldown: 2.14, range: 13, minRange: 2, targets: 'ground', bonus: { armored: 30 },
        splash: { radius: 1.25, falloff: 'linear' }, projectile: { speed: 14, look: 'shell' },
      }],
      art: side({
        parts: bracedCrawlerArt(),
        anim: {
          idle: [blink(), hide('flash'), ...steam(2, 1.6)],
          attack: [recoil('barrel', 2.14, 0.1), flash('flash', 2.14), bob('hull', 2.14, 0.04), blink('head', 5), ...steam(2, 0.8)],
          death: wreck(['hull', 'turret', 'barrel', 'head'], ['flash']),
        },
      }),
    },
  },
  abilities: {
    brace: { name: 'Brace', desc: 'Plants its struts: 13 range splash mortar, but it cannot move.', target: 'self', effect: mode('braced') },
    unbrace: { name: 'Unbrace', desc: 'Folds back up to move.', target: 'self', effect: mode('base') },
  },
  art: side({
    parts: crawlerArt(),
    anim: {
      idle: [blink(), hide('flash'), ...steam(2, 1.8)],
      move: [bob('hull', 0.3, 0.02), bob('turret', 0.3, 0.02), bob('barrel', 0.3, 0.02), bob('head', 0.3, 0.02), blink(), hide('flash'), ...steam(2, 0.8, [-0.45, -0.3])],
      attack: [recoil('barrel', 1.04, 0.1), flash('flash', 1.04), blink('head', 5)],
      death: wreck(['hull', 'turret', 'barrel', 'head'], ['flash']),
    },
  }),
  sound: { attack: S.cannon, death: S.crash, ready: S.horn, ability: { brace: S.clank, unbrace: S.steam } },
});

// --- Harpooner ---------------------------------------------------------------------

function buggy(): Shape[] {
  return [
    { part: 'hull', shape: 'poly', points: [pt(-0.9, 0.3), pt(-0.82, -0.02), pt(-0.2, -0.08), pt(0.5, 0.0), pt(0.86, 0.2), pt(0.8, 0.34)], fill: vertical(-0.08, 0.34, FUR.team), stroke: C.ink, width: 0.03 },
    { part: 'hull', shape: 'line', from: pt(-0.8, 0.14), to: pt(0.72, 0.16), stroke: C.brass, width: 0.035 },
    ...gear(-0.62, -0.18, 0.18, 5, 'coil', shade(-0.62, -0.18, 0.18, FUR.iron)),
    { part: 'hull', shape: 'rect', x: -0.08, y: -0.38, w: 0.12, h: 0.34, fill: C.iron, stroke: C.ink, width: 0.02 },
    { part: 'launcher', shape: 'rect', x: -0.36, y: -0.6, w: 0.9, h: 0.2, round: 0.4, fill: vertical(-0.6, -0.4, FUR.steel), stroke: C.ink, width: 0.025 },
    { part: 'launcher', shape: 'rect', x: -0.36, y: -0.56, w: 0.2, h: 0.12, fill: 'team-dark' },
    { part: 'harpoon', shape: 'line', from: pt(0.4, -0.5), to: pt(0.92, -0.5), stroke: C.darkWood, width: 0.05 },
    { part: 'harpoon', shape: 'poly', points: [pt(0.9, -0.6), pt(1.14, -0.5), pt(0.9, -0.4), pt(0.96, -0.5)], fill: shade(1.0, -0.5, 0.12, FUR.steel), stroke: C.ink, width: 0.015 },
    { part: 'harpoon', shape: 'curve', start: pt(0.42, -0.48), segments: [{ cp1: pt(0.0, -0.3), cp2: pt(-0.4, -0.3), to: pt(-0.58, -0.2) }], stroke: C.darkSteel, width: 0.025 },
    ...head(-0.34, -0.8, 0.68, FUR.grizzly, 'bandana'),
    ...burst(1.18, -0.5, 0.8),
    ...wheel(-0.56, 0.46, 0.3, 'wheel-r'),
    ...wheel(0.54, 0.46, 0.3, 'wheel-f'),
  ];
}

export const harpooner = b.unit({
  name: 'Harpooner',
  desc: 'Fast steam buggy with a harpoon gun, hits ground and air. Harpoon Lock hooks an enemy and reels in 15 damage every second for 10 seconds while it stays close.',
  tier: 2, from: 'foundry', requires: ['armory'],
  supply: 3, hp: 160, armor: 1, speed: 4.1, sight: 11, size: 'large', attributes: ['armored', 'mech'],
  weapons: [{ name: 'Hook Shot', damage: 14, cooldown: 0.8, range: 5, targets: 'both', projectile: { speed: 30, look: 'spike' } }],
  abilities: {
    'lock-on': {
      name: 'Harpoon Lock', desc: 'Hooks an enemy within 7 tiles: 15 damage every second for 10 seconds. Breaks if it gets 15 tiles away.',
      target: 'enemy', range: 7, cooldown: 15, effect: { kind: 'channel', duration: 10, every: 1, effect: damage(15), leash: 15 },
    },
  },
  art: side({
    parts: buggy(),
    anim: {
      idle: [bob('hull', 1.4, 0.012), sway('launcher', 3, 3), blink(), hide('flash'), sway('head-tails', 1.4, 8)],
      move: [spin('wheel-r', 0.3), spin('wheel-f', 0.3), spin('coil', 0.6), bob('hull', 0.2, 0.025), blink(), hide('flash'), sway('head-tails', 0.3, 14)],
      attack: [recoil('harpoon', 0.8, 0.14), recoil('launcher', 0.8, 0.05), flash('flash', 0.8), blink('head', 5)],
      death: wreck(['hull', 'launcher', 'harpoon', 'head'], ['flash']),
    },
  }),
  sound: { attack: S.harpoon, death: S.crash, ready: S.steam, ability: { 'lock-on': S.harpoon } },
});

// --- Iron Kodiak -------------------------------------------------------------------

function ironKodiakArt(lance: boolean): Shape[] {
  const limb = (x0: number, y0: number, x1: number, y1: number, r: number, part: string, dark: boolean): Shape[] => [
    { part, shape: 'line', from: pt(x0, y0), to: pt(x1, y1), stroke: C.ink, width: r * 2 + 0.05 },
    { part, shape: 'line', from: pt(x0, y0), to: pt(x1, y1), stroke: dark ? C.iron : C.darkSteel, width: r * 2 },
  ];
  const fist = (x: number, y: number, part: string, dark: boolean): Shape[] => [
    { part, shape: 'rect', x: x - 0.2, y: y - 0.18, w: 0.4, h: 0.36, round: 0.35, fill: dark ? FUR.iron[1] : shade(x, y, 0.22, FUR.steel), stroke: C.ink, width: 0.03 },
    ...[-0.05, 0.07].map((d): Shape => ({ part, shape: 'line', from: pt(x + 0.1, y + d), to: pt(x + 0.2, y + d), stroke: C.ink, width: 0.02 })),
    { part, shape: 'rect', x: x - 0.26, y: y - 0.06, w: 0.1, h: 0.12, fill: dark ? C.iron : 'team-dark' },
  ];
  const foot = (x: number, part: string, dark: boolean): Shape =>
    ({ part, shape: 'rect', x: x - 0.22, y: 0.62, w: 0.48, h: 0.16, round: 0.4, fill: dark ? C.iron : shade(x, 0.7, 0.26, FUR.steel), stroke: C.ink, width: 0.025 });
  return [
    ...limb(0.06, 0.04, 0.06, 0.66, 0.13, 'leg-f', true),
    foot(0.08, 'leg-f', true),
    ...limb(0.1, -0.7, 0.5, -0.36, 0.11, 'arm-f', true),
    ...fist(0.62, -0.36, 'arm-f', true),
    ...(lance
      ? [
          { part: 'body', shape: 'poly', points: [pt(-0.5, -0.96), pt(0.4, -1.5), pt(0.5, -1.36), pt(-0.36, -0.8)], fill: vertical(-1.5, -0.8, FUR.iron), stroke: C.ink, width: 0.025 },
          { part: 'body', shape: 'line', from: pt(-0.4, -0.92), to: pt(0.42, -1.42), stroke: 'team', width: 0.035 },
        ] satisfies Shape[]
      : [
          { part: 'body', shape: 'rect', x: -0.7, y: -1.18, w: 0.44, h: 0.42, round: 0.15, fill: vertical(-1.18, -0.76, FUR.iron), stroke: C.ink, width: 0.025 },
          ...[[-0.6, -1.06], [-0.4, -1.06], [-0.6, -0.88], [-0.4, -0.88]].map(([x, y]): Shape => ({ part: 'body', shape: 'circle', x: x!, y: y!, r: 0.06, fill: C.fire, stroke: C.ink, width: 0.012 })),
        ] satisfies Shape[]),
    { part: 'body', shape: 'rect', x: -0.06, y: -1.12, w: 0.1, h: 0.26, fill: vertical(-1.12, -0.86, FUR.iron), stroke: C.ink, width: 0.02 },
    ...puffs(-0.01, -1.16, 2),
    { part: 'body', shape: 'curve', start: pt(-0.02, -0.98), closed: true, fill: shade(0, -0.5, 0.7, FUR.steel), stroke: C.ink, width: 0.035,
      segments: [
        { cp1: pt(0.46, -1.0), cp2: pt(0.62, -0.5), to: pt(0.5, -0.06) },
        { cp1: pt(0.42, 0.24), cp2: pt(-0.42, 0.24), to: pt(-0.5, -0.06) },
        { cp1: pt(-0.62, -0.5), cp2: pt(-0.46, -1.0), to: pt(-0.02, -0.98) },
      ] },
    { part: 'body', shape: 'rect', x: -0.44, y: -0.2, w: 0.9, h: 0.12, fill: 'team' },
    ...rivets([[-0.36, -0.82], [0.36, -0.82], [-0.42, -0.36], [0.44, -0.36]], 0.03, 'body'),
    { part: 'body', shape: 'ellipse', x: 0.18, y: -0.66, rx: 0.19, ry: 0.17, fill: C.glass, stroke: C.darkBrass, width: 0.04 },
    ...head(0.18, -0.66, 0.36, FUR.brown, 'goggles', 'body').filter((sh) => sh.part === 'body'),
    { part: 'body', shape: 'ellipse', x: 0.12, y: -0.74, rx: 0.07, ry: 0.04, fill: '#ffffff60' },
    // the iron bear's head
    { part: 'helm', shape: 'circle', x: 0.16, y: -1.14, r: 0.1, fill: shade(0.16, -1.14, 0.1, FUR.iron), stroke: C.ink, width: 0.02 },
    { part: 'helm', shape: 'ellipse', x: 0.36, y: -1.02, rx: 0.3, ry: 0.22, fill: shade(0.36, -1.02, 0.3, FUR.steel), stroke: C.ink, width: 0.03 },
    { part: 'helm', shape: 'circle', x: 0.34, y: -1.2, r: 0.1, fill: shade(0.34, -1.2, 0.1, FUR.steel), stroke: C.ink, width: 0.02 },
    { part: 'helm', shape: 'rect', x: 0.5, y: -1.04, w: 0.28, h: 0.16, round: 0.4, fill: shade(0.6, -0.98, 0.16, FUR.steel), stroke: C.ink, width: 0.025 },
    { part: 'helm', shape: 'rect', x: 0.52, y: -0.92, w: 0.22, h: 0.05, fill: C.iron },
    { part: 'helm', shape: 'circle', x: 0.77, y: -1.0, r: 0.04, fill: C.nose },
    glow(0.48, -1.07, 0.12, '#ffb43a', 'eyes'),
    { part: 'eyes', shape: 'ellipse', x: 0.48, y: -1.07, rx: 0.05, ry: 0.035, fill: C.flame, stroke: C.ink, width: 0.012 },
    ...limb(-0.18, 0.04, -0.18, 0.64, 0.14, 'leg-n', false),
    foot(-0.14, 'leg-n', false),
    ...limb(-0.22, -0.62, 0.42, -0.2, 0.12, 'arm', false),
    ...fist(0.56, -0.2, 'arm', false),
    ...burst(0.8, -0.2, 0.9),
  ];
}

const kodiakAnim = (cd: number) => ({
  idle: [breathe('body', 2.6, 0.012), pulse('eyes', 2, 0.6), hide('flash'), ...steam(2, 1.6, [-0.35, -0.3])],
  move: [...stride(0.7, 0.12), bob('body', 0.35, 0.035), bob('helm', 0.35, 0.035), bob('eyes', 0.35, 0.035), hide('flash'), ...steam(2, 1, [-0.45, -0.2])],
  attack: [lunge('arm', cd, 0.34), lunge('arm-f', cd, -0.08), flash('flash', cd), throb('eyes', cd, 1.4), ...steam(2, 0.7, [-0.35, -0.3])],
  death: [topple('body', 1.1, 30, 0.3), topple('helm', 1.1, 50, 0.4), fade('eyes', 0.4), hide('flash')],
});

export const ironKodiak = b.unit({
  name: 'Iron Kodiak',
  desc: 'A walking iron bear with a pilot in its chest. Rocket fists pound ground targets; a rack of flak scatters light air. Lance Mode trades the flak for a long harpoon lance against big air.',
  tier: 3, from: 'foundry', requires: ['observatory'], gas: 'high',
  supply: 6, hp: 400, armor: 1, speed: 2.6, sight: 11, size: 'massive', attributes: ['armored', 'mech', 'massive'],
  weapons: [
    { name: 'Rocket Fists', damage: 30, hits: 2, cooldown: 0.91, range: 7, targets: 'ground', projectile: { speed: 22, look: 'shell' } },
    { name: 'Flak Rack', damage: 6, hits: 4, cooldown: 2.14, range: 10, targets: 'air', bonus: { light: 6 }, splash: { radius: 0.5 } },
  ],
  modes: {
    lance: {
      name: 'Lance Mode', switchTime: 2,
      weapons: [
        { name: 'Rocket Fists', damage: 30, hits: 2, cooldown: 0.91, range: 7, targets: 'ground', projectile: { speed: 22, look: 'shell' } },
        { name: 'Sky Lance', damage: 40, cooldown: 2.14, range: 11, targets: 'air', bonus: { massive: 15 }, projectile: { speed: 26, look: 'spike' } },
      ],
      art: side({ parts: ironKodiakArt(true), anim: kodiakAnim(0.91) }),
    },
  },
  abilities: {
    lance: { name: 'Lance Mode', desc: 'Swaps the flak for a long single-target lance against armored and massive air.', target: 'self', effect: mode('lance') },
    flak: { name: 'Flak Mode', desc: 'Back to splash flak against swarms of light air.', target: 'self', effect: mode('base') },
    quake: {
      name: 'Quake Stomp', desc: 'Stomps the ground: 30 damage and a 1.5 second stun to enemies within 2.5 tiles.',
      target: 'self', cooldown: 30, effect: area(2.5, 'enemies', sequence(damage(30), status({ stun: true }, 1.5))),
    },
  },
  art: side({ parts: ironKodiakArt(false), anim: kodiakAnim(0.91) }),
  sound: { attack: S.punch, death: S.crash, ready: S.horn, ability: { lance: S.clank, flak: S.clank, quake: S.punch } },
});
`;export{e as default};
