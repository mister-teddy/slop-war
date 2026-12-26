const e=`// Programs that open once the Settings are found: a worm, a glass on a neck, a snail and a trap.
import { barrier, mode, status, zone, type Clips, type Track } from '@slopwar/api';
import { UP, add, groove, mul, pulse, type Fill, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { beat, chip, core, gape, mark, model, shard, solid, stilt, striking, stutter } from '../model.ts';

// --- Worm, and the Bits it is made of --------------------------------------------------

function wormArt(v: View): Clips {
  // links of skin, a collar on each
  const link = (x: number, z: number, r: number, part: string): number => {
    const near = v.mass([{ at: [x, 0, z], r: [r * 0.95, r, r] }], T.flesh, { part, near: v.near([x, 0, z]) });
    return v.lathe([x - 0.07, 0, z], [0.15, 0, 0], [[0, r * 1.08], [1, r * 1.08]], T.team, { part, sharp: true, near: near + 1e-3 });
  };
  shard(v, [-1.1, 0, 0.2], [-1.56, 0, 0.34], 0.12, T.graphite, { part: 'seg-c' });
  const rear = link(-1.0, 0.24, 0.23, 'seg-c');
  link(-0.6, 0.42, 0.29, 'seg-b');
  link(-0.16, 0.56, 0.33, 'body');
  link(0.3, 0.52, 0.34, 'seg-a');
  mark(v, [-1.26, 0, 0.32], 0.15, rear + 0.01, { part: 'seg-c' });
  // the end that eats
  const H: V3 = [0.74, 0, 0.56];
  const head = v.mass([{ at: H, r: [0.3, 0.35, 0.35] }], T.flesh, { part: 'head', near: v.near(H) + 0.06 });
  core(v, add(H, [0.26, 0, 0]), 0.2, head + (v.c > -0.2 ? 0.01 : -0.02));
  for (const [i, a] of [0.8, 2.35, 3.93, 5.5].entries()) {
    const [y, z] = [Math.cos(a), Math.sin(a)];
    shard(v, add(H, [0.06, 0.3 * y, 0.3 * z]), add(H, [0.62, 0.05 * y, 0.05 * z]), 0.17, i % 2 ? T.team : T.graphite, { part: y > 0 ? 'jaw-r' : 'jaw-l', near: head + (v.c > -0.2 ? 0.03 : -0.03) + 0.02 * v.near([0, y, z]), belly: 0.35 });
  }
  const wave = (part: string, period: number, t: number): Track => v.track(part, period, [0, 0.25, 0.5, 0.75, 1].map((k) => ({ t: k, move: [0, 0, 0.09 + 0.09 * Math.sin((k + t) * Math.PI * 2)] })));
  const crawl = (p: number): Track[] => [wave('seg-a', p, 0.1), wave('seg-b', p, 0.45), wave('seg-c', p, 0.75)];
  const g = groove(v, ['head', 'jaw-r', 'jaw-l'].map((part) => ({ part, at: [0.5, 0, 0.3] as V3, loose: 2 })), { beat: 1.8, step: 0.5, hop: 0.05, sway: 2 });
  const rest = (clip: Clips['move']): Track[] => (clip ?? []).filter((t) => !t.part.startsWith('legs'));
  return striking({ ...g, idle: [...rest(g.idle), ...crawl(1.8), beat()], move: [...rest(g.move), ...crawl(0.5), beat(0.6)], death: [...rest(g.death), ...['seg-a', 'seg-b', 'seg-c', 'core'].map((part, i): Track => v.track(part, 0.9, [{ t: 0, alpha: 1 }, { t: 0.2 + i * 0.1, alpha: 1 }, { t: 0.4 + i * 0.1, move: [-0.05, 0, -0.1], alpha: 1 }, { t: 1, alpha: 0 }]))] }, gape(v, 0.8, { 'jaw-r': [0.06, 0.24, 0], 'jaw-l': [0.06, -0.24, 0] }));
}
function wormHoleArt(v: View): Clips {
  v.disc([0, 0, 0.02], UP, 0.8, C.screen, { near: -9, stroke: 'team-dark', width: 0.14 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const at: V3 = [Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.06];
    chip(v, at, mul([1, 1, 0.8], 0.09 + (i % 3) * 0.03), i % 3 ? T.graphite : T.team, { part: 'rim' });
  }
  mark(v, [0, 0, 0.03], 0.34, -8, { n: [-0.01, 0, 1] });
  return { idle: [beat(2.6)] };
}

export const worm = b.unit({
  name: 'Worm', desc: 'Digs in and waits under the floor. Cut it and it splits into Bits.',
  tier: 2, from: 'desktop', requires: ['home-2'],
  supply: 2, hp: 110, shields: 40, armor: 1, speed: 3.6, sight: 8, size: 'medium', attributes: ['armored', 'mech'],
  weapons: [{ name: 'Big Byte', damage: 17, cooldown: 1.2, range: 0.4, targets: 'ground' }],
  modes: {
    dug: { name: 'Dug In', switchTime: 1.2, speed: 1.4, hidden: true, weapons: [], art: model(wormHoleArt) },
    up: { name: 'Crawling', switchTime: 0.8 },
  },
  abilities: {
    dig: { name: 'Run in Background', desc: 'Hidden and slow, and cannot bite.', target: 'self', effect: mode('dug') },
    rise: { name: 'Bring to Front', desc: 'Comes up to bite.', target: 'self', effect: mode('up') },
  },
  onDeath: b.summon('bit', 2, 20),
  art: model(wormArt),
  sound: { attack: S.munch, death: S.off, ready: S.munch, ability: { dig: S.off, rise: S.pop } },
});

function bitArt(v: View): Clips {
  // one splinter on one leg
  shard(v, [0, 0, 0.4], [0.06, 0, 0], 0.09, T.graphite, { part: 'legs-a', belly: 0.5 });
  const near = v.near([0, 0, 0.8]);
  const rim: V3[] = [[0.52, 0, 0.8], [0, 0.52, 0.8], [-0.52, 0, 0.8], [0, -0.52, 0.8]];
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % 4]!;
    for (const [tip, up] of [[1.42, 0.5], [0.3, -0.5]] as const) v.face([p, q, [0, 0, tip]], T.team, { part: 'body', near, out: [p[0] + q[0], p[1] + q[1], up] });
  });
  core(v, [0, 0, 0.8], 0.1, near - 0.01);
  mark(v, [-0.24, 0, 1.0], 0.15, near + 0.01, { n: [-1, 0, 0.7] });
  return groove(v, [], { beat: 0.9, step: 0.3, hop: 0.34, sway: 8, idle: [beat(0.6)] });
}
export const bit = b.unit({
  name: 'Bit', desc: 'Half a Byte short.',
  tier: 1, supply: 0.5, hp: 25, shields: 10, armor: 0, speed: 4.2, sight: 6, size: 'small', attributes: ['light', 'mech'],
  weapons: [{ name: 'Nibble', damage: 5, cooldown: 0.8, range: 0.2, targets: 'ground' }],
  art: model(bitArt), sound: { attack: S.click, death: S.pop, ready: S.pop },
});

// --- Debugger ----------------------------------------------------------------------------

function debuggerArt(v: View): Clips {
  // a long neck, and a glass where the head should be
  for (const x of [1, -1]) for (const y of [1, -1]) stilt(v, [0.26 * x, 0.18 * y, 0.72], [0.42 * x, 0.42 * y, 0.62], [0.5 * x, 0.5 * y, 0], 0.075, x * y > 0 ? 'legs-a' : 'legs-b', T.hide);
  const near = v.mass([{ at: [-0.04, 0, 0.82], r: [0.52, 0.32, 0.3] }, { at: [0.26, 0, 0.9], r: [0.26, 0.24, 0.26] }], T.hide, { part: 'body', near: v.near([0, 0, 0.8]) });
  solid(v, [-0.06, 0, 0.92], [[0.32, 0.02], [0.22, 0.26], [-0.26, 0.24], [-0.4, 0]], 0.35, T.team, { part: 'body', near: near + 0.01, k: 0.7, ghost: true });
  mark(v, [-0.56, 0, 0.9], 0.18, near + 0.02);
  for (const [i, a] of [-0.5, 0, 0.5].entries()) shard(v, [-0.5, 0, 0.72], [-1.12, a * 0.7, 0.42 + i * 0.03], 0.1, i % 2 ? T.team : T.graphite, { part: 'tail', near: near - 0.05 * v.c + 0.01 * v.near([0, a, 0]) });
  const lens: V3 = [0.98, 0, 1.36];
  const front = near + 0.07 * v.c;
  v.tube([[0.34, 0, 0.96], [0.5, 0, 1.34], [0.74, 0, 1.52], [0.92, 0, 1.44]], [0.17, 0.12, 0.09, 0.08], T.hide, { part: 'head', near: front });
  const n: V3 = [0.8, 0, 0.5];
  const at = front + (v.sees(n) > 0 ? 0.02 : -0.02);
  v.disc(lens, n, 0.37, '#bff6ff66', { part: 'head', near: at, stroke: C.ink, width: 0.18, both: true });
  v.disc(lens, n, 0.37, '#ffffff22', { part: 'head', near: at + 1e-3, stroke: T.team[0], width: 0.1, both: true });
  v.line(add(lens, [0.02, -0.16, 0.16]), add(lens, [0.02, -0.02, 0.24]), C.white, 0.06, { part: 'head', near: at + 2e-3 });
  return groove(v, [{ part: 'head', at: [0.34, 0, 0.9], loose: 3.4 }, { part: 'tail', at: [-0.5, 0, 0.7], loose: 4 }], { beat: 2.6, step: 0.42, hop: 0.05, sway: 3, idle: [beat(), ...stutter(4.4)], move: [beat(0.8)] });
}

export const debuggerUnit = b.unit({
  name: 'Debugger', desc: 'Looks at everything very closely. Finds what hides and patches what leaks.',
  tier: 2, from: 'desktop', requires: ['home-2'], gas: 'high',
  supply: 2, hp: 75, shields: 40, armor: 0, speed: 3.1, sight: 11, size: 'small', attributes: ['light', 'mech'], detector: true, openBack: 0.5,
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Close Look', fx: FX.lime, damage: 7, cooldown: 1.2, range: 4, targets: 'both', bonus: { bio: 5 }, projectile: { speed: 30, look: 'beam' } }],
  abilities: {
    patch: { name: 'Hotfix', fx: FX.lime, desc: 'Puts a 60 point shield on an ally for 12 seconds.', target: 'ally', range: 7, energy: 50, cooldown: 2, effect: barrier(60, 12) },
    freeze: { name: 'Breakpoint', fx: FX.error, desc: 'Stops an enemy in the middle of whatever it was doing.', target: 'enemy', range: 7, energy: 75, cooldown: 5, effect: status({ stun: true }, 3), research: 'breakpoints' },
  },
  art: model(debuggerArt),
  sound: { attack: S.slurp, death: S.off, ready: S.slurp, ability: { patch: S.hello, freeze: S.buffer } },
});

// --- Lag ---------------------------------------------------------------------------------

function lagArt(v: View): Clips {
  v.lathe([-1.2, 0, 0.12], [2.2, 0, 0], [[0, 0.02], [0.25, 0.3], [0.7, 0.4], [0.92, 0.34], [1, 0.16]], T.moss, { part: 'foot', near: -3 });
  // the shell is a loading ring
  const S0: V3 = [-0.2, 0, 0.9];
  const oct = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [Math.cos(a) * 0.72, Math.sin(a) * 0.72] as const; });
  const shell = solid(v, S0, oct, 0.44, T.team, { part: 'body', k: 0.8, belt: 0.7, flank: T.graphite, near: v.near(S0) + 0.05, ghost: true });
  for (const y of [1, -1]) {
    if (v.sees([0, y, 0.1]) < 0.12) continue;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      v.disc(add(S0, [Math.cos(a) * 0.38, 0.455 * y, Math.sin(a) * 0.38]), [0, y, 0], 0.05 + 0.055 * ((i % 4) / 3), C.white, { part: \`dot-\${Math.floor(i / 4)}\`, near: shell + 4e-3 });
    }
  }
  mark(v, [-0.92, 0, 0.98], 0.22, shell);
  // the soft part has no eyes, only feelers
  const H: V3 = [0.72, 0, 0.4];
  const head = v.mass([{ at: H, r: [0.27, 0.27, 0.34] }, { at: add(H, [0.16, 0, -0.14]), r: [0.2, 0.24, 0.18] }], T.moss, { part: 'head', near: v.near(H) + 0.1 });
  for (const y of [1, -1]) v.tube([add(H, [0.04, 0.12 * y, 0.24]), add(H, [0.22, 0.26 * y, 0.62]), add(H, [0.14, 0.34 * y, 0.98])], [0.07, 0.045, 0.06], T.moss, { part: 'head', near: head + 0.01 });
  const g = groove(v, [{ part: 'head', at: [0.5, 0, 0.3], loose: 2.6 }], { beat: 3.4, step: 1.1, hop: 0.02, sway: 2 });
  const load = [pulse('dot-0', 1.2, 0.15), { ...pulse('dot-1', 1.2, 0.15), keys: [{ t: 0, alpha: 1 }, { t: 0.5, alpha: 0.15 }, { t: 1, alpha: 1 }] }];
  const fade: Track[] = ['foot', 'dot-0', 'dot-1'].map((part) => ({ part, period: 0.9, keys: [{ t: 0, alpha: 1 }, { t: 0.5, alpha: 1 }, { t: 1, alpha: 0 }] }));
  return { idle: [...(g.idle ?? []), beat(), ...load], move: [...(g.move ?? []).filter((t) => !t.part.startsWith('legs')), beat(), ...load], attack: g.attack ?? [], death: [...(g.death ?? []).filter((t) => !t.part.startsWith('legs')), ...fade] };
}

export const lag = b.unit({
  name: 'Lag', desc: 'Everything near it arrives later. Please wait.',
  tier: 2, from: 'desktop', requires: ['home-2'], gas: 'high',
  supply: 3, hp: 180, shields: 55, armor: 2, speed: 2.1, sight: 9, size: 'medium', attributes: ['armored', 'mech'], openBack: 0.5,
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Slow Reply', fx: FX.idle, damage: 16, cooldown: 1.6, range: 6, targets: 'ground', projectile: { speed: 7, look: 'orb' }, splash: { radius: 0.8, falloff: 'linear' } }],
  aura: { radius: 4.5, affects: 'enemies', status: { speed: -0.2, attackSpeed: -0.1 }, fx: FX.idle },
  abilities: { buffer: { name: 'Buffering', fx: FX.idle, desc: 'Nothing leaves the ring quickly for 6 seconds.', target: 'point', range: 8, energy: 75, effect: zone(2, 6, 'enemies', status({ speed: -0.6, attackSpeed: -0.3 }, 0.6), 0.5) } },
  art: model(lagArt),
  sound: { attack: S.buffer, death: S.off, ready: S.buffer, ability: { buffer: S.buffer } },
});

// --- Pop-up ------------------------------------------------------------------------------

function popupArt(v: View, open: boolean): Clips {
  // something flat waits under a window
  for (const x of [1, -1]) for (const y of [1, -1]) stilt(v, [0.36 * x, 0.4 * y, 0.42], [(open ? 0.66 : 0.6) * x, 1.0 * y, open ? 0.44 : 0.78], [(open ? 1.04 : 0.86) * x, 1.22 * y, 0], 0.11, x * y > 0 ? 'legs-a' : 'legs-b', T.olive);
  const body = v.mass([{ at: [0, 0, 0.46], r: [0.78, 0.6, 0.27] }, { at: [0.6, 0, 0.42], r: [0.3, 0.42, 0.18] }], T.olive, { part: 'body', near: v.near([0, 0, 0.4]) });
  solid(v, [0, 0, 0.44], [[0.72, 0], [0.7, 0.18], [-0.7, 0.24], [-0.74, 0]], 0.66, T.team, { part: 'body', near: body + 0.01, k: 0.94, belt: 0.9, ghost: true });
  if (open) core(v, [-0.04, 0, 0.66], 0.2, body + 0.015);
  mark(v, [-0.78, 0, 0.54], 0.18, body + 0.02);
  // the window: shut it is a lid, open it is a sling
  const [cx, cz, lean] = open ? [-0.36, 1.3, 1.15] : [-0.2, 0.84, 0.1];
  const [u, n]: [V3, V3] = [[-Math.cos(lean), 0, Math.sin(lean)], [Math.sin(lean), 0, Math.cos(lean)]];
  const P = (a: number, c: number, d = 0): V3 => add([cx, a * 0.62, cz], add(mul(u, c * 0.5), mul(n, d)));
  const near = body + (open ? (v.c > 0 ? -0.02 : 0.08) : 0.02);
  v.face([P(-1, -1, -0.06), P(1, -1, -0.06), P(1, 1, -0.06), P(-1, 1, -0.06)], T.graphite, { part: 'window', near: near - 1e-3, both: true });
  v.face([P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], v.sees(n) > 0 ? T.paper : T.graphite, { part: 'window', near, both: true, out: n });
  if (v.sees(n) > 0.05) {
    v.face([P(-1, 0.6), P(1, 0.6), P(1, 1), P(-1, 1)], T.team, { part: 'window', near: near + 1e-3, both: true, out: n });
    v.disc(P(-0.78, 0.8), n, 0.08, C.pink, { part: 'window', near: near + 2e-3, stroke: C.ink, width: 0.04 });
    for (const [a, c] of [[0.6, 0.25], [0.2, -0.1], [0.5, -0.45]] as const) v.line(P(-0.7, c), P(a, c), T.paper[1], 0.07, { part: 'window', near: near + 2e-3 });
  }
  const fling: Track = v.dance('window', [-0.6, 0, 0.8], 1, [{ t: 0, turn: 0 }, { t: 0.14, turn: -38 }, { t: 0.3, turn: 30 }, { t: 0.55, turn: -6 }, { t: 0.8, turn: 0 }]);
  const g = groove(v, [{ part: 'window', at: [-0.5, 0, 0.6], loose: 1.4 }], { beat: 2.1, step: 0.62, hop: open ? 0 : 0.26, sway: open ? 1 : 2.6, idle: [beat(), ...stutter(2.9)], move: [beat(0.8)] });
  return open ? { ...g, attack: [...(g.attack ?? []).filter((t) => t.part !== 'window'), fling] } : g;
}

export const popUp = b.unit({
  name: 'Pop-up', desc: 'Hops about with its window shut. Pinned, it throws windows across the map.',
  tier: 2, from: 'desktop', requires: ['home-2'],
  supply: 3, hp: 130, shields: 40, armor: 1, speed: 3.2, sight: 11, size: 'large', attributes: ['armored', 'mech'], openBack: 0.5,
  weapons: [{ name: 'Close Button', damage: 14, cooldown: 1.1, range: 5, targets: 'ground', bonus: { armored: 6 }, projectile: { speed: 26, look: 'spit' }, fx: FX.error }],
  modes: {
    pinned: {
      name: 'Pinned', switchTime: 2.4, speed: 0,
      weapons: [{ name: 'Popped Window', fx: FX.error, damage: 46, cooldown: 2.4, range: 12, minRange: 2.5, targets: 'ground', bonus: { armored: 22, structure: 24 }, splash: { radius: 1.4, falloff: 'linear' }, projectile: { speed: 13, look: 'stone' } }],
      art: model((v) => popupArt(v, true)),
    },
    free: { name: 'Loose', switchTime: 1.4 },
  },
  abilities: {
    pin: { name: 'Pin', desc: 'Sits down and throws windows 12 tiles far.', target: 'self', effect: mode('pinned') },
    unpin: { name: 'Unpin', desc: 'Shuts the window and hops on.', target: 'self', effect: mode('free') },
  },
  art: model((v) => popupArt(v, false)),
  sound: { attack: S.pop, death: S.off, ready: S.pop, ability: { pin: S.pop, unpin: S.click } },
});
`;export{e as default};
