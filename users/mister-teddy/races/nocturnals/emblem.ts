// Nocturnals flag: a bat across the moon, with its eyes open.
import { linearGradient, radialGradient, type Picture, type Shape } from '@slopwar/api';

const INK = '#150c22';
const both = (f: (x: 1 | -1) => Shape): Shape[] => [f(1), f(-1)];

export const emblem: Picture = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 0.95, fill: linearGradient([0, -0.9], [0, 0.9], ['#4a3a78', '#1d1430']), stroke: INK, width: 0.08 },
    { shape: 'circle', x: 0, y: -0.12, r: 0.62, fill: radialGradient(-0.15, -0.3, 0.9, ['#fffbe0', '#ffd76a']), stroke: INK, width: 0.05 },
    { shape: 'circle', x: -0.3, y: -0.4, r: 0.1, fill: '#e9c768' },
    { shape: 'circle', x: 0.34, y: -0.36, r: 0.07, fill: '#e9c768' },
    ...both((x) => ({ shape: 'poly', points: [[0.1 * x, 0.0], [0.4 * x, -0.2], [0.82 * x, -0.12], [0.76 * x, 0.2], [0.58 * x, 0.12], [0.46 * x, 0.34], [0.3 * x, 0.22], [0.14 * x, 0.42]], fill: linearGradient([0, -0.2], [0, 0.4], ['#80549a', '#2c1743']), stroke: INK, width: 0.05 })),
    ...both((x) => ({ shape: 'poly', points: [[0.05 * x, -0.12], [0.2 * x, -0.42], [0.25 * x, -0.02]], fill: '#80549a', stroke: INK, width: 0.045 })),
    { shape: 'ellipse', x: 0, y: 0.12, rx: 0.25, ry: 0.28, fill: linearGradient([0, -0.2], [0, 0.4], ['#8b5fa6', '#3a2154']), stroke: INK, width: 0.05 },
    ...both((x) => ({ shape: 'circle', x: 0.1 * x, y: 0.06, r: 0.075, fill: '#fff3bd', stroke: INK, width: 0.03 })),
    ...both((x) => ({ shape: 'circle', x: 0.09 * x, y: 0.07, r: 0.032, fill: INK })),
    ...both((x) => ({ shape: 'poly', points: [[0.03 * x, 0.23], [0.1 * x, 0.22], [0.065 * x, 0.36]], fill: '#f3ebf7', stroke: INK, width: 0.02 })),
  ],
};
