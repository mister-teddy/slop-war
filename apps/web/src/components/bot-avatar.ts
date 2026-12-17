// A bot's face: the unit it names as its avatar, drawn like any unit thumbnail.

import { DEFS, RACES, baseRaceIds, unitDefsFor } from '@slopwar/engine/data/index.ts';
import type { EntityDef } from '@slopwar/engine/data/types.ts';
import { HOUSE_OWNER } from '@slopwar/api';
import type { App } from '../app/app.ts';
import type { SelectOption } from './select.ts';

export interface AvatarOf {
  race?: string | null;
  /** A unit key of its race, or `race:unit` for a bot that plays any race. */
  avatar?: string;
}

/** Its avatar unit, else its race's first fighter. */
export function avatarDef(b: AvatarOf): EntityDef {
  const id = b.avatar?.includes(':') ? b.avatar : b.race && b.avatar ? `${b.race}:${b.avatar}` : undefined;
  if (id && DEFS[id]) return DEFS[id]!;
  const race = b.race && RACES[b.race] ? b.race : baseRaceIds()[0]!;
  return unitDefsFor(race).find((d) => d.trainable && !d.worker && d.weapons) ?? DEFS[RACES[race].worker]!;
}

export const botAvatar = (app: App, b: AvatarOf, px: number, color = 0): HTMLCanvasElement => app.iconCanvas(avatarDef(b), color, px);

/** What a bot's name doesn't say: who wrote it (unless it is a house bot) and which races it can play. */
export const botTip = (b: AvatarOf & { owner?: string }): string =>
  [b.owner && b.owner !== HOUSE_OWNER && `@${b.owner}`, b.race ? `Can only play ${RACES[b.race]?.name ?? b.race}` : 'Can play any race'].filter(Boolean).join(' · ');

/** A bot as a select option; label the select 'Bot' so the avatar doesn't read as a unit. */
export const botOption = (app: App, b: AvatarOf & { name: string; owner?: string }, value: string, color: number): SelectOption => ({
  value,
  label: b.name,
  tip: botTip(b),
  art: (px: number) => botAvatar(app, b, px, color),
});
