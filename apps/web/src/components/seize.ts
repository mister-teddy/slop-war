// What seizing units means, told once it is done.

import { spriteReach } from '@slopwar/api';
import { DEFS, RACES } from '@slopwar/engine/data/index.ts';
import type { EntityDef } from '@slopwar/engine/data/types.ts';
import type { Entity } from '@slopwar/engine/entity.ts';
import { drawSprite } from '@slopwar/render';
import type { App } from '../app/app.ts';
import type { GameScreen } from '../app/gamescreen.ts';
import { h } from '../app/ui.ts';
import { fitRadius, teamHex } from '../render/sprites.ts';
import { alpha, poly } from '../render/matter.ts';
import { hash2 } from '../render/noise.ts';
import { disc } from '../render/scenery.ts';
import { TILESETS, type Palette } from '../render/tilesets.ts';
import { EMBER, drawVariant, fadeWorld } from '../render/variant.ts';
import { fighters, stand } from './cast.ts';
import { icon } from './icon.ts';
import { openModal } from './modal.ts';
import { picture } from './picture.ts';

/** 'this unit', 'these buildings'. */
export const these = (es: readonly Entity[]): string => `${es.length > 1 ? 'these' : 'this'} ${es.length && es.every((e) => e.isBuilding) ? 'building' : 'unit'}${es.length > 1 ? 's' : ''}`;

interface Stander {
  def: EntityDef;
  /** Where its feet are, from the middle of its world, and how large it is, in shares of the picture's height. */
  x: number;
  y: number;
  size: number;
  seized?: boolean;
}

const kinds = (es: readonly Entity[]): EntityDef[] => [...new Set(es.map((e) => e.def))].filter((d) => d.sprite);

/** The base and three units on the march. */
function lineUp(units: readonly Entity[], side: readonly Entity[]): Stander[] {
  const race = RACES[units[0]!.def.race]!;
  const chosen = kinds(units);
  const building = chosen.find((d) => d.kind === 'building');
  const unit = chosen.find((d) => d.kind !== 'building');
  const others = [...new Set([...kinds(side.filter((e) => e.isUnit && e.def.weapons && !e.def.worker)), ...fighters(race.id)])].filter((d) => !chosen.includes(d));
  return [
    { def: building ?? DEFS[race.townHall]!, x: -0.18, y: 0.6, size: 0.6, seized: !!building },
    { def: unit ?? others[2] ?? others[0]!, x: -0.04, y: 0.88, size: 0.4, seized: !!unit },
    { def: others[0]!, x: 0.3, y: 0.8, size: 0.3 },
    { def: others[1] ?? others[0]!, x: 0.34, y: 0.5, size: 0.3 },
  ];
}

/** The original in grey and the alternative timeline in colour, torn apart along a burning crack. All do the same in both, but whoever was seized turns back. */
const scene = (standers: readonly Stander[], team: string, pal: Palette): HTMLElement =>
  picture('seize-scene', (c, w, ht, time) => {
    const crack = Array.from({ length: 9 }, (_, i): [number, number] => [w * (0.54 - 0.01 * i + (i % 2 ? 0.024 : -0.024)) + Math.sin(time * 2.6 + i * 2.1) * 1.4, (ht * i) / 8]);
    const k = Math.min(ht, w / 2);
    for (const own of [0, 1]) {
      const edge = own ? w : 0;
      c.save();
      poly(c, [[edge, 0], ...crack, [edge, ht]]);
      c.clip();
      c.fillStyle = pal.cover;
      c.fillRect(0, 0, w, ht);
      c.fillStyle = '#1c2a1055';
      c.fillRect(0, 0, w, ht);
      for (let i = 0; i < 14; i++) disc(c, w * hash2(i, own, 1), ht * hash2(i, own, 2), ht * 0.12, alpha(pal.low, 0.16), ht * 0.05);
      for (const s of [...standers].sort((a, b) => a.y - b.y)) {
        const { sprite, air, kind } = s.def;
        const burning = !!own && s.seized;
        const back = burning && kind !== 'building';
        const x = w * (own ? 0.76 : 0.25) + (s.x - (back ? 0.26 : 0)) * k;
        const y = ht / 2 + (s.y - 0.5) * k;
        const size = fitRadius(sprite!, s.size * k);
        const pose = { facing: kind === 'building' ? 0 : back ? Math.PI * 0.75 : Math.PI / 4, anim: kind === 'building' ? 'idle' : 'move', team, time: time + s.x } as const;
        if (burning) drawVariant(c, { x, y: y - size * (air ? 1.6 : 0.5), reach: size * spriteReach(sprite!), scale: Math.min(devicePixelRatio || 1, 2), time, id: s.x * 9, sparks: 1 }, (o, ox, oy) => drawSprite(o, sprite!, { ...pose, x: ox, y: oy, radius: size }));
        else stand(c, x, y, { def: s.def, size, ...pose });
      }
      if (!own) fadeWorld(c, 0, 0, w, ht, 1);
      c.restore();
    }
    c.lineJoin = 'round';
    for (const [width, color] of [[13, alpha(EMBER, 0.35)], [8, EMBER], [4, '#ffd24a'], [1.6, '#ffffff']] as const) {
      c.strokeStyle = color;
      c.lineWidth = width * (1 + Math.sin(time * 5) * 0.12);
      c.beginPath();
      for (const [x, y] of crack) c.lineTo(x, y);
      c.stroke();
    }
    c.lineJoin = 'miter';
  });

/** Tells what just happened to `units`, all of one side, while the match crawls on behind. */
export function explainSeize(app: App, gs: GameScreen, units: Entity[]): void {
  const g = gs.session.game;
  const { owner, def, isBuilding } = units[0]!;
  const what = these(units);
  const ok = h('button', { type: 'button', class: 'mbtn take', onclick: () => close() }, 'Got it');
  let release = () => {};
  const close = openModal(
    app,
    'seize-box',
    [icon('seize', 22), `You seized ${units.length > 1 ? what.replace('these', String(units.length)) : def.name}`],
    [
      h(
        'div',
        { class: 'seize-worlds' },
        scene(lineUp(units, g.entities.filter((e) => e.alive && e.owner === owner)), teamHex(g.players[owner]!.color), TILESETS[g.map.tileset]),
        h('span', {}, 'Original'),
        h('span', {}, 'Alternative timeline'),
      ),
      h('p', {}, `T${what.slice(1)} ${units.length > 1 ? 'are' : 'is'} now under your control. The bot still controls ${isBuilding ? 'everything else' : 'the rest of the army'}. It is aware that it lost control of ${what}, but it cannot seize back control.`),
      ok,
    ],
    { onClose: () => release() },
  );
  release = gs.slowDown(units, ok.closest<HTMLElement>('.modal-box')!);
  ok.focus();
}
