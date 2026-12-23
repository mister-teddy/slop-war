// Ids of every unit, building and research of the Glitches race.
import { kit } from '@slopwar/api';

export type Units =
  | 'mouse' | 'ping' | 'packet'
  | 'worm' | 'bit' | 'junk-mail' | 'hotkey' | 'web-crawler' | 'debugger' | 'lag' | 'pop-up'
  | 'rollback' | 'cloud' | 'airplane-mode' | 'legacy-system';

export type Buildings =
  | 'home' | 'home-2' | 'home-final'
  | 'hotspot' | 'download' | 'desktop' | 'folder' | 'uplink'
  | 'settings' | 'firewall' | 'search-bar';

export type Research = 'bulk-send' | 'double-tape' | 'breakpoints' | 'longer-thread' | 'bigger-loop';

export const b = kit<Units, Buildings, Research>();
