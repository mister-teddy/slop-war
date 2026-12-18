// Birds flag: spread wings on a dusk-violet badge.
import type { TopSprite } from '@slopwar/api';

export const emblem: TopSprite = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 0.95, fill: '#2a1f4a', stroke: '#c58cff', width: 0.1 },
    {
      shape: 'poly',
      points: [[-0.68, -0.22], [-0.3, -0.02], [0, 0.18], [0.3, -0.02], [0.68, -0.22], [0.5, 0.12], [0, 0.48], [-0.5, 0.12]],
      fill: '#c58cff',
    },
    { shape: 'circle', x: 0, y: -0.02, r: 0.13, fill: '#efd9ff' },
  ],
};
