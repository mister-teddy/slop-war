// Shared drawing and sound helpers. Everything is seen from above, facing +x; the
// collision circle has radius 1. Light comes from the top left, so fur and metal shade
// from a bright top-left to a dark bottom-right.
import { linearGradient, radialGradient, type Paint, type PaintColor, type Shape, type Sound, type Track } from '@slopwar/api';

export const C = {
  nose: '#1a1110',
  ink: '#24170f',
  muzzle: '#f0d3a8',
  muzzleDark: '#c9a174',
  pink: '#e89a9a',
  steel: '#b9c2cc',
  darkSteel: '#5b636e',
  iron: '#363c45',
  brass: '#f0c64e',
  darkBrass: '#a67c1e',
  copper: '#d9824a',
  wood: '#c08a55',
  darkWood: '#6d4526',
  plank: '#d6a56c',
  honey: '#ffc23a',
  canvas: '#f1e6c8',
  fire: '#ff7a1a',
  flame: '#ffe66d',
  glass: '#a8e4f5',
  steam: '#f6f2ead0',
  leaf: '#4f9a3a',
  grass: '#6cbf45',
  dirt: '#8a5a32',
} as const;

/** Fur: a light and a dark tone. */
export type Fur = readonly [PaintColor, PaintColor];
export const FUR = {
  brown: ['#c58552', '#7a4a28'],
  black: ['#6a5c52', '#2c2421'],
  sun: ['#a66c3e', '#5a3620'],
  grizzly: ['#e0a868', '#8f5c32'],
  kodiak: ['#b0703e', '#5f381c'],
  spirit: ['#ffffff', '#cfc6b4'],
  honey: ['#ffd76a', '#c98a1c'],
} as const satisfies Record<string, Fur>;

/** Top-left lit round fill for fur, metal or anything round. */
export const shade = (x: number, y: number, r: number, [hi, lo]: Fur | readonly [PaintColor, PaintColor]): Paint =>
  radialGradient(x - r * 0.35, y - r * 0.35, r * 1.35, [hi, lo]);
export const metal = (x: number, y: number, r: number): Paint => shade(x, y, r, [C.steel, C.darkSteel]);
export const brass = (x: number, y: number, r: number): Paint => shade(x, y, r, [C.brass, C.darkBrass]);
export const teamShade = (x: number, y: number, r: number): Paint => shade(x, y, r, ['team-light', 'team-dark']);

export type Hat = 'hardhat' | 'ranger' | 'cap' | 'goggles' | 'helmet' | 'hood' | 'nurse' | 'beekeeper' | 'none';

/**
 * A bear's head from above, snout towards +x: ears, a shaded head, muzzle, a shiny nose and two
 * eyes. The eyelids (`${part}-lids`) are shut unless a `blink` track opens them: every looping
 * clip needs one, and a dead bear's eyes close.
 */
