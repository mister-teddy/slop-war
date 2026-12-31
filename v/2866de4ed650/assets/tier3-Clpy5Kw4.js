const n=`// The great ones: planet oyster, eclipse shark, the Star Whale, the World Turtle and the Aurora Serpent.
import { area, barrier, cone, damage, heal, pull, push, radialGradient, sequence, status, type Clips, type Track } from '@slopwar/api';
import { b } from '../ids.ts';
import { UP, add, along, bob3, driftClips, fade, falls, flash, hide, mid, mul, poly, pulse, recoil3, sub, sway, throb, unit, type Profile, type V3, type View } from '@slopwar/api/kit';
import { C, FX, S, T } from '../art.ts';
import { NIGHT, SLEEK, beads, eye, girth, globe, hover, model, nebula, ring, skinStars, sparkle, starfield, strew, swimmer } from '../model.ts';

// --- Eclipse Shark -----------------------------------------------------------------

function hammerheadArt(v: View): Clips {
  hover(v, 1.25, C.gold);
  const [tail, nose]: [V3, V3] = [[-1.16, 0, 0.92], [0.78, 0, 0.9]];
  const host = swimmer(v, { tail, nose, r: 0.46, fill: T.deep, fluke: 1.15, eye: 0, stars: 6, tailPart: 'tail', light: C.gold });
  const profile = SLEEK.map(([t, r]): readonly [number, number] => [t, r * 0.466]);
  v.gores(tail, sub(nose, tail), profile, 8, [null, T.team, T.team, T.team, null, null, null, null], { part: 'body', near: host + 5e-4, from: 0.2, to: 0.96 });
  v.tube([[-0.02, 0, 1.3], [-0.42, 0, 1.86]], [0.1, 0.015], T.team, { part: 'body', near: v.onto(host, UP, 6) });
  v.blade([0.12, 0, 1.28], [-0.56, 0, 1.98], 0.24, [0, 1, 0], T.team, { part: 'body', at: 0.3, near: v.onto(host, UP, 7), vein: C.gold });
  for (const y of [1, -1]) {
    v.blade([0.24, 0.36 * y, 0.8], [-0.3, 1.14 * y, 0.56], 0.2, [0.1, 0.3 * y, 1], T.team, { part: y > 0 ? 'fin-r' : 'fin-l', at: 0.4, vein: C.gold });
    for (const x of [0.36, 0.48, 0.6]) v.curve([[x, 0.42 * y, 1.02], [x - 0.05, 0.48 * y, 0.88], [x, 0.4 * y, 0.72]], C.cyan, 0.028, { part: 'body', near: v.onto(host, [0, y, 0], 5) });
  }
  // a crescent for a head, and the eclipse it holds
  const at = v.near([0.95, 0, 0.95]) + 0.1;
  for (const y of [1, -1]) v.tube([[0.72, 0, 0.96], [0.82, 0.42 * y, 0.98], [1.12, 0.78 * y, 1.02], [1.5, 0.8 * y, 1.06]], [0.29, 0.25, 0.17, 0.012], T.moon, { part: 'head', near: at + 1e-3 * y });
  v.mass([{ at: [0.8, 0, 0.98], r: [0.22, 0.3, 0.27] }], T.moon, { part: 'head', near: at + 2e-3, outline: false });
  for (const y of [1, -1]) eye(v, at + 3e-3, [1.02, 0.6 * y, 1.17], [0.4, 0.2 * y, 0.85], 0.105, C.pink, 'head');
  const sun: V3 = [1.26, 0, 1.0];
  v.glow(sun, 0.56, C.gold, { part: 'corona', near: at + 0.02 });
  v.mass([{ at: sun, r: 0.25 }], [C.white, C.gold], { part: 'corona', near: at + 0.021, outline: false });
  v.mass([{ at: sun, r: 0.2 }], C.void, { part: 'corona', near: at + 0.022, outline: false });
  v.tube([[1.4, 0, 1.0], [1.9, 0, 1.0], [2.4, 0, 1.0]], [0.1, 0.07, 0.01], fade(v, [1.4, 0, 1], [2.4, 0, 1], [C.white, \`\${C.gold}00\`]), { part: 'lance', stroke: false, near: at + 0.03 });
  return driftClips(v, ['body', 'head', 'corona'], { period: 2.2, parts: ['tail', 'fin-r', 'fin-l'], hidden: ['lance'], idle: [sway('tail', 1.8, 6), sway('fin-r', 2.2, 4), sway('fin-l', 2.2, -4)], move: [sway('tail', 0.55, 11), sway('fin-r', 1.1, 7), sway('fin-l', 1.1, -7)], attack: [throb('corona', 0.75, 1.35), v.track('lance', 1.5, [{ t: 0, alpha: 1, scale: 1 }, { t: 0.14, alpha: 1, scale: 1.1 }, { t: 0.32, alpha: 0, scale: 0.6 }, { t: 1, alpha: 0 }]), recoil3(v, 'head', 1.5, 0.1), recoil3(v, 'body', 1.5, 0.06)] });
}

export const hammerhead = b.unit({
  name: 'Eclipse Shark',
  desc: 'Holds an eclipse between the horns of its head. The light goes through a whole line.',
  tier: 3, from: 'abyss-forge',
  supply: 4, hp: 260, shields: 180, armor: 2, speed: 3.15, sight: 10, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Eclipse Lance', fx: FX.solar, damage: 26, cooldown: 1.5, range: 6, targets: 'ground', bonus: { armored: 22 }, line: { width: 0.5 } }],
  abilities: {
    ram: {
      name: 'Corona', fx: FX.solar, desc: 'One burst of light: everything in front is hurt and thrown back 3 tiles.',
      target: 'enemy', range: 2, cooldown: 20,
      effect: cone(2.5, 90, 'enemies', sequence(damage(20), push(3))),
    },
  },
  art: model(hammerheadArt),
  sound: { attack: S.eclipse, death: S.fade, ready: S.eclipse, ability: { ram: S.nova } },
});

// --- Star Whale --------------------------------------------------------------------

const WHALE: Profile = [[0, 0.06], [0.16, 0.2], [0.42, 0.66], [0.68, 0.98], [0.82, 0.92], [0.92, 0.68], [0.98, 0.36], [1, 0.1]];
/** A piece of the night in the shape of a whale. It comes in five shoals of stars, \`s0\` at the head, that swim one after the other. */
function whaleArt(v: View): Clips {
  const [tail, nose]: [V3, V3] = [[-1.75, 0, 1.34], [1.4, 0, 1.0]];
  const [r, d] = [0.8, sub(nose, tail)];
  const skin = WHALE.map(([t, q]): readonly [number, number] => [t, q * r]);
  const shoal = (t: number): string => \`s\${4 - Math.min(4, Math.floor(t * 5))}\`;
  const host = v.near(add(tail, mul(d, 0.5)));
  // light that spills past it, the night itself, and the nebula inside
  for (const [t, q, color] of [[0.74, 1.4, '#4f6dff'], [0.44, 1.2, '#5a5dff'], [0.14, 0.8, '#3f9dff']] as const) nebula(v, add(tail, mul(d, t)), q, color, host - 0.4, shoal(t));
  const night = fade(v, add(mid(tail, nose), [0, 0, r]), add(mid(tail, nose), [0, 0, -r]), NIGHT);
  for (const k of [0, 1, 2, 3, 4]) {
    const [a, b] = [Math.max(0, k / 5 - 0.04), Math.min(1, (k + 1) / 5 + 0.04)];
    const cut = [a, ...WHALE.map(([t]) => t).filter((t) => t > a && t < b), b].map((t): readonly [number, number] => [(t - a) / (b - a), girth(skin, t)]);
    v.paint(host, [{ part: shoal(k / 5 + 0.1), shape: 'poly', points: v.outline(add(tail, mul(d, a)), mul(d, b - a), cut), fill: night }]);
  }
  for (const [t, q, color] of [[0.8, 0.62, '#3d49e0'], [0.62, 0.78, '#a63be0'], [0.4, 0.5, '#2f6bff']] as const) nebula(v, add(tail, mul(d, t)), q, color, host + 5e-4, shoal(t));
  const inside = skinStars(v, tail, d, skin, 64, 0.026);
  const [[ax, ay], [bx, by]] = [v.at(tail), v.at(nose)];
  const edge = beads(v.outline(tail, d, skin), 80).map((at, i) => ({ at, r: 0.026 + 0.022 * strew(i, 2), t: ((at[0] - ax) * (bx - ax) + (at[1] - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2) }));
  for (const s of ['s0', 's1', 's2', 's3', 's4']) {
    starfield(v, inside.filter(({ t }) => shoal(t) === s).map(({ at, r: q }) => [at, q]), host + 1e-3, s, [C.white, C.cyan, C.white, C.pink]);
    starfield(v, edge.filter(({ t }) => shoal(Math.max(0, t)) === s).map(({ at, r: q }) => [at, q]), host + 2e-3, s, ['team-light', 'team-light', C.white]);
  }
  const p = (t: number, g: number, y: number): V3 => {
    const k = Math.max(1, WHALE.findIndex(([x]) => x >= t));
    const [[a, q], [b, w]] = [WHALE[k - 1]!, WHALE[k]!];
    const s = r * (q + ((w - q) * (t - a)) / (b - a));
    return add(add(tail, mul(d, t)), [0, Math.cos(g) * s * y, Math.sin(g) * s]);
  };
  const row = (n: number, at: (k: number) => V3, size: number): [V3, number][] => Array.from({ length: n }, (_, i) => [at(i / (n - 1)), size * (0.7 + 0.6 * strew(i, 2))]);
  for (const y of [1, -1]) {
    // folds of its throat and the line of its mouth, dotted
    for (const [i, g] of [-0.55].entries()) if (v.sees([0.1, Math.cos(g) * y, Math.sin(g)]) > 0) starfield(v, row(12, (k) => p(0.94 - k * 0.42, g * (0.85 + k * 0.15), y), 0.022), host + 2e-3, i ? 's1' : 's0');
    if (v.sees([0.3, 0.9 * y, 0.1]) > 0) {
      starfield(v, row(8, (k) => p(0.985 - k * 0.2, 0.04 + 0.12 * Math.sin(k * Math.PI), y), 0.024), host + 2e-3, 's0', ['team-light']);
      v.glow(p(0.8, 0.26, y), 0.17, C.cyan, { part: 's0', near: host + 3e-3 });
      sparkle(v, p(0.8, 0.26, y), 0.11, host + 4e-3, 's0');
    }
    // fins and flukes, dotted along their edges
    const leaf = (a: V3, b: V3, w: V3, n: number, part: string): void => {
      const near = v.near(mid(a, b)) + 0.02;
      const edge = (k: number, q: number): V3 => add(add(a, mul(sub(b, a), k)), mul(w, q * Math.sin(Math.PI * k ** 0.8)));
      v.paint(near, [{ part, shape: 'poly', points: [...[0, 0.15, 0.3, 0.5, 0.7, 0.86, 1].map((k) => v.at(edge(k, 1))), ...[0.86, 0.7, 0.5, 0.3, 0.15].map((k) => v.at(edge(k, -1)))], fill: 'team-dark', stroke: 'team-light', width: 0.03 }]);
      starfield(v, [...row(n, (k) => edge(k, 1), 0.03), ...row(n, (k) => edge(k, -1), 0.03)], near + 1e-3, part, ['team-light', C.white]);
      starfield(v, Array.from({ length: 4 }, (_, i): [V3, number] => [edge(0.2 + 0.7 * strew(i, 0), 1.4 * strew(i, 1) - 0.7), 0.022]), near + 2e-3, part);
    };
    leaf([-1.68, 0.02 * y, 1.34], [-2.36, 0.88 * y, 1.62], [0.2, 0.17 * y, 0], 8, 'tail');
    leaf([0.5, 0.6 * y, 0.74], [-0.3, 1.62 * y, 0.52], [0.22, 0.17 * y, 0], 8, 'fins');
  }
  // the brightest of them make a constellation along its back
  const chart: V3[] = [[1.3, 0, 1.24], [0.74, 0.1, 1.8], [0.1, -0.08, 1.94], [-0.5, 0.06, 1.78], [-1.1, 0, 1.58], [-1.68, 0, 1.4]];
  chart.slice(1).forEach((b, i) => v.line(chart[i]!, b, '#ffffff70', 0.016, { part: \`s\${Math.min(4, i)}\`, near: host + 5e-3 }));
  chart.forEach((at, i) => {
    if (i % 2) v.glow(at, 0.22, C.cyan, { part: \`s\${Math.min(4, i)}\`, near: host + 6e-3 });
    sparkle(v, at, 0.12 + (i % 3) * 0.04, host + 7e-3, \`s\${Math.min(4, i)}\`);
  });
  const swim = (t: number, up: number, roll: number): Track[] => [
    ...['s0', 's1', 's2', 's3', 's4'].map((part, i) => v.track(part, t, [0, 0.25, 0.5, 0.75].map((k) => {
      const g = (k - i * 0.13) * Math.PI * 2;
      return { t: k, move: [0.02 * Math.cos(g) * i, 0, up * (0.5 + i * 0.28) * Math.sin(g)] as V3 };
    }))),
    v.dance('tail', [-1.68, 0, 1.34], t, [0, 0.25, 0.5, 0.75].map((k) => {
      const g = (k - 0.68) * Math.PI * 2;
      return { t: k, turn: roll * Math.cos(g), stretch: 1 + 0.16 * Math.cos(g), move: [0, 0, up * 1.75 * Math.sin(g)] as V3 };
    })),
    v.dance('fins', [0.4, 0, 0.74], t, [{ t: 0.1, stretch: 1.22 }, { t: 0.6, stretch: 0.8 }]),
  ];
  return { idle: swim(4, 0.05, 6), move: swim(1.9, 0.09, 12), attack: swim(1.5, 0.12, 8), death: ['s0', 's1', 's2', 's3', 's4', 'tail', 'fins'].map((part, i) => v.track(part, 1.2, [{ t: 0, move: [0, 0, 0], alpha: 1, scale: 1 }, { t: 1, move: [0.3 - i * 0.1, (i % 3) * 0.2 - 0.2, 0.1 + (i % 2) * 0.3], alpha: 0, scale: 1.5 }])) };
}

export const whale = b.unit({
  name: 'Star Whale',
  desc: 'A constellation that came down. No other flyer can match it, and few can catch it napping.',
  tier: 3, from: 'skyreef', requires: ['leviathan-sanctum'],
  air: true, supply: 6, hp: 560, shields: 480, armor: 3, speed: 2, sight: 12, size: 'massive', attributes: ['armored', 'bio', 'massive'],
  weapons: [{ name: 'Starsong', fx: FX.nebula, damage: 30, cooldown: 1.5, range: 7, targets: 'both' }],
  abilities: {
    shoal: {
      name: 'Falling Stars', desc: 'Spark Minnows pour out and fight for 20 seconds.',
      target: 'self', cooldown: 20, autocast: true,
      effect: b.summon('minnow', 6, 20),
    },
    song: {
      name: 'Mending Song', fx: FX.mend, desc: 'Restores 40 hp to nearby allies.',
      target: 'self', cooldown: 45,
      effect: area(4, 'allies', heal(40)),
    },
  },
  art: model(whaleArt, 1.34),
  sound: { attack: S.whale, death: S.fade, ready: S.whale, ability: { shoal: S.twinkle, song: S.choir } },
});

// --- World Turtle ------------------------------------------------------------------

function turtleArt(v: View): Clips {
  hover(v, 1.5, C.mint);
  for (const y of [1, -1]) {
    v.blade([0.5, 0.6 * y, 0.72], [0.62, 1.86 * y, 0.5], 0.3, [0.1, 0.2 * y, 1], T.nebula, { part: y > 0 ? 'legs-a' : 'legs-b', at: 0.4, bend: [0.3, 0, 0.1], vein: C.cyan });
    v.blade([-0.8, 0.5 * y, 0.7], [-1.5, 1.1 * y, 0.5], 0.2, [-0.1, 0.1 * y, 1], T.nebula, { part: y > 0 ? 'legs-b' : 'legs-a', at: 0.5, vein: C.cyan });
  }
  v.tube([[0.8, 0, 0.8], [1.16, 0, 0.92], [1.34, 0, 1.12]], [0.28, 0.24, 0.24], T.nebula, { part: 'head' });
  const skull = v.mass([{ at: [1.5, 0, 1.2], r: [0.38, 0.32, 0.29] }], T.nebula, { part: 'head' });
  for (const y of [1, -1]) eye(v, skull, [1.62, 0.25 * y, 1.29], [0.5, 0.8 * y, 0.3], 0.105, C.gold, 'head');
  v.curve([[1.72, 0.22, 1.08], [1.88, 0, 1.06], [1.72, -0.22, 1.08]], v.ink, 0.03, { part: 'head', near: v.onto(skull, [1, 0, 0], 4) });
  // the plastron, then a world for a shell
  v.lathe([-0.08, 0, 0.5], [0, 0, 0.36], [[0, 0.8], [0.5, 1.08], [1, 1.12]], T.nebula, { part: 'body', near: v.near([-0.08, 0, 0.62]) });
  const c: V3 = [-0.08, 0, 0.86];
  const world = v.lathe(c, [0, 0, 1.0], [[0, 1.06], [0.3, 1.0], [0.62, 0.8], [0.86, 0.5], [1, 0.12]], T.team, { part: 'body', near: v.near([-0.08, 0, 1.0]) });
  const land = (x: number, y: number, z: number, s: number, color: \`#\${string}\`): void => {
    const n = unit([x, y, z]);
    v.disc(add(c, [n[0] * 1.03, n[1] * 1.03, n[2] * 0.98]), n, s, color, { part: 'body', near: v.onto(world, n, 2) });
  };
  for (const [x, y, z, s] of [[0.6, 0.7, 0.7, 0.24], [0.8, 0.45, 0.5, 0.17], [-0.5, 0.75, 0.75, 0.26], [-0.8, 0.5, 0.45, 0.17], [0.6, -0.7, 0.8, 0.25], [-0.6, -0.7, 0.6, 0.22], [0.05, 0.95, 0.35, 0.16], [0.9, -0.2, 0.45, 0.18]] as const) land(x, y, z, s, C.mint);
  for (const [x, y, z, s] of [[0.15, 0.15, 1, 0.3], [0.3, 0.9, 0.8, 0.12], [-0.2, -0.9, 0.9, 0.13], [0.9, 0.1, 0.8, 0.13], [-0.9, 0.1, 0.8, 0.14]] as const) land(x, y, z, s, '#ffffffd8');
  const tilt: V3 = [0.16, 0.1, 1];
  for (const [k, w, a, b] of [[1.5, 0.15, C.gold, '#ff9f6b'], [1.72, 0.06, C.star, C.pink]] as const) ring(v, world + 0.02, [-0.08, 0, 1.08], tilt, k, w, [a, b], 'ring');
  v.glow([-0.3, 0, 2.34], 0.42, C.star, { part: 'moon', near: 8 });
  globe(v, [-0.3, 0, 2.34], 0.23, T.moon, [[[0.4, 0.6, 0.6], 0.3, '#c9bce8'], [[-0.3, 0.8, 0.2], 0.22, '#c9bce8'], [[0.7, -0.4, 0.5], 0.24, '#c9bce8']], 'moon', 8.01);
  return driftClips(v, ['body', 'head', 'ring'], { period: 3.2, up: 0.05, parts: ['moon', 'legs-a', 'legs-b'], idle: [bob3(v, 'moon', 2.3, 0.12), sway('legs-a', 3.2, 4), sway('legs-b', 3.2, -4), throb('hover', 3.2, 0.9)], move: [bob3(v, 'moon', 1.4, 0.14), sway('legs-a', 1.3, 10), sway('legs-b', 1.3, -10)], attack: [throb('moon', 1, 1.4), recoil3(v, 'body', 1.4, 0.06)] });
}

export const turtle = b.unit({
  name: 'World Turtle',
  desc: 'Carries a whole world, ring and moon included. Its moon shoots, and shows what is hidden. Only one can exist.',
  tier: 3, from: 'abyss-forge', limit: 1, gas: 'high',
  supply: 8, hp: 500, shields: 350, armor: 3, speed: 2.25, sight: 12, size: 'massive', attributes: ['armored', 'bio', 'massive', 'psionic'], detector: true,
  weapons: [{ name: 'Moon Shot', damage: 30, cooldown: 1.6, range: 8, targets: 'both', splash: { radius: 1, falloff: 'linear' }, projectile: { speed: 12, look: 'orb' } }],
  abilities: {
    sanctuary: {
      name: 'Atmosphere', desc: 'Every ally within 4 tiles gets a 100-point barrier for 8 seconds.',
      target: 'self', cooldown: 60,
      effect: area(4, 'allies', barrier(100, 8)),
    },
    undertow: {
      name: 'Gravity Well', fx: FX.dark, desc: 'Drags enemies 3 tiles toward its centre and slows them for 4 seconds.',
      target: 'point', range: 10, cooldown: 45,
      effect: area(3, 'enemies', sequence(pull(3), status({ speed: -0.5 }, 4))),
    },
  },
  art: model(turtleArt),
  sound: { attack: S.moonshot, death: S.fade, ready: S.deep, ability: { sanctuary: S.chime, undertow: S.vortex } },
});

// --- Planet Oyster -----------------------------------------------------------------

function oysterArt(v: View): Clips {
  hover(v, 0.95, C.pink);
  // a small world, open along its equator
  const c: V3 = [-0.06, 0, 0.72];
  const bowl: Profile = [[0, 0.12], [0.3, 0.44], [0.7, 0.62], [1, 0.68]];
  const host = v.lathe([-0.06, 0, 0.18], [0, 0, 0.54], bowl, T.team, { part: 'body' });
  for (const [g, z, s, col] of [[0.5, 0.5, 0.13, C.mint], [1.3, 0.42, 0.16, C.mint], [2.4, 0.5, 0.14, C.mint], [-0.6, 0.46, 0.14, C.mint], [-1.6, 0.5, 0.13, C.mint], [1.9, 0.6, 0.07, C.star], [0.0, 0.4, 0.08, C.star]] as const) {
    const n: V3 = [Math.cos(g), Math.sin(g), -0.4];
    v.disc([-0.06 + Math.cos(g) * 0.6, Math.sin(g) * 0.6, z], n, s, col, { part: 'body', near: v.onto(host, n, 2) });
  }
  const [x, y] = v.at(c);
  v.disc(c, UP, 0.68, radialGradient(x, y, 0.68, ['#ffb0ea', '#3a1468']), { part: 'body', near: host + 3e-3, stroke: C.gold, width: 0.05 });
  // the lid, tipped back
  const lid = v.near([-0.6, 0, 1.0]) - 0.04;
  const n = unit([0.86, 0, 0.42]);
  const hinge: V3 = [-0.54, 0, 1.14];
  v.lathe(hinge, mul(n, -0.46), [[0, 0.68], [0.4, 0.6], [0.8, 0.34], [1, 0.08]], T.team, { part: 'lid', near: lid });
  for (const [a, b, s] of [[0.3, 0.44, 0.14], [-0.34, 0.3, 0.12], [0.05, 0.56, 0.1]] as const) v.disc(add(hinge, [-0.34, a, b - 0.36]), [-0.9, a, 0.2], s, C.mint, { part: 'lid', near: v.onto(lid, [-0.9, a, 0.2], 2) });
  const [p, q] = v.at(hinge);
  v.disc(hinge, n, 0.66, radialGradient(p, q, 0.66, ['#ff8be6', '#2a1468']), { part: 'lid', near: v.onto(lid, n, 3), stroke: C.gold, width: 0.05 });
  // its core
  const heart: V3 = [0.0, 0, 0.94];
  v.glow(heart, 0.6, C.star, { part: 'core', near: host + 0.3 });
  const core = globe(v, heart, 0.25, T.sun, [], 'core', host + 0.301);
  ring(v, core + 0.01, heart, [0.2, 0.1, 1], 0.42, 0.045, [C.white, C.cyan], 'core');
  for (const s of [1, -1]) {
    v.tube([[0.44, 0.24 * s, 0.76], [0.54, 0.27 * s, 0.94]], [0.05, 0.04], T.nebula, { part: 'head', near: host + 0.4 });
    const e = globe(v, [0.56, 0.27 * s, 1.0], 0.105, C.cyan, [], 'head', host + 0.41);
    v.disc([0.65, 0.29 * s, 1.02], [1, 0.15 * s, 0.3], 0.055, C.void, { part: 'head', near: v.onto(e, [1, 0.15 * s, 0.3], 2) });
  }
  return driftClips(v, ['body', 'lid', 'head'], { period: 2.4, parts: ['core'], idle: [bob3(v, 'core', 1.3, 0.08)], move: [bob3(v, 'core', 0.7, 0.08)], attack: [v.track('lid', 0.8, [{ t: 0, pitch: 0 }, { t: 0.2, pitch: 14, move: [-0.1, 0, 0.06] }, { t: 1, pitch: 0 }]), throb('core', 0.4, 1.5), recoil3(v, 'body', 0.8, 0.12)] });
}

export const oyster = b.unit({
  name: 'Planet Oyster',
  desc: 'A small world that opens along its equator and fires its own core.',
  tier: 3, from: 'abyss-forge', gas: 'high',
  supply: 3, hp: 100, shields: 100, armor: 1, speed: 3.15, sight: 9, size: 'medium', attributes: ['armored', 'bio'],
  abilities: {
    shot: {
      name: 'Neutron Pearl', fx: FX.nebula, desc: 'Fires a pearl you steer. It bursts after 2 seconds, hurting friend and foe.',
      target: 'self', cooldown: 21,
      effect: b.summon('pearl', 1, 2.1),
    },
  },
  art: model(oysterArt),
  sound: { death: S.fade, ready: S.rock, ability: { shot: S.moonshot } },
});

// --- Aurora Serpent ----------------------------------------------------------------

function oarfishArt(v: View): Clips {
  const spine: V3[] = [[-2.35, 0.2, 1.0], [-1.7, -0.44, 1.2], [-0.95, 0.42, 1.06], [-0.2, -0.36, 1.26], [0.55, 0.24, 1.22], [1.2, 0, 1.42]];
  const lit = [C.mint, C.cyan, C.mint, C.pink] as const;
  // the aurora: tall curtains of light over a frill in the team colour
  const crest = (t: number): V3 => add(along(spine, t), [-0.24, 0, 0.5 + 0.85 * Math.sin(t * Math.PI) ** 0.6 + 0.14 * Math.sin(t * 21)]);
  for (const [part, from, to] of [['c', 0.02, 0.36], ['b', 0.3, 0.7], ['a', 0.64, 0.98]] as const) {
    const ts = Array.from({ length: 11 }, (_, i) => from + ((to - from) * i) / 10);
    const near = v.near(along(spine, (from + to) / 2));
    ts.slice(1, 10).forEach((t, i) => {
      if (i % 2) return;
      const [p, q] = [along(spine, t), crest(t)];
      const w = (to - from) / 9;
      poly(v, [along(spine, t - w), along(spine, t + w), crest(t + w), crest(t - w)], fade(v, p, q, [\`\${lit[i % 4]!}d8\`, \`\${lit[(i + 2) % 4]!}00\`]), { part: \`aurora-\${part}\`, stroke: false, near: near - 0.02 });
    });
    poly(v, [...ts.map((t) => along(spine, t)), ...[...ts].reverse().map((t, i) => add(along(spine, t), [-0.08, 0, i % 2 ? 0.46 : 0.34]))], fade(v, [0, 0, 1], [0, 0, 1.8], ['team-dark', 'team-light']), { part, near: near - 0.01 });
  }
  const piece = (from: number, to: number, r: number[], part: string): void => {
    const pts = [0, 0.33, 0.67, 1].map((k) => along(spine, from + (to - from) * k));
    const near = v.near(along(spine, (from + to) / 2));
    v.tube(pts, r, T.deep, { part, near });
    v.curve([0.05, 0.35, 0.65, 0.95].map((k) => add(along(spine, from + (to - from) * k), [v.s * 0.1, v.c * 0.1, 0])), C.cyan, 0.035, { part, near: near + 1e-3 });
    for (const k of [0.2, 0.5, 0.8]) v.disc(add(along(spine, from + (to - from) * k), [v.s * 0.12, v.c * 0.12, 0.05]), [v.s, v.c, 0.5], 0.03, C.star, { part, near: near + 2e-3 });
  };
  piece(0, 0.38, [0.03, 0.14, 0.18, 0.2], 'c');
  piece(0.34, 0.72, [0.19, 0.22, 0.24, 0.25], 'b');
  piece(0.68, 1, [0.24, 0.25, 0.25, 0.24], 'a');
  const skull = v.lathe([1.02, 0, 1.38], [0.86, 0, 0.06], [[0, 0.24], [0.3, 0.33], [0.7, 0.24], [1, 0.1]], T.deep, { part: 'head', near: v.near([1.4, 0, 1.4]) + 0.1 });
  v.lathe([1.24, 0, 1.22], [0.6, 0, -0.06], [[0, 0.14], [0.5, 0.17], [1, 0.05]], T.ice, { part: 'head', near: skull - 1e-3 });
  for (const y of [1, -1]) {
    eye(v, skull, [1.48, 0.25 * y, 1.52], [0.5, 0.8 * y, 0.35], 0.12, C.gold, 'head');
    v.curve([[1.74, 0.16 * y, 1.36], [1.9, 0.5 * y, 1.1], [1.5, 0.74 * y, 0.94]], C.pink, 0.035, { part: 'head' });
  }
  // the crown
  for (const [y, x, z] of [[0, 0.5, 2.5], [0.3, 0.66, 2.3], [-0.3, 0.66, 2.3], [0.52, 0.92, 2.02], [-0.52, 0.92, 2.02]] as const) {
    v.tube([[1.24, y * 0.3, 1.64], [1.1, y * 0.8, (1.64 + z) / 2 + 0.1], [x, y, z]], [0.06, 0.045, 0.02], T.team, { part: 'crown', near: skull + 0.01 });
    v.mass([{ at: [x, y, z], r: 0.085 }], T.sun, { part: 'crown', near: skull + 0.012 });
  }
  v.glow([0.9, 0, 2.3], 0.7, C.cyan, { part: 'flash', near: 8 });
  const wave = (t: number, h: number): Track[] => ['head', 'a', 'b', 'c'].map((part, i) => v.track(part, t, [0, 0.25, 0.5, 0.75, 1].map((k) => ({ t: k, move: [0, 0, h * Math.sin((k + i * 0.2) * Math.PI * 2)] as V3 }))));
  return { idle: [...wave(3.4, 0.05), pulse('aurora-a', 2.2, 0.55), pulse('aurora-b', 2.7, 0.55), pulse('aurora-c', 3.1, 0.55), hide('flash')], move: [...wave(1.6, 0.09), pulse('aurora-a', 1.2, 0.55), pulse('aurora-b', 1.4, 0.55), pulse('aurora-c', 1.6, 0.55), hide('flash')], attack: [flash('flash', 1.1), throb('crown', 0.55, 1.14), pulse('aurora-a', 0.3, 0.4), pulse('aurora-b', 0.3, 0.4)], death: falls(v, ['head', 'a', 'b', 'c', 'crown'], { hidden: ['flash', 'aurora-a', 'aurora-b'] }) };
}

export const oarfish = b.unit({
  name: 'Aurora Serpent',
  desc: 'A mile of northern lights. Its crown throws lightning across the map.',
  tier: 3, from: 'skyreef', requires: ['leviathan-sanctum'],
  air: true, supply: 5, hp: 200, shields: 125, armor: 2, speed: 3.15, sight: 12, size: 'massive', attributes: ['armored', 'bio', 'massive'],
  weapons: [
    { name: 'Crown Lightning', fx: FX.ion, damage: 30, cooldown: 2.36, range: 14, targets: 'air', bonus: { massive: 22 }, projectile: { speed: 30, look: 'beam' } },
    { name: 'Falling Light', fx: FX.star, damage: 40, cooldown: 2.36, range: 10, targets: 'ground', projectile: { speed: 16, look: 'orb' } },
  ],
  art: model(oarfishArt),
  sound: { attack: S.zap, death: S.fade, ready: S.whale },
});
`;export{n as default};
