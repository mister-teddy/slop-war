const e=`// Aerie flyers: a healing balloon transport, a landing ornithopter, a cloaking bomber glider, a detector
// blimp with its stinger box, and the flagship.
import { blink as jump, damage, delay, heal, mode, status, type Shape } from '@slopwar/api';
import { b } from '../ids.ts';
import {
  C, FUR, S, blink, bob, breathe, burst, crash, drift, flap, flash, flicker, glow, head, hide, propeller, pt, pulse, puffs, recoil,
  rivets, shade, side, steam, stride, sway, throb, vertical, whirl,
} from '../art.ts';

const sink = (part: string): ReturnType<typeof crash> => ({ part, period: 1.4, keys: [{ t: 0, dy: 0, alpha: 1 }, { t: 1, dy: 0.5, alpha: 0 }] });
const fallen = (parts: string[], hidden: string[] = []): ReturnType<typeof crash>[] => [
  ...parts.map((p, i) => crash(p, 0.9, i % 2 ? -40 : 40)), hide('head-lids'), ...hidden.map(hide),
];

const bee = (x: number, y: number, part: string): Shape[] => [
  { part, shape: 'ellipse', x: x - 0.01, y: y - 0.05, rx: 0.045, ry: 0.03, fill: '#ffffffb0' },
  { part, shape: 'ellipse', x, y, rx: 0.055, ry: 0.04, fill: C.honey, stroke: C.ink, width: 0.012 },
  { part, shape: 'line', from: pt(x - 0.005, y - 0.035), to: pt(x - 0.005, y + 0.035), stroke: C.ink, width: 0.016 },
];

// --- Ambulloon ---------------------------------------------------------------------

function balloon(): Shape[] {
  return [
    { part: 'envelope', shape: 'curve', start: pt(-0.26, -0.06), closed: true, fill: shade(-0.2, -0.75, 0.9, FUR.team), stroke: C.ink, width: 0.035,
      segments: [
        { cp1: pt(-0.9, -0.42), cp2: pt(-0.86, -1.36), to: pt(0, -1.4) },
        { cp1: pt(0.86, -1.36), cp2: pt(0.9, -0.42), to: pt(0.26, -0.06) },
      ] },
    ...[-0.42, 0, 0.42].map((x): Shape => ({ part: 'envelope', shape: 'curve', start: pt(x * 0.4, -0.08), segments: [{ cp1: pt(x * 1.5, -0.7), to: pt(0, -1.4) }], stroke: C.canvas, width: 0.05 })),
    { part: 'envelope', shape: 'circle', x: 0.08, y: -0.74, r: 0.2, fill: C.white, stroke: C.ink, width: 0.02 },
    { part: 'envelope', shape: 'curve', start: pt(0.08, -0.88), closed: true, fill: C.honey, stroke: C.darkBrass, width: 0.015,
      segments: [{ cp1: pt(0.2, -0.7), to: pt(0.08, -0.62) }, { cp1: pt(-0.04, -0.7), to: pt(0.08, -0.88) }] },
    { part: 'envelope', shape: 'ellipse', x: -0.36, y: -1.04, rx: 0.12, ry: 0.2, fill: '#ffffff38', rotate: 25 },
    ...[[-0.26, -0.06, -0.32, 0.32], [0.26, -0.06, 0.32, 0.32]].map(([x0, y0, x1, y1]): Shape => ({ shape: 'line', from: pt(x0!, y0!), to: pt(x1!, y1!), stroke: C.darkWood, width: 0.02 })),
    { part: 'burner', shape: 'curve', start: pt(-0.08, 0.04), closed: true, fill: C.fire, segments: [{ cp1: pt(-0.06, -0.14), to: pt(0, -0.24) }, { cp1: pt(0.06, -0.14), to: pt(0.08, 0.04) }] },
    { part: 'burner', shape: 'curve', start: pt(-0.04, 0.04), closed: true, fill: C.flame, segments: [{ cp1: pt(-0.03, -0.06), to: pt(0, -0.14) }, { cp1: pt(0.03, -0.06), to: pt(0.04, 0.04) }] },
    { shape: 'rect', x: -0.1, y: 0.04, w: 0.2, h: 0.08, fill: C.iron, stroke: C.ink, width: 0.015 },
    ...head(0.1, 0.18, 0.6, FUR.brown, 'nurse'),
    { shape: 'rect', x: -0.38, y: 0.3, w: 0.76, h: 0.36, round: 0.15, fill: vertical(0.3, 0.66, FUR.wood), stroke: C.ink, width: 0.03 },
    ...[0.42, 0.54].map((y): Shape => ({ shape: 'line', from: pt(-0.36, y), to: pt(0.36, y), stroke: C.darkWood, width: 0.02 })),
    { shape: 'rect', x: -0.4, y: 0.28, w: 0.8, h: 0.06, round: 0.5, fill: 'team-dark', stroke: C.ink, width: 0.015 },
    { part: 'bags', shape: 'ellipse', x: -0.44, y: 0.52, rx: 0.07, ry: 0.09, fill: C.canvas, stroke: C.darkWood, width: 0.015 },
    { part: 'bags', shape: 'ellipse', x: 0.44, y: 0.52, rx: 0.07, ry: 0.09, fill: C.canvas, stroke: C.darkWood, width: 0.015 },
  ];
}

export const ambulloon = b.unit({
  name: 'Ambulloon',
  desc: 'Hot-air ambulance. Carries 8 slots (infantry 1, Firecarts 2, Crawlers 4) and drips honey on hurt living allies to heal them. Afterburner: a short burst of speed.',
  tier: 2, from: 'aerie', requires: ['armory'], gas: 'low',
  supply: 2, hp: 150, armor: 1, speed: 3.5, sight: 9, size: 'large', air: true, attributes: ['armored', 'mech'],
  energy: { max: 200, start: 50 },
  cargo: 8,
  abilities: {
    mend: {
      name: 'Honey Mend', desc: 'Heals a living ally for 20.', target: 'ally', range: 4, energy: 10, autocast: true,
      only: { attributes: ['bio'] }, effect: heal(20),
    },
    afterburner: {
      name: 'Afterburner', desc: '+70 % movement speed for 4 seconds.', target: 'self', cooldown: 14,
      effect: status({ speed: 0.7 }, 4),
    },
  },
  art: side({
    parts: balloon(),
    anim: {
      idle: [flicker('burner', 0.3), sway('bags', 2.2, 8), breathe('envelope', 3, 0.012), blink()],
      move: [flicker('burner', 0.2), sway('bags', 0.8, 14), drift('envelope', 1.2, -0.03), blink()],
      attack: [flicker('burner', 0.2), throb('burner', 0.5, 1.3), blink()],
      death: fallen(['envelope', 'head', 'bags'], ['burner']),
    },
  }),
  sound: { death: S.crash, ready: S.whistle, ability: { mend: S.heal, afterburner: S.steam } },
});

// --- Flapjack ----------------------------------------------------------------------

const wing = (x: number, y: number, part: string, fill: Shape['fill'], s = 1): Shape[] => [
  { part, shape: 'curve', start: pt(x, y), closed: true, fill, stroke: C.ink, width: 0.025,
    segments: [
      { cp1: pt(x - 0.2 * s, y - 0.6 * s), cp2: pt(x - 0.7 * s, y - 0.9 * s), to: pt(x - 1.0 * s, y - 0.86 * s) },
      { cp1: pt(x - 0.86 * s, y - 0.6 * s), cp2: pt(x - 0.6 * s, y - 0.2 * s), to: pt(x - 0.4 * s, y + 0.04 * s) },
    ] },
  ...[0.3, 0.55, 0.8].map((f): Shape => ({ part, shape: 'line', from: pt(x - 0.05 * s, y), to: pt(x - f * 1.0 * s, y - (0.3 + f * 0.6) * s), stroke: C.darkWood, width: 0.02 })),
];

function boatHull(y: number): Shape[] {
  return [
    { part: 'hull', shape: 'poly', points: [pt(-1.22, y - 0.34), pt(-1.32, y - 0.12), pt(-1.12, y + 0.04)], fill: 'team', stroke: C.ink, width: 0.02 },
    { part: 'hull', shape: 'poly', points: [pt(-1.2, y - 0.02), pt(-1.42, y - 0.02), pt(-1.2, y + 0.14)], fill: C.canvas, stroke: C.ink, width: 0.02 },
    { part: 'hull', shape: 'curve', start: pt(-1.16, y - 0.04), closed: true, fill: vertical(y - 0.1, y + 0.34, FUR.wood), stroke: C.ink, width: 0.03,
      segments: [{ cp1: pt(-0.2, y - 0.12), to: pt(0.86, y - 0.04) }, { cp1: pt(0.8, y + 0.3), cp2: pt(0.2, y + 0.34), to: pt(-0.4, y + 0.3) }, { cp1: pt(-0.9, y + 0.26), to: pt(-1.16, y - 0.04) }] },
    { part: 'hull', shape: 'line', from: pt(-1.0, y + 0.08), to: pt(0.74, y + 0.08), stroke: 'team', width: 0.05 },
    { part: 'hull', shape: 'rect', x: 0.3, y: y + 0.2, w: 0.5, h: 0.1, round: 0.4, fill: C.iron, stroke: C.ink, width: 0.015 },
  ];
}

function flapjackArt(): Shape[] {
  return [
    ...wing(0.0, -0.3, 'wing-f', FUR.canvas[1], 0.9),
    ...head(0.24, -0.3, 0.62, FUR.brown, 'goggles'),
    { part: 'scarf', shape: 'poly', points: [pt(0.1, -0.12), pt(-0.32, -0.24), pt(-0.26, -0.1), pt(0.06, -0.06)], fill: 'team', stroke: C.ink, width: 0.015 },
    ...boatHull(0.0),
    ...wing(0.1, -0.24, 'wing', vertical(-1.1, -0.2, FUR.canvas)),
    ...burst(0.9, 0.25, 0.7),
  ];
}

function landedFlapjackArt(): Shape[] {
  const birdLeg = (x: number, part: string, dark: boolean): Shape[] => [
    { part, shape: 'line', from: pt(x, 0.0), to: pt(x - 0.14, 0.36), stroke: dark ? C.darkWood : C.wood, width: 0.07 },
    { part, shape: 'line', from: pt(x - 0.14, 0.36), to: pt(x + 0.04, 0.72), stroke: dark ? C.darkWood : C.wood, width: 0.06 },
    { part, shape: 'poly', points: [pt(x - 0.12, 0.74), pt(x + 0.24, 0.7), pt(x + 0.08, 0.78)], fill: C.iron },
  ];
  return [
    ...birdLeg(0.1, 'leg-f', true),
    ...head(0.24, -0.62, 0.62, FUR.brown, 'goggles'),
    ...boatHull(-0.32),
    { part: 'wing', shape: 'poly', points: [pt(0.2, -0.5), pt(-1.1, -0.66), pt(-0.9, -0.42), pt(0.1, -0.36)], fill: vertical(-0.66, -0.36, FUR.canvas), stroke: C.ink, width: 0.025 },
    ...birdLeg(-0.3, 'leg-n', false),
    ...burst(0.9, -0.07, 0.7),
  ];
}

export const flapjack = b.unit({
  name: 'Flapjack',
  desc: 'Flapping ornithopter. Long-range darts against air, strong against armored; drops acorns on ground targets. Lands on stilt legs to become a ground skirmisher.',
  tier: 2, from: 'aerie', requires: ['armory'],
  supply: 2, hp: 135, armor: 0, speed: 3.85, sight: 10, size: 'medium', air: true, attributes: ['armored', 'mech'],
  weapons: [
    { name: 'Talon Darts', damage: 10, hits: 2, cooldown: 2, range: 9, targets: 'air', bonus: { armored: 4 }, projectile: { speed: 16, look: 'spike' } },
    { name: 'Acorn Drop', damage: 12, cooldown: 1.4, range: 5, targets: 'ground', projectile: { speed: 14, look: 'shell' } },
  ],
  modes: {
    flying: { name: 'Flying', switchTime: 1.5 },
    landed: {
      name: 'Landed', switchTime: 1.5, air: false, speed: 2.5, armor: 1,
      weapons: [{ name: 'Dart Volley', damage: 12, cooldown: 0.86, range: 6, targets: 'ground', projectile: { speed: 24, look: 'spike' } }],
      art: side({
        parts: landedFlapjackArt(),
        anim: {
          idle: [blink(), hide('flash'), bob('hull', 2, 0.015), bob('wing', 2, 0.015), bob('head', 2, 0.015)],
          move: [...stride(0.4, 0.12), bob('hull', 0.2, 0.03), bob('wing', 0.2, 0.03), bob('head', 0.2, 0.03), blink(), hide('flash')],
          attack: [recoil('hull', 0.86, 0.05), flash('flash', 0.86), blink('head', 5)],
          death: [crash('hull', 0.8, 30), crash('wing', 0.8, -30), hide('head-lids'), hide('flash')],
        },
      }),
    },
  },
  abilities: {
    land: { name: 'Land', desc: 'Touches down on stilt legs: a ground skirmisher with more armor. Cannot hit air.', target: 'self', effect: mode('landed') },
    'take-off': { name: 'Take Off', desc: 'Back into the sky.', target: 'self', effect: mode('flying') },
  },
  art: side({
    parts: flapjackArt(),
    anim: {
      idle: [flap('wing', 0.5), flap('wing-f', 0.5), sway('scarf', 1.2, 8), blink(), hide('flash')],
      move: [flap('wing', 0.32), flap('wing-f', 0.32), sway('scarf', 0.4, 14), bob('hull', 0.32, 0.03), bob('head', 0.32, 0.03), blink(), hide('flash')],
      attack: [flap('wing', 0.4), flap('wing-f', 0.4), recoil('hull', 1, 0.04), flash('flash', 1), blink('head', 5)],
      death: fallen(['hull', 'wing', 'wing-f', 'head'], ['flash']),
    },
  }),
  sound: { attack: S.rockets, death: S.crash, ready: S.prop, ability: { land: S.clank, 'take-off': S.prop } },
});

// --- Nightglider -------------------------------------------------------------------

const hive = (x: number, y: number, part: string): Shape[] => [
  { part, shape: 'line', from: pt(x, y - 0.2), to: pt(x, y - 0.1), stroke: C.darkWood, width: 0.02 },
  { part, shape: 'ellipse', x, y, rx: 0.1, ry: 0.12, fill: shade(x, y, 0.12, [C.honey, C.darkBrass]), stroke: C.ink, width: 0.015 },
  { part, shape: 'line', from: pt(x - 0.09, y + 0.02), to: pt(x + 0.09, y + 0.02), stroke: C.darkBrass, width: 0.015 },
];

function glider(): Shape[] {
  return [
    ...propeller(-0.92, -0.08, 0.3, 'prop'),
    { shape: 'line', from: pt(-0.86, -0.08), to: pt(0.3, -0.08), stroke: C.iron, width: 0.04 },
    { shape: 'line', from: pt(-0.1, -0.5), to: pt(-0.1, -0.08), stroke: C.iron, width: 0.035 },
    { shape: 'line', from: pt(0.3, -0.48), to: pt(0.2, -0.08), stroke: C.iron, width: 0.035 },
    ...hive(-0.3, 0.24, 'bombs'),
    ...hive(0.04, 0.24, 'bombs'),
    { part: 'pilot', shape: 'ellipse', x: -0.22, y: 0.0, rx: 0.42, ry: 0.13, fill: shade(-0.22, 0.0, 0.42, FUR.night), stroke: C.ink, width: 0.025 },
    { part: 'pilot', shape: 'line', from: pt(-0.6, 0.02), to: pt(0.1, 0.0), stroke: 'team', width: 0.03 },
    ...head(0.32, -0.06, 0.58, FUR.black, 'hood'),
    { part: 'goggle', shape: 'rect', x: 0.36, y: -0.13, w: 0.18, h: 0.06, round: 0.5, fill: 'team-light', stroke: C.ink, width: 0.012 },
    { part: 'wing', shape: 'poly', points: [
      pt(0.74, -0.52), pt(-0.3, -0.98), pt(-1.04, -0.86), pt(-0.9, -0.62), pt(-0.98, -0.42), pt(-0.66, -0.4), pt(-0.6, -0.24), pt(-0.28, -0.34), pt(0.0, -0.3),
    ], fill: vertical(-0.98, -0.24, FUR.night), stroke: C.ink, width: 0.03 },
    { part: 'wing', shape: 'line', from: pt(0.74, -0.52), to: pt(-0.3, -0.98), stroke: 'team', width: 0.05 },
    ...[[-1.0, -0.84], [-0.94, -0.44], [-0.6, -0.26]].map(([x, y]): Shape => ({ part: 'wing', shape: 'line', from: pt(0.6, -0.5), to: pt(x!, y!), stroke: '#6c7499', width: 0.02 })),
    ...burst(0.04, 0.42, 0.6),
  ];
}

export const nightglider = b.unit({
  name: 'Nightglider',
  desc: 'Bat-winged glider that drops beehive bombs on ground targets. Vanish (researched): cloaked for 12 seconds.',
  tier: 2, from: 'aerie', requires: ['armory'], gas: 'high',
  supply: 3, hp: 140, armor: 0, speed: 3.85, sight: 10, size: 'medium', air: true, attributes: ['light', 'mech'],
  energy: { max: 200, start: 50 },
  weapons: [{ name: 'Hive Bombs', damage: 12, hits: 2, cooldown: 1.25, range: 6, targets: 'ground', projectile: { speed: 14, look: 'shell' } }],
  abilities: {
    vanish: {
      name: 'Vanish', desc: 'Cloaked for 12 seconds: unseen without a detector.', target: 'self', energy: 50, research: 'shadow-silk',
      effect: status({ cloak: true }, 12),
    },
  },
  art: side({
    parts: glider(),
    anim: {
      idle: [whirl('prop', 0.12), sway('wing', 2.4, 3), pulse('goggle', 2, 0.5), blink(), hide('flash')],
      move: [whirl('prop', 0.1), bob('wing', 0.8, 0.03), bob('pilot', 0.8, 0.03), bob('head', 0.8, 0.03), pulse('goggle', 1, 0.5), blink(), hide('flash')],
      attack: [whirl('prop', 0.1), flash('flash', 1.25), bob('bombs', 1.25, 0.12), blink('head', 5)],
      death: fallen(['wing', 'pilot', 'head', 'bombs'], ['flash']),
    },
  }),
  sound: { attack: S.bombs, death: S.crash, ready: S.hush, ability: { vanish: S.hush } },
});

// --- Lookout & Stinger Box ---------------------------------------------------------

function blimp(): Shape[] {
  return [
    { part: 'fins', shape: 'poly', points: [pt(-0.72, -0.62), pt(-1.14, -0.98), pt(-1.04, -0.56), pt(-1.14, -0.18), pt(-0.72, -0.44)], fill: 'team-dark', stroke: C.ink, width: 0.025 },
    { part: 'envelope', shape: 'ellipse', x: 0, y: -0.56, rx: 0.96, ry: 0.4, fill: shade(-0.1, -0.6, 0.96, FUR.canvas), stroke: C.ink, width: 0.035 },
    ...[-0.5, 0, 0.5].map((x): Shape => ({ part: 'envelope', shape: 'curve', start: pt(x, -0.95), segments: [{ cp1: pt(x + 0.12, -0.56), to: pt(x, -0.17) }], stroke: 'team', width: 0.06 })),
    { part: 'envelope', shape: 'ellipse', x: -0.2, y: -0.76, rx: 0.4, ry: 0.08, fill: '#ffffff50' },
    { part: 'lens', shape: 'circle', x: 0.86, y: -0.56, r: 0.17, fill: shade(0.86, -0.56, 0.17, FUR.brass), stroke: C.ink, width: 0.025 },
    glow(0.9, -0.56, 0.26, C.glass, 'lens-glow'),
    { part: 'lens-glow', shape: 'circle', x: 0.9, y: -0.56, r: 0.1, fill: C.glass, stroke: C.ink, width: 0.015 },
    ...[[-0.3, -0.18, -0.34, 0.06], [0.3, -0.18, 0.32, 0.06]].map(([x0, y0, x1, y1]): Shape => ({ shape: 'line', from: pt(x0!, y0!), to: pt(x1!, y1!), stroke: C.darkWood, width: 0.02 })),
    ...head(0.02, -0.02, 0.56, FUR.grizzly, 'cap'),
    { part: 'spyglass', shape: 'rect', x: 0.12, y: -0.09, w: 0.46, h: 0.08, round: 0.3, fill: shade(0.35, -0.05, 0.23, FUR.brass), stroke: C.ink, width: 0.015 },
    { part: 'spyglass', shape: 'circle', x: 0.6, y: -0.05, r: 0.05, fill: C.glass, stroke: C.darkBrass, width: 0.015 },
    { shape: 'curve', start: pt(-0.44, 0.06), closed: true, fill: vertical(0.06, 0.3, FUR.wood), stroke: C.ink, width: 0.025,
      segments: [{ cp1: pt(0, 0.04), to: pt(0.42, 0.06) }, { cp1: pt(0.36, 0.3), to: pt(0, 0.3) }, { cp1: pt(-0.36, 0.3), to: pt(-0.44, 0.06) }] },
    ...propeller(-0.5, 0.14, 0.18, 'prop'),
  ];
}

export const lookout = b.unit({
  name: 'Lookout',
  desc: 'Detector blimp with a great lens. Drops a Stinger Box that shoots at anything near it; Static Net jams a machine for 6 seconds.',
  tier: 2, from: 'aerie', requires: ['armory'], gas: 'high',
  supply: 2, hp: 140, armor: 1, speed: 3.85, sight: 11, size: 'medium', air: true, attributes: ['light', 'mech'],
  energy: { max: 200, start: 50 },
  detector: true,
  abilities: {
    'stinger-box': {
      name: 'Stinger Box', desc: 'Drops a hive box that stings ground and air within 6 tiles for 10 seconds.',
      target: 'point', range: 3, energy: 50, effect: b.summon('stinger-box', 1, 10),
    },
    'static-net': {
      name: 'Static Net', desc: 'Jams a machine: it cannot move, attack or cast for 6 seconds.',
      target: 'enemy', range: 9, energy: 75, only: { attributes: ['mech'] }, effect: status({ stun: true }, 6),
    },
  },
  art: side({
    parts: blimp(),
    anim: {
      idle: [whirl('prop'), pulse('lens-glow', 1.6, 0.4), sway('spyglass', 3, 4), bob('envelope', 2.6, 0.02), bob('lens', 2.6, 0.02), bob('fins', 2.6, 0.02), blink()],
      move: [whirl('prop', 0.1), pulse('lens-glow', 0.8, 0.4), bob('envelope', 1.2, 0.03), bob('lens', 1.2, 0.03), bob('fins', 1.2, 0.03), blink()],
      attack: [whirl('prop'), throb('lens-glow', 0.4, 1.4), blink()],
      death: fallen(['envelope', 'fins', 'lens', 'head', 'spyglass'], ['lens-glow']),
    },
  }),
  sound: { death: S.crash, ready: S.prop, ability: { 'stinger-box': S.buzz, 'static-net': S.zap } },
});

export const stingerBox = b.unit({
  name: 'Stinger Box',
  desc: 'A hive box on legs, dropped by a Lookout. Angry bees sting ground and air within 6 tiles. Lasts 10 seconds.',
  tier: 2,
  supply: 1, hp: 150, armor: 1, speed: 0, sight: 7, size: 'small', attributes: ['armored', 'mech'],
  weapons: [{ name: 'Bee Swarm', damage: 18, cooldown: 0.57, range: 6, targets: 'both', projectile: { speed: 18, look: 'spike' } }],
  art: side({
    parts: [
      ...[[-0.36, 0.74], [0.4, 0.74], [0.04, 0.78]].map(([x, y]): Shape => ({ shape: 'line', from: pt(0, 0.1), to: pt(x!, y!), stroke: C.darkWood, width: 0.06 })),
      { part: 'box', shape: 'rect', x: -0.4, y: -0.4, w: 0.8, h: 0.6, round: 0.08, fill: vertical(-0.4, 0.2, FUR.wood), stroke: C.ink, width: 0.03 },
      ...[-0.2, 0.0].map((y): Shape => ({ part: 'box', shape: 'line', from: pt(-0.38, y), to: pt(0.38, y), stroke: C.darkWood, width: 0.02 })),
      { part: 'box', shape: 'poly', points: [pt(-0.5, -0.38), pt(0, -0.7), pt(0.5, -0.38)], fill: 'team', stroke: C.ink, width: 0.025 },
      { part: 'box', shape: 'ellipse', x: 0.22, y: 0.06, rx: 0.1, ry: 0.06, fill: C.ink },
      { part: 'box', shape: 'curve', start: pt(-0.3, 0.2), segments: [{ cp1: pt(-0.28, 0.34), to: pt(-0.24, 0.36) }], stroke: C.honey, width: 0.05 },
      ...bee(-0.5, -0.5, 'bee0'),
      ...bee(0.56, -0.24, 'bee1'),
      ...bee(0.2, -0.86, 'bee2'),
      ...[[0.42, 0.0], [0.56, 0.1], [0.5, -0.08]].flatMap(([x, y]) => bee(x!, y!, 'swarm')),
    ],
    anim: {
      idle: [drift('bee0', 0.7, 0.14), bob('bee1', 0.5, 0.12), drift('bee2', 0.6, -0.12), hide('swarm'), breathe('box', 1.2, 0.02)],
      attack: [drift('bee0', 0.4, 0.16), bob('bee1', 0.3, 0.14), drift('bee2', 0.35, -0.14), { part: 'swarm', period: 0.57, keys: [{ t: 0, dx: 0, alpha: 1 }, { t: 1, dx: 0.5, alpha: 0 }] }, throb('box', 0.57, 1.05)],
      death: [{ part: 'box', period: 0.6, keys: [{ t: 0, dy: 0, alpha: 1 }, { t: 1, dy: 0.3, alpha: 0 }] }, hide('swarm')],
    },
  }),
  sound: { attack: S.sting, death: S.whack, ready: S.buzz },
});

// --- Ursa Major --------------------------------------------------------------------

const DIPPER: readonly [number, number][] = [[-0.81, -0.78], [-0.51, -0.83], [-0.23, -0.76], [0.04, -0.68], [0.09, -0.44], [0.44, -0.41], [0.48, -0.66]];

function star(x: number, y: number, r: number, part: string): Shape {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const rr = i % 2 ? r * 0.42 : r;
    pts.push(pt(x + Math.cos(a) * rr, y + Math.sin(a) * rr));
  }
  return { part, shape: 'poly', points: pts, fill: C.brass, stroke: C.flame, width: 0.01 };
}

function ursaMajorArt(): Shape[] {
  return [
    { part: 'fins', shape: 'poly', points: [pt(-1.0, -0.72), pt(-1.28, -0.94), pt(-1.24, -0.62), pt(-1.28, -0.34), pt(-1.0, -0.5)], fill: 'team-dark', stroke: C.ink, width: 0.03 },
    { part: 'envelope', shape: 'curve', start: pt(1.1, -0.62), closed: true, fill: shade(-0.25, -0.75, 1.1, FUR.night), stroke: C.ink, width: 0.04,
      segments: [
        { cp1: pt(1.1, -0.885), cp2: pt(0.585, -1.1), to: pt(-0.05, -1.1) },
        { cp1: pt(-0.685, -1.1), cp2: pt(-1.2, -0.885), to: pt(-1.2, -0.62) },
        { cp1: pt(-1.2, -0.355), cp2: pt(-0.685, -0.14), to: pt(-0.05, -0.14) },
        { cp1: pt(0.585, -0.14), cp2: pt(1.1, -0.355), to: pt(1.1, -0.62) },
      ] },
    { part: 'envelope', shape: 'curve', start: pt(-1.16, -0.56), segments: [{ cp1: pt(-0.05, -0.18), to: pt(1.06, -0.5) }], stroke: 'team', width: 0.08 },
    ...DIPPER.map(([x, y], i) => star(x, y, i === 6 ? 0.09 : 0.07, 'stars')),
    ...[[-0.8, -0.2, -0.84, 0.06], [-0.1, -0.16, -0.1, 0.06], [0.6, -0.2, 0.64, 0.06]].map(([x0, y0, x1, y1]): Shape => ({ shape: 'line', from: pt(x0!, y0!), to: pt(x1!, y1!), stroke: C.iron, width: 0.04 })),
    { shape: 'rect', x: -0.72, y: -0.24, w: 0.14, h: 0.3, fill: vertical(-0.24, 0.06, FUR.iron), stroke: C.ink, width: 0.02 },
    ...puffs(-0.65, -0.3, 2),
    ...head(-0.2, -0.06, 0.58, FUR.grizzly, 'cap'),
    { part: 'hull', shape: 'curve', start: pt(-1.3, 0.02), closed: true, fill: vertical(0, 0.6, FUR.wood), stroke: C.ink, width: 0.04,
      segments: [{ cp1: pt(-0.2, 0.08), to: pt(0.92, 0.02) }, { cp1: pt(0.96, 0.46), cp2: pt(0.4, 0.6), to: pt(-0.4, 0.58) }, { cp1: pt(-1.0, 0.56), cp2: pt(-1.3, 0.4), to: pt(-1.3, 0.02) }] },
    { part: 'hull', shape: 'line', from: pt(-1.24, 0.14), to: pt(0.9, 0.14), stroke: 'team', width: 0.06 },
    { part: 'hull', shape: 'line', from: pt(-1.1, 0.44), to: pt(0.6, 0.44), stroke: C.iron, width: 0.04 },
    ...[-0.86, -0.4, 0.06, 0.5].map((x): Shape => ({ part: 'guns', shape: 'circle', x, y: 0.3, r: 0.08, fill: C.iron, stroke: C.brass, width: 0.025 })),
    ...rivets([[-1.1, 0.44], [-0.6, 0.44], [-0.1, 0.44], [0.4, 0.44]], 0.025, 'hull'),
    ...head(1.06, 0.12, 0.95, FUR.brass, 'none', 'figure').filter((sh) => sh.part === 'figure'),
    glow(1.18, 0.05, 0.14, '#9fe8ff', 'figure-eyes'),
    ...propeller(-1.32, 0.24, 0.26, 'prop'),
    ...[-0.63, 0.28].flatMap((x) => burst(x, 0.3, 0.6, 'flash')),
  ];
}

export const ursaMajor = b.unit({
  name: 'Ursa Major',
  desc: 'The flagship: a great sky-galleon under a starry envelope, with a golden bear on its prow. Broadside batteries hit ground and air. Star Jump crosses 14 tiles in a flash; Big Dipper (researched) fires a giant shell that lands 1.5 seconds later.',
  tier: 3, from: 'aerie', requires: ['observatory'], limit: 1, gas: 'high',
  supply: 8, hp: 820, armor: 3, speed: 2.6, sight: 12, size: 'massive', air: true, attributes: ['armored', 'mech', 'massive'],
  weapons: [{ name: 'Broadside', damage: 8, cooldown: 0.25, range: 6, targets: 'both' }],
  abilities: {
    'star-jump': {
      name: 'Star Jump', desc: 'Jumps to a point up to 14 tiles away.', target: 'point', range: 14, cooldown: 70,
      effect: jump(14),
    },
    'big-dipper': {
      name: 'Big Dipper', desc: 'Charges the great cannon: 240 damage to one target, landing 1.5 seconds later.',
      target: 'enemy', range: 10, cooldown: 60, research: 'big-dipper', effect: delay(1.5, damage(240)),
    },
  },
  art: side({
    parts: ursaMajorArt(),
    anim: {
      idle: [whirl('prop'), pulse('stars', 2.4, 0.6), pulse('figure-eyes', 1.8, 0.5), hide('flash'), ...steam(2, 1.8), blink()],
      move: [whirl('prop', 0.1), pulse('stars', 1.2, 0.6), pulse('figure-eyes', 1, 0.5), hide('flash'), ...steam(2, 1, [-0.45, -0.3]), blink()],
      attack: [whirl('prop'), flash('flash', 0.25), recoil('guns', 0.25, 0.03), pulse('figure-eyes', 0.3, 0.6), ...steam(2, 1), blink()],
      death: [sink('envelope'), sink('stars'), sink('fins'), crash('hull', 1.4, 12), crash('guns', 1.4, 12), crash('figure', 1.4, 12), hide('head-lids'), hide('flash')],
    },
  }),
  sound: { attack: S.broadside, death: S.crash, ready: S.horn, ability: { 'star-jump': S.aurora, 'big-dipper': S.mortar } },
});
`;export{e as default};
