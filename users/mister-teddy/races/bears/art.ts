// Bears art kit. Everything is drawn at a 3/4 angle (view: 'side'): facing right, feet on the
// ground near y = 0.78, light from the top left. The engine mirrors a sprite to face left.
// Tracks turn and scale a part about its own bounding-box centre, so each moving piece is its own part.
import { linearGradient, radialGradient, type Paint, type PaintColor, type Shape, type SideSprite, type Sound, type Track } from '@slopwar/api';

export const C = {
  nose: '#1a1110',
  ink: '#24170f',
  muzzle: '#f0d3a8',
  muzzleDark: '#c9a174',
  pink: '#e89a9a',
  steel: '#c3ccd6',
  darkSteel: '#5b636e',
  iron: '#363c45',
  brass: '#f0c64e',
  darkBrass: '#a67c1e',
  copper: '#e08a52',
  darkCopper: '#8a4a22',
  wood: '#c08a55',
  darkWood: '#6d4526',
  plank: '#dcae74',
  stone: '#b4ada2',
  darkStone: '#6f685f',
  honey: '#ffc23a',
  canvas: '#f1e6c8',
  darkCanvas: '#b9a97f',
  fire: '#ff7a1a',
  flame: '#ffe66d',
  glass: '#a8e4f5',
  spirit: '#8ff5e0',
  bolt: '#bfe8ff',
  moss: '#6a9a3a',
  leaf: '#4f9a3a',
  dirt: '#8a5a32',
  night: '#2b2f45',
  white: '#ffffff',
} as const;

/** Fur: a light and a dark tone. */
export type Fur = readonly [PaintColor, PaintColor];
export const FUR = {
  brown: ['#c88a56', '#76462a'],
  black: ['#6e6058', '#2a2320'],
  sun: ['#a8703f', '#4e2f1a'],
  grizzly: ['#e2ab6c', '#8a5830'],
  kodiak: ['#b4733f', '#5c361b'],
  elder: ['#c2ae94', '#5e5044'],
  steel: ['#d6dde6', '#58606b'],
  team: ['team-light', 'team-dark'],
  wood: ['#dcae74', '#7a4e2a'],
  copper: ['#f0a070', '#8a4a22'],
  brass: ['#f6d878', '#a67c1e'],
  iron: ['#79818c', '#2c3138'],
  canvas: ['#fbf3dc', '#b9a97f'],
  night: ['#525a7a', '#1c1f30'],
} as const satisfies Record<string, Fur>;

const r2 = (v: number): number => Math.round(v * 1000) / 1000;
export const pt = (x: number, y: number): [number, number] => [r2(x), r2(y)];
const w = (v: number): number => Math.max(0.01, r2(v));

/** Top-left lit round fill for fur, metal or anything round. */
export const shade = (x: number, y: number, r: number, [hi, lo]: Fur): Paint =>
  radialGradient(r2(x - r * 0.35), r2(y - r * 0.4), w(r * 1.4), [hi, lo]);
/** Light top, dark bottom: walls, hulls, cloth. */
export const vertical = (y0: number, y1: number, [hi, lo]: Fur): Paint => linearGradient([0, r2(y0)], [0, r2(y1)], [hi, lo]);

/** A sprite seen at a 3/4 angle. */
export const side = (s: Omit<SideSprite, 'view'>): SideSprite => ({ view: 'side', ...s });

// --- heads -------------------------------------------------------------------------

export type Hat = 'none' | 'hardhat' | 'goggles' | 'headdress' | 'hood' | 'bandana' | 'beanie' | 'nurse' | 'cap';

/**
 * A bear's head turned to the right at 3/4: far ear, head, near ear, snout, nose, far and near eye.
 * `s` = 1 is a head of radius ~0.34. Its eyelids (`${part}-lids`) are shut unless a `blink` track opens
 * them, so every looping clip needs one; a dying bear closes its eyes.
 */
