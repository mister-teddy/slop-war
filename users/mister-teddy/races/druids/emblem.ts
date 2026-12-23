// Druids flag: antlers holding up the moon, and one leaf on its way down.
import { linearGradient, radialGradient, type Picture, type Shape } from '@slopwar/api';

const INK = '#231512';
const both = (f: (x: 1 | -1) => Shape): Shape[] => [f(1), f(-1)];

export const emblem: Picture = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 0.95, fill: linearGradient([0, -0.9], [0, 0.9], ['#d9582f', '#6d1a20']), stroke: INK, width: 0.08 },
    { shape: 'circle', x: 0, y: -0.24, r: 0.42, fill: radialGradient(-0.1, -0.36, 0.6, ['#ffffff', '#a9dcf2']), stroke: INK, width: 0.05 },
    { shape: 'circle', x: 0.15, y: -0.34, r: 0.33, fill: '#b8432a' },
    ...both((x) => ({ shape: 'curve', start: [0.08 * x, 0.3], segments: [{ cp1: [0.62 * x, 0.2], to: [0.66 * x, -0.2] }, { cp1: [0.68 * x, -0.44], to: [0.5 * x, -0.62] }], stroke: INK, width: 0.19 })),
    ...both((x) => ({ shape: 'line', from: [0.6 * x, -0.06], to: [0.34 * x, -0.3], stroke: INK, width: 0.16 })),
    ...both((x) => ({ shape: 'line', from: [0.52 * x, 0.12], to: [0.8 * x, 0.02], stroke: INK, width: 0.15 })),
    ...both((x) => ({ shape: 'curve', start: [0.08 * x, 0.3], segments: [{ cp1: [0.62 * x, 0.2], to: [0.66 * x, -0.2] }, { cp1: [0.68 * x, -0.44], to: [0.5 * x, -0.62] }], stroke: '#f7ead0', width: 0.11 })),
    ...both((x) => ({ shape: 'line', from: [0.6 * x, -0.06], to: [0.34 * x, -0.3], stroke: '#f7ead0', width: 0.08 })),
    ...both((x) => ({ shape: 'line', from: [0.52 * x, 0.12], to: [0.8 * x, 0.02], stroke: '#f7ead0', width: 0.07 })),
    { shape: 'poly', points: [[0, 0.16], [0.2, 0.3], [0.22, 0.5], [0, 0.84], [-0.22, 0.5], [-0.2, 0.3]], fill: linearGradient([-0.2, 0.2], [0.2, 0.8], ['#ffd257', '#c9731c']), stroke: INK, width: 0.055 },
    { shape: 'line', from: [0, 0.26], to: [0, 0.72], stroke: '#8f4a14', width: 0.035 },
    ...both((x) => ({ shape: 'line', from: [0, 0.5], to: [0.12 * x, 0.38], stroke: '#8f4a14', width: 0.025 })),
  ],
};
