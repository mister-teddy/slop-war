// Who stands in the game's pictures, and how they move there.

import { baseRaceIds, unitDefsFor } from '@slopwar/engine/data/index.ts';
import type { EntityDef, RaceId } from '@slopwar/engine/data/types.ts';
import { drawSprite } from '@slopwar/render';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

export const smooth = (f: number): number => (f <= 0 ? 0 : f >= 1 ? 1 : f * f * (3 - 2 * f));
/** From 0 to 1, springing past it on the way. */
export const pop = (f: number): number => (f <= 0 ? 0 : f >= 1 ? 1 : 1 + 2.7 * (f - 1) ** 3 + 1.7 * (f - 1) ** 2);

/** What a race sends to fight, cheapest first. */
export const fighters = (race: RaceId): EntityDef[] => unitDefsFor(race).filter((d) => d.trainable && !d.worker && d.sprite && d.weapons);
/** Two different races, another pair every round. */
export const rivals = (round: number): [RaceId, RaceId] => {
  const ids = baseRaceIds();
  const a = (round * 4) % ids.length;
  return [ids[a]!, ids[(a + 1 + ((round * 3) % (ids.length - 1))) % ids.length]!];
};

export interface Pose<Def = EntityDef> {
  def: Def;
  size: number;
  team: string;
  facing: number;
  anim: 'idle' | 'move' | 'attack' | 'death';
  time: number;
  /** How far off the ground it is. */
  lift?: number;
}
/** A unit over its shadow, its feet at (x, y). */
export function stand(c: Ctx, x: number, y: number, { def, size, team, facing, anim, time, lift = 0 }: Pose<Pick<EntityDef, 'sprite' | 'air'>>): void {
  const shadow = size * 0.85 * (anim === 'death' ? 1 - smooth(time / 1.6) : 1);
  c.fillStyle = '#0d0a1c66';
  c.beginPath();
  c.ellipse(x, y, shadow, shadow * 0.47, 0, 0, TAU);
  c.fill();
  drawSprite(c, def.sprite!, { x, y: y - size * 0.5 - lift - (def.air ? size * 1.1 : 0), radius: size, facing, team, anim, time });
}

/** A four-pointed spark, `f` of the way through its short life. */
export function spark(c: Ctx, x: number, y: number, r: number, f: number, color = '#fff3b0'): void {
  const k = r * Math.sin(Math.PI * Math.min(1, Math.max(0, f)));
  if (k <= 0) return;
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const g = (i / 8) * TAU + f;
    c.lineTo(x + Math.cos(g) * k * (i % 2 ? 0.28 : 1), y + Math.sin(g) * k * (i % 2 ? 0.28 : 1));
  }
  c.fill();
}
