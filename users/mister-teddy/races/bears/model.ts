// Bear bodies, heads, hats and arms for the kit's `model`.
import type { Clips, PaintColor, Track } from '@slopwar/api';
import { add, bob3, hide, mid, mul, slump3, trot3, unit, type Blob, type Fill, type Moves, type V3, type View } from '@slopwar/api/kit';
import { C, FUR, type Fur } from './art.ts';

export type Hat = 'none' | 'hardhat' | 'beanie' | 'bandana' | 'hood' | 'headdress' | 'cap' | 'nurse' | 'goggles' | 'helmet';

export interface Bear {
  fur: Fur;
  /** Overall size (default 1). */
  s?: number;
  /** Slimmer body on longer legs. */
  lean?: boolean;
  hat?: Hat;
  /** Front paws: claws or gauntlets. */
  paws?: Fill;
  /** Where the bear stands (a driver sits in a machine). */
  at?: V3;
  /** Only the head and shoulders, for a bear inside a machine. */
  bust?: boolean;
  /** Snout colour (default a tan muzzle). */
  muzzle?: Fur;
}

/** Points on a four-legged body to hang gear on, already scaled and placed. */
export interface QuadFrame {
  s: number;
  /** Top of the back, between the shoulders and the rump. */
  back: V3;
  /** Top of the shoulder hump. */
  hump: V3;
  /** Where the head (or an upper body) goes. */
  neck: V3;
  /** Front paws, right then left. */
  paws: [V3, V3];
  /** Paint order of the body. */
  body: number;
}

export interface HeadFrame {
  head: V3;
  /** Tip of the snout. */
  snout: V3;
  /** Under the snout, where it holds things. */
  mouth: V3;
  /** Paint order of the head. */
  skull: number;
}

export type BearFrame = QuadFrame & HeadFrame;

/** A bear's body on all fours, without a head. Parts: `body`, `legs-a` (front right and back left), `legs-b`, `tail`. */
export function quad(v: View, o: Omit<Bear, 'hat' | 'bust' | 'muzzle'>): QuadFrame {
  const s = o.s ?? 1;
  const base = o.at ?? [0, 0, 0];
  const P = (x: number, y: number, z: number): V3 => add(base, [x * s, y * s, z * s]);
  const R = (x: number, y: number, z: number): V3 => [x * s, y * s, z * s];
  const lean = o.lean ? 0.82 : 1;
  const hip = o.lean ? 0.58 : 0.5;
  const fur = o.fur;
  const body = v.mass(
    [
      { at: P(-0.42, 0, hip + 0.12), r: R(0.46, 0.42 * lean, 0.4 * lean) },
      { at: P(0.16, 0, hip + 0.1), r: R(0.5, 0.44 * lean, 0.42 * lean) },
      { at: P(0.2, 0, hip + 0.33), r: R(0.32, 0.36 * lean, 0.24) },
    ],
    fur,
    { part: 'body' },
  );
  v.curve([P(-0.74, 0, hip + 0.38), P(-0.4, 0, hip + 0.55), P(0.05, 0, hip + 0.52), P(0.32, 0, hip + 0.58)], '#ffffff38', 0.07 * s, { part: 'body', near: v.onto(body, [0, 0, 1]) });
  v.mass([{ at: P(-0.88, 0, hip + 0.24), r: R(0.08, 0.08, 0.08) }], [fur[1], fur[1]], { part: 'tail' });
  for (const [x, y, part] of [[0.36, 1, 'legs-a'], [0.36, -1, 'legs-b'], [-0.5, -1, 'legs-a'], [-0.5, 1, 'legs-b']] as const) {
    const top = P(x, 0.24 * y * lean, hip);
    const foot = P(x + 0.02, 0.25 * y * lean, 0.09);
    const near = v.near(mid(top, foot));
    const front = x > 0;
    const pawFill = front && o.paws ? o.paws : ([fur[0], fur[1]] as Fur);
    v.limb(top, foot, 0.12 * s * lean, fur, { part, near });
    v.mass([{ at: add(foot, R(0.07, 0, -0.02)), r: R(0.15, 0.12, 0.07) }], pawFill, { part, near: near + 1e-4 });
    if (front && o.paws) for (const d of [-0.06, 0, 0.06]) v.line(add(foot, R(0.18, d, -0.03)), add(foot, R(0.34, d * 1.4, -0.06)), C.steel, 0.03 * s, { part, near: near + 2e-4 });
  }
  return { s, back: P(-0.12, 0, hip + 0.48), hump: P(0.2, 0, hip + 0.57), neck: P(0.8, 0, hip + 0.18), paws: [P(0.45, 0.25 * lean, 0.07), P(0.45, -0.25 * lean, 0.07)], body };
}

