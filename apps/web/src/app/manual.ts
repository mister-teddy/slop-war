// Field Manual: each race's tech tree with a side-by-side inspector (live sprites, stats,
// sounds, simulated matchups), the Battle Lab and the controls.

import { raceFx } from '@slopwar/engine/data/adapter.ts';
import { DEFS, RACES, RACE_IDS, baseRaceIds, unitDefsFor } from '@slopwar/engine/data/index.ts';
import type { EntityDef, RaceId } from '@slopwar/engine/data/types.ts';
import { computeUnitCounters, type CounterMatrix, type DuelResult } from '@slopwar/engine/duel.ts';
import { type RaceDef, type UnitDef } from '@slopwar/api';
import { isOwnRace } from '../net/content.ts';
import type { App } from './app.ts';
import { duelViewer, openDuel } from './duelview.ts';
import { renderTechTree } from './techtree.ts';
import { h } from './ui.ts';
import { card, pageHead } from '../components/shell.ts';
import { entityStage } from '../components/entity-stage.ts';
import { defPicture } from '../components/picture.ts';
import { tabs } from '../components/tabs.ts';
import { teamPicker } from '../components/team-picker.ts';
import { entityInfo, registered } from '../components/entity-panel.ts';
import { racePicker } from '../components/race-picker.ts';
import { loader } from '../components/loader.ts';
import { icon } from '../components/icon.ts';
import type { IconId } from '../ui/icons.ts';

const TABS = [
  ['tech', 'Tech Tree'],
  ['duel', 'Battle Lab'],
  ['controls', 'Controls'],
] as const;
type ManualTab = (typeof TABS)[number][0];
const RIVALS = ['bears:flapjack', 'bears:slinger'] as const;

const counterCache = new Map<string, CounterMatrix>();

