// Tier 2 (Great Root): specialists. Ironbarks smash walls, sundews lurk unseen in the moss,
// nightshades cloud and root armies, dandelions raid from above, lotus pods ferry ground troops
// and watchspores light up hidden foes.
import { area, blink, damage, mode, reveal, sequence, status } from '@slopwars/api';
import { b } from '../ids.ts';
import { chime, crawlerAnim, drifterAnim, pop, rustle, snap, sprout, timberBoom, voice, witherDeath } from '../art.ts';

export const ironbark = b.unit({
  name: 'Ironbark',
  desc: 'A knotted hardwood brute that splits armour and timber with heavy root-hammers.',
  tier: 2, requires: ['thorn-patch', 'great-root'],
  supply: 2, hp: 220, armor: 1, speed: 3, sight: 8, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Root Smash', damage: 14, hits: 2, cooldown: 1.2, range: 0.5, targets: 'ground', bonus: { armored: 6, structure: 10 } }],
  abilities: {
    crush: b.ability({
      name: 'Timber Crush', desc: 'A splintering slam on one target, cracking armour and fortifications.',
      target: 'enemy', range: 1, cooldown: 20, effect: sequence(damage(40, { structure: 60, armored: 20 }), status({ armor: -2 }, 8)),
    }),
  },
  art: {
    parts: sprout({
      r: 0.58, leaves: 6, leafLen: 1.0, leafW: 0.22, leaf: '#4f3b26', body: '#6b4d32', core: 'team', coreR: 0.3,
      over: [
        { part: 'head', shape: 'rect', x: 0.35, y: -0.25, w: 0.55, h: 0.5, round: 0.2, fill: 'team-dark', stroke: '#2c1e10', width: 0.04 },
      ],
    }),
    anim: crawlerAnim(0.9, 0.24),
  },
  sound: voice(timberBoom(180), witherDeath(800), timberBoom(210), { crush: timberBoom(130) }),
});

export const sundew = b.unit({
  name: 'Lurking Sundew',
  desc: 'Crawls on sticky tendrils, or roots itself invisible into the moss to lash passing enemies from afar.',
  tier: 2, requires: ['bog-pit'],
  supply: 2, hp: 160, armor: 0, speed: 3.2, sight: 10, size: 'medium', attributes: ['light', 'bio'],
  weapons: [{ name: 'Tendril Whip', damage: 12, cooldown: 1.3, range: 1.5, targets: 'ground' }],
  modes: {
    rooted: {
      name: 'Rooted', switchTime: 1.5, speed: 0, hidden: true,
      weapons: [{ name: 'Root Lash', damage: 32, cooldown: 1.6, range: 5, targets: 'ground', bonus: { light: 10 } }],
      art: {
        parts: [
          ...sprout({ r: 0.42, leaves: 8, leafLen: 0.95, leafW: 0.14, leaf: '#2d5c28', body: 'team-dark', core: '#d95070', coreR: 0.22 }),
          { part: 'moss', shape: 'circle', x: 0, y: 0, r: 1.1, stroke: '#3e7832', width: 0.06 },
        ],
        anim: {
          idle: [{ part: 'moss', period: 2.6, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.05 }, { t: 1, scale: 1 }] }],
          attack: [{ part: 'head', period: 0.25, keys: [{ t: 0, dx: -0.1 }, { t: 0.3, dx: 0.45 }, { t: 1, dx: 0 }] }],
        },
      },
    },
    uprooted: { name: 'Uprooted', switchTime: 1 },
  },
  abilities: {
    root: b.ability({ name: 'Take Root', desc: 'Sink into the moss: hidden, immobile, and lashing from 5 tiles.', target: 'self', effect: mode('rooted') }),
    uproot: b.ability({ name: 'Uproot', desc: 'Pull free of the moss and crawl again.', target: 'self', effect: mode('uprooted') }),
  },
  art: {
    parts: sprout({
      r: 0.46, leaves: 7, leafLen: 1.05, leafW: 0.16, leaf: '#4d8a38', body: 'team', core: '#e05a78', coreR: 0.24,
      over: [
        { part: 'head', shape: 'circle', x: 0.72, y: 0.22, r: 0.08, fill: '#f5d0d8' },
        { part: 'head', shape: 'circle', x: 0.72, y: -0.22, r: 0.08, fill: '#f5d0d8' },
      ],
    }),
    anim: crawlerAnim(1.1, 0.3),
  },
  sound: voice(snap(1100), witherDeath(700), rustle(900), {
    root: [{ wave: 'noise', duration: 0.45, gain: 0.2, filter: { type: 'lowpass', freq: 650 } }],
    uproot: [{ wave: 'noise', duration: 0.3, gain: 0.25, filter: { type: 'bandpass', freq: 900 } }],
  }),
});

