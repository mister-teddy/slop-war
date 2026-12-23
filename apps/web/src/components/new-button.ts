import type { App } from '../app/app.ts';
import { h } from '../app/ui.ts';
import { icon } from './icon.ts';

/** The one "+ New ..." button every list ends with. */
export const newButton = (app: App, label: string, run: () => void): HTMLElement =>
  h('button', { type: 'button', class: 'mbtn compact', onclick: () => { app.audio.ui('click'); run(); } }, icon('plus', 14), label);
