import type { App } from '../app/app.ts';
import { dropdown, pickFace } from './dropdown.ts';

export interface SelectOption {
  value: string;
  label: string;
  sub?: string;
  art?: (px: number) => Node;
  tip?: string;
}

/** The shared dropdown over plain options. */
export const select = (app: App, options: readonly SelectOption[], value: string, onChange: (v: string) => void, label: string | null): HTMLElement =>
  dropdown(app, options.map((o) => ({ key: o.value, tip: o.tip, face: (px: number) => pickFace(o.art?.(px) ?? null, o.label, o.sub) })), value, onChange, { label });
