// Monster flag: an open mouth coming up behind the skyline.
import { linearGradient, radialGradient, type Picture, type Shape } from '@slopwar/api';

const INK = '#0e151c';
const both = (f: (x: 1 | -1) => Shape): Shape[] => [f(1), f(-1)];

export const emblem: Picture = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 0.95, fill: radialGradient(0, 0.3, 1.2, ['#ff9db3', '#7a1f4a']), stroke: INK, width: 0.08 },
    ...both((x) => ({ shape: 'poly', points: [[0.3 * x, -0.46], [0.42 * x, -0.84], [0.5 * x, -0.62], [0.66 * x, -0.72], [0.56 * x, -0.34]], fill: '#ffc2cf', stroke: INK, width: 0.045 })),
    { shape: 'poly', points: [[-0.52, -0.42], [-0.24, -0.6], [0.24, -0.6], [0.52, -0.42], [0.66, 0], [0.6, 0.5], [-0.6, 0.5], [-0.66, 0]], fill: linearGradient([0, -0.6], [0, 0.5], ['#6a9a9c', '#1c3a45']), stroke: INK, width: 0.06 },
    ...both((x) => ({ shape: 'poly', points: [[0.12 * x, -0.2], [0.5 * x, -0.36], [0.44 * x, -0.1], [0.2 * x, -0.06]], fill: '#fff0b0', stroke: INK, width: 0.04 })),
    ...both((x) => ({ shape: 'circle', x: 0.31 * x, y: -0.18, r: 0.05, fill: INK })),
    { shape: 'poly', points: [[-0.46, 0.08], [0.46, 0.08], [0.52, 0.5], [-0.52, 0.5]], fill: linearGradient([0, 0.1], [0, 0.5], ['#2a0f1d', '#ff5f8a']), stroke: INK, width: 0.045 },
    ...[-0.34, -0.12, 0.12, 0.34].map((x): Shape => ({ shape: 'poly', points: [[x - 0.09, 0.09], [x + 0.09, 0.09], [x, 0.29]], fill: '#fbf4e2', stroke: INK, width: 0.025 })),
    { shape: 'poly', points: [[-0.8, 0.52], [-0.8, 0.3], [-0.56, 0.3], [-0.56, 0.42], [-0.4, 0.42], [-0.4, 0.2], [-0.22, 0.2], [-0.22, 0.46], [0.02, 0.46], [0.02, 0.32], [0.2, 0.32], [0.2, 0.44], [0.38, 0.44], [0.38, 0.14], [0.56, 0.14], [0.56, 0.38], [0.8, 0.38], [0.8, 0.52], [0.46, 0.83], [-0.46, 0.83]], fill: '#141d27', stroke: INK, width: 0.04 },
    ...([[-0.68, 0.42], [-0.31, 0.34], [-0.31, 0.5], [0.1, 0.44], [0.47, 0.28], [0.47, 0.46], [0.68, 0.5], [-0.1, 0.62], [0.24, 0.6]] as const).map(([x, y]): Shape => ({ shape: 'rect', x: x - 0.035, y: y - 0.035, w: 0.07, h: 0.07, fill: '#fff0b0' })),
  ],
};
