// Glitches: everything on a computer that ever annoyed anybody, on legs far too thin for it.
import { b } from './ids.ts';
import { mouse, packet, ping } from './units/tier1.ts';
import { bit, debuggerUnit, lag, popUp, worm } from './units/tier2.ts';
import { hotkey, junkMail, webCrawler } from './units/hunters.ts';
import { airplaneMode, cloud, legacySystem, rollback } from './units/tier3.ts';
import {
  desktop, download, firewall, folder, home, home2, homeFinal, hotspot, searchBar, settings, uplink,
} from './buildings.ts';
import { research } from './research.ts';
import { emblem } from './emblem.ts';
import { FX } from './art.ts';

export default b.race({
  id: 'glitches',
  name: 'Glitches',
  desc: 'Everything on a computer that ever annoyed you, on legs. Each one has an off switch, usually on its back.',
  theme: 'faceless creatures under folded plates on needle legs, each with a power button as its weak spot',
  emblem,
  fx: { hit: FX.pixel, cast: FX.lime, death: FX.error },
  mechanics: { build: 'construct', production: 'queue', placement: 'anywhere', sustain: 'shields' },
  worker: 'mouse',
  townhall: 'home',
  units: {
    mouse, ping, packet,
    worm, bit, 'junk-mail': junkMail, hotkey, 'web-crawler': webCrawler, debugger: debuggerUnit, lag, 'pop-up': popUp,
    rollback, cloud, 'airplane-mode': airplaneMode, 'legacy-system': legacySystem,
  },
  buildings: {
    home, 'home-2': home2, 'home-final': homeFinal,
    hotspot, download, desktop, folder, uplink,
    settings, firewall, 'search-bar': searchBar,
  },
  research,
});
