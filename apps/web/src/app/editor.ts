// Editor: edit any unit or part of a race as code, checked and priced live by the real
// @slopwar/check rules. A coding agent can pair over MCP (127.0.0.1 bridge) and edit here too:
// every step lands in an activity rail the player can pause and undo.

import { type BotCatalogEntry, type BuildingDef, type RaceDef, type Sprite as Art, type UnitDef } from '@slopwar/api';
import { SLUG_RE, composeRaceWithUnit } from '@slopwar/check/compose.ts';
import { Issues } from '@slopwar/check/issues.ts';
import { K, priceRace } from '@slopwar/check/pricing.ts';
import { checkRace } from '@slopwar/check/rules.ts';
import { BUILDING, RACE, RESEARCH, UNIT, validate, type Obj, type RefTo, type Spec } from '@slopwar/check/schema.ts';
import { ABILITY_DEFS, RACES, RACE_IDS, baseRaceIds } from '@slopwar/engine/data/index.ts';
import { adaptRace, type AdaptedRace } from '@slopwar/engine/data/adapter.ts';
import { entityInfo } from '../components/entity-panel.ts';
import type { RaceId } from '@slopwar/engine/data/types.ts';
import type { EditorFile, EditorIssue, EditorPrice, EditorState, FieldChange, FileRef, Json, MatchArgs, ReportArgs, UnitSummary } from '@slopwar/mcp/protocol.ts';
import { drawIcon } from '../render/sprites.ts';
import { AgentLink, type AgentStatus } from '../net/agent-link.ts';
import { ownContent } from '../net/content.ts';
import type { CodeEditor, Span } from './code-editor.ts';
import type { App } from './app.ts';
import { openAuthModal } from './auth.ts';
import { createBotMode } from './editor-bot.ts';
import { agentLogo, agentStack } from '../components/agent-logos.ts';
import { emblemCanvas, emblemSprite } from '../components/emblem.ts';
import { codeBar as codeBarOf, edHead, edRow, edSection, edTabs, fillSide, freeId, resetItems, setTitle, slugOf, tierBadge } from './editor-shell.ts';
import { openCreate } from '../components/create-modal.ts';
import { stageTeam, teamPicker } from '../components/team-picker.ts';
import { renderTechTree } from './techtree.ts';
import { openMenu } from '../components/context-menu.ts';
import { copyable } from '../components/copyable.ts';
import { entityStage, stageKeyOf, type StageDef, type StageKey } from '../components/entity-stage.ts';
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
import { icon as uiIcon } from '../components/icon.ts';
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

// ------------------------------------------------------------------ icons

