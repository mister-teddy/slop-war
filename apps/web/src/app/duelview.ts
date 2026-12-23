// The Battle Lab: one unit against another, played by the game's own engine and renderer.

import type { BotColor } from '@slopwar/api';
import { TICK_RATE, TILE } from '@slopwar/engine/constants.ts';
import { DEFS } from '@slopwar/engine/data/index.ts';
import type { EntityDef } from '@slopwar/engine/data/types.ts';
import {
  DUEL_DEFAULT_BUDGET,
  createDuelGame,
  stepDuelTick,
  type DuelLiveStats,
  type DuelUnitRef,
  type LiveDuel,
} from '@slopwar/engine/duel.ts';
import { Renderer, type ViewState } from '../render/renderer.ts';
import type { App } from './app.ts';
import { h } from './ui.ts';
import { dropdown, pickFace } from '../components/dropdown.ts';
import { icon } from '../components/icon.ts';
import { openModal } from '../components/modal.ts';
import { tabs } from '../components/tabs.ts';
import { unitItems } from '../components/unit-items.ts';
import { versus } from '../components/versus.ts';
import type { IconId } from '../ui/icons.ts';

type ArmyMode = 'budget' | '10' | '25' | '50' | '100';

const fights = (d: EntityDef): boolean => d.trainable !== false && !d.worker && (!!d.weapons?.length || Object.values(DEFS).some((m) => m.base === d.id && m.weapons?.length));
const costText = ({ cost }: EntityDef): string => `${cost.m}${cost.g ? ` / ${cost.g}` : ''}`;
const refOf = (id: string): DuelUnitRef => ({ race: DEFS[id]!.race, unit: DEFS[id]!.key });

/** The Battle Lab in a dialog, over whatever asked for it. */
export function openDuel(app: App, a: string, b: string): void {
  openModal(app, 'modal-wide', [icon('attack'), ' Battle Lab'], [duelViewer(app, a, b)]);
}

