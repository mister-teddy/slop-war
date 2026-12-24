import type { Paint, PaintColor } from '@slopwar/api';

/** How far 'team-dark' / 'team-light' move the team colour towards black / white. */
const SHADE = 0.4;

function parseHex(hex: string): [number, number, number] | undefined {
  let h = hex.trim().replace(/^#/, '');
  if (h.length === 3 || h.length === 4) h = [...h.slice(0, 3)].map((c) => c + c).join('');
  if (h.length !== 6 && h.length !== 8) return undefined;
  const n = Number.parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return undefined;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const toHex = (rgb: number[]) =>
  '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

function mix(rgb: [number, number, number], target: number, amount: number): string {
  return toHex(rgb.map((v) => v + (target - v) * amount));
}

/**
 * Resolve a PaintColor to a CSS colour. 'team' is the team colour itself, 'team-dark' mixes it 40 %
 * towards black, 'team-light' 40 % towards white. Literal colours are returned unchanged.
 */
export function teamPaint(paint: PaintColor, team: string): string {
  if (paint !== 'team' && paint !== 'team-dark' && paint !== 'team-light') return paint;
  const key = paint + team;
  let shade = shades.get(key);
  if (!shade) shades.set(key, (shade = teamShade(paint, team)));
  return shade;
}

const shades = new Map<string, string>();

function teamShade(paint: 'team' | 'team-dark' | 'team-light', team: string): string {
  const rgb = parseHex(team);
  if (!rgb) return team; // not hex: can't derive shades, use it as given
  if (paint === 'team') return toHex(rgb);
  return paint === 'team-dark' ? mix(rgb, 0, SHADE) : mix(rgb, 255, SHADE);
}

type Gradient = Exclude<Paint, PaintColor>;
/** Every gradient in every team's colours. A CanvasGradient belongs to no canvas, so one serves them all. */
const gradients = new WeakMap<Gradient, Map<string, CanvasGradient>>();

/** Resolve a Paint (solid colour or linear/radial gradient) for a 2D canvas context. */
export function resolvePaint(ctx: CanvasRenderingContext2D, paint: Paint, team: string): string | CanvasGradient {
  if (typeof paint === 'string') return teamPaint(paint, team);
  let teams = gradients.get(paint);
  if (!teams) gradients.set(paint, (teams = new Map()));
  let g = teams.get(team);
  if (!g) {
    g = paint.kind === 'linear'
      ? ctx.createLinearGradient(paint.from[0], paint.from[1], paint.to[0], paint.to[1])
      : ctx.createRadialGradient(paint.x, paint.y, 0, paint.x, paint.y, Math.max(0.001, paint.r));
    paint.stops.forEach((stop, i) => g!.addColorStop(i / (paint.stops.length - 1), teamPaint(stop, team)));
    teams.set(team, g);
  }
  return g;
}