export function head(x: number, y: number, s: number, fur: Fur, hat: Hat = 'none', part = 'head'): Shape[] {
  const X = (v: number) => r2(x + v * s);
  const Y = (v: number) => r2(y + v * s);
  const S = (v: number) => w(v * s);
  const P = (a: number, b: number) => pt(x + a * s, y + b * s);
  const out: Shape[] = [];
  const ears = hat !== 'hood' && hat !== 'beanie';
  if (hat === 'hood') {
    out.push({ part, shape: 'curve', start: P(0.22, -0.34), closed: true, fill: shade(X(-0.1), Y(-0.1), S(0.5), FUR.night), stroke: C.ink, width: S(0.025),
      segments: [{ cp1: P(-0.3, -0.66), cp2: P(-0.66, -0.1), to: P(-0.46, 0.42) }, { cp1: P(-0.1, 0.34), cp2: P(0.2, 0.2), to: P(0.22, -0.34) }] });
  }
  if (ears) out.push({ part, shape: 'circle', x: X(-0.17), y: Y(-0.27), r: S(0.11), fill: fur[1], stroke: C.ink, width: S(0.02) });
  out.push(
    { part, shape: 'ellipse', x: X(0), y: Y(0), rx: S(0.34), ry: S(0.31), fill: shade(X(0), Y(0), S(0.34), fur), stroke: C.ink, width: S(0.025) },
    { part, shape: 'curve', start: P(-0.3, 0.12), segments: [{ cp1: P(-0.24, 0.3), to: P(-0.06, 0.3) }], stroke: fur[1], width: S(0.04) },
  );
  if (ears) {
    out.push(
      { part, shape: 'circle', x: X(0.02), y: Y(-0.29), r: S(0.12), fill: shade(X(0.02), Y(-0.29), S(0.12), fur), stroke: C.ink, width: S(0.02) },
      { part, shape: 'circle', x: X(0.03), y: Y(-0.28), r: S(0.06), fill: C.pink },
    );
  }
  out.push(
    { part, shape: 'ellipse', x: X(0.28), y: Y(0.08), rx: S(0.2), ry: S(0.14), fill: shade(X(0.28), Y(0.08), S(0.2), [C.muzzle, C.muzzleDark]), stroke: C.ink, width: S(0.018) },
    { part, shape: 'ellipse', x: X(0.45), y: Y(0.02), rx: S(0.075), ry: S(0.06), fill: C.nose },
    { part, shape: 'circle', x: X(0.43), y: Y(0), r: S(0.02), fill: '#ffffffb0' },
    { part, shape: 'curve', start: P(0.43, 0.12), segments: [{ cp1: P(0.38, 0.18), to: P(0.3, 0.16) }], stroke: C.ink, width: S(0.02) },
    { part, shape: 'circle', x: X(0.31), y: Y(-0.09), r: S(0.03), fill: C.nose },
    { part, shape: 'ellipse', x: X(0.13), y: Y(-0.07), rx: S(0.058), ry: S(0.068), fill: C.white, stroke: C.ink, width: S(0.014) },
    { part, shape: 'circle', x: X(0.15), y: Y(-0.065), r: S(0.04), fill: C.nose },
    { part, shape: 'circle', x: X(0.14), y: Y(-0.085), r: S(0.014), fill: C.white },
  );
  out.push(...hatShapes(P, X, Y, S, hat, part));
  out.push({ part: `${part}-lids`, shape: 'ellipse', x: X(0.13), y: Y(-0.07), rx: S(0.07), ry: S(0.078), fill: fur[1], stroke: C.ink, width: S(0.014) });
  return out;
}

function hatShapes(P: (a: number, b: number) => [number, number], X: (v: number) => number, Y: (v: number) => number, S: (v: number) => number, hat: Hat, part: string): Shape[] {
  switch (hat) {
    case 'hardhat':
      return [
        { part, shape: 'curve', start: P(-0.36, -0.13), closed: true, fill: shade(X(-0.05), Y(-0.32), S(0.36), ['#ffe066', '#d49b12']), stroke: C.ink, width: S(0.022),
          segments: [{ cp1: P(-0.36, -0.54), cp2: P(0.26, -0.54), to: P(0.28, -0.15) }, { cp1: P(0.1, -0.09), cp2: P(-0.2, -0.09), to: P(-0.36, -0.13) }] },
        { part, shape: 'rect', x: X(-0.42), y: Y(-0.17), w: S(0.82), h: S(0.07), round: 0.5, fill: 'team', stroke: C.ink, width: S(0.015) },
        { part, shape: 'line', from: P(-0.04, -0.45), to: P(-0.04, -0.18), stroke: '#ffffff70', width: S(0.05) },
      ];
    case 'goggles':
      return [
        { part, shape: 'curve', start: P(-0.33, -0.1), segments: [{ cp1: P(-0.1, -0.3), to: P(0.3, -0.2) }], stroke: C.darkWood, width: S(0.06) },
        { part, shape: 'circle', x: X(-0.1), y: Y(-0.3), r: S(0.07), fill: C.glass, stroke: C.darkBrass, width: S(0.03) },
        { part, shape: 'circle', x: X(0.08), y: Y(-0.27), r: S(0.085), fill: C.glass, stroke: C.darkBrass, width: S(0.035) },
      ];
    case 'headdress':
      return [
        ...[-0.34, -0.2, -0.06, 0.08].map((dx, i): Shape => ({
          part, shape: 'curve', start: P(dx, -0.26), closed: true, fill: i % 2 ? 'team' : C.canvas, stroke: C.ink, width: S(0.015),
          segments: [{ cp1: P(dx - 0.16, -0.52 - i * 0.03), to: P(dx - 0.08, -0.74 - (i % 2) * 0.06) }, { cp1: P(dx + 0.06, -0.5), to: P(dx, -0.26) }],
        })),
        { part, shape: 'rect', x: X(-0.36), y: Y(-0.26), w: S(0.62), h: S(0.09), round: 0.5, fill: C.darkWood, stroke: C.ink, width: S(0.015) },
        { part, shape: 'circle', x: X(0.18), y: Y(-0.22), r: S(0.045), fill: C.spirit, stroke: C.ink, width: S(0.01) },
      ];
    case 'bandana':
      return [
        { part, shape: 'curve', start: P(-0.33, -0.06), closed: true, fill: 'team', stroke: C.ink, width: S(0.015),
          segments: [{ cp1: P(-0.25, -0.38), cp2: P(0.2, -0.38), to: P(0.27, -0.16) }, { cp1: P(0, -0.21), to: P(-0.33, -0.06) }] },
        { part: `${part}-tails`, shape: 'poly', points: [P(-0.3, -0.12), P(-0.64, -0.22), P(-0.56, -0.08), P(-0.68, 0.02), P(-0.32, -0.02)], fill: 'team-dark', stroke: C.ink, width: S(0.015) },
      ];
    case 'beanie':
      return [
        { part, shape: 'curve', start: P(-0.36, -0.08), closed: true, fill: shade(X(-0.05), Y(-0.3), S(0.4), FUR.team), stroke: C.ink, width: S(0.022),
          segments: [{ cp1: P(-0.4, -0.52), cp2: P(0.24, -0.54), to: P(0.3, -0.14) }, { cp1: P(0.1, -0.12), cp2: P(-0.2, -0.06), to: P(-0.36, -0.08) }] },
        { part, shape: 'rect', x: X(-0.38), y: Y(-0.16), w: S(0.7), h: S(0.1), round: 0.4, fill: 'team-dark', stroke: C.ink, width: S(0.015) },
        { part, shape: 'circle', x: X(-0.08), y: Y(-0.5), r: S(0.08), fill: C.canvas, stroke: C.ink, width: S(0.015) },
      ];
    case 'nurse':
      return [
        { part, shape: 'rect', x: X(-0.24), y: Y(-0.46), w: S(0.38), h: S(0.18), round: 0.3, fill: C.white, stroke: C.ink, width: S(0.015) },
        { part, shape: 'circle', x: X(-0.05), y: Y(-0.37), r: S(0.06), fill: C.honey, stroke: C.darkBrass, width: S(0.015) },
      ];
    case 'cap':
      return [
        { part, shape: 'curve', start: P(-0.32, -0.14), closed: true, fill: 'team', stroke: C.ink, width: S(0.02),
          segments: [{ cp1: P(-0.3, -0.46), cp2: P(0.18, -0.46), to: P(0.22, -0.18) }, { cp1: P(0, -0.14), to: P(-0.32, -0.14) }] },
        { part, shape: 'ellipse', x: X(0.3), y: Y(-0.18), rx: S(0.16), ry: S(0.04), fill: 'team-dark', stroke: C.ink, width: S(0.015) },
      ];
    default:
      return [];
  }
}