export const nightshade = b.unit({
  name: 'Nightshade Bloom',
  desc: 'A drifting narcotic blossom. Its pollen clouds slow whole armies, and its creeping vines root foes in place.',
  tier: 2, requires: ['bloom-glade'],
  supply: 2, hp: 150, armor: 0, speed: 3, sight: 11, size: 'medium', air: true, attributes: ['light', 'bio', 'psionic'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Sting Pollen', damage: 7, cooldown: 1.5, range: 1, targets: 'ground' }],
  abilities: {
    pollen: b.ability({
      name: 'Pollen Haze', desc: 'A drowsy cloud over an area: enemies move at half speed and attack slower.',
      target: 'point', range: 8, energy: 75, effect: area(2.5, 'enemies', status({ speed: -0.5, attackSpeed: -0.2 }, 3)),
    }),
    vines: b.ability({
      name: 'Entangling Vines', desc: 'Roots erupt from below, holding enemies in place.', research: 'entangle',
      target: 'point', range: 7, energy: 100, effect: area(1.5, 'enemies', status({ root: true }, 3)),
    }),
  },
  art: {
    parts: sprout({
      r: 0.44, leaves: 6, leafLen: 1.2, leafW: 0.28, leaf: '#6b3a8a', body: 'team', core: '#f0d860', coreR: 0.24,
    }),
    anim: drifterAnim(0.8, 0.15),
  },
  sound: voice(chime(600), witherDeath(650), chime(720), {
    pollen: [{ wave: 'noise', duration: 0.8, attack: 0.2, gain: 0.25, filter: { type: 'bandpass', freq: 2400 } }],
    vines: [...rustle(800), { wave: 'triangle', freq: [220, 110], duration: 0.5, gain: 0.3 }],
  }),
});

export const dandelion = b.unit({
  name: 'Dandelion Drake',
  desc: 'A swift wind-borne seed glider that darts behind enemy lines and bursts onto stragglers.',
  tier: 2, requires: ['wind-canopy'],
  supply: 2, hp: 170, armor: 0, speed: 4.6, sight: 11, size: 'medium', air: true, attributes: ['light', 'bio'],
  weapons: [{ name: 'Seed Darts', damage: 12, cooldown: 1.3, range: 2.5, targets: 'both', bonus: { light: 4 }, projectile: { speed: 15, look: 'spike' } }],
  abilities: {
    gust: b.ability({
      name: 'Gust Dash', desc: 'Catch a sudden tailwind to leap onto a point and lash enemies on arrival.',
      target: 'point', range: 5, cooldown: 25, effect: sequence(blink(5), area(0.5, 'enemies', damage(30))),
    }),
  },
  art: {
    parts: sprout({
      r: 0.36, leaves: 8, leafLen: 1.3, leafW: 0.12, leaf: '#f2f0e4', body: 'team', core: '#e6c84a', coreR: 0.2,
    }),
    anim: drifterAnim(0.45, 0.25),
  },
  sound: voice(snap(2000), witherDeath(1600), rustle(2400), { gust: [{ wave: 'noise', duration: 0.45, gain: 0.3, filter: { type: 'bandpass', freq: 1800 } }] }),
});

export const lotusPod = b.unit({
  name: 'Lotus Ferry',
  desc: 'A buoyant gas-filled blossom that ferries eight slots of ground plants across cliffs and water.',
  tier: 2, requires: ['wind-canopy'],
  supply: 1, hp: 200, armor: 1, speed: 2.8, sight: 9, size: 'large', air: true, attributes: ['armored', 'bio'],
  cargo: 8, gas: 'low',
  art: {
    parts: sprout({
      r: 0.65, leaves: 6, leafLen: 1.35, leafW: 0.34, leaf: '#e8a8c0', body: 'team', core: '#f5e48a', coreR: 0.32,
    }),
    anim: drifterAnim(1.1, 0.08),
  },
  sound: voice(pop(300), witherDeath(500), chime(420)),
});

export const watchspore = b.unit({
  name: 'Watchspore',
  desc: 'A drifting lantern-fungus that sees through cloaks and illuminates wide patches of the map.',
  tier: 2, requires: ['thorn-patch', 'great-root'],
  supply: 1, hp: 120, armor: 1, speed: 3.8, sight: 12, size: 'small', air: true, attributes: ['bio'],
  detector: true, gas: 'low',
  abilities: {
    flare: b.ability({ name: 'Spore Glow', desc: 'Lights up a wide area with drifting luminescent spores.', target: 'point', range: 12, cooldown: 30, effect: reveal(10, 10) }),
  },
  art: {
    parts: sprout({
      r: 0.48, leaves: 5, leafLen: 0.95, leafW: 0.16, leaf: '#7ad8b8', body: 'team-dark', core: '#d8ff90', coreR: 0.28,
    }),
    anim: drifterAnim(0.7, 0.1),
  },
  sound: voice(chime(900), witherDeath(900), chime(1100), { flare: chime(1300) }),
});
