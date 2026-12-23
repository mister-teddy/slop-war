// Where a match is set up, for Skirmish and live rooms: the armies on their field, who plays, the map and the way in.

import { TEAM_COLORS } from '@slopwar/engine/constants.ts';
import type { App } from '../app/app.ts';
import { h } from '../app/ui.ts';
import { select } from './select.ts';
import { versus } from './versus.ts';

export const lobby = (field: HTMLElement, side: HTMLElement[], map: (Node | null)[]): HTMLElement =>
  h('div', { class: 'lobby' }, h('div', { class: 'lobby-side' }, field, ...side), h('section', { class: 'card lobby-map' }, h('h3', {}, 'Map'), ...map));

/** Two bots about to fight: who plays and which race, on each side. */
export const duel = (left: Node[], right: Node[]): HTMLElement =>
  h('div', { class: 'vs-banner' }, h('div', { class: 'duel-side' }, ...left), versus(), h('div', { class: 'duel-side' }, ...right));

/** One player: their colour, who plays, their race and team, and a way to take them out. */
export const slotRow = (...cells: [color: Node, who: Node, race: Node | null, team: Node | null, out: Node | null]): HTMLElement =>
  h('div', { class: 'slot' }, ...cells.map((c) => c ?? h('span', {})));

export const swatch = (color: number): HTMLElement => h('span', { class: 'swatch', style: { background: TEAM_COLORS[color]!.main } });

export const teamSelect = (app: App, teams: number, team: number, pick: (team: number) => void): HTMLElement =>
  select(app, Array.from({ length: teams }, (_, t) => ({ value: String(t), label: `Team ${t + 1}` })), String(team), (v) => pick(Number(v)), 'Team this player fights on');

const SPEEDS = [
  { value: '0.75', label: 'Slower' },
  { value: '1', label: 'Normal' },
  { value: '1.4', label: 'Faster' },
];
export const speedPicker = (app: App, speed: number, pick: (speed: number) => void): HTMLElement =>
  h('label', { class: 'field' }, 'Game speed', select(app, SPEEDS, String(speed), (v) => pick(Number(v)), null));