// --- bodies ------------------------------------------------------------------------

/** One leg with a paw and claws; `dark` for the far side. */
function leg(x: number, y: number, lw: number, lh: number, fur: Fur, part: string, dark = false): Shape[] {
  const fill = dark ? fur[1] : shade(x + lw / 2, y + lh / 2, Math.max(lw, lh) / 2, fur);
  const py = y + lh;
  return [
    { part, shape: 'rect', x: r2(x), y: r2(y), w: w(lw), h: w(lh), round: 0.45, fill, stroke: C.ink, width: 0.025 },
    { part, shape: 'ellipse', x: r2(x + lw * 0.58), y: r2(py - 0.02), rx: w(lw * 0.68), ry: w(lw * 0.3), fill: dark ? fur[1] : fur[0], stroke: C.ink, width: 0.022 },
    ...(dark ? [] : [0, 1, 2].map((i): Shape => ({ part, shape: 'line', from: pt(x + lw * (0.85 + i * 0.16), py - 0.06), to: pt(x + lw * (1.05 + i * 0.16), py + 0.01), stroke: '#f4ead8', width: 0.025 }))),
  ];
}

export interface QuadBear {
  fur: Fur;
  /** Overall size (default 1). */
  s?: number;
  /** Shapes on the back (moss, a saddle), drawn over the body. */
  back?: Shape[];
  /** Shapes over the head. */
  face?: Shape[];
}

/**
 * A bear on all fours, facing right: rump, shoulder hump, lowered head, four clawed legs.
 * Parts: `legs-a` (near front + far back) and `legs-b` (far front + near back) for a diagonal trot,
 * `body`, `head`, `head-lids`, `tail`.
 */
export function quadBear(o: QuadBear): Shape[] {
  const s = o.s ?? 1;
  const P = (x: number, y: number) => pt(x * s, y * s);
  const L = (x: number, y: number, lw: number, lh: number, part: string, dark?: boolean) => leg(x * s, y * s, lw * s, lh * s, o.fur, part, dark);
  return [
    ...L(0.22, 0.02, 0.26, 0.7, 'legs-b', true),
    ...L(-0.8, -0.02, 0.3, 0.74, 'legs-a', true),
    { part: 'tail', shape: 'circle', x: r2(-1.02 * s), y: r2(-0.14 * s), r: w(0.1 * s), fill: o.fur[1], stroke: C.ink, width: 0.02 },
    {
      part: 'body', shape: 'curve', start: P(-0.62, 0.36), closed: true, fill: shade(-0.15 * s, -0.25 * s, 0.95 * s, o.fur), stroke: C.ink, width: 0.03,
      segments: [
        { cp1: P(-1.04, 0.4), cp2: P(-1.12, -0.18), to: P(-0.82, -0.44) },
        { cp1: P(-0.55, -0.68), cp2: P(-0.08, -0.62), to: P(0.16, -0.74) },
        { cp1: P(0.42, -0.86), cp2: P(0.66, -0.6), to: P(0.7, -0.3) },
        { cp1: P(0.74, 0.02), cp2: P(0.62, 0.32), to: P(0.42, 0.4) },
        { cp1: P(0.1, 0.5), cp2: P(-0.3, 0.48), to: P(-0.62, 0.36) },
      ],
    },
    { part: 'body', shape: 'curve', start: P(-0.84, -0.36), segments: [{ cp1: P(-0.4, -0.62), cp2: P(0, -0.56), to: P(0.2, -0.66) }, { cp1: P(0.42, -0.76), to: P(0.58, -0.5) }], stroke: '#ffffff40', width: w(0.1 * s) },
    ...[[-0.5, 0.05], [-0.1, 0.12], [0.3, 0.02]].map(([x, y]): Shape => ({ part: 'body', shape: 'curve', start: P(x!, y!), segments: [{ cp1: P(x! + 0.06, y! + 0.1), to: P(x! + 0.02, y! + 0.18) }], stroke: o.fur[1], width: w(0.035 * s) })),
    ...(o.back ?? []),
    ...L(-0.68, 0.08, 0.32, 0.66, 'legs-b'),
    ...L(0.3, 0.1, 0.3, 0.64, 'legs-a'),
    ...head(0.86 * s, -0.22 * s, 1.02 * s, o.fur),
    ...(o.face ?? []),
  ];
}

