const e=`// From the Body Shop: the bath, the bin and the second opinion.
import { area, damage, delay, heal, status, zone, type Clips } from '@slopwar/api';
import { UP, add, along, driftClips, groove, hide, mul, puffs, spin, steam, throb, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { C, FX, S, T } from '../art.ts';
import { barrel, lamp, mech, model, pilot, plate } from '../model.ts';

// --- Slow Sunday -------------------------------------------------------------------

function slowSundayArt(v: View): Clips {
  const s = 1.36;
  const f = mech(v, { s, hip: 0.44, wide: 1.24, deep: 1.3, tall: 0.34, leg: 1.3, arm: 1.15, hull: T.sage, trim: T.sage, pads: null, fists: null, grip: [[0.62, 0.7, -0.16], [0.3, -0.76, -0.34]] });
  // a robot built around a bath
  const rim = add(f.top, [0, 0, 0.5]);
  const near = f.body + 0.08;
  v.lathe(add(f.top, [0, 0, -0.1]), [0, 0, 0.6], [[0, 0.52], [0.3, 0.68], [1, 0.8]], T.white, { part: 'head', near });
  v.hoop(add(f.top, [0, 0, 0.16]), UP, 0.72, v.ink, 0.2, { part: 'head', near: near + 1e-3 });
  v.hoop(add(f.top, [0, 0, 0.16]), UP, 0.72, 'team', 0.15, { part: 'head', near: near + 1.1e-3 });
  v.disc(rim, UP, 0.8, T.white[0], { part: 'head', near: near + 2e-3, stroke: v.ink, width: 0.035 });
  v.disc(rim, UP, 0.69, T.water[0], { part: 'head', near: near + 3e-3, stroke: T.water[1], width: 0.04 });
  v.disc(add(rim, [0.2, 0.2, 0]), UP, 0.16, '#d9fbff', { part: 'head', near: near + 3.1e-3 });
  // the pilot, off duty
  const H = add(rim, [0.04, 0, 0.28]);
  v.mass([{ at: add(H, [-0.16, 0, -0.18]), r: [0.36, 0.33, 0.2] }], T.capybara, { part: 'pilot', near: near + 4e-3 });
  const face = v.mass([{ at: H, r: [0.26, 0.24, 0.24] }, { at: add(H, [0.22, 0, -0.06]), r: [0.21, 0.19, 0.17] }], T.capybara, { part: 'pilot', near: near + 5e-3 });
  for (const y of [1, -1]) {
    v.disc(add(H, [-0.08, 0.17 * y, 0.19]), [0.7, 0.4 * y, 0.4], 0.07, T.capybara[1], { part: 'pilot', near: face + 1e-3, both: true, stroke: v.ink, width: 0.022 });
    if (v.sees([0.4, y, 0.2]) > 0.05) v.line(add(H, [0.16, 0.2 * y, 0.07]), add(H, [0.05, 0.23 * y, 0.06]), v.ink, 0.04, { part: 'pilot', near: face + 2e-3 });
    if (v.sees([1, 0, 0]) > 0) v.disc(add(H, [0.42, 0.07 * y, 0.0]), [1, 0.2 * y, 0.3], 0.028, v.ink, { part: 'pilot', near: face + 2e-3 });
  }
  v.mass([{ at: add(H, [0.0, 0, 0.29]), r: 0.12 }], ['#ffc04a', '#e0761a'], { part: 'pilot', near: face + 3e-3 });
  v.blade(add(H, [0, 0, 0.39]), add(H, [-0.02, 0.16, 0.45]), 0.06, UP, ['#8fcf6a', '#3c7a34'], { part: 'pilot', near: face + 4e-3 });
  v.paint(near + 0.2, puffs(...v.at(add(rim, [-0.3, 0, 0.3])), 2, 'steam', 0.13));
  // the shower, for sharing
  const [r, l] = f.hands;
  v.tube([add(rim, [0, 0.62, -0.1]), add(rim, [0.16, 1.0, -0.2]), r], [0.07, 0.07, 0.07], T.steel, { part: 'arm-r', near: f.near[0] + 0.02 });
  v.lathe(r, [0.34, 0.04, 0.08], [[0, 0.09], [0.5, 0.12], [0.8, 0.24], [1, 0.25]], T.brass, { part: 'arm-r', near: f.near[0] + 0.03 });
  if (v.sees([1, 0.1, 0.2]) > 0) v.disc(add(r, [0.35, 0.04, 0.08]), [1, 0.1, 0.24], 0.19, C.ice, { part: 'arm-r', near: f.near[0] + 0.031, stroke: T.water[1], width: 0.03 });
  v.box(add(l, [0.06, 0, 0]), [0.17, 0.15, 0.17], T.joint, { part: 'arm-l', near: f.near[1] + 0.02 });
  // a duck on the edge
  const duck = add(rim, [0.52, -0.42, 0.07]);
  v.mass([{ at: duck, r: [0.12, 0.09, 0.08] }, { at: add(duck, [0.07, 0, 0.12]), r: 0.065 }], ['#ffe873', '#e8a91c'], { part: 'head', near: near + 0.05 });
  return groove(v, [{ part: 'head', at: f.top, loose: 1.1 }, { part: 'pilot', at: rim, loose: 1.6 }, { part: 'arm-r', at: f.shoulders[0], loose: 2 }], { beat: 3.6, step: 0.95, hop: 0.04, sway: 1.2, hit: 1.6, force: 0.5, idle: steam(2, 2.8, [0.1, -0.4]), move: [hide('steam0')] });
}

export const slowSunday = b.unit({
  name: 'Slow Sunday',
  desc: 'A warm bath with legs. Friends feel better near it and enemies forget what they were angry about.',
  tier: 1, from: 'body-shop', hero: true, gas: 'high',
  supply: 6, hp: 380, armor: 2, speed: 2.4, sight: 9, size: 'large', attributes: ['armored', 'mech'],
  energy: { max: 250, start: 110 },
  weapons: [{ name: 'Shower Head', fx: FX.water, damage: 15, cooldown: 1.5, range: 4.5, targets: 'both', projectile: { speed: 13, look: 'bubble' } }],
  aura: { radius: 6, affects: 'allies', status: { hot: 2 }, fx: FX.steam, level: 3 },
  abilities: {
    soak: {
      name: 'Good Soak', fx: FX.mend, desc: 'Heals an ally for 65.',
      target: 'ally', range: 6, energy: 55, cooldown: 2, autocast: true, only: { units: true },
      effect: heal(65),
    },
    calm: {
      name: 'Calm Down', fx: FX.steam, desc: 'Steam rolls out: enemies close by attack 40 % slower for 6 seconds.',
      target: 'self', energy: 80, cooldown: 14, level: 3, autocast: true,
      effect: area(4.5, 'enemies', status({ attackSpeed: -0.4, speed: -0.2 }, 6)),
    },
    springs: {
      name: 'Hot Springs', fx: FX.water, desc: 'Fills the ground with warm water for 10 seconds. Allies in it heal 24 a second.',
      target: 'self', energy: 170, cooldown: 90, level: 5, autocast: true,
      effect: zone(4, 10, 'allies', heal(12), 0.5),
    },
  },
  art: model(slowSundayArt),
  sound: { attack: S.splash, death: S.wreck, ready: S.servo, ability: { soak: S.splash, calm: S.jet, springs: S.splash } },
});

// --- Spare Parts -------------------------------------------------------------------

function sparePartsArt(v: View): Clips {
  const s = 1.24;
  const f = mech(v, { s, hip: 0.56, wide: 1.0, deep: 1.0, tall: 0.5, hunch: 0.2, leg: 1, arm: 0.92, hull: T.mint, trim: T.pine, pads: null, fists: null, grip: [[0.24, 0.72, -0.1], [0.44, -0.48, -0.2]] });
  // no two panels from the same robot
  plate(v, add(f.shoulders[0], [0, 0.05, -0.14]), [0.22, 0.2], [0.26, 0.16], 0.36, T.team, { part: 'arm-r', near: f.near[0] });
  plate(v, add(f.shoulders[1], [0, -0.04, -0.1]), [0.17, 0.15], [0.14, 0.1], 0.26, T.cheddar, { part: 'arm-l', near: f.near[1] });
  if (v.sees([1, 0, 0]) > 0) {
    v.face([f.front(-0.92, 0.94), f.front(0.02, 0.94), f.front(-0.04, 0.4), f.front(-0.88, 0.3)], T.team, { part: 'body', both: true, near: f.body + 1e-3 });
    v.face([f.front(0.2, 0.5), f.front(0.84, 0.56), f.front(0.78, 0.08), f.front(0.16, 0.04)], T.walnut, { part: 'body', both: true, near: f.body + 1e-3 });
    for (const [y, z] of [[-0.8, 0.84], [-0.12, 0.84], [-0.76, 0.42], [0.28, 0.42], [0.72, 0.18]] as const) v.disc(f.front(y, z), [1, 0, 0], 0.03, v.ink, { part: 'body', near: f.body + 2e-3 });
    lamp(v, f.front(0.52, 0.76), [1, 0, 0], 0.075, C.green, 'body', f.body + 2e-3);
  }
  // a backpack that will not close, and a dish that sees round corners
  const back = v.sees([-1, 0, 0]) > 0;
  const hold = f.body + (back ? 0.14 : -0.14);
  plate(v, add(f.chest, [-0.52, 0, -0.32]), [0.2, 0.34], [0.22, 0.38], 0.6, T.team, { part: 'pack', near: hold });
  v.cyl(add(f.chest, [-0.56, -0.18, 0.26]), add(f.chest, [-0.6, -0.26, 0.74]), 0.09, T.steel, { part: 'pack', near: hold - 1e-3, cap: C.dark });
  v.box(add(f.chest, [-0.5, 0.14, 0.38]), [0.12, 0.12, 0.12], T.pine, { part: 'pack', near: hold - 2e-3 });
  const mast = add(f.chest, [-0.52, 0.1, 0.92]);
  v.limb(add(f.chest, [-0.5, 0.06, 0.3]), mast, 0.035, T.steel, { part: 'pack', near: hold - 3e-3 });
  const look: V3 = [0.7, 0.35, 0.5];
  v.disc(mast, look, 0.32, v.sees(look) > 0 ? T.white[0] : T.white[1], { part: 'dish', near: hold + (back ? 1e-3 : -4e-3), both: true, stroke: v.ink, width: 0.04 });
  if (v.sees(look) > 0) v.disc(mast, look, 0.19, T.steel[0], { part: 'dish', near: hold - 3.9e-3 + (back ? 6e-3 : 0) });
  v.limb(mast, add(mast, mul(look, 0.26)), 0.022, T.joint, { part: 'dish', near: hold + (back ? 2e-3 : -3e-3) });
  pilot(v, add(f.top, [0.04, 0, 0.18]), 0.35, { fur: T.gerbil, ears: 0.24 }, { part: 'head', near: f.body + 0.12 });
  // a spanner as tall as a house, and something that shoots
  const [r, l] = f.hands;
  const [a, z]: [V3, V3] = [add(r, [0.06, -0.04, -0.42]), add(r, [-0.1, 0.24, 0.76])];
  const near = f.near[0] + 0.03;
  v.limb(a, z, 0.075, T.steel, { part: 'arm-r', near });
  for (const k of [1, -1]) v.tube([along([a, z], 0.94), add(z, [0.18 * k, 0.05, 0.12]), add(z, [0.11 * k, 0.09, 0.32])], [0.1, 0.095, 0.05], T.steel, { part: 'arm-r', near: near + 1e-3 });
  v.mass([{ at: r, r: 0.14 }], T.joint, { part: 'arm-r', near: near + 2e-3 });
  barrel(v, add(l, [-0.06, 0, 0]), add(l, [0.46, 0, 0.02]), 0.13, 'arm-l', f.near[1] + 0.02, T.brass);
  return groove(v, [{ part: 'head', at: f.top, loose: 1.5 }, { part: 'arm-r', at: f.shoulders[0], loose: 2.4 }, { part: 'arm-l', at: f.shoulders[1], loose: 1.6 }], { beat: 2.4, step: 0.54, hop: 0.06, sway: 2, hit: 1.3, force: 0.7, idle: [spin('dish', 9)] });
}

export const spareParts = b.unit({
  name: 'Spare Parts',
  desc: 'Every robot has something missing. This is where it went.',
  tier: 1, from: 'body-shop', hero: true, gas: 'high', detector: true,
  supply: 4, hp: 210, armor: 1, speed: 3, sight: 10, size: 'medium', attributes: ['light', 'mech'],
  energy: { max: 250, start: 110 },
  weapons: [{ name: 'Rivet Gun', fx: FX.scrap, damage: 14, cooldown: 1.3, range: 5, targets: 'both', projectile: { speed: 20, look: 'bullet' } }],
  aura: { radius: 6, affects: 'allies', status: { attackSpeed: 0.1 }, fx: FX.volt, level: 3 },
  abilities: {
    tape: {
      name: 'Tape It', fx: FX.mend, desc: 'A coat of tape that soaks up 70 damage for 10 seconds.',
      target: 'ally', range: 6, energy: 50, cooldown: 3, autocast: true, only: { units: true },
      effect: { kind: 'barrier', amount: 70, duration: 10 },
    },
    odds: {
      name: 'Odd Jobs', fx: FX.scrap, desc: 'Puts together 2 Odd Jobs. They hold for 40 seconds.',
      target: 'self', energy: 90, cooldown: 20, level: 3, autocast: true,
      effect: b.summon('odd-job', 2, 40),
    },
    short: {
      name: 'Short Circuit', fx: FX.volt, desc: 'Everything around the spot stops for 3 seconds and loses 60 health.',
      target: 'point', range: 7, energy: 160, cooldown: 80, level: 5, autocast: true,
      effect: area(3, 'enemies', { kind: 'sequence', effects: [damage(60), status({ stun: true }, 3)] }),
    },
  },
  art: model(sparePartsArt),
  sound: { attack: S.rattle, death: S.wreck, ready: S.squeak, ability: { tape: S.clunk, odds: S.servo, short: S.charge } },
});

// --- Second Opinion ----------------------------------------------------------------

function secondOpinionArt(v: View): Clips {
  // four fans, because recoil does not listen
  for (const x of [0.62, -0.62]) for (const y of [1, -1]) {
    const hub: V3 = [x * 1.5, 0.96 * y, 0.92];
    const near = v.near([x, 0.62 * y, 0.3]);
    v.tube([[x * 0.55, 0.42 * y, 0.84], hub], [0.15, 0.11], T.joint, { part: 'fans', near });
    v.mass([{ at: add(hub, [0, 0, -0.42]), r: [0.2, 0.2, 0.3] }], ['#eafcff', '#8fdcee'], { part: 'jet', near: near - 2e-3, outline: false });
    v.disc(hub, UP, 0.38, T.mint[0], { part: 'fans', near: near + 1e-3, stroke: v.ink, width: 0.036 });
    v.disc(hub, UP, 0.27, C.dark, { part: 'fans', near: near + 2e-3 });
    v.line(add(hub, [0.22, 0.12 * y, 0]), add(hub, [-0.22, -0.12 * y, 0]), T.steel[0], 0.09, { part: 'fans', near: near + 3e-3 });
  }
  const base = plate(v, [0, 0, 0.6], [0.62, 0.42], [0.72, 0.5], 0.34, T.mint, { part: 'body' });
  v.hoop([0, 0, 0.98], UP, 0.52, v.ink, 0.2, { part: 'body', near: base + 0.02 });
  v.hoop([0, 0, 0.98], UP, 0.52, 'team', 0.15, { part: 'body', near: base + 0.021 });
  const deck = plate(v, [-0.06, 0, 1.0], [0.52, 0.56], [0.44, 0.46], 0.3, T.white, { part: 'turret', near: base + 0.06 });
  lamp(v, [0.45, 0, 1.18], [1, 0, 0.2], 0.09, C.green, 'turret', deck + 1e-3);
  // two pilots, two tubes, one diagnosis
  const mouths: V3[] = [];
  for (const y of [1, -1]) {
    const [a, z]: [V3, V3] = [[-0.52, 0.66 * y, 1.18], [0.78, 0.66 * y, 1.74]];
    const near = v.near([0, 0.66 * y, 1.4]) + 0.12;
    const d = add(z, mul(a, -1));
    v.cyl(a, z, 0.2, T.team, { part: 'gun', near, cap: C.dark });
    v.hoop(add(a, mul(d, 0.4)), d, 0.21, T.white[0], 0.1, { part: 'gun', near: near + 1e-3 });
    v.cyl(add(a, mul(d, 0.93)), z, 0.24, T.white, { part: 'gun', near: near + 2e-3 * Math.sign(v.sees(d) || 1), cap: C.dark });
    mouths.push(z);
    pilot(v, [0.0, 0.26 * y, 1.5], 0.3, { fur: y > 0 ? T.guinea : T.hamster, ears: 0.17, face: y > 0 ? T.hamster : T.cream }, { part: 'turret', near: deck + 0.1 + v.near([0, 0.26 * y, 0]) * 0.05 });
  }
  for (const m of mouths) v.glow(m, 0.5, '#ffb04a', { part: 'flash', near: v.near(m) + 0.3 });
  const kick = (part: string, k: number) => v.track(part, 3.2, [{ t: 0, move: [0, 0, 0] }, { t: 0.03, move: [-0.26 * k, 0, -0.1 * k] }, { t: 0.09, move: [-0.06 * k, 0, 0] }, { t: 0.12, move: [-0.28 * k, 0, -0.11 * k] }, { t: 0.32, move: [0, 0, 0] }, { t: 1, move: [0, 0, 0] }]);
  const shot = { part: 'flash', period: 3.2, keys: [{ t: 0, alpha: 1 }, { t: 0.05, alpha: 0 }, { t: 0.09, alpha: 1 }, { t: 0.15, alpha: 0 }, { t: 1, alpha: 0 }] };
  return driftClips(v, ['body', 'turret', 'gun', 'fans'], { period: 2.6, up: 0.07, hidden: ['flash'], idle: [throb('jet', 0.4, 0.85)], move: [throb('jet', 0.22, 1.25)], attack: [kick('gun', 1), kick('turret', 0.3), shot] });
}

export const secondOpinion = b.unit({
  name: 'Second Opinion',
  desc: 'A house call with two doctors, two tubes and one piece of advice: more.',
  tier: 1, from: 'body-shop', hero: true,
  air: true, supply: 6, hp: 260, armor: 1, speed: 2.2, sight: 10, size: 'large', attributes: ['armored', 'mech'],
  energy: { max: 200, start: 75 },
  weapons: [{ name: 'Two Tubes', fx: FX.jet, damage: 30, hits: 2, cooldown: 3.2, range: 11, minRange: 3.5, targets: 'ground', splash: { radius: 1.5, falloff: 'linear' }, bonus: { structure: 22 }, projectile: { speed: 11, look: 'shell' } }],
  abilities: {
    dose: {
      name: 'Double Dose', fx: FX.steam, desc: 'Leaves a cloud for 5 seconds: 16 damage a second inside.',
      target: 'point', range: 9, energy: 75, cooldown: 12, autocast: true, only: { ground: true },
      effect: zone(2, 5, 'enemies', damage(8), 0.5),
    },
    sedate: {
      name: 'Mild Sedative', fx: FX.steam, desc: 'Everyone around the spot moves at half speed for 6 seconds.',
      target: 'point', range: 9, energy: 70, cooldown: 14, level: 3, autocast: true,
      effect: area(2.5, 'enemies', status({ speed: -0.5 }, 6)),
    },
    third: {
      name: 'Third Opinion', fx: FX.jet, desc: 'After 2 seconds the spot disagrees with everyone on it: 200 damage.',
      target: 'point', range: 11, energy: 170, cooldown: 90, level: 5, autocast: true, only: { ground: true },
      effect: delay(2, area(3, 'enemies', damage(200, { structure: 100 }))),
    },
  },
  art: model(secondOpinionArt),
  sound: { attack: S.cannon, death: S.wreck, ready: S.squeak, ability: { dose: S.splash, sedate: S.jet, third: S.cannon } },
});
`;export{e as default};
