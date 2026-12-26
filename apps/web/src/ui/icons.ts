// Original line-art command icons (24x24 SVG). No external icon sets are used.

import type { ResearchDef } from '@slopwar/engine/data/types.ts';

const P = {
  move: '<path d="M4 12h12M12 6l6 6-6 6"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
  hold: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',
  patrol: '<path d="M5 9a7 7 0 0 1 12-3l2 2M19 15a7 7 0 0 1-12 3l-2-2"/><path d="M19 4v4h-4M5 20v-4h4"/>',
  attack: '<circle cx="12" cy="12" r="6.5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  gather: '<path d="M7 20l9-9M14 4l6 6-3 1-4-4zM5 13l2-2 3 3"/>',
  return: '<path d="M4 10l8-6 8 6v10H4z"/><path d="M12 18v-7M9 14l3 3 3-3"/>',
  build: '<path d="M14 4l6 6-3 3-6-6zM12 9L4 17l3 3 8-8"/>',
  build2: '<path d="M14 4l6 6-3 3-6-6zM12 9L4 17l3 3 8-8"/><path d="M19 15l1 2 2 .3-1.5 1.4.4 2.3-1.9-1-1.9 1 .4-2.3L16 17.3l2-.3z"/>',
  repair: '<path d="M14.5 5.5a4 4 0 0 0-5 5L4 16l4 4 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-3-1-1-3z"/>',
  rally: '<path d="M6 21V4M6 4h11l-3 4 3 4H6"/>',
  load: '<rect x="4" y="11" width="16" height="9" rx="1.5"/><path d="M12 3v9M8.5 8.5L12 12l3.5-3.5"/>',
  unload: '<rect x="4" y="4" width="16" height="9" rx="1.5"/><path d="M12 8v13M8.5 17.5L12 21l3.5-3.5"/>',
  cancel: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M10 6l-6 6 6 6M4 12h16"/>',
  sniff: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 12l6-5"/>',
  honeyrush: '<path d="M3 12h4l2-5 3 10 3-8 2 3h4"/>',
  brace: '<rect x="5" y="9" width="14" height="7" rx="2"/><path d="M12 9V5M3 19l4-3M21 19l-4-3"/>',
  unbrace: '<rect x="5" y="8" width="14" height="8" rx="2"/><path d="M12 8V4M7 18h10"/>',
  hopoff: '<circle cx="6" cy="17" r="3"/><circle cx="17" cy="17" r="3"/><path d="M6 17l5-6h4l2 6M14 4v5l3 2"/>',
  hopon: '<circle cx="6" cy="17" r="3"/><circle cx="17" cy="17" r="3"/><path d="M6 17l5-6h4l2 6M9 7h5l-2-3"/>',
  digin: '<path d="M3 15h18M6 15a6 4 0 0 1 12 0"/><path d="M12 3v8M9 8l3 3 3-3"/>',
  digout: '<path d="M3 17h18M6 17a6 4 0 0 1 12 0"/><path d="M12 13V4M9 7l3-3 3 3"/>',
  lockon: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  anchor: '<circle cx="12" cy="5" r="2"/><path d="M12 7v13M8 11h8M5 14a7 6 0 0 0 14 0"/>',
  liftanchor: '<circle cx="12" cy="9" r="2"/><path d="M12 11v9M5 16a7 5 0 0 0 14 0M12 2v5"/>',
  scaldinghoney: '<path d="M12 3c-3 5-5 8-5 11a5 5 0 0 0 10 0c0-3-2-6-5-11z"/><path d="M9 20l-2 2M15 20l2 2"/>',
  releasecubs: '<circle cx="8" cy="14" r="4"/><circle cx="16" cy="14" r="4"/><path d="M5 10l-1-2M11 10l1-2M13 10l-1-2M19 10l1-2"/>',
  yank: '<path d="M3 12h5a4 4 0 0 1 4 4 3 3 0 0 0 6 0V8"/><path d="M15 11l3-3 3 3"/>',
  pollen: '<circle cx="12" cy="12" r="7" stroke-dasharray="2 3"/><circle cx="9" cy="10" r="1"/><circle cx="14" cy="9" r="1"/><circle cx="13" cy="14" r="1"/><circle cx="9" cy="15" r="1"/>',
  hornetbomb: '<ellipse cx="12" cy="13" rx="4" ry="6"/><path d="M8 11h8M8 15h8M8 9l-4-3M16 9l4-3"/>',
  spiritwalk: '<circle cx="7" cy="12" r="3"/><circle cx="17" cy="12" r="3" stroke-dasharray="2 2"/><path d="M10 12h4"/>',
  snowball: '<circle cx="12" cy="12" r="7"/><path d="M12 5v14M5 12h14M7 7l10 10M17 7L7 17"/>',
  sunlanceon: '<circle cx="7" cy="7" r="3"/><path d="M9 9l11 11M7 1v2M1 7h2M3 3l1.5 1.5"/>',
  sunlanceoff: '<circle cx="7" cy="7" r="3"/><path d="M9 9l4 4M4 20L20 4"/>',
  bandage: '<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/>',
  bubble: '<circle cx="12" cy="12" r="8"/><path d="M12 6l5 2v4c0 3-2 5-5 6-3-1-5-3-5-6V8z"/>',
  staticburst: '<circle cx="12" cy="12" r="8"/><path d="M13 5l-4 7h5l-3 7"/>',
  grandcannon: '<path d="M3 12h13M16 8l5 4-5 4M3 9v6"/>',
  royaljelly: '<ellipse cx="8" cy="15" rx="3.5" ry="4.5"/><ellipse cx="16" cy="15" rx="3.5" ry="4.5"/><ellipse cx="12" cy="8" rx="3.5" ry="4.5"/>',
  smash: '<path d="M12 2l2 6 6-2-4 5 5 4-6 1 1 6-4-4-4 4 1-6-6-1 5-4-4-5 6 2z"/>',
  beecloud: '<path d="M6 16a4 4 0 0 1 1-8 5 5 0 0 1 9-1 4 4 0 0 1 2 8z"/><circle cx="8" cy="20" r="1"/><circle cx="12" cy="21" r="1"/><circle cx="16" cy="20" r="1"/>',
  stingswarm: '<path d="M8 4c-2 4-4 6-4 9a4 4 0 0 0 8 0c0-3-2-5-4-9zM16 9c-1.5 3-3 4.5-3 6.5a3 3 0 0 0 6 0c0-2-1.5-3.5-3-6.5z"/>',
  haste: '<circle cx="12" cy="13" r="8"/><path d="M12 8v5l3 2M9 2h6"/>',
  moonstep: '<path d="M4 18l6-6-6-6M12 18l6-6-6-6"/>',
  starfall: '<path d="M12 4a8 8 0 1 0 8 8"/><path d="M12 8a4 4 0 1 0 4 4M13 3l-3 5h4l-3 5"/>',
  pounce: '<path d="M3 12h10M9 8l4 4-4 4M14 7l5 5-5 5"/>',
  up_weapon: '<path d="M5 19L17 7M14 4l6 6M4 16l4 4M15 15l4 4M19 15v4h-4"/>',
  up_armor: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 8v8M8 12h8"/>',
  up_shield: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M7 12h10"/>',
  thickfur: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 9v6M9 12h6"/>',
  speed: '<path d="M4 7l5 5-5 5M10 7l5 5-5 5M16 7l5 5-5 5"/>',
  range: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 12h9"/>',
  morph: '<path d="M12 3c4 3 6 6 6 10a6 6 0 0 1-12 0c0-4 2-7 6-10z"/><path d="M12 9v8M8 13h8"/>',
  army: '<path d="M4 18l4-10 4 10M12 18l4-10 4 10M2 18h20"/>',
  worker: '<circle cx="12" cy="8" r="3"/><path d="M6 20c0-4 3-6 6-6s6 2 6 6"/><path d="M17 4l3 3"/>',
  select: '<rect x="4" y="4" width="16" height="16" rx="1" stroke-dasharray="3 2"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  tree: '<circle cx="12" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="19" r="2"/><path d="M12 7v5M6 17v-2h12v2M12 12v3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3l1.400 3 3.200-.9.9 3.200 3 1.400-1.500 2.800 1.500 2.800-3 1.400-.9 3.200-3.200-.9L12 21l-1.400-3-3.200.9-.9-3.200-3-1.400L5 11.500 3.500 8.700l3-1.400.9-3.200 3.200.9z"/>',
  fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 7l9 6 9-6"/>',
  trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  more: '<circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/>',
  reset: '<path d="M5 12a7 7 0 1 0 2-5"/><path d="M5 4v4h4"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>',
  warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"/>',
  race: '<path d="M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9M9 6h6M9 18h6"/>',
  bot: '<rect x="5" y="8" width="14" height="11" rx="2"/><path d="M12 4v4M9 13h.5M14.5 13h.5M9 16h6"/>',
  building: '<path d="M3 21h18M5 21V10l7-5 7 5v11M10 21v-6h4v6"/>',
  research: '<path d="M9 3h6M10 3v6l-5 10a1.5 1.5 0 0 0 1.3 2h11.4A1.5 1.5 0 0 0 19 19l-5-10V3"/><path d="M7.5 15h9"/>',
  tube: '<path d="M15.5 4.5l-11 11a2.69 2.69 0 0 0 3.8 3.8l11-11M13.8 2.8l7.2 7.2"/><path d="M8 12h7.6l-7.3 7.3a2.69 2.69 0 0 1-3.8-3.8z" fill="currentColor"/>',
  agent: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18 16v4M16 18h4"/>',
  seize: '<path d="M7.200 12.800V8.400a1.550 1.550 0 0 1 3.100 0M10.300 10.400V6.300a1.550 1.550 0 0 1 3.100 0v4.100M13.400 10.400V7.200a1.550 1.550 0 0 1 3.100 0v3.600M16.500 10.800V9.300a1.550 1.550 0 0 1 3.100 0v5.200a6.500 6.500 0 0 1-6.500 6.500h-.9c-2.100 0-3.600-.7-4.900-2.200l-3-3.600a1.600 1.600 0 0 1 2.400-2.100l1.500 1.400"/>',
  unit: '<circle cx="12" cy="7" r="3.5"/><path d="M5 21v-3a7 7 0 0 1 14 0v3"/>',
  chevron: '<path d="M7 10l5 5 5-5"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  crown: '<path d="M4 18h16M5 15L3 7l5 3 4-6 4 6 5-3-2 8z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/>',
  code: '<path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/>',
  format: '<path d="M4 6h16M8 12h12M4 18h11"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="8.5" cy="8.5" r="1"/><circle cx="15.5" cy="8.5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="8.5" cy="15.5" r="1"/><circle cx="15.5" cy="15.5" r="1"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  stepover: '<path d="M4 13a8 8 0 0 1 15-3"/><path d="M20 5v5h-5"/><circle cx="12" cy="17" r="2"/>',
  stepback: '<path d="M20 13a8 8 0 0 0-15-3"/><path d="M4 5v5h5"/><circle cx="12" cy="17" r="2"/>',
  stepinto: '<path d="M12 3v10M7 9l5 5 5-5"/><circle cx="12" cy="19" r="2"/>',
  stepout: '<path d="M12 14V4M7 8l5-5 5 5"/><circle cx="12" cy="19" r="2"/>',
  replay: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v5h5"/>',
  swap: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
  sound: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l5 6M21 9l-5 6"/>',
  coffee: '<path d="M5 9h11v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M12 3v3"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  cub: '<path d="M6 15c0-4 3-7 6-7s6 3 6 7c0 2-2 3-6 3s-6-1-6-3z"/><path d="M9 11l-1-2M15 11l1-2"/>',
};
export type IconId = keyof typeof P;