export type Pose = 'down' | 'forward' | 'up';

/** Where `standBear` puts a paw for a pose, so held things line up. */
export function paw(pose: Pose, s = 1, far = false): [number, number] {
  const x = (far ? 0.0 : 0.1) * s;
  const y = (far ? -0.28 : -0.3) * s;
  return pose === 'down' ? pt(x + 0.06 * s, y + 0.46 * s) : pose === 'forward' ? pt(x + 0.46 * s, y + 0.14 * s) : pt(x + 0.1 * s, y - 0.5 * s);
}

function arm(s: number, fur: Fur, pose: Pose, part: string, far: boolean): Shape[] {
  const x = (far ? 0.0 : 0.1) * s;
  const y = (far ? -0.28 : -0.3) * s;
  const [ex, ey] = paw(pose, s, far);
  return [
    { part, shape: 'line', from: pt(x, y), to: pt(ex, ey), stroke: C.ink, width: w(0.24 * s) },
    { part, shape: 'line', from: pt(x, y), to: pt(ex, ey), stroke: far ? fur[1] : fur[0], width: w(0.19 * s) },
    { part, shape: 'circle', x: ex, y: ey, r: w(0.12 * s), fill: far ? fur[1] : shade(ex, ey, 0.12 * s, fur), stroke: C.ink, width: 0.02 },
  ];
}

export interface StandBear {
  fur: Fur;
  hat?: Hat;
  s?: number;
  /** Clothes and gear on the torso (drawn over the body, under the near leg). */
  outfit?: Shape[];
  /** Held in the near paw; moves with `arm`. */
  hold?: Shape[];
  /** Held in the far paw; moves with `arm-f`. */
  holdFar?: Shape[];
  arm?: Pose;
  farArm?: Pose;
  /** Behind the bear (a backpack, a cape, a quiver). */
  behind?: Shape[];
  /** Over the head (a visor, warpaint), keeping their own part names. */
  face?: Shape[];
}

/**
 * An upright bear facing right. Parts: `leg-f`, `leg-n`, `arm-f`, `arm` (with what they hold), `body`
 * (torso and outfit), `head`, `head-lids`.
 */
export function standBear(o: StandBear): Shape[] {
  const s = o.s ?? 1;
  const P = (x: number, y: number) => pt(x * s, y * s);
  return [
    ...(o.behind ?? []),
    ...leg(0.0, 0.26 * s, 0.24 * s, 0.5 * s, o.fur, 'leg-f', true),
    ...arm(s, o.fur, o.farArm ?? 'down', 'arm-f', true),
    ...(o.holdFar ?? []).map((sh): Shape => ({ ...sh, part: 'arm-f' })),
    {
      part: 'body', shape: 'curve', start: P(0.02, -0.5), closed: true, fill: shade(0, -0.1 * s, 0.6 * s, o.fur), stroke: C.ink, width: 0.03,
      segments: [
        { cp1: P(0.42, -0.52), cp2: P(0.5, 0.08), to: P(0.4, 0.38) },
        { cp1: P(0.3, 0.6), cp2: P(-0.36, 0.6), to: P(-0.42, 0.34) },
        { cp1: P(-0.5, 0.04), cp2: P(-0.38, -0.5), to: P(0.02, -0.5) },
      ],
    },
    { part: 'body', shape: 'ellipse', x: r2(0.14 * s), y: r2(0.1 * s), rx: w(0.22 * s), ry: w(0.3 * s), fill: '#ffffff26' },
    ...(o.outfit ?? []).map((sh): Shape => ({ ...sh, part: sh.part ?? 'body' })),
    ...leg(-0.3 * s, 0.28 * s, 0.26 * s, 0.48 * s, o.fur, 'leg-n'),
    ...head(0.17 * s, -0.78 * s, 0.95 * s, o.fur, o.hat ?? 'none'),
    ...(o.face ?? []),
    ...arm(s, o.fur, o.arm ?? 'down', 'arm', false),
    ...(o.hold ?? []).map((sh): Shape => ({ ...sh, part: 'arm' })),
  ];
}

// --- machines & effects -------------------------------------------------------------

