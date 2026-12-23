// Monster research, cooked up in the Boiler Room.
import { b } from './ids.ts';

export const research = {
  'thick-skulls': b.research({ name: 'Thicker Skulls', desc: 'Speed Bumps get +25 health.', at: 'boiler-room', tier: 1, unit: 'speed-bump', stats: { hp: 25 } }),
  'high-pressure': b.research({ name: 'High Pressure', desc: 'Hydrants reach 1 tile further.', at: 'boiler-room', tier: 1, unit: 'hydrant', stats: { range: 1 } }),
  'tow-cables': b.research({ name: 'Tow Cables', desc: 'Rush Hours learn to tie things down.', at: 'boiler-room', requires: ['broken-quarter'], tier: 2, unit: 'rush-hour', unlocks: 'tow' }),
  'leaky-drums': b.research({ name: 'Leaky Drums', desc: 'Jet Lags learn to set the ground on fire.', at: 'boiler-room', requires: ['broken-quarter'], tier: 2, unit: 'jet-lag', unlocks: 'spill' }),
  'steel-frames': b.research({ name: 'Steel Frames', desc: 'Downtowns get +1 armor.', at: 'boiler-room', requires: ['drowned-skyline'], tier: 3, unit: 'downtown', stats: { armor: 1 } }),
};
