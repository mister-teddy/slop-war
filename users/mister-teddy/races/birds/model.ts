// Circus birds for the kit's `model`: bodies, wings that flap on their shoulders, and shared costume pieces.
import type { Clips, Track } from '@slopwar/api';
import { add, hide, lunge3, mul, pens, slump3, wings3, type Fill, type V3, type View } from '@slopwar/api/kit';
import { C, T } from './art.ts';

export const { model, picture } = pens(C.ink);

export interface Bird {
  /** Overall size (default 1). */
  s?: number;
  /** Where the middle of the body is (default hovering). */
  at?: V3;
  coat: Fill;
  /** The body when it wears a costume (default the coat). */
  suit?: Fill;
  /** Head size (default 1) and colour. */
  skull?: number;
  face?: Fill;
  /** The head's place from the body's middle: a long neck is drawn to it. */
  neck?: V3;
  beak?: { len?: number; r?: number; hook?: number; fill?: Fill };
  /** Wing length (default 1), feathers per wing (default 4), sweep back (0..1), and colours. */
  wings?: { span?: number; n?: number; sweep?: number; cover?: Fill; tips?: Fill; chord?: number } | false;
  tail?: { n?: number; len?: number; fan?: number; fill?: Fill } | false;
  feet?: Fill | false;
  eye?: number;
}

export interface BirdFrame {
  s: number;
  /** A point around the body's middle, already scaled and placed. */
  P: (x: number, y: number, z: number) => V3;
  head: V3;
  /** Head radius. */
  hr: number;
  /** Tip of the beak. */
  beak: V3;
  /** Paint order of the body and of the head. */
  body: number;
  skull: number;
  feet: [V3, V3];
  wing?: { shoulder: V3; tip: V3 };
}

const wingPart = (y: number): string => (y > 0 ? 'wing-r' : 'wing-l');

/** Parts: `body`, `head`, `tail`, `wing-r`, `wing-l`, `feet`. */
export function bird(v: View, o: Bird): BirdFrame {
  const s = o.s ?? 1;
  const mid = o.at ?? [0, 0, 0.85];
  const P = (x: number, y: number, z: number): V3 => add(mid, [x * s, y * s, z * s]);
  const k = o.skull ?? 1;
  const hr = 0.27 * k * s;
  const N = o.neck ?? [0.42, 0, 0.36];
  const head = P(...N);
  const beak = { len: 0.3, r: 0.1, hook: 0, fill: T.beak as Fill, ...o.beak };

  const tail = o.tail === false ? undefined : { n: 3, len: 0.6, fan: 0.22, fill: o.coat, ...o.tail };
  if (tail) {
    for (let i = 0; i < tail.n; i++) {
      const y = tail.n > 1 ? (i / (tail.n - 1) - 0.5) * 2 : 0;
      v.blade(P(-0.4, y * 0.05, 0.02), P(-0.42 - tail.len * (1 - Math.abs(y) * 0.12), y * tail.fan * (0.6 + tail.len * 0.6), 0.1), 0.1 * s, [0.2, 0, 1], tail.fill, { part: 'tail', at: 0.7, near: v.near(P(-0.6, 0, 0)) + Math.abs(y) * -1e-3 });
    }
  }
  const body = v.lathe(P(-0.56, 0, -0.03), mul([1.02, 0, 0.12], s), [[0, 0.05 * s], [0.2, 0.2 * s], [0.6, 0.35 * s], [0.86, 0.27 * s], [1, 0.08 * s]], o.suit ?? o.coat, { part: 'body', near: v.near(P(0, 0, 0)) });
  if (o.neck) v.tube([P(0.24, 0, 0.1), P(0.3 + N[0] * 0.35, 0, 0.1 + N[2] * 0.45), head], [0.17 * s, 0.1 * s, 0.1 * s], o.face ?? o.coat, { part: 'head', near: v.onto(body, [1, 0, 0.4], 2) });
  const feet: [V3, V3] = [P(0.02, 0.14, -0.52), P(0.02, -0.14, -0.52)];
  if (o.feet !== false) for (const q of feet) v.limb(add(q, [0, 0, 0.26 * s]), q, 0.035 * s, o.feet ?? T.beak, { part: 'feet', near: v.near(P(0, 0, -0.1)) - 0.02 });

  const skull = v.mass([{ at: head, r: hr }], o.face ?? o.coat, { part: 'head' });
  const root = add(head, [hr * 0.72, 0, -hr * 0.12]);
  const tip = add(root, [beak.len * s, 0, -(0.02 + beak.hook) * s]);
  const front = v.onto(skull, [1, 0, 0.1], 6);
  if (beak.hook) v.tube([root, add(root, [beak.len * 0.7 * s, 0, 0.02 * s]), tip], [beak.r * s, beak.r * 0.8 * s, 0.01], beak.fill, { part: 'head', near: front });
  else v.lathe(root, [beak.len * s, 0, -0.02 * s], [[0, beak.r * s], [0.6, beak.r * 0.55 * s], [1, 0.012]], beak.fill, { part: 'head', near: front, width: 0.024 });
  const er = (o.eye ?? 0.24) * hr;
  for (const y of [1, -1]) v.eye(skull, add(head, [hr * 0.62, hr * 0.62 * y, hr * 0.32]), [0.7, 0.62 * y, 0.3], er, { part: 'head' });

  let wing: BirdFrame['wing'];
  if (o.wings !== false) {
    const w = { span: 1, n: 4, sweep: 0.35, cover: 'team' as Fill, tips: o.coat, chord: 1, ...o.wings };
    for (const y of [1, -1]) {
      const part = wingPart(y);
      const shoulder = P(0.12, 0.24 * y, 0.12);
      const wrist = P(0.16 - w.sweep * 0.2, (0.24 + 0.34 * w.span) * y, 0.2);
      const near = v.near(P(0, 0.62 * y, 0.16));
      let far = wrist;
      for (let i = w.n - 1; i >= 0; i--) {
        const f = w.n > 1 ? i / (w.n - 1) : 0;
        const a = (0.12 + w.sweep * 0.5 + f * 1.15) * 1;
        const len = (0.78 - f * 0.2) * w.span;
        const to = add(add(shoulder, mul([wrist[0] - shoulder[0], wrist[1] - shoulder[1], wrist[2] - shoulder[2]], 1 - f * 0.55)), mul([-Math.sin(a) * len, Math.cos(a) * len * y, 0.05], s));
        const from = add(shoulder, mul([wrist[0] - shoulder[0], wrist[1] - shoulder[1], wrist[2] - shoulder[2]], 0.9 - f * 0.7));
        v.blade(from, to, 0.12 * w.chord * s, [0, 0.25 * y, 1], w.tips, { part, at: 0.62, near: near - f * 1e-3 });
        if (i === 0) far = to;
      }
      v.blade(P(0.26, 0.16 * y, 0.1), add(wrist, mul([-0.12, 0.16 * y, 0.02], s)), 0.17 * w.chord * s, [0, 0.25 * y, 1], w.cover, { part, at: 0.42, near: near + 1e-3 });
      wing ??= { shoulder, tip: far };
    }
  }
  return { s, P, head, hr, beak: tip, body, skull, feet, wing };
}

