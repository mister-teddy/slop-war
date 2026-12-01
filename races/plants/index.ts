// Plants: a Plants vs. Zombies–inspired defensive lawn race! Mini Sunflowers drop seed
// packets onto spreading green Lawn (expanded by Sunflowers!). Potted units can root into
// the soil for heavier armor and siege range, backed by Gatling Peas, Tall-nut Bunkers,
// Cactus Spires, Spikerock Patches, flaming Torchwood damage auras, and the Cob Cannon!
import { b } from './ids.ts';
import { cherryBomb, chomper, peashooter, snowPea, sunSprout } from './units/tier1.ts';
import { cattail, fumeShroom, hypnoShroom, plantern, wallNut } from './units/tier2.ts';
import { cobCannon, gloomShroom, winterMelon } from './units/tier3.ts';
import {
  botanicalDome, cactusTower, conservatory, gatlingPea, glasshouse, lilyPond, myceliumLab,
  nursery, orchard, seedbed, spikeweed, sunflower, sunWell, tallNut, torchwood,
} from './buildings.ts';
import { research } from './research.ts';

export default b.race({
  id: 'plants',
  name: 'Plants',
  desc: 'A Plants vs. Zombies–style defensive lawn! Sunflowers spread green lawn across the map; potted Peashooters, Wall-nuts, Fume-shrooms and Winter Melons root down behind Tall-nut Bunkers, Torchwoods and Gatling Peas.',
  theme: 'defensive PvZ lawn, rooting plants, sunflower expansion, torchwood fire-aura, tall-nut bunkers, cob cannon',
  mechanics: { build: 'summon', production: 'queue', placement: 'ground', sustain: 'regenerate' },
  worker: 'sun-sprout',
  townhall: 'conservatory',
  units: {
    'sun-sprout': sunSprout, peashooter, 'snow-pea': snowPea, 'cherry-bomb': cherryBomb, chomper,
    'wall-nut': wallNut, 'fume-shroom': fumeShroom, 'hypno-shroom': hypnoShroom, cattail, plantern,
    'winter-melon': winterMelon, 'gloom-shroom': gloomShroom, 'cob-cannon': cobCannon,
  },
  buildings: {
    conservatory, glasshouse, 'botanical-dome': botanicalDome, sunflower, 'sun-well': sunWell,
    seedbed, nursery, 'mycelium-lab': myceliumLab, 'lily-pond': lilyPond, orchard,
    'gatling-pea': gatlingPea, 'tall-nut': tallNut, 'cactus-tower': cactusTower, spikeweed, torchwood,
  },
  research,
});
