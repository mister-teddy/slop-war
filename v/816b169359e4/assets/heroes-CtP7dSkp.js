const e=`// The two the wood sends when asking nicely has been tried.
import { area, blink, damage, line, sequence, status, zone, type Clips } from '@slopwar/api';
import { add, folk, groove, visage, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { birch, bloom, crown, leaf, leafCloak, model, sash } from '../model.ts';

// --- The Antlered ------------------------------------------------------------------

function theAntleredArt(v: View): Clips {
  const f = folk(v, { skin: T.moose, torso: T.moose, legs: T.moose, feet: T.slate, hands: T.moose, s: 1.06, hip: 0.6, hunch: 0.24, bulk: 1.16, belly: 1.02, grip: [[0.4, 0.5, 0.06], [0.42, -0.46, 0.1]] });
  leafCloak(v, f, { len: 0.96, w: 0.56, rows: [T.plum, T.crimson, T.gold] });
  sash(v, f, 0.45);
  // a beard of moss and a long, patient face
  const H = add(f.head, [0.08, 0, -0.02]);
  const h = visage(v, H, { fur: T.moose, s: 1.14, r: [0.21, 0.2, 0.2], snout: { len: 0.32, r: 0.135, drop: 0.12, fill: T.stag, nose: C.nose }, ears: { shape: 'point', len: 0.2, w: 0.08, out: 1.5, back: 0.3, inner: '#c99a80' }, eyes: { r: 0.05, white: C.eye, iris: C.nose, at: [0.13, 0.15, 0.07], lid: T.moose[1], brow: 0.3 } });
  v.tube([h.at(0.12, 0, -0.2), h.at(0.16, 0, -0.42), h.at(0.08, 0, -0.62)], [0.11, 0.09, 0.02], T.moss, { part: 'head', near: h.on([1, 0, -0.2], 0.5) });
  // antlers like open hands, with lodgers
  for (const y of [1, -1]) {
    const P = (x: number, o: number, z: number): V3 => h.at(x, o * y, z);
    const near = v.near(P(-0.1, 0.5, 0.4)) + 0.01;
    v.tube([P(-0.03, 0.08, 0.15), P(-0.08, 0.26, 0.24), P(-0.1, 0.4, 0.34)], [0.06, 0.055, 0.06], T.bone, { part: 'head', near });
    v.face([P(-0.1, 0.3, 0.24), P(0.06, 0.44, 0.27), P(0.2, 0.5, 0.36), P(0.08, 0.53, 0.38), P(0.14, 0.66, 0.5), P(0.0, 0.62, 0.5), P(-0.02, 0.74, 0.66), P(-0.13, 0.63, 0.6), P(-0.22, 0.68, 0.78), P(-0.26, 0.54, 0.58), P(-0.32, 0.44, 0.46)], '#ecd9b4', { part: 'head', near: near + 1e-3, both: true, width: 0.034 });
    for (const [o1, z1] of [[0.58, 0.44], [0.6, 0.68]] as const) v.line(P(-0.12, 0.42, 0.34), P(-0.1, o1, z1), '#b89a70', 0.022, { part: 'head', near: near + 1.5e-3 });
    bloom(v, 'magnolia', P(-0.08, 0.5, 0.6), 0.16, [[0, 0]], { part: 'head', near: near + 2e-3 });
    const lamp = P(0.15, 0.5, 0.14);
    v.line(P(0.15, 0.49, 0.35), lamp, C.ink, 0.02, { part: 'head', near: near + 2e-3 });
    v.glow(lamp, 0.2, C.amber, { part: 'head', near: near + 3e-3 });
    v.mass([{ at: lamp, r: 0.055 }], ['#fff3c8', C.amber], { part: 'head', near: near + 4e-3 });
  }
  // a staff that is still a sapling, and would like to be put back
  const [r] = f.hands;
  const near = f.near[0] + 3e-3;
  const top = add(r, [0.08, 0.06, 0.8]);
  birch(v, [add(r, [-0.06, -0.02, -0.72]), r, top], [0.05, 0.055, 0.045], { part: 'arm-r', near, dashes: 4 });
  crown(v, add(top, [0, 0, 0.1]), 0.23, { part: 'arm-r', near: near + 2e-3, leaves: 0, fills: [T.rust, T.gold, T.linen] });
  for (const [x, y] of [[-0.12, 0.1], [0.12, -0.08], [0.02, 0.14]] as const) v.tube([add(r, [-0.06, -0.02, -0.68]), add(r, [-0.06 + x * 0.6, y * 0.7, -0.76]), add(r, [-0.06 + x, y, -0.86])], [0.03, 0.025, 0.012], T.root, { part: 'arm-r', near: near - 1e-3 });
  bloom(v, 'magnolia', add(top, [0, 0, 0.16]), 0.14, [[0, 0]], { part: 'arm-r', near: near + 3e-3 });
  // seeds of light in the other hand
  const l = f.hands[1];
  v.glow(add(l, [0.06, 0, 0.16]), 0.3, C.rune, { part: 'arm-l', near: f.near[1] + 3e-3 });
  leaf(v, add(l, [0.04, 0, 0.08]), add(l, [0.1, -0.04, 0.34]), 0.07, [1, 0.3, 0], C.rune, { part: 'arm-l', near: f.near[1] + 4e-3 });
  return groove(v, [{ part: 'head', at: add(f.chest, [0.05, 0, 0.12]), loose: 1.2 }, { part: 'arm-r', at: f.shoulders[0], loose: 1.3 }, { part: 'arm-l', at: f.shoulders[1], loose: 2 }, { part: 'cloak', at: f.shoulders[0], loose: 2.4 }], { beat: 3.6, step: 0.66, hop: 0.03, sway: 1.8, eyes: 'head', hit: 1.6, force: 0.7 });
}

export const theAntlered = b.unit({
  name: 'The Antlered',
  desc: 'Older than the path. Asks the roots to hold you, the rain to help him, and the saplings to do the rest.',
  tier: 1, from: 'moon-altar', hero: true, gas: 'normal',
  supply: 5, hp: 310, armor: 2, speed: 2.7, sight: 10, size: 'medium', attributes: ['bio', 'psionic'],
  energy: { max: 250, start: 110 },
  weapons: [{ name: 'Seed of Light', fx: FX.rain, damage: 19, cooldown: 1.6, range: 5.5, targets: 'both', projectile: { speed: 14, look: 'spirit' } }],
  abilities: {
    roots: {
      name: 'Hold Them', fx: FX.splinters, desc: 'Roots grab everyone in one spot for 3 seconds, 12 damage a second.',
      target: 'point', range: 7, energy: 75, cooldown: 9, autocast: true,
      effect: area(2, 'enemies', status({ root: true, dot: 12 }, 3)),
    },
    saplings: {
      name: 'Volunteers', fx: FX.leaves, desc: 'Three Treelings step out of the wood for 40 seconds.',
      target: 'self', energy: 90, cooldown: 25, level: 3, autocast: true,
      effect: b.summon('treeling', 3, 40),
    },
    rain: {
      name: 'Warm Rain', fx: FX.rain, desc: 'It rains on one place for 10 seconds. Friends in it heal 22 a second.',
      target: 'point', range: 8, energy: 150, cooldown: 90, level: 5, autocast: true,
      effect: zone(4, 10, 'allies', status({ hot: 22 }, 0.6)),
    },
  },
  art: model(theAntleredArt),
  sound: { attack: S.bell, death: S.bellow, ready: S.horn, ability: { roots: S.creak, saplings: S.rustle, rain: S.drip } },
});

// --- Silver Lynx -------------------------------------------------------------------

function silverLynxArt(v: View): Clips {
  const f = folk(v, { skin: T.lynx, torso: T.plum, legs: T.plum, feet: T.lynx, hands: T.lynx, s: 0.98, hip: 0.68, hunch: 0.06, bulk: 0.82, belly: 0.86, arm: 0.95, grip: [[0.12, 0.46, 0.08], [0.58, -0.18, 0.12]] });
  leafCloak(v, f, { len: 0.98, w: 0.46, rows: [T.plum, T.plum, T.silver] });
  sash(v, f, 0.33);
  // silver at the shoulders and knees
  for (const [i, sh] of f.shoulders.entries()) leaf(v, add(sh, [0, 0, 0.12]), add(sh, [0, i ? -0.34 : 0.34, -0.06]), 0.15, [0, i ? -0.4 : 0.4, 1], T.silver, { part: i ? 'arm-l' : 'arm-r', near: v.near(sh) + 0.16 });
  const H = add(f.head, [0.03, 0, 0]);
  const h = visage(v, H, { fur: T.lynx, s: 1.02, r: [0.24, 0.23, 0.22], cheeks: T.silver, snout: { len: 0.09, r: 0.085, drop: 0.07, fill: T.silver, nose: '#d98a94' }, ears: { shape: 'point', len: 0.28, w: 0.13, out: 0.5, back: 0.1, inner: '#c9a6b8' }, eyes: { r: 0.062, white: '#8ff0ff', iris: C.nose, at: [0.16, 0.12, 0.06], brow: 0.6, lid: T.lynx[1] } });
  for (const y of [1, -1]) {
    v.line(h.at(-0.07, 0.26 * y, 0.4), h.at(-0.09, 0.29 * y, 0.5), C.ink, 0.055, { part: 'head', near: h.near + 1e-3 });
    // the whiskers of rank
    v.blade(h.at(0.02, 0.2 * y, -0.06), h.at(-0.06, 0.42 * y, -0.3), 0.075, [1, 0.3 * y, 0], T.silver, { part: 'head', near: h.near - 1e-3 });
  }
  v.hoop(h.at(-0.02, 0, 0.12), [-0.3, 0, 1], 0.245, T.gold[0], 0.05, { part: 'head', near: h.near + 6e-3 });
  if (v.sees([1, 0, 0.2]) > 0) v.disc(h.at(0.24, 0, 0.16), [1, 0, 0.3], 0.06, C.moon, { part: 'head', near: h.near + 7e-3, stroke: v.ink, width: 0.022 });
  bloom(v, 'edelweiss', h.at(-0.02, 0, 0.17), 0.13, [[-0.2, 0], [0.2, 0]], { part: 'head', near: h.near + 0.3 });
  bloom(v, 'edelweiss', add(f.chest, [0, 0, -0.3]), 0.12, [[-0.16, 0], [0.16, 0.02]], { part: 'body', near: f.body + 0.6 });
  // a bow cut out of the moon
  const [r, l] = f.hands;
  const near = f.near[1] + 4e-3;
  const bow: V3[] = [add(l, [-0.3, -0.04, 0.78]), add(l, [0.02, -0.04, 0.54]), add(l, [0.14, 0, 0]), add(l, [0.02, 0.04, -0.46]), add(l, [-0.3, 0.02, -0.66])];
  v.glow(l, 0.62, '#9fdcff', { part: 'arm-l', near: near - 2e-3 });
  v.tube(bow, [0.012, 0.07, 0.1, 0.07, 0.012], T.silver, { part: 'arm-l', near });
  for (const k of [0, 4]) v.line(k ? r : bow[0]!, k ? bow[4]! : r, C.moon, 0.018, { part: 'arm-l', near: near - 1e-3 });
  for (const d of [-0.1, 0, 0.1]) v.line(add(r, [0, 0, 0]), add(l, [0.36, 0.02, d * 1.6]), C.moon, 0.034, { part: 'arm-l', near: near + 1e-3 });
  // a bobbed tail
  v.mass([{ at: add(f.hips, [-0.32, 0, 0.02]), r: [0.12, 0.09, 0.09] }], T.lynx, { part: 'body', near: v.near(add(f.hips, [-0.34, 0, 0])) });
  return groove(v, [{ part: 'head', at: add(f.chest, [0, 0, 0.16]), loose: 1.3 }, { part: 'arm-l', at: f.shoulders[1], loose: 0.9 }, { part: 'arm-r', at: f.shoulders[0], loose: 1.2 }, { part: 'cloak', at: f.shoulders[0], loose: 2.8 }], { beat: 2.8, step: 0.4, hop: 0.08, sway: 2, eyes: 'head', hit: 1.4, force: 0.6 });
}

export const silverLynx = b.unit({
  name: 'Silver Lynx',
  desc: 'Hunts by moonlight, misses by appointment. Everyone aims better when she is watching.',
  tier: 1, from: 'moon-altar', hero: true, gas: 'low',
  supply: 5, hp: 255, armor: 1, speed: 3.2, sight: 11, size: 'medium', attributes: ['bio'],
  energy: { max: 200, start: 90 },
  weapons: [{ name: 'Moon Bow', fx: FX.moon, damage: 22, cooldown: 1.4, range: 6.5, targets: 'both', projectile: { speed: 22, look: 'beam' } }],
  aura: { radius: 6, affects: 'allies', status: { damage: 0.1 }, fx: FX.moon },
  abilities: {
    volley: {
      name: 'Straight Through', fx: FX.moon, desc: 'One arrow that does not stop: 50 damage to everyone in a line.',
      target: 'point', range: 8, energy: 75, cooldown: 8, autocast: true,
      effect: line(9, 0.7, 'enemies', damage(50)),
    },
    step: {
      name: 'Moonstep', fx: FX.moon, desc: 'Gone from here, there already, and hard to see for 3 seconds.',
      target: 'point', range: 7, energy: 50, cooldown: 16, level: 3,
      effect: sequence(blink(7), status({ cloak: true }, 3)),
    },
    stars: {
      name: 'Falling Stars', fx: FX.moon, desc: 'The sky comes down on one place for 6 seconds: 30 damage a second.',
      target: 'point', range: 9, energy: 150, cooldown: 90, level: 5, autocast: true,
      effect: zone(3.5, 6, 'enemies', damage(15)),
    },
  },
  art: model(silverLynxArt),
  sound: { attack: S.bow, death: S.sigh, ready: S.purr, ability: { volley: S.bow, step: S.gust, stars: S.bell } },
});
`;export{e as default};
