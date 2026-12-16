// Interactive Battle Lab / Unit Duel Viewer ("50 Hawks vs 50 Rangers" or Equal-Cost 1500 duels).
// Renders live using the real Slop War Renderer + Terrain + Effects + AudioEngine,
// playable inline inside Field Manual or launched directly from any Strong/Weak Against badge!

import { TICK_RATE, TILE } from '@slopwar/engine/constants.ts';
import { DEFS, RACES, RACE_IDS } from '@slopwar/engine/data/index.ts';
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
import { emblemCanvas } from './emblem.ts';
import { h } from './ui.ts';

type ArmyMode = 'budget' | '10' | '25' | '50' | '100';

export interface DuelViewOptions {
  initialA?: DuelUnitRef;
  initialB?: DuelUnitRef;
  initialMode?: ArmyMode;
  modal?: boolean;
  onClose?: () => void;
}

function allCombatUnits(): { race: string; unit: string; def: EntityDef }[] {
  const out: { race: string; unit: string; def: EntityDef }[] = [];
  for (const r of RACE_IDS) {
    if (r.includes('+')) continue;
    const defs = Object.values(DEFS)
      .filter((d) => d.race === r && d.kind === 'unit' && !d.base && !d.worker && d.trainable !== false && (d.weapons?.length || Object.values(DEFS).some((m) => m.base === d.id && m.weapons?.length)))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    for (const d of defs) out.push({ race: r, unit: d.key, def: d });
  }
  return out;
}

