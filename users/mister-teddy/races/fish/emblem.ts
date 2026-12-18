// Fish flag: a shielded fish on a deep-water badge.
import type { TopSprite } from '@slopwar/api';

export const emblem: TopSprite = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 0.95, fill: '#0e3a5c', stroke: '#5fd0ff', width: 0.1 },
    { shape: 'poly', points: [[0.22, 0], [0.62, -0.32], [0.62, 0.32]], fill: '#2f9fd8' },
    { shape: 'ellipse', x: -0.1, y: 0, rx: 0.45, ry: 0.27, fill: '#5fd0ff' },
    { shape: 'curve', start: [-0.15, -0.26], segments: [{ cp1: [-0.05, -0.05], to: [-0.15, 0.26] }], stroke: '#0e3a5c', width: 0.05 },
    { shape: 'circle', x: -0.35, y: -0.06, r: 0.06, fill: '#0e3a5c' },
  ],
};
