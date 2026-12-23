// Beacons: spots on a map that whoever stands next to them takes. The side that holds one sees around it and earns minerals.

import { BEACON, TILE } from '../constants.ts';
import type { Game } from '../game.ts';

export function updateBeacons(g: Game): void {
  if (g.tick % BEACON.every) return;
  g.beacons.forEach((b, i) => {
    if (b.owner >= 0 && g.players[b.owner]!.defeated) b.owner = -1;
    const near = g.unitsNear(b.x, b.y, BEACON.reach * TILE, g.tmp).filter((u) => u.owner >= 0 && u.owner < g.seats.length && !u.inside && !u.summoned && !u.def.invulnerable);
    const first = near[0];
    if (first && near.some((u) => g.isEnemy(u.owner, first.owner))) return;
    if (first && (b.owner < 0 || g.isEnemy(first.owner, b.owner))) {
      if (b.taker < 0 || !g.isAlly(b.taker, first.owner)) {
        b.taker = first.owner;
        b.taken = 0;
      }
      b.taken += BEACON.every;
      if (b.taken >= BEACON.take) {
        b.owner = b.taker;
        b.taken = 0;
        g.events.push({ k: 'beacon', i, owner: b.owner, x: b.x, y: b.y });
      }
    } else b.taken = Math.max(0, b.taken - BEACON.every);
    if (!b.taken) b.taker = -1;
    if (b.owner >= 0 && g.tick % BEACON.pays === 0) g.loot(g.players[b.owner]!, BEACON.minerals, b.x, b.y);
  });
}
