// Ids of every unit, building and research of the Bugs race, tied together by kit().
import { kit } from '@slopwar/api';

export type Units =
  | 'grub' | 'mantid' | 'bombardier' | 'spitter'
  | 'scarab' | 'antlion' | 'cicada' | 'wasp' | 'june-bug' | 'firefly'
  | 'dragonfly' | 'rhino' | 'moth-queen'
  | 'cricket' | 'locust';

export type Buildings =
  | 'hive-heart' | 'brood-lair' | 'queen-hive'
  | 'larva-pod' | 'nectar-vat'
  | 'mantid-den' | 'acid-nest' | 'termite-mound' | 'sand-pit' | 'resin-chamber' | 'wasp-spire' | 'beetle-cavern' | 'royal-cocoon'
  | 'spike-stalk' | 'venom-chimney';

export type Research = 'rapid-chitin' | 'grooved-fangs' | 'parasitic-web' | 'gale-wings' | 'plating-molt';

export const b = kit<Units, Buildings, Research>();
