// Plants vs. Zombies research: Plant Food fertilizer, icy upgrades, and hypnotic spores.
import { b } from './ids.ts';

export const research = {
  fertilizer: b.research({
    name: 'Repeater Fertilizer', desc: 'Peashooters unlock Repeater Burst (+40 % fire rate for 5s).', at: 'seedbed', tier: 1, unit: 'peashooter', unlocks: 'repeater',
  }),
  'deep-chill': b.research({
    name: 'Deep Chill', desc: 'Snow Peas shoot 1 tile further.', at: 'mycelium-lab', tier: 2, unit: 'snow-pea', stats: { range: 1 },
  }),
  'psychedelic-spores': b.research({
    name: 'Psychedelic Spores', desc: 'Hypno-shrooms learn Hypno Mist, blinding and slowing enemies in an area.', at: 'mycelium-lab', tier: 2, unit: 'hypno-shroom', unlocks: 'hypnoMist',
  }),
  'lily-turbo': b.research({
    name: 'Lily Turbo', desc: 'Cattails skim faster on their floating lily pads.', at: 'lily-pond', tier: 2, unit: 'cattail', stats: { speed: 0.8 },
  }),
  'buttered-cobs': b.research({
    name: 'Buttered Armor', desc: 'Winter Melon-pults reinforce their frosty rinds: +1 armor.', at: 'orchard', tier: 3, unit: 'winter-melon', stats: { armor: 1 },
  }),
};
