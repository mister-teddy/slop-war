// Slop War MCP server (stdio). A coding agent pairs with the Editor open in the player's
// browser and edits units, buildings, research, races and bots there: every change shows in the Editor, is checked and priced
// live, and can be paused or undone by the player. Nothing here talks to the Slop War backend.

import { createInterface } from 'node:readline';
import { CODEX, describeApi, parseDocs } from '@slopwar/check/codex.ts';
import { apiTypesSource } from './api-docs.ts';
import { BridgeError, startBridge, type Bridge } from './bridge.ts';
import { BRIDGE_PORT, type EditorOp, type EditorOps, type FileKind, type FileRef, type Json } from './protocol.ts';

export const SERVER_NAME = 'slop-war';
const VERSION = '0.1.0';
const API_URI = 'slop-war://api';
let docs: ReturnType<typeof parseDocs> | undefined;
const codex = (only?: string) => describeApi((docs ??= parseDocs(apiTypesSource())), only);

const INSTRUCTIONS = `Slop War Editor bridge. The player has the Slop War Editor open in their browser.
1. Ask the player for the 4-character code the Editor shows after they click Connect agent, then call pair_editor.
2. Call describe_api once to learn every field, its range and meaning. Use get_editor_state, and select to show the player what you open. Units are priced automatically from their stats:
   never write costs. A unit fails SW3007 when price.budget > 1 (worth more than 115 value per supply).
3. Change units with set_unit_fields. Every change shows live in the Editor and returns the new price and issues
   (SWxxxx codes with a fix). Keep issues at zero errors. Make a few focused changes at a time so the player can follow.
4. Unit art and sound, buildings, research, race fields and bots: read_file (look: true for art and sound), then write_file with the whole new source.
   A new id makes a new one. Unit art comes in 2 looks: view 'top' (quick, 1 drawing) or view '3/4' (high quality, 5 facings). Keep one look across a race.
5. Call test_match to see how the race plays; read its story, faults and refused commands before the next change.
6. To learn from a ranked match, call match_report with its id.`;

const FILE_KINDS: Record<FileKind, string> = {
  unit: 'a unit',
  building: 'a building',
  research: 'a research',
  race: "a race's own fields: name, mechanics, economy (id: race id)",
  bot: 'a bot, TypeScript against @slopwar/api',
};
const RACE_PROP = { type: 'string', description: 'Race id. Default: the race open in the Editor.' };
const UNIT_PROPS = { race: RACE_PROP, unit: { type: 'string', description: 'Unit id, e.g. crawler. Default: the unit open in the Editor.' } };
const FILE_PROPS = {
  kind: { type: 'string', enum: Object.keys(FILE_KINDS), description: Object.entries(FILE_KINDS).map(([k, v]) => `${k}: ${v}`).join('; ') },
  race: { ...RACE_PROP, description: 'Race of a unit, building or research. Default: the race open in the Editor.' },
  id: { type: 'string', description: 'Its id. write_file with a new id makes a new one.' },
};
const optStr = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined);

function fileRef(a: ToolArgs): FileRef {
  const kind = a.kind as FileKind;
  const race = optStr(a.race) ? { race: a.race as string } : {};
  switch (kind) {
    case 'race':
      return { kind, race: str(a.id ?? a.race, 'id') };
    case 'bot':
      return { kind, id: str(a.id, 'id') };
    case 'unit':
    case 'building':
    case 'research':
      return { kind, ...race, id: str(a.id, 'id') };
    default:
      throw new BridgeError(`'kind' is one of ${Object.keys(FILE_KINDS).join(', ')}.`);
  }
}

interface ToolDef {
  name: string;
  description: string;
  inputSchema: { type: 'object'; properties: Record<string, unknown>; required?: string[]; additionalProperties?: boolean };
}

