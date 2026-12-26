const a=`// Airfield craft: biplanes that land to strafe, balloons, gunships and the Iron Mama flagship.
import { area, blink, damage, delay, linearGradient, mode, radialGradient, status, type Shape, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import {
  C, FUR, S, bearHead, blink as blinkEyes, bob, brass, breathe, fade, flash, glow, hide, metal, muzzle, puffs, recoil, rivets, rotor,
  spin, steam, sway, teamShade,
} from '../art.ts';

/** Craft sink, tilt and fade when shot down. */
const crash = (parts: readonly string[], period = 0.8): Track[] =>
  parts.map((part, i) => ({ part, period, keys: [{ t: 0, rotate: 0, scale: 1, alpha: 1 }, { t: 1, rotate: i % 2 ? -40 : 60, scale: 0.55, alpha: 0 }] }));

const biplane = (landed: boolean): Shape[] => [
  ...(landed ? [
    { part: 'gear', shape: 'rect', x: 0.2, y: -0.5, w: 0.3, h: 0.16, round: 0.4, fill: C.nose },
    { part: 'gear', shape: 'rect', x: 0.2, y: 0.34, w: 0.3, h: 0.16, round: 0.4, fill: C.nose },
  ] satisfies Shape[] : []),
  { part: 'wing', shape: 'rect', x: -0.25, y: -1.4, w: 0.6, h: 2.8, round: 0.3, fill: linearGradient([0, -1.4], [0.3, 1.4], ['team-light', 'team']), stroke: C.ink, width: 0.04 },
  { part: 'wing', shape: 'rect', x: -0.25, y: -1.4, w: 0.6, h: 0.28, round: 0.3, fill: 'team-dark' },
  { part: 'wing', shape: 'rect', x: -0.25, y: 1.12, w: 0.6, h: 0.28, round: 0.3, fill: 'team-dark' },
  { part: 'wing', shape: 'circle', x: 0.05, y: -0.95, r: 0.15, fill: C.canvas, stroke: C.honey, width: 0.06 },
  { part: 'wing', shape: 'circle', x: 0.05, y: 0.95, r: 0.15, fill: C.canvas, stroke: C.honey, width: 0.06 },
  { part: 'wing', shape: 'line', from: [-0.2, -0.6], to: [0.3, -0.6], stroke: C.darkWood, width: 0.03 },
  { part: 'wing', shape: 'line', from: [-0.2, 0.6], to: [0.3, 0.6], stroke: C.darkWood, width: 0.03 },
  { part: 'tail', shape: 'poly', points: [[-1.3, -0.5], [-0.95, -0.08], [-0.95, 0.08], [-1.3, 0.5], [-1.15, 0]], fill: 'team-dark', stroke: C.ink, width: 0.03 },
  { part: 'fuselage', shape: 'ellipse', x: -0.15, y: 0, rx: 1.1, ry: 0.28, fill: linearGradient([0, -0.28], [0, 0.28], [C.plank, C.darkWood]), stroke: C.ink, width: 0.04 },
  { part: 'fuselage', shape: 'line', from: [-1.0, 0], to: [0.5, 0], stroke: 'team', width: 0.06 },
  { part: 'fuselage', shape: 'circle', x: 0.8, y: 0, r: 0.2, fill: brass(0.8, 0, 0.2), stroke: C.ink, width: 0.03 },
  ...bearHead(-0.3, 0, 0.62, FUR.brown, 'goggles'),
  { part: 'scarf', shape: 'poly', points: [[-0.45, -0.06], [-1.0, -0.2], [-0.9, 0.02], [-0.45, 0.08]], fill: 'team-light' },
  ...(landed ? [] : rotor(0.95, 0, 0.5, 'prop')),
  ...muzzle(1.15, -0.3, 0.6, 'flash'),
  ...muzzle(1.15, 0.3, 0.6, 'flash'),
];

export const barnstormer = b.unit({
  name: 'Barnstormer',
  desc: 'Bear ace in a biplane. Long-range rockets against air; strafes ground targets. Lands in a field to become a sturdy ground gunner.',
  tier: 2, from: 'airfield', requires: ['armory'],
  supply: 2, hp: 135, armor: 0, speed: 3.85, sight: 10, size: 'medium', air: true, attributes: ['armored', 'mech'],
  weapons: [
    { name: 'Prop Rockets', damage: 10, hits: 2, cooldown: 2, range: 9, targets: 'air', bonus: { armored: 4 }, projectile: { speed: 16, look: 'spike' } },
    { name: 'Strafing Guns', damage: 12, cooldown: 1.4, range: 5, targets: 'ground' },
  ],
  modes: {
    flying: { name: 'Flying', switchTime: 1.5 },
    landed: {
      name: 'Landed', switchTime: 1.5, air: false, speed: 2.5, armor: 1,
      weapons: [{ name: 'Tail Gunner', damage: 12, cooldown: 0.86, range: 6, targets: 'ground', projectile: { speed: 28, look: 'bullet' } }],
      art: {
        parts: biplane(true),
        anim: {
          idle: [sway('scarf', 2, 5), hide('flash'), blinkEyes('head', 3.4)],
          move: [bob('fuselage', 0.3, 0.02), bob('wing', 0.3, 0.02), hide('flash')],
          attack: [recoil('fuselage', 0.86, 0.06), flash('flash', 0.86)],
          death: crash(['wing', 'fuselage', 'tail', 'head']),
        },
      },
    },
  },
  abilities: {
    land: { name: 'Land', desc: 'Touch down: a ground gunner with more range and armor. Cannot hit air.', target: 'self', effect: mode('landed') },
    'take-off': { name: 'Take Off', desc: 'Back into the sky.', target: 'self', effect: mode('flying') },
  },
  art: {
    parts: biplane(false),
    anim: {
      idle: [spin('prop', 0.12), bob('fuselage', 1.4, 0.03), bob('wing', 1.4, 0.03), sway('scarf', 0.6, 8), hide('flash'), blinkEyes('head', 3.4)],
      move: [spin('prop', 0.08), sway('wing', 1.2, 4), sway('scarf', 0.25, 12), hide('flash')],
      attack: [spin('prop', 0.08), recoil('fuselage', 1.4, 0.06), flash('flash', 1.4)],
      death: crash(['wing', 'fuselage', 'tail', 'prop', 'head']),
    },
  },
  sound: { attack: S.rockets, death: S.crash, ready: S.horn, ability: { land: S.steam, 'take-off': S.horn } },
});

export const bearloon = b.unit({
  name: 'Bearloon',
  desc: 'Bear-shaped hot-air balloon with a roomy basket. Carries 8 slots: infantry take 1, bikes 2, Kodiaks 4.',
  tier: 2, from: 'airfield', requires: ['armory'], gas: 'low',
  supply: 2, hp: 150, armor: 1, speed: 3.5, sight: 8, size: 'large', air: true, attributes: ['armored', 'mech'],
  cargo: 8,
  art: {
    parts: [
      { part: 'basket', shape: 'rect', x: -1.2, y: -0.38, w: 0.6, h: 0.76, round: 0.12, fill: linearGradient([-1.2, -0.4], [-0.6, 0.4], [C.plank, C.darkWood]), stroke: C.ink, width: 0.04 },
      ...[-0.15, 0.15].map((y): Shape => ({ part: 'basket', shape: 'line', from: [-1.2, y], to: [-0.6, y], stroke: C.darkWood, width: 0.03 })),
      ...[-0.3, 0.3].map((y): Shape => ({ part: 'basket', shape: 'circle', x: -1.28, y, r: 0.1, fill: C.canvas, stroke: C.darkWood, width: 0.02 })),
      glow(-0.6, 0, 0.3, '#ffb347', 'burner'),
      { part: 'balloon', shape: 'circle', x: -0.3, y: -0.92, r: 0.3, fill: teamShade(-0.3, -0.92, 0.3), stroke: C.ink, width: 0.03 },
      { part: 'balloon', shape: 'circle', x: -0.3, y: 0.92, r: 0.3, fill: teamShade(-0.3, 0.92, 0.3), stroke: C.ink, width: 0.03 },
      { part: 'balloon', shape: 'circle', x: -0.3, y: -0.92, r: 0.14, fill: C.pink },
      { part: 'balloon', shape: 'circle', x: -0.3, y: 0.92, r: 0.14, fill: C.pink },
      { part: 'balloon', shape: 'circle', x: -0.05, y: 0, r: 1.05, fill: teamShade(-0.05, 0, 1.05), stroke: C.ink, width: 0.04 },
      ...[-0.55, 0, 0.55].map((y): Shape => ({ part: 'balloon', shape: 'curve', start: [-1.0, y * 0.4], segments: [{ cp1: [-0.05, y * 1.9], to: [0.9, y * 0.4] }], stroke: 'team-dark', width: 0.04 })),
      { part: 'balloon', shape: 'ellipse', x: 0.62, y: 0, rx: 0.34, ry: 0.3, fill: radialGradient(0.55, -0.1, 0.4, [C.muzzle, C.muzzleDark]), stroke: C.ink, width: 0.02 },
      { part: 'balloon', shape: 'ellipse', x: 0.9, y: 0, rx: 0.1, ry: 0.12, fill: C.nose },
      ...[-1, 1].flatMap((sy): Shape[] => [
        { part: 'balloon', shape: 'circle', x: 0.32, y: sy * 0.32, r: 0.13, fill: '#ffffff', stroke: C.ink, width: 0.02 },
        { part: 'balloon', shape: 'circle', x: 0.36, y: sy * 0.32, r: 0.075, fill: C.nose },
        { part: 'balloon', shape: 'circle', x: 0.33, y: sy * 0.32 - 0.035, r: 0.025, fill: '#ffffff' },
        { part: 'balloon-lids', shape: 'circle', x: 0.32, y: sy * 0.32, r: 0.14, fill: 'team-dark', stroke: C.ink, width: 0.02 },
      ]),
      { part: 'balloon', shape: 'ellipse', x: -0.4, y: -0.4, rx: 0.25, ry: 0.15, rotate: -35, fill: '#ffffff40' },
    ],
    anim: (() => {
      const float: Track = { part: 'balloon', period: 2.6, keys: [{ t: 0, dy: 0, scale: 1 }, { t: 0.5, dy: 0.05, scale: 1.03 }, { t: 1, dy: 0, scale: 1 }] };
      return {
        idle: [float, blinkEyes('balloon', 4), bob('basket', 2.6, 0.04), { part: 'burner', period: 0.5, keys: [{ t: 0, alpha: 0.5, scale: 0.8 }, { t: 0.5, alpha: 1, scale: 1.2 }, { t: 1, alpha: 0.5, scale: 0.8 }] }],
        move: [float, blinkEyes('balloon', 4), sway('basket', 1.6, 6), { part: 'burner', period: 0.3, keys: [{ t: 0, alpha: 0.6 }, { t: 0.5, alpha: 1 }, { t: 1, alpha: 0.6 }] }],
        death: crash(['balloon', 'basket', 'balloon-lids'], 1),
      };
    })(),
  },
  sound: { death: S.crash, ready: S.steam },
});

const anchorCannon = { name: 'Anchor Cannon', damage: 60, cooldown: 1.14, range: 9, targets: 'ground' as const, projectile: { speed: 30, look: 'shell' as const } };

const gunship = (anchored: boolean): Shape[] => [
  ...(anchored ? [
    { part: 'chain', shape: 'line', from: [-0.2, 0], to: [-0.2, 1.4], stroke: C.darkSteel, width: 0.06 },
    { part: 'chain', shape: 'poly', points: [[-0.45, 1.25], [-0.2, 1.55], [0.05, 1.25], [-0.2, 1.38]], fill: metal(-0.2, 1.4, 0.3), stroke: C.ink, width: 0.03 },
  ] satisfies Shape[] : []),
  { part: 'hull', shape: 'rect', x: -1.45, y: -0.12, w: 0.7, h: 0.24, round: 0.4, fill: metal(-1.1, 0, 0.4), stroke: C.ink, width: 0.03 },
  { part: 'hull', shape: 'poly', points: [[-1.55, -0.3], [-1.3, 0], [-1.55, 0.3]], fill: 'team-dark', stroke: C.ink, width: 0.03 },
  { part: 'hull', shape: 'ellipse', x: 0, y: 0, rx: 1.0, ry: 0.55, fill: teamShade(0, 0, 1.0), stroke: C.ink, width: 0.05 },
  { part: 'hull', shape: 'line', from: [-0.9, 0], to: [0.6, 0], stroke: 'team-dark', width: 0.05 },
  ...rivets([[-0.6, -0.4], [-0.6, 0.4], [0.3, -0.45], [0.3, 0.45]], 0.04, 'hull'),
  { part: 'pods', shape: 'rect', x: -0.35, y: -0.85, w: 0.75, h: 0.26, round: 0.5, fill: metal(0, -0.72, 0.4), stroke: C.ink, width: 0.03 },
  { part: 'pods', shape: 'rect', x: -0.35, y: 0.59, w: 0.75, h: 0.26, round: 0.5, fill: metal(0, 0.72, 0.4), stroke: C.ink, width: 0.03 },
  { part: 'pods', shape: 'circle', x: 0.4, y: -0.72, r: 0.08, fill: C.honey },
  { part: 'pods', shape: 'circle', x: 0.4, y: 0.72, r: 0.08, fill: C.honey },
  { part: 'hull', shape: 'ellipse', x: 0.55, y: 0, rx: 0.4, ry: 0.36, fill: radialGradient(0.45, -0.12, 0.45, ['#d6f4ffb0', '#5aa8c8b0']), stroke: C.brass, width: 0.04 },
  ...bearHead(0.5, 0, 0.72, FUR.grizzly, 'goggles'),
  ...(anchored ? [
    { part: 'cannon', shape: 'rect', x: 0.6, y: -0.1, w: 0.7, h: 0.2, fill: C.iron, stroke: C.ink, width: 0.02 },
    ...muzzle(1.3, 0, 0.6, 'flash'),
  ] satisfies Shape[] : [...muzzle(0.55, -0.72, 0.6, 'flash'), ...muzzle(0.55, 0.72, 0.6, 'flash')]),
  ...rotor(0.35, 0, 0.82, 'rotor-front', 3),
  ...rotor(-0.65, 0, 0.82, 'rotor-back', 3),
];

const gunshipAnim = (anchored: boolean) => ({
  idle: [spin('rotor-front', 0.12), spin('rotor-back', 0.14), bob('hull', 1.2, 0.03), hide('flash'), blinkEyes('head', 3.6), ...(anchored ? [sway('chain', 2, 4)] : [])],
  move: [spin('rotor-front', 0.09), spin('rotor-back', 0.1), sway('hull', 1, 3), hide('flash')],
  attack: [spin('rotor-front', 0.1), spin('rotor-back', 0.11), anchored ? recoil('cannon', 1.14, 0.2) : recoil('pods', 1.29, 0.08), flash('flash', anchored ? 1.14 : 1.29)],
  death: crash(['hull', 'pods', 'rotor-front', 'rotor-back', 'head', ...(anchored ? ['cannon', 'chain'] : [])]),
});

export const hoverbear = b.unit({
  name: 'Hoverbear',
  desc: 'Twin-rotor gunship. Flak pods shred groups of flyers; anchors over a zone to pound ground units with its cannon.',
  tier: 3, from: 'airfield', requires: ['science-lab'],
  supply: 4, hp: 320, armor: 1, speed: 4.7, sight: 10, size: 'large', air: true, attributes: ['armored', 'mech'],
  weapons: [{ name: 'Flak Pods', damage: 6, hits: 2, cooldown: 1.29, range: 6, targets: 'air', splash: { radius: 1.2 }, projectile: { speed: 18, look: 'spike' } }],
  modes: {
    flying: { name: 'Flying', switchTime: 1.8 },
    anchored: { name: 'Anchored', switchTime: 1.8, speed: 0, armor: 2, weapons: [anchorCannon], art: { parts: gunship(true), anim: gunshipAnim(true) } },
  },
  abilities: {
    anchor: { name: 'Anchor Down', desc: 'Hover in place and pound ground targets; cannot move or hit air.', target: 'self', effect: mode('anchored') },
    'lift-anchor': { name: 'Lift Anchor', desc: 'Pull the anchor up and fly again.', target: 'self', effect: mode('flying') },
  },
  art: { parts: gunship(false), anim: gunshipAnim(false) },
  sound: { attack: S.rockets, death: S.crash, ready: S.steam, ability: { anchor: S.clank, 'lift-anchor': S.clank } },
});

export const ironMama = b.unit({
  name: 'Iron Mama',
  desc: 'Armored flagship with a mama bear figurehead. Broadside batteries hit ground and air; the Grand Cannon (researched) obliterates one target; the Rally Horn spurs nearby bears on; Full Steam jumps it across the map.',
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
      name: 'Rally Horn', desc: 'Allies within 4 tiles deal 20 % more damage for 7 seconds.',
      target: 'self', cooldown: 45, effect: area(4, 'allies', status({ damage: 0.2 }, 7)),
    },
    'full-steam': {
      name: 'Full Steam', desc: 'Vents every boiler at once: leaps up to 14 tiles away.',
      target: 'point', range: 14, cooldown: 90, effect: blink(14),
    },
  },
  art: {
    parts: [
      ...rotor(-1.3, -0.45, 0.28, 'prop-l', 3),
      ...rotor(-1.3, 0.45, 0.28, 'prop-r', 3),
      { part: 'hull', shape: 'poly', points: [[1.55, 0], [0.95, -0.82], [-1.25, -0.88], [-1.5, -0.4], [-1.5, 0.4], [-1.25, 0.88], [0.95, 0.82]], fill: metal(0, -0.3, 1.5), stroke: C.ink, width: 0.06 },
      { part: 'hull', shape: 'poly', points: [[1.25, 0], [0.8, -0.6], [-1.2, -0.62], [-1.2, 0.62], [0.8, 0.6]], fill: linearGradient([0, -0.6], [0, 0.6], [C.plank, C.darkWood]), stroke: C.ink, width: 0.03 },
      ...[-0.3, 0, 0.3].map((y): Shape => ({ part: 'hull', shape: 'line', from: [-1.2, y], to: [0.95, y], stroke: '#00000030', width: 0.03 })),
      { part: 'hull', shape: 'rect', x: -1.2, y: -0.62, w: 0.35, h: 1.24, fill: 'team', stroke: C.ink, width: 0.02 },
      { part: 'hull', shape: 'rect', x: -0.15, y: -0.62, w: 0.15, h: 1.24, fill: 'team-dark' },
      ...rivets([[1.0, -0.6], [1.0, 0.6], [0.2, -0.82], [0.2, 0.82], [-0.6, -0.85], [-0.6, 0.85], [-1.2, -0.8], [-1.2, 0.8]], 0.05, 'hull'),
      { part: 'stacks', shape: 'circle', x: -0.7, y: -0.3, r: 0.2, fill: C.iron, stroke: C.brass, width: 0.05 },
      { part: 'stacks', shape: 'circle', x: -0.7, y: 0.3, r: 0.2, fill: C.iron, stroke: C.brass, width: 0.05 },
      ...puffs([[-0.7, -0.3, 0.22], [-0.7, 0.3, 0.22]]),
      ...[-0.65, 0.35].flatMap((x): Shape[] => [
        { part: 'guns', shape: 'rect', x, y: -1.02, w: 0.2, h: 0.24, round: 0.2, fill: brass(x + 0.1, -0.9, 0.2), stroke: C.ink, width: 0.02 },
        { part: 'guns', shape: 'rect', x, y: 0.78, w: 0.2, h: 0.24, round: 0.2, fill: brass(x + 0.1, 0.9, 0.2), stroke: C.ink, width: 0.02 },
      ]),
      ...muzzle(0.45, -1.15, 0.5, 'flash'),
      ...muzzle(-0.55, 1.15, 0.5, 'flash'),
      { part: 'grand-cannon', shape: 'rect', x: -0.35, y: -0.14, w: 1.35, h: 0.28, fill: linearGradient([0, -0.14], [0, 0.14], [C.darkSteel, C.iron]), stroke: C.ink, width: 0.03 },
      { part: 'grand-cannon', shape: 'circle', x: -0.35, y: 0, r: 0.34, fill: brass(-0.35, 0, 0.34), stroke: C.ink, width: 0.04 },
      { part: 'grand-cannon', shape: 'rect', x: 0.9, y: -0.2, w: 0.16, h: 0.4, round: 0.2, fill: C.brass },
      glow(1.15, 0, 0.42, '#ffc23a', 'figure-glow'),
      ...bearHead(1.15, 0, 0.85, FUR.honey, 'none', 'figurehead'),
    ],
    anim: {
      idle: [bob('hull', 3, 0.04), spin('prop-l', 0.25), spin('prop-r', 0.25), ...steam(2, 2), hide('flash'), blinkEyes('figurehead', 5), breathe('figure-glow', 3, 0.15)],
      move: [bob('hull', 2, 0.05), spin('prop-l', 0.12), spin('prop-r', 0.12), ...steam(2, 1, [-0.5, 0]), hide('flash'), blinkEyes('figurehead', 5)],
      attack: [recoil('guns', 0.25, 0.05), flash('flash', 0.25), spin('prop-l', 0.2), spin('prop-r', 0.2), ...steam(2, 1.4), blinkEyes('figurehead', 5)],
      death: [...crash(['hull', 'grand-cannon', 'guns', 'stacks', 'figurehead', 'prop-l', 'prop-r'], 1.2), fade('figure-glow', 0.5)],
    },
  },
  sound: { attack: S.guns, death: S.crash, ready: S.horn, ability: { 'grand-cannon': S.boulder, 'rally-horn': S.horn, 'full-steam': S.steam } },
});

`;export{a as default};
