// A bot's face: the unit it names as its avatar, drawn like any unit thumbnail.

import { DEFS, RACES, baseRaceIds } from '@slopwar/engine/data/index.ts';
import type { EntityDef } from '@slopwar/engine/data/types.ts';
import { byline, type BotColor } from '@slopwar/api';
import { TEAM_COLORS } from '@slopwar/engine/constants.ts';
import type { App } from '../app/app.ts';
import { fighters } from './cast.ts';
import type { SelectOption } from './select.ts';

export interface AvatarOf {
  race?: string | null;
  /** A unit key of its race, or `race:unit` for a bot that plays any race. */
  avatar?: string;
  color?: BotColor;
}

/** The team colour index a bot's avatar wears: its own, else red. */
export const botColor = (b: AvatarOf): number => Math.max(0, TEAM_COLORS.findIndex((c) => c.name.toLowerCase() === b.color));

/** Its avatar unit, else its race's first fighter. */
export function avatarDef(b: AvatarOf): EntityDef {
  const id = b.avatar?.includes(':') ? b.avatar : b.race && b.avatar ? `${b.race}:${b.avatar}` : undefined;
  if (id && DEFS[id]) return DEFS[id]!;
  const race = b.race && RACES[b.race] ? b.race : baseRaceIds()[0]!;
  return fighters(race)[0] ?? DEFS[RACES[race].worker]!;
}

/** `color` overrides its own, where a seat's colour says whose it is. */
export const botAvatar = (app: App, b: AvatarOf, px: number, color = botColor(b)): HTMLCanvasElement => app.iconCanvas(avatarDef(b), color, px);

/** Which races a bot can play. */
export const botTip = (b: AvatarOf): string => (b.race ? `Can only play ${RACES[b.race]?.name ?? b.race}` : 'Can play any race');

/** A bot as a select option; label the select 'Bot' so the avatar doesn't read as a unit. */
export const botOption = (app: App, b: AvatarOf & { name: string; owner: string; id: string }, value: string, color: number): SelectOption => ({
  value,
  label: b.name,
  sub: byline('bots', b),
  tip: botTip(b),
  art: (px: number) => botAvatar(app, b, px, color),
});
