// In-VM shim preloaded once inside each QuickJS sandbox context: locks down non-deterministic
// globals, then installs the engine's shared Bot runtime on globalThis so each bot step
// crosses the JS<->WASM boundary exactly once.

import { BOT_RUNTIME_JS } from '@slopwar/engine/bot-runtime.ts';

export const SANDBOX_SHIM_JS = /* js */ `
(function () {
  'use strict';
  try { delete globalThis.Date; } catch (_) { globalThis.Date = undefined; }
  try { Math.random = function () { throw new Error('SW6003: Math.random is disabled; use ctx.rng instead.'); }; } catch (_) {}
  try { globalThis.eval = undefined; } catch (_) {}
})();
(function (host) {${BOT_RUNTIME_JS}})(globalThis);
`;
