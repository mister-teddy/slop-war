const e=`// What a building looks like when it has somewhere else to be.
import { type Clips } from '@slopwar/api';
import { groove, type V3, type View } from '@slopwar/api/kit';
import { b } from '../ids.ts';
import { FX, S } from '../art.ts';
import { bowBirch, eyeBirch, hollowOak, model, rootLegs, strides } from '../model.ts';

const stride = (v: View, z: number, arms: boolean): Clips => {
  const side = (y: number): V3 => [0, 0.32 * y, z + 0.7];
  return groove(v, [{ part: 'crown', at: [0, 0, z + 1], loose: 1.8 }, ...(arms ? [{ part: 'arm-r', at: side(1), loose: 2.4 }, { part: 'arm-l', at: side(-1), loose: 2.4 }] : [{ part: 'eye', at: [0, 0, 0] as V3, loose: 1 }]), ...(arms ? [{ part: 'glow', at: [0, 0, 0] as V3, loose: 1 }] : [])], { beat: 4.2, step: 1.1, hop: 0.03, sway: 1.6, hit: 1.9, topples: true });
};

export const stridingHollow = b.unit({
  name: 'Striding Hollow',
  desc: 'Home, on the move. Roots again wherever it fits.',
  tier: 2,
  supply: 0, hp: 1000, armor: 2, speed: 1.6, sight: 9, size: 'large', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Bough', fx: FX.splinters, damage: 34, cooldown: 1.8, range: 1, targets: 'ground' }],
  art: model((v) => { rootLegs(v, 1.05, 0.44); hollowOak(v, strides, 0.4); return stride(v, 0.4, true); }),
  sound: { attack: S.thud, death: S.fall, ready: S.creak },
});

export const stridingBough = b.unit({
  name: 'Striding Bough',
  desc: 'Two birches, one opinion about where the fight is.',
  tier: 1,
  supply: 0, hp: 500, armor: 1, speed: 1.9, sight: 9, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Switch', fx: FX.splinters, damage: 19, cooldown: 1.6, range: 1, targets: 'ground' }],
  art: model((v) => { rootLegs(v, 0.86, 0.44); bowBirch(v, strides, 0.4); return stride(v, 0.4, true); }),
  sound: { attack: S.thud, death: S.fall, ready: S.creak },
});

export const stridingBirch = b.unit({
  name: 'Striding Birch',
  desc: 'A lookout that would like a better view.',
  tier: 1,
  supply: 0, hp: 260, armor: 1, speed: 2.1, sight: 10, size: 'medium', attributes: ['armored', 'bio'],
  weapons: [{ name: 'Root', fx: FX.splinters, damage: 12, cooldown: 1.5, range: 1, targets: 'ground' }],
  art: model((v) => { rootLegs(v, 0.7, 0.42); eyeBirch(v, strides, 0.36); return stride(v, 0.36, false); }),
  sound: { attack: S.thud, death: S.fall, ready: S.creak },
});
`;export{e as default};
