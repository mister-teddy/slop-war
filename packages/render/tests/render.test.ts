import { describe, expect, it } from 'vitest';
import { linearGradient, radialGradient, type Sprite } from '@slopwars/api';
import { animate, drawSprite, partTransform, teamPaint } from '../src/index.ts';
import { asCtx, mockCtx } from './mock-ctx.ts';

const close = (a: [number, number], b: [number, number]) => {
  expect(a[0]).toBeCloseTo(b[0], 6);
  expect(a[1]).toBeCloseTo(b[1], 6);
};

describe('drawSprite', () => {
  it('places a rect by its top-left corner, scaled by radius and sprite scale', () => {
    const ctx = mockCtx();
    const sprite: Sprite = { scale: 0.5, parts: [{ shape: 'rect', x: 0.2, y: -0.4, w: 1, h: 0.6, fill: '#112233' }] };
    drawSprite(asCtx(ctx), sprite, { x: 100, y: 50, radius: 20, team: '#ff0000' });
    const rect = ctx.ops.find((o) => o.op === 'rect')!;
    // px per unit = 20 * 0.5 = 10; top-left (0.2, -0.4) -> (102, 46); bottom-right (1.2, 0.2) -> (112, 52)
    close(rect.pts[0]!, [102, 46]);
    close(rect.pts[2]!, [112, 52]);
    expect(ctx.ops.find((o) => o.op === 'fill')!.style).toBe('#112233');
  });

  it('turns a rotated rect around its own centre and applies facing', () => {
    const ctx = mockCtx();
    const sprite: Sprite = { parts: [{ shape: 'rect', x: 0, y: 0, w: 2, h: 2, rotate: 90, fill: 'team' }] };
    drawSprite(asCtx(ctx), sprite, { x: 0, y: 0, radius: 10, team: '#00ff00', facing: Math.PI });
    const rect = ctx.ops.find((o) => o.op === 'rect')!;
    // centre (1, 1) rotated by facing 180 deg -> (-10, -10) px; corners stay 10 px away from it.
    const cx = rect.pts.reduce((a, p) => a + p[0], 0) / 4;
    const cy = rect.pts.reduce((a, p) => a + p[1], 0) / 4;
    close([cx, cy], [-10, -10]);
    expect(ctx.ops.find((o) => o.op === 'fill')!.style).toBe('#00ff00');
  });
});

describe('teamPaint', () => {
  it('derives team shades and passes literal colours through', () => {
    expect(teamPaint('team', '#3366cc')).toBe('#3366cc');
    expect(teamPaint('team-dark', '#3366cc')).toBe('#1f3d7a'); // 60 % of each channel
    expect(teamPaint('team-light', '#3366cc')).toBe('#85a3e0'); // 40 % towards white
    expect(teamPaint('#abcdef', '#3366cc')).toBe('#abcdef');
  });
});

