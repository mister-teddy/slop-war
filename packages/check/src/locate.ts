// Map an issue (definition object + path inside it) to a file position, by finding the
// define-helper call recorded at runtime and walking the object literal in the source.

import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { sourceOf } from '@slopwars/api';
import type { Issue, Path } from './issues.ts';

const cache = new Map<string, ts.SourceFile>();

function parse(file: string): ts.SourceFile | undefined {
  if (!cache.has(file)) {
    try {
      cache.set(file, ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true));
    } catch {
      return undefined;
    }
  }
  return cache.get(file);
}

/** The object literal passed to the define call at `line`. */
function definitionLiteral(sf: ts.SourceFile, line: number): ts.ObjectLiteralExpression | undefined {
  let found: ts.ObjectLiteralExpression | undefined;
  const visit = (node: ts.Node): void => {
    if (found) return;
    if (ts.isCallExpression(node)) {
      const callLine = sf.getLineAndCharacterOfPosition(node.expression.getEnd()).line + 1;
      const arg = node.arguments[0];
      if (callLine === line && arg && ts.isObjectLiteralExpression(arg)) {
        found = arg;
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}

function propName(p: ts.ObjectLiteralElementLike): string | undefined {
  const n = p.name;
  if (!n) return undefined;
  if (ts.isIdentifier(n) || ts.isStringLiteral(n) || ts.isNumericLiteral(n)) return n.text;
  return undefined;
}

/** Step into a property or array element; follows helper calls like area(2, 'enemies', damage(5)). */
function step(node: ts.Node, key: string | number): ts.Node | undefined {
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) {
    return step(node.expression, key);
  }
  if (ts.isObjectLiteralExpression(node) && typeof key === 'string') {
    for (const p of node.properties) {
      if (propName(p) !== key) continue;
      if (ts.isPropertyAssignment(p)) return p.initializer;
      return p;
    }
    return undefined;
  }
  if (ts.isArrayLiteralExpression(node) && typeof key === 'number') return node.elements[key];
  return undefined;
}

export function locate(issue: Issue): void {
  const src = issue.owner ? sourceOf(issue.owner) : undefined;
  if (!src) return;
  issue.file = src.file;
  issue.line = src.line;
  issue.column = src.column;
  const sf = parse(src.file);
  if (!sf) return;
  let node: ts.Node | undefined = definitionLiteral(sf, src.line);
  if (!node) return;
  let best: ts.Node = node;
  let label: ts.Node | undefined;
  for (const key of issue.path ?? []) {
    node = step(node, key);
    if (!node) break;
    // Underline "hp: 900" rather than just "900" for the last property.
    label = ts.isPropertyAssignment(node.parent) && node.parent.initializer === node ? node.parent : node;
    best = node;
  }
  const target = label ?? best;
  const start = target.getStart(sf);
  const pos = sf.getLineAndCharacterOfPosition(start);
  issue.line = pos.line + 1;
  issue.column = pos.character + 1;
  const text = target.getText(sf);
  issue.length = Math.max(1, text.includes('\n') ? text.indexOf('\n') : text.length);
}

export function sourceLine(file: string, line: number): string | undefined {
  return parse(file)?.text.split('\n')[line - 1];
}

/** Re-export for walking: path utilities live here so rules stay simple. */
export type { Path };
