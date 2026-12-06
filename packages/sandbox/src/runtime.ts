// QuickJS WebAssembly deterministic sandbox driver (works in BOTH Node.js and Browser).
//  - Deterministic op-count fuel via QuickJS interrupt handler (zero wall-clock ms checks)
//  - 16 MB heap limit + 512 KB stack limit
//  - No Math.random, Date, eval, network, or host access
//  - Captures SW7xxx faults cleanly and forfeits after BOT_MAX_FAULTS (50) without crashing

import { getQuickJS, type QuickJSContext, type QuickJSRuntime, type QuickJSWASMModule } from 'quickjs-emscripten';
import { BOT_MAX_FAULTS, type BotFault, type BotWireCommand } from '@slopwar/api';
import { hashContent, type BotDriver, type BotStaticInit, type BotStepOutput, type BotStepSnapshot } from '@slopwar/engine';
import { SANDBOX_SHIM_JS } from './shim.ts';

/** Deterministic QuickJS interrupt polls per step (~10,000 VM ops per poll => ~1M ops/step). */
export const DEFAULT_STEP_FUEL = 120;
export const DEFAULT_INIT_FUEL = 300;
export const DEFAULT_MEMORY_BYTES = 16 * 1024 * 1024;
export const DEFAULT_STACK_BYTES = 512 * 1024;

let cachedQjs: Promise<QuickJSWASMModule> | null = null;
function loadQuickJS(): Promise<QuickJSWASMModule> {
  if (!cachedQjs) cachedQjs = getQuickJS();
  return cachedQjs;
}

export interface QuickJsBotOptions {
  id: string;
  name: string;
  /** Plain JS code whose default export (CommonJS `exports.default = ...` or expression) evaluates to a BotDef. */
  jsCode: string;
  /** Optional content hash (defaults to deterministic hashContent of jsCode). */
  hash?: string;
  /** Deterministic interrupt poll limit per onStep (default 120). */
  stepFuel?: number;
  /** Deterministic interrupt poll limit for module init (default 300). */
  initFuel?: number;
  /** Max VM heap bytes (default 16 MB). */
  memoryLimitBytes?: number;
  /** Max SW7xxx faults before automatic forfeit (default 50). */
  maxFaults?: number;
}

function classifyFault(
  errObj: unknown,
  tick: number,
  phase: 'init' | 'step',
  hitFuel: boolean,
  faultsUsed: number,
  faultsMax: number,
): BotFault {
  const rec = (errObj && typeof errObj === 'object' ? errObj : {}) as { name?: string; message?: string; stack?: string };
  const msg = rec.message ?? String(errObj ?? 'Unknown sandbox error');
  const stack = typeof rec.stack === 'string' ? rec.stack : undefined;

  if (hitFuel || /interrupted/i.test(msg)) {
    return {
      code: 'SW7003',
      tick,
      message: `Bot exceeded its deterministic ${phase} operation budget; step skipped.`,
      ...(stack ? { stack } : {}),
      faultsUsed,
      faultsMax,
    };
  }
  if (/out of memory|memory limit/i.test(msg)) {
    return {
      code: 'SW7004',
      tick,
      message: `Bot exceeded its sandbox memory limit (16 MB); step skipped.`,
      ...(stack ? { stack } : {}),
      faultsUsed,
      faultsMax,
    };
  }
  return {
    code: phase === 'init' ? 'SW7001' : 'SW7002',
    tick,
    message: `${rec.name ? `${rec.name}: ` : ''}${msg}`,
    ...(stack ? { stack } : {}),
    faultsUsed,
    faultsMax,
  };
}

/**
 * Create a sandboxed QuickJS WASM BotDriver. Call `await createQuickJsBotDriver(...)` once
 * before passing the synchronous `BotDriver` into `runBotMatch` (works identically in Node & Browser).
 */
const LOG_LINES = 500;
const CONSOLE_JS = `globalThis.console = { log: function () { __slopLog(Array.prototype.map.call(arguments, function (a) { return typeof a === 'string' ? a : String(JSON.stringify(a)); }).join(' ')); } };
console.info = console.warn = console.error = console.debug = console.log;`;

