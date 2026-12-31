// Editor: edit any unit or part of a race as code, checked and priced live by the real
// @slopwar/check rules. A coding agent can pair over MCP (127.0.0.1 bridge) and edit here too:
// its cursor goes to what a player would click, and the player can pause it.

import { type BotCatalogEntry, type BuildingDef, type RaceDef, type Sprite as Art, type UnitDef } from '@slopwar/api';
import { SLUG_RE, composeRaceWithUnit } from '@slopwar/check/compose.ts';
import { Issues } from '@slopwar/check/issues.ts';
import { K, priceRace } from '@slopwar/check/pricing.ts';
import { checkRace } from '@slopwar/check/rules.ts';
import { BUILDING, RACE, RESEARCH, UNIT, validate, type Obj, type RefTo, type Spec } from '@slopwar/check/schema.ts';
import { ABILITY_DEFS, RACES, RACE_IDS, baseRaceIds } from '@slopwar/engine/data/index.ts';
import { adaptRace, raceFx, type AdaptedRace } from '@slopwar/engine/data/adapter.ts';
import { entityInfo } from '../components/entity-panel.ts';
import type { RaceId } from '@slopwar/engine/data/types.ts';
import type { ArtRef, EditorFile, EditorIssue, EditorPrice, EditorState, FieldChange, FileKind, FileRef, Json, MatchArgs, ReportArgs, SceneArgs } from '@slopwar/mcp/protocol.ts';
import { artSheet } from '../render/art-sheet.ts';
import { drawIcon } from '../render/sprites.ts';
import { AgentLink, type AgentStatus } from '../net/agent-link.ts';
import { newestRef, ownContent, raceKeyOf } from '../net/content.ts';
import type { CodeEditor, Span } from './code-editor.ts';
import type { Typist } from './code-typing.ts';
import type { App } from './app.ts';
import { openAuthModal } from './auth.ts';
import { createBotMode } from './editor-bot.ts';
import { agentLogo, agentStack } from '../components/agent-logos.ts';
import { emptyField } from '../components/battlefield.ts';
import { cursor } from '../components/cursor.ts';
import { emblemCanvas, emblemSprite } from '../components/emblem.ts';
import { LOOK, codeBar as codeBarOf, edHead, edRow, edSection, fillSide, freeId, resetItems, setTitle, slugOf, tierBadge } from './editor-shell.ts';
import { openCreate } from '../components/create-modal.ts';
import { stageTeam, teamPicker } from '../components/team-picker.ts';
import { renderTechTree } from './techtree.ts';
import { tabs } from '../components/tabs.ts';
import { openMenu } from '../components/context-menu.ts';
import { copyable } from '../components/copyable.ts';
import { entityStage, radiusOf, stageKeyOf, type StageDef, type StageKey } from '../components/entity-stage.ts';
import { dropNew, dropdown, pickFace, type DropItem } from '../components/dropdown.ts';
import { newButton } from '../components/new-button.ts';
import { publishButton } from '../components/publish-button.ts';
import { unitSourceUrl } from './source-link.ts';
import { replayReport } from './test-match.ts';
import { h } from './ui.ts';
import { editorAddress } from './address.ts';
import { pageHead } from '../components/shell.ts';
import { renderSpec } from './spec.ts';
import { renderBotSpec } from './bot-spec.ts';
import { openModal } from '../components/modal.ts';
import { icon } from '../components/icon.ts';
import type { IconId } from '../ui/icons.ts';
import { loader } from '../components/loader.ts';

type Def = UnitDef & Record<string, unknown>;
/** An edited or new unit file: `replaces` names the race's unit it stands in for (none for a new unit). */
interface Draft {
  replaces?: string;
  unit: Def;
}

/** The MCP server, served by the site (packages/mcp/scripts/pack.ts): needs Node, no clone. */
const MCP_PACKAGE = 'https://slop-war.com/mcp.tgz';
const MCP_JSON = `{
  "mcpServers": {
    "slop-war": {
      "command": "npx",
      "args": [
        "-y",
        "${MCP_PACKAGE}"
      ]
    }
  }
}`;
/** How each coding agent adds the MCP server. Agents that read an `mcpServers` JSON file share one tab. */
const MCP_CLIENTS = [
  { id: 'claude', logo: 'claude', label: 'Claude Code', file: null, tip: null, text: `claude mcp add slop-war -- npx -y ${MCP_PACKAGE}` },
  { id: 'codex', logo: 'codex', label: 'Codex', file: null, tip: null, text: `codex mcp add slop-war -- npx -y ${MCP_PACKAGE}` },
  {
    id: 'json',
    logo: 'antigravity',
    label: 'Antigravity / Cursor / JSON',
    file: 'mcp.json',
    tip: 'Cursor: ~/.cursor/mcp.json\nAntigravity: its mcp_config.json\nWindsurf, VS Code and others: their MCP config file\nNeeds Node 22+',
    text: MCP_JSON,
  },
] as const;
type McpClientId = (typeof MCP_CLIENTS)[number]['id'];
const STORE_KEY = 'slopwar.editor.drafts.v2';
const MCP_CLIENT_KEY = 'slopwar.editor.mcpClient';
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const clone = <T>(v: T): T => structuredClone(v);

/** A race's own entries besides units. `race` is its top-level fields (name, mechanics, ...). */
type PartKind = 'race' | 'building' | 'research';
type PartRef = { kind: PartKind; id: string };
/** The open file: a unit, or a race file (its own fields, a building or a research). */
type Open = { kind: 'unit'; id: string } | PartRef;
const raceFile = (r: string): PartRef => ({ kind: 'race', id: r });
type PartDef = Record<string, Json>;
const RACE_FIELDS: Obj = { ...RACE, fields: Object.fromEntries(Object.entries(RACE.fields).filter(([k]) => !['units', 'buildings', 'research'].includes(k))) };
const PART_SPEC: Record<PartKind, Spec> = { race: RACE_FIELDS, building: BUILDING, research: RESEARCH };
const PART_TYPE: Record<PartKind, string> = { race: 'Partial<RaceDef>', building: 'BuildingDef', research: 'ResearchDef' };
const PARTS_KEY = 'slopwar.editor.parts.v1';
const FORKS_KEY = 'slopwar.editor.races.v1';
/** A race of yours started in this browser, and the race it was copied from (for its emblem). */
interface Fork {
  from: string;
  race: RaceDef;
}
// ------------------------------------------------------------------ paths

const splitPath = (path: string): (string | number)[] => path.split('.').filter(Boolean).map((p) => (/^\d+$/.test(p) ? Number(p) : p));
const joinPath = (p: (string | number)[]): string => p.join('.');

function getPath(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const k of splitPath(path)) {
    if (cur === null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string | number, unknown>)[k];
  }
  return cur;
}

/** A copy of `def` with `path` set to `value` (null removes it). */
function setPath<T extends object>(def: T, path: string, value: Json): T {
  const keys = splitPath(path);
  if (!keys.length) throw new Error('Empty path.');
  const out = clone(def);
  let cur = out as Record<string | number, unknown>;
  for (const [i, k] of keys.entries()) {
    if (Array.isArray(cur) && !(Number(k) <= cur.length)) throw new Error(`'${joinPath(keys.slice(0, i))}' has ${cur.length} items, counted from 0: '${k}' is none of them.`);
    if (i === keys.length - 1) {
      if (value !== null) cur[k] = value;
      else if (Array.isArray(cur)) cur.splice(Number(k), 1);
      else delete cur[k];
      break;
    }
    if (value === null && (cur[k] ?? null) === null) break;
    const next = (cur[k] ??= typeof keys[i + 1] === 'number' ? [] : {});
    if (typeof next !== 'object') throw new Error(`'${joinPath(keys.slice(0, i + 1))}' is ${JSON.stringify(next)}, not an object.`);
    cur = next as Record<string | number, unknown>;
  }
  return out;
}

const onLine = (text: string, e: Span & { message: string }): string => `Line ${text.slice(0, e.from).split('\n').length}: ${e.message}`;

/** How large an emblem is next to a name. */
const EMBLEM_PX = 12;

// ------------------------------------------------------------------ evaluation (real checks + pricing)

interface RaceEval {
  prices: Map<string, EditorPrice>;
  issues: Map<string, EditorIssue[]>;
}

/** Every nested object of a unit definition, with its path (to place issues reported on it). */
function objectPaths(def: object): Map<object, (string | number)[]> {
  const out = new Map<object, (string | number)[]>();
  const walk = (v: unknown, p: (string | number)[]) => {
    if (!v || typeof v !== 'object' || out.has(v)) return;
    out.set(v, p);
    if (p[0] === 'art' || p[0] === 'sound') return;
    for (const [k, x] of Object.entries(v)) walk(x, [...p, Array.isArray(v) ? Number(k) : k]);
  };
  walk(def, []);
  return out;
}