/** A bear's head at `H` looking along +x, `hs` its size. Parts: `head` (with what it wears), `head-lids` (shut unless a blink opens them). */
export function bearHead(v: View, H: V3, hs: number, fur: Fur, o: { hat?: Hat; muzzle?: Fur; ears?: PaintColor } = {}): HeadFrame {
  const { hat = 'none', muzzle = [C.muzzle, C.muzzleDark], ears = C.pink } = o;
  const RH = (x: number, y: number, z: number): V3 => [x * hs, y * hs, z * hs];
  const at = (x: number, y: number, z: number): V3 => add(H, RH(x, y, z));
  const head: Blob[] = [
    { at: H, r: RH(0.27, 0.28, 0.26) },
    { at: at(0.22, 0, -0.08), r: RH(0.16, 0.14, 0.11), fill: muzzle },
    { at: at(0.36, 0, -0.05), r: RH(0.055, 0.07, 0.045), fill: [C.nose, C.nose] },
  ];
  if (hat === 'hood') head.push({ at: at(-0.06, 0, 0.05), r: RH(0.31, 0.33, 0.31), fill: FUR.night });
  if (hat === 'beanie') head.push({ at: at(-0.03, 0, 0.15), r: RH(0.25, 0.27, 0.16), fill: FUR.team });
  if (hat === 'bandana') head.push({ at: at(-0.01, 0, 0.1), r: RH(0.275, 0.29, 0.085), fill: FUR.team });
  if (hat === 'cap') head.push({ at: at(-0.02, 0, 0.13), r: RH(0.26, 0.28, 0.17), fill: FUR.team });
  if (hat === 'helmet') head.push({ at: at(-0.02, 0, 0.1), r: RH(0.29, 0.3, 0.22), fill: FUR.iron });
  if (hat === 'headdress') head.push({ at: at(0, 0, 0.12), r: RH(0.27, 0.29, 0.08), fill: FUR.wood });
  const skull = v.mass(head, fur, { part: 'head' });
  const on = (n: V3, k: number) => v.onto(skull, n, k);
  // a cub's head is a few pixels across: its smallest details only cost shapes
  const tiny = hs < 0.72;

  if (hat !== 'hood' && hat !== 'beanie' && hat !== 'helmet') {
    for (const y of [1, -1]) {
      const ear = at(-0.1, 0.2 * y, 0.22);
      const n: V3 = [1, 0.4 * y, 0.2];
      const e = v.mass([{ at: ear, r: RH(0.09, 0.09, 0.09) }], fur, { part: 'head' });
      if (!tiny) v.disc(add(ear, mul(unit(n), 0.06 * hs)), n, 0.05 * hs, ears, { part: 'head', near: v.onto(e, n) });
    }
  }
  for (const y of [1, -1]) {
    const n: V3 = [0.75, 0.5 * y, 0.32];
    const eye = at(0.15, 0.13 * y, 0.08);
    v.disc(eye, n, 0.05 * hs, C.white, { part: 'head', near: on(n, 1), stroke: C.ink, width: 0.012 * hs });
    v.disc(add(eye, RH(0.012, 0.004 * y, 0)), n, 0.03 * hs, C.nose, { part: 'head', near: on(n, 2) });
    if (!tiny) v.disc(add(eye, RH(0.012, 0, 0.018)), n, 0.011 * hs, C.white, { part: 'head', near: on(n, 3) });
    v.disc(eye, n, 0.056 * hs, fur[1], { part: 'head-lids', near: on(n, 4), stroke: C.ink, width: 0.012 * hs });
  }
  hatOn(v, hat, at, RH, hs, skull);
  return { head: H, snout: at(0.38, 0, -0.05), mouth: at(0.3, 0, -0.17), skull };
}

