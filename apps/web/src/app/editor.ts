// Editor: tune any unit of any race with sliders, a table or code, checked and priced live by
// the real @slopwar/check rules. A coding agent can pair over MCP (127.0.0.1 bridge) and edit
// here too: its cursor drags the same sliders, every step lands in an activity rail the player
// can pause and undo, so nobody needs to read code to follow along.

import { HOUSE_RACES, TIER_LIMITS, UNIT_BOUNDS, type BotCatalogEntry, type RaceDef, type Size, type Sprite, type UnitDef } from '@slopwar/api';
import { SLUG_RE, composeRaceWithUnit } from '@slopwar/check/compose.ts';
import { Issues } from '@slopwar/check/issues.ts';
import { K, priceRace } from '@slopwar/check/pricing.ts';
import { checkRace } from '@slopwar/check/rules.ts';
import { defaultFor, fieldsOf, infoAt, parseDocs, resolve } from '@slopwar/check/codex.ts';
import { ABILITY, BUILDING, RACE, RESEARCH, UNIT, WEAPON, validate, type Obj, type Spec } from '@slopwar/check/schema.ts';
import typesSource from '../../../../packages/api/src/types.ts?raw';
import { TEAM_COLORS } from '@slopwar/engine/constants.ts';
import { RACES, RACE_IDS } from '@slopwar/engine/data/index.ts';
import type { EditorFile, EditorIssue, EditorPrice, EditorState, FieldChange, FileRef, Json, MatchArgs, ReportArgs, UnitSummary } from '@slopwar/mcp/protocol.ts';
import { drawSprite } from '@slopwar/render';
import { AgentLink, type AgentStatus } from '../net/agent-link.ts';
import { houseRaceList, ownContent } from '../net/content.ts';
import type { CodeEditor, Span } from './code-editor.ts';
import type { App } from './app.ts';
import { openAuthModal } from './auth.ts';
import { createBotMode } from './editor-bot.ts';
import { emblemCanvas } from './emblem.ts';
import { unitSourceUrl } from './source-link.ts';
import { replayReport } from './test-match.ts';
import { h } from './ui.ts';

type Tab = 'guided' | 'table' | 'code';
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
  { id: 'claude', label: 'Claude Code', file: null, tip: null, text: `claude mcp add slop-war -- npx -y ${MCP_PACKAGE}` },
  { id: 'codex', label: 'Codex', file: null, tip: null, text: `codex mcp add slop-war -- npx -y ${MCP_PACKAGE}` },
  {
    id: 'json',
    label: 'Antigravity / Cursor / JSON',
    file: 'mcp.json',
    tip: 'Cursor: ~/.cursor/mcp.json\nAntigravity: its mcp_config.json\nWindsurf, VS Code and others: their MCP config file\nNeeds Node 22+',
    text: MCP_JSON,
  },
] as const;
type McpClientId = (typeof MCP_CLIENTS)[number]['id'];
const STORE_KEY = 'slopwar.editor.drafts.v2';
const LEGACY_STORE_KEY = 'slopwar.editor.drafts.v1';
const MCP_CLIENT_KEY = 'slopwar.editor.mcpClient';
const SIZES: Size[] = ['small', 'medium', 'large', 'massive'];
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

const DOCS = parseDocs(typesSource);
/** Hover text for a unit field: its path, type and range, and what it means. */
const fieldTip = (def: Def, path: string): string => {
  const at = infoAt(UNIT, splitPath(path), def, DOCS);
  return at ? `${path}: ${at.type}${at.doc ? `\n${at.doc}` : ''}` : path;
};
/** Optional unit fields the Guided palette can add; art, sound and links to other ids are left to code. */
const PART_SKIP = new Set(['from', 'morphFrom', 'mergeFrom', 'requires', 'worker', 'sound', 'modes']);
/** A race's own entries besides units. `race` is its top-level fields (name, mechanics, ...). */
type PartKind = 'race' | 'building' | 'research';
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
const FIELD_ICON: Record<string, IconId> = { hp: 'hp', armor: 'armor', shields: 'shields', speed: 'speed', sight: 'sight', damage: 'damage', cooldown: 'cooldown', range: 'range', tier: 'tier', supply: 'supply' };
const niceStep = (min: number, max: number, int?: boolean) => (int ? 1 : 10 ** Math.floor(Math.log10((max - min) / 100 || 0.01)));

