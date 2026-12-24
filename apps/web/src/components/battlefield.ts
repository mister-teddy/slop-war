// The armies of a match on a floating piece of its map: in the lobby, while it loads and on the result.

import { TEAM_COLORS, TILE } from '@slopwar/engine/constants.ts';
import { RACES, baseRaceIds } from '@slopwar/engine/data/index.ts';
import type { RaceId } from '@slopwar/engine/data/types.ts';
import { MAPS, loadMap } from '@slopwar/engine/map/maps.ts';
import { h } from '../app/ui.ts';
import { FOOT, ROW_R, treeStamp } from '../render/forest.ts';
import { bit } from '../render/matter.ts';
import { mulberry, shade } from '../render/noise.ts';
import { plant, type Prop } from '../render/scenery.ts';
import { TILESETS } from '../render/tilesets.ts';
import { fighters, pop, stand, type Pose } from './cast.ts';
import { INK, picture } from './picture.ts';
import { loader } from './loader.ts';
import { crown, put } from './places.ts';

export interface Force {
  race: RaceId | 'random';
  color: number;
  team: number;
  /** Set once the match is over: the winners cheer over the fallen. */
  won?: boolean;
}

const TAU = Math.PI * 2;
/** Where the land lies in the picture, as shares of its width and height. */
export const LAND = { x: 0.5, y: 0.56, rx: 0.47, ry: 0.21 };