export function createManualScreen(
  app: App,
  /** `at` is the tab or race it opens on. */
  opts: { overlay?: boolean; at?: string; onClose: () => void },
): { el: HTMLElement; dispose: () => void } {
  let tab: ManualTab = TABS.find(([k]) => k === opts.at)?.[0] ?? 'tech';
  let curRace: RaceId = opts.at && RACES[opts.at] ? opts.at : RACE_IDS[0]!;
  const team = teamPicker();
  let inspected: EntityDef | null = null;
  /** Browser Back closes the side panel first. */
  let inspectLayerOff: (() => void) | null = null;

  const rawById = new Map<string, RaceDef>(baseRaceIds().map((id) => [id, RACES[id]!.data]));

  const tierOf = (raceId: RaceId, def: EntityDef): number => {
    const raw = rawById.get(raceId);
    const u = raw?.units?.[def.key] as UnitDef | undefined;
    if (u?.tier) return u.tier;
    if (!def.requires?.length) return 1;
    return def.requires.length >= 2 ? 3 : 2;
  };


  let disposed = false;
  const root = h('div', { class: 'screen wide' + (opts.overlay ? ' overlay' : '') });
  const body = h('main', { class: 'page-body' });

  const renderInspector = (): HTMLElement | null => {
    const d = inspected;
    if (!d) return null;
    const isB = d.kind === 'building';

    const panel = h('aside', { class: 'man-side panel' });
    const raw = rawById.get(d.race);
    const stage = raw ? entityStage(app, () => (isB ? raw.buildings?.[d.key] : raw.units?.[d.key]), () => raceFx(raw.fx)) : null;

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
                      title: `${r.countA} ${d.name} vs ${r.countB} ${opp.name}`,
                      onclick: () => {
                        app.audio.ui('click');
                        openDuel(app, d.id, opp.id);
                      },
                    },
                    defPicture('man-ctr-ico', opp),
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
              ? h('button', { type: 'button', class: 'qbtn', 'data-tip': 'Edit', onclick: () => { app.audio.ui('click'); app.editorScreen({ race: d.race, unit: d.key }); } }, icon('edit', 14))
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
                    class: 'mbtn primary',
                    onclick: () => {
                      app.audio.ui('click');
                      const cached = counterCache.get(d.id);
                      openDuel(app, d.id, (cached?.strongAgainst[0] ?? cached?.weakAgainst[0])?.defB ?? RIVALS[1]);
                    },
                  },
                  icon('attack', 16), 'Battle Lab',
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

    const steps: [EntityDef, string][] = [[workerDef, 'Harvest'], [hallDef, 'Expand'], [fighterDef, 'Conquer']];
    const loopStrip = h(
      'div',
      { class: 'ctrl-loop' },
      ...steps.flatMap(([def, label], i) => [
        ...(i ? [h('div', { class: 'ctrl-arrow' }, icon('move'))] : []),
        h('div', { class: 'ctrl-step panel' }, defPicture('ctrl-step-ico', def), h('b', {}, label)),
      ]),
    );

    const gridKeys: [string, IconId, string][] = [
      ['Q', 'move', 'Move'], ['W', 'stop', 'Stop'], ['E', 'hold', 'Hold'], ['R', 'patrol', 'Patrol'],
      ['A', 'attack', 'Attack'], ['S', 'starfall', 'Ability 1'], ['D', 'bubble', 'Ability 2'], ['F', 'haste', 'Ability 3'],
      ['Z', 'build', 'Build'], ['X', 'build2', 'Adv. Build'], ['C', 'cancel', 'Cancel'], ['V', 'morph', 'Mode'],
    ];
    const keyGrid = h(
      'div',
      { class: 'key-grid' },
      ...gridKeys.map(([k, ico, label]) => h('div', { class: 'keycap-cell' }, h('kbd', {}, k), icon(ico, 26), h('span', {}, label))),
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

    const mechanics: [string, [IconId, string][]][] = [
      ['Build', [['repair', 'Construct'], ['spiritwalk', 'Warp-in'], ['morph', 'Morph']]],
      ['Production', [['building', 'Queue'], ['royaljelly', 'Eggs']]],
      ['Placement', [['map', 'Anywhere'], ['staticburst', 'Power field'], ['pollen', 'Creep']]],
      ['Sustain', [['repair', 'Repair'], ['up_shield', 'Shields'], ['bandage', 'Regrow']]],
    ];

    return h(
      'div',
      { class: 'ctrl-content' },
      loopStrip,
      h(
        'div',
        { class: 'ctrl-cols' },
        card('Command Grid', keyGrid),
        card('Hotkeys', pairList(shortcuts)),
      ),
      h(
        'div',
        { class: 'ctrl-cols' },
        card('Mouse', pairList(mousePairs)),
        card('Touch', pairList(touchPairs)),
      ),
      card(
        'Race Mechanics',
        h('div', { class: 'mech-grid' }, ...mechanics.map(([name, ways]) => h('div', { class: 'mech-cell' }, h('b', {}, name), h('div', { class: 'man-chips' }, ...ways.map(([ico, way]) => h('span', { class: 'mchip' }, icon(ico, 13), way)))))),
      ),
    );
  };


  const renderTechTab = (): HTMLElement => {
    const tree = renderTechTree(
      RACES[curRace]!.data,
      racePicker(app, curRace, (r) => { curRace = r; inspected = null; render(); }, { random: false, label: 'Race to browse', create: () => app.editorScreen({ newRace: true }) }),
      (def) => {
        app.audio.ui('click');
        inspected = inspected?.id === def.id ? null : def;
        render();
      },
      inspected?.id,
    );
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
    return h('div', { class: 'man-split' + (inspected ? ' open' : '') }, tree, renderInspector());
  };

  const render = () => {
    if (!opts.overlay && root.isConnected) app.locate(`?manual=${tab === 'tech' ? curRace : tab}`);
    const scroll = body.scrollTop;
    body.replaceChildren(tab === 'tech' ? renderTechTab() : tab === 'duel' ? duelViewer(app, ...RIVALS) : renderControlsTab());
    root.replaceChildren(pageHead(app, 'Wiki', opts.onClose, team, tabs(app, TABS, tab, (t) => { tab = t; render(); })), body);
    body.scrollTop = scroll;
  };

  render();

  return {
    el: root,
    dispose: () => {
      disposed = true;
      inspectLayerOff?.();
    },
  };
}
