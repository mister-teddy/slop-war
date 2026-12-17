// Smallest valid race: used by the checker's tests as a known-good baseline.
import { kit, area, damage, type Sprite } from '@slopwar/api';

type Units = 'worker' | 'grunt' | 'tank' | 'titan';
type Buildings = 'hall' | 'hut' | 'well' | 'camp' | 'lab' | 'core';
type Research = 'thick-hide';
const b = kit<Units, Buildings, Research>();

const blob: Sprite = { parts: [{ shape: 'circle', x: 0, y: 0, r: 1, fill: 'team' }] };

const worker = b.unit({
  name: 'Worker', desc: 'Gathers and builds.', tier: 1, from: 'hall', worker: true,
  supply: 1, hp: 40, armor: 0, speed: 3, sight: 8, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Poke', damage: 5, cooldown: 1.5, range: 0.5, targets: 'ground' }],
  art: blob,
});
const grunt = b.unit({
  name: 'Grunt', desc: 'Basic fighter.', tier: 1, from: 'camp',
  supply: 1, hp: 45, armor: 0, speed: 3.15, sight: 9, size: 'small', attributes: ['light', 'bio'],
  weapons: [{ name: 'Rifle', damage: 6, cooldown: 0.61, range: 5, targets: 'both' }],
  art: blob,
});
const tank = b.unit({
  name: 'Tank', desc: 'Tier-2 bruiser.', tier: 2, from: 'camp', requires: ['lab'],
  supply: 3, hp: 175, armor: 1, speed: 3.15, sight: 11, size: 'large', attributes: ['armored', 'mech'],
  weapons: [{ name: 'Cannon', damage: 15, cooldown: 1.04, range: 7, targets: 'ground', bonus: { armored: 10 } }],
  art: blob,
});
const titan = b.unit({
  name: 'Titan', desc: 'Tier-3 smasher.', tier: 3, from: 'camp', requires: ['core'],
  supply: 6, hp: 500, armor: 2, speed: 2.95, sight: 9, size: 'massive', attributes: ['armored', 'bio', 'massive'],
  weapons: [{ name: 'Slam', damage: 35, cooldown: 0.86, range: 1, targets: 'ground', splash: { radius: 1 } }],
  abilities: {
    stomp: { name: 'Stomp', desc: 'Damages nearby enemies.', target: 'self', cooldown: 20, effect: area(2, 'enemies', damage(40)) },
  },
  art: blob,
});

const building = (name: string, role: 'townhall' | 'supply' | 'gas' | 'production' | 'research', footprint: 'small' | 'medium' | 'large', hp: number) =>
  ({ name, desc: name, role, footprint, hp, armor: 1, art: blob }) as const;

export default b.race({
  id: 'mini', name: 'Mini', desc: 'Test race.', theme: 'test', emblem: blob,
  mechanics: { build: 'construct', production: 'queue', placement: 'anywhere', sustain: 'repair' },
  worker: 'worker', townhall: 'hall',
  units: { worker, grunt, tank, titan },
  buildings: {
    hall: b.building({ ...building('Hall', 'townhall', 'large', 1500), trains: ['worker'] }),
    hut: b.building(building('Hut', 'supply', 'small', 400)),
    well: b.building(building('Well', 'gas', 'medium', 500)),
    camp: b.building({ ...building('Camp', 'production', 'medium', 1000), trains: ['grunt', 'tank', 'titan'] }),
    lab: b.building({ name: 'Lab', desc: 'Tech 2', role: 'tech', techLevel: 2, footprint: 'medium', hp: 800, armor: 1, requires: ['camp'], art: blob }),
    core: b.building({ name: 'Core', desc: 'Tech 3', role: 'tech', techLevel: 3, footprint: 'medium', hp: 900, armor: 1, requires: ['lab'], art: blob }),
  },
  research: {
    'thick-hide': b.research({ name: 'Thick Hide', desc: '+20 hp', at: 'lab', tier: 2, unit: 'grunt', stats: { hp: 10 } }),
  },
});