function paintLand(mapId: string, w: number, h: number, dpr: number): HTMLCanvasElement {
  const { tileset } = loadMap(mapId);
  const pal = TILESETS[tileset];
  const rnd = mulberry(mapId.length * 71 + mapId.charCodeAt(0));
  const el = document.createElement('canvas');
  el.width = w * dpr;
  el.height = h * dpr;
  const c = el.getContext('2d')!;
  c.scale(dpr, dpr);
  c.lineJoin = 'round';
  const [cx, cy, rx, ry] = [w * LAND.x, h * LAND.y, w * LAND.rx, h * LAND.ry];
  const front = (u: number) => cy + ry * Math.sqrt(1 - u * u);
  const oval = (grow = 1, dy = 0) => {
    c.beginPath();
    c.ellipse(cx, cy + dy, rx * grow, ry * grow, 0, 0, TAU);
  };

  // the rock it broke off with: a dark mass, then boulders along its front
  const boulder = (u: number, half: number, deep: number) => {
    const y = front(u) - ry * 0.12;
    const tip = cx + u * rx * 0.86;
    const p = new Path2D();
    p.moveTo(cx + Math.max(u - half, -0.985) * rx, front(Math.max(u - half, -0.985)) - 3);
    p.bezierCurveTo(cx + (u - half * 0.95) * rx, y + deep * 0.5, tip - half * rx * 0.55, y + deep * 0.62, tip - half * rx * 0.12, y + deep * 0.95);
    p.quadraticCurveTo(tip, y + deep * 1.06, tip + half * rx * 0.16, y + deep * 0.92);
    p.bezierCurveTo(tip + half * rx * 0.5, y + deep * 0.66, cx + (u + half * 0.95) * rx, y + deep * 0.52, cx + Math.min(u + half, 0.985) * rx, front(Math.min(u + half, 0.985)) - 3);
    p.closePath();
    return { p, u, half, y, deep };
  };
  const mass = [-0.62, 0.6, -0.3, 0.32, 0.02].map((u) => boulder(u, 0.36, h * (0.22 - 0.13 * Math.abs(u)) * (0.9 + rnd() * 0.16)));
  const loose = [-0.84, 0.85, -0.55, 0.52, -0.14, 0.2].map((u) => boulder(u, 0.15 + rnd() * 0.06, h * (0.16 - 0.07 * Math.abs(u)) * (0.75 + rnd() * 0.35)));
  c.strokeStyle = INK;
  c.lineWidth = 7;
  for (const { p } of [...mass, ...loose]) c.stroke(p);
  oval();
  c.stroke();
  const rock = shade(pal.rock, 0.34);
  for (const [row, tone] of [[mass, -0.3], [loose, 0]] as const) for (const { p, u, half, y, deep } of row) {
    const g = c.createLinearGradient(cx + (u - half) * rx, y, cx + (u + half * 0.6) * rx, y + deep);
    g.addColorStop(0, shade(rock, tone));
    g.addColorStop(1, shade(rock, -0.68));
    c.fillStyle = g;
    c.fill(p);
    c.lineWidth = 2;
    c.strokeStyle = '#0b091880';
    c.stroke(p);
    c.lineWidth = 3;
    c.strokeStyle = '#ffffff24';
    c.beginPath();
    c.moveTo(cx + (u - half * 0.55) * rx, y + deep * 0.34);
    c.quadraticCurveTo(cx + (u - half * 0.5) * rx, y + deep * 0.5, cx + (u - half * 0.28) * rx, y + deep * 0.66);
    c.stroke();
  }

  // soil, then the cover hanging over its edge
  oval(1, h * 0.02);
  c.fillStyle = shade(pal.low, -0.4);
  c.fill();
  c.beginPath();
  c.moveTo(cx - rx, cy);
  const lobes = Math.round(w / 34);
  for (let i = 0; i < lobes; i++) {
    const at = (k: number, drop: number): [number, number] => {
      const a = Math.PI - (Math.PI * k) / lobes;
      return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry + drop];
    };
    c.quadraticCurveTo(...at(i + 0.5, h * (0.045 + rnd() * 0.05)), ...at(i + 1, 1));
  }
  c.closePath();
  c.fillStyle = shade(pal.cover, -0.32);
  c.fill();
  c.lineWidth = 1.6;
  c.stroke();
  oval();
  const lit = c.createRadialGradient(cx - rx * 0.3, cy - ry * 0.7, 0, cx, cy, rx);
  lit.addColorStop(0, shade(pal.cover, 0.26));
  lit.addColorStop(1, shade(pal.cover, -0.06));
  c.fillStyle = lit;
  c.fill();

  // the trodden ground they meet on
  const worn = (k: number, fill: string) => {
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * TAU;
      const r = k * (0.9 + 0.1 * Math.sin(a * 5 + mapId.length) + 0.05 * Math.sin(a * 9));
      c.lineTo(cx + Math.cos(a) * rx * 0.86 * r, cy + ry * 0.06 + Math.sin(a) * ry * 0.7 * r);
    }
    c.fillStyle = fill;
    c.fill();
  };
  worn(1, shade(pal.mid, 0.02));
  worn(0.8, shade(pal.high, 0.06));

  const k = h / 300;
  const grow = (prop: Prop, u: number, v: number, size = 1) => {
    c.save();
    c.translate(cx + u * rx, cy + v * ry);
    c.scale(k * size, k * size);
    plant(c, prop, 0, 0, rnd, tileset, pal);
    c.restore();
  };
  // trees in a row are all alike, and as many as it takes to close it
  const row = pal.rows !== undefined;
  const vary = row ? () => 0.5 : rnd;
  const trees = row ? Math.ceil((1.68 * rx * ROW_R) / (h * 0.145 * TILE)) + 1 : Math.round(w / 58);
  for (let i = 0; i < trees; i++) {
    const u = -0.84 + (i * 1.68) / (trees - 1) + (vary() - 0.5) * 0.1;
    const r = h * (0.12 + vary() * 0.05);
    const [x, y] = [cx + u * rx, cy - ry * Math.sqrt(1 - u * u) * (0.8 + vary() * 0.12)];
    c.fillStyle = 'rgba(8,8,14,0.24)';
    c.beginPath();
    c.ellipse(x + r * 0.2, y, r * 0.6, r * 0.2, 0, 0, TAU);
    c.fill();
    c.drawImage(treeStamp(pal.trees[Math.floor(rnd() * pal.trees.length)]!, tileset, Math.floor(rnd() * 6)), x - r, y - r * (1 + FOOT), r * 2, r * 2);
  }
  for (const u of [-0.9, 0.92]) grow(pal.tall[Math.floor(rnd() * pal.tall.length)]!, u, 0.12, 1.1);
  const small = [...Object.keys(pal.grows), ...Object.keys(pal.bare)] as Prop[];
  for (let i = 0; i < w / 16; i++) {
    const a = rnd() * Math.PI + (rnd() < 0.25 ? Math.PI : 0);
    const r = 0.8 + rnd() * 0.14;
    grow(small[Math.floor(rnd() * small.length)]!, Math.cos(a) * r, Math.sin(a) * r, 1.05);
  }
  return el;
}

/** Draws a floating piece of a map, painted once per size. */
export const floating = (): ((c: CanvasRenderingContext2D, map: string, w: number, h: number) => void) => {
  let land: HTMLCanvasElement;
  let painted = '';
  return (c, map, w, h) => {
    const dpr = c.getTransform().a;
    const key = `${map}|${w}|${h}|${dpr}`;
    if (key !== painted) [land, painted] = [paintLand(map, w, h, dpr), key];
    c.drawImage(land, 0, 0, w, h);
  };
};

