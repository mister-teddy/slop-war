// What an agent sees of its art, in one picture: every facing, frames of each animation, and its size in a match.

import type { Clips, Sprite } from '@slopwar/api';
import { CLIPS, FACINGS } from '@slopwar/check/schema.ts';
import { drawSprite, pose } from '@slopwar/render';
import { fitRadius, teamHex } from './sprites.ts';

const CELL = 200;
const FRAMES = 5;
/** Fits a large building at the size it has in a match. */
const REAL = 270;
const GROUND = '#7d9a63';
/** How far a match starts zoomed in on a laptop. */
const ZOOM = 1.5;
const SE = Math.PI / 4;

/** `radius`: px of one unit of the art in the world. */
export function artSheet(art: Sprite, radius: number): HTMLCanvasElement {
  const threeQuarter = art.view === '3/4';
  const front = threeQuarter ? SE : 0;
  const { anim } = pose(art, front).drawing;
  const clips = CLIPS.filter((c) => anim?.[c]?.length);
  const canvas = document.createElement('canvas');
  canvas.width = CELL * FRAMES + REAL;
  canvas.height = Math.max(CELL * (1 + clips.length), 2 * REAL);
  const c = canvas.getContext('2d')!;
  c.fillStyle = GROUND;
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#10180a';
  c.font = '600 14px sans-serif';
  c.textAlign = 'center';

  const cell = (col: number, row: number, label: string, facing: number, clip: keyof Clips = 'idle', time = 0) => {
    const [x, y] = [(col + 0.5) * CELL, (row + 0.5) * CELL];
    drawSprite(c, art, { x, y, radius: fitRadius(art, CELL - 36), team: teamHex(0), anim: clip, time, facing });
    c.fillText(label, x, (row + 1) * CELL - 6);
  };
  // from s, a quarter turn right, to n, a quarter turn left
  if (threeQuarter) FACINGS.forEach((name, i) => cell(i, 0, name, (2 - i) * SE));
  else cell(0, 0, 'art', front);
  clips.forEach((clip, i) => {
    const length = Math.max(...anim![clip]!.map((t) => t.period));
    // a death ends on its last frame, the others loop
    const steps = clip === 'death' ? FRAMES - 1 : FRAMES;
    for (let f = 0; f < FRAMES; f++) cell(f, i + 1, `${clip} ${((f / steps) * length).toFixed(2)} s`, front, clip, (f / steps) * length);
  });
  const x = CELL * FRAMES + REAL / 2;
  for (const team of [0, 1]) drawSprite(c, art, { x, y: (team + 0.5) * REAL, radius: radius * ZOOM, team: teamHex(team), anim: 'idle', time: 0, facing: front });
  c.fillText('size in a match', x, REAL);
  return canvas;
}
