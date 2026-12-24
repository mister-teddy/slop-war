// Browser side of the agent bridge: the Editor connects to the MCP server running on the
// player's machine (127.0.0.1), shows a pair code, and runs the agent's requests.

import {
  BRIDGE_PORTS,
  PAIR_ALPHABET,
  PAIR_CODE_LENGTH,
  bridgeOrigin,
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
  /** The ports it looks on; only the agent's once paired. */
  private readonly links = new Map<number, EventSource>();
  /** Those where nobody answers. */
  private readonly silent = new Set<number>();
  private queue: Promise<void> = Promise.resolve();
  private readonly onStatus: (s: AgentStatus) => void;
  private readonly handlers: AgentHandlers;

  constructor(handlers: AgentHandlers, onStatus: (s: AgentStatus) => void) {
    this.handlers = handlers;
    this.onStatus = onStatus;
  }

  open(): void {
    for (const port of BRIDGE_PORTS) if (!this.links.has(port)) this.connect(port);
  }

  private connect(port: number): void {
    const es = new EventSource(`${bridgeOrigin(port)}/events?code=${this.code}`);
    this.links.set(port, es);
    es.onmessage = (m) => {
      const ev = JSON.parse(m.data as string) as BridgeEvent;
      this.silent.delete(port);
      if (ev.type === 'hello') this.set('waiting');
      else if (ev.type === 'paired') {
        this.agent = ev.agent;
        for (const other of BRIDGE_PORTS) if (other !== port) this.drop(other);
        this.set('paired');
      } else if (ev.type === 'replaced') this.close();
      else if (ev.type === 'request') this.run(ev.req, port);
    };
    // EventSource retries dropped connections on its own, but gives up for good when the
    // browser blocks the request (CORS, local network access); then we retry ourselves.
    es.onerror = () => {
      this.silent.add(port);
      if (this.silent.size === this.links.size) this.set('unreachable');
      if (es.readyState === EventSource.CLOSED) window.setTimeout(() => this.links.get(port) === es && this.connect(port), 2000);
      // the agent may come back on another port
      this.open();
    };
  }

  private drop(port: number): void {
    this.links.get(port)?.close();
    this.links.delete(port);
    this.silent.delete(port);
  }

  close(): void {
    for (const port of BRIDGE_PORTS) this.drop(port);
  }

  private set(s: AgentStatus): void {
    if (this.status === s) return;
    this.status = s;
    this.onStatus(s);
  }

  /** Requests run one at a time, in order, so the player can follow them. */
  private run(req: EditorRequest, port: number): void {
    this.queue = this.queue.then(async () => {
      let reply: EditorReply;
      try {
        const handler = this.handlers[req.op] as ((a: typeof req.args) => Promise<EditorOps[EditorOp]['result']>) | undefined;
        if (!handler) throw new Error('This Editor and this Slop War MCP server are not the same version. Reload the page, restart the server, then pair again.');
        reply = { id: req.id, ok: true, result: await handler(req.args) };
      } catch (e) {
        reply = { id: req.id, ok: false, error: (e as Error).message };
      }
      try {
        // text/plain keeps this a simple request (no CORS preflight).
        await fetch(`${bridgeOrigin(port)}/reply?code=${this.code}`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(reply) });
      } catch {
        this.set('unreachable');
      }
    });
  }
}
