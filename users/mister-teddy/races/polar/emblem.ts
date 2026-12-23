// Polar flag: a lantern burning inside a snowflake.
import { radialGradient, type Picture, type Shape } from '@slopwar/api';

const INK = '#15263f';
const arm = (g: number): Shape[] => {
  const [c, s] = [Math.cos(g), Math.sin(g)];
  const P = (r: number, k: number): [number, number] => [c * r - s * k, s * r + c * k];
  return [
    { shape: 'line', from: P(0.2, 0), to: P(0.8, 0), stroke: '#ffffff', width: 0.12 },
    { shape: 'line', from: P(0.52, 0), to: P(0.7, 0.18), stroke: '#ffffff', width: 0.09 },
    { shape: 'line', from: P(0.52, 0), to: P(0.7, -0.18), stroke: '#ffffff', width: 0.09 },
  ];
};

export const emblem: Picture = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 0.95, fill: radialGradient(-0.3, -0.4, 1.5, ['#6fc3f2', '#1f4f94']), stroke: INK, width: 0.08 },
    ...[0, 1, 2, 3, 4, 5].flatMap((i) => arm(Math.PI / 6 + (i * Math.PI) / 3)),
    { shape: 'poly', points: [[0, -0.42], [0.36, -0.21], [0.36, 0.21], [0, 0.42], [-0.36, 0.21], [-0.36, -0.21]], fill: '#b07a1e', stroke: INK, width: 0.06 },
    { shape: 'circle', x: 0, y: 0, r: 0.24, fill: radialGradient(0, 0, 0.26, ['#fff6cf', '#ffb03a']), stroke: INK, width: 0.04 },
  ],
};
