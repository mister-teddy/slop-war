// @slopwar/render: the browser side of a race's art and sound data.
//   drawSprite  - draws a Sprite (shapes + keyframe animation) on a 2D canvas
//   teamPaint   - resolves 'team' / 'team-dark' / 'team-light' to a colour
//   playSound   - synthesizes a Sound (oscillators / noise, sweeps, filters) with Web Audio
// Everything is deterministic: same inputs, same pixels and samples.
export { drawSprite, partCentres, pose, type DrawOptions } from './draw.ts';
export { resolvePaint, teamPaint } from './paint.ts';
export { animate, partTransform, type PartTransform } from './anim.ts';
export { playSound } from './sound.ts';
