// Field Manual: each race's tech tree with a side-by-side inspector (live sprites, stats,
// sounds, simulated matchups), the Battle Lab and the controls.

import { TEAM_COLORS } from '@slopwar/engine/constants.ts';
import { DEFS, RACES, RACE_IDS, baseRaceIds, unitDefsFor } from '@slopwar/engine/data/index.ts';
import type { EntityDef, RaceId } from '@slopwar/engine/data/types.ts';
import { computeUnitCounters, type CounterMatrix, type DuelResult, type DuelUnitRef } from '@slopwar/engine/duel.ts';
import { drawSprite } from '@slopwar/render';
import { type RaceDef, type UnitDef } from '@slopwar/api';
import { isOwnRace } from '../net/content.ts';
import type { App } from './app.ts';
import { createDuelViewer } from './duelview.ts';
import { renderTechTree } from './techtree.ts';
import { h } from './ui.ts';
import { pageHead } from '../components/shell.ts';
import { entityStage } from '../components/entity-stage.ts';
import { entityInfo, registered } from '../components/entity-panel.ts';
import { racePicker } from '../components/race-picker.ts';
import { loader } from '../components/loader.ts';
import { icon } from '../components/icon.ts';

type ManualTab = 'tech' | 'duel' | 'controls';

const counterCache = new Map<string, CounterMatrix>();

interface StageItem {
  canvas: HTMLCanvasElement;
  def: EntityDef;
  isBuilding: boolean;
  visible: boolean;
}

