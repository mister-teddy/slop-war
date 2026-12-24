// What the bot sandbox forbids, read from the syntax tree alone, so `slop check` and the Editor's
// language worker report the same problems (SW6003, SW6004, SW6005, SW6008).

import ts from 'typescript';
import { brainVersion } from '@slopwar/api';
import type { Issue } from './issues.ts';

const BANNED_NONDET_GLOBALS = new Set(['Date', 'performance', 'Intl', 'crypto', 'FinalizationRegistry', 'WeakRef']);
const BANNED_HOST_GLOBALS = new Set([
  'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'eval', 'Function',
  'setTimeout', 'setInterval', 'setImmediate', 'clearTimeout', 'clearInterval', 'clearImmediate',
  'queueMicrotask', 'process', 'require', 'Buffer', 'window', 'document', 'navigator',
  'localStorage', 'sessionStorage', 'indexedDB', 'Worker', 'SharedArrayBuffer', 'Atomics',
  'Deno', 'Bun', 'global', 'globalThis',
]);
/** Globals a bot can't use. */
export const isBannedGlobal = (name: string): boolean => BANNED_NONDET_GLOBALS.has(name) || BANNED_HOST_GLOBALS.has(name);
const BANNED_MATH_PROPS = new Set(['random']);

function locOf(sf: ts.SourceFile, node: ts.Node) {
  const pos = sf.getLineAndCharacterOfPosition(node.getStart(sf));
  return {
    file: sf.fileName,
    line: pos.line + 1,
    column: pos.character + 1,
    length: Math.max(1, node.getEnd() - node.getStart(sf)),
  };
}

function isPropertyAccessTarget(node: ts.Identifier): boolean {
  const parent = node.parent;
  if (!parent) return false;
  if (ts.isPropertyAccessExpression(parent) && parent.name === node) return true;
  if (ts.isPropertyAssignment(parent) && parent.name === node) return true;
  if (ts.isMethodDeclaration(parent) && parent.name === node) return true;
  if (ts.isPropertySignature(parent) && parent.name === node) return true;
  if (ts.isParameter(parent) && parent.name === node) return true;
  if (ts.isVariableDeclaration(parent) && parent.name === node) return true;
  if (ts.isFunctionDeclaration(parent) && parent.name === node) return true;
  if (ts.isInterfaceDeclaration(parent) && parent.name === node) return true;
  if (ts.isTypeAliasDeclaration(parent) && parent.name === node) return true;
  if (ts.isImportSpecifier(parent) || ts.isImportClause(parent) || ts.isNamespaceImport(parent)) return true;
  if (ts.isTypeReferenceNode(parent)) return true;
  return false;
}

/** Report every import, global and prototype the sandbox refuses. */
export function checkBotAst(sf: ts.SourceFile, issues: Issue[]): void {
  const visit = (node: ts.Node): void => {
    // 1. Check imports: only @slopwar/api, a brain version, relative './', or `import type` allowed
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const spec = node.moduleSpecifier.text;
      const isTypeOnly = !!node.importClause?.isTypeOnly;
      const allowed =
        isTypeOnly ||
        spec === '@slopwar/api' ||
        !!brainVersion(spec) ||
        spec.startsWith('./') ||
        spec.startsWith('../');
      if (!allowed) {
        issues.push({
          code: 'SW6005',
          severity: 'error',
          ...locOf(sf, node.moduleSpecifier),
          message: `Bot imports disallowed module '${spec}'.`,
          fix: `Only '@slopwar/api', '@slopwar/ai/v1', local './' and '../' files, and 'import type ...' race type imports are allowed in sandboxed bots.`,
        });
      }
    }

    // 2. Dynamic import()
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      issues.push({
        code: 'SW6004',
        severity: 'error',
        ...locOf(sf, node),
        message: `Dynamic import() is not allowed in sandboxed bots.`,
        fix: `Remove dynamic import(); keep bot logic self-contained and deterministic.`,
      });
    }

    // 3. Math.random
    if (
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'Math' &&
      BANNED_MATH_PROPS.has(node.name.text)
    ) {
      issues.push({
        code: 'SW6003',
        severity: 'error',
        ...locOf(sf, node),
        message: `Math.${node.name.text} is non-deterministic and forbidden in bots.`,
        fix: `Use ctx.rng.next(), ctx.rng.int(min, max), or ctx.rng.pick(items) instead.`,
      });
    }

    // 4. Prototype tampering (Object.prototype / Array.prototype / String.prototype)
    if (
      ts.isPropertyAccessExpression(node) &&
      node.name.text === 'prototype' &&
      ts.isIdentifier(node.expression) &&
      ['Object', 'Array', 'String', 'Number', 'Function', 'Map', 'Set'].includes(node.expression.text)
    ) {
      issues.push({
        code: 'SW6008',
        severity: 'error',
        ...locOf(sf, node),
        message: `Touching built-in '${node.expression.text}.prototype' is forbidden in bots.`,
        fix: `Keep state in local variables or ctx.memory instead of modifying built-in prototypes.`,
      });
    }

    // 5. Banned globals
    if (ts.isIdentifier(node) && !isPropertyAccessTarget(node)) {
      const name = node.text;
      if (BANNED_NONDET_GLOBALS.has(name)) {
        issues.push({
          code: 'SW6003',
          severity: 'error',
          ...locOf(sf, node),
          message: `'${name}' is non-deterministic and forbidden in bots.`,
          fix: `Use ctx.tick / ctx.time for clocks and ctx.rng for randomness.`,
        });
      } else if (BANNED_HOST_GLOBALS.has(name)) {
        issues.push({
          code: 'SW6004',
          severity: 'error',
          ...locOf(sf, node),
          message: `'${name}' is unavailable in the deterministic bot sandbox.`,
          fix: `Remove '${name}'; bots communicate only through ctx observation and actions.`,
        });
      }
    }

    ts.forEachChild(node, visit);
  };
  visit(sf);
}