/** A spoked wheel; give each wheel its own part so `spin` turns it about its own hub. */
export function wheel(x: number, y: number, r: number, part: string, tire: PaintColor = '#2b2622'): Shape[] {
  return [
    { part, shape: 'circle', x: r2(x), y: r2(y), r: w(r), fill: tire, stroke: C.ink, width: 0.03 },
    { part, shape: 'circle', x: r2(x), y: r2(y), r: w(r * 0.7), fill: shade(x, y, r * 0.7, FUR.steel), stroke: C.ink, width: 0.02 },
    ...[0, 60, 120].map((d): Shape => {
      const a = (d * Math.PI) / 180;
      return { part, shape: 'line', from: pt(x - Math.cos(a) * r * 0.66, y - Math.sin(a) * r * 0.66), to: pt(x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66), stroke: C.darkSteel, width: w(r * 0.12) };
    }),
    { part, shape: 'circle', x: r2(x), y: r2(y), r: w(r * 0.22), fill: shade(x, y, r * 0.22, FUR.brass), stroke: C.ink, width: 0.015 },
  ];
}

export const rivets = (pts: readonly (readonly [number, number])[], r = 0.03, part?: string): Shape[] =>
  pts.map(([x, y]): Shape => ({ ...(part ? { part } : {}), shape: 'circle', x: r2(x), y: r2(y), r: w(r), fill: C.brass, stroke: C.darkBrass, width: w(r * 0.4) }));

/** A cog with up to 6 teeth, for `spin`. */
export function gear(x: number, y: number, r: number, teeth: number, part: string, fill: Paint = shade(x, y, r, FUR.brass)): Shape[] {
  const n = Math.min(teeth, 6) * 4;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = i % 4 < 2 ? r : r * 0.78;
    pts.push(pt(x + Math.cos(a) * rr, y + Math.sin(a) * rr));
  }
  return [
    { part, shape: 'poly', points: pts, fill, stroke: C.ink, width: w(r * 0.07) },
    { part, shape: 'circle', x: r2(x), y: r2(y), r: w(r * 0.3), fill: C.iron, stroke: C.ink, width: w(r * 0.05) },
  ];
}

/** A soft glow that fades to nothing. */
export const glow = (x: number, y: number, r: number, color: Color6, part: string): Shape =>
  ({ part, shape: 'circle', x: r2(x), y: r2(y), r: w(r), fill: radialGradient(r2(x), r2(y), w(r), [`${color}cc`, `${color}00`]) });
type Color6 = `#${string}`;

/** A jet of flame pointing right from (x, y), `len` long: hide it outside the attack clip. */
export function flameJet(x: number, y: number, len: number, part = 'flame'): Shape[] {
  const h = len * 0.32;
  return [
    { part, shape: 'curve', start: pt(x, y - h * 0.3), closed: true, fill: linearGradient(pt(x, y), pt(x + len, y), [C.fire, '#ff3d0a00']),
      segments: [{ cp1: pt(x + len * 0.5, y - h * 1.3), to: pt(x + len, y - h * 0.2) }, { cp1: pt(x + len * 0.6, y + h * 1.4), to: pt(x, y + h * 0.3) }] },
    { part, shape: 'curve', start: pt(x, y - h * 0.15), closed: true, fill: linearGradient(pt(x, y), pt(x + len * 0.7, y), [C.flame, '#ffe66d00']),
      segments: [{ cp1: pt(x + len * 0.35, y - h * 0.6), to: pt(x + len * 0.7, y) }, { cp1: pt(x + len * 0.35, y + h * 0.6), to: pt(x, y + h * 0.15) }] },
  ];
}

/** A muzzle flash pointing right. */
export function burst(x: number, y: number, s: number, part = 'flash'): Shape[] {
  const star: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const r = (i % 2 ? 0.1 : 0.24) * s * (Math.cos(a) > 0 ? 1.3 : 0.7);
    star.push(pt(x + Math.cos(a) * r, y + Math.sin(a) * r));
  }
  return [
    { part, shape: 'poly', points: star, fill: C.fire },
    { part, shape: 'circle', x: r2(x), y: r2(y), r: w(0.09 * s), fill: C.flame },
  ];
}

/** A jagged lightning bolt from (x0, y0) to (x1, y1). */
export function bolt(x0: number, y0: number, x1: number, y1: number, part: string, color: Color6 = C.bolt): Shape[] {
  const pts: [number, number][] = [];
  const n = 5;
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const j = i === 0 || i === n ? 0 : i % 2 ? 0.08 : -0.08;
    pts.push(pt(x0 + (x1 - x0) * f + j, y0 + (y1 - y0) * f - j));
  }
  return [
    glow(x1, y1, 0.24, color, part),
    { part, shape: 'poly', points: [...pts, ...pts.slice(1, -1).reverse().map(([x, y]) => pt(x + 0.03, y + 0.035))], fill: color, stroke: C.white, width: 0.02 },
  ];
}

/** Steam puffs `${prefix}0..n` at a stack's mouth, for `steam`. */
export const puffs = (x: number, y: number, n: number, prefix = 'steam', r = 0.12): Shape[] =>
  Array.from({ length: n }, (_, i): Shape => ({ part: `${prefix}${i}`, shape: 'circle', x: r2(x), y: r2(y), r: w(r * (1 - i * 0.12)), fill: '#f6f2ead8' }));

/** A propeller seen from the side: a blur disc and a hub. `whirl` it. */
export const propeller = (x: number, y: number, len: number, part: string): Shape[] => [
  { part, shape: 'ellipse', x: r2(x), y: r2(y), rx: w(0.06), ry: w(len), fill: '#3a302a80' },
  { part, shape: 'circle', x: r2(x), y: r2(y), r: 0.055, fill: C.brass, stroke: C.ink, width: 0.015 },
];

