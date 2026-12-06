const e=`// Tier 3 mobile Plants (Solstice Crown): Duskcap 360-degree spore juggernaut and the Maize Mortar flagship.
import { area, barrier, damage, delay, heal, sequence, status, zone } from '@slopwar/api';
import { b } from '../ids.ts';
import { duskcapArt, fumePuff, kaboom, maizeMortarArt, sunny, voice, wiltDeath } from '../art.ts';

export const duskcap = b.unit({
  name: 'Duskcap',
  desc: 'A heavily armored eight-nozzle midnight mushroom. Shreds every enemy around it with rapid 360° spore bursts and lingering dark fog.',
  tier: 3, from: 'potting-grove', requires: ['solstice-crown'],
  supply: 6, hp: 580, armor: 3, speed: 2.3, sight: 10, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{
    name: '8-Way Dusk Burst', damage: 24, hits: 2, cooldown: 1.2, range: 2.8, targets: 'both',
    splash: { radius: 2.2, falloff: 'none' },
  }],
  abilities: {
    sporeFog: b.ability({
      name: 'Spore Fog', desc: 'Blankets the area in dense purple fumes for 5 seconds, melting all nearby enemies.',
      target: 'self', cooldown: 22,
      effect: zone(2.8, 5, 'enemies', damage(13), 0.5),
    }),
  },
  art: duskcapArt,
  sound: voice(fumePuff(420), wiltDeath(300), fumePuff(520), { sporeFog: fumePuff(340) }),
});

export const maizeMortar = b.unit({
  name: 'Maize Mortar',
  desc: 'The garden\\'s wheeled siege flagship. Only one can exist. Fires 13-tile delayed Kernel Strikes, showers allies with healing Bloom Surge barriers, and hijacks enemy minds with Hypno-Pollen.',
  tier: 3, from: 'potting-grove', requires: ['solstice-crown'], limit: 1,
  supply: 8, hp: 840, armor: 3, speed: 1.8, sight: 13, size: 'massive', attributes: ['armored', 'bio', 'massive'],
  energy: { max: 200, start: 100 },
  weapons: [
    { name: 'Kernel Barrage', damage: 30, cooldown: 1.8, range: 8.5, targets: 'ground', splash: { radius: 1.2, falloff: 'linear' }, projectile: { speed: 13, look: 'shell' } },
    { name: 'Popcorn Flak', damage: 15, hits: 2, cooldown: 1.4, range: 7, targets: 'air', projectile: { speed: 17, look: 'orb' } },
  ],
  abilities: {
    kernelStrike: b.ability({
      name: 'Kernel Strike', desc: 'Launches a colossal buttered corn shell that crashes down 1.8s later for devastating splash damage.',
      target: 'point', range: 13, cooldown: 48,
      effect: delay(1.8, area(2.8, 'enemies', damage(110, { structure: 75 }))),
    }),
    bloomSurge: b.ability({
      name: 'Bloom Surge', desc: 'Showers nearby allied plants in golden pollen: heals 40 HP and grants a 60-point leaf barrier for 8 seconds.',
      target: 'self', cooldown: 55,
      effect: area(3.5, 'allies', sequence(heal(40), barrier(60, 8))),
    }),
    hypnoPollen: b.ability({
      name: 'Hypno-Pollen', desc: 'Channels swirling pollen into one enemy, seizing control of it for 4 seconds.',
      target: 'enemy', range: 7.5, energy: 100,
      effect: { kind: 'channel', duration: 4, every: 0.5, leash: 9, effect: status({ control: true }, 0.8) },
    }),
  },
  art: maizeMortarArt,
  sound: voice(kaboom(240), kaboom(120), sunny(420), {
    kernelStrike: kaboom(140),
    bloomSurge: sunny(780),
    hypnoPollen: sunny(1100),
  }),
});
`;export{e as default};