export function bearHead(x: number, y: number, s: number, fur: Fur, hat: Hat = 'none', part = 'head'): Shape[] {
  const out: Shape[] = [];
  const ear = (sy: number): void => {
    out.push(
      { part, shape: 'circle', x: x - 0.1 * s, y: y + sy * 0.29 * s, r: 0.14 * s, fill: shade(x - 0.1 * s, y + sy * 0.29 * s, 0.14 * s, fur) },
      { part, shape: 'circle', x: x - 0.08 * s, y: y + sy * 0.29 * s, r: Math.max(0.01, 0.07 * s), fill: C.pink },
    );
  };
  if (hat !== 'ranger' && hat !== 'hood' && hat !== 'beekeeper') {
    ear(-1);
    ear(1);
  }
  out.push(
    {
      part, shape: 'curve', start: [x + 0.3 * s, y - 0.2 * s], closed: true,
      segments: [
        { cp1: [x + 0.1 * s, y - 0.44 * s], cp2: [x - 0.3 * s, y - 0.42 * s], to: [x - 0.34 * s, y] },
        { cp1: [x - 0.3 * s, y + 0.42 * s], cp2: [x + 0.1 * s, y + 0.44 * s], to: [x + 0.3 * s, y + 0.2 * s] },
        { cp1: [x + 0.38 * s, y + 0.08 * s], cp2: [x + 0.38 * s, y - 0.08 * s], to: [x + 0.3 * s, y - 0.2 * s] },
      ],
      fill: shade(x, y, 0.34 * s, fur), stroke: C.ink, width: Math.max(0.01, 0.025 * s),
    },
    { part, shape: 'ellipse', x: x + 0.29 * s, y, rx: 0.17 * s, ry: 0.15 * s, fill: shade(x + 0.29 * s, y, 0.17 * s, [C.muzzle, C.muzzleDark]) },
    { part, shape: 'ellipse', x: x + 0.43 * s, y, rx: 0.06 * s, ry: 0.075 * s, fill: C.nose },
    { part, shape: 'circle', x: x + 0.415 * s, y: y - 0.025 * s, r: Math.max(0.01, 0.018 * s), fill: '#ffffffb0' },
  );
  out.push(...hatShapes(x, y, s, hat, part));
  for (const sy of [-1, 1]) {
    const ex = x + 0.15 * s;
    const ey = y + sy * 0.13 * s;
    out.push(
      { part, shape: 'circle', x: ex, y: ey, r: Math.max(0.01, 0.07 * s), fill: '#ffffff', stroke: C.ink, width: Math.max(0.01, 0.015 * s) },
      { part, shape: 'circle', x: ex + 0.02 * s, y: ey, r: Math.max(0.01, 0.042 * s), fill: C.nose },
      { part, shape: 'circle', x: ex + 0.005 * s, y: ey - 0.018 * s, r: Math.max(0.01, 0.015 * s), fill: '#ffffff' },
    );
  }
  for (const sy of [-1, 1]) out.push({ part: `${part}-lids`, shape: 'circle', x: x + 0.15 * s, y: y + sy * 0.13 * s, r: Math.max(0.01, 0.078 * s), fill: fur[1], stroke: C.ink, width: Math.max(0.01, 0.015 * s) });
  return out;
}

