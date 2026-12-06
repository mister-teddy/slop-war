// Field Manual: each race's tech tree with a side-by-side inspector (live sprites, stats,
// sounds, simulated matchups), the Battle Lab and the controls.

import { TEAM_COLORS } from '@slopwar/engine/constants.ts';
import { ABILITY_DEFS, DEFS, RACES, RACE_IDS, RESEARCH_DEFS, unitDefsFor } from '@slopwar/engine/data/index.ts';
import type { EntityDef, RaceId } from '@slopwar/engine/data/types.ts';
import { computeUnitCounters, type CounterMatrix, type DuelResult, type DuelUnitRef } from '@slopwar/engine/duel.ts';
import { drawSprite } from '@slopwar/render';
import type { RaceDef, Sound, UnitDef } from '@slopwar/api';
import type { App } from './app.ts';
import { createDuelViewer } from './duelview.ts';
import { renderTechTree } from './techtree.ts';
import { emblemCanvas } from './emblem.ts';
import { renderSpecTab } from './spec.ts';
import { h } from './ui.ts';

type ManualTab = 'tech' | 'duel' | 'spec' | 'controls';
type AnimKind = 'idle' | 'move' | 'attack';

const counterCache = new Map<string, CounterMatrix>();

interface StageItem {
  canvas: HTMLCanvasElement;
  def: EntityDef;
  isBuilding: boolean;
  visible: boolean;
  forceAnim?: AnimKind;
}

