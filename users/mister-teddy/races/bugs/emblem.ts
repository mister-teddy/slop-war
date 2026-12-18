// Bugs flag: a beetle on a hive-green badge.
import type { TopSprite } from '@slopwar/api';

export const emblem: TopSprite = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 0.95, fill: '#22301a', stroke: '#b6e03c', width: 0.1 },
    { shape: 'line', from: [-0.12, -0.5], to: [-0.3, -0.72], stroke: '#b6e03c', width: 0.06 },
    { shape: 'line', from: [0.12, -0.5], to: [0.3, -0.72], stroke: '#b6e03c', width: 0.06 },
    { shape: 'line', from: [-0.5, -0.15], to: [0.5, -0.15], stroke: '#b6e03c', width: 0.07 },
    { shape: 'line', from: [-0.52, 0.12], to: [0.52, 0.12], stroke: '#b6e03c', width: 0.07 },
    { shape: 'line', from: [-0.48, 0.4], to: [0.48, 0.4], stroke: '#b6e03c', width: 0.07 },
    { shape: 'circle', x: 0, y: -0.4, r: 0.17, fill: '#8fb52a' },
    { shape: 'ellipse', x: 0, y: 0.12, rx: 0.32, ry: 0.44, fill: '#b6e03c' },
    { shape: 'line', from: [0, -0.3], to: [0, 0.55], stroke: '#22301a', width: 0.05 },
  ],
};