function hatShapes(x: number, y: number, s: number, hat: Hat, part: string): Shape[] {
  switch (hat) {
    case 'hardhat':
      return [
        { part, shape: 'ellipse', x: x - 0.06 * s, y, rx: 0.33 * s, ry: 0.37 * s, fill: 'team-dark' },
        { part, shape: 'ellipse', x: x - 0.09 * s, y, rx: 0.25 * s, ry: 0.29 * s, fill: teamShade(x - 0.09 * s, y, 0.29 * s), stroke: C.ink, width: Math.max(0.01, 0.02 * s) },
        { part, shape: 'line', from: [x - 0.32 * s, y], to: [x + 0.13 * s, y], stroke: 'team-light', width: Math.max(0.01, 0.06 * s) },
        { part, shape: 'circle', x: x + 0.17 * s, y, r: Math.max(0.01, 0.06 * s), fill: C.flame, stroke: C.darkBrass, width: Math.max(0.01, 0.02 * s) },
      ];
    case 'ranger':
      return [
        { part, shape: 'circle', x: x - 0.05 * s, y, r: 0.46 * s, fill: shade(x - 0.05 * s, y, 0.46 * s, ['#7a5a3a', '#3e2a18']), stroke: C.ink, width: Math.max(0.01, 0.02 * s) },
        { part, shape: 'circle', x: x - 0.08 * s, y, r: 0.24 * s, fill: shade(x - 0.08 * s, y, 0.24 * s, ['#9a7448', '#5a3e22']) },
        { part, shape: 'line', from: [x - 0.08 * s, y - 0.24 * s], to: [x - 0.08 * s, y + 0.24 * s], stroke: 'team', width: Math.max(0.01, 0.07 * s) },
        { part, shape: 'line', from: [x - 0.24 * s, y], to: [x + 0.08 * s, y], stroke: '#3e2a18', width: Math.max(0.01, 0.03 * s) },
      ];
    case 'cap':
      return [
        { part, shape: 'ellipse', x: x - 0.1 * s, y, rx: 0.24 * s, ry: 0.27 * s, fill: teamShade(x - 0.1 * s, y, 0.27 * s), stroke: C.ink, width: Math.max(0.01, 0.02 * s) },
        { part, shape: 'ellipse', x: x + 0.13 * s, y, rx: 0.1 * s, ry: 0.2 * s, fill: 'team-dark' },
      ];
    case 'goggles':
      return [
        { part, shape: 'ellipse', x: x - 0.1 * s, y, rx: 0.22 * s, ry: 0.28 * s, fill: shade(x - 0.1 * s, y, 0.28 * s, ['#8a5a36', '#4a2c18']) },
        { part, shape: 'line', from: [x + 0.02 * s, y - 0.33 * s], to: [x + 0.02 * s, y + 0.33 * s], stroke: C.ink, width: Math.max(0.01, 0.05 * s) },
        { part, shape: 'circle', x: x + 0.03 * s, y: y - 0.13 * s, r: Math.max(0.01, 0.09 * s), fill: C.glass, stroke: C.darkBrass, width: Math.max(0.01, 0.035 * s) },
        { part, shape: 'circle', x: x + 0.03 * s, y: y + 0.13 * s, r: Math.max(0.01, 0.09 * s), fill: C.glass, stroke: C.darkBrass, width: Math.max(0.01, 0.035 * s) },
      ];
    case 'helmet':
      return [
        { part, shape: 'ellipse', x: x - 0.08 * s, y, rx: 0.3 * s, ry: 0.34 * s, fill: metal(x - 0.08 * s, y, 0.34 * s), stroke: C.iron, width: Math.max(0.01, 0.025 * s) },
        { part, shape: 'line', from: [x - 0.36 * s, y], to: [x + 0.12 * s, y], stroke: 'team', width: Math.max(0.01, 0.08 * s) },
        ...rivets([[x - 0.2 * s, y - 0.2 * s], [x - 0.2 * s, y + 0.2 * s], [x + 0.02 * s, y - 0.24 * s], [x + 0.02 * s, y + 0.24 * s]], 0.03 * s, part),
      ];
    case 'hood':
      return [
        { part, shape: 'curve', start: [x + 0.12 * s, y - 0.36 * s], segments: [{ cp1: [x - 0.55 * s, y - 0.55 * s], cp2: [x - 0.55 * s, y + 0.55 * s], to: [x + 0.12 * s, y + 0.36 * s] }, { cp1: [x - 0.15 * s, y], to: [x + 0.12 * s, y - 0.36 * s] }], closed: true, fill: shade(x - 0.15 * s, y, 0.45 * s, ['team-light', 'team-dark']), stroke: C.ink, width: Math.max(0.01, 0.02 * s) },
      ];
    case 'nurse':
      return [
        { part, shape: 'ellipse', x: x - 0.12 * s, y, rx: 0.16 * s, ry: 0.24 * s, fill: '#ffffff', stroke: C.ink, width: Math.max(0.01, 0.02 * s) },
        { part, shape: 'rect', x: x - 0.16 * s, y: y - 0.03 * s, w: 0.09 * s, h: 0.06 * s, fill: 'team' },
        { part, shape: 'rect', x: x - 0.145 * s, y: y - 0.075 * s, w: 0.06 * s, h: 0.15 * s, fill: 'team' },
      ];
    case 'beekeeper':
      return [
        { part, shape: 'circle', x: x - 0.04 * s, y, r: 0.47 * s, fill: shade(x, y, 0.47 * s, [C.canvas, '#c9b88a']), stroke: C.ink, width: Math.max(0.01, 0.02 * s) },
        { part, shape: 'circle', x: x - 0.04 * s, y, r: 0.38 * s, fill: '#2a2a2a50', stroke: '#2a2a2a80', width: Math.max(0.01, 0.02 * s) },
        { part, shape: 'circle', x: x - 0.1 * s, y, r: 0.2 * s, fill: shade(x - 0.1 * s, y, 0.2 * s, [C.canvas, '#c9b88a']) },
        { part, shape: 'line', from: [x - 0.1 * s, y - 0.2 * s], to: [x - 0.1 * s, y + 0.2 * s], stroke: 'team', width: Math.max(0.01, 0.06 * s) },
      ];
    case 'none':
      return [];
  }
}