export function iconSvg(id: IconId, size = 24): string {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[id]}</svg>`;
}

export function hasIcon(id: string): id is IconId {
  return id in P;
}

/** Icon for a data-driven ability, chosen from what its effect blocks do. */
export function abilityIcon(ab: { key: string; mode?: { to: string }; effect?: { kind: string } & Record<string, unknown> }, toBase = false): IconId {
  if (hasIcon(ab.key)) return ab.key;
  if (ab.mode) return toBase ? 'digout' : 'digin';
  const kinds = new Set<string>();
  const walk = (e: unknown, d = 0): void => {
    if (!e || typeof e !== 'object' || d > 8) return;
    const x = e as { kind?: string; effect?: unknown; effects?: unknown[]; status?: Record<string, unknown> };
    if (x.kind) kinds.add(x.kind);
    if (x.kind === 'status' && x.status) for (const k of Object.keys(x.status)) kinds.add('s:' + k);
    if (x.effect) walk(x.effect, d + 1);
    for (const y of x.effects ?? []) walk(y, d + 1);
  };
  walk(ab.effect);
  if (kinds.has('summon')) return 'releasecubs';
  if (kinds.has('blink')) return 'moonstep';
  if (kinds.has('reveal')) return 'sniff';
  if (kinds.has('pull')) return 'yank';
  if (kinds.has('heal')) return 'bandage';
  if (kinds.has('barrier')) return 'bubble';
  if (kinds.has('channel')) return 'lockon';
  if (kinds.has('delay')) return 'grandcannon';
  if (kinds.has('s:blind')) return 'pollen';
  if (kinds.has('s:stun') || kinds.has('s:root')) return 'staticburst';
  if (kinds.has('area') && kinds.has('damage')) return 'starfall';
  if (kinds.has('damage') || kinds.has('push')) return 'smash';
  if (kinds.has('s:speed') || kinds.has('s:attackSpeed') || kinds.has('s:damage')) return 'honeyrush';
  return 'stingswarm';
}

/** Icon for a research, chosen from what it raises. */
export const researchIcon = ({ stats }: ResearchDef): IconId =>
  stats?.range ? 'range' : stats?.speed ? 'speed' : stats?.armor || stats?.shields ? 'up_armor' : stats?.hp ? 'thickfur' : 'up_weapon';
