import type { MatchReport } from '@slopwar/mcp/protocol.ts';
import { h } from '../app/ui.ts';

const chip = (level: 'error' | 'warning', code: string, tip: string): HTMLElement => h('span', { class: `ed-issue ${level}`, tabindex: 0, 'data-tip': tip }, h('code', {}, code));

/** An error a bot's code threw. */
export const faultChip = (f: MatchReport['faults'][number]): HTMLElement => chip('error', f.code, `${f.tick}: ${f.message}${f.stack ? `\n${f.stack}` : ''}`);

/** An order the game refused. */
export const refusedChip = (e: { code: string; message: string; hint?: string }): HTMLElement => chip('warning', e.code, `${e.message}${e.hint ? `\n→ ${e.hint}` : ''}`);