const svg = (body: string, vb = '0 0 24 24') => `<svg class="ed-ic" viewBox="${vb}" aria-hidden="true">${body}</svg>`;
const ICONS = {
  hp: svg('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="#ff6b5e"/>'),
  armor: svg('<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z" fill="#9fb4c8"/>'),
  shields: svg('<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z" fill="none" stroke="#66e6ff" stroke-width="2.2"/>'),
  speed: svg('<path d="M4 16h4l3-6 3 8 2-4h4" fill="none" stroke="#4ecbff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'),
  sight: svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" fill="none" stroke="#c7dcf0" stroke-width="1.8"/><circle cx="12" cy="12" r="3" fill="#c7dcf0"/>'),
  damage: svg('<path d="M14 3l7 7-9 9-3 1 1-3zM5 19l3-3" fill="none" stroke="#ffbe4a" stroke-width="2" stroke-linejoin="round"/>'),
  cooldown: svg('<circle cx="12" cy="12" r="8" fill="none" stroke="#ffbe4a" stroke-width="2"/><path d="M12 8v5l3 2" stroke="#ffbe4a" stroke-width="2" fill="none" stroke-linecap="round"/>'),
  range: svg('<circle cx="12" cy="12" r="8" fill="none" stroke="#c792ea" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="#c792ea"/>'),
  supply: svg('<rect x="4" y="6" width="16" height="13" rx="2" fill="none" stroke="#e6f0fa" stroke-width="2"/><path d="M8 6V4h8v2" stroke="#e6f0fa" stroke-width="2" fill="none"/>'),
  tier: svg('<path d="M4 18h16M6 14h12M8 10h8M10 6h4" stroke="#e6f0fa" stroke-width="2" stroke-linecap="round"/>'),
  size: svg('<rect x="3" y="11" width="6" height="6" fill="none" stroke="#e6f0fa" stroke-width="1.8"/><rect x="11" y="5" width="10" height="12" fill="none" stroke="#e6f0fa" stroke-width="1.8"/>'),
  minerals: svg('<path d="M12 2l6 8-6 12-6-12z" fill="#4ecbff"/>'),
  gas: svg('<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z" fill="#4be86b"/>'),
  time: svg('<circle cx="12" cy="12" r="8" fill="none" stroke="#9fb4c8" stroke-width="2"/><path d="M12 8v5l3 2" stroke="#9fb4c8" stroke-width="2" fill="none" stroke-linecap="round"/>'),
  check: svg('<path d="M5 12l5 5 9-10" fill="none" stroke="#74ff82" stroke-width="2.6" stroke-linecap="round"/>'),
  x: svg('<circle cx="12" cy="12" r="9" fill="#ff5447"/><path d="M9 9l6 6M15 9l-6 6" stroke="#2a1014" stroke-width="2.4"/>'),
  warn: svg('<path d="M12 3l10 18H2z" fill="#f5c84c"/><path d="M12 10v5M12 17.5v.5" stroke="#2a2008" stroke-width="2.2" stroke-linecap="round"/>'),
  agent: svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" fill="#c792ea"/><circle cx="18" cy="18" r="2" fill="#c792ea"/>'),
  undo: svg('<path d="M9 7L4 12l5 5M4 12h10a5 5 0 0 1 0 10h-2" fill="none" stroke="#9fb4c8" stroke-width="2" stroke-linecap="round"/>'),
  select: svg('<path d="M5 4l13 7-6 1.5L9 19z" fill="#c792ea"/>'),
  code: svg('<path d="M9 7l-5 5 5 5M15 7l5 5-5 5" fill="none" stroke="#e6f0fa" stroke-width="2" stroke-linecap="round"/>'),
  reset: svg('<path d="M5 12a7 7 0 1 0 2-5" fill="none" stroke="#e6f0fa" stroke-width="2"/><path d="M5 4v4h4" fill="none" stroke="#e6f0fa" stroke-width="2"/>'),
  browser: svg('<rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 9h18" stroke="currentColor" stroke-width="2"/><circle cx="6.5" cy="6.5" r=".9" fill="currentColor"/><circle cx="9.5" cy="6.5" r=".9" fill="currentColor"/>'),
  trash: svg('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" fill="none" stroke="#e6f0fa" stroke-width="2" stroke-linejoin="round"/>'),
  plus: svg('<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'),
  edit: svg('<path d="M4 20h4L19 9l-4-4L4 16z" fill="none" stroke="#e6f0fa" stroke-width="2" stroke-linejoin="round"/>'),
} as const;
type IconId = keyof typeof ICONS;
const icon = (id: IconId): HTMLElement => h('span', { class: 'ed-icon', html: ICONS[id] });

/** A race's own entries besides units. `race` is its top-level fields (name, mechanics, ...). */
type PartKind = 'race' | 'building' | 'research';
type PartRef = { kind: PartKind; id: string };
/** The open file: a unit, or a race file (its own fields, a building or a research). */
type Open = { kind: 'unit'; id: string } | PartRef;
const raceFile = (r: string): PartRef => ({ kind: 'race', id: r });
const NO_UNIT = 'No unit is open: pass unit, or select one first.';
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
  if (keys[0] === 'art' || keys[0] === 'sound') throw new Error('Art and sound are edited in code, not here.');
  const out = clone(def);
  let cur = out as Record<string | number, unknown>;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i]!;
    let next = cur[k];
    if (next === undefined || next === null) {
      if (value === null) return out;
      next = typeof keys[i + 1] === 'number' ? [] : {};
      cur[k] = next;
    }
    if (typeof next !== 'object') throw new Error(`'${joinPath(keys.slice(0, i + 1))}' is ${JSON.stringify(next)}, not an object.`);
    cur = next as Record<string | number, unknown>;
  }
  const last = keys[keys.length - 1]!;
  if (value === null) {
    if (Array.isArray(cur) && typeof last === 'number') cur.splice(last, 1);
    else delete cur[last];
  } else cur[last] = value;
  return out;
}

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

