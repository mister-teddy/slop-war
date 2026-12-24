// The open bot at work while its code changes, like a hot reload: every edit without errors goes into
// the running match, where the bot keeps its ctx.memory. The match goes to any of its moments, and from
// there on it is played with the newest code. Under it is what the code did since the edit: its trouble,
// its orders (gold: a kind it had not given before), its state and what it printed.
// On a breakpoint the match stands still and the step it is in can be walked line by line.

import { TICK_RATE, TILE } from '@slopwar/engine/constants.ts';
import { ABILITY_DEFS, DEFS, RESEARCH_DEFS } from '@slopwar/engine/data/index.ts';
import type { Game } from '@slopwar/engine/game.ts';
import type { Command } from '@slopwar/engine/types.ts';
import type { SourceSpan, StepTrace } from '@slopwar/sandbox/debug';
import type { App } from '../app/app.ts';
import { orderKey, resultFor } from '../app/test-match.ts';
import { h } from '../app/ui.ts';
import type { Spot, StepWay } from '../bot-language/debug.ts';
import { buildForDebug } from '../net/content.ts';
import { PracticeSession, winnerOf, type PracticeSetup } from '../net/practice.ts';
import type { Director } from '../render/director.ts';
import { abilityIcon, type IconId } from '../ui/icons.ts';
import type { AvatarOf } from './bot-avatar.ts';
import { botDesk } from './bot-desk.ts';
import { faultChip, refusedChip } from './bot-trouble.ts';
import { icon } from './icon.ts';
import { inspector } from './inspector.ts';
import { fmtDur, matchResult } from './match.ts';
import { matchScreen } from './match-screen.ts';
import { pace, timeline } from './replay-controls.ts';
import { tabs } from './tabs.ts';

const LOG_LINES = 200;
/** How often the state shown keeps up with a running match. */
const LOOK_MS = 200;

const ORDERS: Record<Command['c'], [icon: IconId, label: string]> = {
  move: ['move', 'Move'],
  smart: ['move', 'Move'],
  amove: ['attack', 'Attack move'],
  attack: ['attack', 'Attack'],
  patrol: ['patrol', 'Patrol'],
  stop: ['stop', 'Stop'],
  hold: ['hold', 'Hold'],
  gather: ['gather', 'Gather'],
  return: ['return', 'Return'],
  build: ['build', 'Build'],
  uproot: ['move', 'Uproot'],
  root: ['build', 'Take root'],
  fell: ['tree', 'Fell a tree'],
  repair: ['repair', 'Repair'],
  train: ['unit', 'Train'],
  research: ['research', 'Research'],
  morph: ['morph', 'Morph'],
  cancel: ['cancel', 'Cancel'],
  rally: ['rally', 'Rally'],
  ability: ['star', 'Use'],
  autocast: ['star', 'Autocast'],
  load: ['load', 'Load'],
  unload: ['unload', 'Unload'],
  take: ['variant', 'Take'],
  surrender: ['cancel', 'Surrender'],
  leave: ['cancel', 'Leave'],
};

function orderChip(app: App, c: Command, color: number): HTMLElement {
  const [ic, label] = ORDERS[c.c];
  const def = 'd' in c ? DEFS[c.d] : undefined;
  const ability = 'a' in c ? ABILITY_DEFS[c.a] : undefined;
  const name = def?.name ?? ability?.name ?? ('r' in c ? RESEARCH_DEFS[c.r]?.name : undefined);
  return h('span', { class: 'ed-issue', tabindex: 0, 'data-tip': name ? `${label} ${name}` : label }, def ? app.iconCanvas(def, color, 26) : icon(ability ? abilityIcon(ability) : ic, 16));
}

function placeOf(g: Game, c: Command): { x: number; y: number } | undefined {
  if ('tx' in c) return { x: c.tx * TILE, y: c.ty * TILE };
  const id = 'ids' in c ? c.ids[0] : 'id' in c ? c.id : undefined;
  return id === undefined ? undefined : g.get(id);
}