function evaluateRace(race: RaceDef, edited: Set<string>, parts: { kind: PartKind; id: string }[] = []): RaceEval {
  const issues = new Issues();
  for (const id of edited) {
    const u = race.units[id];
    if (u) validate(u, UNIT, issues, u, [], `unit '${id}'`);
  }
  const { units: _u, buildings: _b, research: _r, ...own } = race;
  validate(own, RACE_FIELDS, issues, race, [], `race '${race.id}'`);
  for (const p of parts) {
    const v = p.kind === 'race' ? null : (p.kind === 'building' ? race.buildings : race.research)[p.id];
    if (v) validate(v, PART_SPEC[p.kind], issues, v, [], `${p.kind} '${p.id}'`);
  }
  try {
    checkRace(race, issues);
  } catch (e) {
    issues.error('SW0000', undefined, [], `Check crashed: ${(e as Error).message}`);
  }
  const owners = new Map<object, { unit: string; path: (string | number)[] }>();
  for (const [id, b] of Object.entries(race.buildings)) for (const [o, p] of objectPaths(b)) owners.set(o, { unit: `@building:${id}`, path: p });
  for (const [id, r] of Object.entries(race.research)) for (const [o, p] of objectPaths(r)) owners.set(o, { unit: `@research:${id}`, path: p });
  owners.set(race, { unit: '@race:', path: [] });
  owners.set(race.mechanics, { unit: '@race:', path: ['mechanics'] });
  for (const [id, u] of Object.entries(race.units)) for (const [o, p] of objectPaths(u)) owners.set(o, { unit: id, path: p });
  const byUnit = new Map<string, EditorIssue[]>();
  for (const i of issues.list) {
    if (i.severity === 'info') continue;
    const o = i.owner ? owners.get(i.owner) : { unit: '@race:', path: [] };
    if (!o) continue;
    const list = byUnit.get(o.unit) ?? [];
    const issue: EditorIssue = { code: i.code, severity: i.severity, message: i.message, path: [...o.path, ...(i.path ?? [])] };
    if (i.fix) issue.fix = i.fix;
    list.push(issue);
    byUnit.set(o.unit, list);
  }
  const prices = new Map<string, EditorPrice>();
  let raw: ReturnType<typeof priceRace> | null = null;
  try {
    raw = priceRace(race);
  } catch {
    raw = null;
  }
  for (const [id, p] of raw ?? []) {
    const u = race.units[id]!;
    prices.set(id, { minerals: p.minerals, gas: p.gas, time: p.time, value: Math.round(p.full), budget: u.supply > 0 ? p.full / (K.valuePerSupply * u.supply) : 0 });
  }
  return { prices, issues: byUnit };
}

// ------------------------------------------------------------------ code generation

interface CodeLine {
  text: string;
  /** Field path that starts on this line ('' for structural lines). */
  path: string;
}

const IDENT = /^[A-Za-z_$][\w$]*$/;
const lit = (v: unknown): string => (typeof v === 'string' ? `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'` : JSON.stringify(v));

function inline(v: unknown): string | null {
  if (v === null || typeof v !== 'object') return lit(v);
  if (Array.isArray(v)) {
    const parts = v.map(inline);
    return parts.every((p) => p !== null) ? `[${parts.join(', ')}]` : null;
  }
  const parts = Object.entries(v).map(([k, x]) => {
    if (x && typeof x === 'object') return null;
    return `${IDENT.test(k) ? k : lit(k)}: ${lit(x)}`;
  });
  return parts.every((p) => p !== null) ? `{ ${parts.join(', ')} }` : null;
}

function emit(v: unknown, path: (string | number)[], key: string, indent: string, out: CodeLine[]): void {
  const head = key ? `${indent}${key}: ` : indent;
  const p = joinPath(path);
  const one = inline(v);
  if (one !== null && (v === null || typeof v !== 'object' || head.length + one.length < 96)) {
    out.push({ text: `${head}${one},`, path: p });
    return;
  }
  const arr = Array.isArray(v);
  out.push({ text: `${head}${arr ? '[' : '{'}`, path: p });
  for (const [k, x] of Object.entries(v as object)) {
    if (x === undefined) continue;
    emit(x, [...path, arr ? Number(k) : k], arr ? '' : IDENT.test(k) ? k : lit(k), indent + '  ', out);
  }
  out.push({ text: `${indent}${arr ? ']' : '}'},`, path: '' });
}

const camel = (id: string) => id.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());

function unitSource(race: string, id: string, replaces: string | undefined, def: Def): string {
  const out: CodeLine[] = [
    { text: `import { defineUnit } from '@slopwar/api';`, path: '' },
    { text: `import type ${camel(race)} from '../races/${race}/index.ts';`, path: '' },
    { text: '', path: '' },
    { text: `export default defineUnit<typeof ${camel(race)}>({`, path: '' },
    { text: `  id: ${lit(id)},`, path: '' },
    { text: `  baseRace: ${lit(race)},`, path: '' },
    ...(replaces ? [{ text: `  replaces: ${lit(replaces)},`, path: '' }] : []),
  ];
  emit(def, [], 'unit', '  ', out);
  out.push({ text: '});', path: '' });
  return out.map((l) => l.text).join('\n') + '\n';
}

const withoutLook = <T extends object>(d: T): T => Object.fromEntries(Object.entries(d).filter(([k]) => !LOOK.includes(k))) as T;
/** `next`, with the look fields it leaves out taken from `now`. */
const keepLook = <T extends object>(next: T, now: object): T => ({ ...next, ...Object.fromEntries(Object.entries(now).filter(([k]) => LOOK.includes(k) && !(k in next))) });

/** Leaf paths where `after` differs from `before`; the look shows on the stage instead. */
function changedLeaves(before: unknown, after: unknown, path = ''): { path: string; from: unknown; to: unknown }[] {
  const nested = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !(Array.isArray(v) && v.every((x) => typeof x !== 'object'));
  if (nested(before) && nested(after) && Array.isArray(before) === Array.isArray(after))
    return [...new Set([...Object.keys(before), ...Object.keys(after)])]
      .filter((k) => path || !LOOK.includes(k))
      .flatMap((k) => changedLeaves(before[k], after[k], path ? `${path}.${k}` : k));
  return JSON.stringify(before) === JSON.stringify(after) ? [] : [{ path, from: before, to: after }];
}

const fmt = (v: unknown): string => (typeof v === 'number' ? String(Math.round(v * 100) / 100) : v === undefined ? '∅' : typeof v === 'string' ? v : JSON.stringify(v));

// ------------------------------------------------------------------ screen

const EMPTY_RACE: RaceDef = {
  id: '', name: '', desc: '', theme: '', emblem: { parts: [] }, worker: '', townhall: '', units: {}, buildings: {}, research: {},
  mechanics: { build: 'construct', production: 'queue', placement: 'anywhere', sustain: 'repair' },
};

/** Where the Editor opens: a race and unit of yours, a house unit to copy, or a new race. */
export type EditorStart = { race?: string; unit?: string; newRace?: boolean; newBot?: boolean; bot?: string };

