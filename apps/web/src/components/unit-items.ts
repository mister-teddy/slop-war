import type { BotColor } from '@slopwar/api';
import { baseRaceIds, unitDefsFor } from '@slopwar/engine/data/index.ts';
import type { EntityDef } from '@slopwar/engine/data/types.ts';
import type { App } from '../app/app.ts';
import { botColor } from './bot-avatar.ts';
import type { DropItem } from './dropdown.ts';
import { emblemCanvas } from './emblem.ts';

/** Every unit as `race:unit`, each race on rows of its own. */
export const unitItems = (app: App, color: BotColor, keep: (d: EntityDef) => boolean = () => true): (DropItem<string> & { tip: string })[] =>
  baseRaceIds().flatMap((r) =>
    unitDefsFor(r)
      .filter(keep)
      .map((d, i) => ({ key: d.id, tip: d.name, face: (px: number) => [app.iconCanvas(d, botColor({ color }), px)], ...(i ? {} : { row: () => emblemCanvas(r, 24) }) })),
  );