/** A round furry body, darker at the back, with an optional coat in front. */
/** A bear's back seen from above: broad shoulders and hump up front, a narrower waist, a round rump. */
export function furBody(x: number, y: number, rx: number, ry: number, fur: Fur, part = 'body'): Shape {
  const p = (u: number, v: number): [number, number] => [x + u * rx, y + v * ry];
  return {
    part, shape: 'curve', start: p(0.9, -0.55), closed: true,
    segments: [
      { cp1: p(0.6, -1.08), cp2: p(0.1, -1.02), to: p(-0.12, -0.84) },
      { cp1: p(-0.34, -0.72), cp2: p(-0.62, -1.0), to: p(-0.86, -0.7) },
      { cp1: p(-1.12, -0.4), cp2: p(-1.12, 0.4), to: p(-0.86, 0.7) },
      { cp1: p(-0.62, 1.0), cp2: p(-0.34, 0.72), to: p(-0.12, 0.84) },
      { cp1: p(0.1, 1.02), cp2: p(0.6, 1.08), to: p(0.9, 0.55) },
      { cp1: p(1.06, 0.25), cp2: p(1.06, -0.25), to: p(0.9, -0.55) },
    ],
    fill: shade(x, y, Math.max(rx, ry), fur), stroke: C.ink, width: 0.03,
  };
}

/** One clawed paw seen from above, toes towards +x. */
function paw(x: number, y: number, r: number, fur: Fur, part: string): Shape[] {
  return [
    { part, shape: 'ellipse', x, y, rx: r * 1.1, ry: r * 0.9, fill: shade(x, y, r, fur), stroke: C.ink, width: 0.025 },
    ...[-0.5, 0, 0.5].map((f): Shape => ({ part, shape: 'line', from: [x + r * 0.9, y + f * r], to: [x + r * 1.35, y + f * r * 1.1], stroke: '#f4ead8', width: Math.max(0.01, r * 0.22) })),
  ];
}

/**
 * Four clawed paws in a trot: `paw-l` holds the front-left and hind-right paws, `paw-r` the other
 * diagonal, so the two-track walk cycle moves all four. Pass `hindX` to put the hind paws by the rump.
 */
export function paws(x: number, spread: number, r: number, fur: Fur, hindX?: number): Shape[] {
  const out: Shape[] = [];
  for (const [part, sy] of [['paw-l', -1], ['paw-r', 1]] as const) {
    out.push(...paw(x, sy * spread, r, fur, part));
    if (hindX !== undefined) out.push(...paw(hindX, -sy * spread * 0.9, r * 0.95, fur, part));
  }
  return out;
}

export const rivets = (pts: readonly (readonly [number, number])[], r = 0.035, part?: string): Shape[] =>
  pts.map(([x, y]) => ({ ...(part ? { part } : {}), shape: 'circle', x, y, r, fill: C.brass, stroke: C.darkBrass, width: r * 0.4 }));

/** A cog with `teeth` square teeth. */
export function gear(x: number, y: number, r: number, teeth: number, part: string, fill: Paint = brass(x, y, r)): Shape[] {
  const pts: [number, number][] = [];
  const n = Math.min(teeth, 6) * 4;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = i % 4 < 2 ? r : r * 0.78;
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  return [
    { part, shape: 'poly', points: pts, fill, stroke: C.ink, width: Math.max(0.01, r * 0.06) },
    { part, shape: 'circle', x, y, r: r * 0.3, fill: C.iron, stroke: C.ink, width: Math.max(0.01, r * 0.05) },
  ];
}

/** A spinning blur of propeller or rotor blades. */
export const rotor = (x: number, y: number, r: number, part: string, blades = 2): Shape[] => [
  { part, shape: 'circle', x, y, r, fill: '#ffffff22', stroke: '#ffffff55', width: 0.03 },
  ...Array.from({ length: blades }, (_, i): Shape => {
    const a = (i / blades) * Math.PI;
    return { part, shape: 'line', from: [x - Math.cos(a) * r, y - Math.sin(a) * r], to: [x + Math.cos(a) * r, y + Math.sin(a) * r], stroke: C.iron, width: 0.08 };
  }),
  { part, shape: 'circle', x, y, r: 0.08, fill: C.brass, stroke: C.ink, width: 0.02 },
];

/** A soft glow (fades to transparent). */
export const glow = (x: number, y: number, r: number, color: `#${string}`, part: string): Shape =>
  ({ part, shape: 'circle', x, y, r, fill: radialGradient(x, y, r, [`${color}cc` as PaintColor, `${color}00` as PaintColor]) });

