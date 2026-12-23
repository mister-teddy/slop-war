// A recording stand-in for CanvasRenderingContext2D: tracks the current transform and logs
// every path command with its points mapped to canvas pixels. No DOM needed.
type M = [number, number, number, number, number, number]; // a b c d e f

export interface Op {
  op: string;
  /** Points of the command in canvas px (after the current transform). */
  pts: [number, number][];
  /** Uniform scale of the current transform (px per local unit). */
  k: number;
  style?: string | object;
  lineWidth?: number;
  alpha?: number;
}

/** Remembers its commands, to run them on the canvas that fills or strokes it. */
class MockPath {
  calls: ((ctx: CanvasPath) => void)[] = [];
}
for (const op of ['moveTo', 'lineTo', 'closePath', 'quadraticCurveTo', 'bezierCurveTo', 'arcTo', 'arc', 'ellipse', 'rect'] as const) {
  Object.assign(MockPath.prototype, { [op](this: MockPath, ...args: number[]) { this.calls.push((ctx) => (ctx[op] as (...a: number[]) => void)(...args)); } });
}
Object.assign(globalThis, { Path2D: MockPath });

export function mockCtx() {
  let m: M = [1, 0, 0, 1, 0, 0];
  const stack: { m: M; alpha: number }[] = [];
  const ops: Op[] = [];
  const map = (x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const mul = (n: M) => {
    m = [
      m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
      m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
      m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
    ];
  };
  const k = () => Math.hypot(m[0], m[1]);
  const rec = (op: string, ...pts: [number, number][]) => ops.push({ op, pts: pts.map(([x, y]) => map(x, y)), k: k() });
  const ctx = {
    ops,
    fillStyle: '' as string | object,
    strokeStyle: '' as string | object,
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    save() { stack.push({ m: [...m] as M, alpha: ctx.globalAlpha }); },
    restore() { const s = stack.pop(); if (s) { m = s.m; ctx.globalAlpha = s.alpha; } },
    translate(x: number, y: number) { mul([1, 0, 0, 1, x, y]); },
    rotate(a: number) { const c = Math.cos(a), s = Math.sin(a); mul([c, s, -s, c, 0, 0]); },
    scale(x: number, y: number) { mul([x, 0, 0, y, 0, 0]); },
    closePath() { rec('closePath'); },
    moveTo(x: number, y: number) { rec('moveTo', [x, y]); },
    lineTo(x: number, y: number) { rec('lineTo', [x, y]); },
    quadraticCurveTo(cpx: number, cpy: number, x: number, y: number) { rec('quadraticCurveTo', [cpx, cpy], [x, y]); },
    bezierCurveTo(cp1x: number, cp1y: number, cp2x: number, cp2y: number, x: number, y: number) { rec('bezierCurveTo', [cp1x, cp1y], [cp2x, cp2y], [x, y]); },
    arcTo(x1: number, y1: number, x2: number, y2: number) { rec('arcTo', [x1, y1], [x2, y2]); },
    arc(x: number, y: number, r: number) { rec('arc', [x, y], [x + r, y]); },
    ellipse(x: number, y: number, rx: number, ry: number, rot: number) {
      const c = Math.cos(rot), s = Math.sin(rot);
      rec('ellipse', [x, y], [x + rx * c, y + rx * s], [x - ry * s, y + ry * c]);
    },
    rect(x: number, y: number, w: number, h: number) { rec('rect', [x, y], [x + w, y], [x + w, y + h], [x, y + h]); },
    createLinearGradient(x0: number, y0: number, x1: number, y1: number) {
      const stops: [number, string][] = [];
      return { kind: 'linear', from: map(x0, y0), to: map(x1, y1), stops, addColorStop(o: number, c: string) { stops.push([o, c]); } };
    },
    createRadialGradient(x0: number, y0: number, _r0: number, x1: number, y1: number, r1: number) {
      const stops: [number, string][] = [];
      return { kind: 'radial', centre: map(x1, y1), r: r1 * k(), stops, addColorStop(o: number, c: string) { stops.push([o, c]); }, _x0: x0, _y0: y0 };
    },
    fill(p: MockPath) { p.calls.forEach((c) => c(ctx as unknown as CanvasPath)); ops.push({ op: 'fill', pts: [], k: k(), style: ctx.fillStyle, alpha: ctx.globalAlpha }); },
    stroke(p: MockPath) { p.calls.forEach((c) => c(ctx as unknown as CanvasPath)); ops.push({ op: 'stroke', pts: [], k: k(), style: ctx.strokeStyle, lineWidth: ctx.lineWidth * k(), alpha: ctx.globalAlpha }); },
  };
  return ctx;
}

export const asCtx = (c: ReturnType<typeof mockCtx>) => c as unknown as CanvasRenderingContext2D;
