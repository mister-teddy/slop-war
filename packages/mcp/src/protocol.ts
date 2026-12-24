// Wire protocol between the local MCP server and the Editor open in the player's browser.
// The MCP server never talks to the Slop War backend: it opens a bridge on 127.0.0.1 and the
// Editor tab connects to it (Server-Sent Events down, POST replies up). Every agent edit runs
// inside the Editor, so the player sees it happen.

/** An MCP server takes the first free one, so several agents can run at a time. The Editor looks for its agent on all of them. */
export const BRIDGE_PORTS: readonly number[] = [47717, 47718, 47719, 47720, 47721];
export const bridgeOrigin = (port: number) => `http://127.0.0.1:${port}`;
/** Pair codes: 4 characters from this alphabet (no look-alikes). */
export const PAIR_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const PAIR_CODE_LENGTH = 4;
/** How long the MCP server waits for the Editor to answer (it may be paused by the player). */
export const REQUEST_TIMEOUT_MS = 180_000;

export type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

export interface EditorIssue {
  code: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  fix?: string;
  /** Path inside the unit definition, e.g. ['weapons', 0, 'damage']. */
  path: (string | number)[];
}

/** An error in a bot's code; a warning is a type error. */
export interface CodeIssue {
  severity: 'error' | 'warning';
  line: number;
  message: string;
}

export interface EditorPrice {
  minerals: number;
  gas: number;
  /** Build time in seconds. */
  time: number;
  /** Strength in mineral-equivalents (morphs include what they grow from). */
  value: number;
  /** value / (115 x supply). Above 1 is SW3007: raise supply or weaken the unit. */
  budget: number;
}

export interface UnitSummary {
  id: string;
  name: string;
  tier: number;
  edited: boolean;
  errors: number;
}

/** Fighters by `race:unit`, and how many. */
export type ArmyCount = Readonly<Record<string, number>>;

/** A fight set up by hand: your units, played by the bot, against enemies that attack and cast on their own. */
export interface SceneSetup {
  mine: ArmyCount;
  enemies: ArmyCount;
}

export interface BotSummary {
  id: string;
  /** The race it is tied to; null plays any. */
  race: string | null;
  /** Its scene tabs, in order. */
  scenes: SceneSetup[];
}

export interface EditorState {
  /** The player's races. */
  races: string[];
  /** The one that is open; null while the player has none. */
  race: { id: string; units: UnitSummary[]; buildings: string[]; research: string[] } | null;
  bots: BotSummary[];
  /** The file the player is looking at. */
  open: string | null;
}

export interface FieldChange {
  /** Dot path into the unit definition: 'hp', 'tier', 'weapons.0.damage', 'art.facings.se.parts.12.fill'. */
  path: string;
  /** New value; null removes an optional field or a list item. */
  value: Json;
}

type NoArgs = Record<string, never>;
/** A unit; default: the open one. */
type UnitRef = { race?: string; unit?: string };

/** A file the Code tab can open: a unit, building or research of a race, the race's own fields, or a bot. */
export type FileRef = ArtRef | { kind: 'research'; race?: string; id: string } | { kind: 'bot'; id: string };
export type FileKind = FileRef['kind'];
/** The files with art: a unit, a building, or a race with its emblem. */
export type ArtRef = { kind: 'unit' | 'building'; race?: string; id: string } | { kind: 'race'; race: string };

export interface EditorFile {
  file: string;
  source: string;
  /** What is wrong with it; a race file that does not parse has one SW0000 error. */
  issues: EditorIssue[] | CodeIssue[];
  /** Of a unit. */
  price?: EditorPrice;
}

/** What a bot did in a match or a scene. */
export interface MatchReport {
  result: 'win' | 'loss' | 'draw';
  /** Map id and seed it was played on. The same ones play the same match again. */
  map: string;
  seed: number;
  /** How long it took, `m:ss`. */
  time: string;
  summary: string;
  /** Fighters alive at the end. */
  left: { you: ArmyCount; enemy: ArmyCount };
  /** The orders the game took from your bot, by kind and what they are about: `ability fish:storm`. */
  orders: Record<string, number>;
  /** Every placement, build, train, research, cast, death (with its killer) and defeat, `m:ss` timed, the same ones of a second as `×n`, latest 300 lines. */
  story: string[];
  /** Your bot's crashes and timeouts. */
  faults: { tick: number; code: string; message: string; stack?: string }[];
  /** Commands the game refused, by code. */
  rejected: { code: string; count: number; example: string; hint?: string }[];
  /** Your bot's console.log lines, `tick: text`. */
  logs: string[];
}
export interface MatchArgs {
  /** Bot flying your race; default: the bot open in the Editor, else commander. */
  bot?: string;
  /** Bot to play against, a house bot or the player's; default commander. */
  vs?: string;
  /** 1v1 map id; default a random one. */
  map?: string;
  seed?: number;
  minutes?: number;
}

/** `scene` alone plays that tab, with armies it changes the tab first, armies alone make a new one. */
export interface SceneArgs extends Partial<SceneSetup> {
  /** Default: the bot open in the Editor. */
  bot?: string;
  /** One of its scene tabs; 1 is the first. */
  scene?: number;
  /** 1v1 map id. Default: the one picked in the Editor. */
  map?: string;
}

export interface ReportArgs {
  /** Ranked match id, from the digest email or the Arena (the `replay=` of its link). */
  match: string;
  /** Whose bot to report on. Default: the signed-in player, else the loser. */
  player?: string;
}

/** Every operation the MCP server can ask the Editor to do, with its arguments and result. */
export interface EditorOps {
  state: { args: NoArgs; result: EditorState };
  set: { args: UnitRef & { changes: FieldChange[] }; result: EditorFile };
  reset: { args: UnitRef; result: EditorFile };
  /** `look`: include art, sound and emblem (left out by default). */
  read: { args: FileRef & { look?: boolean }; result: EditorFile };
  write: { args: { file: FileRef; source: string }; result: EditorFile };
  /** A PNG in base64. */
  picture: { args: ArtRef; result: { png: string } };
  match: { args: MatchArgs; result: MatchReport };
  /** Also says which tab it played. */
  scene: { args: SceneArgs; result: MatchReport & { scene: number } };
  report: { args: ReportArgs; result: MatchReport & { player: string; bot: string; opponent: string } };
}
export type EditorOp = keyof EditorOps;

export type EditorRequest = { [K in EditorOp]: { id: number; op: K; args: EditorOps[K]['args'] } }[EditorOp];

export type EditorReply = { id: number; ok: true; result: EditorOps[EditorOp]['result'] } | { id: number; ok: false; error: string };

/** Events the bridge streams to the Editor. */
export type BridgeEvent =
  /** Connected, and no agent has paired with this code yet. */
  | { type: 'hello' }
  | { type: 'paired'; agent: string }
  | { type: 'request'; req: EditorRequest }
  /** Another Editor tab took over this pair code. */
  | { type: 'replaced' };

export function isPairCode(code: string): boolean {
  return code.length === PAIR_CODE_LENGTH && [...code].every((c) => PAIR_ALPHABET.includes(c));
}
