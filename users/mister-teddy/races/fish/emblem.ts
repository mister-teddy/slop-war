// Fish flag: a whale of stars over a small moon.
import type { Picture, Shape } from '@slopwar/api';

const star = (x: number, y: number, r: number): Shape => ({
  shape: 'poly',
  points: Array.from({ length: 8 }, (_, i): [number, number] => {
    const [g, q] = [(i / 8) * Math.PI * 2, i % 2 ? r * 0.25 : r];
    return [x + Math.cos(g) * q, y + Math.sin(g) * q];
  }),
  fill: '#ffffff',
});

export const emblem: Picture = {
  parts: [
    { shape: 'circle', x: 0, y: 0, r: 0.95, fill: '#150a33', stroke: '#8a6bff', width: 0.08 },
    { shape: 'circle', x: 0, y: 0.95, r: 0.52, fill: '#3a2590' },
    { shape: 'poly', points: [[-0.5, 0.0], [-0.84, -0.34], [-0.56, -0.26], [-0.44, -0.5], [-0.36, -0.12]], fill: '#7ff4ff' },
    { shape: 'poly', points: [[-0.52, -0.08], [-0.3, -0.12], [0.02, -0.26], [0.36, -0.28], [0.62, -0.14], [0.7, 0.08], [0.6, 0.24], [0.34, 0.34], [0.02, 0.3], [-0.26, 0.14]], fill: '#7ff4ff' },
    { shape: 'poly', points: [[0.2, 0.24], [0.06, 0.62], [0.38, 0.32]], fill: '#4aa8e8' },
    ...[0.1, 0.17, 0.24].map((y): Shape => ({ shape: 'line', from: [0.12, y], to: [0.6, y - 0.02], stroke: '#2a1468', width: 0.03 })),
    { shape: 'circle', x: 0.46, y: -0.06, r: 0.05, fill: '#150a33' },
    star(0.1, -0.62, 0.15), star(-0.56, 0.42, 0.1), star(0.62, -0.5, 0.09), star(-0.14, 0.02, 0.09), star(0.22, -0.1, 0.07),
  ],
};
