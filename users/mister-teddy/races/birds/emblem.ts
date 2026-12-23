// Birds flag: a circus tent under a gold star.
import type { Picture } from '@slopwar/api';

export const emblem: Picture = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 0.95, fill: '#5b2a5e', stroke: '#ffcf4a', width: 0.1 },
    { shape: 'poly', points: [[-0.46, 0.2], [-0.4, 0.6], [0.4, 0.6], [0.46, 0.2]], fill: '#fff1d2' },
    { shape: 'poly', points: [[-0.27, 0.2], [-0.24, 0.6], [-0.08, 0.6], [-0.09, 0.2]], fill: '#e0483f' },
    { shape: 'poly', points: [[0.09, 0.2], [0.08, 0.6], [0.24, 0.6], [0.27, 0.2]], fill: '#e0483f' },
    { shape: 'poly', points: [[0, -0.42], [-0.16, -0.08], [-0.62, 0.22], [0.62, 0.22], [0.16, -0.08]], fill: '#fff1d2' },
    { shape: 'poly', points: [[0, -0.42], [-0.16, -0.08], [-0.62, 0.22], [-0.36, 0.22], [-0.08, -0.08]], fill: '#e0483f' },
    { shape: 'poly', points: [[0, -0.42], [-0.04, -0.08], [-0.12, 0.22], [0.12, 0.22], [0.04, -0.08]], fill: '#e0483f' },
    { shape: 'poly', points: [[0, -0.42], [0.16, -0.08], [0.62, 0.22], [0.36, 0.22], [0.08, -0.08]], fill: '#e0483f' },
    { shape: 'poly', points: [[0, -0.78], [0.05, -0.64], [0.19, -0.64], [0.08, -0.55], [0.12, -0.41], [0, -0.49], [-0.12, -0.41], [-0.08, -0.55], [-0.19, -0.64], [-0.05, -0.64]], fill: '#ffcf4a' },
  ],
};
