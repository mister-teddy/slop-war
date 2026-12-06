import { readFileSync } from 'node:fs';

/** @slopwar/api's types.ts, whose JSDoc the codex reads. The served bundle inlines it (scripts/pack.ts). */
export const apiTypesSource = (): string => readFileSync(new URL('./types.ts', import.meta.resolve('@slopwar/api')), 'utf8');