/** A jagged muzzle flash pointing +x, hidden unless an attack track shows it (see `flash`). */
export function muzzle(x: number, y: number, s: number, part = 'flash'): Shape[] {
  const star: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const r = (i % 2 ? 0.12 : 0.28) * s * (Math.abs(Math.cos(a)) * 0.6 + 0.6);
    star.push([x + Math.cos(a) * r * (Math.cos(a) > 0 ? 1.25 : 0.6), y + Math.sin(a) * r]);
  }
  return [
    { part, shape: 'poly', points: star, fill: C.fire },
    { part, shape: 'circle', x: x + 0.05 * s, y, r: 0.1 * s, fill: C.flame },
  ];
}

/** Steam or smoke puffs: each its own part, so they drift out of step. */
export const puffs = (pts: readonly (readonly [number, number, number])[], prefix = 'steam'): Shape[] =>
  pts.map(([x, y, r], i) => ({ part: `${prefix}${i}`, shape: 'circle', x, y, r, fill: C.steam }));

// --- animation tracks -----------------------------------------------------------
export const bob = (part: string, period = 1.6, amount = 0.03): Track => ({
  part, period, keys: [{ t: 0, dy: 0 }, { t: 0.5, dy: amount }, { t: 1, dy: 0 }],
});
export const nod = (part: string, period = 1.6, amount = 0.04): Track => ({
  part, period, keys: [{ t: 0, dx: 0 }, { t: 0.5, dx: amount }, { t: 1, dx: 0 }],
});
export const breathe = (part: string, period = 2, amount = 0.04): Track => ({
  part, period, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1 + amount }, { t: 1, scale: 1 }],
});
export const walk = (period = 0.5, stride = 0.15): Track[] => [
  { part: 'paw-l', period, keys: [{ t: 0, dx: stride }, { t: 0.5, dx: -stride }, { t: 1, dx: stride }] },
  { part: 'paw-r', period, keys: [{ t: 0, dx: -stride }, { t: 0.5, dx: stride }, { t: 1, dx: -stride }] },
];
/** Side to side, like a heavy bear's gait. */
export const waddle = (part: string, period = 0.5, deg = 5): Track => ({
  part, period, keys: [{ t: 0, rotate: -deg }, { t: 0.5, rotate: deg }, { t: 1, rotate: -deg }],
});
export const recoil = (part: string, period = 0.4, kick = 0.12): Track => ({
  part, period, keys: [{ t: 0, dx: 0 }, { t: 0.12, dx: -kick }, { t: 1, dx: 0 }],
});
/** Full turns, always the same way. */
export const spin = (part: string, period = 0.3): Track => ({
  part, period: Math.max(0.1, period), keys: [{ t: 0, rotate: 0 }, { t: 1, rotate: 360 }],
});
export const sway = (part: string, period = 2, deg = 6): Track => ({
  part, period, keys: [{ t: 0, rotate: -deg }, { t: 0.5, rotate: deg }, { t: 1, rotate: -deg }],
});
export const lunge = (part: string, period = 0.6, reach = 0.15): Track => ({
  part, period, keys: [{ t: 0, dx: 0 }, { t: 0.3, dx: reach }, { t: 1, dx: 0 }],
});
export const pulse = (part: string, period = 1, lo = 0.4): Track => ({
  part, period, keys: [{ t: 0, alpha: lo }, { t: 0.5, alpha: 1 }, { t: 1, alpha: lo }],
});
/** Keeps a part out of sight (a muzzle flash outside attacks). */
export const hide = (part: string): Track => ({ part, period: 1, keys: [{ t: 0, alpha: 0 }, { t: 1, alpha: 0 }] });
/** A flash that pops at the start of every shot. */
export const flash = (part: string, period: number): Track => ({
  part, period, keys: [{ t: 0, alpha: 1, scale: 1.2 }, { t: 0.18, alpha: 0, scale: 0.7 }, { t: 1, alpha: 0 }],
});
/** Opens a head's eyelids, shutting them for a moment every `period` seconds. */
export const blink = (head = 'head', period = 3.4): Track => ({
  part: `${head}-lids`, period, keys: [{ t: 0, alpha: 0 }, { t: 0.9, alpha: 0 }, { t: 0.93, alpha: 1 }, { t: 0.97, alpha: 1 }, { t: 1, alpha: 0 }],
});
/** Puffs rising and fading, out of step. */
const clamp = (v: number): number => Math.max(-0.5, Math.min(0.5, v));
export const steam = (count: number, period = 1.6, drift: readonly [number, number] = [-0.5, -0.3], prefix = 'steam'): Track[] =>
  Array.from({ length: count }, (_, i): Track => ({
    part: `${prefix}${i}`, period: period * (1 + i * 0.17),
    keys: [{ t: 0, dx: 0, dy: 0, scale: 0.4, alpha: 0.9 }, { t: 1, dx: clamp(drift[0]), dy: clamp(drift[1]), scale: 1.7, alpha: 0 }],
  }));