/** A bear on all fours (see `quad` and `bearHead` for its parts), or only its head and shoulders with `bust`. */
export function bear(v: View, o: Bear): BearFrame {
  const s = o.s ?? 1;
  if (!o.bust) {
    const q = quad(v, o);
    return { ...q, ...bearHead(v, q.neck, s * 1.12, o.fur, o) };
  }
  const P = (x: number, y: number, z: number): V3 => add(o.at ?? [0, 0, 0], [x * s, y * s, z * s]);
  const lean = o.lean ? 0.82 : 1;
  const hip = o.lean ? 0.58 : 0.5;
  const body = v.mass([{ at: P(0.05, 0, 0.55), r: [0.36 * s, 0.4 * lean * s, 0.34 * s] }], o.fur, { part: 'body' });
  const neck = P(0.32, 0, 0.98);
  return { s, back: P(-0.12, 0, hip + 0.48), hump: P(0.2, 0, hip + 0.57), neck, paws: [P(0.45, 0.25 * lean, 0.07), P(0.45, -0.25 * lean, 0.07)], body, ...bearHead(v, neck, s * 1.12, o.fur, o) };
}

export interface Upper {
  fur: Fur;
  /** Overall size (default 1). */
  s?: number;
  /** 0 stands straight, 1 hunches forward like a beast. */
  hunch?: number;
  /** Shoulder width (default 1). */
  bulk?: number;
  /** Arm length (default 1). */
  arms?: number;
  hat?: Hat;
  /** Hands: fur by default, or gauntlets. */
  paws?: Fill;
  /** Steel claws on the hands. */
  claws?: boolean;
  /** Chest and arms when not fur (armour, an iron frame). */
  skin?: Fill;
}

/** Points on an upper body: arms reach from `shoulders` through `elbows` to `hands`, right then left. */
export interface UpperFrame extends HeadFrame {
  s: number;
  chest: V3;
  shoulders: [V3, V3];
  elbows: [V3, V3];
  hands: [V3, V3];
  /** Paint order of the chest. */
  body: number;
}

/** A bear's upright chest, arms and head above `waist`. Parts: `body`, `arm-r`, `arm-l`, `head`, `head-lids`. */
export function upper(v: View, waist: V3, o: Upper): UpperFrame {
  const s = o.s ?? 1;
  const h = o.hunch ?? 0;
  const bulk = o.bulk ?? 1;
  const reach = o.arms ?? 1;
  const skin = o.skin ?? o.fur;
  const P = (x: number, y: number, z: number): V3 => add(waist, [x * s, y * s, z * s]);
  const chest = P(0.08 + 0.3 * h, 0, 0.46 - 0.12 * h);
  const body = v.mass(
    [
      { at: P(0.02 + 0.1 * h, 0, 0.14), r: [0.27 * s, 0.33 * bulk * s, 0.26 * s] },
      { at: chest, r: [0.31 * s, 0.4 * bulk * s, 0.34 * s], pitch: -35 * h },
    ],
    skin,
    { part: 'body' },
  );
  const shoulders = ([1, -1] as const).map((y) => P(0.1 + 0.32 * h, 0.38 * bulk * y, 0.66 - 0.2 * h)) as [V3, V3];
  const elbows = shoulders.map((sh, i) => add(sh, [(0.12 + 0.16 * h) * s, (i ? -0.08 : 0.08) * s, -0.36 * reach * s])) as [V3, V3];
  const hands = elbows.map((el, i) => add(el, [(0.22 + 0.12 * h) * s, (i ? 0.03 : -0.03) * s, -0.3 * reach * s])) as [V3, V3];
  shoulders.forEach((sh, i) => {
    const part = i ? 'arm-l' : 'arm-r';
    const near = v.near(mid(sh, hands[i]!));
    v.mass([{ at: sh, r: 0.17 * bulk * s }], skin, { part, near: near - 1e-4 });
    v.limb(sh, elbows[i]!, 0.12 * bulk * s, skin, { part, near });
    v.limb(elbows[i]!, hands[i]!, 0.1 * bulk * s, skin, { part, near: near + 1e-4 });
    const paw = v.mass([{ at: hands[i]!, r: [0.13 * s, 0.11 * s, 0.12 * s] }], o.paws ?? o.fur, { part, near: near + 2e-4 });
    if (o.claws) for (const d of [-0.05, 0, 0.05]) v.line(add(hands[i]!, [0.08 * s, d * s, -0.06 * s]), add(hands[i]!, [0.22 * s, d * 1.3 * s, -0.2 * s]), C.steel, 0.028 * s, { part, near: paw + 1e-4 });
  });
  const head = P(0.3 + 0.36 * h, 0, 0.98 - 0.36 * h);
  return { s, chest, shoulders, elbows, hands, body, ...bearHead(v, head, s * 1.08, o.fur, o) };
}

