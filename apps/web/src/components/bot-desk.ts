// A bot at work, where one bot is shown and its match is not on yet. Its avatar hops over the keyboard, then rides the mouse, and
// on the monitor the pointer goes along and sends its squad off. The fan of the PC is the loader's ring.

import { h } from '../app/ui.ts';
import { ellipse, line, poly, rrect } from '../render/art/kit.ts';
import { fitRadius, teamHex } from '../render/sprites.ts';
import { avatarDef, botColor, type AvatarOf } from './bot-avatar.ts';
import { smooth, stand, type Pose } from './cast.ts';
import { loader } from './loader.ts';
import { INK, picture, type Paint } from './picture.ts';

type Spot = readonly [x: number, y: number];

const mix = (a: Spot, b: Spot, f: number): Spot => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];

/** Seconds from one landing to the next, and the part of them spent in the air. */
const BEAT = 0.55;
const AIR = 0.6;
/** The keys it lands on, as column and row, one a beat. Then it is on the mouse for as many beats. */
const TYPED: readonly Spot[] = [[5, 0], [2, 2], [7, 1]];
const ROUND = TYPED.length * 2;
/** The beat it is on the mouse from, how many it pushes it, and the one it clicks on. */
const RIDE = TYPED.length + AIR;
const PUSH = 1.3;
const CLICK = RIDE + PUSH + 0.2;
const keyAt = (col: number, row: number): Spot => [-41 + col * 7 + row * 1.2, 74 + row * 5.2];
/** Where the mouse is pushed to, every round to the other one, and what it points at. */
const MOUSE: readonly [Spot, Spot] = [[41, 82], [57, 78]];
const POINTED: readonly [Spot, Spot] = [[-22, 43], [24, 24]];

/** How it all stands at time `t`. */
function work(t: number) {
  const round = Math.floor(t / BEAT / ROUND);
  const beat = (t / BEAT) % ROUND;
  const [here, there] = round % 2 ? [1, 0] as const : [0, 1] as const;
  // it lands on the mouse, pushes it over, clicks and leaps off
  const pushed = smooth((beat - RIDE) / PUSH);
  const mouse = mix(MOUSE[here], MOUSE[there], pushed);
  const spot = (n: number): Spot => {
    const typed = TYPED[n];
    return typed ? keyAt(...typed) : n < 0 ? MOUSE[here] : mouse;
  };
  const n = Math.floor(beat);
  const f = Math.min(1, (beat - n) / AIR);
  const [from, to] = [spot(n - 1), spot(n)];
  const leaps = n <= TYPED.length;
  const clicked = beat - CLICK;
  return {
    mouse,
    pointer: mix(POINTED[here], POINTED[there], pushed),
    at: leaps ? mix(from, to, f) : mouse,
    lift: leaps ? Math.sin(Math.PI * f) * (n % TYPED.length ? 7 : 15) : 0,
    left: leaps ? to[0] < from[0] : MOUSE[there][0] < MOUSE[here][0],
    /** From 1 on landing down to 0. */
    squash: leaps && f === 1 ? Math.max(0, 1 - (beat - n - AIR) / 0.3) : clicked > 0 ? Math.max(0, 1 - clicked / 0.4) : 0,
    /** The key it is on, and how long the light has been running from it. */
    key: f === 1 ? TYPED[n] : undefined,
    lit: beat - n - AIR,
    clicked,
    /** Its squad sets off with the click, and is still on its way when the next round starts. */
    squad: clicked > 0 ? mix(POINTED[here], POINTED[there], smooth(clicked / 5)) : mix(POINTED[there], POINTED[here], smooth((clicked + ROUND) / 5)),
  };
}

