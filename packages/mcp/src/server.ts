// Slop War MCP server (stdio). A coding agent pairs with the Editor open in the player's
// browser and edits units, buildings, research, races and bots there: every change shows in the Editor, is checked and priced
// live, and can be paused by the player. Nothing here talks to the Slop War backend.

import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { CODEX, describeApi, parseDocs } from '@slopwar/check/codex.ts';
import { apiTypesSource, botApiSource } from './api-docs.ts';
import { BridgeError, startBridge, type Bridge } from './bridge.ts';
import { BRIDGE_PORTS, type ArtRef, type EditorOp, type EditorOps, type FileKind, type FileRef, type Json } from './protocol.ts';

export const SERVER_NAME = 'slop-war';
const VERSION = '0.1.0';
const API_URI = 'slop-war://api';
/** The one topic of describe_api that is code, not race content. */
const BOT_TOPIC = 'Bot';
let docs: ReturnType<typeof parseDocs> | undefined;
const codex = (only?: string) => (only === BOT_TOPIC ? botApiSource() : describeApi((docs ??= parseDocs(apiTypesSource())), only));

const INSTRUCTIONS = `Slop War Editor bridge. The player has the Slop War Editor open in their browser and sees everything you do there.
1. Ask the player for the 4-character code the Editor shows after they click Connect agent, then call pair_editor.
2. read_file opens a file for the player and returns its source and issues; write_file replaces it and returns the issues left.
   Keep issues at zero errors. Make a few focused changes at a time so the player can follow.
3. Races: call describe_api once to learn every field, its range and meaning. Tune a unit with set_unit_fields. Units are priced from their stats:
   never write costs. A unit fails SW3007 when price.budget > 1 (worth more than 115 value per supply).
   Unit art comes in 2 looks: view 'top' (quick, 1 drawing) or view '3/4' (high quality, 5 facings). Keep one look across a race.
   Draw in a file on disk (a script of yours may print it) and pass write_file its path. Look at the result with preview_art, then fix single shapes with set_unit_fields.
4. Bots: call describe_api with topic Bot once, and read the house bots (Easy, Medium and Hard: ids cadet, captain, commander) for examples.
   Try how a bot handles its units with play_scene: a small fight, done in seconds and the same every time, so a change in the result comes from your change.
   Then test_match for the whole game. Pass the map and seed of a report to play the same match again with your new code.
5. In a report, read faults and refused orders first, then orders (did the bot do what you wrote?) and the story. console.log in the bot shows up in logs.
6. To learn from a ranked match, call match_report with its id.`;

const FILE_KINDS: Record<FileKind, string> = {
  unit: 'a unit',
  building: 'a building',
  research: 'a research',
  race: "a race's own fields: name, mechanics, economy (id: race id)",
  bot: 'a bot, TypeScript against @slopwar/api; `brain(ctx)` from @slopwar/ai/v1 plays whatever the bot leaves to it',
};
/** The files with art, for preview_art. */
const ART_KINDS = Object.keys({ unit: 1, building: 1, race: 1 } satisfies Record<ArtRef['kind'], 1>);
const RACE_PROP = { type: 'string', description: 'Race id. Default: the race open in the Editor.' };
const UNIT_PROPS = { race: RACE_PROP, unit: { type: 'string', description: 'Unit id, e.g. crawler. Default: the unit open in the Editor.' } };
const FILE_PROPS = {
  kind: { type: 'string', enum: Object.keys(FILE_KINDS), description: Object.entries(FILE_KINDS).map(([k, v]) => `${k}: ${v}`).join('; ') },
  race: { ...RACE_PROP, description: 'Race of a unit, building or research. Default: the race open in the Editor.' },
  id: { type: 'string', description: 'Its id. write_file with a new id makes a new one.' },
};
const ARMY = {
  type: 'object',
  minProperties: 1,
  additionalProperties: { type: 'integer', minimum: 1, maximum: 99 },
};
/** The arguments among `keys` that were given; the Editor checks what is in them. */
const given = <T>(a: ToolArgs, ...keys: (keyof T & string)[]): T => Object.fromEntries(keys.filter((k) => a[k] !== undefined && a[k] !== null && a[k] !== '').map((k) => [k, a[k]])) as T;

function fileRef(a: ToolArgs): FileRef {
  const kind = a.kind as FileKind;
  switch (kind) {
    case 'race':
      return { kind, race: str(a.id ?? a.race, 'id') };
    case 'bot':
      return { kind, id: str(a.id, 'id') };
    case 'unit':
    case 'building':
    case 'research':
      return { kind, ...given<{ race?: string }>(a, 'race'), id: str(a.id, 'id') };
    default:
      throw new BridgeError(`'kind' is one of ${Object.keys(FILE_KINDS).join(', ')}.`);
  }
}