describe('animation', () => {
  const sprite: Sprite = {
    parts: [
      { part: 'arm', shape: 'rect', x: 0, y: 0, w: 1, h: 1, fill: '#000000' },
      { part: 'arm', shape: 'circle', x: 2, y: 0.5, r: 0.5, fill: '#000000' },
    ],
    anim: {
      attack: [{ part: 'arm', period: 2, keys: [{ t: 0, dx: 0, rotate: 0, scale: 1 }, { t: 0.5, dx: 1, rotate: 90, scale: 2 }] }],
    },
  };

  it('interpolates keyframes linearly at t = 0.25', () => {
    // time 0.5 s of a 2 s period = t 0.25, halfway between the keys.
    const tf = partTransform(sprite.anim!.attack!, 'arm', 0.5);
    expect(tf.dx).toBeCloseTo(0.5);
    expect(tf.rotate).toBeCloseTo(45);
    expect(tf.scale).toBeCloseTo(1.5);
    // Past the last key it wraps back towards the first: t 0.75 is halfway from 0.5 to 1 (= 0).
    expect(partTransform(sprite.anim!.attack!, 'arm', 1.5).dx).toBeCloseTo(0.5);
    // Buildings / units without an 'attack' animation fall back to idle (none here: empty).
    expect(animate({ parts: [] }, 'attack', 0).size).toBe(0);
  });

  it('moves every shape of a part together about the part centre', () => {
    const ctx = mockCtx();
    // t = 0.5: dx 1, rotate 90, scale 2. Part bbox is (0,0)-(2.5,1): centre (1.25, 0.5).
    drawSprite(asCtx(ctx), sprite, { x: 0, y: 0, radius: 1, team: '#ffffff', anim: 'attack', time: 1 });
    const rect = ctx.ops.find((o) => o.op === 'rect')!;
    const arc = ctx.ops.find((o) => o.op === 'arc')!;
    // circle centre (2, 0.5): offset (0.75, 0) from the part centre -> rotated 90 & scaled 2 -> (0, 1.5),
    // plus centre and dx: (1.25 + 1, 0.5 + 1.5)
    close(arc.pts[0]!, [2.25, 2]);
    // rect top-left (0, 0): offset (-1.25, -0.5) -> (1, -2.5) -> (3.25, -2)
    close(rect.pts[0]!, [3.25, -2]);
  });

  it('plays death tracks one-shot without wrapping and interpolates alpha', () => {
    const deathSprite: Sprite = {
      parts: [{ part: 'hull', shape: 'circle', x: 0, y: 0, r: 0.8, fill: 'team' }],
      anim: {
        death: [{ part: 'hull', period: 0.5, keys: [{ t: 0, scale: 1, alpha: 1 }, { t: 1, scale: 0.4, alpha: 0 }] }],
      },
    };
    const mid = animate(deathSprite, 'death', 0.25).get('hull')!;
    expect(mid.scale).toBeCloseTo(0.7);
    expect(mid.alpha).toBeCloseTo(0.5);
    // Past 0.5 s it clamps at t = 1 rather than looping back to scale 1 / alpha 1.
    const end = animate(deathSprite, 'death', 1.2).get('hull')!;
    expect(end.scale).toBeCloseTo(0.4);
    expect(end.alpha).toBeCloseTo(0);

    const ctx = mockCtx();
    drawSprite(asCtx(ctx), deathSprite, { x: 0, y: 0, radius: 10, team: '#3366cc', anim: 'death', time: 0.25 });
    expect(ctx.ops.find((o) => o.op === 'fill')!.alpha).toBeCloseTo(0.5);
  });
});

describe('gradients and Bezier curves', () => {
  it('resolves linear and radial gradients with team stops and draws quadratic/cubic curves', () => {
    const ctx = mockCtx();
    const sprite: Sprite = {
      parts: [
        {
          shape: 'curve',
          start: [-0.5, 0],
          segments: [
            { cp1: [0, -0.6], to: [0.5, 0] },
            { cp1: [0.3, 0.5], cp2: [-0.3, 0.5], to: [-0.5, 0] },
          ],
          closed: true,
          fill: linearGradient([-0.5, 0], [0.5, 0], ['team-light', 'team-dark']),
          stroke: radialGradient(0, 0, 0.8, ['#ffffff', 'team']),
          width: 0.06,
        },
      ],
    };
    drawSprite(asCtx(ctx), sprite, { x: 10, y: 20, radius: 10, team: '#3366cc' });
    expect(ctx.ops.some((o) => o.op === 'quadraticCurveTo')).toBe(true);
    expect(ctx.ops.some((o) => o.op === 'bezierCurveTo')).toBe(true);
    expect(ctx.ops.some((o) => o.op === 'closePath')).toBe(true);
    const fill = ctx.ops.find((o) => o.op === 'fill')!.style as { kind: string; stops: [number, string][] };
    expect(fill.kind).toBe('linear');
    expect(fill.stops).toEqual([[0, '#85a3e0'], [1, '#1f3d7a']]);
    const stroke = ctx.ops.find((o) => o.op === 'stroke')!.style as { kind: string; stops: [number, string][] };
    expect(stroke.kind).toBe('radial');
    expect(stroke.stops).toEqual([[0, '#ffffff'], [1, '#3366cc']]);
  });
});
