const e=`// Out of the Launch Tube: four that are gone before you have finished counting them.
import { area, blink, cone, damage, line, mode, push, sequence, status, zone, type Clips } from '@slopwar/api';
import { UP, add, driftClips, flicker, groove, mul, pulse, throb, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { barrel, mech, model, nozzle, pilot, plate, ring } from '../model.ts';

// --- Wheelhouse --------------------------------------------------------------------

function wheelhouseArt(v: View): Clips {
  const R = 0.96;
  const hub: V3 = [0, 0, R + 0.04];
  const base = v.near(hub);
  // the tyre is two rings with a floor between them
  const side = v.sees([0, 1, 0]);
  const order = side >= 0 ? [-1, 1] : [1, -1];
  for (const [i, y] of order.entries()) {
    const at = add(hub, [0, 0.2 * y, 0]);
    const near = base + (i ? 0.3 : -0.3);
    ring(v, at, [0, 1, 0], R, 0.2, T.rubber[0], { part: 'body', back: near, front: near + 2e-3 });
    ring(v, at, [0, 1, 0], R - 0.17, 0.09, 'team', { part: 'body', back: near + 4e-3, front: near + 5e-3 });
    if (Math.abs(side) > 0.25) for (let k = 0; k < 4; k++) {
      const g = (k / 4) * Math.PI;
      const d: V3 = [Math.cos(g) * (R - 0.2), 0, Math.sin(g) * (R - 0.2)];
      if (!i) v.line(add(at, d), add(at, mul(d, -1)), T.steel[1], 0.055, { part: 'spokes', near: near - 1e-3 });
    }
  }
  if (Math.abs(side) < 0.9) for (let k = 0; k < 7; k++) {
    const g = -0.35 + (k / 6) * 3.8;
    const p: V3 = [Math.cos(g) * R * (v.c >= 0 ? 1 : -1), 0, R + 0.04 + Math.sin(g) * R];
    const n: V3 = [p[0], 0, p[2] - hub[2]];
    if (v.sees(n) > 0.02) v.line(add(p, [0, -0.22, 0]), add(p, [0, 0.22, 0]), k % 2 ? T.steel[1] : T.rubber[0], 0.13, { part: 'body', near: base + 0.29 });
  }
  // the engine: one hamster, one biscuit a day
  const run = add(hub, [0.02, 0, -0.26]);
  v.mass([{ at: add(run, [-0.12, 0, -0.06]), r: [0.36, 0.26, 0.27] }, { at: add(run, [-0.02, 0, -0.18]), r: [0.26, 0.2, 0.14], fill: T.cream }], T.hamster, { part: 'pilot', near: base });
  for (const [x, y, k] of [[0.18, 0.12, 0.14], [0.06, -0.12, -0.12], [-0.34, 0.12, -0.14], [-0.24, -0.12, 0.12]] as const) v.limb(add(run, [x, y, -0.24]), add(run, [x + k, y, -0.42]), 0.05, T.cream, { part: 'pilot', near: base - 1e-3 });
  pilot(v, add(run, [0.32, 0, 0.2]), 0.38, { fur: T.hamster, ears: 0.22, stripe: '#a5642b' }, { part: 'pilot', near: base + 0.02, open: true });
  // a gun on each end of the axle
  for (const y of [1, -1]) {
    const part = y > 0 ? 'arm-r' : 'arm-l';
    const p = add(hub, [0, 0.52 * y, 0]);
    const near = v.near(p) + 0.1 * y * Math.sign(side || 1);
    v.cyl(add(hub, [0, 0.24 * y, 0]), add(p, [0, 0.06 * y, 0]), 0.17, T.joint, { part, near, cap: T.brass[0] });
    plate(v, add(p, [-0.16, 0.12 * y, -0.18]), [0.24, 0.14], [0.2, 0.12], 0.36, T.white, { part, near: near + 1e-3 });
    barrel(v, add(p, [0.02, 0.12 * y, 0.02]), add(p, [0.62, 0.12 * y, -0.02]), 0.085, part, near + 2e-3);
    v.glow(add(p, [0.7, 0.12 * y, -0.02]), 0.24, '#ffd27a', { part: 'flash', near: near + 0.1 });
  }
  return groove(v, [{ part: 'pilot', at: [0, 0, 0.3], loose: 1.6 }, { part: 'arm-r', at: hub, loose: 1.4 }, { part: 'arm-l', at: hub, loose: 1.4 }], { beat: 1.6, step: 0.34, hop: 0.05, sway: 2, hit: 0.7, force: 0.5, hidden: ['flash'], attack: [flicker('flash', 0.16)] });
}

export const wheelhouse = b.unit({
  name: 'Wheelhouse',
  desc: 'Has run eleven thousand kilometres and would like to see something other than wheel.',
  tier: 1, from: 'launch-tube', hero: true, gas: 'low',
  supply: 4, hp: 235, armor: 1, speed: 4.3, sight: 10, size: 'medium', attributes: ['light', 'mech'],
  energy: { max: 200, start: 90 },
  weapons: [{ name: 'Axle Guns', fx: FX.spark, damage: 9, hits: 2, cooldown: 0.9, range: 5, targets: 'both', fireWhileMoving: true, projectile: { speed: 24, look: 'bullet' } }],
  abilities: {
    downhill: {
      name: 'Downhill', fx: FX.jet, desc: '60 % faster with +2 armor for 5 seconds.',
      target: 'self', energy: 45, cooldown: 12, autocast: true,
      effect: status({ speed: 0.6, armor: 2 }, 5),
    },
    run: {
      name: 'Hit and Run', fx: FX.jet, desc: 'Rolls straight through: 60 damage to everything on the way.',
      target: 'point', range: 6, energy: 80, cooldown: 12, level: 3, autocast: true, only: { ground: true },
      effect: sequence(line(6, 1.3, 'enemies', damage(60)), blink(6)),
    },
    lap: {
      name: 'Victory Lap', fx: FX.volt, desc: 'Sparks fly for 8 seconds: 24 damage a second to everything close by, wherever it rolls.',
      target: 'self', energy: 150, cooldown: 75, level: 5, autocast: true,
      effect: zone(2.2, 8, 'enemies', damage(12), 0.5, 'sparks'),
    },
  },
  art: model(wheelhouseArt),
  sound: { attack: S.rattle, death: S.wreck, ready: S.squeak, ability: { downhill: S.jet, run: S.jet, lap: S.charge } },
});

// --- Night Shift -------------------------------------------------------------------

function nightShiftArt(v: View): Clips {
  const s = 1.22;
  const f = mech(v, { s, hip: 0.68, wide: 0.86, deep: 0.92, tall: 0.5, hunch: 0.55, leg: 0.86, arm: 0.86, hull: T.night, trim: T.night, pads: T.team, grip: [[0.46, 0.46, -0.02], [0.3, -0.54, -0.28]] });
  // clocks in, then you do not see it
  if (v.sees([1, 0, 0]) > 0) {
    v.disc(f.front(0, 0.44), [1, 0, -0.2], 0.17, C.ice, { part: 'body', near: f.body + 1e-3, stroke: T.brass[1], width: 0.045 });
    v.line(f.front(0, 0.44), add(f.front(0, 0.44), [0.01, 0, 0.11]), v.ink, 0.03, { part: 'body', near: f.body + 2e-3 });
    v.line(f.front(0, 0.44), add(f.front(0, 0.44), [0.01, 0.08, 0.02]), v.ink, 0.03, { part: 'body', near: f.body + 2e-3 });
  }
  const back = v.sees([-1, 0, 0]) > 0;
  const neck = add(f.top, [-0.12, 0, 0.02]);
  for (const [i, y] of [0.16, -0.12].entries()) v.tube([neck, add(neck, [-0.5, y, 0.16 - i * 0.1]), add(neck, [-0.94, y * 2.2, -0.06 - i * 0.12]), add(neck, [-1.16, y * 3, 0.1 - i * 0.2])], [0.1, 0.15, 0.13, 0.03], T.team, { part: 'scarf', near: v.near(neck) + (back ? 0.14 : -0.14) + i * 1e-3 });
  v.tube([[-0.16, 0, 0.74], [-0.6, 0, 0.56], [-0.98, 0.1, 0.4], [-1.3, 0.04, 0.56]], [0.08, 0.06, 0.045, 0.012], T.joint, { part: 'scarf' });
  v.hoop(add(f.top, [0, 0, 0.02]), UP, 0.33, v.ink, 0.2, { part: 'head', near: f.body + 0.125 });
  pilot(v, add(f.top, [0.06, 0, 0.18]), 0.32, { fur: T.rat, ears: 0.32, face: T.mouse }, { part: 'head', near: f.body + 0.12 });
  v.hoop(add(f.top, [0, 0, 0.0]), UP, 0.35, 'team', 0.15, { part: 'head', near: f.body + 0.14 });
  // two letter openers, very warm
  for (const [i, h] of f.hands.entries()) {
    const part = i ? 'arm-l' : 'arm-r';
    const near = f.near[i]! + 0.02;
    const [a, z]: [V3, V3] = i ? [add(h, [0.1, -0.04, 0]), add(h, [0.86, -0.34, -0.3])] : [add(h, [0.06, 0.04, 0.08]), add(h, [0.4, 0.2, 0.86])];
    v.limb(add(a, mul(add(z, mul(a, -1)), -0.16)), a, 0.055, T.brass, { part, near: near + 1e-3 });
    v.blade(a, z, 0.17, [0.2, 1, 0.3], ['#fff6ea', '#ff9a4a'], { part, at: 0.34, near: near + 2e-3, stroke: '#ff6a2a', width: 0.05 });
  }
  return groove(v, [{ part: 'head', at: f.top, loose: 1.4 }, { part: 'arm-r', at: f.shoulders[0], loose: 3 }, { part: 'arm-l', at: f.shoulders[1], loose: 2.6 }, { part: 'scarf', at: neck, loose: 3.4 }], { beat: 2, step: 0.4, hop: 0.08, sway: 2.2, hit: 0.9, force: 1.3 });
}

export const nightShift = b.unit({
  name: 'Night Shift',
  desc: 'Starts when everyone else goes home. Faster in the dark.',
  tier: 1, from: 'launch-tube', hero: true,
  supply: 3, hp: 200, armor: 1, speed: 3.8, sight: 9, size: 'medium', attributes: ['light', 'mech'],
  energy: { max: 200, start: 90 },
  night: { speed: 0.15, attackSpeed: 0.2 },
  weapons: [{ name: 'Warm Blades', fx: FX.jet, damage: 11, hits: 2, cooldown: 0.95, range: 1, targets: 'ground' }],
  abilities: {
    quiet: {
      name: 'Quiet Please', fx: FX.smoke, desc: 'Vanishes for 10 seconds.',
      target: 'self', energy: 60, cooldown: 16, autocast: true,
      effect: status({ cloak: true }, 10),
    },
    overtime: {
      name: 'Overtime', fx: FX.smoke, desc: 'Steps through the dark and cuts: 50 damage to everyone where it lands.',
      target: 'point', range: 6, energy: 75, cooldown: 11, level: 3, autocast: true,
      effect: sequence(blink(6), area(1.8, 'enemies', damage(50))),
    },
    lights: {
      name: 'Lights Out', fx: FX.smoke, desc: '80 damage close by, and nobody there can shoot past their nose for 4 seconds.',
      target: 'self', energy: 140, cooldown: 70, level: 5, autocast: true,
      effect: area(3.5, 'enemies', sequence(damage(80), status({ blind: true }, 4))),
    },
  },
  art: model(nightShiftArt),
  sound: { attack: S.blade, death: S.wreck, ready: S.servo, ability: { quiet: S.jet, overtime: S.blade, lights: S.charge } },
});

// --- Long Division -----------------------------------------------------------------

function longDivisionArt(v: View): Clips {
  const s = 1.2;
  const f = mech(v, { s, hip: 0.76, wide: 0.82, deep: 0.9, tall: 0.46, hunch: 0.25, leg: 0.8, arm: 0.8, hull: T.slate, trim: T.slate, pads: T.team, grip: [[0.24, 0.42, -0.1], [0.72, 0.12, -0.02]] });
  // a blanket, for the wait
  const back = v.sees([-1, 0, 0]) > 0;
  const neck = add(f.top, [-0.06, 0, -0.02]);
  v.face([add(neck, [-0.24, 0.34, 0]), add(neck, [-0.24, -0.34, 0]), add(neck, [-0.62, -0.5, -0.94]), add(neck, [-0.6, -0.16, -0.84]), add(neck, [-0.68, 0.18, -1.0]), add(neck, [-0.6, 0.5, -0.88])], T.team, { part: 'cape', both: true, near: f.body + (back ? 0.08 : -0.12), out: [-1, 0, 0.3] });
  for (const y of [1, -1]) v.face([add(neck, [0.16, 0.36 * y, 0]), add(neck, [-0.26, 0.38 * y, 0]), add(neck, [-0.58, 0.56 * y, -0.66]), add(neck, [-0.02, 0.6 * y, -0.52])], T.team, { part: 'cape', both: true, near: v.near(add(neck, [0, 0.5 * y, 0])) + (v.sees([0, y, 0]) > 0 ? 0.1 : -0.1) });
  pilot(v, add(f.top, [0.02, 0, 0.18]), 0.34, { fur: T.dormouse, ears: 0.3, asleep: true }, { part: 'head', near: Math.max(f.body + 0.12, f.near[1] + 0.01) });
  if (v.sees([0.4, 1, 0]) > -0.3) for (const [k, r] of [[0.42, 0.05], [0.58, 0.075]] as const) v.curve([add(f.top, [0.2 + k * 0.3, 0, k + 0.2 - r]), add(f.top, [0.2 + k * 0.3 + r * 2, 0, k + 0.2 - r]), add(f.top, [0.2 + k * 0.3, 0, k + 0.2 + r]), add(f.top, [0.2 + k * 0.3 + r * 2, 0, k + 0.2 + r])], C.ice, 0.035, { part: 'snore', near: f.body + 0.2 });
  // the ruler
  const h = f.hands[0];
  const [a, z]: [V3, V3] = [add(h, [-0.3, -0.1, 0.12]), add(h, [1.18, -0.2, 0.14])];
  const d = add(z, mul(a, -1));
  const near = v.near(add(h, [0.5, -0.1, 0.1])) + 0.12;
  v.box(add(a, mul(d, 0.16)), [0.3, 0.09, 0.13], T.joint, { part: 'gun', near });
  v.cyl(add(a, mul(d, 0.28)), z, 0.065, T.steel, { part: 'gun', near: near + 1e-3, cap: C.dark });
  for (const k of [0.4, 0.55, 0.7, 0.85]) v.cyl(add(a, mul(d, k)), add(a, mul(d, k + 0.045)), 0.09, k > 0.8 ? T.joint : T.team, { part: 'gun', near: near + 2e-3, cap: T.joint[0] });
  v.cyl(add(a, add(mul(d, 0.12), [0, 0, 0.24])), add(a, add(mul(d, 0.3), [0, 0, 0.24])), 0.075, T.joint, { part: 'gun', near: near + 3e-3, cap: C.cyan });
  v.glow(add(z, [0.04, 0, 0]), 0.3, C.cyan, { part: 'flash', near: near + 4e-3 });
  const kick = v.track('gun', 2.6, [{ t: 0, move: [0, 0, 0] }, { t: 0.03, move: [-0.3, 0, 0.04], pitch: 6 }, { t: 0.2, move: [0, 0, 0] }, { t: 1, move: [0, 0, 0] }]);
  const shot = { part: 'flash', period: 2.6, keys: [{ t: 0, alpha: 1 }, { t: 0.06, alpha: 0 }, { t: 1, alpha: 0 }] };
  const g = groove(v, [{ part: 'head', at: f.top, loose: 1.6 }, { part: 'cape', at: neck, loose: 2.4 }, { part: 'gun', at: f.chest, loose: 1.1 }], { beat: 3.6, step: 0.62, hop: 0.05, sway: 1.8, hit: 2.6, force: 0.25, hidden: ['flash'], idle: [pulse('snore', 3.6, 0.1)] });
  return { ...g, attack: [...g.attack!.filter((t) => t.part !== 'gun'), kick, shot] };
}

export const longDivision = b.unit({
  name: 'Long Division',
  desc: 'Asleep since spring. Has not missed since then either.',
  tier: 1, from: 'launch-tube', hero: true, gas: 'high',
  supply: 4, hp: 165, armor: 0, speed: 2.7, sight: 11, size: 'medium', attributes: ['light', 'mech'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Ruler', fx: FX.volt, damage: 48, cooldown: 2.6, range: 9, targets: 'both', projectile: { speed: 40, look: 'beam' } }],
  abilities: {
    carry: {
      name: 'Carry the One', fx: FX.volt, desc: 'One long shot through everybody: 65 damage in a line.',
      target: 'point', range: 10, energy: 75, cooldown: 9, autocast: true,
      effect: line(11, 0.8, 'enemies', damage(65)),
    },
    nap: {
      name: 'Power Nap', fx: FX.smoke, desc: 'Pulls the blanket up: unseen for 12 seconds, but slower.',
      target: 'self', energy: 50, cooldown: 20, level: 3, autocast: true,
      effect: status({ cloak: true, speed: -0.3 }, 12),
    },
    remainder: {
      name: 'No Remainder', fx: FX.volt, desc: '280 damage to one unit, however far off it thinks it is.',
      target: 'enemy', range: 12, energy: 160, cooldown: 60, level: 5, autocast: true, only: { units: true },
      effect: damage(280),
    },
  },
  art: model(longDivisionArt),
  sound: { attack: S.rail, death: S.wreck, ready: S.squeak, ability: { carry: S.rail, nap: S.charge, remainder: S.rail } },
});

// --- Tailwind ----------------------------------------------------------------------

function tailwindJet(v: View): Clips {
  const z = 0.92;
  const at = (x: number, y: number, h = 0): V3 => [x, y, z + h];
  const body = v.near(at(0, 0));
  // arms and legs out, like it was taught
  for (const y of [1, -1]) {
    const near = body - 0.1;
    v.face([at(0.5, 0.2 * y, 0.02), at(0.74, 1.08 * y, 0.1), at(0.46, 1.3 * y, 0.14), at(-0.56, 1.12 * y, 0.1), at(-0.72, 0.8 * y, 0.04), at(-0.6, 0.16 * y, 0)], T.team, { part: 'wings', both: true, near });
    v.face([at(0.42, 0.24 * y, 0.03), at(0.58, 0.94 * y, 0.1), at(0.0, 0.98 * y, 0.1), at(-0.2, 0.22 * y, 0.03)], T.sky, { part: 'wings', both: true, near: near + 1e-3 });
    for (const [x, w] of [[0.62, 1.2], [-0.62, 1.0]] as const) v.tube([at(x * 0.6, 0.2 * y, 0.02), at(x, w * y, 0.12)], [0.06, 0.04], T.steel, { part: 'wings', near: near + 2e-3 });
    barrel(v, at(0.5, 0.62 * y, -0.04), at(1.0, 0.62 * y, -0.04), 0.07, 'wings', near + 3e-3);
    nozzle(v, at(-0.5, 0.24 * y, 0.04), [-1, 0, 0], 0.15, 'body', body - 0.05);
  }
  v.lathe(at(-0.7, 0), [1.66, 0, 0.02], [[0, 0.16], [0.3, 0.27], [0.66, 0.26], [0.9, 0.14], [1, 0.03]], T.sky, { part: 'body', near: body, flat: 0.86 });
  v.line(at(0.62, 0, 0.17), at(0.92, 0, 0.06), 'team', 0.1, { part: 'body', near: body + 1e-3 });
  // ballast
  const tail: V3[] = [at(-0.7, 0, 0.06), at(-1.06, 0, 0.18), at(-1.42, 0, 0.14)];
  for (const [i, r] of [0.2, 0.26].entries()) v.lathe(tail[i]!, add(tail[i + 1]!, mul(tail[i]!, -1)), [[0, r], [1, r * 1.1]], i ? T.team : T.sky, { part: 'tail', near: v.near(tail[i]!) + i * 1e-3, flat: 0.4 });
  pilot(v, at(0.3, 0, 0.22), 0.33, { fur: T.glider, ears: 0.2, stripe: '#3f4166' }, { part: 'body', near: body + 0.1 });
  return driftClips(v, ['body', 'wings', 'tail'], { period: 2, up: 0.06, idle: [throb('jet', 0.3, 0.8)], move: [throb('jet', 0.16, 1.4)], attack: [v.track('wings', 0.9, [{ t: 0, move: [0, 0, 0] }, { t: 0.1, move: [-0.1, 0, 0] }, { t: 0.4, move: [0, 0, 0] }, { t: 1, move: [0, 0, 0] }])] });
}

function tailwindWalker(v: View): Clips {
  const s = 1.18;
  const f = mech(v, { s, hip: 0.66, wide: 0.94, deep: 0.96, tall: 0.48, hunch: 0.15, leg: 0.92, arm: 0.92, hull: T.sky, trim: T.sky, pads: null, grip: [[0.42, 0.44, -0.12], [0.34, -0.5, -0.26]] });
  const back = v.sees([-1, 0, 0]) > 0;
  for (const y of [1, -1]) v.face([add(f.top, [-0.22, 0.2 * y, 0.1]), add(f.top, [-0.34, 0.66 * y, 0.3]), add(f.top, [-0.52, 0.72 * y, 0.2]), add(f.top, [-0.6, 0.5 * y, -0.8]), add(f.top, [-0.36, 0.24 * y, -0.5])], T.team, { part: 'wings', both: true, near: f.body + (back ? 0.1 : -0.14) });
  if (v.sees([1, 0, 0]) > 0) v.face([f.front(-0.5, 0.86), f.front(0.5, 0.86), f.front(0, 0.2)], T.team, { part: 'body', both: true, near: f.body + 1e-3 });
  pilot(v, add(f.top, [0.02, 0, 0.18]), 0.34, { fur: T.glider, ears: 0.2, stripe: '#3f4166' }, { part: 'head', near: f.body + 0.12 });
  const [r] = f.hands;
  barrel(v, add(r, [-0.2, 0.02, 0.06]), add(r, [0.86, 0, 0.06]), 0.13, 'arm-r', f.near[0] + 0.02);
  v.box(add(r, [-0.06, 0.02, 0.16]), [0.2, 0.1, 0.1], T.joint, { part: 'arm-r', near: f.near[0] + 0.03 });
  return groove(v, [{ part: 'head', at: f.top, loose: 1.4 }, { part: 'arm-r', at: f.shoulders[0], loose: 1.4 }, { part: 'arm-l', at: f.shoulders[1], loose: 2.4 }, { part: 'wings', at: f.top, loose: 1.8 }], { beat: 2.4, step: 0.5, hop: 0.06, sway: 1.8, hit: 1.4, force: 0.6 });
}

export const tailwind = b.unit({
  name: 'Tailwind',
  desc: 'Flies by falling slowly with great confidence. Stands up when it lands.',
  tier: 1, from: 'launch-tube', hero: true,
  air: true, supply: 4, hp: 220, armor: 1, speed: 4.4, sight: 11, size: 'medium', attributes: ['light', 'mech'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Wing Guns', fx: FX.spark, damage: 9, hits: 2, cooldown: 0.9, range: 5, targets: 'both', projectile: { speed: 24, look: 'bullet' } }],
  modes: {
    walker: {
      name: 'On Foot', switchTime: 1.2, air: false, speed: 2.7, armor: 3,
      weapons: [{ name: 'Tail Gun', fx: FX.spark, damage: 30, cooldown: 1.4, range: 6, targets: 'ground', splash: { radius: 0.7, falloff: 'linear' }, projectile: { speed: 20, look: 'shell' } }],
      art: model(tailwindWalker),
    },
  },
  abilities: {
    land: { name: 'Stand Up', fx: FX.jet, desc: 'Lands on its feet: +2 armor and a bigger gun, ground targets only.', target: 'self', cooldown: 3, effect: mode('walker') },
    launch: { name: 'Take Off', fx: FX.jet, desc: 'Back into the air.', target: 'self', cooldown: 3, effect: mode('base') },
    strafe: {
      name: 'Low Pass', fx: FX.jet, desc: 'Strafes a line for 45 damage.',
      target: 'point', range: 6, energy: 70, cooldown: 9, level: 3, autocast: true,
      effect: line(7, 1.2, 'enemies', damage(45)),
    },
    slipstream: {
      name: 'Slipstream', fx: FX.steam, desc: 'Opens the engines: 70 damage in a cone, and off they go.',
      target: 'point', range: 5, energy: 140, cooldown: 60, level: 5, autocast: true,
      effect: cone(6, 60, 'enemies', sequence(damage(70), push(4))),
    },
  },
  art: model(tailwindJet),
  sound: { attack: S.rattle, death: S.wreck, ready: S.jet, ability: { land: S.servo, launch: S.jet, strafe: S.rattle, slipstream: S.jet } },
});
`;export{e as default};
