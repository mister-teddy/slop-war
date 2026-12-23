// Ids of every unit, building and research of the Mecha race.
import { kit } from '@slopwar/api';

export type Units =
  | 'toolbox' | 'odd-job'
  | 'big-cheese' | 'nutcracker' | 'sawmill'
  | 'wheelhouse' | 'night-shift' | 'long-division' | 'tailwind'
  | 'slow-sunday' | 'spare-parts' | 'second-opinion';

export type Buildings =
  | 'mouse-hole' | 'machine-hall' | 'mission-control'
  | 'treadmill' | 'drip-bottle' | 'assembly-line' | 'launch-tube' | 'body-shop'
  | 'pellet-gun' | 'charging-mat' | 'wind-tunnel';

export type Research =
  | 'extra-mature' | 'longer-ruler'
  | 'thicker-shell' | 'kiln-dried' | 'snow-tires' | 'strong-tea' | 'bigger-tail'
  | 'deeper-tub' | 'third-opinion' | 'double-tape';

export const b = kit<Units, Buildings, Research>();
