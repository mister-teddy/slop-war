// Node-side TypeScript transpiler and file loader for QuickJS sandboxed bots.

import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import ts from 'typescript';
import { hashContent, type BotDriver } from '@slopwar/engine';
import { createQuickJsBotDriver, type QuickJsBotOptions } from './runtime.ts';

/** Transpile a TypeScript bot source string into CommonJS ES2020 ready for QuickJS WASM. */
export function transpileBotSource(tsSource: string, fileName = 'bot.ts'): string {
  const out = ts.transpileModule(tsSource, {
    fileName,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      strict: false,
      esModuleInterop: true,
      removeComments: false,
    },
  });
  return out.outputText;
}

/** Extract `id`, `name`, `race` metadata hints from a bot source string without running it unsafely. */
export function sniffBotMeta(source: string, fallbackId: string): { id: string; name: string; race?: string } {
  const idMatch = /\bid\s*:\s*['"`]([a-z0-9-]+)['"`]/.exec(source);
  const nameMatch = /\bname\s*:\s*['"`]([^'"`]+)['"`]/.exec(source);
  const raceMatch = /\brace\s*:\s*['"`]([a-z0-9-]+)['"`]/.exec(source);
  return {
    id: idMatch?.[1] ?? fallbackId,
    name: nameMatch?.[1] ?? fallbackId,
    ...(raceMatch?.[1] ? { race: raceMatch[1] } : {}),
  };
}

/** Load, transpile, and instantiate a TypeScript (or JS) bot file inside QuickJS WASM. */
export async function loadQuickJsBotFile(
  filePath: string,
  extra: Partial<Omit<QuickJsBotOptions, 'id' | 'name' | 'jsCode'>> = {},
): Promise<{ driver: BotDriver; meta: { id: string; name: string; race?: string }; hash: string }> {
  const full = resolve(filePath);
  const raw = readFileSync(full, 'utf8');
  const fallback = basename(full).replace(/\.(ts|js|mjs)$/, '');
  const meta = sniffBotMeta(raw, fallback);
  const jsCode = full.endsWith('.ts') ? transpileBotSource(raw, basename(full)) : raw;
  const hash = hashContent(raw);
  const driver = await createQuickJsBotDriver({
    id: meta.id,
    name: meta.name,
    jsCode,
    hash,
    ...extra,
  });
  return { driver, meta, hash };
}
