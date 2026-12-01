// Output in the TypeScript compiler's style, so editors, CI and LLMs already know how to read it:
//
//   races/x/units/chonk.ts:14:5 - error SW3007: <message>
//     14 |     hp: 900,
//        |     ^^^^^^^
//     Fix: <suggestion>

import { relative } from 'node:path';
import { sourceLine } from './locate.ts';
import type { Issue } from './issues.ts';

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code: number, s: string): string => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);
const sevColor = { error: 31, warning: 33, info: 36 } as const;

export function formatIssue(i: Issue, cwd = process.cwd()): string {
  const where = i.file ? `${c(36, relative(cwd, i.file))}:${c(33, String(i.line ?? 1))}:${c(33, String(i.column ?? 1))} - ` : '';
  const head = `${where}${c(sevColor[i.severity], i.severity)} ${c(90, i.code)}: ${i.message}`;
  const lines = [head];
  if (i.file && i.line) {
    const text = sourceLine(i.file, i.line);
    if (text !== undefined) {
      const n = String(i.line);
      const gutter = ' '.repeat(n.length);
      lines.push(`  ${c(90, n)} | ${text}`);
      const col = Math.max(1, i.column ?? 1);
      const len = Math.max(1, Math.min(i.length ?? 1, text.length - col + 1));
      lines.push(`  ${gutter} | ${' '.repeat(col - 1)}${c(sevColor[i.severity], '^'.repeat(len))}`);
    }
  }
  if (i.fix) lines.push(`  ${c(32, 'Fix:')} ${i.fix}`);
  return lines.join('\n');
}

export function summary(issues: Issue[]): string {
  const n = (s: Issue['severity']) => issues.filter((i) => i.severity === s).length;
  const files = new Set(issues.filter((i) => i.severity !== 'info').map((i) => i.file)).size;
  const e = n('error');
  const w = n('warning');
  if (!e && !w) return c(32, 'No problems found.');
  return `Found ${e} error${e === 1 ? '' : 's'} and ${w} warning${w === 1 ? '' : 's'} in ${files} file${files === 1 ? '' : 's'}.`;
}