/** What drifts in the air over a map: snow, embers, leaves. */
export function motes(c: CanvasRenderingContext2D, map: string, w: number, h: number, t: number): void {
  const { air } = TILESETS[loadMap(map).tileset];
  if (!air) return;
  const img = bit(air.fx);
  for (let i = 0; i < Math.min(40, (air.n * w * h) / 1e5 + 5); i++) {
    const wrap = (v: number, of: number) => ((v % of) + of) % of;
    const [x, y] = [wrap(i * 197.3 + air.vx * t + Math.sin(t + i) * air.sway, w), wrap(i * 91.7 + air.vy * t, h * 0.8)];
    c.globalAlpha = air.alpha * Math.sin((Math.PI * y) / (h * 0.8)) * (air.blinks ? 0.5 + 0.5 * Math.sin(t * 2 + i * 1.9) : 1);
    const r = Math.min(air.size, 5) * 1.3;
    c.drawImage(img, x - r, y - r, r * 2, r * 2);
  }
  c.globalAlpha = 1;
}

/** Where a squad stands, towards the enemy and down the field, in its own size: the big one behind. */
const RANKS = [[1.7, 0.95], [1.9, -0.8], [0.1, 0.4], [-1.9, -0.2], [0.2, -1.5]] as const;

/** Blank while `match` is not known yet. */
export function battlefield(match: () => { map: string; forces: readonly Force[] } | null): HTMLCanvasElement {
  const land = floating();
  /** When each squad came to stand here, so a new pick springs up. */
  const came = new Map<string, number>();
  return picture('battlefield', (c, w, h, t) => {
    const m = match();
    if (!m) return;
    const { map: id, forces } = m;
    const map = MAPS.some((m) => m.id === id) ? id : MAPS[0]!.id;
    land(c, map, w, h);

    const teams = [...new Set(forces.map((f) => f.team))];
    const near = new Set(teams.slice(0, Math.ceil(teams.length / 2)));
    const ids = baseRaceIds();
    const cast: [x: number, y: number, pose: Pose, crowned: boolean][] = [];
    for (const way of [1, -1]) {
      const side = forces.filter((f) => near.has(f.team) === way > 0);
      side.forEach((f, j) => {
        const n = side.length;
        const round = Math.floor(t / 2.4 + j * 0.4);
        const race = RACES[f.race] ? f.race : ids[(round * 5 + f.color) % ids.length]!;
        const spot = `${way}${j}`;
        const who = `${spot}${race}${f.color}`;
        if (!came.has(who)) {
          for (const k of came.keys()) if (k.startsWith(spot)) came.delete(k);
          came.set(who, t);
        }
        const now = t - came.get(who)!;
        const all = fighters(race);
        const squad = [all[0], all[1], all[2], all.at(-1), all.at(-2)].slice(0, n > 2 ? 3 : n > 1 ? 4 : 5);
        const s = h * (n > 2 ? 0.052 : n > 1 ? 0.066 : 0.086);
        const x = w * LAND.x - (teams.length < 2 ? 0 : way * w * LAND.rx * (0.4 + (n > 2 ? (j % 2) * 0.24 - 0.06 : 0)));
        const y = h * LAND.y + h * LAND.ry * (n > 1 ? (j / (n - 1) - 0.5) * 1.15 : 0.02);
        squad.forEach((def, i) => {
          if (!def) return;
          const [ahead, down] = RANKS[i]!;
          const beat = (t * 0.23 + i * 0.37 + j * 0.21) % 1;
          const fallen = f.won === false;
          const size = Math.min(s * 1.3, (s * (def.radius ?? 12)) / 11) * pop((now - i * 0.07) / 0.42);
          cast.push([
            x + way * ahead * s, y + down * s * 0.9,
            { def, size, team: TEAM_COLORS[f.color]!.main, facing: way > 0 ? 0 : Math.PI, anim: fallen ? 'death' : beat < 0.09 && f.won === undefined ? 'attack' : 'idle', time: fallen ? Math.max(0, now - 0.5 - i * 0.25) : beat < 0.09 ? beat / 0.23 : t + i, lift: f.won ? Math.abs(Math.sin(t * 5.5 + i)) * s * 0.7 : 0 },
            f.won === true && i === 0,
          ]);
        });
      });
    }
    for (const [x, y, pose, crowned] of cast.sort((a, b) => a[1] - b[1])) {
      stand(c, x, y, pose);
      if (crowned) put(c, crown, t, x, y - pose.size * 1.9 - pose.lift!, pose.size * 0.7);
    }
    motes(c, map, w, h, t);
  });
}

/** Fills what it is put in while a match loads: its field over the ring. A bot waits at its desk instead. */
export const matchIsland = (field: HTMLElement): HTMLElement => h('div', { class: 'match-island' }, field, loader());

/** Nothing to list: an empty field, with what to do about it. */
export const emptyField = (...kids: (Node | string)[]): HTMLElement => h('div', { class: 'empty-box' }, battlefield(() => ({ map: 'skyreef-drift', forces: [] })), ...kids);