/** Chips that count, one for each kind of thing. */
function tally() {
  const el = h('div', { class: 'ed-checks' });
  const kinds = new Map<string, { chip: HTMLElement; count: HTMLElement; n: number }>();
  return {
    el,
    /** Counts one; `make` draws the chip of a new kind, which goes first. */
    add(key: string, make: () => HTMLElement): void {
      let k = kinds.get(key);
      if (!k) {
        k = { chip: make(), count: h('small', {}), n: 0 };
        k.chip.append(k.count);
        kinds.set(key, k);
        el.prepend(k.chip);
      }
      k.n++;
    },
    has: (key: string) => kinds.has(key),
    /** Everything counts from zero again and is dim until it happens. */
    restart(): void {
      for (const k of kinds.values()) {
        k.n = 0;
        k.chip.classList.remove('fresh');
      }
    },
    clear(): void {
      kinds.clear();
      el.replaceChildren();
    },
    draw(): void {
      for (const { chip, count, n } of kinds.values()) {
        const text = n ? `×${n}` : '';
        if (count.textContent !== text) count.textContent = text;
        chip.classList.toggle('dim', !n);
      }
    },
  };
}

/** What the code printed, newest last; lines from before the last edit are dim. */
function printout(pane: HTMLElement) {
  const el = h('div', { class: 'ed-logs' });
  const count = h('small', {});
  let n = 0;
  return {
    el,
    count,
    add(lines: readonly string[]): void {
      if (!lines.length) return;
      const follow = el.isConnected && pane.scrollHeight - pane.scrollTop - pane.clientHeight < 24;
      for (const line of lines) {
        const cut = line.indexOf(': ');
        el.append(h('div', {}, h('small', {}, fmtDur(Number(line.slice(0, cut)) / TICK_RATE)), line.slice(cut + 2)));
      }
      while (el.children.length > LOG_LINES) el.firstChild!.remove();
      n += lines.length;
      count.textContent = String(n);
      if (follow) pane.scrollTop = pane.scrollHeight;
    },
    restart(): void {
      n = 0;
      count.textContent = '';
      for (const row of el.children) row.className = 'dim';
    },
    clear(): void {
      this.restart();
      el.replaceChildren();
    },
  };
}

export interface LiveBot {
  el: HTMLElement;
  /** Has the match called `key` on, starting it if another one is. */
  play(slot: string, key: string, setup: () => Promise<PracticeSetup>): void;
  /** Plays the match from its start, once it is there. */
  replay(): Promise<void>;
  /** The code of a bot as it was just checked, and its breakpoints; code with errors waits. */
  edit(slot: string, source: string, errors: number, breaks: readonly SourceSpan[]): void;
  breakOn(slot: string, breaks: readonly SourceSpan[]): void;
  /** Walks a match that stands on a breakpoint; false when it doesn't. */
  step(way: StepWay): boolean;
  dispose(): void;
}

type Pane = 'orders' | 'state' | 'console';

