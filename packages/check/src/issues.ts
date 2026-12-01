import { sourceOf } from '@slopwars/api';

export type Severity = 'error' | 'warning' | 'info';
export type Path = (string | number)[];

export interface Issue {
  /** SWxxxx for Slop Wars checks, TSxxxx for TypeScript. */
  code: string;
  severity: Severity;
  message: string;
  /** Concrete suggestion. Every error should have one. */
  fix?: string;
  /** Resolved location (filled in by locate()). */
  file?: string;
  line?: number;
  column?: number;
  /** Length of the span to underline. */
  length?: number;
  /** Where the problem is: the definition object it belongs to, and the path inside it. */
  owner?: object;
  path?: Path;
}

export class Issues {
  readonly list: Issue[] = [];

  add(code: string, severity: Severity, owner: object | undefined, path: Path, message: string, fix?: string): void {
    const issue: Issue = { code, severity, message, path };
    if (owner) issue.owner = owner;
    if (fix) issue.fix = fix;
    this.list.push(issue);
  }
  error(code: string, owner: object | undefined, path: Path, message: string, fix?: string): void {
    this.add(code, 'error', owner, path, message, fix);
  }
  warn(code: string, owner: object | undefined, path: Path, message: string, fix?: string): void {
    this.add(code, 'warning', owner, path, message, fix);
  }
  info(code: string, owner: object | undefined, path: Path, message: string): void {
    this.add(code, 'info', owner, path, message);
  }
  get errors(): number {
    return this.list.filter((i) => i.severity === 'error').length;
  }
}

/** Closest candidate by edit distance, for "did you mean". */
export function didYouMean(word: string, candidates: Iterable<string>): string | undefined {
  let best: string | undefined;
  let bestD = Infinity;
  for (const c of candidates) {
    const d = editDistance(word.toLowerCase(), c.toLowerCase());
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best !== undefined && bestD <= Math.max(2, Math.floor(word.length / 3)) ? best : undefined;
}

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0]![j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i]![j] = Math.min(dp[i - 1]![j]! + 1, dp[i]![j - 1]! + 1, dp[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length]![b.length]!;
}

/** "Did you mean 'x'? Known: a, b, c." */
export function suggest(word: string, known: string[], noun: string): string {
  const dym = didYouMean(word, known);
  const list = known.length ? `${noun}: ${known.join(', ')}.` : `There are no ${noun}.`;
  return dym ? `Did you mean '${dym}'? ${list}` : list;
}

export { sourceOf };
