// Bears flag: a grizzly with honey running down its brow.
import { linearGradient, radialGradient, type Picture, type Shape } from '@slopwar/api';
import { C, KIND, T } from './art.ts';

const { fur: [coat, shade], muzzle: [cream, tan] } = KIND.grizzly;
const both = (f: (x: 1 | -1) => Shape): Shape[] => [f(1), f(-1)];

export const emblem: Picture = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 0.95, fill: radialGradient(0, -0.3, 1.3, ['#8fc25a', '#1f4a2a']), stroke: C.ink, width: 0.08 },
    ...both((x) => ({ shape: 'circle', x: 0.47 * x, y: -0.42, r: 0.23, fill: shade, stroke: C.ink, width: 0.06 })),
    ...both((x) => ({ shape: 'circle', x: 0.46 * x, y: -0.4, r: 0.11, fill: tan })),
    { shape: 'ellipse', x: 0, y: 0.08, rx: 0.66, ry: 0.6, fill: linearGradient([0, -0.5], [0, 0.7], [coat, shade]), stroke: C.ink, width: 0.06 },
    {
      shape: 'curve', start: [-0.52, -0.28], closed: true, fill: linearGradient([0, -0.6], [0, 0.05], [...T.honey]), stroke: C.ink, width: 0.045,
      segments: [
        { cp1: [-0.42, -0.48], cp2: [-0.22, -0.6], to: [0, -0.6] }, { cp1: [0.22, -0.6], cp2: [0.42, -0.48], to: [0.52, -0.28] },
        { cp1: [0.56, -0.02], cp2: [0.38, -0.02], to: [0.36, -0.22] }, { cp1: [0.33, -0.33], cp2: [0.18, -0.33], to: [0.15, -0.22] },
        { cp1: [0.15, 0.14], cp2: [-0.07, 0.14], to: [-0.07, -0.22] }, { cp1: [-0.1, -0.33], cp2: [-0.22, -0.33], to: [-0.25, -0.24] },
        { cp1: [-0.28, -0.04], cp2: [-0.52, -0.04], to: [-0.52, -0.28] },
      ],
    },
    { shape: 'line', from: [-0.27, -0.43], to: [-0.1, -0.49], stroke: C.white, width: 0.05 },
    ...both((x) => ({ shape: 'circle', x: 0.29 * x, y: 0.03, r: 0.09, fill: C.ink })),
    ...both((x) => ({ shape: 'circle', x: 0.29 * x - 0.03, y: 0, r: 0.032, fill: C.white })),
    { shape: 'ellipse', x: 0, y: 0.34, rx: 0.33, ry: 0.25, fill: linearGradient([0, 0.1], [0, 0.6], [cream, tan]), stroke: C.ink, width: 0.045 },
    { shape: 'ellipse', x: 0, y: 0.22, rx: 0.13, ry: 0.085, fill: C.nose },
    { shape: 'poly', points: [[-0.14, 0.4], [0.14, 0.4], [0, 0.5]], fill: C.nose },
  ],
};