/** A part that tips over and fades: a generic death. */
export const topple = (part: string, period = 0.6, deg = 50, dx = 0.2): Track => ({
  part, period, keys: [{ t: 0, rotate: 0, dx: 0, alpha: 1, scale: 1 }, { t: 1, rotate: deg, dx, alpha: 0, scale: 0.8 }],
});
export const fade = (part: string, period = 0.6): Track => ({ part, period, keys: [{ t: 0, alpha: 1, scale: 1 }, { t: 1, alpha: 0, scale: 0.6 }] });

/** A mobile bear's usual loops: breathing, blinking, waddling paws. Pass extra tracks per clip. */
export function bearAnim(o: { idle?: Track[]; move?: Track[]; attack?: Track[]; death?: Track[]; hidden?: string[]; gait?: number }): {
  idle: Track[]; move: Track[]; attack: Track[]; death: Track[];
} {
  const hidden = (o.hidden ?? []).map(hide);
  const gait = o.gait ?? 0.45;
  return {
    idle: [breathe('body', 2.2), blink('head', 3.4), ...hidden, ...(o.idle ?? [])],
    move: [...walk(gait), waddle('body', gait, 4), blink('head', 3.4), ...hidden, ...(o.move ?? [])],
    attack: [breathe('body', 1.2, 0.03), blink('head', 5), ...(o.attack ?? [])],
    death: [topple('body', 0.7, 35), topple('head', 0.7, -25, 0.3), topple('head-lids', 0.7, -25, 0.3), fade('paw-l'), fade('paw-r'), ...(o.death ?? [])],
  };
}

