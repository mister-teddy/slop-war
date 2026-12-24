// How a match is watched, in the game and in the Editor's preview: how fast it plays, and a timeline that goes to any moment.

import { TICK_RATE } from '@slopwar/engine/constants.ts';
import type { Game } from '@slopwar/engine/game.ts';
import type { ReplayMilestone } from '@slopwar/engine/replay.ts';
import { h } from '../app/ui.ts';
import type { SeekSession } from '../net/seek.ts';
import { fmtDur } from './match.ts';

const SPEEDS = [0.5, 1, 2, 4, 8, 16, 32];

/** The speed, picked or on Auto; `step` keeps Auto up with the match, once a frame. */
export function pace(set: (speed: number) => void, speed = 1): { el: [HTMLElement, HTMLElement]; step(g: Game, dt: number): void } {
  let calm = 0;
  const pick = h('select', { 'aria-label': 'Speed' }, ...SPEEDS.map((s) => h('option', { value: String(s), selected: s === speed }, `${s}×`)));
  const auto = h('button', { type: 'button', class: 'mbtn compact', 'data-tip': 'Fast-forward quiet moments, slow down for fights', onclick: () => auto.classList.toggle('on') }, 'Auto');
  pick.onchange = () => {
    auto.classList.remove('on');
    set(Number(pick.value));
  };
  return {
    el: [pick, auto],
    step(g, dt) {
      if (!auto.classList.contains('on')) return;
      const fighting = g.entities.filter((e) => e.alive && e.cds.some((c) => c > 0)).length;
      const want = fighting > 12 ? 0.5 : fighting ? 1 : g.entities.some((e) => e.alive && e.wantMove && e.def.weapons && !e.def.worker) ? 4 : 32;
      const cur = Number(pick.value);
      // slow down at once, speed up only after 3 calm seconds so volleys don't flicker the speed
      if (want <= cur) calm = 3;
      if (want < cur || (want > cur && (calm -= dt) <= 0)) {
        pick.value = String(want);
        set(want);
      }
    },
  };
}

/** The timeline with pins on the key moments, and its clock; `draw` keeps them up with the match, once a frame. */
export function timeline(seek: (tick: number, at?: ReplayMilestone) => void): { el: HTMLElement; clock: HTMLElement; draw(s: SeekSession): void } {
  let dragging = false;
  let pinned = '';
  const range = h('input', { type: 'range', min: '0', 'aria-label': 'Timeline' });
  range.onpointerdown = () => (dragging = true);
  range.onpointerup = () => (dragging = false);
  range.onchange = () => {
    dragging = false;
    seek(Number(range.value));
  };
  const trail = h('div', { class: 'spec-trail' });
  const pins = h('div', { class: 'spec-pins' });
  const clock = h('span', { class: 'spec-clock' });

  /** Battles and lost bases first. */
  const pin = (all: readonly ReplayMilestone[], total: number) => {
    const key = `${total}|${all.length}|${all.at(-1)?.tick}`;
    if (key === pinned) return;
    pinned = key;
    range.max = String(total);
    const major = all.filter((m) => m.kind === 'battle' || m.kind === 'base_lost');
    const shown = major.length ? major.slice(0, 8) : all.filter((m) => m.kind !== 'gg').slice(0, 5);
    pins.replaceChildren(
      ...shown.map((m) =>
        h('button', {
          type: 'button',
          class: `spec-pin ${m.kind}`,
          style: { left: `${Math.max(3, Math.min(97, (m.tick / total) * 100)).toFixed(1)}%` },
          'data-tip': `${fmtDur(m.time)} · ${m.text}`,
          onclick: () => seek(Math.max(0, m.tick - 6 * TICK_RATE), m),
        }),
      ),
    );
  };

  return {
    el: h('div', { class: 'spec-track-wrap' }, range, h('div', { class: 'spec-pins' }, trail), pins),
    clock,
    draw(s) {
      const { game, heading, totalTicks } = s;
      pin(s.milestones, totalTicks);
      if (!dragging) range.value = String(game.tick);
      trail.hidden = heading === null;
      if (heading !== null) {
        trail.style.left = `${(Math.min(game.tick, heading) / totalTicks) * 100}%`;
        trail.style.right = `${(1 - heading / totalTicks) * 100}%`;
      }
      const to = dragging ? Number(range.value) : heading;
      const text = `${fmtDur(game.time)} ${to === null ? '/' : '→'} ${fmtDur((to ?? totalTicks) / TICK_RATE)}`;
      if (clock.textContent !== text) clock.textContent = text;
    },
  };
}
