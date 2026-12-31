const e=`// Off the Assembly Line: three that finish what they start with their hands.
import { area, damage, line, projectile, pull, push, sequence, status, wall, type Clips } from '@slopwar/api';
import { UP, add, along, groove, mul, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { mech, model, pilot, plate } from '../model.ts';

// --- Big Cheese --------------------------------------------------------------------

function bigCheeseArt(v: View): Clips {
  const s = 1.42;
  const f = mech(v, { s, hip: 0.5, wide: 1.24, deep: 1.2, tall: 0.62, hunch: 0.5, leg: 1.2, arm: 1.3, hull: T.cheddar, trim: T.cheddar, pads: T.team, fists: null, grip: [[0.42, 0.62, -0.34], [0.34, -0.66, -0.4]] });
  // matured, with holes
  const holes = (n: V3, pts: readonly (readonly [V3, number])[]): void => { for (const [p, r] of pts) v.disc(p, n, r, '#a9620f', { part: 'body', near: f.body + 2e-3, stroke: '#7d430a', width: 0.025 }); };
  holes([1, 0, -0.1], [[f.front(-0.6, 0.62), 0.1], [f.front(0.62, 0.3), 0.07], [f.front(0.5, 0.78), 0.09]]);
  holes([-1, 0, 0.2], [[add(f.chest, [-0.42, 0.3, 0.1]), 0.11], [add(f.chest, [-0.36, -0.26, -0.18]), 0.08]]);
  // a grille like a bakery van
  if (v.sees([1, 0, 0]) > 0) for (const z of [0.12, 0.28, 0.44]) v.line(add(f.front(-0.42, z), [0.01, 0, 0]), add(f.front(0.42, z), [0.01, 0, 0]), C.dark, 0.065, { part: 'body', near: f.body + 3e-3 });
  plate(v, add(f.top, [-0.5, 0, -0.5]), [0.16, 0.36], [0.14, 0.3], 0.62, T.team, { part: 'body', near: f.body + (v.sees([-1, 0, 0]) > 0 ? 0.1 : -0.1) });
  for (const y of [1, -1]) v.cyl(add(f.top, [-0.5, 0.2 * y, 0.06]), add(f.top, [-0.62, 0.22 * y, 0.52]), 0.1, T.joint, { part: 'body', near: f.body + (v.sees([-1, 0, 0]) > 0 ? 0.11 : -0.09), cap: C.dark });
  pilot(v, add(f.top, [0.02, 0, 0.2]), 0.4, { fur: T.mouse, ears: 0.4 }, { part: 'head', near: f.body + 0.12 });
  // the smallest pilot asked for the biggest gloves
  for (const [i, h] of f.hands.entries()) {
    const part = i ? 'arm-l' : 'arm-r';
    const k = v.box(add(h, [0.12, 0, -0.04]), [0.36, 0.3, 0.3], T.team, { part, near: f.near[i]! + 0.02 });
    for (const y of [-0.15, 0.0, 0.15]) if (v.sees([1, 0, 0]) > 0) v.line(add(h, [0.49, y, -0.26]), add(h, [0.49, y, 0.2]), v.ink, 0.035, { part, near: k + 1e-3 });
    v.box(add(h, [-0.26, 0, -0.04]), [0.06, 0.34, 0.33], T.white, { part, near: k + (v.sees([1, 0, 0]) > 0 ? -1e-3 : 1e-3) });
  }
  return groove(v, [{ part: 'head', at: f.top, loose: 1.5 }, { part: 'arm-r', at: f.shoulders[0], loose: 2 }, { part: 'arm-l', at: f.shoulders[1], loose: 1.6 }], { beat: 3, step: 0.9, hop: 0.05, sway: 1.4, hit: 1.5, force: 1.4 });
}

export const bigCheese = b.unit({
  name: 'Big Cheese',
  desc: 'The smallest pilot asked for the biggest robot. Nobody dared to say no.',
  tier: 1, from: 'assembly-line', hero: true, gas: 'low',
  supply: 6, hp: 470, armor: 3, speed: 2.5, sight: 9, size: 'large', attributes: ['armored', 'mech'],
  energy: { max: 200, start: 90 },
  weapons: [{ name: 'Knuckles', fx: FX.spark, damage: 34, cooldown: 1.5, range: 1, targets: 'ground', cone: { arc: 70 } }],
  aura: { radius: 6, affects: 'allies', status: { armor: 1 }, fx: FX.spark, level: 3 },
  abilities: {
    mail: {
      name: 'Air Mail', fx: FX.jet, desc: 'A fist flies off, lands on one enemy for 70 damage and knocks it back.',
      target: 'enemy', range: 7, energy: 70, cooldown: 8, autocast: true, only: { units: true },
      effect: projectile(14, 'shell', sequence(damage(70), push(1.5))),
    },
    stomp: {
      name: 'Noise Complaint', fx: FX.scrap, desc: 'Stamps: 30 damage and a 1.5 second stun close by.',
      target: 'self', energy: 80, cooldown: 16, level: 3, autocast: true, only: { ground: true },
      effect: area(3, 'enemies', sequence(damage(30), status({ stun: true }, 1.5))),
    },
    ripe: {
      name: 'Extra Mature', fx: FX.jet, desc: 'For 12 seconds: 50 % more damage, +3 armor and 20 health a second.',
      target: 'self', energy: 150, cooldown: 90, level: 5, autocast: true,
      effect: status({ damage: 0.5, armor: 3, hot: 20 }, 12),
    },
  },
  art: model(bigCheeseArt),
  sound: { attack: S.punch, death: S.wreck, ready: S.servo, ability: { mail: S.jet, stomp: S.cannon, ripe: S.charge } },
});

// --- Nutcracker --------------------------------------------------------------------

function nutcrackerArt(v: View): Clips {
  const s = 1.32;
  const f = mech(v, { s, hip: 0.6, wide: 1.06, deep: 1.1, tall: 0.6, hunch: 0.35, leg: 1.05, arm: 1.05, hull: T.walnut, trim: T.brass, pads: T.team, fists: null, grip: [[0.5, 0.5, -0.16], [0.42, -0.52, -0.3]] });
  // the whole chest is a jaw, and there is a lever for it round the back
  if (v.sees([1, 0, 0]) > 0) {
    v.face([f.front(-0.86, 0.66), f.front(0.86, 0.66), f.front(0.8, 0.1), f.front(-0.8, 0.1)], C.dark, { part: 'body', both: true, near: f.body + 1e-3 });
    for (const [z, d] of [[0.66, -0.24], [0.1, 0.22]] as const) for (const y of [-0.66, -0.33, 0, 0.33, 0.66]) v.face([f.front(y - 0.16, z), f.front(y + 0.16, z), f.front(y, z + d)], C.tooth, { part: 'body', both: true, near: f.body + 2e-3 });
  }
  if (v.sees([-1, 0, 0]) > 0) v.limb(add(f.chest, [-0.36, 0, 0.1]), add(f.chest, [-0.5, 0, 0.62]), 0.06, T.steel, { part: 'body', near: f.body + 0.05 });
  // a tail that folds away, and is not allowed to
  const back = v.sees([-1, 0, 0]) > 0;
  const tail: V3[] = [[-0.3, 0, 0.94], [-0.76, 0, 0.92], [-1.06, 0, 1.36], [-0.96, 0, 1.94], [-0.62, 0, 2.2]];
  const hold = f.body + (back ? 0.3 : -0.3);
  v.tube(tail, [0.11, 0.24, 0.36, 0.38, 0.16], T.team, { part: 'tail', near: hold });
  v.tube(tail.slice(2), [0.35, 0.38, 0.17], T.walnut, { part: 'tail', near: hold + 1e-3 });
  for (const k of [0.3, 0.45, 0.62, 0.78]) v.line(add(along(tail, k), [0, -0.24, 0]), add(along(tail, k), [0, 0.24, 0]), v.ink, 0.035, { part: 'tail', near: hold + 2e-3 });
  pilot(v, add(f.top, [0.04, 0, 0.2]), 0.37, { fur: T.squirrel, ears: 0.2, stripe: '#7a3317' }, { part: 'head', near: f.body + 0.12 });
  // pincers, one a side
  for (const [i, h] of f.hands.entries()) {
    const part = i ? 'arm-l' : 'arm-r';
    const near = f.near[i]! + 0.02;
    v.cyl(add(h, [-0.04, 0, 0]), add(h, [0.12, 0, 0]), 0.2, T.joint, { part, near, cap: T.joint[0] });
    for (const k of [1, -1]) v.tube([add(h, [0.08, 0.1 * k, 0]), add(h, [0.34, 0.36 * k, 0.02]), add(h, [0.68, 0.3 * k, 0]), add(h, [0.84, 0.05 * k, -0.02])], [0.12, 0.13, 0.11, 0.02], T.steel, { part, near: near + (k > 0 ? 2e-3 : 1e-3) });
    v.disc(add(h, [0.1, 0, 0.2]), UP, 0.1, C.hazard, { part, near: near + 3e-3, stroke: v.ink, width: 0.03 });
  }
  return groove(v, [{ part: 'head', at: f.top, loose: 1.5 }, { part: 'arm-r', at: f.shoulders[0], loose: 2 }, { part: 'arm-l', at: f.shoulders[1], loose: 2.4 }, { part: 'tail', at: tail[0]!, loose: 2.6 }], { beat: 2.4, step: 0.62, hop: 0.06, sway: 1.8, hit: 1.4, force: 1.2 });
}

export const nutcracker = b.unit({
  name: 'Nutcracker',
  desc: 'Everything has a shell if you are patient. This pilot is not patient.',
  tier: 1, from: 'assembly-line', hero: true, gas: 'low',
  supply: 3, hp: 360, armor: 2, speed: 3, sight: 9, size: 'large', attributes: ['armored', 'mech'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Pincers', fx: FX.spark, damage: 32, cooldown: 1.4, range: 1, targets: 'ground', bonus: { armored: 18 } }],
  abilities: {
    fetch: {
      name: 'Come Here', fx: FX.spark, desc: 'Pulls one enemy in close, flyers too, for 30 damage.',
      target: 'enemy', range: 7, energy: 60, cooldown: 9, autocast: true, only: { units: true },
      effect: sequence(pull(6), damage(30)),
    },
    crack: {
      name: 'Crack', fx: FX.scrap, desc: '90 damage, a 1.5 second stun and 3 less armor for 8 seconds.',
      target: 'enemy', range: 2, energy: 80, cooldown: 12, level: 3, autocast: true, only: { units: true },
      effect: sequence(damage(90), status({ stun: true }, 1.5), status({ armor: -3 }, 8)),
    },
    winter: {
      name: 'Winter Store', fx: FX.mend, desc: 'Shells for everyone close by: each soaks up 120 damage for 12 seconds.',
      target: 'self', energy: 150, cooldown: 80, level: 5, autocast: true,
      effect: area(5, 'allies', { kind: 'barrier', amount: 120, duration: 12 }),
    },
  },
  art: model(nutcrackerArt),
  sound: { attack: S.crunch, death: S.wreck, ready: S.servo, ability: { fetch: S.servo, crack: S.crunch, winter: S.charge } },
});

// --- Sawmill -----------------------------------------------------------------------

function sawmillArt(v: View): Clips {
  const s = 1.32;
  const f = mech(v, { s, hip: 0.5, wide: 1.2, deep: 1.1, tall: 0.56, hunch: 0.3, leg: 1.15, arm: 1.1, hull: T.pine, trim: T.pine, pads: T.team, fists: null, grip: [[0.5, 0.52, 0.06], [0.5, -0.52, -0.3]] });
  if (v.sees([1, 0, 0]) > 0) {
    v.face([f.front(-0.9, 0.52), f.front(0.9, 0.52), f.front(0.88, 0.24), f.front(-0.88, 0.24)], C.hazard, { part: 'body', both: true, near: f.body + 1e-3 });
    for (const y of [-0.6, -0.15, 0.3]) v.face([f.front(y, 0.5), f.front(y + 0.22, 0.5), f.front(y + 0.38, 0.26), f.front(y + 0.16, 0.26)], C.dark, { part: 'body', both: true, near: f.body + 2e-3 });
  }
  const back = v.sees([-1, 0, 0]) > 0;
  const hold = f.body + (back ? 0.16 : -0.16);
  // firewood, and the tail that stacked it
  for (const [i, [y, z]] of ([[-0.24, 0.16], [0.24, 0.16], [0, 0.5]] as const).entries()) v.cyl(add(f.chest, [-0.62, y - 0.42, z]), add(f.chest, [-0.62, y + 0.42, z]), 0.19, T.wood, { part: 'body', near: hold + i * 1e-3, cap: '#f3d7a8' });
  v.tube([[-0.34, 0, 0.62], [-0.8, 0, 0.42], [-1.36, 0, 0.44]], [0.14, 0.3, 0.26], T.joint, { part: 'tail', near: v.near([-0.8, 0, 0.4]) });
  for (const x of [-0.8, -1.05]) v.line([x, -0.2, 0.62], [x, 0.2, 0.62], T.joint[1], 0.035, { part: 'tail', near: v.near([-0.8, 0, 0.4]) + 1e-3 });
  pilot(v, add(f.top, [0.04, 0, 0.2]), 0.38, { fur: T.beaver, ears: 0.15 }, { part: 'head', near: f.body + 0.12 });
  // two blades: one across, one down
  const blade = (h: V3, n: V3, i: number): void => {
    const [part, disc] = i ? ['arm-l', 'saw-l'] : ['arm-r', 'saw-r'];
    const near = f.near[i]! + 0.02;
    const hub = add(h, [0.42, 0, 0]);
    v.tube([h, hub], [0.12, 0.1], T.joint, { part, near });
    const [x, y] = v.at(hub);
    const r = 0.44;
    const [p, q] = [v.dir(mul(Math.abs(n[2]) > 0.5 ? [1, 0, 0] : [1, 0, 0], r)), v.dir(mul(Math.abs(n[2]) > 0.5 ? [0, 1, 0] : [0, 0, 1], r))];
    const pts = Array.from({ length: 20 }, (_, k): readonly [number, number] => { const g = (k / 20) * Math.PI * 2; const m = k % 2 ? 0.84 : 1.06; return [Math.round((x + (p[0] * Math.cos(g) + q[0] * Math.sin(g)) * m) * 1e3) / 1e3, Math.round((y + (p[1] * Math.cos(g) + q[1] * Math.sin(g)) * m) * 1e3) / 1e3]; });
    v.paint(near + 1e-3, [{ part: disc, shape: 'poly', points: pts, fill: T.steel[0], stroke: v.ink, width: 0.035 }]);
    v.disc(hub, n, 0.24, T.steel[1], { part, near: near + 2e-3, both: true });
    v.disc(hub, n, 0.13, 'team', { part, near: near + 3e-3, both: true, stroke: v.ink, width: 0.03 });
  };
  blade(f.hands[0], [0, 1, 0], 0);
  blade(f.hands[1], UP, 1);
  const buzz = (part: string) => ({ part, period: 0.12, keys: [{ t: 0, scale: 1 }, { t: 0.5, scale: 1.05 }, { t: 1, scale: 1 }] });
  return groove(v, [{ part: 'head', at: f.top, loose: 1.5 }, { part: 'arm-r', at: f.shoulders[0], loose: 1.6 }, { part: 'arm-l', at: f.shoulders[1], loose: 1.6 }], { beat: 2.6, step: 0.7, hop: 0.05, sway: 1.6, hit: 0.9, force: 0.7, attack: [buzz('saw-r'), buzz('saw-l')], idle: [] });
}

export const sawmill = b.unit({
  name: 'Sawmill',
  desc: 'Woods, walls, whole harbours. Takes the wood home, and the money too.',
  tier: 1, from: 'assembly-line', hero: true, gas: 'low',
  supply: 5, hp: 350, armor: 2, speed: 2.7, sight: 9, size: 'large', attributes: ['armored', 'mech'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Round Saws', fx: FX.shavings, damage: 11, cooldown: 0.5, range: 1, targets: 'ground', cone: { arc: 80 }, bonus: { structure: 10 }, loot: 1 }],
  abilities: {
    timber: {
      name: 'Timber', fx: FX.shavings, desc: 'Cuts a path: 45 damage in a line, twice that to buildings, and the trees come down.',
      target: 'point', range: 5, energy: 60, cooldown: 7, autocast: true, only: { ground: true },
      effect: line(5.5, 1.4, 'enemies', damage(45, { structure: 45 })),
    },
    dam: {
      name: 'Dam', fx: FX.shavings, desc: 'Closes a path for 8 seconds.',
      target: 'point', range: 6, energy: 70, cooldown: 20, level: 3,
      effect: wall(1.6, 8),
    },
    burst: {
      name: 'Dam Burst', fx: FX.water, desc: 'Lets the river go: 90 damage and a long way back for everything in front.',
      target: 'point', range: 8, energy: 150, cooldown: 80, level: 5, autocast: true, only: { ground: true },
      effect: line(9, 2.4, 'enemies', sequence(damage(90), push(4))),
    },
  },
  art: model(sawmillArt),
  sound: { attack: S.saw, death: S.wreck, ready: S.servo, ability: { timber: S.saw, dam: S.clunk, burst: S.splash } },
});
`;export{e as default};
