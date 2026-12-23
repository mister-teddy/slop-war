// Ids of every unit, building and research of the Nocturnals race.
import { kit } from '@slopwar/api';

export type Units =
  | 'sexton' | 'scrap-raccoon' | 'quill-porcupine'
  | 'bone-jackal' | 'lace-loris' | 'gargoyle-bat' | 'hearse' | 'playing-possum'
  | 'hyena-butcher' | 'vesper'
  | 'count-flitter' | 'lady-wither'
  | 'rattlebones' | 'possum-again';

export type Buildings =
  | 'old-crypt' | 'moon-mausoleum' | 'midnight-court'
  | 'candle-row' | 'fog-well' | 'open-graves' | 'moth-parlour' | 'belfry' | 'velvet-casket'
  | 'watching-stone' | 'night-school';

export type Research = 'dented-lids' | 'long-quills' | 'miasma' | 'marble-skin' | 'thick-aprons';

export const b = kit<Units, Buildings, Research>();