function artRef(a: ToolArgs): ArtRef {
  const ref = fileRef(a);
  if (ref.kind === 'bot' || ref.kind === 'research') throw new BridgeError(`A ${ref.kind} has no art: 'kind' is one of ${ART_KINDS.join(', ')}.`);
  return ref;
}

/** The text of write_file: sent along, or read from the agent's disk. */
function fileSource(a: ToolArgs): string {
  const { source, path } = given<{ source?: unknown; path?: unknown }>(a, 'source', 'path');
  if ((source === undefined) === (path === undefined)) throw new BridgeError("Pass either 'source' or 'path'.");
  if (path === undefined) return str(source, 'source');
  const file = str(path, 'path');
  if (!file.endsWith('.ts')) throw new BridgeError(`'path' is a .ts file, not ${file}.`);
  return readFileSync(file, 'utf8');
}

interface ToolDef {
  name: string;
  description: string;
  inputSchema: { type: 'object'; properties: Record<string, unknown>; required?: string[]; additionalProperties?: boolean };
}

const TOOLS: ToolDef[] = [
  {
    name: 'describe_api',
    description: 'Every field a unit (and its weapons, abilities, effects, auras, art, sounds), building, research or race accepts: type, allowed range or choices, required (*) and meaning. Read from the game\'s own checker, so always current. ' +
      `Topic ${BOT_TOPIC}: the TypeScript types a bot is written against, \`ctx\` and \`brain\`.`,
    inputSchema: {
      type: 'object',
      properties: { topic: { type: 'string', enum: [...CODEX.map((c) => c.title), BOT_TOPIC], description: `Only this part. Omit for everything about races. ${BOT_TOPIC} comes only by name.` } },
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
    description: 'What the player has: their races, the units (with their error counts), buildings and research of the open one, their bots with the scenes of each, and the file they are looking at.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'set_unit_fields',
    description:
      'Change fields of a unit (default: the open one). Paths are dot paths into the unit definition: hp, armor, speed, sight, supply, tier, size, shields, ' +
      'weapons.0.damage, weapons.0.cooldown, weapons.0.range, weapons.0.bonus.armored, abilities.<id>.cooldown, art.parts.3.fill, art.facings.se.parts.12, sound.attack.0.gain, ... ' +
      'Lists count from 0. A null value removes an optional field or a list item. Returns its source without art and sound, new price, budget and issues.',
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
    name: 'play_scene',
    description:
      'Play a small fight in the Editor to test how a bot handles its units: `mine` against `enemies`, everything researched, full energy, 2 game minutes at most. Enemies attack and cast by themselves. ' +
      'Armies without `scene` make a new scene tab, with `scene` they change that tab first, and `scene` alone plays the tab as it is. The player sees the tab and can play it too. ' +
      'Same scene and same code, same fight. Returns who won, who is left on both sides, the orders and spells the game took from your bot, the story, faults (with stack), refused orders (SW8xxx, with hints) and console.log lines. Takes seconds.',
    inputSchema: {
      type: 'object',
      properties: {
        bot: { type: 'string', description: 'One of the player\'s bots. Default: the bot open in the Editor.' },
        scene: { type: 'integer', minimum: 1, description: 'Which of the bot\'s scene tabs, 1 is the first (get_editor_state lists them). Change only those you made, unless the player asks.' },
        mine: { ...ARMY, description: 'Your army as race:unit and count, e.g. { "fish:torpedo-ray": 6 }. A bot tied to a race only leads that race.' },
        enemies: { ...ARMY, description: 'The enemy army, of any races.' },
        map: { type: 'string', description: '1v1 map id: the fight is on open ground near its middle. Default: the one picked in the Editor.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'test_match',
    description:
      'Play a practice match in the player\'s browser: a bot against another, each on the race it names (drafts applied). A race-agnostic bot plays the race picked in the Editor, its opponent mirrors it. ' +
      'Returns the same report as play_scene, plus the map and seed to play this match again.',
    inputSchema: {
      type: 'object',
      properties: {
        bot: { type: 'string', description: 'Bot flying your race: a house bot (cadet, captain, commander) or one of the player\'s. Default: the bot open in the Editor, else commander.' },
        vs: { type: 'string', description: 'Bot to play against: a house bot or one of the player\'s. Default: the one picked in the Editor.' },
        map: { type: 'string', description: '1v1 map id, e.g. twin-craters, mistwood or red-canyon. Default: the one picked in the Editor, else random.' },
        seed: { type: 'integer', minimum: 1, description: 'Seed of an earlier report, with its map: plays that match again. Default: random.' },
        minutes: { type: 'number', minimum: 1, maximum: 20, description: 'Game minutes before it is decided on score. Default 20, the ranked length.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'match_report',
    description:
      'Report on a ranked match that already happened (an id from the digest email or the Arena): replays it in the player\'s browser and returns ' +
      'the same report as test_match for one side, plus which bot played. ' +
      'Use it on a loss, then read_file the bot, write_file a fix and play it.',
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
    description: 'Open a unit, building, research, race or bot in the Editor, where the player sees it, and return its TypeScript source, issues and (of a unit) price. House races (bears, fish, bugs) and other loaded races are read-only: their source comes back without opening. ' +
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
      'Pass the text as source, or the path of a file that has it: better for art, which is long. ' +
      'Only a bot is code that runs. The others are read as plain values: numbers, strings, true/false, null, [ ] and { }, without constants, helpers or spreads. To compute art, run your own script and let it print the finished file. ' +
      'Leave out art, sound or emblem to keep the current ones. Returns the source as it is now and its issues: SWxxxx with a fix, or for a bot its type errors by line. Read a file first (for a new id, one of the same kind) and keep its shape.',
    inputSchema: {
      type: 'object',
      properties: {
        ...FILE_PROPS,
        source: { type: 'string', description: 'The whole file. Leave out when you pass path.' },
        path: { type: 'string', description: 'Absolute path of a .ts file on this computer with the whole file.' },
      },
      required: ['kind', 'id'],
      additionalProperties: false,
    },
  },
  {
    name: 'preview_art',
    description:
      'See the art of a unit, building or race emblem as the game draws it: a picture with every facing, 5 frames of each animation, and its real size in a match in two team colours. ' +
      'Look after every change to art. House races work too, to compare with.',
    inputSchema: {
      type: 'object',
      properties: { ...FILE_PROPS, kind: { type: 'string', enum: ART_KINDS }, id: { type: 'string', description: 'Its id; for an emblem the race id.' } },
      required: ['kind', 'id'],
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
  private bridge: Promise<Bridge> | null = null;
  private agent = '';
  private readonly ports: readonly number[];

  constructor(ports = BRIDGE_PORTS) {
    this.ports = ports;
  }

  /** Open the bridge right away so the Editor can connect before the first tool call. */
  async warmUp(): Promise<void> {
    try {
      await this.getBridge();
    } catch (e) {
      process.stderr.write(`${(e as Error).message}\n`);
    }
  }

  private getBridge(): Promise<Bridge> {
    return (this.bridge ??= startBridge(this.ports).catch((e: unknown) => {
      this.bridge = null;
      throw e;
    }));
  }

  private ask<K extends EditorOp>(op: K, args: EditorOps[K]['args']): Promise<EditorOps[K]['result']> {
    return this.getBridge().then((b) => b.request(op, args));
  }

  async callTool(name: string, args: ToolArgs): Promise<unknown> {
    switch (name) {
      case 'describe_api':
        return codex(given<{ topic?: string }>(args, 'topic').topic);
      case 'pair_editor': {
        const b = await this.getBridge();
        await b.pair(str(args.code, 'code'), this.agent);
        return b.request('state', {});
      }
      case 'get_editor_state':
        return this.ask('state', {});
      case 'set_unit_fields': {
        const raw = args.changes;
        if (!Array.isArray(raw) || !raw.length) throw new BridgeError("'changes' must be a non-empty array of { path, value }.");
        const changes = raw.map((c: unknown, i) => {
          const o = (c ?? {}) as { path?: unknown; value?: unknown };
          return { path: str(o.path, `changes[${i}].path`), value: (o.value === undefined ? null : o.value) as Json };
        });
        return this.ask('set', { ...given<EditorOps['reset']['args']>(args, 'race', 'unit'), changes });
      }
      case 'reset_unit':
        return this.ask('reset', given(args, 'race', 'unit'));
      case 'play_scene':
        return this.ask('scene', given(args, 'bot', 'scene', 'mine', 'enemies', 'map'));
      case 'test_match':
        return this.ask('match', given(args, 'bot', 'vs', 'map', 'seed', 'minutes'));
      case 'match_report':
        return this.ask('report', { match: str(args.match, 'match'), ...given<{ player?: string }>(args, 'player') });
      case 'read_file':
        return this.ask('read', { ...fileRef(args), ...(args.look === true ? { look: true } : {}) });
      case 'write_file':
        return this.ask('write', { file: fileRef(args), source: fileSource(args) });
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
        const { name = '' } = (p.clientInfo ?? {}) as { name?: string };
        // claude-code is Claude, antigravity-client is Antigravity
        this.agent = (name.charAt(0).toUpperCase() + name.slice(1, 18)).split('-')[0]!;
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
        const args = (p.arguments ?? {}) as ToolArgs;
        try {
          if (p.name === 'preview_art') {
            const { png } = await this.ask('picture', artRef(args));
            return ok({ content: [{ type: 'image', data: png, mimeType: 'image/png' }] });
          }
          const result = await this.callTool(String(p.name), args);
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
    await (await this.bridge)?.close();
  }
}

/** Run over stdio until stdin closes. Logs go to stderr (stdout is the protocol). */
export async function runMcp(): Promise<void> {
  const mcp = new SlopMcp();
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