/** A team pennant on a pole; `sway` the `${part}` to wave it. */
export const pennant = (x: number, y: number, h: number, part = 'flag'): Shape[] => [
  { shape: 'line', from: pt(x, y), to: pt(x, y - h), stroke: C.darkWood, width: 0.035 },
  { part, shape: 'poly', points: [pt(x, y - h), pt(x + h * 0.55, y - h * 0.86), pt(x, y - h * 0.7)], fill: 'team', stroke: C.ink, width: 0.015 },
];

// --- animation tracks ---------------------------------------------------------------

const clamp = (v: number): number => Math.max(-0.5, Math.min(0.5, v));

export const bob = (part: string, period = 1, dy = 0.03): Track => ({
  part, period, keys: [{ t: 0, dy: 0 }, { t: 0.5, dy: clamp(dy) }, { t: 1, dy: 0 }],
});
export const drift = (part: string, period = 1, dx = 0.03): Track => ({
  part, period, keys: [{ t: 0, dx: 0 }, { t: 0.5, dx: clamp(dx) }, { t: 1, dx: 0 }],
});
export const breathe = (part: string, period = 2.4, amount = 0.025): Track => ({
  part, period, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1 + amount }, { t: 1, scale: 1 }],
});
export const sway = (part: string, period = 2, deg = 6): Track => ({
  part, period, keys: [{ t: 0, rotate: -deg }, { t: 0.5, rotate: deg }, { t: 1, rotate: -deg }],
});
/** Full turns, clockwise: a wheel rolling right. */
export const spin = (part: string, period = 0.4): Track => ({
  part, period: Math.max(0.1, period), keys: [{ t: 0, rotate: 0 }, { t: 1, rotate: 360 }],
});
/** A propeller blur flickering. */
export const whirl = (part: string, period = 0.12): Track => ({
  part, period: Math.max(0.1, period), keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 0.75 }, { t: 1, scale: 1 }],
});
/** Wings beating: squash and stretch vertically. */
export const flap = (part: string, period = 0.3): Track => ({
  part, period, keys: [{ t: 0, dy: 0, scale: 1 }, { t: 0.5, dy: 0.12, scale: 0.7 }, { t: 1, dy: 0, scale: 1 }],
});
export const pulse = (part: string, period = 1, lo = 0.4): Track => ({
  part, period, keys: [{ t: 0, alpha: lo }, { t: 0.5, alpha: 1 }, { t: 1, alpha: lo }],
});
export const throb = (part: string, period = 1, big = 1.2): Track => ({
  part, period, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: big }, { t: 1, scale: 1 }],
});
export const recoil = (part: string, period = 0.5, kick = 0.12): Track => ({
  part, period, keys: [{ t: 0, dx: 0 }, { t: 0.12, dx: clamp(-kick) }, { t: 1, dx: 0 }],
});
export const lunge = (part: string, period = 0.6, reach = 0.15): Track => ({
  part, period, keys: [{ t: 0, dx: 0 }, { t: 0.3, dx: clamp(reach) }, { t: 1, dx: 0 }],
});
/** Wind up, strike forward fast, settle. */
export const strike = (part: string, period = 0.8, back = -40, fwd = 50): Track => ({
  part, period, keys: [{ t: 0, rotate: 0 }, { t: 0.35, rotate: back }, { t: 0.5, rotate: fwd }, { t: 1, rotate: 0 }],
});
/** Hidden for the whole clip (a muzzle flash outside the attack clip). */
export const hide = (part: string): Track => ({ part, period: 1, keys: [{ t: 0, alpha: 0 }, { t: 1, alpha: 0 }] });
/** A flash at the start of every period. */
export const flash = (part: string, period: number): Track => ({
  part, period, keys: [{ t: 0, alpha: 1, scale: 1.1 }, { t: 0.2, alpha: 0, scale: 0.8 }, { t: 1, alpha: 0 }],
});
/** Flickers on and off quickly (flames). */
export const flicker = (part: string, period = 0.2): Track => ({
  part, period, keys: [{ t: 0, alpha: 1, scale: 1 }, { t: 0.5, alpha: 0.75, scale: 0.9 }, { t: 1, alpha: 1, scale: 1 }],
});
/** Opens a head's eyelids, shutting them for a moment every `period` seconds. */
export const blink = (headPart = 'head', period = 3.4): Track => ({
  part: `${headPart}-lids`, period, keys: [{ t: 0, alpha: 0 }, { t: 0.9, alpha: 0 }, { t: 0.93, alpha: 1 }, { t: 0.97, alpha: 1 }, { t: 1, alpha: 0 }],
});
/** Puffs rising and drifting back from a stack. */
export const steam = (n: number, period = 1.6, to: readonly [number, number] = [-0.25, -0.5], prefix = 'steam'): Track[] =>
  Array.from({ length: n }, (_, i): Track => ({
    part: `${prefix}${i}`, period: r2(period * (1 + i * 0.21)),
    keys: [{ t: 0, dx: 0, dy: 0, scale: 0.4, alpha: 0.9 }, { t: 1, dx: clamp(to[0]), dy: clamp(to[1]), scale: 1.8, alpha: 0 }],
  }));