const paint = (of: () => AvatarOf): Paint => (c, w, h, t) => {
  const bot = of();
  const team = teamHex(botColor(bot));
  const { sprite } = avatarDef(bot);
  const now = work(t);
  // 100 units high and 170 wide, as the stylesheet has it for the fan
  const u = Math.min(h / 100, w / 170);
  c.translate(w / 2, h / 2 - 50 * u);
  c.scale(u, u);

  const fall = (y: number, high: number, top: string, low: string) => {
    const g = c.createLinearGradient(0, y, 0, y + high);
    g.addColorStop(0, top);
    g.addColorStop(1, low);
    return g;
  };
  const box = (x: number, y: number, wide: number, high: number, r: number, top: string, low = top, ink = 1.5) => rrect(c, x, y, wide, high, r, fall(y, high, top, low), INK, ink);
  const unit = (x: number, y: number, px: number, left: boolean, pose: Pick<Pose, 'anim' | 'time' | 'lift'>) => {
    if (sprite) stand(c, x, y, { def: { sprite, air: false }, size: fitRadius(sprite, px), team, facing: left ? Math.PI : 0, ...pose });
  };

  // the desk
  poly(c, [-68, 66, 68, 66, 80, 93, -80, 93], fall(66, 27, '#8a5c3b', '#c08a57'), INK, 1.5);
  box(-81, 93, 162, 6, 2, '#7a4d30', '#4f2f24');

  // the PC, its fan left to the loader
  box(-79, 20, 28, 52, 4, '#454d70', '#1f2340');
  ellipse(c, -65, 40, 11.5, 11.5, 0, INK);
  for (let i = 0; i < 3; i++) box(-73, 58 + i * 3.6, 16, 1.4, 0.7, i === Math.floor(t * 3) % 3 ? team : '#12132a');

  // the monitor, with the game on
  box(-6, 58, 12, 10, 1, '#5a6488', '#39415f');
  box(-15, 66, 30, 4, 2, '#8b98b8', '#5a6488');
  box(-45, 4, 90, 57, 5, '#c9d4ea', '#6a7599');
  box(-41, 8, 82, 49, 3, '#4f9a5a', '#2e6b4f');
  c.save();
  c.clip();
  for (const [x, y, rx, ry] of [[-30, 16, 18, 7], [30, 50, 24, 9], [4, 34, 13, 5]] as const) ellipse(c, x, y, rx, ry, 0, '#ffffff14');
  for (const [x, y] of [[-35, 17], [-31.6, 14.6], [-28.2, 17], [-24.8, 14.6], [-21.4, 17]] as const) poly(c, [x, y - 4, x + 2, y, x, y + 2, x - 2, y], '#6fe6ff');
  if (now.clicked > 0) ellipse(c, ...now.pointer, 3 + now.clicked * 5, 2 + now.clicked * 3, 0, null, `rgb(125 255 138 / ${Math.max(0, 1 - now.clicked / 0.9)})`, 0.8);
  const [sx, sy] = now.squad;
  for (const [i, [dx, dy]] of ([[0, -1], [-7, 4], [6, 5.5]] as const).entries()) unit(sx + dx, sy + dy, 11, now.pointer[0] < sx, { anim: 'move', time: t + i * 0.3 });
  c.translate(...now.pointer);
  poly(c, [0, 0, 0, 7.4, 2, 5.7, 3.4, 8.6, 4.8, 7.9, 3.5, 5.2, 6, 4.9], '#ffffff', INK, 0.8);
  c.restore();

  // the keyboard
  box(-47, 71.5, 76, 19, 3, '#e4e9f7', '#9aa6c6');
  const [kx, ky] = now.key ? keyAt(...now.key) : [Infinity, 0];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 10; col++) {
      const [x, y] = keyAt(col, row);
      const away = Math.hypot(kx - x, ky - y);
      box(x - 2.8, y - (away ? 1 : 0), 5.6, 4, 1.2, '#4a5278', '#2f3557', 0.7);
      c.globalAlpha = Math.max(0, 1 - Math.abs(away - now.lit * 60) / 9);
      c.fillStyle = team;
      c.fill();
      c.globalAlpha = 1;
    }
  }

  // the mouse on its pad
  box(33, 72, 33, 18.5, 3, '#3a3483', '#2a2560');
  const [mx, my] = now.mouse;
  c.beginPath();
  c.moveTo(mx, my - 5);
  c.quadraticCurveTo(mx + 2, 70, 40, 67);
  c.stroke();
  box(mx - 5.5, my - 5, 11, 12.5, 5.4, '#ffffff', '#b9c6de');
  line(c, mx, my - 5, mx, my + 1, INK, 0.7);

  // and who is at it
  c.translate(...now.at);
  c.scale(1 + now.squash * 0.14, 1 - now.squash * 0.16);
  unit(0, 0, 40, now.left, { anim: now.lift > 0 ? 'move' : 'idle', time: t, lift: now.lift + 6 });
};

/** Fills what it is put in. */
export const botDesk = (of: () => AvatarOf): HTMLElement => h('div', { class: 'bot-desk' }, picture('', paint(of)), loader());