const TOOLS: ToolDef[] = [
  {
    name: 'describe_api',
    description: 'Every field a unit (and its weapons, abilities, effects, auras, art, sounds), building, research or race accepts: type, allowed range or choices, required (*) and meaning. Read from the game\'s own checker, so always current.',
    inputSchema: {
      type: 'object',
      properties: { topic: { type: 'string', enum: CODEX.map((c) => c.title), description: 'Only this part. Omit for all.' } },
      additionalProperties: false,
    },
  },
  {
    name: 'pair_editor',
    description: 'Connect to the Slop War Editor open in the player\'s browser, using the 4-character code it shows after Connect agent.',
    inputSchema: { type: 'object', properties: { code: { type: 'string', description: 'Pair code, e.g. K7Q4' } }, required: ['code'], additionalProperties: false },
  },
  {
    name: 'get_editor_state',
    description: 'The race and unit open in the Editor: the unit definition (no art or sound), its computed price and budget, check issues, and the race\'s units, buildings, research and the player\'s bots.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'select',
    description: 'Point at a unit, building, research, race or bot in the Editor\'s sidebar and open it, so the player sees what you work on. Returns the Editor state.',
    inputSchema: { type: 'object', properties: FILE_PROPS, required: ['kind', 'id'], additionalProperties: false },
  },
  {
    name: 'set_unit_fields',
    description:
      'Change fields of a unit (default: the open one). Paths are dot paths into the unit definition: hp, armor, speed, sight, supply, tier, size, shields, ' +
      'weapons.0.damage, weapons.0.cooldown, weapons.0.range, weapons.0.bonus.armored, abilities.<id>.cooldown, ... A null value removes an optional field. ' +
      'Art and sound: write_file the unit. Returns the new price, budget and issues.',
    inputSchema: {
      type: 'object',
      properties: {
        ...UNIT_PROPS,
        changes: {
          type: 'array',
          minItems: 1,
          items: {
            type: 'object',
            properties: { path: { type: 'string' }, value: { description: 'Any JSON value' } },
            required: ['path', 'value'],
            additionalProperties: false,
          },
        },
      },
      required: ['changes'],
      additionalProperties: false,
    },
  },
  {
    name: 'test_match',
    description:
      'Play a practice match in the player\'s browser: a bot against another, each on the race it names (drafts applied). A race-agnostic bot plays the race picked in the Editor, its opponent mirrors it. ' +
      'Returns result, minutes, the turning points, your bot\'s faults (with stack), commands the game refused (SW8xxx, with hints) and its console.log lines. Takes about a minute.',
    inputSchema: {
      type: 'object',
      properties: {
        bot: { type: 'string', description: 'Bot flying your race: a house bot (cadet, captain, commander) or one of the player\'s. Default: the bot open in the Editor\'s bot tab, else commander.' },
        vs: { type: 'string', description: 'Bot to play against: a house bot or one of the player\'s. Default: commander.' },
        map: { type: 'string', description: '1v1 map id, e.g. twin-craters, mistwood or red-canyon. Default: a random 1v1 map; the report names the map played.' },
        minutes: { type: 'number', minimum: 1, maximum: 20, description: 'Game minutes before it is decided on score. Default 20, the ranked length.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'match_report',
    description:
      'Report on a ranked match that already happened (an id from the digest email or the Arena): replays it in the player\'s browser and returns ' +
      'the same report as test_match for one side: result, turning points, faults, refused commands and console.log lines, plus which bot played. ' +
      'Use it on a loss, then read_file the bot, write_file a fix and test_match it.',
    inputSchema: {
      type: 'object',
      properties: {
        match: { type: 'string', description: 'Match id, e.g. 01M95YFH488K1DAH5XJD6Z37B4 (the replay= part of a replay link).' },
        player: { type: 'string', description: 'Handle whose side to report. Default: the signed-in player, else the loser.' },
      },
      required: ['match'],
      additionalProperties: false,
    },
  },
  {
    name: 'reset_unit',
    description: 'Drop every change to a unit (default: the open one) and go back to its saved definition.',
    inputSchema: { type: 'object', properties: UNIT_PROPS, additionalProperties: false },
  },
  {
    name: 'read_file',
    description: 'Open a unit, building, research, race or bot in the Editor\'s Code tab and return its TypeScript source. House races (bears, fish, bugs) and other loaded races are read-only: their source comes back without opening. ' +
      'Art, sound and emblem are left out unless look is true.',
    inputSchema: {
      type: 'object',
      properties: { ...FILE_PROPS, look: { type: 'boolean', description: 'Include art, sound and emblem. Default false.' } },
      required: ['kind', 'id'],
      additionalProperties: false,
    },
  },
  {
    name: 'write_file',
    description:
      'Replace the whole source of a unit, building, research, race or bot, as if the player typed it in the Code tab. ' +
      'Leave out art, sound or emblem to keep the current ones. Returns the check issues (SWxxxx with a fix). Read a file first (for a new id, one of the same kind) and keep its shape. Bots return no issues: test_match runs them.',
    inputSchema: {
      type: 'object',
      properties: { ...FILE_PROPS, source: { type: 'string', description: 'The whole file.' } },
      required: ['kind', 'id', 'source'],
      additionalProperties: false,
    },
  },
];

type ToolArgs = Record<string, unknown>;

interface Rpc {
  jsonrpc: '2.0';
  id?: number | string | null;
  method?: string;
  params?: Record<string, unknown>;
}

const str = (v: unknown, name: string): string => {
  if (typeof v !== 'string' || !v) throw new BridgeError(`'${name}' must be a non-empty string.`);
  return v;
};

export class SlopMcp {
  private bridge: Bridge | null = null;
  private bridgeError: string | null = null;
  private agent = 'Agent';
  private readonly port: number;

  constructor(port = BRIDGE_PORT) {
    this.port = port;
  }

  /** Open the bridge right away so the Editor can connect before the first tool call. */
  async warmUp(): Promise<void> {
    try {
      await this.getBridge();
    } catch (e) {
      process.stderr.write(`${(e as Error).message}\n`);
    }
  }

  private async getBridge(): Promise<Bridge> {
    if (this.bridge) return this.bridge;
    try {
      this.bridge = await startBridge(this.port);
      this.bridgeError = null;
      return this.bridge;
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      this.bridgeError =
        code === 'EADDRINUSE'
          ? `Port ${this.port} on 127.0.0.1 is in use (another Slop War MCP server?). Close it and retry.`
          : `Could not open the Editor bridge: ${(e as Error).message}`;
      throw new BridgeError(this.bridgeError);
    }
  }

  private ask<K extends EditorOp>(op: K, args: EditorOps[K]['args']): Promise<EditorOps[K]['result']> {
    return this.getBridge().then((b) => b.request(op, args));
  }

  /** Open the unit `args` names, if any. */
  private async selectUnit(args: ToolArgs): Promise<void> {
    const unit = optStr(args.unit);
    if (unit) await this.ask('select', { kind: 'unit', id: unit, ...(optStr(args.race) ? { race: args.race as string } : {}) });
  }

  async callTool(name: string, args: ToolArgs): Promise<unknown> {
    switch (name) {
      case 'describe_api':
        return codex(typeof args.topic === 'string' ? args.topic : undefined);
      case 'pair_editor': {
        const b = await this.getBridge();
        await b.pair(str(args.code, 'code'), this.agent);
        return b.request('state', {});
      }
      case 'get_editor_state':
        return this.ask('state', {});
      case 'select':
        return this.ask('select', fileRef(args));
      case 'set_unit_fields': {
        const raw = args.changes;
        if (!Array.isArray(raw) || !raw.length) throw new BridgeError("'changes' must be a non-empty array of { path, value }.");
        const changes = raw.map((c: unknown, i) => {
          const o = (c ?? {}) as { path?: unknown; value?: unknown };
          return { path: str(o.path, `changes[${i}].path`), value: (o.value === undefined ? null : o.value) as Json };
        });
        await this.selectUnit(args);
        return this.ask('set', { changes });
      }
      case 'reset_unit':
        await this.selectUnit(args);
        return this.ask('reset', {});
      case 'test_match':
        return this.ask('match', {
          ...(typeof args.bot === 'string' ? { bot: args.bot } : {}),
          ...(typeof args.vs === 'string' ? { vs: args.vs } : {}),
          ...(typeof args.map === 'string' ? { map: args.map } : {}),
          ...(typeof args.minutes === 'number' ? { minutes: Math.min(20, Math.max(1, args.minutes)) } : {}),
        });
      case 'match_report':
        return this.ask('report', { match: str(args.match, 'match'), ...(typeof args.player === 'string' && args.player ? { player: args.player } : {}) });
      case 'read_file':
        return this.ask('read', { ...fileRef(args), ...(args.look === true ? { look: true } : {}) });
      case 'write_file':
        return this.ask('write', { file: fileRef(args), source: str(args.source, 'source') });
      default:
        throw new BridgeError(`Unknown tool '${name}'.`);
    }
  }

  /** Handle one JSON-RPC message; returns the response, or null for notifications. */
  async handle(msg: Rpc): Promise<object | null> {
    const id = msg.id ?? null;
    const ok = (result: unknown) => ({ jsonrpc: '2.0', id, result });
    if (msg.id === undefined) return null; // notification (e.g. notifications/initialized)
    switch (msg.method) {
      case 'initialize': {
        const p = msg.params ?? {};
        const info = (p.clientInfo ?? {}) as { name?: string; title?: string };
        this.agent = prettyAgent(info.title ?? info.name);
        return ok({
          protocolVersion: typeof p.protocolVersion === 'string' ? p.protocolVersion : '2025-06-18',
          capabilities: { tools: {}, resources: {} },
          serverInfo: { name: SERVER_NAME, version: VERSION },
          instructions: INSTRUCTIONS,
        });
      }
      case 'ping':
        return ok({});
      case 'tools/list':
        return ok({ tools: TOOLS });
      case 'resources/list':
        return ok({ resources: [{ uri: API_URI, name: 'Slop War content API', description: 'Every field, range and meaning (same as describe_api).', mimeType: 'text/plain' }] });
      case 'resources/read':
        if (msg.params?.uri !== API_URI) return { jsonrpc: '2.0', id, error: { code: -32602, message: `Unknown resource ${String(msg.params?.uri)}` } };
        return ok({ contents: [{ uri: API_URI, mimeType: 'text/plain', text: codex() }] });
      case 'tools/call': {
        const p = msg.params ?? {};
        try {
          const result = await this.callTool(String(p.name), (p.arguments ?? {}) as ToolArgs);
          return ok({ content: [{ type: 'text', text: typeof result === 'string' ? result : JSON.stringify(result, null, 1) }] });
        } catch (e) {
          return ok({ content: [{ type: 'text', text: (e as Error).message }], isError: true });
        }
      }
      default:
        return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${msg.method}` } };
    }
  }

  async close(): Promise<void> {
    await this.bridge?.close();
  }
}

function prettyAgent(name: string | undefined): string {
  if (!name) return 'Agent';
  if (/claude/i.test(name)) return 'Claude';
  return name.length > 18 ? name.slice(0, 18) : name;
}

/** Run over stdio until stdin closes. Logs go to stderr (stdout is the protocol). */
export async function runMcp(port = BRIDGE_PORT): Promise<void> {
  const mcp = new SlopMcp(port);
  void mcp.warmUp();
  const rl = createInterface({ input: process.stdin });
  const write = (o: object) => process.stdout.write(JSON.stringify(o) + '\n');
  const inflight = new Set<Promise<void>>();
  rl.on('line', (line) => {
    if (!line.trim()) return;
    let msg: Rpc;
    try {
      msg = JSON.parse(line) as Rpc;
    } catch {
      write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
      return;
    }
    const job = mcp.handle(msg).then((res) => {
      if (res) write(res);
    });
    inflight.add(job);
    void job.finally(() => inflight.delete(job));
  });
  await new Promise<void>((r) => rl.once('close', () => r()));
  await Promise.allSettled([...inflight]);
  await mcp.close();
}
