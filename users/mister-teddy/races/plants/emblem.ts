// Plants flag: a sprout that just opened its eyes.
import type { Picture, Shape } from '@slopwar/api';

const leaf = (k: number): Shape => ({ shape: 'poly', points: [[0, -0.34], [0.14 * k, -0.62], [0.44 * k, -0.78], [0.76 * k, -0.66], [0.6 * k, -0.4], [0.32 * k, -0.28]], fill: '#7fd63f', stroke: '#1f3a1c', width: 0.05 });
const eye = (x: number): Shape[] => [
  { shape: 'circle', x, y: 0.14, r: 0.19, fill: '#ffffff', stroke: '#1f3a1c', width: 0.045 },
  { shape: 'circle', x: x * 0.86, y: 0.16, r: 0.09, fill: '#1b2417' },
  { shape: 'circle', x: x * 0.86 + 0.03, y: 0.12, r: 0.03, fill: '#ffffff' },
];

export const emblem: Picture = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 0.95, fill: '#ffe04a', stroke: '#1f3a1c', width: 0.08 },
    { shape: 'line', from: [0, -0.1], to: [0, -0.42], stroke: '#3f9a2c', width: 0.11 },
    leaf(1), leaf(-1),
    { shape: 'poly', points: [[0, -0.24], [0.3, -0.18], [0.5, 0.04], [0.54, 0.3], [0.4, 0.56], [0.14, 0.68], [-0.14, 0.68], [-0.4, 0.56], [-0.54, 0.3], [-0.5, 0.04], [-0.3, -0.18]], fill: '#ff6fa6', stroke: '#1f3a1c', width: 0.06 },
    ...eye(-0.21), ...eye(0.21),
    { shape: 'line', from: [-0.09, 0.45], to: [0.09, 0.45], stroke: '#1f3a1c', width: 0.05 },
  ],
};
