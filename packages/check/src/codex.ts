// The codex: what every field of a unit, building, research or race accepts, read from the
// checker's own schema (types, ranges, choices, required) plus the JSDoc in @slopwar/api's
// types.ts (meaning). Browser-safe: the caller passes the types.ts source text.

import { ABILITY, AURA, BUILDING, DRAWING, EFFECT, MODE, PICTURE, RACE, REF_NOUN, RESEARCH, SOUNDS, SPRITE, STATUS, UNIT, WEAPON, variantOf, type Obj, type Spec } from './schema.ts';

/** Interface name -> field (or Effect kind) -> doc text. */
export type Docs = Record<string, Record<string, string>>;

export interface FieldInfo {
  key: string;
  spec: Spec;
  required: boolean;
  type: string;
  doc?: string;
}

/** Parse the JSDoc of every interface field (its own and those it extends), and of each `kind` of a union like Effect. */
export function parseDocs(src: string): Docs {
  const docs: Docs = {};
  const parents: Record<string, string[]> = {};
  let owner: string | null = null;
  let pending: string[] | null = null;
  let last: string | null = null;
  const put = (key: string) => {
    if (owner && last) (docs[owner] ??= {})[key] = last;
    last = null;
  };
  for (const raw of src.split('\n')) {
    const line = raw.trim();
    const head = /^(?:export )?(?:interface|type) (\w+)(?:<.*?>)?(?: extends ([\w, ]+))?/.exec(raw);
    if (head) {
      owner = head[1]!;
      if (head[2]) parents[owner] = head[2].split(',').map((p) => p.trim());
      last = null;
      continue;
    }
    if (pending) {
      const end = line.includes('*/');
      pending.push(line.replace(/\*\/.*$/, '').replace(/^\*\s?/, ''));
      if (end) {
        last = pending.join(' ').replace(/\s+/g, ' ').trim();
        pending = null;
      }
      continue;
    }
    if (line.startsWith('/**')) {
      const body = line.slice(3);
      if (body.includes('*/')) last = body.replace(/\*\/.*$/, '').trim();
      else pending = [body.trim()];
      continue;
    }
    const field = /^ {2}(\w+)\??:/.exec(raw);
    if (field) put(field[1]!);
    const variant = /^ {2}\| \(?(?:\w+ & )?\{ (?:kind|shape): '(\w+)'/.exec(raw);
    if (variant) put(variant[1]!);
    if (raw.startsWith('}')) owner = null;
  }
  const inherit = (name: string): Record<string, string> =>
    (docs[name] = Object.assign({}, ...(parents[name] ?? []).map(inherit), docs[name]));
  for (const name of Object.keys(parents)) inherit(name);
  return docs;
}

export const resolve = (s: Spec): Spec => (s.t === 'lazy' ? resolve(s.get()) : s);

/** The object a spec describes: a tagged spec needs its tag value to pick the variant. */
export function objectOf(spec: Spec, tag?: unknown): Obj | null {
  const s = resolve(spec);
  if (s.t === 'object') return s;
  if (s.t === 'tagged') return variantOf(s, { [s.tag]: tag }) ?? null;
  return null;
}

/** The spec one step down: a field, an array item or a record member. */
export function step(spec: Spec, key: string | number, tag?: unknown): Spec | undefined {
  const s = resolve(spec);
  switch (s.t) {
    case 'array':
      return s.of;
    case 'tuple':
      return s.of[Number(key)];
    case 'record':
      return s.of;
    case 'numOrPair':
      return { t: 'number', min: s.min, max: s.max };
    default:
      if (s.t === 'tagged' && key === s.tag) return { t: 'enum', values: Object.keys(s.variants) };
      return objectOf(s, tag)?.fields[String(key)]?.spec;
  }
}

const fmt = (n: number) => String(+n.toFixed(3));

/** Short type: `number 1..500`, `'ground' | 'air'`, `Weapon[] (max 3)`, `{ [id]: Ability }`. */
export function typeLabel(spec: Spec, depth = 0): string {
  const s = resolve(spec);
  switch (s.t) {
    case 'number':
      return `${s.int ? 'whole number' : 'number'}${s.min !== undefined && s.max !== undefined ? ` ${fmt(s.min)}..${fmt(s.max)}` : ''}`;
    case 'string':
      return 'string';
    case 'ref':
      return `${REF_NOUN[s.to]} id`;
    case 'boolean':
      return 'boolean';
    case 'enum':
      return s.values.map((v) => `'${v}'`).join(' | ');
    case 'array': {
      const lim = s.max !== undefined ? ` (${s.min ? `${s.min}..` : 'max '}${s.max})` : '';
      const item = typeLabel(s.of, depth + 1);
      return `${item.includes(' | ') ? `(${item})` : item}[]${lim}`;
    }
    case 'tuple':
      return `[${s.of.map((x) => typeLabel(x, depth + 1)).join(', ')}]`;
    case 'record':
      return `{ [id]: ${typeLabel(s.of, depth + 1)} }`;
    case 'numOrPair':
      return `number ${fmt(s.min)}..${fmt(s.max)} or [start, end]`;
    case 'paint':
      return "'#rrggbb' | 'team' | 'team-dark' | 'team-light' | gradient";
    case 'tagged':
      return s.name ?? `{ ${s.tag}: ... }`;
    case 'object':
      if (s.name) return s.name;
      if (depth > 1) return '{ ... }';
      return `{ ${Object.entries(s.fields).map(([k, f]) => `${k}${f.required ? '' : '?'}: ${typeLabel(f.spec, depth + 1)}`).join('; ')} }`;
    case 'lazy':
      return typeLabel(s.get(), depth);
    default:
      return s satisfies never;
  }
}

export function fieldsOf(spec: Spec, docs: Docs, tag?: unknown): FieldInfo[] {
  const o = objectOf(spec, tag);
  if (!o) return [];
  return Object.entries(o.fields).map(([key, f]) => ({ key, spec: f.spec, required: !!f.required, type: typeLabel(f.spec), doc: (o.name && docs[o.name]?.[key]) || undefined }));
}

/** Type and doc of the field at `path` inside `value` (which picks Effect kinds and Shapes). */
export function infoAt(root: Spec, path: (string | number)[], value: unknown, docs: Docs): { spec: Spec; type: string; doc?: string } | undefined {
  let spec: Spec | undefined = root;
  let doc: string | undefined;
  let v = value as Record<string | number, unknown> | undefined;
  for (const k of path) {
    if (!spec) return undefined;
    const s = resolve(spec);
    const tag = s.t === 'tagged' ? v?.[s.tag] : undefined;
    const o = objectOf(s, tag);
    doc = (o?.name && docs[o.name]?.[k]) || undefined;
    spec = step(s, k, tag);
    v = v && typeof v === 'object' ? (v[k] as typeof v) : undefined;
  }
  return spec && { spec, type: typeLabel(spec), doc };
}

/** Doc for one choice of a tagged spec (an Effect kind, a Shape), else the doc of its tag field (a Sprite view). */
export function variantDoc(spec: Spec, value: string, docs: Docs): string | undefined {
  const s = resolve(spec);
  if (s.t !== 'tagged') return undefined;
  const own = s.variants[value]?.name;
  return (s.name && docs[s.name]?.[value]) || (own && docs[own]?.[s.tag]) || undefined;
}

/** A valid starting value, for adding an optional field. */
export function defaultFor(spec: Spec): unknown {
  const s = resolve(spec);
  switch (s.t) {
    case 'number':
      return s.min !== undefined && s.max !== undefined ? (s.min > 0 ? s.min : Math.min(1, s.max)) : 0;
    case 'string':
      return 'new';
    case 'ref':
      return '';
    case 'boolean':
      return true;
    case 'enum':
      return s.values[0];
    case 'array':
      return Array.from({ length: s.min ?? 0 }, () => defaultFor(s.of));
    case 'tuple':
      return s.of.map(defaultFor);
    case 'record':
      return {};
    case 'numOrPair':
      return s.min;
    case 'paint':
      return 'team';
    case 'tagged': {
      const [tag, o] = Object.entries(s.variants)[0]!;
      return { ...(defaultFor(o) as object), [s.tag]: tag };
    }
    case 'object':
      return Object.fromEntries(Object.entries(s.fields).filter(([, f]) => f.required).map(([k, f]) => [k, defaultFor(f.spec)]));
    case 'lazy':
      return defaultFor(s.get());
    default:
      return s satisfies never;
  }
}

/** Every kind of content, by the name the codex shows it under. */
export const CODEX: { title: string; spec: Spec }[] = [
  { title: 'Unit', spec: UNIT },
  { title: 'Weapon', spec: WEAPON },
  { title: 'Ability', spec: ABILITY },
  { title: 'Effect', spec: EFFECT },
  { title: 'Status', spec: STATUS },
  { title: 'Aura', spec: AURA },
  { title: 'Mode', spec: MODE },
  { title: 'Sprite', spec: SPRITE },
  { title: 'Drawing', spec: DRAWING },
  { title: 'Picture', spec: PICTURE },
  { title: 'Sounds', spec: SOUNDS },
  { title: 'Building', spec: BUILDING },
  { title: 'Research', spec: RESEARCH },
  { title: 'Race', spec: RACE },
];

/** The whole codex as plain text: one line per field, `*` = required. */
export function describeApi(docs: Docs, only?: string): string {
  const out: string[] = ['Units of measure: distances in tiles, speeds in tiles/s, times in seconds, percentages 0..1. Costs are computed, never written.', ''];
  const line = (f: FieldInfo) => `  ${f.key}${f.required ? '*' : ''}: ${f.type}${f.doc ? `. ${f.doc}` : ''}`;
  for (const { title, spec } of CODEX) {
    if (only && only.toLowerCase() !== title.toLowerCase()) continue;
    const s = resolve(spec);
    if (s.t === 'tagged') {
      out.push(`${title}: pick one by '${s.tag}'`);
      for (const [v, o] of Object.entries(s.variants)) {
        const doc = variantDoc(s, v, docs);
        out.push(`  ${s.tag}: '${v}'${v === s.default ? ' (default)' : ''}${doc ? `. ${doc}` : ''}`);
        for (const f of fieldsOf(o, docs)) if (f.key !== s.tag) out.push(`  ${line(f)}`);
      }
    } else {
      out.push(`${title}`);
      for (const f of fieldsOf(s, docs)) out.push(line(f));
    }
    out.push('');
  }
  return out.join('\n').trim();
}
