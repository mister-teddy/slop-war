import { BOT_COLORS, type BotColor } from '@slopwar/api';
import { TEAM_COLORS } from '@slopwar/engine/constants.ts';
import { h } from '../app/ui.ts';

const KEY = 'slop-war:team';
const saved = localStorage.getItem(KEY) as BotColor | null;
let current: BotColor = saved && BOT_COLORS.includes(saved) ? saved : 'blue';

/** Hex of the picked team colour, which every unit preview is drawn in. */
export const stageTeam = (): string => TEAM_COLORS[BOT_COLORS.indexOf(current)]!.main;

/** The team colours in a row; a pick recolours every preview, then `onPick` runs. */
export function teamPicker(onPick?: () => void): HTMLElement {
  const row = h('div', { class: 'team-picker' });
  const render = () =>
    row.replaceChildren(
      ...BOT_COLORS.map((c, i) =>
        h('button', {
          type: 'button',
          class: 'pick-color' + (c === current ? ' on' : ''),
          'aria-label': TEAM_COLORS[i]!.name,
          style: { background: TEAM_COLORS[i]!.main },
          onclick: () => {
            current = c;
            localStorage.setItem(KEY, c);
            render();
            onPick?.();
          },
        }),
      ),
    );
  render();
  return row;
}
