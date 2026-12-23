import { MAPS, loadMap } from '@slopwar/engine/map/maps.ts';
import { h } from '../app/ui.ts';
import { minimapImage } from '../render/terrain.ts';
import { icon } from './icon.ts';

const previewCache = new Map<string, HTMLCanvasElement>();

/** Small top-down preview of a map with its start locations marked. */
export function mapPreview(mapId: string, size = 150): HTMLCanvasElement {
  const key = `${mapId}|${size}`;
  const hit = previewCache.get(key);
  if (hit) {
    const c = document.createElement('canvas');
    c.width = hit.width;
    c.height = hit.height;
    c.getContext('2d')!.drawImage(hit, 0, 0);
    c.className = 'map-preview';
    return c;
  }
  const map = loadMap(mapId);
  const img = minimapImage(map);
  const k = size / Math.max(map.w, map.h);
  const c = document.createElement('canvas');
  c.width = Math.round(map.w * k);
  c.height = Math.round(map.h * k);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  for (const r of map.resources) {
    ctx.fillStyle = r.kind === 'mineral' ? '#7fdcff' : '#4fd06a';
    ctx.fillRect(r.tx * k, r.ty * k, Math.max(1, (r.kind === 'mineral' ? 2 : 3) * k), Math.max(1, (r.kind === 'mineral' ? 1 : 3) * k));
  }
  ctx.font = `bold ${Math.round(size / 11)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const b of map.starts) {
    const x = (b.tx + 2.5) * k;
    const y = (b.ty + 2.5) * k;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.arc(x, y, size / 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd36b';
    ctx.fillText(String(b.start + 1), x, y + 1);
  }
  previewCache.set(key, c);
  return mapPreview(mapId, size);
}

/** The list on screen. Screens rebuild it on every change, and the new one takes over its scroll position. */
let shown: HTMLElement | null = null;

/** Maps as picture tiles: thumbnail, name and player count; the chosen one lit. */
export function mapPicker(current: string, onPick: (id: string) => void, opts: { disabled?: boolean } = {}): HTMLElement {
  const at = shown?.isConnected ? { left: shown.scrollLeft, top: shown.scrollTop } : null;
  const el = h(
    'div',
    { class: 'map-picker', role: 'radiogroup', 'aria-label': 'Map' },
    ...MAPS.map((m) =>
      h(
        'button',
        {
          type: 'button',
          class: 'map-tile' + (m.id === current ? ' on' : ''),
          role: 'radio',
          'aria-checked': String(m.id === current),
          'data-tip': m.desc,
          disabled: !!opts.disabled,
          onclick: () => {
            if (m.id !== current) onPick(m.id);
          },
        },
        h('span', { class: 'map-tile-art' }, mapPreview(m.id, 160), h('span', { class: 'map-tile-players' }, icon('user', 11), String(m.players))),
        h('span', { class: 'map-tile-name' }, m.name),
      ),
    ),
  );
  // The list scrolls once there are more maps than fit, so bring the chosen one into it.
  queueMicrotask(() => {
    if (at) return el.scrollTo(at);
    const on = el.querySelector<HTMLElement>('.map-tile.on');
    if (on) el.scrollTo({ left: on.offsetLeft - el.clientWidth / 2 + on.offsetWidth / 2, top: on.offsetTop - el.clientHeight / 2 + on.offsetHeight / 2 });
  });
  return (shown = el);
}
