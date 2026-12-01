import { describe, expect, it } from 'vitest';
import { TILE, arena, run, spawn } from './helpers.ts';

describe('transports', () => {
  it('units board a transport, ride along and unload at a point', () => {
    const g = arena('bears', 'birds');
    const loon = spawn(g, 'bears:bearloon', 0, 20, 20, false);
    const troops = [spawn(g, 'bears:ranger', 0, 16, 22, false), spawn(g, 'bears:ranger', 0, 16, 23, false), spawn(g, 'bears:grizzly', 0, 17, 24, false)];
    run(g, 80, [{ p: 0, c: { c: 'smart', ids: troops.map((t) => t.id), x: loon.x, y: loon.y, t: loon.id } }]);
    expect(troops.every((t) => t.inside && t.carrier === loon.id)).toBe(true);
    run(g, 2, [{ p: 0, c: { c: 'move', ids: [troops[0]!.id], x: 0, y: 0 } }]);
    expect(troops[0]!.orders.length).toBe(0);
    run(g, 300, [{ p: 0, c: { c: 'unload', ids: [loon.id], x: 44 * TILE, y: 20 * TILE } }]);
    expect(loon.cargo.length).toBe(0);
    for (const t of troops) {
      expect(t.inside).toBe(false);
      expect(Math.hypot(t.x - 44 * TILE, t.y - 20 * TILE)).toBeLessThan(3 * TILE);
    }
  });

  it('a transport flies over cliffs to drop units where they could not walk', () => {
    const g = arena('plants', 'bears', true);
    const pod = spawn(g, 'plants:lotus-pod', 0, 24, 20, false);
    const w = spawn(g, 'plants:thornspitter', 0, 22, 20, false);
    run(g, 60, [{ p: 0, c: { c: 'load', ids: [pod.id], t: w.id } }]);
    expect(w.inside).toBe(true);
    run(g, 300, [{ p: 0, c: { c: 'unload', ids: [pod.id], x: 36 * TILE, y: 9 * TILE } }]);
    expect(w.inside).toBe(false);
    expect(g.map.elevAt(Math.floor(w.x / TILE), Math.floor(w.y / TILE))).toBe(2);
  });

  it('a destroyed transport takes its cargo with it', () => {
    const g = arena('bears', 'birds');
    const loon = spawn(g, 'bears:bearloon', 0, 20, 20, false);
    const r = spawn(g, 'bears:ranger', 0, 19, 21, false);
    run(g, 60, [{ p: 0, c: { c: 'load', ids: [r.id], t: loon.id } }]);
    expect(r.inside).toBe(true);
    g.kill(loon);
    expect(r.alive).toBe(false);
  });
});
