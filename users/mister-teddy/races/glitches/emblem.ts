// Glitches flag: the switch, on six legs, with its double showing.
import { linearGradient, radialGradient, type Picture, type Shape } from '@slopwar/api';

const INK = '#1f1a2a';
const both = (f: (x: 1 | -1) => Shape): Shape[] => [f(1), f(-1)];
const round = (n: number): number => Math.round(n * 1e3) / 1e3;
const octagon = (r: number, dx = 0): [number, number][] => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [round(Math.cos(a) * r + dx), round(Math.sin(a) * r - 0.04)]; });
const leg = (knee: readonly [number, number], foot: readonly [number, number]): Shape[] => [
  ...both((x) => ({ shape: 'line', from: [0.4 * x, knee[1] * 0.5], to: [knee[0] * x, knee[1]], stroke: INK, width: 0.17 })),
  ...both((x) => ({ shape: 'line', from: [0.4 * x, knee[1] * 0.5], to: [knee[0] * x, knee[1]], stroke: '#8f6a9e', width: 0.09 })),
  ...both((x) => ({ shape: 'poly', points: [[(knee[0] - 0.08) * x, knee[1] - 0.03], [(knee[0] + 0.07) * x, knee[1] - 0.03], [foot[0] * x, foot[1]]], fill: '#77728c', stroke: INK, width: 0.045 })),
  ...both((x) => ({ shape: 'circle', x: knee[0] * x, y: knee[1], r: 0.085, fill: '#8f6a9e', stroke: INK, width: 0.045 })),
];

export const emblem: Picture = {
  parts: [
    ...leg([0.8, -0.5], [0.96, 0.1]), ...leg([0.84, -0.04], [0.9, 0.66]), ...leg([0.62, 0.42], [0.56, 0.96]),
    { shape: 'poly', points: octagon(0.66, -0.07), fill: '#37e4ff' },
    { shape: 'poly', points: octagon(0.66, 0.07), fill: '#ff4f9a' },
    { shape: 'poly', points: octagon(0.66), fill: linearGradient([-0.4, -0.6], [0.5, 0.6], ['#fbf4e4', '#a8977f']), stroke: INK, width: 0.07 },
    { shape: 'poly', points: octagon(0.5), fill: '#16211d', stroke: INK, width: 0.05 },
    { shape: 'circle', x: 0, y: -0.04, r: 0.48, fill: radialGradient(0, -0.04, 0.48, ['#b8ff4d70', '#b8ff4d00']) },
    { shape: 'curve', start: [0.166, -0.253], segments: [{ cp1: [0.29, -0.156], cp2: [0.306, 0.027], to: [0.199, 0.143] }, { cp1: [0.092, 0.259], cp2: [-0.092, 0.259], to: [-0.199, 0.143] }, { cp1: [-0.306, 0.027], cp2: [-0.29, -0.156], to: [-0.166, -0.253] }], stroke: '#b8ff4d', width: 0.095 },
    { shape: 'line', from: [0, -0.36], to: [0, -0.06], stroke: '#b8ff4d', width: 0.095 },
  ],
};