/** A diagonal trot for `quadBear`. */
export const trot = (period = 0.5, len = 0.13): Track[] => [
  { part: 'legs-a', period, keys: [{ t: 0, dx: len, dy: 0 }, { t: 0.25, dx: 0, dy: -0.06 }, { t: 0.5, dx: -len, dy: 0 }, { t: 1, dx: len, dy: 0 }] },
  { part: 'legs-b', period, keys: [{ t: 0, dx: -len, dy: 0 }, { t: 0.5, dx: len, dy: 0 }, { t: 0.75, dx: 0, dy: -0.06 }, { t: 1, dx: -len, dy: 0 }] },
];
/** A two-legged walk for `standBear` (or any `leg-n` / `leg-f` pair). */
export const stride = (period = 0.5, len = 0.1, near = 'leg-n', far = 'leg-f'): Track[] => [
  { part: near, period, keys: [{ t: 0, dx: len, dy: 0 }, { t: 0.25, dx: 0, dy: -0.05 }, { t: 0.5, dx: -len, dy: 0 }, { t: 1, dx: len, dy: 0 }] },
  { part: far, period, keys: [{ t: 0, dx: -len, dy: 0 }, { t: 0.5, dx: len, dy: 0 }, { t: 0.75, dx: 0, dy: -0.05 }, { t: 1, dx: -len, dy: 0 }] },
];
/** Tips over and sinks. */
export const topple = (part: string, period = 0.7, deg = 80, dy = 0.2): Track => ({
  part, period, keys: [{ t: 0, rotate: 0, dy: 0, alpha: 1 }, { t: 1, rotate: deg, dy: clamp(dy), alpha: 0.15 }],
});
export const fade = (part: string, period = 0.6): Track => ({ part, period, keys: [{ t: 0, alpha: 1 }, { t: 1, alpha: 0 }] });
/** Falls out of the sky, spinning. */
export const crash = (part: string, period = 0.9, deg = 50): Track => ({
  part, period, keys: [{ t: 0, rotate: 0, dy: 0, alpha: 1 }, { t: 1, rotate: deg, dy: 0.5, alpha: 0 }],
});

type Clips = { idle?: Track[]; move?: Track[]; attack?: Track[]; death?: Track[] };

/** A bear's loops (breathing, blinking, its gait, its death) plus the unit's own tracks. `hidden` parts
 * (flashes, flames) stay hidden outside the attack clip. The renderer fades a dying sprite as a whole. */
export function bearAnim(gait: 'trot' | 'stride', o: Clips & { period?: number; hidden?: string[] } = {}): Required<Clips> {
  const p = o.period ?? 0.5;
  const hidden = (o.hidden ?? []).map(hide);
  const limbs = gait === 'trot' ? ['legs-a', 'legs-b', 'tail'] : ['leg-n', 'leg-f', 'arm', 'arm-f'];
  return {
    idle: [breathe('body'), blink(), ...hidden, ...(o.idle ?? [])],
    move: [...(gait === 'trot' ? trot(p) : stride(p)), bob('body', p / 2, 0.03), blink(), ...hidden, ...(o.move ?? [])],
    attack: [blink('head', 5), ...(o.attack ?? [])],
    death: [topple('body'), topple('head', 0.7, 60, 0.3), hide('head-lids'), ...limbs.map((l) => fade(l)), ...hidden, ...(o.death ?? [])],
  };
}