export function createEditorScreen(app: App, start?: EditorStart): { el: HTMLElement; dispose: () => void } {
  // Your races only: forks kept in this browser, then your published races once they load.
  // House races (and anyone's) are what you fork from.
  const forks = new Map<string, Fork>();
  try {
    for (const [id, f] of Object.entries(JSON.parse(localStorage.getItem(FORKS_KEY) ?? '{}') as Record<string, Fork>)) forks.set(id, f);
  } catch {
    /* ignore a corrupt store */
  }
  const saveForks = () => localStorage.setItem(FORKS_KEY, JSON.stringify(Object.fromEntries(forks)));
  const races = new Map<string, RaceDef>([...forks].map(([id, f]) => [id, f.race]));
  const raceIds = () => [...races.keys()];
  /** In here your own race goes by its plain id, whatever the game files it under. */
  const idHere = (r: string) => (r.startsWith(`${owner()}/`) ? r.slice(r.indexOf('/') + 1) : r);
  const keyOf = (id: string): RaceId => raceKeyOf(owner() ?? '', id) ?? id;
  /** Races you can fork from: every race that is loaded and every race you have. */
  const forkable = (): RaceDef[] => [...new Map([...baseRaceIds().map((id) => [idHere(id), RACES[id]!.data] as const), ...races]).values()];
  /** Emblem of a race: a fork shows the one of the race it came from. */
  const emblem = (r: string, px: number) => emblemCanvas(races.get(r)?.emblem ?? (RACES[r] ? (r as RaceId) : null), px);
  const raceName = (r: string) => races.get(r)?.name ?? RACES[r]?.name ?? r;
  const raceItems = (ids: readonly string[]): DropItem<string>[] => ids.map((r) => ({ key: r, face: (px: number) => pickFace(emblem(r, px), raceName(r)) }));
  let raceId = start?.race && races.has(start.race) ? start.race : raceIds()[0] ?? '';
  /** The race opens first unless a unit was asked for. */
  const startFile = (): Open => (start?.unit && (races.get(raceId)?.units[start.unit] || drafts.has(key(start.unit))) ? { kind: 'unit', id: start.unit } : raceFile(raceId));
  let open: Open = raceFile(raceId);
  /** The race asked for is a published one that has not loaded yet. */
  let awaited = !!start?.race && start.race !== raceId;
  const owner = () => app.arena.session?.handle ?? null;
  let mineBots: BotCatalogEntry[] = [];
  let disposed = false;

  let code: { key: string; ed: CodeEditor; spans: Map<string, Span> } | null = null;

  // drafts: `${race}:${unit id}` -> unit file; art and sound are stored only when they differ from the replaced unit
  const drafts = new Map<string, Draft>();
  const raceUnit = (r: string, id: string | undefined): Def | undefined => (id ? (races.get(r)?.units[id] as Def | undefined) : undefined);
  let saved: Record<string, Draft> = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORE_KEY) ?? '{}') as Record<string, Draft>;
  } catch {
    /* ignore a corrupt store */
  }
  /** Drafts of the races loaded so far (published races arrive later). */
  const restoreDrafts = () => {
    for (const [k, d] of Object.entries(saved)) {
      const r = k.slice(0, k.indexOf(':'));
      const base = raceUnit(r, d?.replaces);
      if (drafts.has(k) || !races.has(r) || !d?.unit || (d.replaces && !base)) continue;
      const unit = { ...d.unit, art: d.unit.art ?? base?.art, ...(d.unit.sound ?? base?.sound ? { sound: d.unit.sound ?? base?.sound } : {}) } as Def;
      if (unit.art) drafts.set(k, { ...(d.replaces ? { replaces: d.replaces } : {}), unit });
    }
  };
  restoreDrafts();
  const notLoaded = <T,>(all: Record<string, T>) => Object.fromEntries(Object.entries(all).filter(([k]) => !races.has(k.slice(0, k.indexOf(':')))));
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const save = () => {
    const out: Record<string, Draft> = notLoaded(saved);
    for (const [k, d] of drafts) {
      const base = raceUnit(k.slice(0, k.indexOf(':')), d.replaces);
      const { art, sound, ...rest } = d.unit;
      out[k] = { ...(d.replaces ? { replaces: d.replaces } : {}), unit: { ...rest, ...(same(art, base?.art) ? {} : { art }), ...(same(sound, base?.sound) ? {} : { sound }) } as Def };
    }
    saved = out;
    localStorage.setItem(STORE_KEY, JSON.stringify(out));
  };

  const key = (u: string, r = raceId) => `${r}:${u}`;
  const replacesOf = (u: string, r = raceId): string | undefined => (drafts.has(key(u, r)) ? drafts.get(key(u, r))!.replaces : u);
  /** The race's own unit this file stands in for; undefined for a new unit. */
  const baseDef = (u: string, r = raceId) => raceUnit(r, replacesOf(u, r));
  open = startFile();
  const cur = (u: string, r = raceId): Def => drafts.get(key(u, r))?.unit ?? (races.get(r)!.units[u] as Def);
  const isEdited = (u: string, r = raceId) => drafts.has(key(u, r));
  const isNew = (u: string, r = raceId) => isEdited(u, r) && !replacesOf(u, r);

  // race parts: edits to a race's own fields, buildings and research, keyed `${race}:${kind}:${id}`
  let botMode = !!(start?.newBot || start?.bot);
  const partEdits = new Map<string, PartDef>();
  let savedParts: Record<string, PartDef> = {};
  try {
    savedParts = JSON.parse(localStorage.getItem(PARTS_KEY) ?? '{}') as Record<string, PartDef>;
  } catch {
    /* ignore a corrupt store */
  }
  const restoreParts = () => {
    for (const [k, v] of Object.entries(savedParts)) if (!partEdits.has(k) && races.has(k.slice(0, k.indexOf(':')))) partEdits.set(k, v);
  };
  restoreParts();
  const saveParts = () => {
    savedParts = { ...notLoaded(savedParts), ...Object.fromEntries(partEdits) };
    localStorage.setItem(PARTS_KEY, JSON.stringify(savedParts));
  };
  const partKey = (p: PartRef, r = raceId) => `${r}:${p.kind}:${p.id}`;
  const partBase = (p: PartRef, r = raceId): PartDef => {
    const race = races.get(r) ?? RACES[r]!.data;
    if (p.kind === 'race') {
      const { units: _u, buildings: _b, research: _r, ...own } = race;
      return own as unknown as PartDef;
    }
    return (p.kind === 'building' ? race.buildings : race.research)[p.id] as unknown as PartDef;
  };
  const partCur = (p: PartRef, r = raceId): PartDef => partEdits.get(partKey(p, r)) ?? partBase(p, r);
  /** Where the open file lives, for the Code tab. */
  const viewKey = () => (open.kind === 'unit' ? key(open.id) : `@${partKey(open)}`);

  const composed = (r = raceId): RaceDef => {
    let race = races.get(r)!;
    for (const [k, v] of partEdits) {
      const [pr, kind, id] = k.split(':') as [string, PartKind, string];
      if (pr !== r) continue;
      if (kind === 'race') race = { ...race, ...(v as object) };
      else race = { ...race, [kind === 'building' ? 'buildings' : 'research']: { ...(kind === 'building' ? race.buildings : race.research), [id]: v } };
    }
    for (const [k, d] of drafts) {
      if (!k.startsWith(`${r}:`)) continue;
      race = composeRaceWithUnit(race, { id: k.slice(r.length + 1), baseRace: r, ...(d.replaces ? { replaces: d.replaces } : {}), unit: d.unit });
    }
    return { ...race, id: r };
  };
  let evalCache: { r: string; version: number; ev: RaceEval } | null = null;
  let version = 0;
  const evaluate = (r = raceId): RaceEval => {
    if (evalCache && evalCache.r === r && evalCache.version === version) return evalCache.ev;
    const edited = new Set([...drafts.keys()].filter((k) => k.startsWith(`${r}:`)).map((k) => k.slice(r.length + 1)));
    const parts = [...partEdits.keys()].filter((k) => k.startsWith(`${r}:`)).map((k) => ({ kind: k.split(':')[1] as PartKind, id: k.split(':')[2]! }));
    const ev = evaluateRace(composed(r), edited, parts);
    evalCache = { r, version, ev };
    return ev;
  };

  /** Store `unit` as the current file, dropping the draft when it is the race's unit unchanged. */
  const putDraft = (u: string, unit: Def, replaces = replacesOf(u), live = false) => {
    if (replaces === u && same(unit, raceUnit(raceId, replaces))) drafts.delete(key(u));
    else drafts.set(key(u), { ...(replaces ? { replaces } : {}), unit });
    version++;
    if (!live) save();
  };
  const write = (u: string, path: string, value: Json, live = false) => putDraft(u, setPath(cur(u), path, value), replacesOf(u), live);

  /** Rename unit file `u`, which is open; returns why not, or null. */
  const rename = (u: string, next: string, replaces = replacesOf(u)): string | null => {
    if (next === u) return null;
    if (!SLUG_RE.test(next)) return 'a-z, 0-9 and -';
    if (composed().units[next] || (races.get(raceId)!.units[next] && replaces !== next)) return `'${next}' is taken`;
    const d: Draft = drafts.get(key(u)) ?? { ...(replaces ? { replaces } : {}), unit: cur(u) };
    const old = key(u);
    drafts.delete(old);
    open = { kind: 'unit', id: next };
    drafts.set(key(next), d);
    if (code?.key === old) code.key = key(next);
    version++;
    save();
    return null;
  };

  /** A worker or town hall made in a race without one takes that place in the race's file. Units made before the town hall then train there. */
  const claim = (field: 'worker' | 'townhall', id: string) => {
    const file = raceFile(raceId);
    const race = composed();
    if (race[field] in (field === 'worker' ? race.units : race.buildings)) return;
    partEdits.set(partKey(file), { ...partCur(file), [field]: id });
    saveParts();
    if (field === 'worker') return;
    for (const [uid, u] of Object.entries(race.units)) if (u.from === '') drafts.set(key(uid), { unit: { ...u, from: id } as Def });
    save();
  };

  /** A new unit file `stem` (or a free variant) in the open race. */
  const addUnit = (stem: string, unit: Def) => {
    const id = freeId(stem, (x) => !!composed().units[x] || !!races.get(raceId)!.units[x]);
    open = { kind: 'unit', id };
    if (unit.worker) claim('worker', id);
    drafts.set(key(id), { unit });
    version++;
    save();
  };

  /** A unit from another race trains at a building of this one. */
  const fitUnit = (u: Def): Def => (u.from && !composed().buildings[u.from] ? { ...u, from: composed().townhall } : u);
  const emptyUnit = (d: Def, name: string): Def =>
    fitUnit({ name, desc: name, tier: 1, supply: 1, hp: 40, armor: 0, ...(composed().mechanics.sustain === 'shields' ? { shields: 20 } : {}), speed: d.speed, sight: d.sight, size: d.size, attributes: d.attributes, art: d.art, ...(d.worker && !composed().units[composed().worker] ? { worker: true } : {}), ...(d.from ? { from: d.from } : {}), ...(d.air ? { air: true } : {}) } as Def);

  const allRaces = (): RaceDef[] => forkable().map((r) => (races.has(r.id) ? composed(r.id) : r));
  const afterCreate = () => {
    renderAll();
    return null;
  };

  /** Shown while you have no race or bot: make the first, or log in for yours. */
  const noneYet = (what: 'race' | 'bot', make: () => void): HTMLElement =>
    emptyField(
      newButton(app, `New ${what}`, make),
      ...(owner() ? [] : [h('button', { type: 'button', class: 'mbtn compact', onclick: () => openAuthModal(app, { onSuccess: () => void loadMine() }) }, `Login for your ${what}s`)]),
    );

  const newRace = () =>
    openCreate(app, {
      title: 'New race',
      icon: 'race',
      name: 'My Race',
      art: { items: () => [...baseRaceIds().map((r) => ({ key: r, tip: raceName(r), face: (px: number) => [emblem(r, px)] })), { key: '', tip: 'Draw it later in Code or with an agent', face: (px: number) => [icon('code', px * 0.6)] }], cur: baseRaceIds()[0]! },
      from: { items: raceItems(forkable().map((r) => r.id)), cur: baseRaceIds()[0]! },
      create: (m) => {
        addRace(slugOf(m.name), m.name, m.empty ? m.art || baseRaceIds()[0]! : m.from, m.empty, m.art);
        return afterCreate();
      },
    });

  /** A new race `stem` (or a free variant): a copy of `from`, or nothing yet when `empty`. */
  const addRace = (stem: string, name: string, from: string, empty: boolean, art = '') => {
    const base = races.has(from) ? composed(from) : RACES[from]!.data;
    const id = freeId(stem, (x) => races.has(x) || RACE_IDS.includes(x));
    const race = { ...clone(empty ? EMPTY_RACE : base), id, name, emblem: art ? emblemSprite(art as RaceId) : { parts: [] } };
    forks.set(id, { from: forks.get(from)?.from ?? from, race });
    saveForks();
    races.set(id, race);
    raceId = id;
    open = raceFile(id);
    version++;
  };

  const newUnit = () => {
    if (!races.has(raceId)) return newRace();
    const all = allRaces().flatMap((r) => Object.entries(r.units).sort((a, b) => a[1].tier - b[1].tier).map(([id, u]) => ({ key: `${r.id}:${id}`, id, def: u as Def, race: r.name })));
    openCreate(app, {
      title: 'New unit',
      icon: 'unit',
      name: 'New Unit',
      from: { items: all.map((u) => ({ key: u.key, face: (px: number) => pickFace(thumb(u.def.art, px), String(u.def.name), u.race) })), cur: open.kind === 'unit' ? `${raceId}:${open.id}` : all[0]!.key },
      emptyFrom: true,
      create: (m) => {
        const src = all.find((u) => u.key === m.from)!;
        addUnit(slugOf(m.name), m.empty ? emptyUnit(src.def, m.name) : fitUnit({ ...clone(src.def), name: m.name }));
        return afterCreate();
      },
    });
  };

  /** A part of the open race made from `d` (any race's building or research): its skeleton when `empty`. */
  const partDef = (kind: 'building' | 'research', d: Record<string, unknown>, name: string, empty: boolean): PartDef => {
    const race = composed();
    const keepIds = (ids: unknown, have: object) => (Array.isArray(ids) ? ids.filter((x) => x in have) : undefined);
    if (kind === 'building') {
      const b = d as unknown as RaceDef['buildings'][string];
      return (empty
        ? { name, desc: name, role: b.role, footprint: b.footprint, hp: b.hp, armor: b.armor, art: b.art }
        : { ...clone(b), name, trains: keepIds(b.trains, race.units), requires: keepIds(b.requires, race.buildings), upgradeOf: b.upgradeOf && race.buildings[b.upgradeOf] ? b.upgradeOf : undefined }) as unknown as PartDef;
    }
    const r = d as unknown as RaceDef['research'][string];
    const at = race.buildings[r.at] ? r.at : race.townhall;
    const unit = race.units[r.unit] ? r.unit : race.worker;
    return (empty ? { name, desc: name, at, tier: 1, unit } : { ...clone(r), name, at, unit, requires: keepIds(r.requires, race.buildings) }) as unknown as PartDef;
  };

  /** A new building or research `stem` (or a free variant) in the open race. */
  const addPart = (kind: 'building' | 'research', stem: string, def: PartDef) => {
    const race = composed();
    const p = { kind, id: freeId(stem, (x) => x in race.buildings || x in race.research) };
    if (def.role === 'townhall') claim('townhall', p.id);
    partEdits.set(partKey(p), JSON.parse(JSON.stringify(def)) as PartDef);
    open = p;
    version++;
    saveParts();
  };

  const newPart = (kind: 'building' | 'research') => {
    const all = allRaces().flatMap((r) => Object.entries(kind === 'building' ? r.buildings : r.research).map(([id, d]) => ({ key: `${r.id}:${id}`, def: d as unknown as Record<string, unknown>, art: kind === 'building' ? r.buildings[id]?.art : undefined, race: r.name })));
    const label = kind === 'building' ? 'building' : 'research';
    openCreate(app, {
      title: `New ${label}`,
      icon: kind,
      name: kind === 'building' ? 'New Building' : 'New Research',
      from: {
        items: all.map((x) => ({ key: x.key, face: (px: number) => pickFace(x.art ? thumb(x.art, px) : icon('research', px * 0.7), String(x.def.name), x.race) })),
        cur: all.find((x) => x.key.startsWith(`${raceId}:`))?.key ?? all[0]!.key,
      },
      emptyFrom: kind === 'building',
      create: (m) => {
        addPart(kind, slugOf(m.name), partDef(kind, all.find((x) => x.key === m.from)!.def, m.name, m.empty));
        return afterCreate();
      },
    });
  };

  /** Back to the race's unit, or gone for a new one; when it was open, open what is left (the unit, else the race). */
  const resetUnit = (u: string) => {
    const replaces = replacesOf(u);
    drafts.delete(key(u));
    if (open.kind === 'unit' && open.id === u) open = replaces ? { kind: 'unit', id: replaces } : raceFile(raceId);
    version++;
    save();
  };

  const source = (u: string, look = true) => unitSource(raceId, u, replacesOf(u), look ? cur(u) : withoutLook(cur(u)));

  const state = (): EditorState => {
    const rd = races.has(raceId) ? composed() : null;
    return {
      races: raceIds(),
      race: rd && {
        id: raceId,
        units: Object.entries(rd.units).map(([id, u]) => ({ id, name: u.name, tier: u.tier, edited: isEdited(id), errors: (evaluate().issues.get(id) ?? []).filter((i) => i.severity === 'error').length })),
        buildings: Object.keys(rd.buildings),
        research: Object.keys(rd.research),
      },
      bots: bots.list(),
      open: botMode ? (bots.slot() ? bots.fileOf(bots.slot()) : null) : rd && openedFile(false).file,
    };
  };

  // ------------------------------------------------------------ DOM skeleton

  const root = h('div', { class: 'screen wide' });
  let head = h('header', {});
  const left = h('nav', { class: 'ed-left panel', 'aria-label': 'Units' });
  const main = h('section', { class: 'ed-main panel' });
  const right = h('aside', { class: 'ed-right panel' });
  const pointer = cursor('ed-cursor', h('span', { class: 'ed-cursor-tag' }));
  root.append(head, h('main', { class: 'page-body ed-body' }, left, main, right), pointer);

  /** When each stage element last changed, so it glows. */
  const pulses = new Map<StageKey, number>();
  const glow = (k: StageKey) => Math.max(0, 1 - (performance.now() - (pulses.get(k) ?? -1e9)) / 1500);
  /** The open file on the stage: a research shows the unit it improves. */
  const stageDef = (): StageDef | undefined => {
    const o = open;
    if (o.kind === 'unit') return cur(o.id);
    const v = partCur(o) as Record<string, unknown>;
    return o.kind === 'research' ? composed().units[String(v.unit)] : o.kind === 'building' ? (v as unknown as BuildingDef) : undefined;
  };
  const stage = () => entityStage(app, stageDef, () => raceFx(composed().fx), glow);

  let adaptedCache: { r: string; version: number; a: AdaptedRace | null } | null = null;
  /** The engine's view of the open race, drafts applied; null while it doesn't adapt mid-edit. */
  const adapted = (): AdaptedRace | null => {
    if (adaptedCache?.r !== raceId || adaptedCache.version !== version) {
      let a: AdaptedRace | null = null;
      try {
        a = adaptRace(composed());
      } catch {
        /* its issues say why */
      }
      adaptedCache = { r: raceId, version, a };
    }
    return adaptedCache.a;
  };
  /** The same facts the Wiki shows, from the draft. */
  const info = (building: boolean, id: string): HTMLElement | null => {
    const a = adapted();
    const d = a?.defs.find((x) => x.key === id && (x.kind === 'building') === building);
    if (!a || !d) return null;
    return entityInfo(d, { def: (k) => a.defs.find((x) => x.id === k), ability: (k) => a.abilities.find((x) => x.id === k) ?? ABILITY_DEFS[k], research: (k) => a.research.find((x) => x.id === k) });
  };

  const thumb = (art: Art | undefined, px: number): HTMLCanvasElement => {
    const c = h('canvas', { class: 'ed-thumb' }) as HTMLCanvasElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = px * dpr;
    c.style.width = c.style.height = `${px}px`;
    const ctx = c.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    try {
      if (art) drawIcon(ctx, art, px, stageTeam());
    } catch {
      /* art mid-edit */
    }
    return c;
  };

  // ------------------------------------------------------------ agent

  let link: AgentLink | null = null;
  let closeConnect: ((handover?: boolean) => void) | null = null;
  let paused = false;

  const agentName = () => link?.agent || 'Agent';

  const team = teamPicker(() => renderAll());
  const renderHead = () => {
    const status = link?.status;
    pointer.hidden = status !== 'paired';
    const chip =
      link && status === 'paired'
        ? h(
            'button',
            { type: 'button', class: 'ed-agent-chip' + (paused ? ' paused' : ''), 'data-tip': paused ? 'Resume' : 'Pause', onclick: () => { paused = !paused; renderHead(); } },
            h('span', { class: 'ed-pulse' }),
            icon('agent'),
            h('b', {}, agentName()),
            icon(paused ? 'play' : 'pause', 14),
          )
        : link
          ? h('button', { type: 'button', class: 'mbtn compact ed-connect', onclick: openConnect }, icon('agent'), link.code, status === 'unreachable' ? icon('warn', 14) : loader())
          : h('button', { type: 'button', class: 'mbtn primary compact ed-connect', onclick: openConnect }, 'Connect', agentStack(18));
    const spec = h('button', { type: 'button', class: 'mbtn compact', onclick: openSpec }, icon('book', 14), 'Spec');
    const next = pageHead(app, 'Editor', team, wiki, spec, chip);
    head.replaceWith(next);
    head = next;
  };

  const connectBody = h('div', { class: 'ed-connect-body' });
  let mcpClient = (localStorage.getItem(MCP_CLIENT_KEY) ?? 'claude') as McpClientId;
  const renderConnect = () => {
    if (!link) return;
    const s = link.status;
    connectBody.innerHTML = '';
    const client = MCP_CLIENTS.find((c) => c.id === mcpClient) ?? MCP_CLIENTS[0];
    const copy = h('button', { type: 'button', class: 'chip-btn ed-cmd-copy', 'data-tip': 'Copy', onclick: () => void navigator.clipboard?.writeText(client.text).then(() => copy.replaceChildren(icon('check', 14))) }, icon('copy', 14));
    const cmd = h(
      'div',
      { class: 'ed-cmd' + (client.file ? ' file' : '') },
      client.file ? h('span', { class: 'ed-cmd-file', tabindex: 0, ...(client.tip ? { 'data-tip': client.tip } : {}) }, client.file, client.tip ? h('span', { class: 'ed-help' }, '?') : null) : h('span', { class: 'muted' }, '$'),
      h('code', {}, client.text),
      copy,
    );
    const clients = tabs(app, MCP_CLIENTS.map((c) => [c.id, agentLogo(c.logo, 14), c.label] as const), client.id, (id) => {
      mcpClient = id;
      localStorage.setItem(MCP_CLIENT_KEY, id);
      renderConnect();
    });
    connectBody.append(
      h('div', { class: 'ed-step top' }, h('span', { class: 'ed-step-n' }, '1'), h('div', { class: 'ed-step-body' }, clients, cmd)),
      h(
        'div',
        { class: 'ed-step' },
        h('span', { class: 'ed-step-n' }, '2'),
        copyable(h('button', { type: 'button', class: 'ed-pair' }, ...[...link.code].map((c) => h('span', {}, c))), link.code),
      ),
      h(
        'div',
        { class: 'ed-link-status ' + s },
        ...(s === 'paired'
          ? [icon('check'), h('b', {}, agentName())]
          : s === 'unreachable'
            ? [
                icon('fullscreen'),
                h('span', {}, 'Allow in browser'),
                h(
                  'span',
                  {
                    class: 'ed-help',
                    tabindex: 0,
                    'data-tip':
                      'Allow: "local network access" for this site.\nWhere: the browser prompt by the address bar. Missed it? Site settings (the icon left of the address).\nWhen: the first time the Editor looks for your agent.\nWhy: your agent\'s MCP server runs on this computer (127.0.0.1). The page can only reach it with your OK. Nothing leaves your machine.',
                  },
                  '?',
                ),
              ]
            : [h('span', { class: 'ed-pulse' }), copyable(h('button', { type: 'button', class: 'ed-say' }, `Tell your agent: pair ${link.code}`), client.file ? `Add this to your MCP config (${client.file}):\n${client.text}\nThen pair ${link.code}` : `${client.text} and pair ${link.code}`)]),
      ),
    );
  };

  /** The race the Wiki opens on: the one you are working with, or for a fork the race it came from. */
  const wikiRace = (): RaceId => {
    const r = keyOf(botMode ? bots.testRace() : forks.get(raceId)?.from ?? raceId);
    return newestRef(r) ? r : baseRaceIds()[0]!;
  };
  const wiki = h('button', { type: 'button', class: 'mbtn compact', onclick: () => { app.audio.ui('click'); app.wikiOverlay(wikiRace()); } });
  const syncWiki = () => wiki.replaceChildren(emblemCanvas(wikiRace(), 16), 'Wiki');

  function openSpec(): void {
    app.audio.ui('click');
    const spec = botMode ? renderBotSpec(app) : renderSpec(app);
    openModal(app, 'modal-wide', [icon('book'), ' Spec'], [spec.el], { head: [spec.nav] });
  }

  function openConnect(): void {
    app.audio.ui('click');
    if (!link) {
      link = new AgentLink(handlers, (s: AgentStatus) => {
        renderConnect();
        renderHead();
        if (s === 'paired') {
          renderRight();
          void moveCursor(head.querySelector('.ed-agent-chip'));
          window.setTimeout(() => closeConnect?.(), 700);
        }
      });
      link.open();
    }
    renderConnect();
    closeConnect = openModal(app, 'ed-connect-box', [icon('agent'), ' Connect agent'], [connectBody], { onClose: () => (closeConnect = null) });
  }

  const waitIfPaused = async () => {
    while (paused && !disposed) await sleep(120);
  };

  const cursorTo = (x: number, y: number, ms: number) => {
    pointer.querySelector('.ed-cursor-tag')!.textContent = agentName();
    pointer.style.transition = `transform ${ms}ms cubic-bezier(.3,.7,.2,1)`;
    pointer.style.transform = `translate(min(${x}px, 100vw - ${pointer.offsetWidth}px), min(${y - 6}px, 100vh - 50px))`;
  };
  /** It glides into the code as an arrow and is a caret from there on, until it presses something else. */
  const typist: Typist = {
    name: agentName,
    follow: (x, y, ms) => {
      cursorTo(x, y, ms);
      if (!ms) pointer.classList.add('in-code');
    },
  };
  /** The agent's cursor glides to `el` and presses it. Returns `el`, for a press that is to count. */
  const moveCursor = async (el: HTMLElement | null, dur = 650): Promise<HTMLElement | null> => {
    if (!el) return null;
    const seen = !document.hidden;
    pointer.classList.remove('in-code');
    const r = el.getBoundingClientRect();
    cursorTo(r.left + Math.min(r.width - 10, 28), r.top + r.height / 2, seen ? dur : 0);
    if (seen) {
      await sleep(dur);
      pointer.firstElementChild!.animate({ scale: ['1', '0.7', '1'] }, 180);
      await sleep(90);
    }
    return el;
  };
  /** The code of the open file, once it is on the screen. */
  const openCode = async (): Promise<CodeEditor> => {
    for (let i = 0; i < 100 && !(code && code.key === viewKey()); i++) await sleep(30);
    if (!code) throw new Error('The Code tab did not open.');
    return code.ed;
  };

  /** The unit an agent names, opened, or the one that is open. */
  const agentUnit = async ({ race, unit }: { race?: string; unit?: string }): Promise<string> => {
    if (unit) await openFile({ kind: 'unit', id: unit, ...(race ? { race } : {}) });
    if (open.kind !== 'unit') throw new Error('No unit is open: pass unit.');
    return open.id;
  };
  const agentSet = async (u: string, { path, value }: FieldChange) => {
    await waitIfPaused();
    const ed = await openCode();
    write(u, path, value);
    const typed = ed.type(source(u), typist);
    renderAll();
    await typed;
  };

  const handlers = {
    state: async () => state(),
    set: async ({ changes, ...ref }: { race?: string; unit?: string; changes: FieldChange[] }) => {
      const u = await agentUnit(ref);
      for (const c of changes) await agentSet(u, c);
      return openedFile(false);
    },
    reset: async (ref: { race?: string; unit?: string }) => {
      await waitIfPaused();
      const u = await agentUnit(ref);
      await moveCursor(left.querySelector<HTMLElement>(`[data-unit="${u}"]`));
      resetUnit(u);
      renderAll();
      return openedFile(false);
    },
    match: async (args: MatchArgs) => {
      await toBots(args.bot);
      return bots.playMatch(args);
    },
    scene: async (args: SceneArgs) => {
      await toBots(args.bot);
      return bots.playScene(args);
    },
    report: async ({ match, player }: ReportArgs) => {
      const m = (await app.arena.fetchArena(true)).matches.find((x) => x.id === match);
      if (!m) throw new Error(`No match '${match}'. Ids are in the digest email links (replay=...) and the Arena.`);
      if (m.winner === undefined) throw new Error(`Match '${match}' has no result yet. The daily job plays it.`);
      const me = player ?? app.arena.session?.handle;
      let pi = m.players.findIndex((s) => s.handle === me);
      if (player && pi < 0) throw new Error(`@${player} did not play ${match}: ${m.players.map((s) => `@${s.handle}`).join(' vs ')}.`);
      if (pi < 0) pi = m.winner === 0 ? 1 : 0;
      const replay = await app.arena.fetchReplay(match);
      const report = await replayReport(replay, pi, m.winner);
      const them = m.players.filter((_, i) => i !== pi);
      return { ...report, player: m.players[pi]!.handle, bot: replay.players[pi]?.bot ?? '', opponent: them.map((t) => `${t.name} (@${t.handle})`).join(', ') };
    },
    read: async ({ look = false, ...f }: FileRef & { look?: boolean }): Promise<EditorFile> => {
      if (f.kind !== 'bot') {
        const r = f.race ?? raceId;
        if (!races.has(r) && RACES[r]) return readOnly(r, f, look);
      }
      await openFile(f);
      return f.kind === 'bot' ? bots.openFile(f.id) : openedFile(look);
    },
    write: async ({ file: f, source: text }: { file: FileRef; source: string }): Promise<EditorFile> => {
      await openFile(f, true);
      if (f.kind === 'bot') return bots.openFile(f.id, text);
      const ed = await openCode();
      const old = ed.text();
      ed.setText(text);
      const problem = open.kind === 'unit' ? await applyCode(text, true) : await applyPartCode(text, true);
      // the agent may have left the look out: show the whole file the Editor now holds
      const now = open;
      const whole = problem ? text : now.kind === 'unit' ? source(now.id) : partSource(now);
      const typed = ed.type(whole, typist, old);
      if (!problem) {
        const m = await loadCode();
        if (now.kind === 'unit') markCode(m, whole, now.id);
        else markPartCode(m, whole, now);
        foldArt();
      }
      await typed;
      const out = openedFile(false);
      return problem ? { ...out, issues: [{ code: 'SW0000', severity: 'error', message: problem, path: [] }, ...out.issues] } : out;
    },
    picture: async (f: ArtRef) => {
      const r = f.race ?? raceId;
      const house = races.has(r) ? undefined : RACES[r]?.data;
      if (!house) await openFile(f);
      const race = house ?? composed(r);
      const def = f.kind === 'race' ? null : (inRace(race, f) as StageDef);
      try {
        return { png: artSheet(def?.art ?? race.emblem, def ? radiusOf(def) : EMBLEM_PX).toDataURL('image/png').split(',')[1]! };
      } catch (e) {
        const wrong = openedFile(false).issues.filter((i) => i.severity === 'error' && ['art', 'emblem'].includes(String(i.path[0])));
        throw wrong.length ? new Error(['Not drawable yet:', ...wrong.map((i) => `${i.code} ${i.message} ${i.fix ?? ''}`)].join('\n')) : e;
      }
    },
  };

  /** What `f` is in `race`. */
  const inRace = (race: RaceDef, f: { kind: Exclude<FileKind, 'race' | 'bot'>; id: string }): object => {
    const have: Readonly<Record<string, object>> = f.kind === 'unit' ? race.units : f.kind === 'building' ? race.buildings : race.research;
    const def = have[f.id];
    if (!def) throw new Error(`Race '${race.id}' has no ${f.kind} '${f.id}'. Ids: ${Object.keys(have).join(', ')}.`);
    return def;
  };

  /** A file of a race that is not yours (a house race to copy from): its source, not opened. */
  const readOnly = (r: string, f: Exclude<FileRef, { kind: 'bot' }>, look: boolean): EditorFile => {
    if (f.kind === 'race') return { file: `${r}/index.ts`, source: partSource(raceFile(r), r, look), issues: [] };
    const def = inRace(RACES[r]!.data, f);
    if (f.kind === 'unit') return { file: `${r}/units/${f.id}.ts`, source: unitSource(r, f.id, undefined, look ? (def as Def) : withoutLook(def as Def)), issues: [] };
    return { file: `${r}/${f.kind === 'building' ? 'buildings' : 'research'}/${f.id}.ts`, source: partSource({ kind: f.kind, id: f.id }, r, look), issues: [] };
  };

  /** Over to the bots, and to one of them. */
  const toBots = async (id?: string) => {
    await waitIfPaused();
    if (!botMode) (await moveCursor(left.querySelector<HTMLElement>('[data-tab="bots"]')))?.click();
    if (id) (await moveCursor(left.querySelector<HTMLElement>(`[data-bot="${id}"]`)))?.click();
  };

  /** Open a file for an agent the way a player would: the cursor glides over the sidebar to it. */
  /** `create` also makes a file that doesn't exist yet. */
  const openFile = async (f: FileRef, create = false) => {
    if (f.kind === 'bot') return toBots(f.id);
    await waitIfPaused();
    const at = (sel: string) => left.querySelector<HTMLElement>(sel);
    const r = f.race ?? raceId;
    const houseRace = RACES[r] ? 'read_file it, or have the player copy it with + in the race strip to edit it' : null;
    if (!races.has(r)) {
      if (f.kind !== 'race' || !create || houseRace) throw new Error(`'${r}' is not one of your races (${raceIds().join(', ')}): ${houseRace ?? (f.kind === 'race' ? 'write_file it to make it' : 'no such race')}.`);
      addRace(r, r, baseRaceIds()[0]!, true);
    }
    const rd = composed(r);
    const have: object = f.kind === 'race' ? {} : f.kind === 'unit' ? rd.units : f.kind === 'building' ? rd.buildings : rd.research;
    if (f.kind !== 'race' && !(f.id in have) && !create) throw new Error(`Race '${r}' has no ${f.kind} '${f.id}'. Ids: ${Object.keys(have).join(', ')}. write_file a new id to make one.`);
    const RACE_PICKER = '[aria-label="Race you are editing"]';
    if (botMode) (await moveCursor(at('[data-tab="races"]')))?.click();
    if (r !== raceId) {
      await moveCursor(at(RACE_PICKER));
      raceId = r;
      open = raceFile(r);
      renderAll();
    }
    const there = f.kind === 'race' ? open.kind === 'race' : open.kind === f.kind && open.id === f.id;
    if (!there) await moveCursor(at(f.kind === 'race' ? RACE_PICKER : f.kind === 'unit' ? `[data-unit="${f.id}"]` : `[data-part="${f.kind}:${f.id}"]`));
    if (f.kind === 'race') open = raceFile(r);
    else if (f.id in have) open = { kind: f.kind, id: f.id };
    else {
      const looks = [rd, RACES[baseRaceIds()[0]!]!.data];
      if (f.kind === 'unit') addUnit(f.id, emptyUnit(looks.flatMap((x) => Object.values(x.units))[0] as Def, f.id));
      else addPart(f.kind, f.id, partDef(f.kind, f.kind === 'building' ? (looks.flatMap((x) => Object.values(x.buildings))[0] as unknown as Record<string, unknown>) : {}, f.id, true));
    }
    renderAll();
  };

  const openedFile = (look = true): EditorFile & { issues: EditorIssue[] } => {
    const o = open;
    if (o.kind === 'unit') {
      const { issues, prices } = evaluate();
      const price = prices.get(o.id);
      return { file: `${raceId}/units/${o.id}.ts`, source: source(o.id, look), issues: (issues.get(o.id) ?? []).filter((i) => i.severity !== 'info'), ...(price ? { price } : {}) };
    }
    const name = o.kind === 'race' ? 'index' : `${o.kind === 'building' ? 'buildings' : 'research'}/${o.id}`;
    return { file: `${raceId}/${name}.ts`, source: partSource(o, raceId, look), issues: partIssues(o) };
  };

  // ------------------------------------------------------------ left: races + units

  /** Your races, then every other that is loaded. */
  const testRaces = () => [...new Set([...raceIds(), ...baseRaceIds().map(idHere)])];

  const renderLeft = () => {
    const modes = tabs(app, [['races', icon('race', 14), 'Races'], ['bots', icon('bot', 14), 'Bots']], botMode ? 'bots' : 'races', (m) => { botMode = m === 'bots'; renderAll(); });
    if (botMode) return left.replaceChildren(modes, ...bots.left());
    if (!races.has(raceId)) return left.replaceChildren(modes);
    const ev = evaluate();
    const race = composed();
    const bad = (k: string) => (ev.issues.get(k) ?? []).some((i) => i.severity === 'error');
    const partRow = (kind: 'building' | 'research', id: string, name: string, art: Node) => {
      const on = open.kind === kind && open.id === id;
      const p: PartRef = { kind, id };
      const edited = partEdits.has(partKey(p));
      const reset = () => {
        partEdits.delete(partKey(p));
        if (on && !partBase(p)) open = raceFile(raceId);
        version++;
        saveParts();
        renderAll();
      };
      return edRow(app, { on, art, name, edited, bad: bad(`@${kind}:${id}`), data: { 'data-part': `${kind}:${id}` }, pick: toggle(on, () => (open = p)), menu: resetItems(edited, !partBase(p), reset) });
    };
    const openRace = (r: string) => {
      raceId = r;
      open = raceFile(r);
      renderAll();
    };
    /** A second click on the open file goes back to the race and its tech tree. */
    const toggle = (on: boolean, go: () => void) => () => (on ? openRace(raceId) : (go(), renderAll()));
    const picker = dropdown(app, raceItems(raceIds()), raceId, openRace, { label: 'Race you are editing', footer: dropNew(app, 'New race', newRace) });
    if (forks.has(raceId))
      picker.oncontextmenu = (e) => {
        e.preventDefault();
        openMenu(app, e.clientX, e.clientY, [{ icon: 'trash', label: 'Delete', run: deleteRace, confirm: true }]);
      };
    left.replaceChildren(
      modes,
      picker,
      edSection(
        'Units',
        'unit',
        Object.entries(race.units)
          .sort((a, b) => a[1].tier - b[1].tier || String(a[1].name).localeCompare(String(b[1].name)))
          .map(([id, u]) => {
            const on = open.kind === 'unit' && open.id === id;
            return edRow(app, { on, badge: tierBadge(u.tier), art: thumb(u.art, 24), name: String(u.name ?? id), edited: isEdited(id), bad: bad(id), data: { 'data-unit': id }, pick: toggle(on, () => (open = { kind: 'unit', id })), menu: resetItems(isEdited(id), isNew(id), () => { resetUnit(id); renderAll(); }) });
          }),
        newButton(app, 'New unit', newUnit),
      ),
      edSection('Buildings', 'building', Object.entries(race.buildings).map(([id, b]) => partRow('building', id, String(b.name ?? id), thumb(b.art, 24))), newButton(app, 'New building', () => newPart('building'))),
      edSection('Research', 'research', Object.entries(race.research).map(([id, r]) => partRow('research', id, String(r.name ?? id), icon('research', 18))), newButton(app, 'New research', () => newPart('research'))),
    );
  };

  type CodeModule = typeof import('./code-editor.ts');
  let codeMod: Promise<CodeModule> | null = null;
  const loadCode = () => (codeMod ??= import('./code-editor.ts'));
  let codeTimer = 0;

  /** Mark parse errors, or the checks' issues on the fields they are about. */
  const markCode = (m: CodeModule, text: string, u: string) => {
    if (!code) return;
    const res = m.parseUnitSource(text);
    if (!res.ok) {
      code.ed.setDiagnostics([{ from: res.error.from, to: res.error.to, severity: 'error', message: res.error.message }]);
      return res;
    }
    code.spans = res.spans;
    const where = (path: string) => {
      for (let p = path; p; p = p.includes('.') ? p.slice(0, p.lastIndexOf('.')) : '') if (res.spans.has(p)) return res.spans.get(p)!;
      return res.spans.get('@id') ?? { from: 0, to: 0 };
    };
    code.ed.setDiagnostics(
      (evaluate().issues.get(u) ?? [])
        .filter((i) => i.severity !== 'info')
        .map((i) => m.issueDiagnostic(text, where(joinPath(i.path)), i, res.spans.has(joinPath(i.path)))),
    );
    return res;
  };

  const foldArt = () => {
    if (!code) return;
    code.ed.fold(['art', 'sound', 'emblem'].map((k) => code!.spans.get(k)).filter((x): x is Span => !!x));
  };

  /** What the player typed becomes the unit, once it reads as plain data. */
  /** `keep`: a file that leaves out art, sound or emblem keeps the current ones (agent writes). */
  const applyCode = async (text: string, keep = false): Promise<string | null> => {
    const m = await loadCode();
    const o = open;
    if (!code || code.key !== viewKey() || o.kind !== 'unit') return 'The Code tab closed.';
    const u = o.id;
    const res = markCode(m, text, u);
    if (!res) return 'The Code tab closed.';
    if (!res.ok) return onLine(text, res.error);
    const f = res.file;
    const fail = (at: string, message: string) => {
      code!.ed.setDiagnostics([{ ...(res.spans.get(at) ?? { from: 0, to: 0 }), severity: 'error', message }]);
      return message;
    };
    if (f.baseRace !== raceId) return fail('@baseRace', `baseRace is '${raceId}' here.`);
    const replaces = f.replaces ?? undefined;
    const raceUnits = races.get(raceId)!.units;
    if (replaces !== undefined && (typeof replaces !== 'string' || !raceUnits[replaces])) return fail('@replaces', `replaces: one of ${Object.keys(raceUnits).join(', ')}, or remove it for a new unit.`);
    for (const [k, d] of drafts) if (k !== key(u) && k.startsWith(`${raceId}:`) && replaces && d.replaces === replaces) return fail('@replaces', `'${k.slice(raceId.length + 1)}' already replaces '${replaces}'.`);
    if (typeof f.id !== 'string') return fail('@id', 'id is a string.');
    const why = rename(u, f.id, replaces);
    if (why) return fail('@id', why);
    putDraft(f.id, keep ? keepLook(f.unit as Def, cur(u)) : (f.unit as Def), replaces);
    renderLeft();
    renderRight();
    renderTitle();
    markCode(m, text, f.id);
    return null;
  };

  let codeBar: HTMLElement = h('div', { class: 'ed-code-bar' });
  /** The open file's bar. */
  const fileSpec = (o: Open) => {
    const text = () => code?.ed.text() ?? (o.kind === 'unit' ? source(o.id) : partSource(o));
    if (o.kind !== 'unit') return { dir: o.kind === 'race' ? `${raceId}/` : `${raceId}/${o.kind === 'building' ? 'buildings' : 'research'}/`, name: o.kind === 'race' ? 'index' : o.id, text };
    const base = isNew(o.id) ? undefined : baseDef(o.id);
    return { dir: `${raceId}/units/`, name: o.id, text, rename: (next: string) => rename(o.id, next), ...(base ? { url: unitSourceUrl(raceId, base.name) } : {}) };
  };
  const renderCodeBar = () => {
    const next = codeBarOf(fileSpec(open), renderAll);
    codeBar.replaceWith(next);
    codeBar = next;
  };

  const renderCode = (u: string): HTMLElement => {
    code?.ed.destroy();
    code = null;
    const host = h('div', { class: 'ed-cm' }, loader());
    const forKey = viewKey();
    void loadCode().then((m) => {
      if (disposed || !host.isConnected || forKey !== viewKey()) return;
      const ed = m.mountCodeEditor(host, source(u), (text) => {
        window.clearTimeout(codeTimer);
        codeTimer = window.setTimeout(() => void applyCode(text), 180);
      }, m.codex({ kind: 'unit', ids: raceIdsOf }));
      code = { key: forKey, ed, spans: new Map() };
      markCode(m, ed.text(), u);
      foldArt();
    });
    return host;
  };

  /** An outside change (agent, rename) while the code is open: rewrite the text only if it now says something else. */
  const syncCode = async () => {
    const m = await loadCode();
    const o = open;
    if (!code || o.kind !== 'unit') return;
    const u = o.id;
    const res = m.parseUnitSource(code.ed.text());
    const fresh = res.ok && res.file.id === u && (res.file.replaces ?? undefined) === replacesOf(u) && same(res.file.unit, cur(u));
    if (!fresh) code.ed.setText(source(u));
    markCode(m, code.ed.text(), u);
    if (!fresh) foldArt();
  };

  const title = h('div', { class: 'ed-title' });
  // ------------------------------------------------------------ race parts: the same panes, driven by the schema

  const partIssues = (p: PartRef) => (evaluate().issues.get(p.kind === 'race' ? '@race:' : `@${p.kind}:${p.id}`) ?? []).filter((i) => i.severity !== 'info');
  const partSource = (p: PartRef, r = raceId, look = true): string => {
    const type = PART_TYPE[p.kind];
    const out: CodeLine[] = [
      { text: `import type { ${type.replace(/^Partial<(.*)>$/, '$1')} } from '@slopwar/api';`, path: '' },
      { text: '', path: '' },
      { text: 'export default {', path: '' },
    ];
    for (const [k, v] of Object.entries(look ? partCur(p, r) : withoutLook(partCur(p, r)))) if (v !== undefined) emit(v, [k], IDENT.test(k) ? k : lit(k), '  ', out);
    out.push({ text: `} satisfies ${type};`, path: '' });
    return out.map((l) => l.text).join('\n') + '\n';
  };

  const markPartCode = (m: CodeModule, text: string, p: PartRef) => {
    if (!code) return null;
    const res = m.parseObjectSource(text);
    if (!res.ok) {
      code.ed.setDiagnostics([{ from: res.error.from, to: res.error.to, severity: 'error', message: res.error.message }]);
      return res;
    }
    code.spans = res.spans;
    const first = res.spans.values().next().value ?? { from: 0, to: 0 };
    const where = (path: string) => {
      for (let p = path; p; p = p.includes('.') ? p.slice(0, p.lastIndexOf('.')) : '') if (res.spans.has(p)) return res.spans.get(p)!;
      return first;
    };
    code.ed.setDiagnostics(partIssues(p).map((i) => m.issueDiagnostic(text, where(joinPath(i.path)), i, res.spans.has(joinPath(i.path)))));
    return res;
  };

  const applyPartCode = async (text: string, keep = false): Promise<string | null> => {
    const m = await loadCode();
    const p = open;
    if (!code || code.key !== viewKey() || p.kind === 'unit') return 'The Code tab closed.';
    const res = markPartCode(m, text, p);
    if (!res) return 'The Code tab closed.';
    if (!res.ok) return onLine(text, res.error);
    const next = keep ? keepLook(res.value as PartDef, partCur(p)) : (res.value as PartDef);
    if (same(next, partBase(p))) partEdits.delete(partKey(p));
    else partEdits.set(partKey(p), next);
    version++;
    saveParts();
    renderLeft();
    renderRight();
    renderTitle();
    markPartCode(m, text, p);
    return null;
  };

  const renderPartCode = (p: PartRef): HTMLElement => {
    code?.ed.destroy();
    code = null;
    const host = h('div', { class: 'ed-cm' }, loader());
    const forKey = viewKey();
    void loadCode().then((m) => {
      if (disposed || !host.isConnected || forKey !== viewKey()) return;
      const ed = m.mountCodeEditor(
        host,
        partSource(p),
        (text) => {
          window.clearTimeout(codeTimer);
          codeTimer = window.setTimeout(() => void applyPartCode(text), 180);
        },
        m.codex({ kind: 'default', spec: PART_SPEC[p.kind], ids: raceIdsOf }),
      );
      code = { key: forKey, ed, spans: new Map() };
      markPartCode(m, ed.text(), p);
      foldArt();
    });
    return host;
  };

  const renderPartMain = (p: PartRef) => {
    renderTitle();
    if (code && code.key === viewKey() && main.contains(code.ed.view.dom)) {
      if (code.ed.text() !== partSource(p)) {
        const text = code.ed.text();
        void loadCode().then((m) => {
          const res = m.parseObjectSource(text);
          if (!code) return;
          if (!res.ok || !same(res.value, partCur(p))) code.ed.setText(partSource(p));
          markPartCode(m, code.ed.text(), p);
        });
      }
      return;
    }
    const pane = h('div', { class: 'ed-pane code' }, renderPartCode(p));
    main.replaceChildren(edHead(title, codeBar), pane);
  };

  const raceOwnId = () => String(partCur(raceFile(raceId)).id ?? raceId);
  /** Why the open race can't be published under its id, or null. */
  const raceIdProblem = (): string | null => {
    const id = raceOwnId();
    if (!SLUG_RE.test(id)) return 'id: a-z, 0-9 and -';
    if (RACE_IDS.includes(id) && !races.has(id)) return `'${id}' is taken: give the race your own id`;
    return null;
  };

  /** Publishes the whole race, from any of its files. */
  const raceButton = () => {
    const raceErrors = [...evaluate().issues.values()].flat().filter((i) => i.severity === 'error').length;
    const why = raceIdProblem() ?? (raceErrors ? `${raceErrors} problem${raceErrors === 1 ? '' : 's'} in this race` : null);
    return publishButton(app, why, async () => {
      const id = raceOwnId();
      return (await app.arena.publishCreation({ kind: 'race', id, content: JSON.stringify({ ...composed(), id }), format: 'json' })).version;
    }, () => renderRight());
  };

  const raceIdsOf = (to: RefTo) => Object.keys(composed()[to]);

  const deleteRace = () => {
    const own = (k: string) => k.startsWith(`${raceId}:`);
    for (const m of [drafts, partEdits]) for (const k of [...m.keys()]) if (own(k)) m.delete(k);
    saved = Object.fromEntries(Object.entries(saved).filter(([k]) => !own(k)));
    savedParts = Object.fromEntries(Object.entries(savedParts).filter(([k]) => !own(k)));
    forks.delete(raceId);
    races.delete(raceId);
    saveForks();
    save();
    saveParts();
    raceId = raceIds()[0] ?? '';
    open = raceFile(raceId);
    version++;
    renderAll();
  };

  /** The race file previews as its tech tree; a click opens that unit or building. */
  const techTree = (): HTMLElement | null => {
    try {
      return renderTechTree(composed(), h('b', {}, raceName(raceId)), (def) => {
        app.audio.ui('click');
        open = { kind: def.kind === 'building' ? 'building' : 'unit', id: def.key };
        renderAll();
      });
    } catch {
      // the race mid-edit may not adapt yet; its issues say why
      return null;
    }
  };

  const renderPartRight = (p: PartRef) => {
    const race = p.kind === 'race';
    fillSide(
      right,
      [race ? techTree() : stage(), issueChips(partIssues(p)), changesList(partBase(p), partCur(p)), p.kind === 'building' ? info(true, p.id) : null],
      [raceButton()],
      race,
    );
  };

  const PART_ICON: Record<PartKind, IconId> = { race: 'race', building: 'building', research: 'research' };
  const renderTitle = () => {
    const o = open;
    if (o.kind !== 'unit') return setTitle(title, String(partCur(o).name ?? o.id), icon(PART_ICON[o.kind], 16));
    const def = cur(o.id);
    setTitle(title, String(def.name ?? o.id), tierBadge(def.tier));
  };

  const renderMain = () => {
    if (botMode) {
      if (code) {
        code.ed.destroy();
        code = null;
      }
      return bots.main(main, title);
    }
    if (!races.has(raceId)) {
      code?.ed.destroy();
      code = null;
      title.replaceChildren();
      main.replaceChildren(noneYet('race', newRace));
      return;
    }
    const o = open;
    if (o.kind !== 'unit') return renderPartMain(o);
    renderTitle();
    if (code && code.key === viewKey() && main.contains(code.ed.view.dom)) {
      void syncCode();
      return;
    }
    const pane = h('div', { class: 'ed-pane code' }, renderCode(o.id));
    main.replaceChildren(edHead(title, codeBar), pane);
  };

  // ------------------------------------------------------------ right: stage, budget, checks, price, actions

  const issueChips = (issues: EditorIssue[]): HTMLElement =>
    h(
      'div',
      { class: 'ed-checks' },
      ...(issues.length
        ? issues.map((i) =>
            h(
              'span',
              { class: 'ed-issue ' + i.severity, tabindex: 0, 'data-tip': `${i.message}${i.fix ? `\n→ ${i.fix}` : ''}` },
              icon(i.severity === 'error' ? 'cancel' : 'warn'),
              h('code', {}, i.code),
            ),
          )
        : [h('span', { class: 'ed-issue ok' }, icon('check'), h('code', {}, '0'))]),
    );

  /** Every value that differs from `base` (the file as opened when it has no base), art left to the stage. A value that just changed flashes. */
  const opened = new Map<string, unknown>();
  let shown = new Map<string, string>();
  let shownFor = '';
  const changesList = (base: unknown, now: unknown): HTMLElement | null => {
    const at = viewKey();
    if (!opened.has(at)) opened.set(at, clone(now));
    const list = changedLeaves(base ?? opened.get(at), now);
    const prev = shownFor === at ? shown : new Map(list.map((c) => [c.path, fmt(c.to)]));
    shown = new Map(list.map((c) => [c.path, fmt(c.to)]));
    shownFor = at;
    for (const c of list) {
      const k = prev.get(c.path) === fmt(c.to) ? null : stageKeyOf(c.path);
      if (k) pulses.set(k, performance.now());
    }
    if (!list.length) return null;
    return h(
      'div',
      { class: 'ed-changes' },
      ...list.map((c) => h('div', { class: 'ed-change' + (prev.get(c.path) === fmt(c.to) ? '' : ' ed-flash') }, h('code', {}, c.path), h('span', { class: 'muted' }, fmt(c.from)), icon('move', 12), h('b', {}, fmt(c.to)))),
    );
  };

  const renderRight = () => {
    if (botMode) return bots.right(right);
    if (!races.has(raceId)) return right.replaceChildren();
    renderCodeBar();
    const o = open;
    if (o.kind !== 'unit') return renderPartRight(o);
    const u = o.id;
    const ev = evaluate();
    const p = ev.prices.get(u);
    const issues = (ev.issues.get(u) ?? []).filter((i) => i.severity !== 'info');
    const ratio = p?.budget ?? 0;
    const C = 2 * Math.PI * 44;
    const color = ratio > 1.0001 ? 'var(--bad)' : ratio > 0.9 ? 'var(--warn)' : 'var(--good)';
    const ring = h('div', {
      class: 'ed-ring',
      'data-tip': `Strength ${p?.value ?? 0} of ${Math.round(K.valuePerSupply * cur(u).supply)} allowed for ${cur(u).supply} supply.\nOver 100% fails SW3007.`,
      tabindex: 0,
      html: `<svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="44" fill="none" stroke="rgba(96,168,224,.22)" stroke-width="10"/><circle cx="55" cy="55" r="44" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" transform="rotate(-90 55 55)" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - Math.min(1, ratio))}"/><text x="55" y="62" text-anchor="middle">${Math.round(ratio * 100)}%</text></svg>`,
    });
    const checks = issueChips(issues);
    const publish = publishButton(app, issues.some((i) => i.severity === 'error') ? 'Fix the problems first' : null, async () => (await app.arena.publishCreation({ kind: 'unit', id: u, content: source(u), format: 'ts' })).version, () => renderRight());
    fillSide(right, [stage(), h('div', { class: 'ed-score' }, ring, checks), changesList(isNew(u) ? undefined : baseDef(u), cur(u)), info(false, u)], [publish]);
  };

  const bots = createBotMode({
    app,
    loadCode,
    raceDef: (id) => (races.has(id) ? composed(id) : RACES[id]?.data ?? null),
    testRaces,
    idHere,
    keyOf,
    raceItems,
    noneYet,
    typist,
    point: (sel) => moveCursor(right.querySelector<HTMLElement>(sel)),
    raceErrors: (id) => (races.has(id) ? [...evaluate(id).issues.values()].flat().filter((i) => i.severity === 'error').length : 0),
    openRace: (id) => {
      botMode = false;
      raceId = id;
      open = raceFile(id);
      renderAll();
    },
    owner,
    mine: () => mineBots,
    reloadMine: () => void loadMine(),
    rerender: () => renderAll(),
  });

  /** Your published races and bots, from your branch. */
  const loadMine = async () => {
    const me = owner();
    const mine = me && (await ownContent(me).catch(() => null));
    if (mine) {
      for (const r of mine.races) if (!races.has(r.id)) races.set(r.id, r);
      mineBots = mine.bots;
      restoreDrafts();
      restoreParts();
      version++;
      if (awaited || !races.has(raceId)) {
        awaited = false;
        raceId = start?.race && races.has(start.race) ? start.race : raceIds()[0] ?? '';
        open = startFile();
      }
    }
    bots.settle();
    renderAll();
  };

  const renderAll = () => {
    if (disposed) return;
    renderLeft();
    renderMain();
    renderRight();
    syncWiki();
    if (root.isConnected && !awaited) app.locate(editorAddress(botMode ? { bot: bots.slot() } : { race: raceId, ...(open.kind === 'unit' ? { unit: open.id } : {}) }));
  };

  renderHead();
  renderAll();
  if (start?.newBot) bots.create();
  else if (start?.bot) bots.openSlot(start.bot);
  else if (start?.newRace) newRace();
  void loadMine();

  return {
    el: root,
    dispose: () => {
      disposed = true;
      link?.close();
      closeConnect?.(true);
      code?.ed.destroy();
      bots.dispose();
      window.clearTimeout(codeTimer);
    },
  };
}