/** Two armies of one unit each, fought live for as long as it is on the page. */
export function duelViewer(app: App, a: string, b: string): HTMLElement {
  let [unitA, unitB] = [a, b];
  let mode: ArmyMode = 'budget';
  let speed = 1;
  let paused = false;
  let muted = false;

  const picker = (color: BotColor, cur: string, set: (id: string) => void) =>
    dropdown(
      app,
      unitItems(app, color, fights).map((it) => ({ ...it, face: (px: number) => pickFace(it.face(px)[0]!, it.tip, costText(DEFS[it.key]!)) })),
      cur,
      (id) => { set(id); startDuel(); },
      { label: null, grid: true },
    );
  const pickers = h('div', { class: 'duel-pickers' });
  const drawPickers = () => pickers.replaceChildren(picker('blue', unitA, (id) => (unitA = id)), versus(), picker('red', unitB, (id) => (unitB = id)));
  drawPickers();

  const key = (label: string, ic: IconId, run: (b: HTMLElement) => void) => {
    const b = h('button', { type: 'button', class: 'qbtn', 'aria-label': label, 'data-tip': label, onclick: () => { app.audio.ui('click'); run(b); } }, icon(ic));
    return b;
  };
  const pauseBtn = key('Pause', 'pause', (b) => {
    paused = !paused;
    b.replaceChildren(icon(paused ? 'play' : 'pause'));
  });

  const barA = h('i', { class: 'duel-bar-a' });
  const barB = h('i', { class: 'duel-bar-b' });
  const banner = h('div', { class: 'duel-victory' });
  const canvas = h('canvas', { class: 'duel-canvas' });
  const stageWrap = h('div', { class: 'duel-stage-wrap' }, canvas, banner);
  const el = h(
    'div',
    { class: 'duel-lab' },
    pickers,
    h('div', { class: 'duel-meter' }, barA, barB),
    stageWrap,
    h(
      'div',
      { class: 'duel-foot' },
      pauseBtn,
      key('Replay', 'replay', () => startDuel()),
      key('Swap', 'swap', () => {
        [unitA, unitB] = [unitB, unitA];
        drawPickers();
        startDuel();
      }),
      key('Sound', 'sound', (b) => {
        muted = !muted;
        b.replaceChildren(icon(muted ? 'mute' : 'sound'));
      }),
      tabs(app, [[0.5, '0.5×'], [1, '1×'], [2, '2×'], [4, '4×']], speed, (x) => { speed = x; }),
      tabs<ArmyMode>(app, [['budget', 'Equal cost'], ['10', '10 v 10'], ['25', '25 v 25'], ['50', '50 v 50'], ['100', '100 v 100']], mode, (m) => { mode = m; startDuel(); }),
    ),
  );

  const renderer = new Renderer(canvas);
  renderer.maxDpr = app.settings.maxDpr;
  renderer.fx.lowFx = app.settings.lowFx;
  renderer.shake = app.settings.shake;
  if (renderer.terrain) renderer.terrain.budgetMs = 60;

  let duel: LiveDuel;
  let liveStats: DuelLiveStats;
  let accMs = 0;
  let lastT = performance.now();

  const view: ViewState = {
    player: -1,
    team: -1,
    selection: [],
    hover: null,
    placement: null,
    showPower: false,
    dragBox: null,
    markers: [],
    showAllBars: true,
    rangeRing: null,
  };

  const fitCamera = () => {
    const w = stageWrap.clientWidth || 720;
    const hgt = stageWrap.clientHeight || 400;
    if (w < 10 || hgt < 10) return;
    renderer.resize(w, hgt);
    const spanTiles = mode === '100' ? 34 : mode === '50' ? 28 : 24;
    const zoom = Math.min(w / (spanTiles * TILE), hgt / ((spanTiles * 0.6) * TILE));
    renderer.cam.minZoom = zoom * 0.5;
    renderer.cam.maxZoom = zoom * 2;
    renderer.cam.zoom = zoom;
    renderer.cam.centerOn(28 * TILE, 18 * TILE);
  };

  const updateHud = () => {
    const total = liveStats.hpFracA + liveStats.hpFracB;
    const pctA = total > 0.001 ? (liveStats.hpFracA / total) * 100 : 50;
    barA.style.width = `${pctA.toFixed(1)}%`;
    barB.style.width = `${(100 - pctA).toFixed(1)}%`;

    const { done, winner } = liveStats;
    banner.classList.toggle('show', done);
    if (!done) return;
    const [name, left, of, hp] = winner === 0 ? [duel.defA.name, liveStats.aliveA, duel.countA, liveStats.hpFracA] : [duel.defB.name, liveStats.aliveB, duel.countB, liveStats.hpFracB];
    banner.dataset.side = winner === 0 ? 'a' : winner === 1 ? 'b' : '';
    banner.replaceChildren(...(winner < 0 ? [h('b', {}, duel.aCanHitB || duel.bCanHitA ? 'Draw' : 'Stalemate')] : [h('b', {}, icon('crown'), name), h('span', {}, `${left}/${of} left`), h('span', {}, `${Math.round(hp * 100)}% health`)]));
  };

  const startDuel = () => {
    const count = mode === 'budget' ? undefined : Number(mode);
    duel = createDuelGame({
      a: refOf(unitA),
      b: refOf(unitB),
      budget: DUEL_DEFAULT_BUDGET,
      ...(count ? { countA: count, countB: count } : {}),
      seed: 1337,
    });
    liveStats = {
      aliveA: duel.countA,
      aliveB: duel.countB,
      hpFracA: 1,
      hpFracB: 1,
      done: false,
      winner: -1,
    };
    accMs = 0;
    paused = false;
    pauseBtn.replaceChildren(icon('pause'));
    renderer.setGame(duel.game);
    if (renderer.terrain) renderer.terrain.budgetMs = 60;
    fitCamera();
    updateHud();
  };

  new ResizeObserver(fitCamera).observe(stageWrap);
  startDuel();

  const tickMs = 1000 / TICK_RATE;
  const loop = (now: number) => {
    if (!el.isConnected) return;
    requestAnimationFrame(loop);
    const dtMs = Math.min(80, now - lastT);
    lastT = now;

    if (!paused && !liveStats.done) {
      accMs += dtMs * speed;
      let steps = 0;
      while (accMs >= tickMs && !liveStats.done && steps < 8) {
        liveStats = stepDuelTick(duel);
        if (duel.game.events.length) {
          renderer.fx.onEvents(duel.game.events, duel.game);
          if (!muted && speed <= 2) {
            app.audio.onEvents(duel.game.events, duel.game, -1, renderer.cam);
          }
        }
        accMs -= tickMs;
        steps++;
      }
      updateHud();
    }
    const alpha = paused || liveStats.done ? 1 : Math.min(1, accMs / tickMs);
    renderer.draw(duel.game, alpha, view, dtMs / 1000);
  };
  requestAnimationFrame(loop);
  return el;
}
