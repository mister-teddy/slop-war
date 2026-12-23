// Nocturnals research, taught at the Night School.
import { b } from './ids.ts';

export const research = {
  'dented-lids': b.research({ name: 'Double Lids', desc: 'Scrap Raccoons get +20 health.', at: 'night-school', tier: 1, unit: 'scrap-raccoon', stats: { hp: 20 } }),
  'long-quills': b.research({ name: 'Longer Quills', desc: 'Quill Porcupines reach 1 tile further.', at: 'night-school', tier: 1, unit: 'quill-porcupine', stats: { range: 1 } }),
  miasma: b.research({ name: 'Miasma', desc: 'Hearses learn to leave a cloud behind.', at: 'night-school', requires: ['moon-mausoleum'], tier: 2, unit: 'hearse', unlocks: 'miasma' }),
  'marble-skin': b.research({ name: 'Marble Skin', desc: 'Gargoyle Bats get +1 armor.', at: 'night-school', requires: ['moon-mausoleum'], tier: 2, unit: 'gargoyle-bat', stats: { armor: 1 } }),
  'thick-aprons': b.research({ name: 'Thicker Aprons', desc: 'Hyena Butchers get +60 health.', at: 'night-school', requires: ['midnight-court'], tier: 3, unit: 'hyena-butcher', stats: { hp: 60 } }),
};
