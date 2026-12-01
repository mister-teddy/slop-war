// Ids of every unit, building and research of the Birds race, tied together by kit().
import { kit } from '@slopwars/api';

export type Units =
  | 'gleaner' | 'flitterling' | 'blastdove' | 'magpie'
  | 'woodpecker' | 'heron' | 'owl' | 'hawk' | 'pelican' | 'crow'
  | 'eagle' | 'ostrich' | 'roc';

export type Buildings =
  | 'nest' | 'great-nest' | 'elder-nest'
  | 'perch' | 'sap-well'
  | 'roost' | 'dovecote' | 'owlery' | 'aerie' | 'stomping-ground' | 'sky-throne'
  | 'thornbriar' | 'quill-spire';

export type Research = 'hollow-bones' | 'long-necks' | 'night-eyes' | 'updraft' | 'iron-plumage';

export const b = kit<Units, Buildings, Research>();
