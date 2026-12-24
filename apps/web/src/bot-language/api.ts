// '@slopwar/api' as a bot in the Editor sees it. Publishing strips `defineBot<typeof race>` and the
// casts on `ctx.memory`, so here `ctx` takes its types from the race the bot names and memory is loose.

import type { BotContext as ApiContext, BotDef } from '@slopwar/api';
import type { Race } from './race.ts';

// a match only provides `defineBot`
export type * from '@slopwar/api';

export interface BotContext<R = Race> extends Omit<ApiContext<R>, 'memory'> {
  /** Persistent per-match state object kept across `onStep` calls. */
  readonly memory: Record<string, any>;
}

type Bot<R> = Omit<BotDef<R>, 'onStart' | 'onStep'> & {
  /** Called once at match start (tick 0) before the first `onStep`. */
  onStart?: (ctx: BotContext<R>) => void;
  /** Called every `BOT_STEP_INTERVAL` ticks (5 Hz) to issue commands. */
  onStep: (ctx: BotContext<R>) => void;
};

// Without NoInfer, TypeScript infers R from the untyped `onStep(ctx)` and `ctx` silently becomes any.
/** Define a Slop War bot. `ctx` knows the units, buildings and research of the race it names. */
export declare function defineBot<R = Race>(def: NoInfer<Bot<R>>): BotDef<R>;
