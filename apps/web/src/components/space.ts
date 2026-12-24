// The space behind every page: one star map under one camera. Opening a page flies to its place, Back flies out again.

import { TAU } from '@slopwar/api/kit';
import { PLACES, SCENERY, put, type PlaceId } from './places.ts';

/** A place on the star map in px: its centre and half its width. */
export interface Spot { x: number; y: number; r: number }

const MAP: Record<PlaceId, readonly [x: number, y: number, size: number]> = {
  skirmish: [0.24, 0.3, 1.12],
  manual: [0.75, 0.31, 1.02],
  editor: [0.5, 0.5, 0.98],
  arena: [0.32, 0.73, 1.04],
  replays: [0.72, 0.73, 1.12],
  settings: [0.085, 0.62, 0.5],
};
export const PLACE_IDS = Object.keys(MAP) as PlaceId[];
const TOP = 62;
const BOTTOM = 48;

/** Where each place is on a `w` by `h` screen: spread out, or in a grid where there is no room for that. */
export function starMap(w: number, h: number): Record<PlaceId, Spot> {
  const roomy = w >= 780 && h >= 540;
  const cols = w > h ? 6 : 2;
  const [cw, ch] = [w / cols, (h - TOP - BOTTOM) / (6 / cols)];
  const unit = Math.min(w / 1280, h / 760) * 122;
  return Object.fromEntries(PLACE_IDS.map((id, i): [PlaceId, Spot] => {
    const [x, y, size] = MAP[id];
    if (roomy) return [id, { x: x * w, y: y * h, r: unit * size }];
    const lift = cols === 6 ? (i % 2 ? 0.1 : -0.1) : 0;
    return [id, { x: ((i % cols) + 0.5) * cw, y: TOP + (Math.floor(i / cols) + 0.44 + lift) * ch, r: Math.min(cw * 0.42, ch * 0.34) }];
  })) as Record<PlaceId, Spot>;
}

type Ctx = CanvasRenderingContext2D;
function paint(w: number, h: number, draw: (c: Ctx, rand: () => number) => void): HTMLCanvasElement {
  const el = document.createElement('canvas');
  [el.width, el.height] = [w, h];
  let seed = 11;
  draw(el.getContext('2d')!, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
  return el;
}
function soft(c: Ctx, x: number, y: number, r: number, color: string): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, `${color.slice(0, 7)}00`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Clouds of dust in layers, like cut paper. Worked out pixel by pixel: soft shapes painted over each other show the GPU's dithering. */
const dust = (): HTMLCanvasElement => paint(480, 300, (c) => {
  const lattice = Float32Array.from({ length: 4096 }, (_, i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); });
  const at = (x: number, y: number): number => lattice[((y & 63) << 6) | (x & 63)]!;
  const mix = (a: number, b: number, f: number): number => a + (b - a) * f;
  const noise = (x: number, y: number, octaves: number): number => {
    let [sum, k] = [0, 0.5];
    for (; octaves--; k /= 2, x = x * 2 + 17, y = y * 2 + 31) {
      const [ix, iy] = [Math.floor(x), Math.floor(y)];
      const [u, v] = [x - ix, y - iy].map((f) => f * f * (3 - 2 * f)) as [number, number];
      sum += k * mix(mix(at(ix, iy), at(ix + 1, iy), u), mix(at(ix, iy + 1), at(ix + 1, iy + 1), u), v);
    }
    return sum;
  };
  const [deep, blue, violet, rose, ember] = [[9, 12, 38], [24, 74, 148], [92, 50, 160], [190, 72, 142], [255, 176, 120]] as const;
  const img = c.createImageData(480, 300);
  for (let i = 0; i < 144000; i++) {
    const [u, v] = [(i % 480) / 480, Math.floor(i / 480) / 300];
    const bend = noise(u * 3, v * 2 + 9, 3);
    const river = Math.exp(-(((v - 0.98 + u * 0.92 + (bend - 0.45) * 0.5) * 2.1) ** 2));
    const d = river * (0.3 + 1.25 * noise(u * 5 + bend * 2.2, v * 3.4 + bend * 1.7, 5));
    const step = d * 7;
    const layer = (Math.floor(step) + Math.min(1, (step % 1) * 3.2)) / 7;
    const warm = Math.min(1, Math.max(0, u * 1.5 - 0.42 + (bend - 0.45) * 0.8));
    const core = Math.max(0, layer - 0.62) * 1.5;
    for (let k = 0; k < 3; k++) {
      const cloud = mix(blue[k]!, mix(violet[k]!, rose[k]!, warm * layer), warm);
      img.data[i * 4 + k] = mix(mix(deep[k]! * (1.25 - v * 0.5), cloud, layer), ember[k]!, core * warm);
    }
    img.data[i * 4 + 3] = 255;
  }
  c.putImageData(img, 0, 0);
});