/** A bear standing on two legs (see `upper` for the rest). Legs are `legs-a` (right) and `legs-b`; `pants` dresses the hips. */
export function biped(v: View, o: Upper & { at?: V3; pants?: Fill; legs?: Fill }): UpperFrame {
  const s = o.s ?? 1;
  const bulk = o.bulk ?? 1;
  const P = (x: number, y: number, z: number): V3 => add(o.at ?? [0, 0, 0], [x * s, y * s, z * s]);
  const legs = o.legs ?? o.skin ?? o.fur;
  const bend = 0.1 + 0.12 * (o.hunch ?? 0);
  for (const [y, part] of [[1, 'legs-a'], [-1, 'legs-b']] as const) {
    const [hip, knee, foot] = [P(-0.06, 0.21 * y * bulk, 0.92), P(bend, 0.23 * y * bulk, 0.48), P(-0.02, 0.23 * y * bulk, 0.1)];
    const near = v.near(mid(hip, foot));
    v.limb(hip, knee, 0.16 * bulk * s, legs, { part, near });
    v.limb(knee, foot, 0.13 * bulk * s, legs, { part, near: near + 1e-4 });
    v.mass([{ at: add(foot, [0.09 * s, 0, -0.03 * s]), r: [0.19 * s, 0.12 * s, 0.08 * s] }], o.fur, { part, near: near + 2e-4 });
  }
  v.mass([{ at: P(-0.04, 0, 0.98), r: [0.29 * s, 0.35 * bulk * s, 0.24 * s] }], o.pants ?? o.skin ?? o.fur, { part: 'body' });
  return upper(v, P(-0.02, 0, 1.02), o);
}