// --- sounds (tiny synth recipes) -----------------------------------------------------
export const S = {
  sling: [
    { wave: 'saw', freq: [500, 1400], duration: 0.08, gain: 0.2, filter: { type: 'bandpass', freq: 1500 } },
    { wave: 'noise', duration: 0.05, delay: 0.06, gain: 0.25, filter: { type: 'highpass', freq: 2500 } },
  ],
  chop: [
    { wave: 'noise', duration: 0.06, gain: 0.6, filter: { type: 'bandpass', freq: 1400 } },
    { wave: 'triangle', freq: [260, 120], duration: 0.18, gain: 0.35 },
  ],
  whack: [
    { wave: 'noise', duration: 0.06, gain: 0.5, filter: { type: 'bandpass', freq: 1400 } },
    { wave: 'triangle', freq: [300, 140], duration: 0.15, gain: 0.35 },
  ],
  slash: [
    { wave: 'noise', duration: 0.1, attack: 0.02, gain: 0.4, filter: { type: 'highpass', freq: 2500 } },
    { wave: 'noise', duration: 0.1, delay: 0.12, gain: 0.35, filter: { type: 'highpass', freq: 3000 } },
  ],
  bolt: [
    { wave: 'triangle', freq: [320, 260], duration: 0.12, gain: 0.35 },
    { wave: 'noise', duration: 0.12, delay: 0.04, gain: 0.25, filter: { type: 'highpass', freq: 3500 } },
  ],
  flame: [
    { wave: 'noise', duration: 0.5, attack: 0.05, gain: 0.5, filter: { type: 'bandpass', freq: 700 } },
    { wave: 'saw', freq: [80, 60], duration: 0.5, gain: 0.15 },
  ],
  snap: [
    { wave: 'square', freq: [900, 200], duration: 0.06, gain: 0.4 },
    { wave: 'noise', duration: 0.4, delay: 0.04, gain: 0.7, filter: { type: 'lowpass', freq: 900 } },
  ],
  tick: [
    { wave: 'triangle', freq: 1800, duration: 0.03, gain: 0.2 },
    { wave: 'triangle', freq: 1500, duration: 0.03, delay: 0.25, gain: 0.2 },
  ],
  cannon: [
    { wave: 'noise', duration: 0.35, gain: 0.7, filter: { type: 'lowpass', freq: 600 } },
    { wave: 'sine', freq: [120, 40], duration: 0.35, gain: 0.6 },
  ],
  mortar: [
    { wave: 'noise', duration: 0.6, gain: 0.8, filter: { type: 'lowpass', freq: 380 } },
    { wave: 'sine', freq: [80, 25], duration: 0.6, gain: 0.7 },
    { wave: 'noise', duration: 0.4, delay: 0.4, gain: 0.4, filter: { type: 'highpass', freq: 2500 } },
  ],
  harpoon: [
    { wave: 'noise', duration: 0.15, gain: 0.45, filter: { type: 'bandpass', freq: 1100 } },
    { wave: 'square', freq: [700, 300], duration: 0.3, delay: 0.05, gain: 0.15 },
  ],
  zap: [
    { wave: 'saw', freq: [1800, 200], duration: 0.18, gain: 0.25, filter: { type: 'highpass', freq: 600 } },
    { wave: 'noise', duration: 0.15, gain: 0.3, filter: { type: 'highpass', freq: 3000 } },
  ],
  thunder: [
    { wave: 'noise', duration: 0.9, attack: 0.02, gain: 0.8, filter: { type: 'lowpass', freq: 500 } },
    { wave: 'saw', freq: [2000, 100], duration: 0.2, gain: 0.25 },
  ],
  punch: [
    { wave: 'sine', freq: [140, 50], duration: 0.3, gain: 0.7 },
    { wave: 'noise', duration: 0.2, gain: 0.5, filter: { type: 'lowpass', freq: 700 } },
    { wave: 'noise', duration: 0.3, delay: 0.05, gain: 0.3, filter: { type: 'highpass', freq: 3000 } },
  ],
  rockets: [
    { wave: 'noise', duration: 0.4, attack: 0.05, gain: 0.4, filter: { type: 'bandpass', freq: 1500 } },
    { wave: 'saw', freq: [400, 1200], duration: 0.3, gain: 0.15 },
  ],
  sting: [
    { wave: 'saw', freq: [900, 1500], duration: 0.08, gain: 0.15, filter: { type: 'bandpass', freq: 1600 } },
    { wave: 'saw', freq: [900, 1500], duration: 0.08, delay: 0.1, gain: 0.15, filter: { type: 'bandpass', freq: 1600 } },
  ],
  bombs: [
    { wave: 'sine', freq: [600, 120], duration: 0.3, gain: 0.3 },
    { wave: 'noise', duration: 0.3, delay: 0.25, gain: 0.5, filter: { type: 'lowpass', freq: 800 } },
  ],
  broadside: [
    { wave: 'noise', duration: 0.12, gain: 0.5, filter: { type: 'lowpass', freq: 900 } },
    { wave: 'noise', duration: 0.12, delay: 0.1, gain: 0.45, filter: { type: 'lowpass', freq: 800 } },
    { wave: 'noise', duration: 0.12, delay: 0.2, gain: 0.4, filter: { type: 'lowpass', freq: 700 } },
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
  snore: [
    { wave: 'saw', freq: [70, 90], duration: 0.8, attack: 0.3, gain: 0.3, filter: { type: 'lowpass', freq: 300 } },
    { wave: 'noise', duration: 0.6, delay: 0.9, attack: 0.2, gain: 0.2, filter: { type: 'lowpass', freq: 600 } },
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
  clank: [
    { wave: 'triangle', freq: [520, 480], duration: 0.2, gain: 0.3 },
    { wave: 'triangle', freq: [780, 700], duration: 0.15, delay: 0.1, gain: 0.25 },
  ],
  chime: [
    { wave: 'sine', freq: [880, 1320], duration: 0.5, attack: 0.05, gain: 0.25 },
    { wave: 'triangle', freq: [1320, 1760], duration: 0.6, delay: 0.1, gain: 0.15 },
  ],
  drum: [
    { wave: 'sine', freq: [150, 60], duration: 0.25, gain: 0.6 },
    { wave: 'sine', freq: [150, 60], duration: 0.25, delay: 0.3, gain: 0.5 },
    { wave: 'sine', freq: [170, 60], duration: 0.3, delay: 0.6, gain: 0.6 },
  ],
  hush: [
    { wave: 'noise', duration: 0.8, attack: 0.3, gain: 0.25, filter: { type: 'bandpass', freq: 500 } },
    { wave: 'sine', freq: [300, 150], duration: 0.8, gain: 0.15 },
  ],
  aurora: [
    { wave: 'sine', freq: [440, 880], duration: 1.4, attack: 0.4, gain: 0.25 },
    { wave: 'triangle', freq: [660, 1320], duration: 1.4, attack: 0.4, gain: 0.15 },
  ],
  buzz: [
    { wave: 'saw', freq: [210, 230], duration: 0.6, attack: 0.1, gain: 0.18, filter: { type: 'bandpass', freq: 900 } },
    { wave: 'saw', freq: [225, 205], duration: 0.6, attack: 0.1, gain: 0.14, filter: { type: 'bandpass', freq: 1100 } },
  ],
  prop: [{ wave: 'saw', freq: [70, 90], duration: 0.6, attack: 0.1, gain: 0.2, filter: { type: 'lowpass', freq: 400 } }],
} satisfies Record<string, Sound>;