const star = (c: Ctx, x: number, y: number, r: number, color: string): void => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
};
const sky = (): HTMLCanvasElement => paint(1920, 1200, (c, rand) => {
  c.imageSmoothingQuality = 'high';
  c.drawImage(dust(), 0, 0, 1920, 1200);
  for (let i = 0; i < 1500; i++) {
    c.globalAlpha = 0.25 + rand() * 0.6;
    star(c, rand() * 1920, rand() * 1200, 0.5 + rand() ** 6 * 1.5, ['#ffffff', '#cfe6ff', '#ffe6c4', '#e2ccff'][i % 4]!);
  }
});
/** A tile of stars close enough to slide past the sky, at twice its size. */
const starTile = (n: number, size: number): HTMLCanvasElement => paint(1024, 1024, (c, rand) => {
  for (let i = 0; i < n; i++) {
    const [x, y, r] = [20 + rand() * 984, 20 + rand() * 984, size * (0.7 + rand() ** 3 * 1.6)];
    soft(c, x, y, r * 4, '#8fc4ff50');
    star(c, x, y, r, ['#ffffff', '#cfe8ff', '#ffe6c0'][i % 3]!);
  }
});

const glint = (): HTMLCanvasElement => paint(64, 64, (c) => {
  soft(c, 32, 32, 14, '#bfe6ff');
  c.fillStyle = '#ffffff';
  c.beginPath();
  for (let i = 0; i < 8; i++) c.lineTo(32 + Math.cos((i / 8) * TAU) * (i % 2 ? 3 : 30), 32 + Math.sin((i / 8) * TAU) * (i % 2 ? 3 : 30));
  c.fill();
});

type Blob = readonly [x: number, y: number, r: number];
/** Circles painted as one shape, `grow` px fatter, or shifted by `dx`, `dy`. */
function blob(c: Ctx, circles: readonly Blob[], fill: string, grow = 0, dx = 0, dy = 0): void {
  c.fillStyle = fill;
  c.beginPath();
  for (const [x, y, r] of circles) {
    c.moveTo(x + dx + r + grow, y + dy);
    c.arc(x + dx, y + dy, Math.max(1, r + grow), 0, TAU);
  }
  c.fill();
}