export function createDuelViewer(app: App, opts: DuelViewOptions = {}): { el: HTMLElement; dispose: () => void } {
  const combat = allCombatUnits();
  let unitA: DuelUnitRef = opts.initialA ?? { race: 'bears', unit: 'barnstormer' };
  let unitB: DuelUnitRef = opts.initialB ?? { race: 'bears', unit: 'ranger' };
  let mode: ArmyMode = opts.initialMode ?? 'budget';
  let speed = 1;
  let paused = false;
  let muted = false;
  let disposed = false;

  const root = h('div', { class: opts.modal ? 'screen overlay modal-backdrop duel-modal' : 'duel-lab rts-bezel' });
  const box = opts.modal ? h('div', { class: 'modal-box duel-modal-box rts-bezel' }) : root;
  if (opts.modal) {
    root.appendChild(box);
    root.addEventListener('click', (e) => {
      if (e.target === root) opts.onClose?.();
    });
  }

  const costText = (d: EntityDef) => `${d.cost.m}${d.cost.g ? `/${d.cost.g}` : ''}`;
  const unitIcon = (d: EntityDef, color: number, px: number) => {
    const c = app.iconCanvas(d, color, px * 2);
    c.style.width = c.style.height = `${px}px`;
    return c;
  };
  const defOf = (ref: DuelUnitRef) => combat.find((c) => c.race === ref.race && c.unit === ref.unit)?.def;

  const mkPicker = (color: number, get: () => DuelUnitRef, onChange: (ref: DuelUnitRef) => void) => {
    const face = h('button', { type: 'button', class: 'duel-pick' });
    const grid = h('div', { class: 'duel-grid' });
    const wrap = h('div', { class: 'duel-pick-wrap' }, face, grid);
    const close = () => wrap.classList.remove('open');
    for (const r of RACE_IDS) {
      if (r.includes('+')) continue;
      const items = combat.filter((c) => c.race === r);
      if (!items.length) continue;
      grid.appendChild(
        h(
          'div',
          { class: 'duel-grid-row' },
          h('span', { class: 'duel-grid-race', title: RACES[r]!.name }, emblemCanvas(r, 22)),
          ...items.map((item) =>
            h(
              'button',
              {
                type: 'button',
                class: 'duel-tile',
                title: `${item.def.name} · ${costText(item.def)}`,
                onclick: () => {
                  close();
                  onChange({ race: item.race, unit: item.unit });
                },
              },
              unitIcon(item.def, color, 36),
            ),
          ),
        ),
      );
    }
    face.addEventListener('click', () => wrap.classList.toggle('open'));
    document.addEventListener('pointerdown', (e) => {
      if (!wrap.contains(e.target as Node)) close();
    });
    const refresh = () => {
      const cur = get();
      const d = defOf(cur);
      face.replaceChildren(...(d ? [unitIcon(d, color, 28), h('span', { class: 'duel-pick-name' }, d.name), h('span', { class: 'duel-pick-cost' }, costText(d))] : []));
      for (const t of grid.querySelectorAll<HTMLButtonElement>('.duel-tile')) t.classList.toggle('active', t.title.startsWith(`${d?.name} ·`));
    };
    refresh();
    return { el: wrap, refresh };
  };

  const pickA = mkPicker(1, () => unitA, (r) => {
    unitA = r;
    pickA.refresh();
    startDuel();
  });
  const pickB = mkPicker(0, () => unitB, (r) => {
    unitB = r;
    pickB.refresh();
    startDuel();
  });

  const modeBtns = (
    [
      ['budget', 'Equal Cost (1500)'],
      ['10', '10 v 10'],
      ['25', '25 v 25'],
      ['50', '50 v 50'],
      ['100', '100 v 100'],
    ] as [ArmyMode, string][]
  ).map(([k, lbl]) => {
    const btn = h(
      'button',
      {
        type: 'button',
        class: 'chip-btn' + (mode === k ? ' active' : ''),
        onclick: () => {
          mode = k;
          for (const b of modeBtns) b.classList.toggle('active', b === btn);
          startDuel();
        },
      },
      lbl,
    );
    return btn;
  });

  const titleA = h('span', { class: 'duel-side-a' }, '');
  const titleB = h('span', { class: 'duel-side-b' }, '');
  const iconA = h('span', { class: 'duel-head-icon' });
  const iconB = h('span', { class: 'duel-head-icon' });
  const subStatus = h('span', { class: 'duel-sub' }, '');
  const barA = h('i', { class: 'duel-bar-a', style: { width: '50%' } });
  const barB = h('i', { class: 'duel-bar-b', style: { width: '50%' } });
  const banner = h('div', { class: 'duel-victory', style: { display: 'none' } }, '');

  const stageWrap = h('div', { class: 'duel-stage-wrap' });
  const canvas = h('canvas', { class: 'duel-canvas' }) as HTMLCanvasElement;
  stageWrap.appendChild(canvas);
  stageWrap.appendChild(banner);

  const pauseBtn = h(
    'button',
    {
      type: 'button',
      class: 'chip-btn',
      onclick: () => {
        paused = !paused;
        pauseBtn.textContent = paused ? '▶ Play' : '⏸ Pause';
      },
    },
    '⏸ Pause',
  );

  const speedBtns = [0.5, 1, 2, 4].map((sp) => {
    const b = h(
      'button',
      {
        type: 'button',
        class: 'chip-btn' + (speed === sp ? ' active' : ''),
        onclick: () => {
          speed = sp;
          for (const x of speedBtns) x.classList.toggle('active', x === b);
        },
      },
      `${sp}×`,
    );
    return b;
  });

  const muteBtn = h(
    'button',
    {
      type: 'button',
      class: 'chip-btn',
      onclick: () => {
        muted = !muted;
        muteBtn.textContent = muted ? '🔇 Muted' : '🔊 SFX';
      },
    },
    '🔊 SFX',
  );

  box.appendChild(
    h(
      'div',
      { class: 'duel-head' },
      h(
        'div',
        {},
        h('div', { class: 'kicker' }, 'DETERMINISTIC BATTLE LAB · LIVE ENGINE SIMULATION'),
        h('div', { class: 'duel-headline' }, iconA, titleA, h('span', { class: 'duel-vs' }, 'VS'), iconB, titleB),
      ),
      opts.modal
        ? h('button', { type: 'button', class: 'qbtn', onclick: () => opts.onClose?.() }, '✕')
        : null,
    ),
  );

  box.appendChild(
    h(
      'div',
      { class: 'duel-controls' },
      h('div', { class: 'duel-pickers' }, h('span', { class: 'duel-dot-a' }), pickA.el, h('span', { class: 'muted' }, 'vs'), pickB.el, h('span', { class: 'duel-dot-b' })),
      h('div', { class: 'duel-modes' }, ...modeBtns),
    ),
  );

  box.appendChild(
    h(
      'div',
      { class: 'duel-meter' },
      h('div', { class: 'duel-meter-track' }, barA, barB),
      subStatus,
    ),
  );

  box.appendChild(stageWrap);

  box.appendChild(
    h(
      'div',
      { class: 'duel-foot' },
      h(
        'div',
        { class: 'duel-play-ctrl' },
        pauseBtn,
        ...speedBtns,
        h('button', { type: 'button', class: 'chip-btn', onclick: () => startDuel() }, '↻ Replay'),
        h(
          'button',
          {
            type: 'button',
            class: 'chip-btn',
            onclick: () => {
              const tmp = unitA;
              unitA = unitB;
              unitB = tmp;
              pickA.refresh();
              pickB.refresh();
              startDuel();
            },
          },
          '⇄ Swap',
        ),
        muteBtn,
      ),
      h('span', { class: 'muted small' }, 'Same lockstep engine & spells as live matches · 0 stored replay bytes'),
    ),
  );

  // Live Slop War Renderer
  const renderer = new Renderer(canvas);
  renderer.maxDpr = app.settings.maxDpr;
  renderer.fx.lowFx = app.settings.lowFx;
  if (renderer.terrain) renderer.terrain.budgetMs = 60;

  let duel: LiveDuel;
  let liveStats: DuelLiveStats;
  let accMs = 0;
  let lastT = performance.now();
  let raf = 0;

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
    const tSec = (duel.game.tick / TICK_RATE).toFixed(1);
    titleA.textContent = `${liveStats.aliveA} ${duel.defA.name.toUpperCase()}`;
    titleB.textContent = `${liveStats.aliveB} ${duel.defB.name.toUpperCase()}`;
    const total = liveStats.hpFracA + liveStats.hpFracB;
    const pctA = total > 0.001 ? (liveStats.hpFracA / total) * 100 : 50;
    barA.style.width = `${pctA.toFixed(1)}%`;
    barB.style.width = `${(100 - pctA).toFixed(1)}%`;
    subStatus.textContent = `Start: ${duel.countA} vs ${duel.countB} · HP ${Math.round(liveStats.hpFracA * 100)}% vs ${Math.round(liveStats.hpFracB * 100)}% · ${tSec}s`;

    if (liveStats.done) {
      banner.style.display = 'flex';
      if (liveStats.winner === 0) {
        banner.textContent = `${duel.defA.name.toUpperCase()} WINS (${liveStats.aliveA}/${duel.countA} left · ${Math.round(liveStats.hpFracA * 100)}% HP)`;
        banner.className = 'duel-victory side-a';
      } else if (liveStats.winner === 1) {
        banner.textContent = `${duel.defB.name.toUpperCase()} WINS (${liveStats.aliveB}/${duel.countB} left · ${Math.round(liveStats.hpFracB * 100)}% HP)`;
        banner.className = 'duel-victory side-b';
      } else {
        banner.textContent = !duel.aCanHitB && !duel.bCanHitA ? 'STALEMATE' : 'DRAW';
        banner.className = 'duel-victory draw';
      }
    } else {
      banner.style.display = 'none';
    }
  };

  const startDuel = () => {
    const count = mode === 'budget' ? undefined : Number(mode);
    duel = createDuelGame({
      a: unitA,
      b: unitB,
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
    pauseBtn.textContent = '⏸ Pause';
    iconA.replaceChildren(unitIcon(duel.defA, 1, 34));
    iconB.replaceChildren(unitIcon(duel.defB, 0, 34));
    renderer.setGame(duel.game);
    if (renderer.terrain) renderer.terrain.budgetMs = 60;
    fitCamera();
    updateHud();
  };

  const ro = new ResizeObserver(() => fitCamera());
  ro.observe(stageWrap);
  startDuel();

  const tickMs = 1000 / TICK_RATE;
  const loop = (now: number) => {
    if (disposed) return;
    raf = requestAnimationFrame(loop);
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
  raf = requestAnimationFrame(loop);

  return {
    el: root,
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
    },
  };
}
