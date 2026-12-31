const e=`// The ones that go looking for you: a hornet, a crab and a spider.
import { pull, sequence, status, zone, type Clips } from '@slopwar/api';
import { add, groove, wings3, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { beat, chip, core, gape, mark, model, shard, solid, stilt, striking, stutter } from '../model.ts';

// --- Junk Mail -------------------------------------------------------------------------

function junkMailArt(v: View): Clips {
  // a needle with wings
  const near = v.near([0, 0, 0.5]);
  v.lathe([-0.2, 0, 0.5], [-0.94, 0, -0.5], [[0, 0.1], [0.25, 0.23], [0.6, 0.18], [1, 0.02]], T.slate, { part: 'tail', near: near - 0.03 * v.c });
  for (const t of [0.3, 0.55]) v.lathe([-0.2 - 0.94 * t, 0, 0.5 - 0.5 * t], [-0.13, 0, -0.07], [[0, 0.25 - t * 0.1], [1, 0.23 - t * 0.1]], T.team, { part: 'tail', near: near - 0.03 * v.c + 1e-3, sharp: true });
  for (const y of [1, -1]) for (const x of [0.24, 0, -0.18]) v.curve([[x, 0.1 * y, 0.42], [x + 0.06, 0.4 * y, 0.3], [x - 0.12, 0.46 * y, -0.12]], C.ink, 0.06, { part: 'body', near: near - 0.05 });
  const body = solid(v, [0.1, 0, 0.5], [[0.32, -0.1], [0.24, 0.2], [-0.12, 0.28], [-0.34, 0.04], [-0.14, -0.22]], 0.26, T.team, { part: 'body', near, ghost: true });
  mark(v, [-0.02, 0, 0.77], 0.15, body, { n: [-0.35, 0, 1] });
  // every wing is an envelope
  for (const y of [1, -1]) {
    const part = y > 0 ? 'wing-r' : 'wing-l';
    const P = (x: number, k: number): V3 => [x, (0.18 + k) * y, 0.7 + k * 0.42];
    const side = near + (v.near([0, y, 0.4]) > 0 ? 0.06 : -0.06);
    v.face([P(0.32, 0), P(0.16, 1.0), P(-0.46, 1.0), P(-0.3, 0)], T.paper, { part, near: side, both: true, out: [0, 0, 1] });
    v.face([P(0.16, 1.0), P(-0.1, 0.4), P(-0.46, 1.0)], T.team, { part, near: side + 1e-3, both: true, out: [0, 0, 1] });
    v.disc(P(-0.12, 0.44), [0, -0.4 * y, 1], 0.085, C.pink, { part, near: side + 2e-3, stroke: C.ink, width: 0.04 });
  }
  // where the eyes should be there is nothing
  const H: V3 = [0.56, 0, 0.56];
  const head = v.lathe(add(H, [-0.2, 0, 0.06]), [0.56, 0, -0.18], [[0, 0.16], [0.4, 0.27], [0.75, 0.2], [1, 0.04]], T.slate, { part: 'head', near: near + 0.05 * v.c });
  for (const y of [1, -1]) shard(v, add(H, [0.08, 0.1 * y, 0.2]), add(H, [0.72, 0.36 * y, 0.62]), 0.045, T.graphite, { part: 'head', near: head + 0.01 });
  const buzz = wings3(v, [0, 0.18, 0.7], [0, 1.18, 1.12], 0.14, 14, -34);
  const sting = v.dance('tail', [-0.2, 0, 0.5], 0.8, [{ t: 0, turn: 0 }, { t: 0.18, turn: -58 * v.c }, { t: 0.4, turn: -44 * v.c }, { t: 0.8, turn: 0 }]);
  return striking(groove(v, [{ part: 'head', at: [0.4, 0, 0.5], loose: 2.4 }, { part: 'tail', at: [-0.2, 0, 0.5], loose: 4 }], { beat: 1.1, step: 0.4, air: 0.36, sway: 4, idle: [...buzz, ...stutter(2.1)], move: buzz }), [sting]);
}

export const junkMail = b.unit({
  name: 'Junk Mail', desc: 'Nobody signed up for this. It stings, and there is always more of it.',
  tier: 2, from: 'uplink', air: true,
  supply: 1, hp: 50, shields: 15, armor: 0, speed: 4.9, sight: 9, size: 'small', attributes: ['light', 'mech'],
  weapons: [{ name: 'Final Notice', fx: FX.mail, damage: 8, cooldown: 0.9, range: 3.5, targets: 'both', projectile: { speed: 22, look: 'spike' } }],
  art: model(junkMailArt),
  sound: { attack: S.swoosh, death: S.pop, ready: S.ring },
});

// --- Hotkey ----------------------------------------------------------------------------

function hotkeyArt(v: View): Clips {
  // a slab, carried high
  const Z = 1.0;
  for (const y of [1, -1]) for (const [i, x] of [0.34, -0.12, -0.6].entries()) stilt(v, [x * 0.6, 0.4 * y, Z - 0.06], [x * 1.1, 1.06 * y, Z + 0.3], [x * 1.7, 1.5 * y, 0], 0.095, (i + (y > 0 ? 0 : 1)) % 2 ? 'legs-a' : 'legs-b', T.plum);
  const near = v.near([0, 0, Z]);
  v.mass([{ at: [0.1, 0, Z - 0.16], r: [0.56, 0.62, 0.28] }, { at: [0.52, 0, Z - 0.1], r: [0.2, 0.36, 0.18] }], T.plum, { part: 'body', near: near - 0.05 });
  core(v, [0, 0, Z + 0.06], 0.4, near - 0.02);
  const top = solid(v, [0, 0, Z], [[0.62, 0], [0.62, 0.14], [0.5, 0.2], [-0.66, 0.26], [-0.74, 0.12], [-0.66, 0]], 0.98, T.team, { part: 'lid', k: 0.92, belt: 0.86, near, ghost: true });
  // two rows of keys on its back
  for (const [j, x] of [0.22, -0.28].entries()) for (const [i, y] of [-0.6, 0, 0.6].entries()) chip(v, [x, y, Z + 0.3 - x * 0.05], [0.2, 0.25, 0.08], i === 2 && !j ? T.brick : T.bone, { part: 'lid', near: top + 0.02 + 0.01 * v.near([x, y, 0]) });
  mark(v, [-0.76, 0, Z + 0.12], 0.2, top + 0.03);
  // one claw to hold, one claw to hit
  for (const y of [1, -1]) {
    const k = y > 0 ? 1.4 : 0.85;
    const part = y > 0 ? 'claw-r' : 'claw-l';
    const [elbow, at]: [V3, V3] = [[0.98, 0.92 * y, Z + 0.12], [1.08, 0.74 * y, 0.62]];
    const n = v.near(at) + 0.1;
    v.limb([0.46, 0.44 * y, Z - 0.1], elbow, 0.085, T.plum, { part, near: n - 0.02 });
    v.limb(elbow, at, 0.085, T.plum, { part, near: n - 0.01 });
    shard(v, add(at, [-0.06, 0, 0.12]), add(at, [0.46 * k, -0.06 * y, -0.42 * k]), 0.2 * k, T.team, { part, near: n, belly: 0.35 });
    shard(v, add(at, [0.02, 0, 0.12]), add(at, [0.62 * k, -0.04 * y, -0.14 * k]), 0.15 * k, T.bone, { part, near: n + 1e-3, belly: 0.4 });
  }
  const press = v.track('lid', 1.1, [{ t: 0, move: [0, 0, 0] }, { t: 0.14, move: [-0.04, 0, 0.2] }, { t: 0.3, move: [0, 0, -0.03] }, { t: 0.42, move: [0, 0, 0] }, { t: 1, move: [0, 0, 0] }]);
  return striking(groove(v, [{ part: 'lid', at: [0, 0, 0], loose: 0 }, { part: 'claw-r', at: [0.44, 0.44, Z], loose: 3 }, { part: 'claw-l', at: [0.44, -0.44, Z], loose: 3 }], { beat: 2.4, step: 0.46, hop: 0.06, sway: 2, idle: [beat(), ...stutter(3.5)], move: [beat(0.8)] }), [press]);
}

export const hotkey = b.unit({
  name: 'Hotkey', desc: 'A crab under a keyboard. One claw holds on, the other presses hard.',
  tier: 2, from: 'desktop', requires: ['home-2'],
  supply: 3, hp: 240, shields: 40, armor: 1, speed: 2.8, sight: 9, size: 'large', attributes: ['armored', 'mech'], openBack: 0.5,
  weapons: [{ name: 'Hard Press', damage: 28, cooldown: 1.15, range: 0.6, targets: 'ground', bonus: { armored: 8 } }],
  abilities: { drag: { name: 'Drag and Drop', fx: FX.error, desc: 'Drags an enemy to its claws and slows it for 3 seconds.', target: 'enemy', range: 5, cooldown: 26, effect: sequence(pull(4), status({ speed: -0.4 }, 3)) } },
  art: model(hotkeyArt),
  sound: { attack: S.thud, death: S.off, ready: S.click, ability: { drag: S.swoosh } },
});

// --- Web Crawler -------------------------------------------------------------------------

function crawlerArt(v: View): Clips {
  // a globe that hangs between its own knees
  const Z = 1.1;
  for (const y of [1, -1]) for (const [i, [kx, fx]] of ([[0.62, 1.1], [-0.06, -0.1], [-0.72, -1.2]] as const).entries())
    stilt(v, [kx * 0.3, 0.16 * y, Z - 0.3], [kx, 0.86 * y, Z + 0.86], [fx, 1.42 * y, 0], 0.08, (i + (y > 0 ? 0 : 1)) % 2 ? 'legs-a' : 'legs-b', T.graphite, T.team);
  const near = v.near([0, 0, Z]);
  v.mass([{ at: [0, 0, Z - 0.26], r: [0.36, 0.3, 0.22] }], T.graphite, { part: 'body', near: near - 0.01 });
  core(v, [0, 0, Z], 0.34, near);
  const oct = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [Math.cos(a) * 0.52, Math.sin(a) * 0.52] as const; });
  for (const y of [1, -1]) solid(v, [0, 0.25 * y, Z], oct, 0.23, T.team, { part: y > 0 ? 'lid-r' : 'lid-l', near: near + 0.02 + 0.03 * v.near([0, y, 0]), k: 0.66, belt: 0.2, ghost: y > 0 });
  mark(v, [-0.54, 0, Z + 0.04], 0.21, near + 0.08);
  const barrel = near + 0.09 * v.c;
  v.cyl([0.36, 0, Z - 0.22], [1.24, 0, Z - 0.32], 0.075, T.bone, { part: 'gun', near: barrel });
  v.cyl([0.3, 0, Z - 0.21], [0.62, 0, Z - 0.25], 0.13, T.graphite, { part: 'gun', near: barrel + 1e-3 });
  const lids = ['lid-r', 'lid-l'].map((part) => ({ part, at: [0, 0, 0] as V3, loose: 0 }));
  const kick = v.track('gun', 1.2, [{ t: 0, move: [0, 0, 0] }, { t: 0.2, move: [0.06, 0, 0] }, { t: 0.26, move: [-0.24, 0, 0.03] }, { t: 0.6, move: [0, 0, 0] }, { t: 1, move: [0, 0, 0] }]);
  return striking(groove(v, [...lids, { part: 'gun', at: [0, 0, Z], loose: 1 }], { beat: 3, step: 0.6, hop: 0.04, sway: 1.8, force: 0.2, idle: [beat(2.2), ...stutter(4.7)].slice(0, 2), move: [] }), [...gape(v, 1.2, { 'lid-r': [0, 0.3, 0.04], 'lid-l': [0, -0.3, 0.04] }), kick]);
}

export const webCrawler = b.unit({
  name: 'Web Crawler', desc: 'Goes everywhere on long legs, and shoots from the next page.',
  tier: 2, from: 'desktop', requires: ['home-2'], gas: 'high',
  supply: 2, hp: 80, shields: 30, armor: 0, speed: 3, sight: 11, size: 'medium', attributes: ['light', 'mech'], openBack: 0.5,
  weapons: [{ name: 'Long Link', fx: FX.error, damage: 34, cooldown: 2.6, range: 7, targets: 'ground', bonus: { light: 10 }, projectile: { speed: 34, look: 'beam' } }],
  abilities: { cobweb: { name: 'Dead Link', fx: FX.pixel, desc: 'A web that holds ground units for a moment.', target: 'point', range: 8, cooldown: 24, effect: zone(1.6, 3, 'enemies', status({ root: true }, 0.6), 0.5), research: 'longer-thread' } },
  art: model(crawlerArt),
  sound: { attack: S.bark, death: S.off, ready: S.munch, ability: { cobweb: S.paste } },
});
`;export{e as default};
