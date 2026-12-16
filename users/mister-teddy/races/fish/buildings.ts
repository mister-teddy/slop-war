// Buildings grow themselves from a pearl (build: 'summon') and must be placed inside the
// power field of a Pearl Beacon (placement: 'field').
import { b } from './ids.ts';
import {
  abyssForgeArt, beaconArt, coralSpireArt, grottoArt, nacreForgeArt, sanctumArt, skyreefArt, sonarPolypArt,
  sounds, throneArt, tideArchiveArt, ventArt,
} from './art.ts';

const hum = { ready: sounds.ping(660, 0.2), death: sounds.death(120) };

export const throne = b.building({
  name: 'Coral Throne', desc: 'Heart of a colony. Hatches Glass Shrimp and receives gathered resources.',
  role: 'townhall', footprint: 'large', trains: ['shrimp'],
  hp: 1000, shields: 1000, armor: 1, art: { ...throneArt, scale: 0.71 }, sound: hum,
});

export const beacon = b.building({
  name: 'Pearl Beacon', desc: 'Supply. Its glowing pearl projects the field every other building must grow inside.',
  role: 'supply', footprint: 'small', field: 6.5,
  hp: 200, shields: 200, armor: 1, art: beaconArt, sound: hum,
});

export const vent = b.building({
  name: 'Vent Siphon', desc: 'Grows over a geyser and siphons its mineral-rich plume.',
  role: 'gas', footprint: 'medium',
  hp: 500, shields: 450, armor: 1, art: { ...ventArt, scale: 0.83 }, sound: hum,
});

export const grotto = b.building({
  name: 'Spawning Grotto', desc: 'Raises the ground forces of the reef.',
  role: 'production', footprint: 'medium', requires: ['throne'],
  trains: ['crab', 'archer', 'puffer', 'eel', 'octopus', 'torpedo-ray'],
  hp: 500, shields: 500, armor: 1, art: { ...grottoArt, scale: 0.71 }, sound: hum,
});

export const skyreef = b.building({
  name: 'Skyreef Roost', desc: 'Floating coral arch where gliders learn to leave the water.',
  role: 'production', footprint: 'medium', requires: ['tide-archive'],
  trains: ['jelly', 'flyingfish', 'manta', 'whale', 'oarfish'],
  hp: 600, shields: 600, armor: 1, art: { ...skyreefArt, scale: 0.74 }, sound: hum,
});

export const abyssForge = b.building({
  name: 'Abyss Forge', desc: 'A trench-heart that calls up the great creatures of the deep.',
  role: 'production', footprint: 'large', requires: ['leviathan-sanctum'],
  trains: ['hammerhead', 'turtle', 'oyster'],
  hp: 1000, shields: 1000, armor: 1, art: { ...abyssForgeArt, scale: 0.71 }, sound: hum,
});

export const tideArchive = b.building({
  name: 'Tide Archive', desc: 'Tech level 2. A spiral shell whose chambers hold the memories of every tide.',
  role: 'tech', techLevel: 2, footprint: 'medium', requires: ['grotto'],
  hp: 550, shields: 550, armor: 1, art: { ...tideArchiveArt, scale: 0.76 }, sound: hum,
});

export const sanctum = b.building({
  name: 'Leviathan Sanctum', desc: 'Tech level 3. The deep-eye that wakes the ancients.',
  role: 'tech', techLevel: 3, footprint: 'medium', requires: ['tide-archive'],
  hp: 600, shields: 600, armor: 1, art: { ...sanctumArt, scale: 0.71 }, sound: hum,
});

export const nacreForge = b.building({
  name: 'Nacre Forge', desc: 'Layers mother-of-pearl onto shells and fins. Researches upgrades.',
  role: 'research', footprint: 'medium', requires: ['throne'],
  hp: 550, shields: 550, armor: 1, art: { ...nacreForgeArt, scale: 0.76 }, sound: hum,
});

export const coralSpire = b.building({
  name: 'Coral Spire', desc: 'Defensive coral that fires charged polyps at ground and air targets.',
  role: 'defense', footprint: 'small', requires: ['nacre-forge'],
  hp: 300, shields: 300, armor: 1,
  weapons: [{ name: 'Polyp Bolt', damage: 20, cooldown: 1.25, range: 7, targets: 'both', projectile: { speed: 16, look: 'orb' } }],
  art: coralSpireArt,
  sound: { attack: sounds.jet(600), death: sounds.death(200), ready: sounds.ping(700, 0.2) },
});

export const sonarPolyp = b.building({
  name: 'Sonar Polyp', desc: 'Detector. Constant sonar pings reveal cloaked and submerged units nearby.',
  role: 'defense', footprint: 'small', requires: ['nacre-forge'], detector: true,
  hp: 250, shields: 200, armor: 1, art: { ...sonarPolypArt, scale: 0.9 },
  sound: { ready: sounds.ping(1500, 0.25), death: sounds.death(400) },
});
