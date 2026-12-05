// Deterministic StarCraft II-style Race Tech Tree renderer.
// Automatically computes a layered DAG from any RaceDef's `requires` + `upgradeOf` edges
// and nests trainable/unlocked unit portrait badges right beneath each building card.

import { DEFS, RACES, RESEARCH_DEFS } from '@slopwar/engine/data/index.ts';
import type { EntityDef, RaceId } from '@slopwar/engine/data/types.ts';
import type { BuildingRole, RaceDef } from '@slopwar/api';
import { h } from './ui.ts';

export interface TechTreeCallbacks {
  registerStage: (def: EntityDef, isBuilding: boolean, cls: string) => HTMLCanvasElement;
  onInspect: (def: EntityDef) => void;
}

const ROLE_ORDER: Record<BuildingRole, number> = {
  gas: 0,
  supply: 1,
  townhall: 2,
  production: 3,
  tech: 4,
  research: 5,
  utility: 6,
  defense: 7,
};

interface TreeNode {
  id: string;
  key: string;
  def: EntityDef;
  role: BuildingRole;
  parents: string[];
  depth: number;
  units: EntityDef[];
  researchCount: number;
}

function buildTechGraph(raceId: RaceId): { rows: TreeNode[][]; edges: { from: string; to: string; upgrade: boolean }[] } {
  const race = RACES[raceId];
  if (!race) return { rows: [], edges: [] };
  const raw: RaceDef = race.data;

  const bDefs = Object.values(DEFS).filter((d) => d.race === raceId && d.kind === 'building');
  const byKey = new Map<string, EntityDef>(bDefs.map((d) => [d.key, d]));

  // Map each unit to its primary showcase building (trained at `from`, or for eggs races its highest `requires` building)
  const unitsByBuilding = new Map<string, EntityDef[]>();
  const allUnits = Object.values(DEFS)
    .filter((d) => d.race === raceId && d.kind === 'unit' && !d.base && d.trainable !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  for (const u of allUnits) {
    const rawU = raw.units[u.key];
    let hostKey: string | undefined = rawU?.from;
    if (!hostKey && rawU?.requires?.length) {
      hostKey = rawU.requires[rawU.requires.length - 1];
    }
    if (!hostKey && u.worker) hostKey = raw.townhall;
    if (!hostKey) hostKey = raw.townhall;
    if (hostKey && byKey.has(hostKey)) {
      const list = unitsByBuilding.get(hostKey) ?? [];
      list.push(u);
      unitsByBuilding.set(hostKey, list);
    }
  }

  // Also attach morph-from units to the building that unlocks them (or their base unit's building)
  const morphUnits = Object.values(DEFS).filter((d) => d.race === raceId && d.kind === 'unit' && !d.base && d.morphFrom);
  for (const u of morphUnits) {
    const rawU = raw.units[u.key];
    const hostKey = rawU?.requires?.[rawU.requires.length - 1] ?? raw.townhall;
    if (byKey.has(hostKey)) {
      const list = unitsByBuilding.get(hostKey) ?? [];
      if (!list.some((x) => x.id === u.id)) list.push(u);
      unitsByBuilding.set(hostKey, list);
    }
  }

  const edges: { from: string; to: string; upgrade: boolean }[] = [];
  const nodeMap = new Map<string, TreeNode>();

  for (const d of bDefs) {
    const rb = raw.buildings[d.key];
    const role: BuildingRole = rb?.role ?? (d.townHall ? 'townhall' : d.refinery ? 'gas' : d.provides ? 'supply' : 'production');
    const parents: string[] = [];
    if (rb?.upgradeOf && byKey.has(rb.upgradeOf)) {
      parents.push(rb.upgradeOf);
      edges.push({ from: rb.upgradeOf, to: d.key, upgrade: true });
    }
    for (const req of rb?.requires ?? []) {
      if (byKey.has(req) && !parents.includes(req)) {
        parents.push(req);
        edges.push({ from: req, to: d.key, upgrade: false });
      }
    }
    // Keep townhall at root, and attach un-gated non-root tier-1 structures visually cleanly at row 0 or 1
    const researchCount = Object.values(RESEARCH_DEFS).filter((r) => r.race === raceId && d.researches?.includes(r.id)).length;
    nodeMap.set(d.key, {
      id: d.id,
      key: d.key,
      def: d,
      role,
      parents,
      depth: 0,
      units: unitsByBuilding.get(d.key) ?? [],
      researchCount,
    });
  }

  // Deterministic topological depth computation (cycles forbidden by SW2010, guarded by visited set)
  const depthMemo = new Map<string, number>();
  const computeDepth = (key: string, stack = new Set<string>()): number => {
    if (depthMemo.has(key)) return depthMemo.get(key)!;
    if (stack.has(key)) return 0;
    stack.add(key);
    const n = nodeMap.get(key);
    if (!n) return 0;
    let d = 0;
    if (n.parents.length) {
      d = 1 + Math.max(...n.parents.map((p) => computeDepth(p, stack)));
    } else if (n.role !== 'townhall' && n.role !== 'supply' && n.role !== 'gas') {
      // Un-gated tier-1 production/research/defense sits neatly on row 1 (under economy roots)
      d = 1;
    }
    stack.delete(key);
    depthMemo.set(key, d);
    n.depth = d;
    return d;
  };
  for (const key of nodeMap.keys()) computeDepth(key);

  // Connect un-gated row-1 structures lightly from townhall/supply if they have no explicit requires
  const supplyKey = [...nodeMap.values()].find((n) => n.role === 'supply')?.key;
  for (const n of nodeMap.values()) {
    if (n.depth === 1 && n.parents.length === 0) {
      const parent = n.role === 'production' && supplyKey ? supplyKey : raw.townhall;
      if (parent && parent !== n.key && nodeMap.has(parent)) {
        n.parents.push(parent);
        edges.push({ from: parent, to: n.key, upgrade: false });
      }
    }
  }

  const maxDepth = Math.max(0, ...[...nodeMap.values()].map((n) => n.depth));
  const rows: TreeNode[][] = Array.from({ length: maxDepth + 1 }, () => []);
  for (const n of nodeMap.values()) rows[n.depth]!.push(n);

  // Sort each row deterministically so parent-child edges minimize crossings
  for (let d = 0; d < rows.length; d++) {
    const prevOrder = new Map<string, number>();
    if (d > 0) rows[d - 1]!.forEach((n, idx) => prevOrder.set(n.key, idx));
    rows[d]!.sort((a, b) => {
      if (d > 0) {
        const pa = a.parents.length ? Math.min(...a.parents.map((p) => prevOrder.get(p) ?? 99)) : 99;
        const pb = b.parents.length ? Math.min(...b.parents.map((p) => prevOrder.get(p) ?? 99)) : 99;
        if (pa !== pb) return pa - pb;
      }
      return (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9) || (a.def.order ?? 0) - (b.def.order ?? 0) || a.key.localeCompare(b.key);
    });
  }

  return { rows, edges };
}

/** Render a live SC2-style deterministic Tech Tree for `raceId`. */
export function renderTechTree(raceId: RaceId, cb: TechTreeCallbacks): { el: HTMLElement; dispose: () => void } {
  const race = RACES[raceId]!;
  const { rows, edges } = buildTechGraph(raceId);

  const wrap = h('div', { class: 'tt-wrap rts-bezel' });
  const header = h(
    'div',
    { class: 'tt-head' },
    h('div', {}, h('div', { class: 'kicker' }, 'DETERMINISTIC DEPENDENCY DAG'), h('h3', { class: 'tt-title' }, `${race.name.toUpperCase()} — TECH TREE`)),
    h(
      'div',
      { class: 'tt-legend' },
      h('span', { class: 'tt-leg-item' }, h('i', { class: 'tt-dot req' }), 'Requires'),
      h('span', { class: 'tt-leg-item' }, h('i', { class: 'tt-dot upg' }), 'Morphs / Upgrades'),
      h('span', { class: 'muted small' }, 'Click any structure or unit portrait to inspect & duel'),
    ),
  );

  const stage = h('div', { class: 'tt-stage' });
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'tt-svg');
  stage.appendChild(svg);

  const cardByKey = new Map<string, HTMLElement>();
  const rowsWrap = h('div', { class: 'tt-rows' });

  for (let depth = 0; depth < rows.length; depth++) {
    const rowNodes = rows[depth]!;
    if (!rowNodes.length) continue;
    const rowEl = h('div', { class: 'tt-row', 'data-depth': String(depth) });

    for (const node of rowNodes) {
      const roleTag =
        node.role === 'townhall' ? 'HQ' :
        node.role === 'tech' ? 'TECH' :
        node.role === 'defense' ? 'DEF' :
        node.role === 'supply' ? 'SUP' :
        node.role === 'gas' ? 'GAS' :
        node.role === 'research' ? 'LAB' : 'PROD';

      const unitStrip = node.units.length
        ? h(
            'div',
            { class: 'tt-units' },
            ...node.units.map((u) => {
              const btn = h(
                'button',
                {
                  type: 'button',
                  class: 'tt-unit-thumb',
                  title: `${u.name} (${u.cost.m}m${u.cost.g ? `/${u.cost.g}g` : ''}) — click to inspect`,
                  onclick: (ev: Event) => {
                    ev.stopPropagation();
                    cb.onInspect(u);
                  },
                },
                cb.registerStage(u, false, 'tt-unit-ico'),
                h('span', { class: 'tt-unit-lbl' }, u.name),
              );
              return btn;
            }),
          )
        : null;

      const card = h(
        'div',
        {
          class: `tt-node role-${node.role}`,
          role: 'button',
          tabIndex: 0,
          onclick: () => cb.onInspect(node.def),
        },
        h(
          'div',
          { class: 'tt-node-main' },
          h('div', { class: 'tt-ico-box' }, cb.registerStage(node.def, true, 'tt-bld-ico')),
          h(
            'div',
            { class: 'tt-node-meta' },
            h('div', { class: 'tt-node-top' }, h('span', { class: 'tt-node-name' }, node.def.name), h('span', { class: 'tt-role-tag' }, roleTag)),
            h(
              'div',
              { class: 'tt-node-sub' },
              h('span', { class: 'cost-m' }, `${node.def.cost.m}m`),
              node.def.cost.g ? h('span', { class: 'cost-g' }, ` ${node.def.cost.g}g`) : null,
              node.researchCount ? h('span', { class: 'tt-res-pill' }, ` · ${node.researchCount} tech`) : null,
            ),
          ),
        ),
        unitStrip,
      );

      cardByKey.set(node.key, card);
      rowEl.appendChild(card);
    }
    rowsWrap.appendChild(rowEl);
  }

  stage.appendChild(rowsWrap);
  wrap.appendChild(header);
  wrap.appendChild(stage);

  // Draw crisp orthogonal glowing SVG connectors once cards have laid out
  const drawEdges = () => {
    const sRect = stage.getBoundingClientRect();
    if (sRect.width < 10 || sRect.height < 10) return;
    svg.setAttribute('viewBox', `0 0 ${Math.ceil(sRect.width)} ${Math.ceil(sRect.height)}`);
    svg.setAttribute('width', String(Math.ceil(sRect.width)));
    svg.setAttribute('height', String(Math.ceil(sRect.height)));
    svg.innerHTML = '';

    const defs = document.createElementNS(svgNS, 'defs');
    const mkArrow = (id: string, color: string) => {
      const m = document.createElementNS(svgNS, 'marker');
      m.setAttribute('id', id);
      m.setAttribute('viewBox', '0 0 10 10');
      m.setAttribute('refX', '8');
      m.setAttribute('refY', '5');
      m.setAttribute('markerWidth', '7');
      m.setAttribute('markerHeight', '7');
      m.setAttribute('orient', 'auto');
      const p = document.createElementNS(svgNS, 'path');
      p.setAttribute('d', 'M 0 1 L 9 5 L 0 9 z');
      p.setAttribute('fill', color);
      m.appendChild(p);
      return m;
    };
    defs.appendChild(mkArrow('tt-arrow-req', '#46e2a5'));
    defs.appendChild(mkArrow('tt-arrow-upg', '#ffbe4f'));
    svg.appendChild(defs);

    edges.forEach((edge, idx) => {
      const fromEl = cardByKey.get(edge.from);
      const toEl = cardByKey.get(edge.to);
      if (!fromEl || !toEl) return;
      const a = fromEl.getBoundingClientRect();
      const b = toEl.getBoundingClientRect();
      const x1 = a.left - sRect.left + a.width / 2;
      const y1 = a.bottom - sRect.top;
      const x2 = b.left - sRect.left + b.width / 2;
      const y2 = b.top - sRect.top;

      // Orthogonal SC2-style elbow line
      const midY = y1 + Math.max(12, Math.min(26, (y2 - y1) * 0.5)) + ((idx % 3) - 1) * 2;
      const d =
        y2 > y1 + 4
          ? `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x1.toFixed(1)} ${midY.toFixed(1)} L ${x2.toFixed(1)} ${midY.toFixed(1)} L ${x2.toFixed(1)} ${(y2 - 3).toFixed(1)}`
          : `M ${x1.toFixed(1)} ${(a.top - sRect.top + a.height / 2).toFixed(1)} L ${x2.toFixed(1)} ${(b.top - sRect.top + b.height / 2).toFixed(1)}`;

      const color = edge.upgrade ? '#ffbe4f' : '#46e2a5';
      const glow = document.createElementNS(svgNS, 'path');
      glow.setAttribute('d', d);
      glow.setAttribute('fill', 'none');
      glow.setAttribute('stroke', color);
      glow.setAttribute('stroke-opacity', '0.24');
      glow.setAttribute('stroke-width', '5');
      glow.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(glow);

      const line = document.createElementNS(svgNS, 'path');
      line.setAttribute('d', d);
      line.setAttribute('fill', 'none');
      line.setAttribute('stroke', color);
      line.setAttribute('stroke-width', '2');
      line.setAttribute('stroke-linejoin', 'round');
      if (edge.upgrade) line.setAttribute('stroke-dasharray', '6 4');
      line.setAttribute('marker-end', `url(#${edge.upgrade ? 'tt-arrow-upg' : 'tt-arrow-req'})`);
      svg.appendChild(line);
    });
  };

  const ro = new ResizeObserver(() => requestAnimationFrame(drawEdges));
  ro.observe(stage);
  requestAnimationFrame(() => requestAnimationFrame(drawEdges));

  return {
    el: wrap,
    dispose: () => ro.disconnect(),
  };
}