export async function createQuickJsBotDriver(opts: QuickJsBotOptions): Promise<BotDriver> {
  const qjs = await loadQuickJS();
  const runtime: QuickJSRuntime = qjs.newRuntime();
  runtime.setMemoryLimit(opts.memoryLimitBytes ?? DEFAULT_MEMORY_BYTES);
  runtime.setMaxStackSize(DEFAULT_STACK_BYTES);

  let fuelRemaining = opts.initFuel ?? DEFAULT_INIT_FUEL;
  let hitFuel = false;
  runtime.setInterruptHandler(() => {
    if (--fuelRemaining <= 0) {
      hitFuel = true;
      return true;
    }
    return false;
  });

  const vm: QuickJSContext = runtime.newContext();
  const stepFuel = opts.stepFuel ?? DEFAULT_STEP_FUEL;
  const maxFaults = opts.maxFaults ?? BOT_MAX_FAULTS;
  let faultsUsed = 0;
  let disposed = false;
  let initOk = false;
  const loadFaults: BotFault[] = [];

  const resetFuel = (n: number) => {
    fuelRemaining = n;
    hitFuel = false;
  };

  const logs: string[] = [];
  let logTick = 0;
  const log = vm.newFunction('__slopLog', (text) => {
    if (logs.length < LOG_LINES) logs.push(`${logTick}: ${vm.getString(text).slice(0, 300)}`);
  });
  vm.setProp(vm.global, '__slopLog', log);
  log.dispose();
  vm.evalCode(CONSOLE_JS, 'slop-console.js').dispose();

  // 1. Load the in-VM shim
  resetFuel(opts.initFuel ?? DEFAULT_INIT_FUEL);
  const shimRes = vm.evalCode(SANDBOX_SHIM_JS, 'slop-shim.js');
  if (shimRes.error) {
    const dumped = vm.dump(shimRes.error);
    shimRes.error.dispose();
    faultsUsed++;
    loadFaults.push(classifyFault(dumped, 0, 'init', hitFuel, faultsUsed, maxFaults));
  } else {
    shimRes.value.dispose();
  }

  // 2. Evaluate user bot module inside a CommonJS wrapper (`exports.default` -> `__slopRegisterBot`)
  if (!loadFaults.length) {
    resetFuel(opts.initFuel ?? DEFAULT_INIT_FUEL);
    const wrapped = `
      (function () {
        var exports = {};
        var module = { exports: exports };
        function require(name) {
          if (name === '@slopwar/api') return { defineBot: globalThis.defineBot };
          throw new Error('SW6005: require(' + JSON.stringify(name) + ') is forbidden in sandboxed bots');
        }
        ${opts.jsCode}
        var bot = (module.exports && module.exports.default) || exports.default || module.exports;
        globalThis.__slopRegisterBot(bot);
      })();
    `;
    const botRes = vm.evalCode(wrapped, `${opts.id}.js`);
    if (botRes.error) {
      const dumped = vm.dump(botRes.error);
      botRes.error.dispose();
      faultsUsed++;
      loadFaults.push(classifyFault(dumped, 0, 'init', hitFuel, faultsUsed, maxFaults));
    } else {
      botRes.value.dispose();
      initOk = true;
    }
  }

  return {
    id: opts.id,
    name: opts.name,
    hash: opts.hash ?? hashContent(opts.jsCode),
    logs,

    init(data: BotStaticInit): BotFault[] {
      if (disposed) return [];
      if (!initOk) return [...loadFaults];
      resetFuel(opts.initFuel ?? DEFAULT_INIT_FUEL);
      const fn = vm.getProp(vm.global, '__slopInit');
      const arg = vm.newString(JSON.stringify(data));
      const res = vm.callFunction(fn, vm.undefined, arg);
      arg.dispose();
      fn.dispose();
      if (res.error) {
        const dumped = vm.dump(res.error);
        res.error.dispose();
        faultsUsed++;
        initOk = false;
        return [classifyFault(dumped, 0, 'init', hitFuel, faultsUsed, maxFaults)];
      }
      res.value.dispose();
      return [];
    },

    step(snapshot: BotStepSnapshot): BotStepOutput {
      if (disposed || !initOk) {
        if (faultsUsed >= maxFaults) return { commands: [], faults: [], forfeited: true };
        return { commands: [], faults: [] };
      }
      if (faultsUsed >= maxFaults) {
        return { commands: [], faults: [], forfeited: true };
      }
      resetFuel(stepFuel);
      logTick = snapshot.tick;
      const fn = vm.getProp(vm.global, '__slopStep');
      const arg = vm.newString(JSON.stringify(snapshot));
      const res = vm.callFunction(fn, vm.undefined, arg);
      arg.dispose();
      fn.dispose();
      if (res.error) {
        const dumped = vm.dump(res.error);
        res.error.dispose();
        faultsUsed++;
        const faults: BotFault[] = [classifyFault(dumped, snapshot.tick, 'step', hitFuel, faultsUsed, maxFaults)];
        const forfeited = faultsUsed >= maxFaults;
        if (forfeited) {
          faults.push({
            code: 'SW7005',
            tick: snapshot.tick,
            message: `Bot '${opts.id}' reached ${maxFaults} faults and forfeited the match.`,
            faultsUsed,
            faultsMax: maxFaults,
          });
        }
        return { commands: [], faults, forfeited };
      }
      const raw = vm.getString(res.value);
      res.value.dispose();
      try {
        const cmds = JSON.parse(raw) as BotWireCommand[];
        return { commands: Array.isArray(cmds) ? cmds : [], faults: [] };
      } catch (e) {
        faultsUsed++;
        return {
          commands: [],
          faults: [classifyFault(e, snapshot.tick, 'step', false, faultsUsed, maxFaults)],
          forfeited: faultsUsed >= maxFaults,
        };
      }
    },

    dispose(): void {
      if (disposed) return;
      disposed = true;
      vm.dispose();
      runtime.dispose();
    },
  };
}