export function createManualScreen(
  app: App,
  opts: { overlay?: boolean; initialTab?: ManualTab; initialRace?: RaceId; onClose: () => void },
): { el: HTMLElement; dispose: () => void } {
  let tab: ManualTab = opts.initialTab ?? 'tech';
  let curRace: RaceId = opts.initialRace && RACES[opts.initialRace] ? opts.initialRace : RACE_IDS[0]!;
  const teamColorIdx = 1;
  const anim: AnimKind = 'idle';
  const spin = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let inspected: EntityDef | null = null;
  /** Browser Back closes the side panel first. */
  let inspectLayerOff: (() => void) | null = null;
  let duelModalTarget: { a: DuelUnitRef; b: DuelUnitRef } | null = null;
  let activeSubDispose: (() => void) | null = null;
  let duelModalDispose: (() => void) | null = null;

  const rawById = new Map<string, RaceDef>(RACE_IDS.filter((id) => !id.includes('+')).map((id) => [id, RACES[id]!.data]));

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
      const facing = !s.isBuilding && spin ? (time * 0.55) % (Math.PI * 2) : s.isBuilding ? 0 : -0.35;
      drawSprite(ctx, s.def.sprite, {
        x: cx,
        y: cy,
        radius,
        team: hex,
        anim: s.forceAnim ?? anim,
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

  const registerStage = (def: EntityDef, isBuilding: boolean, cls = 'man-sprite', forceAnim?: AnimKind): HTMLCanvasElement => {
    const canvas = h('canvas', { class: cls }) as HTMLCanvasElement & { _stage?: StageItem };
    const item: StageItem = { canvas, def, isBuilding, visible: true, forceAnim };
    canvas._stage = item;
    stages.add(item);
    io.observe(canvas);
    return canvas;
  };

  const clearStages = () => {
    for (const s of stages) io.unobserve(s.canvas);
    stages.clear();
  };

  const playSfx = (snd: Sound | undefined) => {
    app.audio.unlock();
    if (!app.audio.data(snd, 0, 0.9)) app.audio.ui('click');
  };

  const tierOf = (raceId: RaceId, def: EntityDef): number => {
    const raw = rawById.get(raceId);
    const u = raw?.units?.[def.key] as UnitDef | undefined;
    if (u?.tier) return u.tier;
    if (!def.requires?.length) return 1;
    return def.requires.length >= 2 ? 3 : 2;
  };

  const dpsOf = (def: EntityDef): number => {
    if (!def.weapons?.length) return 0;
    let best = 0;
    for (const w of def.weapons) {
      const hits = w.hits ?? 1;
      const val = w.suicide ? w.dmg : (w.dmg * hits) / Math.max(0.1, w.cd);
      if (val > best) best = val;
    }
    return best;
  };

  const root = h('div', { class: 'screen man-screen' + (opts.overlay ? ' overlay' : '') });
  const body = h('div', { class: 'man-body' });

  const renderInspector = (): HTMLElement | null => {
    const d = inspected;
    if (!d) return null;
    const isB = d.kind === 'building';
    let localAnim: AnimKind = anim;

    const panel = h('aside', { class: 'man-side rts-bezel' });

    const stageCanvas = registerStage(d, isB, 'man-inspect-canvas', localAnim);
    const stageRef = (stageCanvas as HTMLCanvasElement & { _stage?: StageItem })._stage!;

    const animBtns = (['idle', 'move', 'attack'] as const).map((a) => {
      const has = a === 'idle' || !!d.sprite?.anim?.[a]?.length;
      const btn = h(
        'button',
        {
          type: 'button',
          class: 'chip-btn' + (localAnim === a ? ' active' : ''),
          disabled: !has,
          onclick: () => {
            localAnim = a;
            stageRef.forceAnim = a;
            for (const b of animBtns) b.classList.toggle('active', b === btn);
          },
        },
        a,
      );
      return btn;
    });

    const soundList: [string, Sound][] = [];
    if (d.sound?.ready) soundList.push(['Ready', d.sound.ready]);
    if (d.sound?.attack) soundList.push(['Attack', d.sound.attack]);
    if (d.sound?.death) soundList.push(['Death', d.sound.death]);
    for (const [k, s] of Object.entries(d.sound?.ability ?? {})) soundList.push([k, s]);

    const weaponsEl = d.weapons?.length
      ? h(
          'div',
          { class: 'man-section' },
          h('div', { class: 'kicker' }, 'WEAPONS'),
          ...d.weapons.map((w) =>
            h(
              'div',
              { class: 'man-row-item' },
              h('b', {}, w.name),
              h(
                'div',
                { class: 'man-chips' },
                h('span', { class: 'mchip wpn' }, `⚔ ${w.dmg}${w.hits && w.hits > 1 ? `×${w.hits}` : ''}`),
                h('span', { class: 'mchip' }, w.melee ? 'Melee' : `R ${w.range}`),
                h('span', { class: 'mchip' }, `${w.targets.toUpperCase()}`),
                !w.suicide ? h('span', { class: 'mchip' }, `${((w.dmg * (w.hits ?? 1)) / Math.max(0.1, w.cd)).toFixed(1)} DPS`) : h('span', { class: 'mchip bad' }, 'SUICIDE'),
                w.splash ? h('span', { class: 'mchip warn' }, 'SPLASH') : null,
                w.slow ? h('span', { class: 'mchip' }, 'SLOW') : null,
              ),
            ),
          ),
        )
      : null;

    const abList = (d.abilities ?? [])
      .map((id) => ABILITY_DEFS[id])
      .filter((a): a is NonNullable<typeof a> => !!a && !['gather', 'return', 'repair', 'build', 'build2'].includes(a.id));

    const abilitiesEl = abList.length
      ? h(
          'div',
          { class: 'man-section' },
          h('div', { class: 'kicker' }, 'ABILITIES'),
          ...abList.map((a) =>
            h(
              'div',
              { class: 'man-row-item' },
              h('div', { class: 'man-row-top' },
                h('b', {}, a.name),
                h('div', { class: 'man-chips' },
                  a.energy ? h('span', { class: 'mchip' }, `⚡ ${a.energy}`) : null,
                  a.cooldown ? h('span', { class: 'mchip' }, `⏱ ${a.cooldown}s`) : null,
                  a.range ? h('span', { class: 'mchip' }, `R ${a.range}`) : null,
                ),
              ),
              h('div', { class: 'muted small' }, a.desc),
            ),
          ),
        )
      : null;

    const reqNames = (d.requires ?? []).map((id) => DEFS[id]?.name ?? id);
    const prodNames = (d.produces ?? []).map((id) => DEFS[id]?.name ?? id);
    const resNames = (d.researches ?? []).map((id) => RESEARCH_DEFS[id]?.name ?? id);

    const isCombat = !isB && !d.worker && !!d.weapons?.length && d.race !== 'neutral';
    const counterHost = isCombat
      ? h('div', { class: 'man-section man-counters' }, h('div', { class: 'kicker' }, 'MATCHUPS · EQUAL COST'), h('div', { class: 'muted small' }, '⏳'))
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
            !isB && !opts.overlay
              ? h('button', { type: 'button', class: 'qbtn', title: 'Edit', onclick: () => { app.audio.ui('click'); app.editorScreen({ race: d.race, unit: d.key }, () => app.manualScreen(false, undefined, d.race)); } }, '✎')
              : null,
            h('button', { type: 'button', class: 'qbtn', onclick: () => { inspected = null; render(); } }, '✕'),
          ),
        ),
        h(
          'div',
          { class: 'man-inspect-grid' },
          h(
            'div',
            { class: 'man-inspect-stage' },
            stageCanvas,
            h('div', { class: 'man-stage-bar' }, ...animBtns),
            soundList.length
              ? h(
                  'div',
                  { class: 'man-sound-bar' },
                  ...soundList.map(([label, snd]) =>
                    h('button', { type: 'button', class: 'chip-btn', onclick: () => playSfx(snd) }, `▶ ${label}`),
                  ),
                )
              : null,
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
                      const oppDef = fallback ? DEFS[fallback.defB] : DEFS['bears:ranger'];
                      duelModalTarget = {
                        a: { race: d.race, unit: d.key },
                        b: oppDef && oppDef.id !== d.id ? { race: oppDef.race, unit: oppDef.key } : { race: 'fish', unit: 'crab' },
                      };
                      render();
                    },
                  },
                  '⚔ Simulate Duel',
                )
              : null,
          ),
          h(
            'div',
            { class: 'man-inspect-info' },
            h('p', { class: 'muted small', style: { margin: '0 0 8px' } }, d.desc),
            h(
              'div',
              { class: 'man-cost-row' },
              h('span', { class: 'cost-m' }, h('i', { class: 'ico min' }), String(d.cost.m)),
              d.cost.g ? h('span', { class: 'cost-g' }, h('i', { class: 'ico gas' }), String(d.cost.g)) : null,
              d.supply ? h('span', { class: 'cost-s' }, h('i', { class: 'ico sup' }), String(d.supply)) : null,
              d.provides ? h('span', { class: 'cost-s' }, `+${d.provides} Supply`) : null,
              h('span', { class: 'muted' }, `⏱ ${d.time}s`),
            ),
            statBars(d, dpsOf(d)),
            h(
              'div',
              { class: 'man-chips', style: { marginTop: '8px' } },
              d.air ? h('span', { class: 'mchip accent' }, 'AIR') : h('span', { class: 'mchip' }, 'GROUND'),
              ...d.attrs.map((a) => h('span', { class: 'mchip' }, a.toUpperCase())),
              d.detector ? h('span', { class: 'mchip good' }, 'DETECTOR') : null,
              d.cloaked ? h('span', { class: 'mchip warn' }, 'CLOAKED') : null,
              d.cargo ? h('span', { class: 'mchip' }, `CARGO ${d.cargo}`) : null,
            ),
            reqNames.length ? h('div', { class: 'man-link-line' }, h('span', { class: 'muted' }, 'Requires: '), reqNames.join(', ')) : null,
            prodNames.length ? h('div', { class: 'man-link-line' }, h('span', { class: 'muted' }, 'Trains: '), prodNames.join(', ')) : null,
            resNames.length ? h('div', { class: 'man-link-line' }, h('span', { class: 'muted' }, 'Research: '), resNames.join(', ')) : null,
            counterHost,
            weaponsEl,
            abilitiesEl,
          ),
        ),
    );
    return panel;
  };

  const statBars = (d: EntityDef, dps: number): HTMLElement => {
    const bar = (label: string, valText: string, frac: number, cls: string) =>
      h(
        'div',
        { class: 'sbar' },
        h('span', { class: 'sbar-lbl' }, label),
        h('div', { class: 'sbar-track' }, h('i', { class: cls, style: { width: `${Math.max(4, Math.min(100, frac * 100)).toFixed(0)}%` } })),
        h('span', { class: 'sbar-val' }, valText),
      );
    return h(
      'div',
      { class: 'sbars' },
      bar('HP', d.shields ? `${d.hp}+${d.shields}` : String(d.hp), (d.hp + (d.shields ?? 0)) / (d.kind === 'building' ? 1600 : 450), 'hp'),
      bar('ARM', String(d.armor), Math.max(0.08, d.armor / 4), 'arm'),
      dps > 0 ? bar('DPS', dps.toFixed(1), dps / 45, 'dps') : null,
      d.speed ? bar('SPD', d.speed.toFixed(1), d.speed / 5, 'spd') : null,
    );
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
        h('small', { class: 'muted' }, '2–3 workers per crystal patch'),
      ),
      h('div', { class: 'ctrl-arrow' }, '▶'),
      h(
        'div',
        { class: 'ctrl-step rts-bezel' },
        registerStage(hallDef, true, 'ctrl-step-ico'),
        h('div', { class: 'kicker' }, '02 · EXPAND'),
        h('b', {}, 'Build Supply & Tech'),
        h('small', { class: 'muted' }, 'Stay ahead of supply cap'),
      ),
      h('div', { class: 'ctrl-arrow' }, '▶'),
      h(
        'div',
        { class: 'ctrl-step rts-bezel' },
        registerStage(fighterDef, false, 'ctrl-step-ico'),
        h('div', { class: 'kicker' }, '03 · CONQUER'),
        h('b', {}, 'Destroy Enemy Bases'),
        h('small', { class: 'muted' }, 'Attack-move · Cast · Scout'),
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

  const renderRaceStrip = (): HTMLElement => {
    const raceStrip = h('div', { class: 'man-race-strip' });
    for (const rid of RACE_IDS) {
      if (rid.includes('+')) continue;
      const r = RACES[rid]!;
      raceStrip.appendChild(
        h(
          'button',
          {
            type: 'button',
            class: 'man-race-pill' + (rid === curRace ? ' active' : ''),
            onclick: () => {
              app.audio.ui('click');
              curRace = rid;
              inspected = null;
              render();
            },
          },
          emblemCanvas(rid, 30),
          h('span', { class: 'man-race-name' }, r.name),
        ),
      );
    }
    return raceStrip;
  };

  const renderTechTab = (): HTMLElement => {
    const tree = renderTechTree(
      curRace,
      {
        registerStage: (def, isB, cls) => registerStage(def, isB, cls),
        onInspect: (def) => {
          app.audio.ui('click');
          inspected = inspected?.id === def.id ? null : def;
          render();
        },
      },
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
    return h('div', { class: 'man-content' }, renderRaceStrip(), h('div', { class: 'man-split' + (inspected ? ' open' : '') }, tree.el, renderInspector()));
  };

  const renderDuelTab = (): HTMLElement => {
    const viewer = createDuelViewer(app, {
      initialA: { race: 'bears', unit: 'barnstormer' },
      initialB: { race: 'bears', unit: 'ranger' },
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
      ['spec', 'Spec'],
      ['controls', 'Controls'],
    ];

    const header = h(
      'header',
      { class: 'page-head rts-bezel' },
      h(
        'div',
        { class: 'page-head-left' },
        h('button', { type: 'button', class: 'qbtn back-btn', onclick: () => { app.audio.ui('click'); opts.onClose(); } }, '← Back'),
        h('h1', { class: 'page-title' }, 'Field Manual'),
      ),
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
    else if (tab === 'spec') body.appendChild(renderSpecTab());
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
