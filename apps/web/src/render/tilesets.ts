// How each kind of land looks: its colours, what grows on it and what drifts over it.

import type { Fx, FxMatter } from '@slopwar/api';
import type { Tileset } from '@slopwar/engine/map/gamemap.ts';
import type { TreeKind } from './forest.ts';
import type { Growth, Prop } from './scenery.ts';

type Hex = Fx['color'];

export interface Palette {
  /** Bare ground by height. */
  low: string;
  mid: string;
  high: string;
  /** Large soft patches of other soil. */
  tintA: string;
  tintB: string;
  /** What lies over the ground in clear-edged patches: grass, snow, moss. */
  cover: string;
  /** Share of the ground it takes. */
  covered: number;
  /** What is worked into the ground: mown stripes, or the cells of a comb. */
  pattern?: 'mown' | 'comb';
  rock: string;
  /** Rough ground, laid out as paths. Default: strewn with rock. */
  path?: string;
  liquid: 'water' | 'lava' | 'sky' | 'trunks' | 'honey';
  water: string;
  deep: string;
  edge: string;
  pebble: Hex;
  /** Colours of flowers, caps and shells. */
  bloom: readonly string[];
  /** On covered ground, on bare ground, at a shore, on the water. Weights add up to props per tile. */
  grows: Growth;
  bare: Growth;
  shore: Growth;
  afloat: Growth;
  /** Stand on rocks, where nobody walks. */
  tall: readonly Prop[];
  /** The woods, on maps that have them. */
  trees: readonly TreeKind[];
  /** They stand close in even rows, every other row shifted by this many tiles. */
  rows?: number;
  /** What is left of a felled one. Default: a stump. */
  stump?: Prop;
  /** Barks of the trunks among them that run up out of sight. For woods with nothing but an abyss to their north. */
  giants?: readonly Hex[];
  leaf: readonly Hex[];
  /** What a falling tree throws. */
  leafMatter: FxMatter;
  air?: Air;
  /** Strength of cloud shadows. */
  clouds: number;
}

/** Bits drifting over the whole view. */
export interface Air {
  fx: Fx;
  /** Per 100 000 px² of view. */
  n: number;
  /** px/s */
  vx: number;
  vy: number;
  sway: number;
  size: number;
  alpha: number;
  /** Lights that come and go. */
  blinks?: boolean;
}