function hatOn(v: View, hat: Hat, at: (x: number, y: number, z: number) => V3, R: (x: number, y: number, z: number) => V3, s: number, skull: number): void {
  switch (hat) {
    case 'hardhat': {
      v.disc(at(0, 0, 0.13), [0, 0, 1], 0.32 * s, 'team', { part: 'head', both: true, stroke: C.ink, width: 0.016 * s, near: skull + 1e-5 });
      v.mass([{ at: at(-0.02, 0, 0.16), r: R(0.27, 0.27, 0.19) }], ['#ffe066', '#c98d10'], { part: 'head', near: skull + 2e-5 });
      v.curve([at(-0.27, 0, 0.18), at(-0.04, 0, 0.36), at(0.22, 0, 0.2)], '#ffffff80', 0.04 * s, { part: 'head', near: skull + 3e-5 });
      return;
    }
    case 'beanie':
      v.mass([{ at: at(-0.04, 0, 0.36), r: R(0.08, 0.08, 0.08) }], FUR.canvas, { part: 'head' });
      return;
    case 'bandana':
      v.face([at(-0.24, 0.06, 0.12), at(-0.55, 0.14, 0.02), at(-0.46, 0.02, -0.06), at(-0.25, -0.02, 0.06)], FUR.team, { part: 'head-tails', both: true });
      return;
    case 'cap':
      v.face([at(0.2, -0.2, 0.12), at(0.42, -0.16, 0.08), at(0.42, 0.16, 0.08), at(0.2, 0.2, 0.12)], ['team-light', 'team-dark'], { part: 'head', both: true, near: skull + 1e-5 });
      return;
    case 'nurse':
      v.box(at(-0.02, 0, 0.3), R(0.14, 0.16, 0.06), [C.white, '#c9c3b8'], { part: 'head' });
      v.disc(at(-0.02, 0, 0.365), [0, 0, 1], 0.06 * s, C.honey, { part: 'head', stroke: C.darkBrass, width: 0.012 * s });
      return;
    case 'goggles':
      for (const y of [1, -1]) v.disc(at(0.17, 0.11 * y, 0.2), [0.8, 0.35 * y, 0.5], 0.075 * s, C.glass, { part: 'head', near: v.onto(skull, [0.8, 0.35 * y, 0.5], 6), stroke: C.darkBrass, width: 0.03 * s });
      return;
    case 'headdress':
      [-0.3, -0.1, 0.1, 0.3].forEach((y, i) => {
        const root = at(-0.1, y, 0.16);
        const tip = at(-0.3 - Math.abs(y) * 0.2, y * 1.6, 0.66 - Math.abs(y) * 0.3);
        v.face([root, add(mid(root, tip), R(0.06, 0, 0)), tip, add(mid(root, tip), R(-0.06, 0, 0))], i % 2 ? FUR.team : FUR.canvas, { part: 'head', both: true });
      });
      v.disc(at(0.26, 0, 0.14), [1, 0, 0.2], 0.05 * s, C.spirit, { part: 'head', near: v.onto(skull, [1, 0, 0.2], 6), stroke: C.ink, width: 0.01 * s });
      return;
    default:
  }
}

/** A bear's clips: breathing, blinking, a trot when moving, and slumping when it dies. `hidden` parts (flashes) show only when attacking. */
export function bearClips(v: View, o: Omit<Moves, 'parts'> & { period?: number; death?: Track[] } = {}): Clips {
  const p = o.period ?? 0.5;
  const blink = (period: number): Track => ({ part: 'head-lids', period, keys: [{ t: 0, alpha: 0 }, { t: 0.9, alpha: 0 }, { t: 0.93, alpha: 1 }, { t: 0.97, alpha: 1 }, { t: 1, alpha: 0 }] });
  const hidden = (o.hidden ?? []).map(hide);
  return {
    idle: [{ part: 'body', period: 2.4, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.025 }, { t: 1, scale: 1 }] }, blink(3.4), ...hidden, ...(o.idle ?? [])],
    move: [...trot3(v, p), bob3(v, 'body', p / 2, 0.035), bob3(v, 'head', p / 2, 0.03), blink(3.4), ...hidden, ...(o.move ?? [])],
    attack: [blink(5), ...(o.attack ?? [])],
    death: [slump3(v, 'body'), slump3(v, 'head', 0.7, 0.32), hide('head-lids'), ...hidden, ...(o.death ?? [])],
  };
}

/** `bearClips` for a bear with arms (`upper`): they swing against the legs when it walks and drop when it dies. */
export function armClips(v: View, o: Parameters<typeof bearClips>[1] = {}): Clips {
  const p = o.period ?? 0.5;
  const swing = (part: string, deg: number): Track => v.track(part, p, [{ t: 0, pitch: -deg }, { t: 0.5, pitch: deg }, { t: 1, pitch: -deg }]);
  return bearClips(v, { ...o, move: [swing('arm-r', 18), swing('arm-l', -18), ...(o.move ?? [])], death: [slump3(v, 'arm-r'), slump3(v, 'arm-l'), ...(o.death ?? [])] });
}
