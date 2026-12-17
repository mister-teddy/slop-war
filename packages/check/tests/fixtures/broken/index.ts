// Deliberately broken race: every block below makes one classic mistake. The checker's
// tests assert the exact error code each one produces.
// @ts-nocheck -- the type errors are the point; the runtime checker must catch them too.
import { kit, area, damage, type Sprite } from '@slopwar/api';

const b = kit<string, string, string>();
const blob: Sprite = { parts: [{ shape: 'circle', x: 0, y: 0, r: 1, fill: 'team' }] };

export default b.race({
  id: 'broken', name: 'Broken', desc: 'Mistakes.', theme: 'test', emblem: blob,
  mechanics: { build: 'construct', production: 'queue', placement: 'anywhere', sustain: 'repair' },
  worker: 'worker', townhall: 'hall',
  units: {
    worker: b.unit({
      name: 'Worker', desc: 'Gathers.', tier: 1, from: 'hall', worker: true,
      supply: 1, hp: 40, armor: 0, speed: 3, sight: 8, size: 'small', attributes: ['light'], art: blob,
    }),
    // SW1004 unknown field (typo), SW1002 string number
    typo: b.unit({
      name: 'Typo', desc: 'Has typos.', tier: 1, from: 'camp',
      supply: 1, hitpoints: 50, hp: '60', armor: 0, speed: 3, sight: 8, size: 'small', attributes: ['light'], art: blob,
    }),
    // SW2002 unknown building with did-you-mean
    lost: b.unit({
      name: 'Lost', desc: 'Wrong building.', tier: 1, from: 'cmap',
      supply: 1, hp: 50, armor: 0, speed: 3, sight: 8, size: 'small', attributes: ['light'], art: blob,
    }),
    // SW3002 declares tier 3 but trained at a tier-1 building
    sneaky: b.unit({
      name: 'Sneaky', desc: 'Claims tier 3 early.', tier: 3, from: 'camp',
      supply: 4, hp: 300, armor: 2, speed: 3, sight: 9, size: 'large', attributes: ['armored'], art: blob,
      weapons: [{ name: 'Bash', damage: 20, cooldown: 1, range: 1, targets: 'ground' }],
    }),
    // SW3007 too strong for its supply; SW3004 massive at tier 1
    chonk: b.unit({
      name: 'Chonk', desc: 'Way too much.', tier: 1, from: 'camp',
      supply: 2, hp: 1400, armor: 4, speed: 4, sight: 9, size: 'massive', attributes: ['armored'], art: blob,
      weapons: [{ name: 'Crush', damage: 90, cooldown: 0.8, range: 6, targets: 'both' }],
    }),
    // SW3009 ability with no cost; SW2018 energy without an energy pool
    spammer: b.unit({
      name: 'Spammer', desc: 'Free spells.', tier: 2, from: 'camp', requires: ['lab'],
      supply: 2, hp: 80, armor: 0, speed: 3, sight: 9, size: 'medium', attributes: ['light'], art: blob,
      abilities: {
        zap: { name: 'Zap', desc: 'Free damage.', target: 'point', range: 8, effect: area(1, 'enemies', damage(30)) },
        drain: { name: 'Drain', desc: 'Needs energy.', target: 'enemy', range: 6, energy: 50, effect: damage(40) },
      },
    }),
    // SW4004 animation of unknown part; SW1005 bad enum
    dancer: b.unit({
      name: 'Dancer', desc: 'Bad art.', tier: 1, from: 'camp',
      supply: 1, hp: 50, armor: 0, speed: 3, sight: 8, size: 'tiny', attributes: ['light'],
      art: { parts: [{ shape: 'circle', x: 0, y: 0, r: 1, fill: 'team', part: 'body' }], anim: { idle: [{ part: 'bdy', period: 1, keys: [{ t: 0 }, { t: 1, dy: 0.1 }] }] } },
    }),
  },
  buildings: {
    hall: b.building({ name: 'Hall', desc: 'Main.', role: 'townhall', footprint: 'large', hp: 1500, armor: 1, art: blob, trains: ['worker'] }),
    camp: b.building({ name: 'Camp', desc: 'Trains.', role: 'production', footprint: 'medium', hp: 1000, armor: 1, art: blob }),
    lab: b.building({ name: 'Lab', desc: 'Tech 2.', role: 'tech', techLevel: 2, footprint: 'medium', hp: 800, armor: 1, art: blob }),
    // no tech-level-3 building -> SW2007
  },
  research: {},
});