// --- sounds (tiny synth recipes) -------------------------------------------------
export const S = {
  rifle: [
    { wave: 'noise', duration: 0.08, gain: 0.5, filter: { type: 'highpass', freq: 1800 } },
    { wave: 'square', freq: [900, 300], duration: 0.05, gain: 0.2 },
  ],
  torch: [{ wave: 'noise', duration: 0.25, gain: 0.3, filter: { type: 'bandpass', freq: 2500 } }],
  cannon: [
    { wave: 'noise', duration: 0.35, gain: 0.7, filter: { type: 'lowpass', freq: 600 } },
    { wave: 'sine', freq: [120, 40], duration: 0.35, gain: 0.6 },
  ],
  boulder: [
    { wave: 'noise', duration: 0.6, gain: 0.8, filter: { type: 'lowpass', freq: 400 } },
    { wave: 'sine', freq: [90, 30], duration: 0.6, gain: 0.7 },
    { wave: 'noise', duration: 0.4, delay: 0.45, gain: 0.5, filter: { type: 'lowpass', freq: 900 } },
  ],
  flame: [
    { wave: 'noise', duration: 0.5, attack: 0.05, gain: 0.5, filter: { type: 'bandpass', freq: 700 } },
    { wave: 'saw', freq: [80, 60], duration: 0.5, gain: 0.15 },
  ],
  sap: [
    { wave: 'sine', freq: [300, 900], duration: 0.12, gain: 0.4 },
    { wave: 'noise', duration: 0.1, delay: 0.1, gain: 0.3, filter: { type: 'lowpass', freq: 1200 } },
  ],
  rockets: [
    { wave: 'noise', duration: 0.4, attack: 0.05, gain: 0.4, filter: { type: 'bandpass', freq: 1500 } },
    { wave: 'saw', freq: [400, 1200], duration: 0.3, gain: 0.15 },
  ],
  guns: [
    { wave: 'square', freq: [600, 200], duration: 0.04, gain: 0.25 },
    { wave: 'square', freq: [600, 200], duration: 0.04, delay: 0.08, gain: 0.25 },
    { wave: 'square', freq: [600, 200], duration: 0.04, delay: 0.16, gain: 0.25 },
  ],
  heal: [
    { wave: 'sine', freq: 660, duration: 0.15, gain: 0.3 },
    { wave: 'sine', freq: 880, duration: 0.2, delay: 0.12, gain: 0.3 },
  ],
  growl: [
    { wave: 'saw', freq: [140, 70], duration: 0.7, attack: 0.05, gain: 0.4, filter: { type: 'lowpass', freq: 500 } },
    { wave: 'noise', duration: 0.6, gain: 0.2, filter: { type: 'lowpass', freq: 300 } },
  ],
  roar: [
    { wave: 'saw', freq: [110, 180], duration: 0.4, attack: 0.05, gain: 0.5, filter: { type: 'lowpass', freq: 700 } },
    { wave: 'saw', freq: [180, 60], duration: 0.7, delay: 0.35, gain: 0.5, filter: { type: 'lowpass', freq: 600 } },
    { wave: 'noise', duration: 0.9, gain: 0.25, filter: { type: 'lowpass', freq: 400 } },
  ],
  crash: [
    { wave: 'noise', duration: 0.9, gain: 0.7, filter: { type: 'lowpass', freq: 1500 } },
    { wave: 'square', freq: [300, 40], duration: 0.8, gain: 0.25 },
  ],
  whistle: [
    { wave: 'sine', freq: [1200, 1600], duration: 0.15, gain: 0.25 },
    { wave: 'sine', freq: [1600, 1200], duration: 0.15, delay: 0.17, gain: 0.25 },
  ],
  horn: [
    { wave: 'saw', freq: 196, duration: 0.6, attack: 0.05, gain: 0.3, filter: { type: 'lowpass', freq: 1200 } },
    { wave: 'saw', freq: 247, duration: 0.6, attack: 0.05, gain: 0.25, filter: { type: 'lowpass', freq: 1200 } },
  ],
  steam: [
    { wave: 'noise', duration: 0.5, attack: 0.1, gain: 0.35, filter: { type: 'highpass', freq: 3000 } },
    { wave: 'triangle', freq: 220, duration: 0.3, gain: 0.2 },
  ],
  dig: [
    { wave: 'noise', duration: 0.15, gain: 0.4, filter: { type: 'lowpass', freq: 800 } },
    { wave: 'noise', duration: 0.15, delay: 0.25, gain: 0.4, filter: { type: 'lowpass', freq: 800 } },
    { wave: 'noise', duration: 0.15, delay: 0.5, gain: 0.4, filter: { type: 'lowpass', freq: 800 } },
  ],
  clank: [
    { wave: 'triangle', freq: [520, 480], duration: 0.2, gain: 0.3 },
    { wave: 'triangle', freq: [780, 700], duration: 0.15, delay: 0.1, gain: 0.25 },
  ],
  chop: [
    { wave: 'noise', duration: 0.06, gain: 0.6, filter: { type: 'bandpass', freq: 1400 } },
    { wave: 'triangle', freq: [260, 120], duration: 0.18, gain: 0.35 },
  ],
  timber: [
    { wave: 'noise', duration: 0.5, attack: 0.2, gain: 0.35, filter: { type: 'bandpass', freq: 500 } },
    { wave: 'noise', duration: 0.7, delay: 0.55, gain: 0.8, filter: { type: 'lowpass', freq: 500 } },
    { wave: 'sine', freq: [80, 30], duration: 0.6, delay: 0.55, gain: 0.6 },
  ],
  buzz: [
    { wave: 'saw', freq: [210, 230], duration: 0.6, attack: 0.1, gain: 0.18, filter: { type: 'bandpass', freq: 900 } },
    { wave: 'saw', freq: [225, 205], duration: 0.6, attack: 0.1, gain: 0.14, filter: { type: 'bandpass', freq: 1100 } },
  ],
  aurora: [
    { wave: 'sine', freq: [440, 880], duration: 1.2, attack: 0.4, gain: 0.25 },
    { wave: 'triangle', freq: [660, 1320], duration: 1.2, attack: 0.4, gain: 0.15 },
  ],
} satisfies Record<string, Sound>;

/** Wood-plank fill for floors and walls, light at the top. */
export const planks = (x: number, y: number, w: number, h: number): Paint => linearGradient([x, y], [x + w * 0.3, y + h], [C.plank, C.wood]);
