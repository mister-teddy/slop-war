// What one side has seen of the things that change for good: fallen trees and emptied camps.
// Bots, the map view and the minimap each keep one.

import type { Game } from './game.ts';

export class Scout {
  private team: number;
  private unseen: number[] = [];
  private read = 0;
  /** Camps (indices) seen without a guard left. */
  readonly cleared = new Set<number>();

  /** `team` -1 sees everything. */
  constructor(team: number) {
    this.team = team;
  }

  /** Tiles whose fallen tree this side found out about since the last call. */
  fallen(g: Game): number[] {
    for (; this.read < g.felled.length; this.read++) this.unseen.push(g.felled[this.read]!);
    if (!this.unseen.length) return this.unseen;
    const vis = g.vision.vis[this.team];
    const seen = this.unseen.filter((i) => !vis || vis[i]);
    if (seen.length) this.unseen = this.unseen.filter((i) => vis && !vis[i]);
    return seen;
  }

  checkCamps(g: Game): void {
    g.camps.forEach((c, i) => {
      if (this.cleared.has(i) || (this.team >= 0 && !g.vision.visibleAt(this.team, c.x, c.y))) return;
      if (!g.entities.some((e) => e.alive && e.camp === i)) this.cleared.add(i);
    });
  }
}
