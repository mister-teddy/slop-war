// Auto camera: glides toward the fighting and picks a fresh spot every few seconds, or keeps two
// small armies in view. Drives attract mode and the match screens.

import { TILE } from '@slopwar/engine/constants.ts';
import { armyOf } from '@slopwar/engine/duel.ts';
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

/** Room around armies that are kept in view, in px of the world. */
const ROOM = 5 * TILE;

export class Director {
  /** Someone else moves the camera. */
  free = false;
  /** Keeps both armies in view, for a fight small enough to see whole. */
  whole = false;
  private to: { x: number; y: number };
  private next = 0;
  private cam: Camera;
  private everyMs: number;

  constructor(cam: Camera, everyMs = 8000) {
    this.cam = cam;
    this.everyMs = everyMs;
    this.to = { x: cam.centerX, y: cam.centerY };
  }

  /** Glide to a place and stay for a while. */
  look(at: { x: number; y: number }): void {
    this.to = { x: at.x, y: at.y };
    this.next = performance.now() + this.everyMs;
  }

  /** Call once a frame; `snap` picks a new spot and jumps straight to it. */
  step(g: Game, team = -1, snap = false): void {
    if (this.free) return;
    if (this.whole) return this.frame(g, snap);
    const now = performance.now();
    if (snap || now >= this.next) {
      this.next = now + this.everyMs;
      this.to = spot(g, team) ?? this.to;
    }
    const k = snap ? 1 : 0.02;
    this.cam.centerOn(this.cam.centerX + (this.to.x - this.cam.centerX) * k, this.cam.centerY + (this.to.y - this.cam.centerY) * k);
  }

  private frame(g: Game, snap: boolean): void {
    const all = [0, 1].flatMap((owner) => armyOf(g, owner));
    if (!all.length) return;
    const { cam } = this;
    const [xs, ys] = [all.map((e) => e.x), all.map((e) => e.y)];
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const k = snap ? 1 : 0.04;
    const zoom = Math.min(1.2, cam.w / (x1 - x0 + ROOM), cam.h / (y1 - y0 + ROOM));
    const [x, y] = [cam.centerX + ((x0 + x1) / 2 - cam.centerX) * k, cam.centerY + ((y0 + y1) / 2 - cam.centerY) * k];
    cam.setZoom(cam.zoom + (zoom - cam.zoom) * k);
    cam.centerOn(x, y);
  }
}
