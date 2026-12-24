// Browser side of the agent bridge: the Editor connects to the MCP server running on the
// player's machine (127.0.0.1), shows a pair code, and runs the agent's requests.

import {
  BRIDGE_ORIGIN,
  PAIR_ALPHABET,
  PAIR_CODE_LENGTH,
  type BridgeEvent,
  type EditorOp,
  type EditorOps,
  type EditorReply,
  type EditorRequest,
} from '@slopwar/mcp/protocol.ts';

export type AgentStatus = 'connecting' | 'waiting' | 'paired' | 'unreachable';

/** Runs one agent request; every op must be handled (checked at compile time). */
export type AgentHandlers = { [K in EditorOp]: (args: EditorOps[K]['args']) => Promise<EditorOps[K]['result']> };

export function newPairCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(PAIR_CODE_LENGTH));
  return [...bytes].map((b) => PAIR_ALPHABET[b % PAIR_ALPHABET.length]).join('');
}

export class AgentLink {
  readonly code = newPairCode();
  status: AgentStatus = 'connecting';
  agent = '';
  private es: EventSource | null = null;
  private retry = 0;
  private queue: Promise<void> = Promise.resolve();
  private readonly onStatus: (s: AgentStatus) => void;
  private readonly handlers: AgentHandlers;

  constructor(handlers: AgentHandlers, onStatus: (s: AgentStatus) => void) {
    this.handlers = handlers;
    this.onStatus = onStatus;
  }

  open(): void {
    this.close();
    if (this.status !== 'unreachable') this.set('connecting');
    const es = new EventSource(`${BRIDGE_ORIGIN}/events?code=${this.code}`);
    this.es = es;
    es.onmessage = (m) => {
      const ev = JSON.parse(m.data as string) as BridgeEvent;
      if (ev.type === 'hello') this.set(this.agent ? 'paired' : 'waiting');
      else if (ev.type === 'paired') {
        this.agent = ev.agent;
        this.set('paired');
      } else if (ev.type === 'replaced') this.close();
      else if (ev.type === 'request') this.run(ev.req);
    };
    // EventSource retries dropped connections on its own, but gives up for good when the
    // browser blocks the request (CORS, local network access); then we retry ourselves.
    es.onerror = () => {
      this.set('unreachable');
      if (es.readyState === EventSource.CLOSED && this.es === es) this.retry = window.setTimeout(() => this.open(), 2000);
    };
  }

  close(): void {
    window.clearTimeout(this.retry);
    this.es?.close();
    this.es = null;
  }

  private set(s: AgentStatus): void {
    if (this.status === s) return;
    this.status = s;
    this.onStatus(s);
  }

  /** Requests run one at a time, in order, so the player can follow them. */
  private run(req: EditorRequest): void {
    this.queue = this.queue.then(async () => {
      let reply: EditorReply;
      try {
        const handler = this.handlers[req.op] as ((a: typeof req.args) => Promise<EditorOps[EditorOp]['result']>) | undefined;
        if (!handler) throw new Error('The Editor is newer than this Slop War MCP server. Restart the server, then pair again.');
        reply = { id: req.id, ok: true, result: await handler(req.args) };
      } catch (e) {
        reply = { id: req.id, ok: false, error: (e as Error).message };
      }
      try {
        // text/plain keeps this a simple request (no CORS preflight).
        await fetch(`${BRIDGE_ORIGIN}/reply?code=${this.code}`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(reply) });
      } catch {
        this.set('unreachable');
      }
    });
  }
}
