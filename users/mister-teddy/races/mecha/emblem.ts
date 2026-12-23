// Mecha flag: a mouse at the controls, seen through the glass.
import { linearGradient, radialGradient, type Picture, type Shape } from '@slopwar/api';

const INK = '#15181f';
const both = (f: (x: 1 | -1) => Shape): Shape[] => [f(1), f(-1)];
const cog = Array.from({ length: 24 }, (_, i): [number, number] => { const g = ((i + 0.5) / 24) * Math.PI * 2; const r = Math.floor(i / 2) % 2 ? 0.95 : 0.8; return [Math.round(Math.cos(g) * r * 1e3) / 1e3, Math.round(Math.sin(g) * r * 1e3) / 1e3]; });

export const emblem: Picture = {
  parts: [
    { shape: 'poly', points: cog, fill: linearGradient([-0.7, -0.7], [0.7, 0.7], ['#ffe08a', '#c0741a']), stroke: INK, width: 0.07 },
    { shape: 'circle', x: 0, y: 0, r: 0.66, fill: radialGradient(-0.2, -0.3, 1.1, ['#3e6a80', '#12202c']), stroke: INK, width: 0.07 },
    ...both((x) => ({ shape: 'circle', x: 0.36 * x, y: -0.3, r: 0.23, fill: '#d9d3cf', stroke: INK, width: 0.055 })),
    ...both((x) => ({ shape: 'circle', x: 0.36 * x, y: -0.3, r: 0.13, fill: '#ff9db3' })),
    { shape: 'ellipse', x: 0, y: 0.06, rx: 0.4, ry: 0.36, fill: radialGradient(-0.12, -0.08, 0.6, ['#ebe6e2', '#a39a94']), stroke: INK, width: 0.055 },
    { shape: 'ellipse', x: 0, y: 0.2, rx: 0.26, ry: 0.18, fill: '#fff6e4' },
    ...both((x) => ({ shape: 'circle', x: 0.17 * x, y: 0, r: 0.07, fill: INK })),
    ...both((x) => ({ shape: 'circle', x: 0.17 * x - 0.02, y: -0.025, r: 0.024, fill: '#ffffff' })),
    { shape: 'poly', points: [[-0.075, 0.25], [0.075, 0.25], [0.065, 0.41], [-0.065, 0.41]], fill: '#fffdf2', stroke: INK, width: 0.03 },
    { shape: 'line', from: [0, 0.26], to: [0, 0.4], stroke: INK, width: 0.02 },
    { shape: 'circle', x: 0, y: 0.16, r: 0.06, fill: '#ff9db3', stroke: INK, width: 0.025 },
    { shape: 'circle', x: 0, y: 0, r: 0.66, fill: radialGradient(-0.2, -0.35, 1, ['#ffffff20', '#7fe6f538']), stroke: '#e6fdff', width: 0.045 },
    { shape: 'ellipse', x: -0.32, y: -0.4, rx: 0.16, ry: 0.07, rotate: -40, fill: '#ffffffd0' },
  ],
};