export const TILESETS: Record<Tileset, Palette> = {
  badlands: {
    low: '#4f4032', mid: '#6f5a42', high: '#927a57', tintA: '#7e5433', tintB: '#57563f', cover: '#7c7446', covered: 0.36, rock: '#66564a',
    liquid: 'water', water: '#2a6a7a', deep: '#123a48', edge: '#0d0b09', pebble: '#a28d6b', bloom: ['#d8b04a', '#c46a3a'],
    grows: { tuft: 0.5, bush: 0.02 }, bare: { pebble: 0.35, crack: 0.05, bone: 0.012, twig: 0.03 }, shore: { reed: 0.3, pebble: 0.4 }, afloat: {},
    tall: ['boulder', 'boulder', 'deadtree', 'ribs'],
    trees: ['acacia'], leaf: ['#8a8a42', '#7a7438'], leafMatter: 'leaves',
    air: { fx: { matter: 'dust', color: '#c8ab80' }, n: 1.6, vx: 34, vy: 6, sway: 8, size: 26, alpha: 0.16 }, clouds: 0.12,
  },
  frost: {
    low: '#5d6c7c', mid: '#7d90a2', high: '#a4b6c6', tintA: '#8a9fb4', tintB: '#65747e', cover: '#dbe8f2', covered: 0.58, rock: '#5b6673',
    liquid: 'water', water: '#2f6d96', deep: '#123c5e', edge: '#0a0d10', pebble: '#aebccb', bloom: ['#9fd8ff'],
    grows: { drift: 0.09, shardlet: 0.03 }, bare: { pebble: 0.3, crack: 0.06, tuft: 0.08 }, shore: { shardlet: 0.2, pebble: 0.2 }, afloat: { floe: 0.4 },
    tall: ['spire', 'boulder', 'spire'],
    trees: ['fir'], leaf: ['#3f6a72', '#4a7a7c'], leafMatter: 'snow',
    air: { fx: { matter: 'snow', color: '#ffffff' }, n: 9, vx: 16, vy: 34, sway: 12, size: 2.2, alpha: 0.75 }, clouds: 0.1,
  },
  ash: {
    low: '#38312e', mid: '#4d4540', high: '#665b55', tintA: '#5a3a2a', tintB: '#3d3d40', cover: '#7b7069', covered: 0.34, rock: '#332d2b',
    liquid: 'lava', water: '#e2561a', deep: '#5e1206', edge: '#080605', pebble: '#8a7d74', bloom: ['#ff9a4a'],
    grows: { pebble: 0.2, twig: 0.05 }, bare: { pebble: 0.3, crack: 0.12, ember: 0.04, bone: 0.015 }, shore: { pebble: 0.5, ember: 0.2 }, afloat: { slab: 0.24 },
    tall: ['deadtree', 'boulder', 'vent'],
    trees: ['bare'], leaf: ['#3a302c'], leafMatter: 'splinters',
    air: { fx: { matter: 'dust', color: '#b8aca4' }, n: 5, vx: 9, vy: 20, sway: 14, size: 1.7, alpha: 0.6 }, clouds: 0.1,
  },
  verdant: {
    low: '#5a5236', mid: '#74683f', high: '#8f8052', tintA: '#6a7a3a', tintB: '#58583a', cover: '#5f8a3c', covered: 0.68, rock: '#6a6a5c',
    liquid: 'water', water: '#2f7f92', deep: '#12414f', edge: '#0a0e08', pebble: '#a8a486', bloom: ['#ffffff', '#ffd84a', '#ff8fb0', '#9ab8ff'],
    grows: { tuft: 0.75, flower: 0.16, bush: 0.02, mushroom: 0.02 }, bare: { pebble: 0.35, tuft: 0.12, twig: 0.04 }, shore: { reed: 0.6, pebble: 0.2 }, afloat: { lily: 0.14 },
    tall: ['boulder', 'stump', 'bush', 'boulder'],
    trees: ['oak', 'oak', 'birch'], leaf: ['#5f9a3a', '#4f8a38', '#7ab04a'], leafMatter: 'leaves',
    air: { fx: { matter: 'petals', color: '#fff4f6' }, n: 1.1, vx: 18, vy: 11, sway: 18, size: 2.4, alpha: 0.7 }, clouds: 0.15,
  },
  jungle: {
    low: '#3b3a26', mid: '#4b4a2c', high: '#5f5c38', tintA: '#4a5a34', tintB: '#56482a', cover: '#2f6a38', covered: 0.78, rock: '#4a5c48',
    liquid: 'water', water: '#3c8a72', deep: '#174a3e', edge: '#060a07', pebble: '#8a9a68', bloom: ['#ff6a4a', '#ffb03a', '#d86aff'],
    grows: { fern: 0.4, tuft: 0.4, flower: 0.06, mushroom: 0.05 }, bare: { pebble: 0.2, twig: 0.1, fern: 0.08 }, shore: { reed: 0.5, fern: 0.3 }, afloat: { lily: 0.32 },
    tall: ['pillar', 'bush', 'boulder', 'stump'],
    trees: ['palm', 'oak'], leaf: ['#2f7a3c', '#3f8a44'], leafMatter: 'leaves',
    air: { fx: { matter: 'embers', color: '#e8ff9a', glow: '#b8e85a' }, n: 2, vx: 5, vy: -4, sway: 16, size: 2, alpha: 0.7, blinks: true }, clouds: 0.18,
  },
  lava: {
    low: '#2d2523', mid: '#3e3330', high: '#54443d', tintA: '#6e2f17', tintB: '#37373d', cover: '#221c1b', covered: 0.3, rock: '#241d1c',
    liquid: 'lava', water: '#ff7a24', deep: '#8e1e06', edge: '#050303', pebble: '#9a6244', bloom: ['#ffb04a'],
    grows: { pebble: 0.3, ember: 0.05 }, bare: { pebble: 0.25, crack: 0.12, ember: 0.06 }, shore: { ember: 0.4, pebble: 0.4 }, afloat: { slab: 0.3 },
    tall: ['vent', 'boulder', 'boulder'],
    trees: ['bare'], leaf: ['#2e2422'], leafMatter: 'splinters',
    air: { fx: { matter: 'embers', color: '#ffc060', glow: '#ff6a1e' }, n: 4, vx: 10, vy: -26, sway: 14, size: 2, alpha: 0.85 }, clouds: 0,
  },
  tropic: {
    low: '#dcc78f', mid: '#cdb57a', high: '#bfa868', tintA: '#eddcaa', tintB: '#c2a86a', cover: '#7fa84c', covered: 0.42, rock: '#94897a',
    liquid: 'water', water: '#2cc0cc', deep: '#0d6f94', edge: '#04141a', pebble: '#f3ecd6', bloom: ['#ff7a8a', '#ffd24a', '#ffffff'],
    grows: { tuft: 0.5, flower: 0.12, fern: 0.05 }, bare: { shell: 0.05, pebble: 0.14, ripple: 0.2, driftwood: 0.012 }, shore: { shell: 0.25, driftwood: 0.05, pebble: 0.2 }, afloat: { reef: 0.2 },
    tall: ['palm', 'boulder', 'palm'],
    trees: ['palm'], leaf: ['#5f9a3c', '#74aa48'], leafMatter: 'leaves',
    air: undefined, clouds: 0.1,
  },
  desert: {
    low: '#a2573a', mid: '#c4804c', high: '#e0ab72', tintA: '#dcb57c', tintB: '#9e5232', cover: '#d8a468', covered: 0.4, rock: '#94502f',
    liquid: 'water', water: '#4a949a', deep: '#22565e', edge: '#140905', pebble: '#e9c89a', bloom: ['#ff7a9a', '#ffd86a'],
    grows: { ripple: 0.4, tuft: 0.05 }, bare: { pebble: 0.3, crack: 0.08, bone: 0.02, cactlet: 0.025 }, shore: { reed: 0.4, tuft: 0.3 }, afloat: {},
    tall: ['cactus', 'boulder', 'cactus', 'ribs'],
    trees: ['palm', 'acacia'], leaf: ['#8a9a48', '#a0a050'], leafMatter: 'leaves',
    air: { fx: { matter: 'dust', color: '#e8bd84' }, n: 2.2, vx: 60, vy: 10, sway: 6, size: 30, alpha: 0.15 }, clouds: 0.07,
  },
  salt: {
    low: '#c2bbad', mid: '#d2ccbf', high: '#e4dfd4', tintA: '#efeae0', tintB: '#b9a994', cover: '#f3f0ea', covered: 0.5, rock: '#8f8474',
    liquid: 'water', water: '#d899a6', deep: '#94606f', edge: '#0d0b0a', pebble: '#faf7f0', bloom: ['#ffc4d0'],
    grows: { hex: 0.3, shardlet: 0.03 }, bare: { crack: 0.12, pebble: 0.2, bone: 0.012 }, shore: { shardlet: 0.24 }, afloat: { floe: 0.1 },
    tall: ['spire', 'boulder'],
    trees: ['bare'], leaf: ['#a89a8c'], leafMatter: 'splinters',
    air: undefined, clouds: 0.09,
  },
  savanna: {
    low: '#86683a', mid: '#a2804a', high: '#bb985c', tintA: '#c2a052', tintB: '#7c6a38', cover: '#b9a044', covered: 0.62, rock: '#776a58',
    liquid: 'water', water: '#4a827a', deep: '#264c48', edge: '#0d0b06', pebble: '#dbc68c', bloom: ['#ff9a4a', '#ffffff'],
    grows: { tuft: 0.9, flower: 0.03, bush: 0.012 }, bare: { pebble: 0.3, crack: 0.06, bone: 0.018, twig: 0.05 }, shore: { reed: 0.6 }, afloat: { lily: 0.05 },
    tall: ['mound', 'boulder', 'deadtree'],
    trees: ['acacia'], leaf: ['#8f9a40', '#a8a048'], leafMatter: 'leaves',
    air: { fx: { matter: 'petals', color: '#f6e6b0' }, n: 1.4, vx: 30, vy: 6, sway: 12, size: 1.8, alpha: 0.6 }, clouds: 0.13,
  },
  autumn: {
    low: '#54432b', mid: '#6e5834', high: '#876e42', tintA: '#7d5a2c', tintB: '#55562f', cover: '#7f7a36', covered: 0.6, rock: '#6b645a',
    liquid: 'water', water: '#336b78', deep: '#163c48', edge: '#0c0a07', pebble: '#a89a7a', bloom: ['#e0762a', '#d8432e', '#f2b83a'],
    grows: { tuft: 0.5, fallen: 0.7, mushroom: 0.05 }, bare: { fallen: 0.45, twig: 0.08, pebble: 0.2 }, shore: { reed: 0.5, fallen: 0.4 }, afloat: { lily: 0.12 },
    tall: ['menhir', 'stump', 'boulder', 'bush'],
    trees: ['oak', 'birch', 'oak'], leaf: ['#d9722a', '#c8442c', '#e8a834', '#b8582c'], leafMatter: 'leaves',
    air: { fx: { matter: 'leaves', color: '#e8862e' }, n: 1.5, vx: 22, vy: 20, sway: 26, size: 3.6, alpha: 0.9 }, clouds: 0.15,
  },
  pine: {
    low: '#6d7f90', mid: '#8b9eae', high: '#aebfcc', tintA: '#9aaabc', tintB: '#6e7c80', cover: '#eaf2f8', covered: 0.72, rock: '#566370',
    liquid: 'water', water: '#5aa0c0', deep: '#2a6488', edge: '#0a0e12', pebble: '#93a3b2', bloom: ['#c8404a', '#ffffff'],
    grows: { drift: 0.14, tuft: 0.05, berry: 0.02 }, bare: { pebble: 0.3, tuft: 0.16, twig: 0.08 }, shore: { drift: 0.2, pebble: 0.2 }, afloat: { floe: 0.55 },
    tall: ['stump', 'boulder', 'boulder'],
    trees: ['fir'], leaf: ['#2f6a5a', '#3a7a64', '#2a5c54'], leafMatter: 'snow',
    air: { fx: { matter: 'snow', color: '#ffffff' }, n: 12, vx: -12, vy: 30, sway: 16, size: 2.3, alpha: 0.85 }, clouds: 0.1,
  },
  highland: {
    low: '#6a3826', mid: '#8a4a2e', high: '#ad653c', tintA: '#a0522a', tintB: '#6a4630', cover: '#a8803a', covered: 0.44, rock: '#6a382a',
    liquid: 'water', water: '#3a7a80', deep: '#1a4650', edge: '#100806', pebble: '#d09468', bloom: ['#ffd04a', '#ff6a3a'],
    grows: { tuft: 0.75, flower: 0.05 }, bare: { pebble: 0.4, crack: 0.1, bone: 0.02, twig: 0.04 }, shore: { reed: 0.4, pebble: 0.3 }, afloat: {},
    tall: ['totem', 'boulder', 'mound', 'boulder'],
    trees: ['acacia', 'oak'], leaf: ['#a08a38', '#b86a30', '#8a7a34'], leafMatter: 'leaves',
    air: { fx: { matter: 'dust', color: '#d88a5a' }, n: 2, vx: 40, vy: 4, sway: 8, size: 26, alpha: 0.15 }, clouds: 0.13,
  },
  moor: {
    low: '#434c54', mid: '#566168', high: '#6d7876', tintA: '#625874', tintB: '#4a5c50', cover: '#5f7a5c', covered: 0.62, rock: '#5f6470',
    liquid: 'water', water: '#2f5a5e', deep: '#14302f', edge: '#07090c', pebble: '#7f8890', bloom: ['#b08ae0', '#8a6ac8', '#dcd0ff'],
    grows: { tuft: 0.5, flower: 0.3, mushroom: 0.04 }, bare: { pebble: 0.25, twig: 0.1, bone: 0.025 }, shore: { reed: 0.7 }, afloat: { lily: 0.1 },
    tall: ['gravestone', 'deadtree', 'gravestone', 'boulder'],
    trees: ['willow', 'bare', 'willow'], leaf: ['#5a7a62', '#4a6a64', '#6a8a6a'], leafMatter: 'leaves',
    air: { fx: { matter: 'embers', color: '#e6ffb0', glow: '#a8e070' }, n: 2.4, vx: 4, vy: -3, sway: 20, size: 2.2, alpha: 0.9, blinks: true }, clouds: 0.16,
  },
  sky: {
    low: '#4d6a58', mid: '#5f8066', high: '#7d9a78', tintA: '#6a6f8c', tintB: '#3f6668', cover: '#58a878', covered: 0.7, rock: '#77708a',
    liquid: 'sky', water: '#7fb4e4', deep: '#5a8fcc', edge: '#0a1626', pebble: '#a9a3c0', bloom: ['#7ff0e8', '#ff9af0', '#b79aff', '#c8ff9a'],
    grows: { tuft: 0.45, flower: 0.3, mushroom: 0.14, bush: 0.02 }, bare: { pebble: 0.3, crack: 0.04, mushroom: 0.05 }, shore: { reed: 0.35, flower: 0.2 }, afloat: {},
    tall: ['spire', 'boulder', 'spire'],
    trees: ['bell', 'willow', 'bell'], leaf: ['#4cc8c0', '#b070e0', '#5fd890'], leafMatter: 'petals',
    air: { fx: { matter: 'embers', color: '#d8fff6', glow: '#7ff0e8' }, n: 3, vx: 6, vy: -5, sway: 24, size: 2.4, alpha: 0.95, blinks: true }, clouds: 0,
  },
  tallwood: {
    low: '#4f8230', mid: '#5f9a36', high: '#86b84a', tintA: '#7ba03c', tintB: '#3a783a', cover: '#57b63a', covered: 0.72, rock: '#a79a6c',
    liquid: 'trunks', water: '#dfe6bd', deep: '#8f9a5a', edge: '#12160a', pebble: '#c9c090', bloom: ['#e8ff9a', '#fff6c8', '#a8f0d0'],
    grows: { tuft: 0.7, bush: 0.09, flower: 0.12 }, bare: { tuft: 0.3, twig: 0.12, mushroom: 0.05 }, shore: { bush: 0.12, tuft: 0.5 }, afloat: {},
    tall: ['boulder', 'stump'],
    trees: ['fern'], giants: ['#ddd2a6', '#a9ad78', '#6f7648', '#c4bd8e'], leaf: ['#4fb03a', '#6cc644', '#3a9440'], leafMatter: 'leaves',
    air: { fx: { matter: 'embers', color: '#fffbd0', glow: '#e8ff9a' }, n: 2.2, vx: 5, vy: 3, sway: 18, size: 2.4, alpha: 0.85, blinks: true }, clouds: 0,
  },
  garden: {
    low: '#c4a468', mid: '#d2b67c', high: '#e0c892', tintA: '#dcc48e', tintB: '#a98a52', cover: '#84d83a', covered: 1, pattern: 'mown', rock: '#80583a', path: '#e3cc98',
    liquid: 'water', water: '#3fa9cf', deep: '#176a96', edge: '#0c1608', pebble: '#f0e6cc', bloom: ['#ffffff', '#ff8fb8', '#ffd23f', '#b98cff', '#ff6a5a'],
    grows: { tuft: 0.3, daisy: 0.07, clover: 0.09, flower: 0.05, ladybird: 0.012 }, bare: { pebble: 0.4, tuft: 0.1 }, shore: { reed: 0.45, pebble: 0.5 }, afloat: { lily: 0.26 },
    tall: ['sunflower', 'tulips', 'sunflower', 'tulips', 'flowerpot', 'gnome'],
    trees: ['hedge'], rows: 0, leaf: ['#3a9034', '#378b32'], leafMatter: 'leaves',
    air: { fx: { matter: 'petals', color: '#ffd9ea' }, n: 1.2, vx: 16, vy: 9, sway: 24, size: 2.6, alpha: 0.85 }, clouds: 0.13,
  },
  hive: {
    low: '#8a521c', mid: '#9a6022', high: '#ac702c', tintA: '#96561c', tintB: '#7a4816', cover: '#c48630', covered: 0.62, pattern: 'comb', rock: '#a8661e',
    liquid: 'honey', water: '#eb9a12', deep: '#a85a08', edge: '#160b03', pebble: '#f0cf7c', bloom: ['#ffe9a0', '#ffc93a', '#ff9a3a'],
    grows: { pollen: 0.07, drip: 0.03 }, bare: { pollen: 0.04, drip: 0.05 }, shore: { drip: 0.4 }, afloat: {},
    tall: ['combs', 'queencell'],
    trees: ['wax'], rows: 0.25, stump: 'crumbs', leaf: ['#f0b32e', '#f4bb3a'], leafMatter: 'wax',
    air: { fx: { matter: 'embers', color: '#fff3c0', glow: '#ffc93a' }, n: 2.4, vx: 5, vy: -4, sway: 22, size: 2.2, alpha: 0.85, blinks: true }, clouds: 0,
  },
};