/** The blue world the star map hangs over, in the layers that turn at their own pace: ground, clouds, and the light on it. */
function world(): [ground: HTMLCanvasElement, clouds: HTMLCanvasElement, light: HTMLCanvasElement] {
  const N = 1600;
  const R = 725;
  const disc = (draw: (c: Ctx, rand: () => number) => void) => paint(N, N, (c, rand) => {
    c.translate(N / 2, N / 2);
    c.beginPath();
    c.arc(0, 0, R, 0, TAU);
    c.clip();
    draw(c, rand);
  });
  /** `n` clusters spread around the rim, where the camera sees them. */
  const ring = (n: number, rand: () => number, near: number, far: number, draw: (i: number) => void) => (c: Ctx): void => {
    for (let i = 0; i < n; i++) {
      c.save();
      c.rotate(((i + rand() * 0.5) / n) * TAU);
      c.translate(0, -R * (near + rand() * (far - near)));
      draw(i);
      c.restore();
    }
  };
  return [
    disc((c, rand) => {
      c.fillStyle = '#2b86d8';
      c.fillRect(-R, -R, R * 2, R * 2);
      for (let i = 0; i < 60; i++) soft(c, (rand() - 0.5) * 2 * R, (rand() - 0.5) * 2 * R, 80 + rand() * 150, i % 2 ? '#52bdf640' : '#1560b440');
      c.strokeStyle = '#a5e2ff70';
      c.lineWidth = 4;
      c.lineCap = 'round';
      ring(90, rand, 0.25, 0.97, () => {
        c.beginPath();
        c.arc(0, 0, 16, 3.6, 5.8);
        c.arc(27, 0, 16, 3.6, 5.8);
        c.stroke();
      })(c);
      ring(10, rand, 0.5, 0.84, (i) => {
        const wide = 60 + rand() * 60;
        const land = Array.from({ length: 13 }, (): Blob => [(rand() + rand() - 1) * wide * 1.7, (rand() + rand() - 1) * wide, wide * (0.3 + rand() * 0.34)]);
        const [grass, lit] = [['#58b86a', '#8bdc74'], ['#4fae7e', '#86d991'], ['#d7b56a', '#f1d98b']][i % 5 === 3 ? 2 : i % 2]!;
        blob(c, land, '#7fdcff80', 30);
        blob(c, land, '#c9f6ffb0', 15);
        blob(c, land, '#1d3f5e', 9);
        blob(c, land, '#f6e2a6', 5);
        blob(c, land, grass!, -3);
        blob(c, land, lit!, -15, -4, -9);
        for (const [k, [x, y, r]] of land.entries()) {
          if (k % 3 === 0) {
            const wood = Array.from({ length: 5 }, (_, j): Blob => [x + (j - 2) * 10, y + (rand() - 0.5) * r * 0.5, 9 + rand() * 4]);
            blob(c, wood, '#1c4a47', 3);
            blob(c, wood, '#2f8a5c');
            blob(c, wood, '#59bd6c', -4, -2, -4);
          } else if (k % 3 === 1) for (const [dx, tall] of [[14, 24], [-8, 36]] as const) {
            for (const [fill, grow] of [['#2a2b4e', 4], ['#8b84a8', 0]] as const) {
              c.fillStyle = fill;
              c.beginPath();
              c.moveTo(x + dx - tall * 0.7 - grow, y + grow);
              c.lineTo(x + dx, y - tall - grow * 1.4);
              c.lineTo(x + dx + tall * 0.7 + grow, y + grow);
              c.fill();
            }
            c.fillStyle = '#ffffff';
            c.beginPath();
            c.moveTo(x + dx - tall * 0.27, y - tall * 0.62);
            c.lineTo(x + dx, y - tall);
            c.lineTo(x + dx + tall * 0.27, y - tall * 0.62);
            c.fill();
          }
        }
      })(c);
    }),
    disc((c, rand) => ring(15, rand, 0.42, 0.95, () => {
      const wide = 60 + rand() * 90;
      const puffs = Array.from({ length: 9 }, (_, k): Blob => [((k - 4) / 4) * wide, (rand() - 0.5) * 16, (1 - ((k - 4) / 5.2) ** 2) * (20 + rand() * 18)]);
      blob(c, puffs, '#0c3a7a40', 0, 14, 26);
      blob(c, puffs, '#9fcdf0', 0, 0, 5);
      blob(c, puffs, '#ffffff', -2, 0, -2);
    })(c)),
    paint(N, N, (c) => {
      c.translate(N / 2, N / 2);
      const air = c.createRadialGradient(0, 0, R * 0.97, 0, 0, N / 2);
      air.addColorStop(0, '#9fe4ffb0');
      air.addColorStop(0.3, '#5fc0ff60');
      air.addColorStop(1, '#4a8cff00');
      c.fillStyle = air;
      c.fillRect(-N / 2, -N / 2, N, N);
      c.beginPath();
      c.arc(0, 0, R, 0, TAU);
      c.globalCompositeOperation = 'destination-out';
      c.fill();
      c.globalCompositeOperation = 'source-over';
      const night = c.createRadialGradient(-R * 0.3, -R * 0.86, R * 0.1, -R * 0.2, -R * 0.6, R * 1.45);
      for (const [f, color] of [[0, '#ffffff30'], [0.26, '#4fb0ff00'], [0.6, '#07143cb0'], [1, '#040a22f2']] as const) night.addColorStop(f, color);
      c.fillStyle = night;
      c.fill();
      c.strokeStyle = '#d4f5ffc0';
      c.lineWidth = 5;
      c.stroke();
    }),
  ];
}

