// Ids of every unit, building and research of the Druids race.
import { kit } from '@slopwar/api';

export type Units =
  | 'acorn-sprite' | 'hare-archer' | 'leaf-marten'
  | 'stag-druid' | 'jay-druid' | 'fawn-warden' | 'trebuchet-oak'
  | 'menhir' | 'skyroot'
  | 'the-antlered' | 'silver-lynx'
  | 'treeling' | 'striding-hollow' | 'striding-bough' | 'striding-birch';

export type Buildings =
  | 'old-hollow' | 'moon-hollow' | 'star-hollow'
  | 'moon-well' | 'amber-tap' | 'whisper-bough' | 'rune-ring' | 'root-cradle' | 'moon-altar'
  | 'watching-birch' | 'lantern-stone' | 'story-stump';

export type Research = 'longer-bows' | 'winter-coat' | 'old-growth' | 'heavier-stones' | 'moss-coat' | 'deep-roots';

export const b = kit<Units, Buildings, Research>();