/** `corner` holds buttons of the caller's, on the picture. */
export function liveBot(app: App, o: { bot: () => AvatarOf; corner: HTMLElement; busy: () => boolean; onSpot: (spot: Spot | null) => void }): LiveBot {
  const follow = h('button', { type: 'button', class: 'chip-btn', hidden: true, 'data-tip': 'Follow the fight', 'aria-label': 'Follow the fight', onclick: () => {
    director!.free = false;
    follow.hidden = true;
  } }, icon('lockon', 14));
  const screen = matchScreen(botDesk(o.bot), () => (follow.hidden = false));
  const orders = tally();
  const trouble = tally();
  const body = h('div', { class: 'live-pane' });
  const printed = printout(body);
  const failed = h('div', { class: 'notice err' });
  const pill = h('span', { class: 'live-pill' });
  let speed = 2;

  let on: { slot: string; key: string; setup: () => Promise<PracticeSetup> } | null = null;
  let session: PracticeSession | null = null;
  let director: Director | null = null;
  /** The newest code without errors. */
  let good: string | null = null;
  let breaks: readonly SourceSpan[] = [];
  /** The step the match stands on, and which of its stops is shown. */
  let still: (StepTrace & { i: number; crash?: string }) | null = null;
  /** The code crashed: it runs with stops from then on, to tell where. */
  let crashed = false;
  let held = false;
  let edited = false;
  /** What the buttons show of the match. */
  let drawn = '';
  let starts = 0;
  let starting = false;
  let started = Promise.resolve();

  // ---------------------------------------------------------------- the panes

  const state = inspector((open) => session?.debug.look(still ? still.i : null, open) ?? [], [['ctx'], ['ctx', 'memory']]);
  const hint = h('p', { class: 'muted small' }, 'Click a line number to stop there');
  const views: Record<Pane, HTMLElement> = { orders: orders.el, state: h('div', {}, hint, state.el), console: printed.el };
  let pane: Pane = 'orders';
  let looked = 0;
  let row: HTMLElement = h('div', {});
  const open = (next: Pane) => {
    pane = next;
    const fresh = tabs(app, [['orders', icon('rally', 14), 'Orders'], ['state', icon('eye', 14), 'State'], ['console', icon('code', 14), 'Console', printed.count]] as const, pane, open);
    row.replaceWith(fresh);
    row = fresh;
    body.replaceChildren(views[pane]);
    body.scrollTop = pane === 'console' ? body.scrollHeight : 0;
    if (pane === 'state') state.refresh(false);
  };

  // ---------------------------------------------------------------- the bar

  const tool = (ic: IconId, tip: string, onclick: () => void) => h('button', { type: 'button', class: 'chip-btn', 'data-tip': tip, 'aria-label': tip, onclick }, icon(ic, 14));
  const pause = tool('pause', 'Pause', () => {
    if (!session) return;
    if (session.over) return void go(0, false);
    session.paused = !session.paused;
    paint();
  });
  const again = tool('reset', 'Same match from the start', () => void go(0, false));
  const tempo = pace((s) => {
    speed = s;
    if (session) session.speed = s;
  }, speed);
  const track = timeline((tick) => void go(tick));
  const walk = [
    tool('play', 'To the next breakpoint', () => step('run')),
    tool('stepback', 'Back (Shift+F10)', () => step('back')),
    tool('stepover', 'Next line (F10)', () => step('over')),
    tool('stepinto', 'Into the call (F11)', () => step('into')),
    tool('stepout', 'Out of the call (Shift+F11)', () => step('out')),
  ];
  const tools = h('div', { class: 'live-tools' });
  const begin = h('button', { type: 'button', class: 'live-begin', 'aria-label': 'Play', onclick: () => pause.click() }, icon('play', 34));
  // the panel moves in the page as it is drawn again, which would play the glow again
  screen.el.addEventListener('animationend', (e) => e.animationName === 'glow' && screen.el.classList.remove('swapped'));
  screen.el.append(pill, h('div', { class: 'live-corner' }, follow, o.corner), begin);
  const bar = h('div', { class: 'live-bar' }, track.el, tools);
  const el = h('div', { class: 'live-bot' }, screen.el, bar, failed, trouble.el, h('div', { class: 'live-look' }, row, body));
  open(pane);

  /** Set up by hand and not played yet. */
  const waiting = () => !!session?.setup.scene && session.paused && !session.game.tick;

  const looks = () => `${session?.paused} ${session?.over} ${waiting()}`;

  const paint = () => {
    const over = !!session?.over;
    const paused = !session || session.paused || over;
    drawn = looks();
    el.dataset.state = still ? 'still' : over ? 'over' : held ? 'held' : waiting() ? 'waiting' : 'on';
    pill.dataset.tip = still ? 'Stopped on a breakpoint' : held ? 'Fix the error in the code to run this edit' : over ? 'Edit the code to play again' : 'Your code plays here as you type';
    pill.replaceChildren(over ? matchResult(resultFor(0, winnerOf(session!.setup, session!.game))) : held ? icon('warn', 14) : h('i', { class: 'live-dot' }), track.clock);
    pause.replaceChildren(icon(paused ? 'play' : 'pause', 14));
    pause.dataset.tip = paused ? 'Play' : 'Pause';
    begin.hidden = !waiting();
    tools.replaceChildren(...(still ? walk : [pause, again, ...tempo.el]));
    hint.hidden = breaks.length > 0;
  };

  // ---------------------------------------------------------------- breakpoints

  /** The stop a breakpoint's line stands for: the first one on it or after it. */
  const stopOn = (stops: readonly SourceSpan[], line: SourceSpan): number => {
    let best = -1;
    for (const [i, s] of stops.entries()) if (s.from >= line.from && (best < 0 || s.from < stops[best]!.from)) best = i;
    return best;
  };
  const breakStops = () => (session ? breaks.map((b) => stopOn(session!.stops, b)).filter((i) => i >= 0) : []);

  const showStill = () => {
    if (!session || !still) return;
    const { source, stops, debug } = session;
    const at = stops[still.stops[still.i]!]!;
    const line = source.slice(at.from, at.to).split('\n', 1)[0]!;
    const named = new Set(line.match(/[A-Za-z_$][\w$]*/g));
    const [vars = []] = debug.look(still.i, []);
    const crash = still.i === still.stops.length - 1 ? still.crash : undefined;
    o.onSpot({ source, at, values: vars.filter(([name]) => name !== 'ctx' && named.has(name)).map(([name, text]) => [name, text]), ...(crash ? { error: crash } : {}) });
    state.refresh(true);
  };

  const resume = () => {
    if (!still) return;
    still = null;
    o.onSpot(null);
    if (session) session.paused = false;
    paint();
  };

  const step = (way: StepWay): boolean => {
    if (!still) return false;
    const { stops, depths, i } = still;
    const deep = depths[i]!;
    const points = new Set(breakStops());
    const next =
      way === 'back' ? Math.max(0, depths.findLastIndex((d, j) => j < i && d <= deep))
      : way === 'into' ? (i + 1 < stops.length ? i + 1 : -1)
      : stops.findIndex((n, j) => j > i && (way === 'run' ? points.has(n) : way === 'over' ? depths[j]! <= deep : depths[j]! < deep));
    if (next < 0) resume();
    else {
      still.i = next;
      showStill();
    }
    return true;
  };

  // ---------------------------------------------------------------- the match

  /** After every step of the bot, with the orders the game took. */
  const onStep = (list: readonly Command[]) => {
    if (!session) return;
    const { seat, debug, stops, source, game: g } = session;
    const passing = session.heading !== null;
    for (const c of list) {
      const key = orderKey(c);
      const fresh = edited && !orders.has(key);
      orders.add(key, () => {
        const chip = orderChip(app, c, g.players[0]!.color);
        chip.classList.toggle('fresh', fresh);
        return chip;
      });
      const at = fresh && !passing ? placeOf(g, c) : undefined;
      if (at) director?.look(at);
    }
    if (passing) return;
    const fault = seat.faults.at(-1);
    const crash = fault?.tick === g.tick ? fault.message.split('\n', 1)[0]! : undefined;
    if (!stops.length) {
      if (crash && !crashed) {
        crashed = true;
        void install(source);
      }
      return;
    }
    if (held) return;
    const trace = breaks.length ? debug.trace() : null;
    if (trace?.stops.length) {
      still = { ...trace, i: 0, ...(crash ? { crash } : {}) };
      session.paused = true;
      if (pane !== 'state') open('state');
      paint();
      showStill();
    } else if (crash) {
      const at = stops[debug.at()];
      if (at) o.onSpot({ source, at, values: [], error: crash });
    }
  };

  const onFrame = (dt: number) => {
    if (!session) return;
    const { game, seat, bot } = session;
    track.draw(session);
    if (!session.paused && !session.over) tempo.step(game, dt);
    for (const f of seat.faults.splice(0)) trouble.add(f.code, () => faultChip(f));
    for (const e of seat.errors.splice(0)) trouble.add(e.code, () => refusedChip(e));
    orders.draw();
    trouble.draw();
    printed.add(bot.logs.splice(0));
    const now = performance.now();
    if (pane === 'state' && !session.paused && now - looked > LOOK_MS) {
      looked = now;
      state.refresh(true);
    }
    if (drawn !== looks()) paint();
  };

  /** Puts code in the running bot, with stops in it while there are breakpoints or a crash to place. False when it failed to load, or newer code is on its way. */
  const install = async (source: string): Promise<boolean> => {
    const s = session!;
    const build = await buildForDebug(source, breaks.length > 0 || crashed);
    if (s !== session || s.heading !== null || (good !== null && source !== good)) return false;
    const faults = s.install({ source, build });
    for (const f of faults) trouble.add(f.code, () => faultChip(f));
    s.debug.breakOn(breakStops());
    return !faults.length;
  };

  const swap = async (source: string) => {
    crashed = false;
    o.onSpot(null);
    const over = !!session?.over;
    if (!(await install(source))) return;
    resume();
    screen.el.classList.remove('swapped');
    void screen.el.offsetWidth;
    screen.el.classList.add('swapped');
    if (over) await go(0, !!session!.setup.scene);
  };

  /** Has the match run the newest code and stop on today's breakpoints. */
  const settle = () => {
    if (!session || session.heading !== null) return;
    if (good !== null && good !== session.source) void swap(good);
    else if (breaks.length && !session.stops.length) void install(session.source);
    else session.debug.breakOn(breakStops());
  };

  /** To another moment of the match, which stands still there or plays on. */
  const go = async (tick: number, paused?: boolean) => {
    if (!session) return;
    resume();
    o.onSpot(null);
    session.paused = paused ?? session.paused;
    paint();
    try {
      if (await session.seek(tick)) settle();
    } catch (e) {
      failed.textContent = (e as Error).message;
    }
  };

  const start = async () => {
    if (!on) return;
    const turn = ++starts;
    starting = true;
    failed.replaceChildren();
    try {
      const setup = await on.setup();
      const next = await PracticeSession.open(setup, {
        onSeat: (seat) => {
          seat.onOrders = onStep;
          orders.clear();
          trouble.clear();
          printed.clear();
          edited = false;
        },
        onCode: () => {
          orders.restart();
          trouble.clear();
          printed.restart();
          edited = !!session?.game.tick;
        },
      });
      if (turn !== starts) return next.dispose();
      resume();
      o.onSpot(null);
      session?.dispose();
      session = next;
      session.speed = speed;
      session.paused = true;
      crashed = false;
      follow.hidden = true;
      director = screen.show(session, { team: 0, whole: setup.scene, resting: o.busy, onFrame });
      starting = false;
      await install(good ?? setup.source);
      if (session !== next) return;
      session.paused = !!setup.scene;
      paint();
    } catch (e) {
      if (turn !== starts) return;
      starting = false;
      failed.textContent = (e as Error).message;
    }
  };

  return {
    el,
    step,
    play(slot, key, setup) {
      if (key === on?.key) return;
      if (slot !== on?.slot) {
        good = null;
        held = false;
        breaks = [];
      }
      on = { slot, key, setup };
      started = start();
    },
    replay: () => started.then(() => go(0, false)),
    edit(slot, source, errors, points) {
      if (slot !== on?.slot) return;
      held = errors > 0;
      paint();
      if (held) return;
      good = source;
      breaks = points;
      if (starting) return;
      if (session) settle();
      else started = start();
    },
    breakOn(slot, points) {
      if (slot !== on?.slot) return;
      breaks = points;
      paint();
      if (!starting && !held) settle();
    },
    dispose() {
      starts++;
      screen.dispose();
      session?.dispose();
      session = null;
    },
  };
}