/** Loose rocks: where they drift on the star map, their size, and how near they are (1 is where the places are). */
const ROCKS = [[0.44, 0.2, 13, 0.7], [0.57, 0.83, 17, 0.8], [0.91, 0.55, 12, 0.7], [0.63, 0.14, 8, 0.5], [0.04, 0.3, 15, 0.8], [0.96, 0.92, 38, 1.5], [0.485, 0.95, 9, 0.6]] as const;
const GLINTS = Array.from({ length: 24 }, (_, i) => [(i * 0.618) % 1, (i * 0.377 + 0.13) % 1, 3 + ((i * 7) % 5) * 1.6] as const);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export class Space {
  readonly el = document.createElement('canvas');
  /** Draws a frame only when something changes, instead of all the time. */
  lowFx = false;
  private readonly c = this.el.getContext('2d', { alpha: false })!;
  private readonly art = { sky: sky(), stars: [starTile(70, 1.5), starTile(26, 2.4)].map((tile) => this.c.createPattern(tile, 'repeat')!), glint: glint(), world: world() };
  private w = 0;
  private h = 0;
  private dpr = 1;
  private spots = starMap(1, 1);
  /** The place flown to last, and the page it is on now (null: the star map). */
  private focus: PlaceId = 'editor';
  private page: Element | null = null;
  /** The point of the star map being looked at (x, y), where that is on screen (x, y), the zoom and the size of the place held there, both as powers of 2. */
  private cam = [0, 0, 0, 0, 0, 0];
  private goal = this.cam;
  private speed = [0, 0, 0, 0, 0, 0];
  private pointer = [0, 0];
  private lean = [0, 0];
  private woken: PlaceId | null = null;
  private readonly mood = Object.fromEntries(PLACE_IDS.map((id, i) => [id, { awake: 0, held: 0, clock: i * 1.7 }])) as Record<PlaceId, { awake: number; held: number; clock: number }>;
  private time = 0;
  private last = 0;
  private raf = 0;
  private hidden = false;
  private bare = false;

  constructor() {
    this.el.className = 'space';
    addEventListener('resize', () => this.fit());
    addEventListener('pointermove', (e) => (this.pointer = [e.clientX / this.w - 0.5, e.clientY / this.h - 0.5]), { passive: true });
    this.fit();
  }

  private get still(): boolean {
    return this.lowFx || calm.matches;
  }

  /** Fly to a place and hold it in the `.page-art` of its page, or back out to the star map. */
  visit(place: PlaceId | null, page: Element): void {
    this.page = place && page;
    if (place) this.focus = place;
    const { x, y } = this.spots[this.focus];
    // the whole map looks the same from anywhere, so start looking at the place already
    if (Math.abs(this.cam[4]!) < 0.02) this.cam = [x, y, x, y, 0, 0];
    this.hidden = false;
    this.wake(null);
    this.aim();
  }

  /** Point at a place: it rises and hurries. */
  wake(place: PlaceId | null): void {
    this.woken = place;
    this.request();
  }

  /** `bare`: only the sky, with none of the places, for the island of a match to float in. */
  clear(bare: boolean): void {
    this.bare = bare;
    this.hidden = false;
    this.request();
  }

  /** Stop drawing, while a match covers everything. */
  sleep(): void {
    this.hidden = true;
  }

  private aim(): void {
    const { x, y, r } = this.spots[this.focus];
    const box = this.page?.querySelector('.page-art')?.getBoundingClientRect();
    const fits = box && Math.min(box.width / 2, box.height / 2 / PLACES[this.focus].tall);
    this.goal = fits ? [x, y, box.left + box.width / 2, box.top + box.height / 2, 3, Math.log2(fits / r)] : [x, y, x, y, 0, 0];
    // nothing of the way there would be seen on the first page and after a match
    if (this.still || !this.last) this.jump();
    this.request();
  }

  private jump(): void {
    this.cam = [...this.goal];
    this.speed.fill(0);
  }

  private fit(): void {
    this.w = Math.max(1, innerWidth);
    this.h = Math.max(1, innerHeight);
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.el.width = Math.round(this.w * this.dpr);
    this.el.height = Math.round(this.h * this.dpr);
    this.spots = starMap(this.w, this.h);
    this.aim();
    this.jump();
  }

  private request(): void {
    if (!this.raf) this.raf = requestAnimationFrame((now) => this.tick(now));
  }

  private tick(now: number): void {
    this.raf = 0;
    if (this.hidden) return void (this.last = 0);
    const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 0.016);
    this.last = now;
    this.time += dt;
    for (let step = 0; step < 2; step++) for (const [i, goal] of this.goal.entries()) {
      this.speed[i]! += ((goal - this.cam[i]!) * 46 - this.speed[i]! * 12) * (dt / 2);
      this.cam[i]! += this.speed[i]! * (dt / 2);
    }
    for (const i of [0, 1]) this.lean[i]! += (this.pointer[i]! - this.lean[i]!) * Math.min(1, dt * 4);
    for (const id of PLACE_IDS) {
      const m = this.mood[id];
      const ease = this.still ? 1 : Math.min(1, dt * 9);
      m.awake += ((this.woken === id ? 1 : 0) - m.awake) * ease;
      m.held += ((this.page && this.focus === id ? 1 : 0) - m.held) * ease;
      m.clock += dt * (1 + m.awake);
    }
    this.draw();
    if (this.still) this.last = 0;
    else this.request();
  }

  private draw(): void {
    const { c, w, h, dpr, art, time: t } = this;
    const [lookX, lookY, x0, y0, zoom] = this.cam as [number, number, number, number, number];
    /** Puts the pen on the star map at `depth`: 0 is painted on the sky, 1 is where the places are. Returns what of it shows. */
    const at = (depth: number): [x: number, y: number, w: number, h: number] => {
      const s = 2 ** (zoom * depth ** 1.5);
      const x = lookX * (1 - s) + (x0 - lookX - this.lean[0]! * 26) * depth;
      const y = lookY * (1 - s) + (y0 - lookY - this.lean[1]! * 18) * depth;
      c.setTransform(dpr * s, 0, 0, dpr * s, dpr * x, dpr * y);
      return [-x / s, -y / s, w / s, h / s];
    };
    at(0.05);
    const cover = Math.max(w / 1920, h / 1200) * 1.15;
    c.drawImage(art.sky, w / 2 - 960 * cover, h / 2 - 600 * cover, 1920 * cover, 1200 * cover);
    for (const [i, stars] of art.stars.entries()) {
      const [x, y, vw, vh] = at([0.14, 0.3][i]!);
      c.scale(0.5, 0.5);
      c.fillStyle = stars;
      c.fillRect(x * 2, y * 2, vw * 2, vh * 2);
    }
    at(0.22);
    for (const [i, [x, y, r]] of GLINTS.entries()) {
      const k = Math.max(0, Math.sin(t * (0.5 + (i % 5) * 0.17) + i * 2.3));
      if (k < 0.05) continue;
      c.globalAlpha = k * 0.9;
      c.drawImage(art.glint, x * w - r * k, y * h - r * k, r * k * 2, r * k * 2);
    }
    c.globalAlpha = 1;
    const fall = (t / 6.5) % 1;
    if (fall < 0.13 && !this.still) {
      const [n, f] = [Math.floor(t / 6.5), fall / 0.13];
      const [x, y] = [((n * 0.37 + 0.2) % 0.8) * w + f * 260, ((n * 0.23 + 0.05) % 0.45) * h + f * 120];
      const tail = c.createLinearGradient(x, y, x - 130, y - 60);
      tail.addColorStop(0, `rgba(255, 255, 255, ${Math.sin(Math.PI * f)})`);
      tail.addColorStop(1, '#8fd4ff00');
      c.strokeStyle = tail;
      c.lineWidth = 2.4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x - 130, y - 60);
      c.stroke();
    }
    at(0.2);
    put(c, SCENERY.giant, t, w * 0.93, h * 0.15, Math.min(w, h) * 0.05);
    at(0.32);
    put(c, SCENERY.moon, t, w * 0.52, h * 0.88, Math.min(w, h) * 0.032);
    this.planet(at(0.5));
    for (const [i, [x, y, r, depth]] of ROCKS.entries()) {
      at(depth);
      c.translate(x * w + Math.sin(t * 0.11 + i) * 16, y * h + Math.cos(t * 0.13 + i * 2) * 12);
      c.rotate(t * (i % 2 ? 0.1 : -0.07) + i);
      put(c, SCENERY.rock, 0, 0, 0, r * Math.min(1, w / 900));
    }
    if (this.bare) return;
    const view = at(1);
    for (const id of PLACE_IDS) this.place(id, view, zoom);
  }

  private planet(view: readonly [number, number, number, number]): void {
    const { c, w, h, art, time: t } = this;
    const r = Math.min(w, h) * 0.6;
    const [x, y] = [w * 0.1, h * 1.24];
    if (x + r < view[0] || y - r > view[1] + view[3]) return;
    const k = (r * 1600) / 725;
    for (const [i, sheet] of art.world.entries()) {
      c.save();
      c.translate(x, y);
      c.rotate(t * [0.006, 0.011, 0][i]!);
      c.drawImage(sheet, -k / 2, -k / 2, k, k);
      c.restore();
    }
  }

  private place(id: PlaceId, view: readonly [number, number, number, number], zoom: number): void {
    const { c } = this;
    const { x, y } = this.spots[id];
    const { draw, tall } = PLACES[id];
    const { awake, held, clock } = this.mood[id];
    const r = this.spots[id].r * 2 ** ((this.cam[5]! - zoom) * held);
    if (x + r * 1.3 < view[0] || x - r * 1.3 > view[0] + view[2] || y + r * 1.4 < view[1] || y - r * 1.4 > view[1] + view[3]) return;
    c.save();
    c.translate(x, y + Math.sin(this.time * 0.9 + x) * r * 0.02);
    c.scale(r, r);
    if (awake > 0.02) {
      c.strokeStyle = `rgba(116, 255, 130, ${awake})`;
      c.lineWidth = 0.028;
      c.setLineDash([0.22, 0.1]);
      c.lineDashOffset = -this.time * 0.3;
      c.beginPath();
      c.ellipse(0, tall * 0.62, 1.22 - 0.14 * awake, 0.46 - 0.05 * awake, 0, 0, TAU);
      c.stroke();
      c.setLineDash([]);
    }
    c.translate(0, -0.05 * awake);
    c.scale(1 + 0.05 * awake, 1 + 0.05 * awake);
    draw(c, clock);
    c.restore();
  }
}