/** Fields that only make the look: long, shown on the stage, and left out of an agent's read unless it asks. */
const LOOK = ['art', 'sound', 'emblem'];
const withoutLook = <T extends object>(d: T): T => Object.fromEntries(Object.entries(d).filter(([k]) => !LOOK.includes(k))) as T;
/** `next`, with the look fields it leaves out taken from `now`. */
const keepLook = <T extends object>(next: T, now: object): T => {
  const out: Record<string, unknown> = { ...next };
  for (const [k, v] of Object.entries(now)) if (LOOK.includes(k) && !(k in out)) out[k] = v;
  return out as T;
};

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

/** Rail steps use the shared icon set so they share one colour. */
type StepIcon = 'folder' | 'eye' | 'edit' | 'reset' | 'play' | 'replay';
interface Step {
  icon: StepIcon;
  text: string;
  live: boolean;
  undo?: () => void;
  undone?: boolean;
}

/** Where the Editor opens: a race and unit of yours, a house unit to copy, or a new race. */
const ECONOMY = new Set(['townhall', 'supply', 'gas']);
/** The economy core of `base`: its worker, town hall, and the supply and gas buildings that need nothing. */
function emptyRace(base: RaceDef): RaceDef {
  const keep = Object.entries(base.buildings).filter(([k, b]) => k === base.townhall || (ECONOMY.has(b.role) && !b.requires?.length && !b.upgradeOf));
  return {
    ...base,
    units: { [base.worker]: base.units[base.worker]! },
    buildings: Object.fromEntries(keep.map(([k, b]) => [k, { ...b, trains: b.trains?.filter((u) => u === base.worker) }])),
    research: {},
  };
}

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
  /** Races you can fork from: the house races and every race you have. */
  const forkable = (): RaceDef[] => [...new Map([...baseRaceIds().map((id) => [id, RACES[id]!.data] as const), ...races]).values()];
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
  let botMode = false;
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

  /** A new unit file `stem` (or a free variant) in the open race. */
  const addUnit = (stem: string, unit: Def) => {
    const id = freeId(stem, (x) => !!composed().units[x] || !!races.get(raceId)!.units[x]);
    open = { kind: 'unit', id };
    drafts.set(key(id), { unit });
    version++;
    save();
  };

  /** A unit from another race trains at a building of this one. */
  const fitUnit = (u: Def): Def => (u.from && !composed().buildings[u.from] ? { ...u, from: composed().townhall } : u);
  const emptyUnit = (d: Def, name: string): Def =>
    fitUnit({ name, desc: name, tier: 1, supply: 1, hp: 40, armor: 0, ...(composed().mechanics.sustain === 'shields' ? { shields: 20 } : {}), speed: d.speed, sight: d.sight, size: d.size, attributes: d.attributes, art: d.art, ...(d.from ? { from: d.from } : {}), ...(d.air ? { air: true } : {}) } as Def);

  const allRaces = (): RaceDef[] => forkable().map((r) => (races.has(r.id) ? composed(r.id) : r));
  const afterCreate = () => {
    renderAll();
    return null;
  };

  const newRace = () =>
    openCreate(app, {
      title: 'New race',
      icon: 'race',
      name: 'My Race',
      art: { items: () => [...baseRaceIds().map((r) => ({ key: r, tip: raceName(r), face: (px: number) => [emblem(r, px)] })), { key: '', tip: 'Draw it later in Code or with an agent', face: (px: number) => [uiIcon('code', px * 0.6)] }], cur: baseRaceIds()[0]! },
      from: { items: raceItems(forkable().map((r) => r.id)), cur: baseRaceIds()[0]! },
      create: (m) => {
        addRace(slugOf(m.name), m.name, m.empty ? m.art || baseRaceIds()[0]! : m.from, m.empty, m.art);
        return afterCreate();
      },
    });

  /** A new race `stem` (or a free variant): a copy of `from`, or its skeleton when `empty`. */
  const addRace = (stem: string, name: string, from: string, empty: boolean, art = '') => {
    const base = races.has(from) ? composed(from) : RACES[from]!.data;
    const id = freeId(stem, (x) => races.has(x) || RACE_IDS.includes(x));
    const race = { ...clone(empty ? emptyRace(base) : base), id, name, emblem: art ? emblemSprite(art as RaceId) : { parts: [] } };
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
        items: all.map((x) => ({ key: x.key, face: (px: number) => pickFace(x.art ? thumb(x.art, px) : uiIcon('research', px * 0.7), String(x.def.name), x.race) })),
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
    if (!races.has(raceId)) throw new Error('No race of yours is open. write_file a race with a new id, or the player starts one with + in the race strip.');
    const ev = evaluate();
    const unit = open.kind === 'unit' ? open.id : null;
    const units: UnitSummary[] = Object.entries(composed().units).map(([id, u]) => ({
      id,
      name: u.name,
      tier: u.tier,
      edited: isEdited(id),
      errors: (ev.issues.get(id) ?? []).filter((i) => i.severity === 'error').length,
    }));
    const rd = composed();
    return {
      race: raceId,
      races: raceIds(),
      units,
      buildings: Object.keys(rd.buildings),
      research: Object.keys(rd.research),
      bots: bots.slots(),
      unit,
      def: unit ? (clone(withoutLook(cur(unit))) as { [k: string]: Json }) : null,
      price: unit ? ev.prices.get(unit) ?? null : null,
      issues: unit ? ev.issues.get(unit) ?? [] : [],
    };
  };

  // ------------------------------------------------------------ DOM skeleton

  const root = h('div', { class: 'screen ed-screen' });
  let head = h('header', {});
  const left = h('nav', { class: 'ed-left rts-bezel', 'aria-label': 'Units' });
  const main = h('section', { class: 'ed-main rts-bezel' });
  const right = h('aside', { class: 'ed-right rts-bezel' });
  const cursor = h('div', { class: 'ed-cursor', html: `${ICONS.select}<span class="ed-cursor-tag"></span>` });
  root.append(head, h('div', { class: 'ed-body' }, left, main, right), cursor);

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
  const stage = () => entityStage(app, stageDef, glow);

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
  let follow = true;
  const steps: Step[] = [];

  const agentName = () => link?.agent || 'Agent';

  const team = teamPicker(() => renderAll());
  const renderHead = () => {
    const status = link?.status;
    const chip =
      link && status === 'paired'
        ? h(
            'div',
            { class: 'ed-agent-chip' + (paused ? ' paused' : ''), title: paused ? 'Paused' : 'Connected' },
            h('span', { class: 'ed-pulse' }),
            icon('agent'),
            h('b', {}, agentName()),
          )
        : link
          ? h('button', { type: 'button', class: 'mbtn compact ed-connect', onclick: openConnect }, icon('agent'), link.code, status === 'unreachable' ? uiIcon('warn', 14) : loader())
          : h('button', { type: 'button', class: 'mbtn primary compact ed-connect', onclick: openConnect }, 'Connect', agentStack(18));
    const spec = h('button', { type: 'button', class: 'mbtn compact', onclick: openSpec }, uiIcon('book', 14), 'Spec');
    const next = pageHead(app, 'Editor', () => app.leave(), team, wiki, spec, chip);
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
    const copy = h('button', { type: 'button', class: 'chip-btn ed-cmd-copy', 'data-tip': 'Copy', onclick: () => void navigator.clipboard?.writeText(client.text).then(() => copy.replaceChildren(uiIcon('check', 14))) }, uiIcon('copy', 14));
    const cmd = h(
      'div',
      { class: 'ed-cmd' + (client.file ? ' file' : '') },
      client.file ? h('span', { class: 'ed-cmd-file', tabindex: 0, ...(client.tip ? { 'data-tip': client.tip } : {}) }, client.file, client.tip ? h('span', { class: 'ed-help' }, '?') : null) : h('span', { class: 'muted' }, '$'),
      h('code', {}, client.text),
      copy,
    );
    const clients = h(
      'div',
      { class: 'seg-tabs ed-clients' },
      ...MCP_CLIENTS.map((c) =>
        h(
          'button',
          {
            type: 'button',
            class: c.id === client.id ? 'active' : '',
            onclick: () => {
              mcpClient = c.id;
              localStorage.setItem(MCP_CLIENT_KEY, c.id);
              renderConnect();
            },
          },
          agentLogo(c.logo, 14),
          c.label,
        ),
      ),
    );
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
                icon('browser'),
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
    const r = botMode ? bots.testRace() : forks.get(raceId)?.from ?? raceId;
    return (RACES[r] ? r : baseRaceIds()[0]!) as RaceId;
  };
  const wiki = h('button', { type: 'button', class: 'mbtn compact', onclick: () => { app.audio.ui('click'); app.wikiOverlay(wikiRace()); } });
  const syncWiki = () => wiki.replaceChildren(emblemCanvas(wikiRace(), 16), 'Wiki');

  function openSpec(): void {
    app.audio.ui('click');
    const spec = botMode ? renderBotSpec(app) : renderSpec(app);
    openModal(app, 'modal-wide ed-spec-box', [uiIcon('book'), ' Spec'], [spec.el], { head: [spec.nav] });
  }

  function openConnect(): void {
    app.audio.ui('click');
    if (!link) {
      link = new AgentLink(handlers, (s: AgentStatus) => {
        renderConnect();
        renderHead();
        if (s === 'paired') {
          renderRight();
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

  /** Glide the agent's cursor to `el`, unless the player turned Follow off. */
  const moveCursor = async (el: Element | null, dur = 650) => {
    if (!el || !follow) return;
    const r = el.getBoundingClientRect();
    cursor.querySelector('.ed-cursor-tag')!.textContent = agentName();
    cursor.classList.add('on');
    cursor.style.transition = `transform ${dur}ms cubic-bezier(.3,.7,.2,1)`;
    cursor.style.transform = `translate(${r.left + Math.min(r.width - 10, 28)}px, ${r.top + r.height / 2 - 6}px)`;
    await sleep(dur + 60);
  };
  const flash = (el: Element | null) => {
    if (!el) return;
    el.classList.remove('ed-flash');
    void (el as HTMLElement).offsetWidth;
    el.classList.add('ed-flash');
  };
  const scrollTo = (el: Element | null) => el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

  const pushStep = (s: Step) => {
    steps.push(s);
    if (steps.length > 60) steps.shift();
    renderRail();
  };

  /** The code line `path` is on, once the editor has caught up. */
  const targetFor = async (path: string): Promise<HTMLElement | null> => {
    await sleep(30);
    const at = code?.spans.get(path);
    return at ? code!.ed.lineAt(at.from) : null;
  };

  const agentSet = async (change: FieldChange) => {
    await waitIfPaused();
    const o = open;
    if (o.kind !== 'unit') throw new Error(NO_UNIT);
    const u = o.id;
    const { path, value } = change;
    const from = getPath(cur(u), path) as Json | undefined;
    const step: Step = { icon: 'edit', text: `${path} ${fmt(from)} → ${fmt(value)}`, live: true };
    pushStep(step);
    const el = await targetFor(path);
    scrollTo(el);
    if (el) await moveCursor(el);
    write(u, path, value);
    renderAll();
    const after = await targetFor(path);
    flash(after);
    step.live = false;
    const r = raceId;
    step.undo = () => {
      const keep = raceId;
      raceId = r;
      write(u, path, from === undefined ? null : from);
      raceId = keep;
      step.undone = true;
      renderAll();
    };
    renderRail();
    await sleep(250);
  };

  const handlers = {
    state: async () => state(),
    select: async (f: FileRef) => {
      await openFile(f, 'open');
      if (f.kind === 'bot') await bots.openFile(f.id);
      cursor.classList.remove('on');
      return state();
    },
    set: async ({ changes }: { changes: FieldChange[] }) => {
      for (const c of changes) await agentSet(c);
      cursor.classList.remove('on');
      return state();
    },
    reset: async () => {
      await waitIfPaused();
      if (open.kind !== 'unit') throw new Error(NO_UNIT);
      const u = open.id;
      pushStep({ icon: 'reset', text: `reset ${u}`, live: false });
      resetUnit(u);
      renderAll();
      return state();
    },
    match: async (args: MatchArgs) => {
      const step: Step = { icon: 'play', text: `test match vs ${args.vs ?? 'commander'}`, live: true };
      pushStep(step);
      try {
        if (args.bot && bots.slots().includes(args.bot)) await handlers.select({ kind: 'bot', id: args.bot });
        else if (!botMode) {
          await moveCursor(left.querySelector('[data-tab="bots"]'));
          botMode = true;
          renderAll();
        }
        return (await bots.play(args)).report;
      } finally {
        step.live = false;
        renderRail();
      }
    },
    report: async ({ match, player }: ReportArgs) => {
      pushStep({ icon: 'replay', text: `report ${match}`, live: false });
      const m = (await app.arena.fetchArena(true)).matches.find((x) => x.id === match);
      if (!m) throw new Error(`No match '${match}'. Ids are in the digest email links (replay=...) and the Arena.`);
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
      await openFile(f, 'read');
      if (f.kind === 'bot') return { file: `bots/${f.id}.ts`, source: await bots.openFile(f.id), issues: [] };
      return openedFile(look);
    },
    write: async ({ file: f, source: text }: { file: FileRef; source: string }): Promise<EditorFile> => {
      await openFile(f, 'write');
      if (f.kind === 'bot') {
        if (bots.slots().includes(f.id)) {
          await bots.openFile(f.id);
          await moveCursor(main.querySelector('.cm-editor'));
        }
        const now = await bots.openFile(f.id, text);
        cursor.classList.remove('on');
        return { file: `bots/${f.id}.ts`, source: now, issues: [] };
      }
      for (let i = 0; i < 100 && !(code && code.key === viewKey()); i++) await sleep(30);
      if (!code) throw new Error('The Code tab did not open.');
      await moveCursor(code.ed.view.dom);
      code.ed.setText(text);
      const problem = open.kind === 'unit' ? await applyCode(text, true) : await applyPartCode(text, true);
      // the agent may have left the look out: show the whole file the Editor now holds
      const now = open;
      if (!problem) code.ed.setText(now.kind === 'unit' ? source(now.id) : partSource(now));
      cursor.classList.remove('on');
      const out = openedFile(false);
      return problem ? { ...out, source: text, issues: [{ code: 'SW0000', severity: 'error', message: problem, path: [] }, ...out.issues] } : out;
    },
  };

  /** A file of a race that is not yours (a house race to copy from): its source, not opened. */
  const readOnly = (r: string, f: Exclude<FileRef, { kind: 'bot' }>, look: boolean): EditorFile => {
    const rd = RACES[r]!.data;
    if (f.kind === 'unit') {
      const def = rd.units[f.id];
      if (!def) throw new Error(`Race '${r}' has no unit '${f.id}'. Units: ${Object.keys(rd.units).join(', ')}.`);
      return { file: `${r}/units/${f.id}.ts`, source: unitSource(r, f.id, undefined, look ? (def as Def) : withoutLook(def as Def)), issues: [] };
    }
    if (f.kind === 'race') return { file: `${r}/index.ts`, source: partSource(raceFile(r), r, look), issues: [] };
    const have = f.kind === 'building' ? rd.buildings : rd.research;
    if (!have[f.id]) throw new Error(`Race '${r}' has no ${f.kind} '${f.id}'. Ids: ${Object.keys(have).join(', ')}.`);
    return { file: `${r}/${f.kind === 'building' ? 'buildings' : 'research'}/${f.id}.ts`, source: partSource({ kind: f.kind, id: f.id }, r, look), issues: [] };
  };

  /** Open a file for an agent the way a player would: the cursor glides over the sidebar to it. */
  /** `write` also makes a file that doesn't exist yet. */
  const openFile = async (f: FileRef, verb: 'open' | 'read' | 'write') => {
    const create = verb === 'write';
    const ic = ({ open: 'folder', read: 'eye', write: 'edit' } as const satisfies Record<typeof verb, StepIcon>)[verb];
    await waitIfPaused();
    const at = (sel: string) => left.querySelector(sel);
    if (f.kind === 'bot') {
      if (!botMode) {
        await moveCursor(at('[data-tab="bots"]'));
        botMode = true;
        renderAll();
      }
      await moveCursor(at(`[data-bot="${f.id}"]`));
      pushStep({ icon: ic, text: `${verb} bots/${f.id}`, live: false });
      return;
    }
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
    if (botMode) {
      await moveCursor(at('[data-tab="races"]'));
      botMode = false;
      renderAll();
    }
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
    else if (f.kind === 'unit') addUnit(f.id, { ...clone(open.kind === 'unit' && rd.units[open.id] ? cur(open.id) : (rd.units[rd.worker] as Def)), name: f.id } as Def);
    else addPart(f.kind, f.id, partDef(f.kind, f.kind === 'building' ? (Object.values(rd.buildings)[0] as unknown as Record<string, unknown>) : {}, f.id, true));
    pushStep({ icon: ic, text: `${verb} ${openedFile().file}`, live: false });
    renderAll();
  };

  const openedFile = (look = true): EditorFile => {
    const o = open;
    if (o.kind === 'unit') return { file: `${raceId}/units/${o.id}.ts`, source: source(o.id, look), issues: (evaluate().issues.get(o.id) ?? []).filter((i) => i.severity !== 'info') };
    const name = o.kind === 'race' ? 'index' : `${o.kind === 'building' ? 'buildings' : 'research'}/${o.id}`;
    return { file: `${raceId}/${name}.ts`, source: partSource(o, raceId, look), issues: partIssues(o) };
  };

  // ------------------------------------------------------------ left: races + units

  /** Races a bot can play in Test: yours, then the house ones. */
  /** Your races, then every race Skirmish offers. */
  const testRaces = () => [...new Set([...raceIds(), ...baseRaceIds()])];

  const renderLeft = () => {
    const modes = edTabs(app, [['races', 'race', 'Races'], ['bots', 'bot', 'Bots']] as const, botMode ? 'bots' : 'races', (m) => { botMode = m === 'bots'; renderAll(); });
    modes.classList.add('fill');
    if (botMode) return left.replaceChildren(modes, bots.left());
    if (!races.has(raceId)) return left.replaceChildren(modes, newButton(app, 'New race', newRace));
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
      edSection('Research', 'research', Object.entries(race.research).map(([id, r]) => partRow('research', id, String(r.name ?? id), uiIcon('research', 18))), newButton(app, 'New research', () => newPart('research'))),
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
    code.ed.fold(['art', 'sound'].map((k) => code!.spans.get(k)).filter((x): x is Span => !!x));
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
    if (!res.ok) return res.error.message;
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
    const host = h('div', { class: 'ed-cm' });
    const forKey = viewKey();
    void loadCode().then((m) => {
      if (disposed || !host.isConnected || forKey !== viewKey()) return;
      const ed = m.mountCodeEditor(host, source(u), (text) => {
        window.clearTimeout(codeTimer);
        codeTimer = window.setTimeout(() => void applyCode(text), 180);
      }, { kind: 'unit', ids: raceIdsOf });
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
    if (!fresh) {
      code.ed.setText(source(u));
      markCode(m, code.ed.text(), u);
      foldArt();
    } else markCode(m, code.ed.text(), u);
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
    if (!res.ok) return res.error.message;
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
    const host = h('div', { class: 'ed-cm' });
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
        { kind: 'default', spec: PART_SPEC[p.kind], ids: raceIdsOf },
      );
      code = { key: forKey, ed, spans: new Map() };
      markPartCode(m, ed.text(), p);
      ed.fold(['art', 'sound', 'emblem'].map((k) => code!.spans.get(k)).filter((x): x is Span => !!x));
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
    main.replaceChildren(edHead(null, title, codeBar), pane);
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
    let tree: ReturnType<typeof renderTechTree>;
    try {
      tree = renderTechTree(
        composed(),
        {
          registerStage: (def, _building, cls) => Object.assign(thumb(def.sprite, 28), { className: cls }),
          onInspect: (def) => {
            app.audio.ui('click');
            open = { kind: def.kind === 'building' ? 'building' : 'unit', id: def.key };
            renderAll();
          },
        },
        h('b', {}, raceName(raceId)),
      );
    } catch {
      // the race mid-edit may not adapt yet; its issues say why
      return null;
    }
    disposeTree?.();
    disposeTree = tree.dispose;
    return tree.el;
  };
  let disposeTree: (() => void) | null = null;

  /** The paired agent's steps, with Follow and Pause; on every side panel while it works. */
  const agentPanel = (): HTMLElement | null => {
    if (link?.status !== 'paired') return null;
    renderRail();
    requestAnimationFrame(() => (rail.scrollTop = 1e6));
    return h(
      'div',
      { class: 'ed-agent' },
      h(
        'div',
        { class: 'ed-agent-head' },
        icon('agent'),
        h('b', {}, agentName()),
        h(
          'button',
          {
            type: 'button',
            class: 'chip-btn' + (follow ? ' on' : ''),
            title: 'Follow',
            'aria-pressed': String(follow),
            onclick: () => {
              follow = !follow;
              renderRight();
            },
          },
          uiIcon('eye', 14),
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'chip-btn' + (paused ? ' on' : ''),
            title: paused ? 'Resume' : 'Pause',
            onclick: () => {
              paused = !paused;
              renderHead();
              renderRight();
            },
          },
          uiIcon(paused ? 'play' : 'pause', 14),
        ),
      ),
      rail,
          );
  };

  const renderPartRight = (p: PartRef) => {
    const race = p.kind === 'race';
    fillSide(
      right,
      [race ? techTree() : stage(), issueChips(partIssues(p)), changesList(partBase(p), partCur(p)), p.kind === 'building' ? info(true, p.id) : null, agentPanel()],
      [raceButton()],
      race,
    );
  };

  const PART_ICON: Record<PartKind, string> = { race: 'race', building: 'building', research: 'research' };
  const renderTitle = () => {
    const o = open;
    if (o.kind !== 'unit') return setTitle(title, String(partCur(o).name ?? o.id), uiIcon(PART_ICON[o.kind], 16));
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
      main.replaceChildren(
        h(
          'div',
          { class: 'ed-empty' },
          emblemCanvas(null, 64),
          newButton(app, 'New race', newRace),
          owner() ? null : h('button', { type: 'button', class: 'mbtn compact', onclick: () => openAuthModal(app, { onSuccess: () => void loadMine() }) }, 'Login for your races'),
        ),
      );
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
    main.replaceChildren(edHead(null, title, codeBar), pane);
  };

  // ------------------------------------------------------------ right: stage, budget, checks, price, actions, agent

  const rail = h('div', { class: 'ed-rail' });
  const renderRail = () => {
    rail.innerHTML = '';
    for (const s of steps) {
      rail.appendChild(
        h(
          'div',
          { class: 'ed-railstep' + (s.live ? ' live' : '') + (s.undone ? ' undone' : '') },
          uiIcon(s.icon, 16),
          h('span', { class: 'ed-railtext' }, s.text),
          s.undo && !s.undone
            ? h('button', { type: 'button', class: 'ed-undo', title: 'Undo', 'aria-label': 'Undo', html: ICONS.undo, onclick: () => s.undo?.() })
            : h('span'),
        ),
      );
    }
    rail.scrollTop = 1e6;
  };

  const issueChips = (issues: EditorIssue[]): HTMLElement =>
    h(
      'div',
      { class: 'ed-checks' },
      ...(issues.length
        ? issues.map((i) =>
            h(
              'span',
              { class: 'ed-issue ' + i.severity, tabindex: 0, 'data-tip': `${i.message}${i.fix ? `\n→ ${i.fix}` : ''}` },
              icon(i.severity === 'error' ? 'x' : 'warn'),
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
      ...list.map((c) => h('div', { class: 'ed-change' + (prev.get(c.path) === fmt(c.to) ? '' : ' ed-flash') }, h('code', {}, c.path), h('span', { class: 'muted' }, fmt(c.from)), uiIcon('move', 12), h('b', {}, fmt(c.to)))),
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
    fillSide(right, [stage(), h('div', { class: 'ed-score' }, ring, checks), changesList(isNew(u) ? undefined : baseDef(u), cur(u)), info(false, u), agentPanel()], [publish]);
  };

  const bots = createBotMode({
    app,
    loadCode,
    raceDef: (id) => (races.has(id) ? composed(id) : RACES[id]?.data ?? null),
    testRaces,
    raceItems,
    agentPanel,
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
    if (!me) return;
    try {
      const mine = await ownContent(me);
      for (const r of mine.races) if (!races.has(r.id)) races.set(r.id, r);
      mineBots = mine.bots;
    } catch {
      return;
    }
    restoreDrafts();
    restoreParts();
    version++;
    if (awaited || !races.has(raceId)) {
      awaited = false;
      raceId = start?.race && races.has(start.race) ? start.race : raceIds()[0] ?? '';
      open = startFile();
    }
    renderAll();
  };
  void loadMine();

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
  if (start?.newBot) {
    botMode = true;
    renderAll();
    bots.create();
  } else if (start?.bot) {
    botMode = true;
    bots.openSlot(start.bot);
  } else if (start?.newRace) newRace();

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
