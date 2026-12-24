import { readFileSync } from 'node:fs';

// Read from the repo here; the served bundle has the texts these return inside it (scripts/pack.ts).

/** @slopwar/api's types.ts, whose JSDoc the codex reads. */
export const apiTypesSource = (): string => readFileSync(new URL('./types.ts', import.meta.resolve('@slopwar/api')), 'utf8');

/** What a bot works with: the brain that plays what it leaves, and everything on `ctx`. */
export const botApiSource = (): string => {
  const brain = readFileSync(new URL(import.meta.resolve('@slopwar/ai/v1')), 'utf8');
  const types = brain.match(/(?:\/\*\*(?:(?!\*\/)[^])*\*\/\n)?export (?:interface|type) [^]*?\n\};?\n/g)!;
  return [
    "// ---- import { brain } from '@slopwar/ai/v1';",
    ...types,
    'export declare function brain<R = RaceDef>(ctx: BotContext<R>): Brain<R>;\n',
    "// ---- import { defineBot } from '@slopwar/api';",
    readFileSync(new URL('./bot.ts', import.meta.resolve('@slopwar/api')), 'utf8'),
  ].join('\n');
};