const NEW_PART: Record<string, { label: string; make: () => Json }> = {
  weapons: { label: 'weapon', make: () => defaultFor(WEAPON) as Json },
  abilities: { label: 'ability', make: () => ({ ...(defaultFor(ABILITY) as Record<string, Json>), cooldown: 10 }) },
};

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
  for (const p of parts) {
    const v = p.kind === 'race' ? race : (p.kind === 'building' ? race.buildings : race.research)[p.id];
    if (v) validate(v, p.kind === 'race' ? RACE_FIELDS : PART_SPEC[p.kind], issues, v, [], `${p.kind} '${p.id}'`);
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

function unitSource(race: string, id: string, replaces: string | undefined, def: Def): string {
  const out: CodeLine[] = [
    { text: `import { defineUnit } from '@slopwar/api';`, path: '' },
    { text: `import type ${race} from '../races/${race}/index.ts';`, path: '' },
    { text: '', path: '' },
    { text: `export default defineUnit<typeof ${race}>({`, path: '' },
    { text: `  id: ${lit(id)},`, path: '' },
    { text: `  baseRace: ${lit(race)},`, path: '' },
    ...(replaces ? [{ text: `  replaces: ${lit(replaces)},`, path: '' }] : []),
  ];
  emit(def, [], 'unit', '  ', out);
  out.push({ text: '});', path: '' });
  return out.map((l) => l.text).join('\n') + '\n';
}

// ------------------------------------------------------------------ sliders

interface SliderSpec {
  path: string;
  icon: IconId;
  min: number;
  max: number;
  step: number;
}

function slidersFor(def: Def): SliderSpec[] {
  const out: SliderSpec[] = [
    { path: 'supply', icon: 'supply', min: 0.5, max: 8, step: 0.5 },
    { path: 'hp', icon: 'hp', min: UNIT_BOUNDS.hp[0], max: UNIT_BOUNDS.hp[1], step: 5 },
    { path: 'armor', icon: 'armor', min: UNIT_BOUNDS.armor[0], max: UNIT_BOUNDS.armor[1], step: 1 },
  ];
  if (def.shields !== undefined) out.push({ path: 'shields', icon: 'shields', min: 0, max: 500, step: 5 });
  out.push({ path: 'speed', icon: 'speed', min: UNIT_BOUNDS.speed[0], max: UNIT_BOUNDS.speed[1], step: 0.05 });
  out.push({ path: 'sight', icon: 'sight', min: UNIT_BOUNDS.sight[0], max: UNIT_BOUNDS.sight[1], step: 0.5 });
  (def.weapons ?? []).forEach((_, i) => {
    out.push({ path: `weapons.${i}.damage`, icon: 'damage', min: UNIT_BOUNDS.weaponDamage[0], max: UNIT_BOUNDS.weaponDamage[1], step: 1 });
    out.push({ path: `weapons.${i}.cooldown`, icon: 'cooldown', min: UNIT_BOUNDS.weaponCooldown[0], max: 5, step: 0.01 });
    out.push({ path: `weapons.${i}.range`, icon: 'range', min: UNIT_BOUNDS.weaponRange[0], max: UNIT_BOUNDS.weaponRange[1], step: 0.1 });
  });
  return out;
}

const fmt = (v: unknown): string => (typeof v === 'number' ? String(Math.round(v * 100) / 100) : v === undefined ? '∅' : typeof v === 'string' ? v : JSON.stringify(v));
const snap = (v: number, step: number) => Math.round(v / step) * step;

// ------------------------------------------------------------------ screen

interface Step {
  icon: IconId;
  text: string;
  live: boolean;
  undo?: () => void;
  undone?: boolean;
}

export function createEditorScreen(app: App, start?: { race?: string; unit?: string }): { el: HTMLElement; dispose: () => void } {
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
  const forkable = (): RaceDef[] => [...houseRaceList(), ...races.values()];
  /** Emblem of a race: a fork shows the one of the race it came from. */
  const emblem = (r: string, px: number) => emblemCanvas((RACES[r] ? r : forks.get(r)?.from ?? null) as never, px);
  let raceId = start?.race && races.has(start.race) ? start.race : raceIds()[0] ?? '';
  const firstUnit = (r: string) => {
    const units = Object.entries(races.get(r)?.units ?? {}).sort((a, b) => a[1].tier - b[1].tier);
    return (units.find(([, u]) => !u.worker) ?? units[0])?.[0] ?? '';
  };
  let unitId = start?.unit && races.get(raceId)?.units[start.unit] ? start.unit : firstUnit(raceId);
  // a house unit (the Field Manual's ✎) is something to copy into a race of yours
  let picking = (start?.race && !races.has(start.race) ? (races.size ? 'unit' : 'race') : null) as 'race' | 'unit' | null;
  const owner = () => app.arena.session?.handle ?? null;
  let mineBots: BotCatalogEntry[] = [];
  let tab: Tab = 'guided';
  let disposed = false;

  let code: { key: string; ed: CodeEditor; spans: Map<string, Span> } | null = null;

  // drafts: `${race}:${unit id}` -> unit file; art and sound are stored only when they differ from the replaced unit
  const drafts = new Map<string, Draft>();
  const raceUnit = (r: string, id: string | undefined): Def | undefined => (id ? (races.get(r)?.units[id] as Def | undefined) : undefined);
  let saved: Record<string, Draft> = {};
  try {
    const v2 = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null') as Record<string, Draft> | null;
    saved = v2 ?? Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem(LEGACY_STORE_KEY) ?? '{}') as Record<string, Def>).map(([k, unit]) => [k, { replaces: k.split(':')[1], unit }]));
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

  const key = (r = raceId, u = unitId) => `${r}:${u}`;
  const replacesOf = (r = raceId, u = unitId): string | undefined => (drafts.has(key(r, u)) ? drafts.get(key(r, u))!.replaces : u);
  /** The race's own unit this file stands in for; undefined for a new unit. */
  const baseDef = (r = raceId, u = unitId) => raceUnit(r, replacesOf(r, u));
  const cur = (r = raceId, u = unitId): Def => drafts.get(key(r, u))?.unit ?? (races.get(r)!.units[u] as Def);
  const isEdited = (r = raceId, u = unitId) => drafts.has(key(r, u));
  const isNew = (r = raceId, u = unitId) => isEdited(r, u) && !replacesOf(r, u);

  // race parts: edits to a race's own fields, buildings and research, keyed `${race}:${kind}:${id}`
  let part = null as { kind: PartKind; id: string } | null;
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
  const partKey = (r = raceId, p = part!) => `${r}:${p.kind}:${p.id}`;
  const partBase = (r = raceId, p = part!): PartDef => {
    const race = races.get(r) ?? RACES[r]!.data;
    if (p.kind === 'race') {
      const { units: _u, buildings: _b, research: _r, ...own } = race;
      return own as unknown as PartDef;
    }
    return (p.kind === 'building' ? race.buildings : race.research)[p.id] as unknown as PartDef;
  };
  const partCur = (r = raceId, p = part!): PartDef => partEdits.get(partKey(r, p)) ?? partBase(r, p);
  const writePart = (path: string, value: Json, live = false) => {
    const next = setPath(partCur(), path, value);
    if (same(next, partBase())) partEdits.delete(partKey());
    else partEdits.set(partKey(), next);
    version++;
    if (!live) saveParts();
  };
  /** Where the open file lives, for the Code tab. */
  const viewKey = () => (part ? `@${partKey()}` : key());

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
  const putDraft = (unit: Def, replaces = replacesOf(), live = false) => {
    if (replaces === unitId && same(unit, raceUnit(raceId, replaces))) drafts.delete(key());
    else drafts.set(key(), { ...(replaces ? { replaces } : {}), unit });
    version++;
    if (!live) save();
  };
  const write = (path: string, value: Json, live = false) => putDraft(setPath(cur(), path, value), replacesOf(), live);

  /** Rename the current unit file; returns why not, or null. */
  const rename = (next: string, replaces = replacesOf()): string | null => {
    if (next === unitId) return null;
    if (!SLUG_RE.test(next)) return 'a-z, 0-9 and -';
    if (composed().units[next] || (races.get(raceId)!.units[next] && replaces !== next)) return `'${next}' is taken`;
    const d: Draft = drafts.get(key()) ?? { ...(replaces ? { replaces } : {}), unit: cur() };
    const old = key();
    drafts.delete(old);
    unitId = next;
    drafts.set(key(), d);
    if (code?.key === old) code.key = key();
    version++;
    save();
    return null;
  };

  /** A new unit in the open race: a copy of `from` (any race's unit), or of the open one. */
  const addUnit = (from?: { id: string; def: Def }) => {
    const taken = (id: string) => !!composed().units[id] || !!races.get(raceId)!.units[id];
    const stem = from?.id ?? 'new-unit';
    let id = stem;
    for (let i = 2; taken(id); i++) id = `${stem}-${i}`;
    const unit = from ? clone(from.def) : ({ ...clone(cur()), name: 'New Unit' } as Def);
    unitId = id;
    drafts.set(key(), { unit });
    version++;
    save();
  };

  /** A new race of yours, copied from a house race or one of yours (drafts included). */
  const forkRace = (from: string) => {
    const base = races.has(from) ? composed(from) : RACES[from]!.data;
    let id = `my-${from.replace(/^my-/, '')}`;
    for (let i = 2; races.has(id) || RACE_IDS.includes(id); i++) id = `my-${from.replace(/^my-/, '')}-${i}`;
    const race = { ...clone(base), id, name: `My ${base.name.replace(/^My /, '')}` };
    forks.set(id, { from: forks.get(from)?.from ?? from, race });
    saveForks();
    races.set(id, race);
    raceId = id;
    unitId = firstUnit(id);
    part = null;
    picking = null;
    version++;
  };

  /** Back to the race's unit, or gone for a new one. */
  const resetUnit = () => {
    const replaces = replacesOf();
    drafts.delete(key());
    unitId = replaces ?? firstUnit(raceId);
    version++;
    save();
  };

  const source = () => unitSource(raceId, unitId, replacesOf(), cur());

  const state = (): EditorState => {
    if (!races.has(raceId)) throw new Error('No race of yours is open. The player starts one with + in the race strip (a copy of a house race).');
    const ev = evaluate();
    const { art: _a, sound: _s, ...def } = cur();
    const units: UnitSummary[] = Object.entries(composed().units).map(([id, u]) => ({
      id,
      name: u.name,
      tier: u.tier,
      edited: isEdited(raceId, id),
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
      unit: unitId,
      def: clone(def) as { [k: string]: Json },
      price: ev.prices.get(unitId) ?? null,
      issues: ev.issues.get(unitId) ?? [],
    };
  };

  // ------------------------------------------------------------ DOM skeleton

  const root = h('div', { class: 'screen ed-screen' });
  const head = h('header', { class: 'page-head rts-bezel' });
  const left = h('nav', { class: 'ed-left rts-bezel', 'aria-label': 'Units' });
  const main = h('section', { class: 'ed-main rts-bezel' });
  const right = h('aside', { class: 'ed-right rts-bezel' });
  const cursor = h('div', { class: 'ed-cursor', html: `${ICONS.select}<span class="ed-cursor-tag"></span>` });
  root.append(head, h('div', { class: 'ed-body' }, left, main, right), cursor);

  const stageArt = (): Sprite | undefined => {
    if (!part) return cur().art;
    const v = partCur() as Record<string, unknown>;
    if (part.kind === 'research') return composed().units[String(v.unit)]?.art;
    return (part.kind === 'race' ? v.emblem : v.art) as Sprite | undefined;
  };

  // stage canvas, animated
  const stage = h('canvas', { class: 'ed-stage' }) as HTMLCanvasElement;
  let raf = 0;
  const drawStage = (now: number) => {
    if (disposed) return;
    raf = requestAnimationFrame(drawStage);
    const c = stage;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = c.clientWidth;
    const hh = c.clientHeight;
    if (!w || !hh) return;
    if (c.width !== Math.round(w * dpr)) c.width = Math.round(w * dpr);
    if (c.height !== Math.round(hh * dpr)) c.height = Math.round(hh * dpr);
    const ctx = c.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, hh);
    const art = stageArt();
    const hex = TEAM_COLORS[1]?.main ?? '#4ecbff';
    const radius = Math.min(w, hh) / 2 / 1.6;
    ctx.strokeStyle = `${hex}33`;
    ctx.beginPath();
    ctx.arc(w / 2, hh / 2, radius, 0, Math.PI * 2);
    ctx.stroke();
    try {
      if (art) drawSprite(ctx, art, { x: w / 2, y: hh / 2, radius, team: hex, anim: 'idle', time: now / 1000, facing: part ? 0 : (now / 1000) * 0.5 });
    } catch {
      /* art mid-edit */
    }
  };
  raf = requestAnimationFrame(drawStage);

  const thumb = (def: UnitDef, px: number): HTMLCanvasElement => {
    const c = h('canvas', { class: 'ed-thumb' }) as HTMLCanvasElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.height = px * dpr;
    c.style.width = c.style.height = `${px}px`;
    const ctx = c.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    try {
      drawSprite(ctx, def.art, { x: px / 2, y: px / 2, radius: px * 0.36, team: TEAM_COLORS[1]?.main ?? '#4ecbff', anim: 'idle', time: 0, facing: -0.6 });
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

  const renderHead = () => {
    head.innerHTML = '';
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
          ? h('button', { type: 'button', class: 'mbtn compact ed-connect', onclick: openConnect }, icon('agent'), `${link.code} · ${status === 'unreachable' ? '⚠' : '…'}`)
          : h('button', { type: 'button', class: 'mbtn primary compact ed-connect', onclick: openConnect }, icon('agent'), 'Connect agent');
    head.append(
      h(
        'div',
        { class: 'page-head-left' },
        h('button', { type: 'button', class: 'qbtn back-btn', onclick: () => { app.audio.ui('click'); app.back(); } }, '← Back'),
        h('h1', { class: 'page-title' }, 'Editor'),
      ),
      h('div', { class: 'page-head-right' }, chip),
    );
  };

  const connectBody = h('div', { class: 'ed-connect-body' });
  let mcpClient = (localStorage.getItem(MCP_CLIENT_KEY) ?? 'claude') as McpClientId;
  const renderConnect = () => {
    if (!link) return;
    const s = link.status;
    connectBody.innerHTML = '';
    const client = MCP_CLIENTS.find((c) => c.id === mcpClient) ?? MCP_CLIENTS[0];
    const copy = h('button', { type: 'button', class: 'chip-btn ed-cmd-copy', title: 'Copy', onclick: () => void navigator.clipboard?.writeText(client.text).then(() => (copy.textContent = '✓')) }, '⧉');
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
        h('div', { class: 'ed-pair' }, ...[...link.code].map((c) => h('span', {}, c))),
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
            : [h('span', { class: 'ed-pulse' }), h('span', {}, `Tell your agent: pair ${link.code}`)]),
      ),
    );
  };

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
    const box = h(
      'div',
      { class: 'screen overlay modal-backdrop' },
      h(
        'div',
        { class: 'modal-box rts-bezel ed-connect-box' },
        h('div', { class: 'modal-head' }, h('h2', {}, icon('agent'), ' Connect agent'), h('button', { type: 'button', class: 'qbtn', onclick: () => closeConnect?.() }, '✕')),
        connectBody,
      ),
    );
    closeConnect = app.modal(box, { onClose: () => (closeConnect = null) });
  }

  const waitIfPaused = async () => {
    while (paused && !disposed) await sleep(120);
  };

  const moveCursor = async (el: Element | null, dur = 650) => {
    if (!el) return;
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

  /** Where `path` shows in the current tab, switching tab when following the agent. */
  const targetFor = async (path: string): Promise<HTMLElement | null> => {
    const inGuided = slidersFor(cur()).some((s) => s.path === path) || path === 'tier' || path === 'size';
    if (follow && tab !== 'guided' && inGuided) setTab('guided');
    if (follow && tab === 'guided' && !inGuided) setTab('table');
    await sleep(30);
    const q = (sel: string) => main.querySelector<HTMLElement>(sel);
    if (tab === 'guided') return q(`[data-path="${CSS.escape(path)}"]`);
    if (tab === 'table') return q(`tr[data-path="${CSS.escape(path)}"]`) ?? q(`tr[data-path^="${CSS.escape(path)}."]`);
    const at = code?.spans.get(path);
    return at ? code!.ed.lineAt(at.from) : null;
  };

  const agentSet = async (change: FieldChange) => {
    await waitIfPaused();
    const { path, value } = change;
    const from = getPath(cur(), path) as Json | undefined;
    const iconId: IconId = (slidersFor(cur()).find((s) => s.path === path)?.icon ?? (path === 'tier' ? 'tier' : path === 'size' ? 'size' : 'edit'));
    const step: Step = { icon: iconId, text: `${path} ${fmt(from)} → ${fmt(value)}`, live: true };
    pushStep(step);
    const el = await targetFor(path);
    scrollTo(el);
    if (el) await moveCursor(el.querySelector('input, button.on, .ed-val') ?? el);
    if (typeof from === 'number' && typeof value === 'number' && tab === 'guided' && el) {
      // drag: the value glides, the cursor rides the slider thumb
      const input = el.querySelector<HTMLInputElement>('input[type=range]');
      const t0 = performance.now();
      const dur = 850;
      await new Promise<void>((res) => {
        const tick = (t: number) => {
          if (disposed) return res();
          const k = Math.min(1, (t - t0) / dur);
          const e = 1 - Math.pow(1 - k, 3);
          const v = from + (value - from) * e;
          write(path, Math.round(v * 100) / 100, true);
          if (input) {
            input.value = String(v);
            const r = input.getBoundingClientRect();
            const f = (Math.min(Math.max(v, +input.min), +input.max) - +input.min) / (+input.max - +input.min || 1);
            cursor.style.transition = 'none';
            cursor.style.transform = `translate(${r.left + f * r.width - 4}px, ${r.top + 2}px)`;
            const val = el.querySelector('.ed-val');
            if (val) val.textContent = fmt(v);
          }
          renderRight();
          k < 1 ? requestAnimationFrame(tick) : res();
        };
        requestAnimationFrame(tick);
      });
    }
    write(path, value);
    renderAll();
    const after = await targetFor(path);
    flash(after);
    const delta = after?.querySelector<HTMLElement>('.ed-delta');
    if (delta && typeof from === 'number' && typeof value === 'number') {
      delta.textContent = `${value > from ? '+' : ''}${fmt(value - from)}`;
      delta.classList.add('on');
    }
    step.live = false;
    const u = unitId;
    const r = raceId;
    step.undo = () => {
      const keep = { r: raceId, u: unitId };
      raceId = r;
      unitId = u;
      write(path, from === undefined ? null : from);
      raceId = keep.r;
      unitId = keep.u;
      step.undone = true;
      renderAll();
    };
    renderRail();
    await sleep(250);
  };

  const handlers = {
    state: async () => state(),
    select: async ({ race, unit }: { race: string; unit: string }) => {
      await waitIfPaused();
      if (!races.has(race)) throw new Error(`Unknown race '${race}'. Races: ${raceIds().join(', ')}.`);
      const rd = composed(race);
      if (!rd.units[unit]) throw new Error(`Race '${race}' has no unit '${unit}'. Units: ${Object.keys(rd.units).join(', ')}.`);
      pushStep({ icon: 'select', text: `${race} · ${unit}`, live: false });
      if (race !== raceId) {
        await moveCursor(left.querySelector(`[data-race="${race}"]`));
        raceId = race;
        renderAll();
      }
      await moveCursor(left.querySelector(`[data-unit="${unit}"]`));
      unitId = unit;
      part = null;
      renderAll();
      return state();
    },
    set: async ({ changes }: { changes: FieldChange[] }) => {
      for (const c of changes) await agentSet(c);
      cursor.classList.remove('on');
      return state();
    },
    reset: async () => {
      await waitIfPaused();
      pushStep({ icon: 'reset', text: `reset ${unitId}`, live: false });
      await moveCursor(right.querySelector('.ed-reset'));
      resetUnit();
      renderAll();
      return state();
    },
    match: async (args: MatchArgs) => {
      pushStep({ icon: 'agent', text: `test match vs ${args.vs ?? 'commander'}`, live: false });
      return (await bots.run(args)).report;
    },
    report: async ({ match, player }: ReportArgs) => {
      pushStep({ icon: 'agent', text: `report ${match}`, live: false });
      const m = (await app.arena.fetchArena(true)).matches.find((x) => x.id === match);
      if (!m) throw new Error(`No match '${match}'. Ids are in the digest email links (replay=...) and the Arena.`);
      const sides = [m.challenger, m.defender] as const;
      const me = player ?? app.arena.session?.handle;
      let pi = sides.findIndex((s) => s.handle === me);
      if (player && pi < 0) throw new Error(`@${player} did not play ${match}: @${sides[0].handle} vs @${sides[1].handle}.`);
      if (pi < 0) pi = m.winner === 0 ? 1 : 0;
      const replay = await app.arena.fetchReplay(match);
      const report = await replayReport(replay, pi, m.winner);
      const them = sides[1 - pi]!;
      return { ...report, player: sides[pi]!.handle, bot: replay.players[pi]?.bot ?? '', opponent: `${them.name} (@${them.handle})` };
    },
    read: async (f: FileRef): Promise<EditorFile> => {
      if (f.kind !== 'bot') {
        const r = f.race ?? raceId;
        if (!races.has(r) && RACES[r]) return readOnly(r, f);
      }
      await openFile(f, follow, false);
      if (f.kind === 'bot') return { file: `bots/${f.id}.ts`, source: await bots.openFile(f.id, follow), issues: [] };
      return openedFile();
    },
    write: async ({ file: f, source: text }: { file: FileRef; source: string }): Promise<EditorFile> => {
      await openFile(f, true, true);
      if (f.kind === 'bot') return { file: `bots/${f.id}.ts`, source: await bots.openFile(f.id, true, text), issues: [] };
      for (let i = 0; i < 100 && !(code && code.key === viewKey()); i++) await sleep(30);
      if (!code) throw new Error('The Code tab did not open.');
      await moveCursor(code.ed.view.dom);
      code.ed.setText(text);
      const problem = part ? await applyPartCode(text) : await applyCode(text);
      cursor.classList.remove('on');
      const out = openedFile();
      return problem ? { ...out, source: text, issues: [{ code: 'SW0000', severity: 'error', message: problem, path: [] }, ...out.issues] } : out;
    },
  };

  /** A file of a race that is not yours (a house race to copy from): its source, not opened. */
  const readOnly = (r: string, f: Exclude<FileRef, { kind: 'bot' }>): EditorFile => {
    const rd = RACES[r]!.data;
    if (f.kind === 'unit') {
      const def = rd.units[f.id];
      if (!def) throw new Error(`Race '${r}' has no unit '${f.id}'. Units: ${Object.keys(rd.units).join(', ')}.`);
      return { file: `${r}/units/${f.id}.ts`, source: unitSource(r, f.id, undefined, def as Def), issues: [] };
    }
    if (f.kind === 'race') return { file: `${r}/index.ts`, source: partSource(r, { kind: 'race', id: r }), issues: [] };
    const have = f.kind === 'building' ? rd.buildings : rd.research;
    if (!have[f.id]) throw new Error(`Race '${r}' has no ${f.kind} '${f.id}'. Ids: ${Object.keys(have).join(', ')}.`);
    return { file: `${r}/${f.kind === 'building' ? 'buildings' : 'research'}/${f.id}.ts`, source: partSource(r, { kind: f.kind, id: f.id }), issues: [] };
  };

  /** Open a file in the Editor for an agent: a unit, building, research, race fields or a bot. */
  const openFile = async (f: FileRef, showCode: boolean, create: boolean) => {
    await waitIfPaused();
    if (f.kind === 'bot') {
      pushStep({ icon: 'code', text: `bots/${f.id}`, live: false });
      botMode = true;
      return;
    }
    const r = f.race ?? raceId;
    if (!races.has(r)) throw new Error(`'${r}' is not one of your races (${raceIds().join(', ')}): ${RACES[r] ? 'read_file it, or have the player copy it with + in the race strip to edit it' : 'no such race'}.`);
    const rd = composed(r);
    if (f.kind === 'building' || f.kind === 'research') {
      const have = f.kind === 'building' ? rd.buildings : rd.research;
      if (!have[f.id]) throw new Error(`Race '${r}' has no ${f.kind} '${f.id}'. Ids: ${Object.keys(have).join(', ')}.`);
    }
    if (f.kind === 'unit' && !rd.units[f.id] && !create) throw new Error(`Race '${r}' has no unit '${f.id}'. Units: ${Object.keys(rd.units).join(', ')}.`);
    botMode = false;
    raceId = r;
    if (f.kind === 'unit') {
      part = null;
      if (rd.units[f.id]) unitId = f.id;
      else addUnit();
    } else part = { kind: f.kind, id: f.kind === 'race' ? r : f.id };
    pushStep({ icon: 'code', text: openedFile().file, live: false });
    if (showCode) tab = 'code';
    renderAll();
  };

  const openedFile = (): EditorFile => {
    if (!part) return { file: `${raceId}/units/${unitId}.ts`, source: source(), issues: (evaluate().issues.get(unitId) ?? []).filter((i) => i.severity !== 'info') };
    const name = part.kind === 'race' ? 'index' : `${part.kind === 'building' ? 'buildings' : 'research'}/${part.id}`;
    return { file: `${raceId}/${name}.ts`, source: partSource(), issues: partIssues() };
  };

  // ------------------------------------------------------------ left: races + units

  const raceBtn = (r: string, on: boolean, pick: () => void) =>
    h(
      'button',
      { type: 'button', class: 'ed-race' + (on ? ' on' : ''), 'data-race': r, 'data-tip': races.get(r)?.name ?? RACES[r]?.name ?? r, onclick: () => { app.audio.ui('click'); pick(); renderAll(); } },
      emblem(r, 26),
    );
  /** Races a bot can play in ⚔ Test: yours, then the house ones. */
  const testRaces = () => [...new Set([...raceIds(), ...HOUSE_RACES])];

  const renderLeft = () => {
    left.innerHTML = '';
    const strip = h(
      'div',
      { class: 'ed-races' },
      ...raceIds().map((r) =>
        raceBtn(r, r === raceId && picking !== 'race', () => {
          raceId = r;
          unitId = firstUnit(r);
          part = null;
          picking = null;
        }),
      ),
      h('button', { type: 'button', class: 'ed-race ed-race-add' + (picking === 'race' ? ' on' : ''), 'data-tip': 'New race', 'aria-label': 'New race', onclick: () => { app.audio.ui('click'); picking = 'race'; renderAll(); } }, icon('plus')),
    );
    const modes = h(
      'div',
      { class: 'seg-tabs fill' },
      ...([
        [false, '🧬', 'Races'],
        [true, '🤖', 'Bots'],
      ] as const).map(([bot, ic, label]) =>
        h('button', { type: 'button', class: botMode === bot ? 'active' : '', 'data-mode': bot ? 'bots' : 'races', onclick: () => { app.audio.ui('click'); botMode = bot; renderAll(); } }, ic, ' ', label),
      ),
    );
    if (botMode) {
      const tied = bots.raceOf();
      const testStrip = tied
        ? h('div', { class: 'ed-races wrap locked', 'data-tip': '🔒' }, raceBtn(tied, true, () => {}))
        : h('div', { class: 'ed-races wrap' }, ...testRaces().map((r) => raceBtn(r, r === botRace, () => (botRace = r))));
      left.append(modes, testStrip, bots.left());
      return;
    }
    if (!races.has(raceId) || picking === 'race') {
      left.append(modes, strip);
      return;
    }
    const ev = evaluate();
    const units = Object.entries(composed().units).sort((a, b) => a[1].tier - b[1].tier || String(a[1].name).localeCompare(String(b[1].name)));
    const list = h(
      'div',
      { class: 'ed-units' },
      ...units.map(([id, u]) => {
        const errs = (ev.issues.get(id) ?? []).some((i) => i.severity === 'error');
        return h(
          'button',
          {
            type: 'button',
            class: 'ed-unit' + (id === unitId && !part ? ' on' : ''),
            'data-unit': id,
            onclick: () => {
              app.audio.ui('click');
              unitId = id;
              part = null;
              picking = null;
              renderAll();
            },
          },
          h('span', { class: `ed-tier t${u.tier}` }, `T${u.tier}`),
          thumb(u, 24),
          h('span', { class: 'ed-unit-name' }, String(u.name ?? id)),
          isEdited(raceId, id) ? h('span', { class: 'ed-dot edited', title: 'Edited' }) : null,
          errs ? h('span', { class: 'ed-dot bad', title: 'Problems' }) : null,
        );
      }),
    );
    list.appendChild(
      h(
        'button',
        {
          type: 'button',
          class: 'ed-unit ed-add',
          title: 'New unit',
          'aria-label': 'New unit',
          onclick: () => {
            app.audio.ui('click');
            part = null;
            picking = 'unit';
            renderAll();
          },
        },
        icon('plus'),
      ),
    );
    const race = composed();
    const partBtn = (kind: PartKind, id: string, label: string, art: Sprite | undefined, badge: string) => {
      const p = { kind, id };
      const errs = (ev.issues.get(kind === 'race' ? '@race:' : `@${kind}:${id}`) ?? []).some((i) => i.severity === 'error');
      return h(
        'button',
        {
          type: 'button',
          class: (kind === 'race' ? 'ed-race-name' : 'ed-unit') + (part?.kind === kind && part.id === id ? ' on' : ''),
          'data-part': `${kind}:${id}`,
          onclick: () => {
            app.audio.ui('click');
            part = p;
            picking = null;
            renderAll();
          },
        },
        kind === 'race' ? emblem(raceId, 18) : art ? thumb({ art } as UnitDef, 24) : h('span', { class: 'ed-tier' }, badge),
        h('span', { class: 'ed-unit-name' }, label),
        kind === 'race' ? icon('edit') : null,
        partEdits.has(partKey(raceId, p)) ? h('span', { class: 'ed-dot edited', 'data-tip': 'Edited' }) : null,
        errs ? h('span', { class: 'ed-dot bad', 'data-tip': 'Problems' }) : null,
      );
    };
    const section = (badge: string, entries: HTMLElement[]) => h('div', { class: 'ed-units' }, h('div', { class: 'ed-sec' }, badge), ...entries);
    left.append(
      modes,
      strip,
      partBtn('race', raceId, String(race.name), undefined, ''),
      list,
      section('🏛', Object.entries(race.buildings).map(([id, b]) => partBtn('building', id, String(b.name ?? id), b.art, '🏛'))),
      section('📜', Object.entries(race.research).map(([id, r]) => partBtn('research', id, String(r.name ?? id), undefined, '📜'))),
    );
  };

  // ------------------------------------------------------------ main: guided / table / code

  const setTab = (t: Tab) => {
    if (tab === t) return;
    tab = t;
    renderMain();
  };

  const badPaths = (): string[] => (evaluate().issues.get(unitId) ?? []).filter((i) => i.severity !== 'info').map((i) => joinPath(i.path));
  const isBad = (path: string, bad: string[]) => bad.some((b) => b === path || b.startsWith(path + '.') || (path && path.startsWith(b + '.') && b !== ''));

  /** Chips for every optional part the unit doesn't have yet (or one more weapon / ability). */
  const renderParts = (def: Def): HTMLElement => {
    const add = (key: string) => {
      app.audio.ui('click');
      const now = getPath(def, key);
      if (key === 'weapons') write(`weapons.${(def.weapons ?? []).length}`, NEW_PART.weapons!.make());
      else if (key === 'abilities') {
        let id = 'new-ability';
        for (let n = 2; now && typeof now === 'object' && id in now; n++) id = `new-ability-${n}`;
        write(`abilities.${id}`, NEW_PART.abilities!.make());
      } else write(key, defaultFor(fieldsOf(UNIT, DOCS).find((f) => f.key === key)!.spec) as Json);
      renderAll();
    };
    const chips = fieldsOf(UNIT, DOCS)
      .filter((f) => !f.required && !PART_SKIP.has(f.key) && (f.key !== 'shields' || races.get(raceId)!.mechanics.sustain === 'shields'))
      .filter((f) => f.key in NEW_PART ? f.key !== 'weapons' || (def.weapons ?? []).length < 3 : getPath(def, f.key) === undefined)
      .map((f) =>
        h('button', { type: 'button', class: 'chip-btn ed-part', 'data-tip': `${f.key}: ${f.type}${f.doc ? `\n${f.doc}` : ''}`, onclick: () => add(f.key) }, icon('plus'), NEW_PART[f.key]?.label ?? f.key),
      );
    return h('div', { class: 'ed-parts' }, ...chips);
  };

  const renderGuided = (): HTMLElement => {
    const def = cur();
    const bad = badPaths();
    const pills = <T extends string | number>(path: string, ic: IconId, values: readonly T[], label: (v: T) => string, allowed: (v: T) => boolean) =>
      h(
        'div',
        { class: 'ed-pills' + (isBad(path, bad) ? ' bad' : ''), 'data-path': path },
        icon(ic),
        ...values.map((v) =>
          h(
            'button',
            {
              type: 'button',
              class: 'ed-pill' + (getPath(def, path) === v ? ' on' : '') + (allowed(v) ? '' : ' off'),
              onclick: () => {
                app.audio.ui('click');
                write(path, v as Json);
                renderAll();
              },
            },
            label(v),
          ),
        ),
      );
    const tierSizes = TIER_LIMITS[def.tier]?.sizes ?? SIZES;
    const rows = slidersFor(def).map((s) => {
      const v = getPath(def, s.path) as number | undefined;
      const val = h('span', { class: 'ed-val' }, fmt(v));
      const input = h('input', {
        type: 'range',
        min: String(s.min),
        max: String(Math.max(s.max, v ?? 0)),
        step: String(s.step),
        value: String(v ?? s.min),
        'aria-label': s.path,
        oninput: (e: Event) => {
          const n = Math.max(s.min, snap(Number((e.target as HTMLInputElement).value), s.step));
          write(s.path, Math.round(n * 100) / 100, true);
          val.textContent = fmt(n);
          renderRight();
        },
        onchange: () => {
          save();
          renderAll();
        },
      });
      const weapon = /^weapons\.(\d+)\./.exec(s.path);
      return h(
        'label',
        { class: 'ed-slider' + (isBad(s.path, bad) ? ' bad' : ''), 'data-path': s.path, 'data-tip': fieldTip(def, s.path) },
        icon(s.icon),
        h('span', { class: 'ed-slider-k' }, weapon ? `${s.path.split('.').pop()}` : s.path),
        input,
        h('span', { class: 'ed-val-wrap' }, h('span', { class: 'ed-delta' }), val),
      );
    });
    const groups: HTMLElement[] = [h('div', { class: 'ed-group' }, ...rows.filter((r) => !r.dataset.path!.startsWith('weapons.')))];
    (def.weapons ?? []).forEach((w, i) => {
      groups.push(
        h(
          'div',
          { class: 'ed-group' },
          h('div', { class: 'ed-group-head' }, icon('damage'), w.name ?? `weapon ${i + 1}`, h('span', { class: 'muted small' }, w.targets ?? 'ground')),
          ...rows.filter((r) => r.dataset.path!.startsWith(`weapons.${i}.`)),
        ),
      );
    });
    return h(
      'div',
      { class: 'ed-guided' },
      h(
        'div',
        { class: 'ed-pill-row' },
        pills('tier', 'tier', [1, 2, 3] as const, (t) => `T${t}`, () => true),
        pills('size', 'size', SIZES, (s) => s, (s) => tierSizes.includes(s)),
      ),
      ...groups,
      renderParts(def),
    );
  };

  const flatten = (v: unknown, p: (string | number)[], out: [string, unknown][]) => {
    if (p[0] === 'art' || p[0] === 'sound' || p[0] === 'emblem') return;
    if (v && typeof v === 'object' && !(Array.isArray(v) && v.every((x) => x === null || typeof x !== 'object'))) {
      for (const [k, x] of Object.entries(v)) flatten(x, [...p, Array.isArray(v) ? Number(k) : k], out);
      return;
    }
    out.push([joinPath(p), v]);
  };

  const renderTable = (): HTMLElement => tableFor(cur(), baseDef(), write, badPaths(), (path) => fieldTip(cur(), path));

  /** Every plain field as an editable row; art and sound stay in code. */
  const tableFor = (def: object, base: object | undefined, onWrite: (path: string, v: Json) => void, bad: string[], tipOf: (path: string) => string): HTMLElement => {
    const rows: [string, unknown][] = [];
    flatten(def, [], rows);
    return h(
      'table',
      { class: 'ed-table' },
      h(
        'tbody',
        {},
        ...rows.map(([path, v]) => {
          const changed = !!base && !same(getPath(base, path), v);
          const commit = (raw: string) => {
            let next: Json;
            if (typeof v === 'number') next = Number(raw);
            else if (typeof v === 'boolean') next = raw === 'true';
            else if (typeof v === 'string') next = raw;
            else {
              try {
                next = JSON.parse(raw) as Json;
              } catch {
                return;
              }
            }
            onWrite(path, next);
            renderAll();
          };
          const input =
            typeof v === 'boolean'
              ? h('input', { type: 'checkbox', checked: v, onchange: (e: Event) => commit(String((e.target as HTMLInputElement).checked)) })
              : h('input', {
                  type: typeof v === 'number' ? 'number' : 'text',
                  value: typeof v === 'string' ? v : JSON.stringify(v),
                  step: 'any',
                  onchange: (e: Event) => commit((e.target as HTMLInputElement).value),
                });
          return h('tr', { 'data-path': path, class: (isBad(path, bad) ? 'bad ' : '') + (changed ? 'changed' : '') }, h('td', { class: 'ed-k', 'data-tip': tipOf(path) }, path), h('td', {}, input));
        }),
      ),
    );
  };

  type CodeModule = typeof import('./code-editor.ts');
  let codeMod: Promise<CodeModule> | null = null;
  const loadCode = () => (codeMod ??= import('./code-editor.ts'));
  let codeTimer = 0;

  /** Mark parse errors, or the checks' issues on the fields they are about. */
  const markCode = (m: CodeModule, text: string) => {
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
      (evaluate().issues.get(unitId) ?? [])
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
  const applyCode = async (text: string): Promise<string | null> => {
    const m = await loadCode();
    if (!code || code.key !== viewKey()) return 'The Code tab closed.';
    const res = markCode(m, text);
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
    for (const [k, d] of drafts) if (k !== key() && k.startsWith(`${raceId}:`) && replaces && d.replaces === replaces) return fail('@replaces', `'${k.slice(raceId.length + 1)}' already replaces '${replaces}'.`);
    if (typeof f.id !== 'string') return fail('@id', 'id is a string.');
    const why = rename(f.id, replaces);
    if (why) return fail('@id', why);
    putDraft(f.unit as Def, replaces);
    renderLeft();
    renderRight();
    renderTitle();
    renderCodeBar();
    markCode(m, text);
    return null;
  };

  const codeBar = h('div', { class: 'ed-code-bar' });
  const renderCodeBar = () => {
    codeBar.innerHTML = '';
    const path = () => h('span', { class: 'ed-path' }, h('span', { class: 'muted' }, 'units/'), h('b', {}, unitId), h('span', { class: 'muted' }, '.ts'));
    const file = h('span', { class: 'chip-btn ed-file', 'data-tip': 'Local draft' }, icon('code'), path());
    const base = isNew() ? undefined : baseDef();
    if (base) {
      const forKey = key();
      void unitSourceUrl(raceId, base.name).then((url) => {
        if (!url || forKey !== key() || !file.isConnected) return;
        file.replaceWith(h('a', { class: 'chip-btn ed-file', href: url, target: '_blank', rel: 'noopener', 'data-tip': 'Open on GitHub' }, icon('code'), path(), h('span', { class: 'muted' }, '↗')));
      });
    }
    const renameBtn = h(
      'button',
      {
        type: 'button',
        class: 'chip-btn',
        'data-tip': 'Rename',
        'aria-label': 'Rename',
        onclick: () => {
          const input = h('input', { class: 'ed-file-input', value: unitId, spellcheck: false, 'aria-label': 'Unit id' }) as HTMLInputElement;
          input.size = Math.max(6, unitId.length + 1);
          const done = (commit: boolean) => {
            if (!input.isConnected) return;
            const why = commit ? rename(input.value.trim()) : null;
            if (why) {
              input.classList.add('bad');
              input.dataset.tip = why;
              input.focus();
              return;
            }
            renderAll();
          };
          input.oninput = () => {
            input.size = Math.max(6, input.value.length + 1);
            input.classList.remove('bad');
          };
          input.onkeydown = (e) => {
            if (e.key === 'Enter') done(true);
            if (e.key === 'Escape') done(false);
          };
          input.onblur = () => done(true);
          codeBar.firstElementChild!.replaceWith(h('span', { class: 'chip-btn ed-file editing' }, icon('code'), h('span', { class: 'ed-path' }, h('span', { class: 'muted' }, 'units/'), input, h('span', { class: 'muted' }, '.ts'))));
          renameBtn.remove();
          input.focus();
          input.select();
        },
      },
      icon('edit'),
    );
    const copy = h('button', { type: 'button', class: 'chip-btn', onclick: () => void navigator.clipboard?.writeText(code?.ed.text() ?? source()).then(() => (copy.textContent = '✓')) }, '⧉');
    codeBar.append(file, renameBtn, copy);
  };

  const renderCode = (): HTMLElement => {
    code?.ed.destroy();
    code = null;
    renderCodeBar();
    const host = h('div', { class: 'ed-cm' });
    const forKey = key();
    void loadCode().then((m) => {
      if (disposed || !host.isConnected || forKey !== key()) return;
      const ed = m.mountCodeEditor(host, source(), (text) => {
        window.clearTimeout(codeTimer);
        codeTimer = window.setTimeout(() => void applyCode(text), 180);
      });
      code = { key: forKey, ed, spans: new Map() };
      markCode(m, ed.text());
      foldArt();
    });
    return h('div', { class: 'ed-code-wrap' }, codeBar, host);
  };

  /** An outside change (slider, agent, rename) while the code is open: rewrite the text only if it now says something else. */
  const syncCode = async () => {
    const m = await loadCode();
    if (!code) return;
    const res = m.parseUnitSource(code.ed.text());
    const fresh = res.ok && res.file.id === unitId && (res.file.replaces ?? undefined) === replacesOf() && same(res.file.unit, cur());
    if (!fresh) {
      code.ed.setText(source());
      markCode(m, code.ed.text());
      foldArt();
    } else markCode(m, code.ed.text());
    renderCodeBar();
  };

  const title = h('div', { class: 'ed-title' });
  // ------------------------------------------------------------ race parts: the same panes, driven by the schema

  const partIssueKey = () => (part!.kind === 'race' ? '@race:' : `@${part!.kind}:${part!.id}`);
  const partIssues = () => (evaluate().issues.get(partIssueKey()) ?? []).filter((i) => i.severity !== 'info');
  const partTip = (path: string) => {
    const at = infoAt(PART_SPEC[part!.kind], splitPath(path), partCur(), DOCS);
    return at ? `${path}: ${at.type}${at.doc ? `\n${at.doc}` : ''}` : path;
  };

  const autoSlider = (path: string, min: number, max: number, stepBy: number, v: number, bad: string[]): HTMLElement => {
    const val = h('span', { class: 'ed-val' }, fmt(v));
    const input = h('input', {
      type: 'range',
      min: String(min),
      max: String(Math.max(max, v)),
      step: String(stepBy),
      value: String(v),
      'aria-label': path,
      oninput: (e: Event) => {
        const n = Math.max(min, snap(Number((e.target as HTMLInputElement).value), stepBy));
        writePart(path, Math.round(n * 1000) / 1000, true);
        val.textContent = fmt(n);
        renderRight();
      },
      onchange: () => {
        saveParts();
        renderAll();
      },
    });
    const name = path.split('.').pop()!;
    return h(
      'label',
      { class: 'ed-slider' + (isBad(path, bad) ? ' bad' : ''), 'data-path': path, 'data-tip': partTip(path) },
      icon(FIELD_ICON[name] ?? 'size'),
      h('span', { class: 'ed-slider-k' }, name),
      input,
      h('span', { class: 'ed-val-wrap' }, h('span', { class: 'ed-delta' }), val),
    );
  };

  const autoPills = (path: string, values: readonly string[], on: string, bad: string[], set: (v: string) => Json): HTMLElement =>
    h(
      'div',
      { class: 'ed-pills' + (isBad(path, bad) ? ' bad' : ''), 'data-path': path, 'data-tip': partTip(path) },
      h('span', { class: 'ed-pills-k' }, path.split('.').pop()),
      ...values.map((v) =>
        h('button', { type: 'button', class: 'ed-pill' + (v === on ? ' on' : ''), onclick: () => { app.audio.ui('click'); writePart(path, set(v)); renderAll(); } }, v),
      ),
    );

  /** Guided, generated from the schema: numbers are sliders, choices are pills, missing optional fields are chips. */
  const renderPartGuided = (): HTMLElement => {
    const bad = partIssues().map((i) => joinPath(i.path));
    const top = h('div', { class: 'ed-group' });
    const pillRow = h('div', { class: 'ed-pill-row' });
    const groups: HTMLElement[] = [top];
    const chips: HTMLElement[] = [];
    const skip = new Set(['art', 'sound', 'emblem', 'id']);
    const walk = (spec: Spec, v: Record<string, unknown>, prefix: string, group: HTMLElement) => {
      const t = resolve(spec);
      for (const f of fieldsOf(spec, DOCS, t.t === 'tagged' ? v[t.tag] : undefined)) {
        const path = prefix + f.key;
        const r = resolve(f.spec);
        const now = v[f.key];
        if (skip.has(f.key) || r.t === 'record' || r.t === 'string') continue;
        if (f.key === 'shields' && composed().mechanics.sustain !== 'shields') continue;
        if (now === undefined) {
          if (!f.required && r.t !== 'array' && r.t !== 'paint')
            chips.push(h('button', { type: 'button', class: 'chip-btn ed-part', 'data-tip': `${path}: ${f.type}${f.doc ? `\n${f.doc}` : ''}`, onclick: () => { app.audio.ui('click'); writePart(path, defaultFor(f.spec) as Json); renderAll(); } }, icon('plus'), path));
          continue;
        }
        if (r.t === 'number' && r.min !== undefined && r.max !== undefined && typeof now === 'number') group.append(autoSlider(path, r.min, r.max, niceStep(r.min, r.max, r.int), now, bad));
        else if (r.t === 'enum' && typeof now === 'string') (prefix ? group : pillRow).append(autoPills(path, r.values, now, bad, (x) => x));
        else if (r.t === 'boolean') (prefix ? group : pillRow).append(autoPills(path, ['true', 'false'], String(now), bad, (x) => x === 'true'));
        else if ((r.t === 'object' || r.t === 'tagged') && now && typeof now === 'object') {
          const g = h('div', { class: 'ed-group' }, h('div', { class: 'ed-group-head' }, f.key));
          walk(r, now as Record<string, unknown>, `${path}.`, g);
          groups.push(g);
        } else if (r.t === 'array' && Array.isArray(now) && resolve(r.of).t === 'object')
          now.forEach((item, i) => {
            const g = h('div', { class: 'ed-group' }, h('div', { class: 'ed-group-head' }, String((item as { name?: string }).name ?? `${f.key} ${i + 1}`)));
            walk(r.of, item as Record<string, unknown>, `${path}.${i}.`, g);
            groups.push(g);
          });
      }
    };
    walk(PART_SPEC[part!.kind], partCur(), '', top);
    return h('div', { class: 'ed-guided' }, pillRow, ...groups.filter((g) => g.children.length > (g === top ? 0 : 1)), chips.length ? h('div', { class: 'ed-parts' }, ...chips) : null);
  };

  const partSource = (r = raceId, p = part!): string => {
    const type = PART_TYPE[p.kind];
    const out: CodeLine[] = [
      { text: `import type { ${type.replace(/^Partial<(.*)>$/, '$1')} } from '@slopwar/api';`, path: '' },
      { text: '', path: '' },
      { text: 'export default {', path: '' },
    ];
    for (const [k, v] of Object.entries(partCur(r, p))) if (v !== undefined) emit(v, [k], IDENT.test(k) ? k : lit(k), '  ', out);
    out.push({ text: `} satisfies ${type};`, path: '' });
    return out.map((l) => l.text).join('\n') + '\n';
  };

  const markPartCode = (m: CodeModule, text: string) => {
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
    code.ed.setDiagnostics(partIssues().map((i) => m.issueDiagnostic(text, where(joinPath(i.path)), i, res.spans.has(joinPath(i.path)))));
    return res;
  };

  const applyPartCode = async (text: string): Promise<string | null> => {
    const m = await loadCode();
    if (!code || code.key !== viewKey()) return 'The Code tab closed.';
    const res = markPartCode(m, text);
    if (!res) return 'The Code tab closed.';
    if (!res.ok) return res.error.message;
    if (same(res.value, partBase())) partEdits.delete(partKey());
    else partEdits.set(partKey(), res.value as PartDef);
    version++;
    saveParts();
    renderLeft();
    renderRight();
    renderTitle();
    markPartCode(m, text);
    return null;
  };

  const renderPartCode = (): HTMLElement => {
    code?.ed.destroy();
    code = null;
    const host = h('div', { class: 'ed-cm' });
    const forKey = viewKey();
    void loadCode().then((m) => {
      if (disposed || !host.isConnected || forKey !== viewKey()) return;
      const ed = m.mountCodeEditor(
        host,
        partSource(),
        (text) => {
          window.clearTimeout(codeTimer);
          codeTimer = window.setTimeout(() => void applyPartCode(text), 180);
        },
        { kind: 'default', spec: PART_SPEC[part!.kind] },
      );
      code = { key: forKey, ed, spans: new Map() };
      markPartCode(m, ed.text());
      ed.fold(['art', 'sound', 'emblem'].map((k) => code!.spans.get(k)).filter((x): x is Span => !!x));
    });
    const file = part!.kind === 'race' ? 'index' : `${part!.kind === 'building' ? 'buildings' : 'research'}/${part!.id}`;
    return h(
      'div',
      { class: 'ed-code-wrap' },
      h('div', { class: 'ed-code-bar' }, h('span', { class: 'chip-btn ed-file' }, icon('code'), h('span', { class: 'ed-path' }, h('span', { class: 'muted' }, `${raceId}/`), h('b', {}, file), h('span', { class: 'muted' }, '.ts')))),
      host,
    );
  };

  const renderPartMain = () => {
    renderTitle();
    if (tab === 'code' && code && code.key === viewKey() && main.contains(code.ed.view.dom)) {
      if (code.ed.text() !== partSource()) {
        const text = code.ed.text();
        void loadCode().then((m) => {
          const res = m.parseObjectSource(text);
          if (!code) return;
          if (!res.ok || !same(res.value, partCur())) code.ed.setText(partSource());
          markPartCode(m, code.ed.text());
        });
      }
      return;
    }
    if (tab !== 'code' && code) {
      code.ed.destroy();
      code = null;
    }
    const bad = partIssues().map((i) => joinPath(i.path));
    const pane = h('div', { class: 'ed-pane' }, tab === 'guided' ? renderPartGuided() : tab === 'table' ? tableFor(partCur(), partBase(), (p, v) => writePart(p, v), bad, partTip) : renderPartCode());
    main.innerHTML = '';
    main.append(h('div', { class: 'ed-tabs' }, tabBar(), title), pane);
  };

  const raceOwnId = () => String(partCur(raceId, { kind: 'race', id: raceId }).id ?? raceId);
  /** Why the open race can't be published under its id, or null. */
  const raceIdProblem = (): string | null => {
    const id = raceOwnId();
    if (!SLUG_RE.test(id)) return 'id: a-z, 0-9 and -';
    if (RACE_IDS.includes(id) && !races.has(id)) return `'${id}' is taken: give the race your own id`;
    return null;
  };

  const publishRace = async (btn: HTMLButtonElement) => {
    app.audio.ui('click');
    if (!app.arena.session) {
      openAuthModal(app, { onSuccess: () => renderRight() });
      return;
    }
    btn.disabled = true;
    btn.textContent = '⏳';
    try {
      const id = raceOwnId();
      const res = await app.arena.publishCreation({ kind: 'race', id, content: JSON.stringify({ ...composed(), id }), format: 'json' });
      btn.textContent = `✓ v${res.version}`;
    } catch (e) {
      btn.textContent = '⚠';
      btn.dataset.tip = (e as Error).message;
      btn.disabled = false;
    }
  };

  const renderPartRight = () => {
    const issues = partIssues();
    const reset = h(
      'button',
      {
        type: 'button',
        class: 'mbtn compact ed-reset',
        disabled: !partEdits.has(partKey()),
        'data-tip': 'Reset',
        onclick: () => {
          app.audio.ui('click');
          partEdits.delete(partKey());
          version++;
          saveParts();
          renderAll();
        },
      },
      icon('reset'),
    );
    const actions = h('div', { class: 'ed-actions' }, reset);
    if (part!.kind === 'race') {
      const raceErrors = [...evaluate().issues.values()].flat().filter((i) => i.severity === 'error').length;
      const why = raceIdProblem() ?? (raceErrors ? `${raceErrors} problem${raceErrors === 1 ? '' : 's'} in this race` : null);
      const btn = h(
        'button',
        { type: 'button', class: 'mbtn primary compact', disabled: !!why, 'data-tip': why ?? `Publish race '${raceOwnId()}'`, onclick: () => void publishRace(btn) },
        app.arena.session ? '⬆ Publish race' : '🔑 Publish race',
      );
      actions.append(btn);
    }
    right.innerHTML = '';
    right.append(stage, h('div', { class: 'ed-score' }, issueChips(issues)), actions);
  };

  const PART_BADGE: Record<PartKind, string> = { race: '🧬', building: '🏛', research: '📜' };
  const renderTitle = () => {
    title.innerHTML = '';
    if (part) {
      title.append(h('b', {}, String(partCur().name ?? part.id)), h('span', { class: 'ed-tier' }, PART_BADGE[part.kind]));
      return;
    }
    const def = cur();
    title.append(h('b', {}, String(def.name ?? unitId)), h('span', { class: `ed-tier t${def.tier}` }, `T${def.tier}`));
  };

  const tabBar = () =>
    h(
      'div',
      { class: 'seg-tabs' },
      ...([
        ['guided', 'speed', 'Guided'],
        ['table', 'size', 'Table'],
        ['code', 'code', 'Code'],
      ] as [Tab, IconId, string][]).map(([t, ic, label]) => h('button', { type: 'button', class: tab === t ? 'active' : '', onclick: () => { app.audio.ui('click'); setTab(t); } }, icon(ic), label)),
    );

  /** Pick what to copy: a race for a new race of yours, or any race's unit for a new unit. */
  const renderPicker = (what: 'race' | 'unit') => {
    code?.ed.destroy();
    code = null;
    main.innerHTML = '';
    const pickRace = (r: RaceDef) =>
      h(
        'button',
        { type: 'button', class: 'ed-fork', 'data-race': r.id, onclick: () => { app.audio.ui('click'); forkRace(r.id); renderAll(); } },
        h('span', { class: 'ed-fork-ico' }, emblem(r.id, 40)),
        h('b', {}, r.name),
        h('span', { class: 'muted small' }, `${Object.keys(r.units).length} 🪖`),
      );
    const unitsOf = (r: RaceDef) => {
      const all = races.has(r.id) ? composed(r.id) : r;
      return h(
        'div',
        { class: 'ed-fork-race' },
        h('div', { class: 'ed-fork-head' }, emblem(r.id, 20), h('b', {}, all.name)),
        h(
          'div',
          { class: 'ed-fork-grid' },
          ...Object.entries(all.units)
            .sort((a, b) => a[1].tier - b[1].tier)
            .map(([id, u]) =>
              h(
                'button',
                { type: 'button', class: 'ed-fork', 'data-unit': `${r.id}:${id}`, onclick: () => { app.audio.ui('click'); addUnit({ id, def: u as Def }); picking = null; renderAll(); } },
                h('span', { class: `ed-tier t${u.tier}` }, `T${u.tier}`),
                thumb(u, 32),
                h('b', {}, u.name),
              ),
            ),
        ),
      );
    };
    const own = forkable().filter((r) => races.has(r.id));
    const others = forkable().filter((r) => !races.has(r.id));
    main.append(
      h('div', { class: 'ed-tabs' }, h('b', { class: 'ed-pick-title' }, '⑂ ', what === 'race' ? 'New race' : 'New unit')),
      h(
        'div',
        { class: 'ed-pane ed-forks' },
        ...(what === 'race'
          ? [h('div', { class: 'ed-fork-grid' }, ...[...others, ...own].map(pickRace))]
          : [...own, ...others].map(unitsOf)),
      ),
    );
  };

  const renderMain = () => {
    if (botMode) {
      if (code) {
        code.ed.destroy();
        code = null;
      }
      return bots.main(main, title);
    }
    if (!races.has(raceId) || picking === 'race') return renderPicker('race');
    if (picking === 'unit') return renderPicker('unit');
    if (part) return renderPartMain();
    renderTitle();
    if (tab === 'code' && code && code.key === viewKey() && main.contains(code.ed.view.dom)) {
      void syncCode();
      return;
    }
    if (tab !== 'code' && code) {
      code.ed.destroy();
      code = null;
    }
    const scroll = main.querySelector('.ed-pane')?.scrollTop ?? 0;
    main.innerHTML = '';
    const pane = h('div', { class: 'ed-pane' }, tab === 'guided' ? renderGuided() : tab === 'table' ? renderTable() : renderCode());
    main.append(
      h('div', { class: 'ed-tabs' }, tabBar(), title),
      pane,
    );
    pane.scrollTop = scroll;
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
          icon(s.icon),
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

  const renderRight = () => {
    if (botMode) return bots.right(right);
    if (!races.has(raceId) || picking) {
      right.innerHTML = '';
      if (!owner()) right.append(h('button', { type: 'button', class: 'mbtn primary compact', 'data-tip': 'Your published races and bots', onclick: () => openAuthModal(app, { onSuccess: () => void loadMine() }) }, '🔑 Sign in'));
      return;
    }
    if (part) return renderPartRight();
    const ev = evaluate();
    const p = ev.prices.get(unitId);
    const issues = (ev.issues.get(unitId) ?? []).filter((i) => i.severity !== 'info');
    const ratio = p?.budget ?? 0;
    const C = 2 * Math.PI * 44;
    const color = ratio > 1.0001 ? 'var(--bad)' : ratio > 0.9 ? 'var(--warn)' : 'var(--good)';
    const ring = h('div', {
      class: 'ed-ring',
      'data-tip': `Strength ${p?.value ?? 0} of ${Math.round(K.valuePerSupply * cur().supply)} allowed for ${cur().supply} supply.\nOver 100% fails SW3007.`,
      tabindex: 0,
      html: `<svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="44" fill="none" stroke="rgba(96,168,224,.22)" stroke-width="10"/><circle cx="55" cy="55" r="44" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" transform="rotate(-90 55 55)" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - Math.min(1, ratio))}"/><text x="55" y="62" text-anchor="middle">${Math.round(ratio * 100)}%</text></svg>`,
    });
    const checks = issueChips(issues);
    const price = h(
      'div',
      { class: 'ed-price' },
      h('div', { title: 'Minerals' }, icon('minerals'), String(p?.minerals ?? '–')),
      h('div', { title: 'Gas' }, icon('gas'), String(p?.gas ?? '–')),
      h('div', { title: 'Build time' }, icon('time'), p ? `${p.time}s` : '–'),
    );
    const signedIn = !!app.arena.session;
    const publishBtn = h(
      'button',
      {
        type: 'button',
        class: 'mbtn primary compact',
        disabled: issues.some((i) => i.severity === 'error'),
        title: signedIn ? 'Publish to your account' : 'Sign in to publish',
        onclick: () => void publish(publishBtn),
      },
      signedIn ? '⬆ Publish' : '🔑 Publish',
    );
    const actions = h(
      'div',
      { class: 'ed-actions' },
      h(
        'button',
        {
          type: 'button',
          class: 'mbtn compact ed-reset',
          disabled: !isEdited(),
          title: isNew() ? 'Delete' : 'Reset',
          onclick: () => {
            app.audio.ui('click');
            resetUnit();
            renderAll();
          },
        },
        icon(isNew() ? 'trash' : 'reset'),
      ),
      publishBtn,
    );
    const agentPanel =
      link?.status === 'paired'
        ? h(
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
                '👁',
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
                paused ? '▶' : '⏸',
              ),
            ),
            rail,
          )
        : null;
    right.innerHTML = '';
    right.append(stage, h('div', { class: 'ed-score' }, ring, checks), price, actions);
    if (agentPanel) {
      right.appendChild(agentPanel);
      renderRail();
    }
  };

  const publish = async (btn: HTMLButtonElement) => {
    app.audio.ui('click');
    if (!app.arena.session) {
      openAuthModal(app, { onSuccess: () => renderRight() });
      return;
    }
    btn.disabled = true;
    btn.textContent = '⏳';
    try {
      const res = await app.arena.publishCreation({ kind: 'unit', id: unitId, content: source(), format: 'ts' });
      btn.textContent = `✓ v${res.version}`;
    } catch (e) {
      btn.textContent = '⚠';
      btn.title = (e as Error).message;
      btn.disabled = false;
    }
  };

  /** The race a bot plays in ⚔ Test: one of yours (drafts applied) or a house race. */
  let botRace = raceId || RACE_IDS[0]!;
  const bots = createBotMode({
    app,
    loadCode,
    raceDef: (id) => (races.has(id) ? composed(id) : RACES[id]?.data ?? null),
    pickedRace: () => botRace,
    testRaces,
    raceBtn,
    owner,
    mine: () => mineBots,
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
    if (!races.has(raceId)) {
      raceId = start?.race && races.has(start.race) ? start.race : raceIds()[0] ?? '';
      unitId = start?.unit && races.get(raceId)?.units[start.unit] ? start.unit : firstUnit(raceId);
    }
    renderAll();
  };
  void loadMine();

  const renderAll = () => {
    if (disposed) return;
    renderLeft();
    renderMain();
    renderRight();
  };

  renderHead();
  renderAll();

  return {
    el: root,
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(raf);
      link?.close();
      closeConnect?.(true);
      code?.ed.destroy();
      bots.dispose();
      window.clearTimeout(codeTimer);
    },
  };
}
