// Plants flag: a leaf on a garden badge.
import type { TopSprite } from '@slopwar/api';

export const emblem: TopSprite = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 0.95, fill: '#183a22', stroke: '#6fe08a', width: 0.1 },
    {
      shape: 'curve',
      start: [0, 0.62],
      segments: [{ cp1: [-0.62, 0.2], cp2: [-0.4, -0.45], to: [0, -0.62] }, { cp1: [0.4, -0.45], cp2: [0.62, 0.2], to: [0, 0.62] }],
      closed: true,
      fill: '#6fe08a',
    },
    { shape: 'line', from: [0, 0.62], to: [0, -0.45], stroke: '#183a22', width: 0.06 },
    { shape: 'line', from: [0, 0.1], to: [-0.22, -0.12], stroke: '#183a22', width: 0.05 },
    { shape: 'line', from: [0, 0.1], to: [0.22, -0.12], stroke: '#183a22', width: 0.05 },
  ],
};
