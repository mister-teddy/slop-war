// Declarations of a TypeScript API file (interfaces, type aliases, functions) with their JSDoc,
// read straight from the source text so the bot Spec matches @slopwar/api's bot.ts. Browser-safe.

export interface ApiMember {
  key: string;
  optional: boolean;
  /** `number`, or a method signature like `(target: number | EntityRef): void`. */
  type: string;
  doc?: string;
}

export interface ApiDecl {
  name: string;
  doc?: string;
  /** Named types it extends or intersects. */
  bases: string[];
  members: ApiMember[];
  /** Object variants of a union like BotEvent. */
  variants: { doc?: string; members: ApiMember[] }[];
  /** Type text when it is neither an object nor a union of objects (`'idle' | 'move'`, a function signature). */
  alias?: string;
}

interface Item {
  text: string;
  doc?: string;
}

const cleanDoc = (c: string) =>
  c
    .replace(/^\/\*\*|\*\/$/g, '')
    .split('\n')
    .map((l) => l.trim().replace(/^\*\s?/, ''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Race-typed generics read as the race-agnostic shape: `IsGenericRace<R> extends true ? string : X` is `string`. */
const cleanType = (t: string) =>
  t
    .replace(/IsGenericRace<R> extends true \? ([^:]+?) : [^,)]+/g, '$1')
    .replace(/<R(?: = RaceDef)?>/g, '')
    .replace(/\breadonly /g, '')
    .replace(/\s+/g, ' ')
    .replace(/^\|\s*/, '')
    .replace(/\(\s+/g, '(')
    .replace(/,\s*\)/g, ')')
    .replace(/;\s*\}/g, ' }')
    .trim();

/** Split `text` at depth-0 separators, skipping strings and comments; a `/** *\/` doc attaches to the next item. */
function splitTop(text: string, seps: string): Item[] {
  const items: Item[] = [];
  let cur = '';
  let doc: string | undefined;
  let pending: string | undefined;
  let depth = 0;
  const flush = () => {
    if (cur.trim()) items.push({ text: cur.trim(), doc });
    cur = '';
    doc = undefined;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i) + 2;
      if (depth === 0 && text[i + 2] === '*') pending = cleanDoc(text.slice(i, end));
      else cur += text.slice(i, end);
      i = end - 1;
      continue;
    }
    if (c === '/' && text[i + 1] === '/') {
      const end = text.indexOf('\n', i);
      i = (end < 0 ? text.length : end) - 1;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      const end = text.indexOf(c, i + 1);
      cur += text.slice(i, end + 1);
      i = end;
      continue;
    }
    if (depth === 0 && seps.includes(c)) {
      flush();
      continue;
    }
    if ('({['.includes(c)) depth++;
    if (')}]'.includes(c)) depth--;
    if (!cur.trim() && c.trim()) {
      doc = pending;
      pending = undefined;
    }
    cur += c;
  }
  flush();
  return items;
}

/** Index of the last character of the string or comment starting at `i`, or -1. */
function skipAt(text: string, i: number): number {
  const c = text[i];
  if (c === '/' && text[i + 1] === '*') return text.indexOf('*/', i) + 1;
  if (c === '/' && text[i + 1] === '/') {
    const end = text.indexOf('\n', i);
    return (end < 0 ? text.length : end) - 1;
  }
  if (c === "'" || c === '"' || c === '`') return text.indexOf(c, i + 1);
  return -1;
}

/** Index just past the bracket that closes the one at `open`. */
function closeOf(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const c = text[i]!;
    const skip = skipAt(text, i);
    if (skip >= 0) i = skip;
    else if ('({['.includes(c)) depth++;
    else if (')}]'.includes(c) && --depth === 0) return i + 1;
  }
  return text.length;
}

function member({ text, doc }: Item): ApiMember | null {
  const m = /^(?:readonly\s+)?(\w+)(\??)\s*([:<(])([\s\S]*)$/.exec(text);
  if (!m) return null;
  const type = m[3] === ':' ? m[4]! : m[3]! + m[4]!;
  return { key: m[1]!, optional: m[2] === '?', type: cleanType(type), doc };
}

const membersOf = (body: string) =>
  splitTop(body.slice(1, -1), ';\n')
    .map(member)
    .filter((m) => m !== null);

/** The race-agnostic branch of a conditional type, or the type itself. */
function genericBranch(t: string): string {
  const parts = splitTop(t, '?');
  if (parts.length < 2) return t;
  return splitTop(t.slice(t.indexOf(parts[1]!.text)), ':')[0]!.text;
}

export function parseApi(src: string): Map<string, ApiDecl> {
  const decls = new Map<string, ApiDecl>();
  const head = /^(?:\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\n)?(?:export )?(interface|type|function) (\w+)/gm;
  for (let m; (m = head.exec(src)); ) {
    const [, rawDoc, kind, name] = m;
    const decl: ApiDecl = { name: name!, doc: rawDoc ? cleanDoc(rawDoc) : undefined, bases: [], members: [], variants: [] };
    let at = head.lastIndex;
    if (src[at] === '<') at = closeOfAngle(src, at);
    if (kind === 'interface') {
      const open = src.indexOf('{', at);
      decl.bases = [...src.slice(at, open).replace(/^\s*extends/, '').matchAll(/\b([A-Z]\w*)(?:<[^>]*>)?/g)].map((b) => b[1]!);
      decl.members = membersOf(src.slice(open, closeOf(src, open)));
    } else if (kind === 'function') {
      const end = src.indexOf('{', closeOf(src, src.indexOf('(', at)));
      decl.alias = cleanType(src.slice(at, end)).replace(/<R = RaceDef>|<R>/g, '');
    } else {
      const eq = src.indexOf('=', at) + 1;
      const end = splitTopEnd(src, eq);
      const body = genericBranch(src.slice(eq, end).trim());
      const union = splitTop(body, '|');
      if (union.length > 1 && union.every((u) => u.text.startsWith('{'))) {
        decl.variants = union.map((u) => ({ doc: u.doc, members: membersOf(u.text) }));
      } else {
        const parts = splitTop(body, '&').map((p) => p.text);
        if (parts.length > 1 || parts[0]?.startsWith('{')) {
          for (const p of parts) {
            if (p.startsWith('{')) decl.members.push(...membersOf(p));
            else decl.bases.push(p.replace(/<.*$/, ''));
          }
        } else decl.alias = cleanType(body);
      }
    }
    decls.set(decl.name, decl);
  }
  return decls;
}

function closeOfAngle(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '<') depth++;
    else if (text[i] === '>' && text[i - 1] !== '=' && --depth === 0) return i + 1;
  }
  return text.length;
}

/** End of a `type X = ...;` statement: the first `;` outside brackets. */
function splitTopEnd(text: string, from: number): number {
  let depth = 0;
  for (let i = from; i < text.length; i++) {
    const c = text[i]!;
    const skip = skipAt(text, i);
    if (skip >= 0) i = skip;
    else if ('({['.includes(c)) depth++;
    else if (')}]'.includes(c)) depth--;
    else if (c === ';' && depth === 0) return i;
  }
  return text.length;
}
