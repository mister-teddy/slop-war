// Auto camera: glides toward the fighting and picks a fresh spot every few seconds. Drives
// attract mode and the replay previews.

import type { Game } from '@slopwar/engine/game.ts';
import type { Camera } from './camera.ts';

const pick = <T>(a: T[]): T | undefined => a[Math.floor(Math.random() * a.length)];

/** A unit worth watching: one in a fight, else any army unit, else anything of `team` (-1: anyone's). */
function spot(g: Game, team: number): { x: number; y: number } | undefined {
  const mine = g.entities.filter((e) => e.alive && e.owner >= 0 && !g.players[e.owner].wild && (team < 0 || g.players[e.owner].team === team));
  const army = mine.filter((e) => !e.isBuilding && !e.def.worker);
  const fighting = army.filter((e) => e.cds.some((c) => c > 0));
  return pick(fighting.length ? fighting : army.length ? army : mine);
}

export class Director {
  private to: { x: number; y: number };
  private next = 0;
  private cam: Camera;
  private everyMs: number;

  constructor(cam: Camera, everyMs = 8000) {
    this.cam = cam;
    this.everyMs = everyMs;
    this.to = { x: cam.centerX, y: cam.centerY };
  }

  /** Call once a frame; `snap` picks a new spot and jumps straight to it. */
  step(g: Game, team = -1, snap = false): void {
    const now = performance.now();
    if (snap || now >= this.next) {
      this.next = now + this.everyMs;
      this.to = spot(g, team) ?? this.to;
    }
    const k = snap ? 1 : 0.02;
    this.cam.centerOn(this.cam.centerX + (this.to.x - this.cam.centerX) * k, this.cam.centerY + (this.to.y - this.cam.centerY) * k);
  }
}