export function createManualScreen(
  app: App,
  opts: { overlay?: boolean; initialTab?: ManualTab; initialRace?: RaceId; onClose: () => void },
): { el: HTMLElement; dispose: () => void } {
  let tab: ManualTab = opts.initialTab ?? 'tech';
  let curRace: RaceId = opts.initialRace && RACES[opts.initialRace] ? opts.initialRace : RACE_IDS[0]!;
  const teamColorIdx = 1;
  const spin = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let inspected: EntityDef | null = null;
  /** Browser Back closes the side panel first. */
  let inspectLayerOff: (() => void) | null = null;
  let duelModalTarget: { a: DuelUnitRef; b: DuelUnitRef } | null = null;
  let activeSubDispose: (() => void) | null = null;
  let duelModalDispose: (() => void) | null = null;

  const rawById = new Map<string, RaceDef>(baseRaceIds().map((id) => [id, RACES[id]!.data]));

  const stages = new Set<StageItem>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const s = (e.target as HTMLCanvasElement & { _stage?: StageItem })._stage;
        if (s) s.visible = e.isIntersecting;
      }
    },
    { rootMargin: '120px' },
  );

  let raf = 0;
  let disposed = false;

  const drawStage = (s: StageItem, time: number) => {
    const c = s.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = c.clientWidth;
    const hgt = c.clientHeight;
    if (!w || !hgt) return;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(hgt * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(hgt * dpr);
    }
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, hgt);
    const hex = TEAM_COLORS[teamColorIdx]?.main ?? '#4ecbff';
    const radius = Math.min(w, hgt) / 2 / 1.75;
    const cx = w / 2;
    const cy = hgt / 2;

    // Subtle holo footprint ring
    ctx.save();
    ctx.strokeStyle = `${hex}33`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (s.isBuilding) ctx.rect(cx - radius, cy - radius, radius * 2, radius * 2);
    else ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (s.def.sprite) {
      const facing = s.isBuilding ? undefined : spin ? (time * 0.55) % (Math.PI * 2) : s.def.sprite.view === '3/4' ? undefined : -0.35;
      drawSprite(ctx, s.def.sprite, {
        x: cx,
        y: cy,
        radius,
        team: hex,
        anim: 'idle',
        time,
        facing,
      });
    }
  };

  const loop = (now: number) => {
    if (disposed) return;
    raf = requestAnimationFrame(loop);
    const time = now / 1000;
    for (const s of stages) if (s.visible) drawStage(s, time);
  };
  raf = requestAnimationFrame(loop);

  const registerStage = (def: EntityDef, isBuilding: boolean, cls = 'man-sprite'): HTMLCanvasElement => {
    const canvas = h('canvas', { class: cls }) as HTMLCanvasElement & { _stage?: StageItem };
    const item: StageItem = { canvas, def, isBuilding, visible: true };
    canvas._stage = item;
    stages.add(item);
    io.observe(canvas);
    return canvas;
  };

  const clearStages = () => {
    for (const s of stages) io.unobserve(s.canvas);
    stages.clear();
  };

  const tierOf = (raceId: RaceId, def: EntityDef): number => {
    const raw = rawById.get(raceId);
    const u = raw?.units?.[def.key] as UnitDef | undefined;
    if (u?.tier) return u.tier;
    if (!def.requires?.length) return 1;
    return def.requires.length >= 2 ? 3 : 2;
  };


  const root = h('div', { class: 'screen man-screen' + (opts.overlay ? ' overlay' : '') });
  const body = h('div', { class: 'man-body' });

  const renderInspector = (): HTMLElement | null => {
    const d = inspected;
    if (!d) return null;
    const isB = d.kind === 'building';

    const panel = h('aside', { class: 'man-side rts-bezel' });
    const raw = rawById.get(d.race);
    const stage = raw ? entityStage(app, () => (isB ? raw.buildings?.[d.key] : raw.units?.[d.key])) : null;

    const isCombat = !isB && !d.worker && !!d.weapons?.length && d.race !== 'neutral';
    const counterHost = isCombat
      ? h('div', { class: 'man-section man-counters' }, h('div', { class: 'kicker' }, 'MATCHUPS · EQUAL COST'), loader())
      : null;

    const fillCounters = (mat: CounterMatrix) => {
      if (!counterHost) return;
      counterHost.innerHTML = '';
      counterHost.appendChild(h('div', { class: 'kicker' }, 'MATCHUPS · EQUAL COST'));

      const mkRow = (title: string, cls: 'good' | 'bad', items: DuelResult[]) =>
        h(
          'div',
          { class: `man-ctr-row ${cls}` },
          h('span', { class: 'man-ctr-lbl' }, title),
          h(
            'div',
            { class: 'man-ctr-list' },
            ...(items.length
              ? items.map((r) => {
                  const opp = DEFS[r.defB]!;
                  const pct = Math.round(Math.abs(r.score) * 100);
                  return h(
                    'button',
                    {
                      type: 'button',
                      class: `man-ctr-pill ${cls}`,
                      title: `▶ ${r.countA} ${d.name} vs ${r.countB} ${opp.name}`,
                      onclick: () => {
                        app.audio.ui('click');
                        duelModalTarget = { a: { race: d.race, unit: d.key }, b: { race: opp.race, unit: opp.key } };
                        render();
                      },
                    },
                    registerStage(opp, false, 'man-ctr-ico'),
                    h('span', { class: 'man-ctr-name' }, opp.name),
                    h('span', { class: 'man-ctr-score' }, `${cls === 'good' ? '+' : '-'}${pct}%`),
                  );
                })
              : [h('span', { class: 'muted small' }, '≈')]),
          ),
        );

      counterHost.appendChild(mkRow('STRONG VS', 'good', mat.strongAgainst));
      counterHost.appendChild(mkRow('WEAK VS', 'bad', mat.weakAgainst));
    };

    if (isCombat) {
      const cached = counterCache.get(d.id);
      if (cached) {
        fillCounters(cached);
      } else {
        setTimeout(() => {
          if (disposed || inspected?.id !== d.id) return;
          const mat = computeUnitCounters(d.race, d.key);
          counterCache.set(d.id, mat);
          fillCounters(mat);
        }, 16);
      }
    }

    panel.append(
        h(
          'div',
          { class: 'modal-head' },
          h(
            'div',
            {},
            h('div', { class: 'kicker' }, `${RACES[d.race]?.name ?? d.race} · ${isB ? 'STRUCTURE' : `TIER ${tierOf(d.race, d)}`}`),
            h('h2', {}, d.name),
          ),
          h(
            'div',
            { class: 'row' },
            !isB && !opts.overlay && isOwnRace(app.arena.session?.handle, d.race)
              ? h('button', { type: 'button', class: 'qbtn', 'data-tip': 'Edit', onclick: () => { app.audio.ui('click'); app.editorScreen({ race: d.race, unit: d.key }, () => app.manualScreen(false, undefined, d.race)); } }, icon('edit', 14))
              : null,
            h('button', { type: 'button', class: 'qbtn', 'aria-label': 'Close', onclick: () => { inspected = null; render(); } }, icon('cancel', 14)),
          ),
        ),
        h(
          'div',
          { class: 'man-inspect-grid' },
          h(
            'div',
            { class: 'man-inspect-stage' },
            stage,
            isCombat
              ? h(
                  'button',
                  {
                    type: 'button',
                    class: 'btn-primary man-duel-btn',
                    onclick: () => {
                      app.audio.ui('click');
                      const cached = counterCache.get(d.id);
                      const fallback = cached?.strongAgainst[0] ?? cached?.weakAgainst[0];
                      const oppDef = fallback ? DEFS[fallback.defB] : DEFS['bears:slinger'];
                      duelModalTarget = {
                        a: { race: d.race, unit: d.key },
                        b: oppDef && oppDef.id !== d.id ? { race: oppDef.race, unit: oppDef.key } : { race: 'fish', unit: 'crab' },
                      };
                      render();
                    },
                  },
                  icon('attack', 14), 'Simulate Duel',
                )
              : null,
          ),
          entityInfo(d, registered, counterHost),
        ),
    );
    return panel;
  };


  const renderControlsTab = (): HTMLElement => {
    const bears = RACES[RACE_IDS[0]!]!;
    const workerDef = DEFS[bears.worker]!;
    const hallDef = DEFS[bears.townHall]!;
    const fighterDef = unitDefsFor(bears.id).find((d) => d.trainable && !d.worker && d.weapons) ?? workerDef;

    // 1. Visual 3-step loop with real animated sprites
    const loopStrip = h(
      'div',
      { class: 'ctrl-loop' },
      h(
        'div',
        { class: 'ctrl-step rts-bezel' },
        registerStage(workerDef, false, 'ctrl-step-ico'),
        h('div', { class: 'kicker' }, '01 · HARVEST'),
        h('b', {}, 'Mine Minerals & Gas'),
      ),
      h('div', { class: 'ctrl-arrow' }, icon('move')),
      h(
        'div',
        { class: 'ctrl-step rts-bezel' },
        registerStage(hallDef, true, 'ctrl-step-ico'),
        h('div', { class: 'kicker' }, '02 · EXPAND'),
        h('b', {}, 'Build Supply & Tech'),
      ),
      h('div', { class: 'ctrl-arrow' }, icon('move')),
      h(
        'div',
        { class: 'ctrl-step rts-bezel' },
        registerStage(fighterDef, false, 'ctrl-step-ico'),
        h('div', { class: 'kicker' }, '03 · CONQUER'),
        h('b', {}, 'Destroy Enemy Bases'),
      ),
    );

    // 2. Visual 4x3 command grid keycaps
    const gridKeys = [
      ['Q', 'Move'], ['W', 'Stop'], ['E', 'Hold'], ['R', 'Patrol'],
      ['A', 'Attack'], ['S', 'Ability 1'], ['D', 'Ability 2'], ['F', 'Ability 3'],
      ['Z', 'Build'], ['X', 'Adv. Build'], ['C', 'Cancel'], ['V', 'Mode'],
    ];
    const keyGrid = h(
      'div',
      { class: 'key-grid' },
      ...gridKeys.map(([k, lbl]) => h('div', { class: 'keycap-cell' }, h('kbd', {}, k), h('span', {}, lbl))),
    );

    const shortcuts: [string, string][] = [
      ['F1', 'Idle worker'],
      ['F2', 'Select all army'],
      ['Ctrl+1–9', 'Assign control group'],
      ['1–9 (×2)', 'Select / jump to group'],
      ['Tab', 'Cycle unit subgroup'],
      ['Space', 'Jump to last alert'],
      ['Backspace', 'Cycle your bases'],
      ['F10 / Esc', 'Menu / Cancel'],
    ];

    const mousePairs: [string, string][] = [
      ['Left-Click / Drag', 'Select / Box-select'],
      ['Double-Click', 'Select all of type'],
      ['Right-Click', 'Move · Attack · Gather'],
      ['Shift + Order', 'Queue commands'],
      ['Wheel / Edges', 'Zoom & pan camera'],
    ];

    const touchPairs: [string, string][] = [
      ['Tap / Double-Tap', 'Select / All of type'],
      ['Tap Ground / Enemy', 'Move / Attack / Mine'],
      ['Drag / Pinch', 'Pan & zoom camera'],
      ['Long-Press + Drag', 'Box-select squad'],
      ['Long-Press Group', 'Assign control group'],
    ];

    const pairList = (items: [string, string][]) =>
      h(
        'div',
        { class: 'ctrl-list' },
        ...items.map(([k, v]) => h('div', { class: 'ctrl-item' }, h('kbd', {}, k), h('span', {}, v))),
      );

    // 3. Race mechanics visual legend
    const mechLegend = h(
      'div',
      { class: 'mech-grid' },
      h('div', { class: 'mech-cell' }, h('div', { class: 'kicker' }, 'BUILD'), h('div', { class: 'man-chips' }, h('span', { class: 'mchip' }, '⚒ Construct'), h('span', { class: 'mchip' }, '✦ Warp-In'), h('span', { class: 'mchip' }, '⬢ Morph'))),
      h('div', { class: 'mech-cell' }, h('div', { class: 'kicker' }, 'PRODUCTION'), h('div', { class: 'man-chips' }, h('span', { class: 'mchip' }, '▤ Building Queue'), h('span', { class: 'mchip' }, '◉ Townhall Eggs'))),
      h('div', { class: 'mech-cell' }, h('div', { class: 'kicker' }, 'PLACEMENT'), h('div', { class: 'man-chips' }, h('span', { class: 'mchip' }, '◎ Anywhere'), h('span', { class: 'mchip' }, '◈ Power Field'), h('span', { class: 'mchip' }, '❖ Creep'))),
      h('div', { class: 'mech-cell' }, h('div', { class: 'kicker' }, 'SUSTAIN'), h('div', { class: 'man-chips' }, h('span', { class: 'mchip' }, '🔧 Repair'), h('span', { class: 'mchip' }, '🛡 Regen Shields'), h('span', { class: 'mchip' }, '✚ Bio Regen'))),
    );

    return h(
      'div',
      { class: 'man-content ctrl-content' },
      loopStrip,
      h(
        'div',
        { class: 'ctrl-cols' },
        h('div', { class: 'card' }, h('h3', {}, 'Command Grid (Layout-Aware)'), keyGrid),
        h('div', { class: 'card' }, h('h3', {}, 'Tactical Hotkeys'), pairList(shortcuts)),
      ),
      h(
        'div',
        { class: 'ctrl-cols' },
        h('div', { class: 'card' }, h('h3', {}, 'Mouse'), pairList(mousePairs)),
        h('div', { class: 'card' }, h('h3', {}, 'Touch'), pairList(touchPairs)),
      ),
      h('div', { class: 'card' }, h('h3', {}, 'Race Mechanics System'), mechLegend),
    );
  };


  const renderTechTab = (): HTMLElement => {
    const tree = renderTechTree(
      RACES[curRace]!.data,
      {
        registerStage: (def, isB, cls) => registerStage(def, isB, cls),
        onInspect: (def) => {
          app.audio.ui('click');
          inspected = inspected?.id === def.id ? null : def;
          render();
        },
      },
      racePicker(app, curRace, (r) => { curRace = r; inspected = null; render(); }, { random: false, techTree: false, label: 'Race to browse', create: () => app.editorScreen({ newRace: true }, () => app.manualScreen(false, undefined, curRace)) }),
      inspected?.id,
    );
    activeSubDispose = tree.dispose;
    if (inspected && !inspectLayerOff) {
      inspectLayerOff = app.pushLayer(() => {
        inspectLayerOff = null;
        inspected = null;
        render();
      });
    } else if (!inspected && inspectLayerOff) {
      inspectLayerOff();
      inspectLayerOff = null;
    }
    return h('div', { class: 'man-content' }, h('div', { class: 'man-split' + (inspected ? ' open' : '') }, tree.el, renderInspector()));
  };

  const renderDuelTab = (): HTMLElement => {
    const viewer = createDuelViewer(app, {
      initialA: { race: 'bears', unit: 'flapjack' },
      initialB: { race: 'bears', unit: 'slinger' },
      initialMode: 'budget',
    });
    activeSubDispose = viewer.dispose;
    return h('div', { class: 'man-content' }, viewer.el);
  };

  const render = () => {
    activeSubDispose?.();
    activeSubDispose = null;
    duelModalDispose?.();
    duelModalDispose = null;
    clearStages();
    root.innerHTML = '';

    const tabs: [ManualTab, string][] = [
      ['tech', 'Tech Tree'],
      ['duel', 'Battle Lab'],
      ['controls', 'Controls'],
    ];

    const header = pageHead(
      app,
      'Wiki',
      opts.onClose,
      h(
        'div',
        { class: 'seg-tabs' },
        ...tabs.map(([k, lbl]) =>
          h(
            'button',
            {
              type: 'button',
              class: tab === k ? 'active' : '',
              onclick: () => {
                app.audio.ui('click');
                tab = k;
                render();
              },
            },
            lbl,
          ),
        ),
      ),
    );

    const scroll = body.scrollTop;
    body.innerHTML = '';
    if (tab === 'tech') body.appendChild(renderTechTab());
    else if (tab === 'duel') body.appendChild(renderDuelTab());
    else body.appendChild(renderControlsTab());

    root.appendChild(header);
    root.appendChild(body);
    body.scrollTop = scroll;

    if (duelModalTarget) {
      const dm = createDuelViewer(app, {
        initialA: duelModalTarget.a,
        initialB: duelModalTarget.b,
        initialMode: 'budget',
        modal: true,
        onClose: () => {
          duelModalTarget = null;
          render();
        },
      });
      const off = app.pushLayer(() => {
        duelModalTarget = null;
        render();
      });
      duelModalDispose = () => {
        off();
        dm.dispose();
      };
      root.appendChild(dm.el);
    }
  };

  render();

  return {
    el: root,
    dispose: () => {
      disposed = true;
      inspectLayerOff?.();
      cancelAnimationFrame(raf);
      activeSubDispose?.();
      duelModalDispose?.();
      clearStages();
      io.disconnect();
    },
  };
}
