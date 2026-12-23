// Bugs flag: a horned skull with too many eyes.
import type { Picture, Shape } from '@slopwar/api';

const horn = (k: number): Shape => ({ shape: 'poly', points: [[0.26 * k, -0.3], [0.6 * k, -0.42], [0.72 * k, -0.7], [0.56 * k, -0.9], [0.9 * k, -0.72], [0.88 * k, -0.34], [0.5 * k, 0.0]], fill: '#f3e6c4', stroke: '#1f0e12', width: 0.05 });
const eye = (x: number, y: number, r: number): Shape => ({ shape: 'circle', x, y, r, fill: '#c8ff4a', stroke: '#1f0e12', width: 0.05 });
const tooth = (x: number): Shape => ({ shape: 'poly', points: [[x - 0.09, 0.4], [x + 0.09, 0.4], [x * 1.05, 0.74]], fill: '#f3e6c4', stroke: '#1f0e12', width: 0.03 });

export const emblem: Picture = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 0.95, fill: '#5a1226', stroke: '#1f0e12', width: 0.08 },
    horn(1), horn(-1),
    { shape: 'poly', points: [[-0.42, -0.36], [0, -0.52], [0.42, -0.36], [0.56, 0.02], [0.4, 0.42], [0, 0.54], [-0.4, 0.42], [-0.56, 0.02]], fill: '#c98a5e', stroke: '#1f0e12', width: 0.06 },
    { shape: 'line', from: [0, -0.5], to: [0, 0.02], stroke: '#7a3b2a', width: 0.05 },
    eye(-0.24, -0.02, 0.15), eye(0.24, -0.02, 0.15), eye(-0.13, -0.27, 0.08), eye(0.13, -0.27, 0.08),
    ...[-0.24, 0, 0.24].map(tooth),
  ],
};