/** Wings beating: `up` and `down` degrees from how they are drawn. */
export function flap(v: View, f: BirdFrame, period: number, up = 30, down = -24): Track[] {
  return f.wing ? wings3(v, f.wing.shoulder, f.wing.tip, period, up, down) : [];
}

/** A flyer's clips: it flaps, faster on the move and in a fight, and tumbles out of the air. `parts` falls with the bird. */
export function flyClips(v: View, f: BirdFrame, o: { beat?: number; parts?: string[]; hidden?: string[]; idle?: Track[]; move?: Track[]; attack?: Track[]; dive?: number } = {}): Clips {
  const p = o.beat ?? 0.5;
  const hidden = (o.hidden ?? []).map(hide);
  const dive = o.dive ? ['body', 'head', 'tail', 'feet'].map((x) => lunge3(v, x, 0.6, o.dive)) : [];
  return {
    idle: [...flap(v, f, p), ...hidden, ...(o.idle ?? [])],
    move: [...flap(v, f, p * 0.7, 34, -30), ...hidden, ...(o.move ?? o.idle ?? [])],
    attack: [...flap(v, f, p * 0.8), ...dive, ...(o.attack ?? [])],
    death: [...['body', 'head', 'tail', 'wing-r', 'wing-l', ...(o.parts ?? [])].slice(0, 8 - hidden.length).map((x) => slump3(v, x, 0.8, 0.5)), ...hidden],
  };
}

/** A pleated ruff around a neck. */
export function ruff(v: View, at: V3, n: V3, r: number, part: string, near: number, n2 = 12): void {
  v.gores(add(at, mul(n, -0.03)), mul(n, 0.06), [[0, r * 0.35], [0.5, r], [1, r * 0.4]], n2, ['team', T.cream], { part, near, stroke: C.ink });
}

/** A top hat with a team band. */
export function topHat(v: View, at: V3, r: number, h: number, part: string, near: number): void {
  v.disc(at, [-0.12, 0, 1], r * 1.6, '#2a2338', { part, near: near + 1e-5, both: true, stroke: C.ink, width: 0.02 });
  v.cyl(at, add(at, [-0.12 * h, 0, h]), r, T.night, { part, near: near + 2e-5, cap: '#3b3350' });
  v.cyl(add(at, [0, 0, 0.01]), add(at, [-0.035 * h, 0, h * 0.3]), r * 1.04, T.team, { part, near: near + 3e-5, edges: false, cap: 'team' });
  v.cyl(add(at, [-0.035 * h, 0, h * 0.3]), add(at, [-0.12 * h, 0, h]), r, T.night, { part, near: near + 4e-5, cap: '#3b3350' });
}

/** A five-pointed star lying on a surface facing `n`. */
export function star(v: View, at: V3, n: V3, r: number, fill: Fill, o: { part?: string; near?: number } = {}): void {
  if (v.sees(n) < 0.05) return;
  const l = Math.hypot(...n);
  const a = mul(n, 1 / l);
  const u: V3 = Math.abs(a[2]) > 0.95 ? [0, 1, 0] : mul([-a[1], a[0], 0], 1 / Math.hypot(a[0], a[1]));
  const w: V3 = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]];
  const pts = Array.from({ length: 10 }, (_, i): V3 => {
    const [g, k] = [(i / 10) * Math.PI * 2 + Math.PI / 2, i % 2 ? r * 0.45 : r];
    return add(at, add(mul(u, Math.cos(g) * k), mul(w, Math.sin(g) * k)));
  });
  v.paint(o.near ?? v.near(at), [{ ...(o.part ? { part: o.part } : {}), shape: 'poly', points: pts.map((p) => v.at(p)), fill: typeof fill === 'string' ? fill : fill[0], stroke: C.ink, width: 0.014 }]);
}
