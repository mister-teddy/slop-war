// Glitches research: settings nobody else has found yet.
import { b } from './ids.ts';

const at = 'settings' as const;

export const research = {
  'bulk-send': b.research({ name: 'Reply All', desc: 'Ping gets +10 health.', at, tier: 1, unit: 'ping', stats: { hp: 10 } }),
  'double-tape': b.research({ name: 'No Return Address', desc: 'Packet learns Wrong Address.', at, tier: 1, unit: 'packet', unlocks: 'fragile' }),
  breakpoints: b.research({ name: 'Breakpoints', desc: 'Debugger learns Breakpoint.', at, requires: ['home-2'], tier: 2, unit: 'debugger', unlocks: 'freeze' }),
  'longer-thread': b.research({ name: 'Broken Links', desc: 'Web Crawler learns Dead Link.', at, requires: ['home-2'], tier: 2, unit: 'web-crawler', unlocks: 'cobweb' }),
  'bigger-loop': b.research({ name: 'Unlimited Undo', desc: 'Rollback reaches 1 tile further.', at, requires: ['home-final'], tier: 3, unit: 'rollback', stats: { range: 1 } }),
};
