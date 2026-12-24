// Local bridge between the MCP server and the Editor tab: an HTTP server on 127.0.0.1 that the
// Editor (on slop-war.com or a dev server) opens an EventSource to, keyed by a pair code.
// Requests go down the event stream; the Editor POSTs replies back.

import http from 'node:http';
import type { AddressInfo } from 'node:net';
import {
  REQUEST_TIMEOUT_MS,
  bridgeOrigin,
  isPairCode,
  type BridgeEvent,
  type EditorOp,
  type EditorOps,
  type EditorReply,
} from './protocol.ts';

interface Session {
  res: http.ServerResponse;
  keepAlive: ReturnType<typeof setInterval>;
}

interface Pending {
  resolve: (r: EditorReply) => void;
  timer: ReturnType<typeof setTimeout>;
}

export interface Bridge {
  readonly port: number;
  /** Bind to the Editor showing `code`; waits up to `waitMs` for it to connect. */
  pair(code: string, agent: string, waitMs?: number): Promise<void>;
  readonly paired: string | null;
  request<K extends EditorOp>(op: K, args: EditorOps[K]['args']): Promise<EditorOps[K]['result']>;
  close(): Promise<void>;
}

export class BridgeError extends Error {}

/** What a bridge says about itself to the next MCP server that finds its port taken. */
interface Holder {
  pid: number;
  agent: string;
}

/** Who has `port`, for the player to find and close. */
async function holderOf(port: number): Promise<string> {
  try {
    const res = await fetch(bridgeOrigin(port), { signal: AbortSignal.timeout(500) });
    const { pid, agent } = (await res.json()) as Holder;
    return `${port}: process ${pid}, the Slop War MCP server of ${agent || 'an agent that has not paired'}`;
  } catch {
    return `${port}: another program`;
  }
}

/** Opens a bridge on the first free port. */
export async function startBridge(ports: readonly number[]): Promise<Bridge> {
  for (const port of ports) {
    try {
      return await listen(port);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EADDRINUSE') throw e;
    }
  }
  throw new BridgeError(`Every port of the Editor bridge is in use. Stop one of these and retry.\n${(await Promise.all(ports.map(holderOf))).join('\n')}`);
}

function listen(port: number): Promise<Bridge> {
  const sessions = new Map<string, Session>();
  const pending = new Map<number, Pending>();
  let paired: string | null = null;
  let nextId = 1;

  const send = (code: string, ev: BridgeEvent): boolean => {
    const s = sessions.get(code);
    if (!s) return false;
    s.res.write(`data: ${JSON.stringify(ev)}\n\n`);
    return true;
  };

  const cors = (res: http.ServerResponse): void => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    // Chrome's Local Network Access preflight for a public page reaching 127.0.0.1.
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
  };

  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    // no CORS headers here: other programs may read this, websites may not
    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ pid: process.pid, agent: agentName } satisfies Holder));
      return;
    }
    cors(res);
    const code = (url.searchParams.get('code') ?? '').toUpperCase();
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type' });
      res.end();
      return;
    }
    if (!isPairCode(code)) {
      res.writeHead(400, { 'Content-Type': 'text/plain' });
      res.end('bad pair code');
      return;
    }
    if (req.method === 'GET' && url.pathname === '/events') {
      const old = sessions.get(code);
      if (old) {
        old.res.write(`data: ${JSON.stringify({ type: 'replaced' } satisfies BridgeEvent)}\n\n`);
        clearInterval(old.keepAlive);
        old.res.end();
      }
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      const keepAlive = setInterval(() => res.write(': ping\n\n'), 15_000);
      const session: Session = { res, keepAlive };
      sessions.set(code, session);
      send(code, paired === code ? { type: 'paired', agent: agentName } : { type: 'hello' });
      req.on('close', () => {
        clearInterval(keepAlive);
        if (sessions.get(code) === session) sessions.delete(code);
      });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/reply') {
      let body = '';
      req.setEncoding('utf8');
      req.on('data', (chunk: string) => {
        body += chunk;
        if (body.length > 4_000_000) req.destroy();
      });
      req.on('end', () => {
        let reply: EditorReply;
        try {
          reply = JSON.parse(body) as EditorReply;
        } catch {
          res.writeHead(400).end();
          return;
        }
        const p = pending.get(reply.id);
        if (p && code === paired) {
          pending.delete(reply.id);
          clearTimeout(p.timer);
          p.resolve(reply);
        }
        res.writeHead(204).end();
      });
      return;
    }
    res.writeHead(404).end();
  });

  let agentName = '';

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      server.off('error', reject);
      const bridge: Bridge = {
        port: (server.address() as AddressInfo).port,
        get paired() {
          return paired;
        },
        async pair(raw, agent, waitMs = 5000) {
          const code = raw.trim().toUpperCase();
          if (!isPairCode(code)) throw new BridgeError(`'${raw}' is not a pair code. The Editor shows a 4-character code after you click Connect agent.`);
          const until = Date.now() + waitMs;
          while (!sessions.has(code) && Date.now() < until) await new Promise((r) => setTimeout(r, 100));
          if (!sessions.has(code)) {
            throw new BridgeError(
              `No Editor with code ${code} is connected. Open the Editor on slop-war.com, click Connect agent, and allow local network access if the browser asks.`,
            );
          }
          paired = code;
          agentName = agent;
          send(code, { type: 'paired', agent });
        },
        request(op, args) {
          const code = paired;
          if (!code) return Promise.reject(new BridgeError('Not paired with an Editor yet. Ask the player for the code shown in the Editor, then call pair_editor.'));
          const id = nextId++;
          return new Promise((res, rej) => {
            const timer = setTimeout(() => {
              pending.delete(id);
              rej(new BridgeError('The Editor did not answer in time (it may be paused or closed).'));
            }, REQUEST_TIMEOUT_MS);
            pending.set(id, {
              timer,
              resolve: (r) => (r.ok ? res(r.result as never) : rej(new BridgeError(r.error))),
            });
            if (!send(code, { type: 'request', req: { id, op, args } as never })) {
              clearTimeout(timer);
              pending.delete(id);
              rej(new BridgeError(`The Editor with code ${code} is not connected. Reopen it, click Connect agent and pair again.`));
            }
          });
        },
        close() {
          for (const s of sessions.values()) {
            clearInterval(s.keepAlive);
            s.res.end();
          }
          for (const p of pending.values()) clearTimeout(p.timer);
          return new Promise((r) => server.close(() => r()));
        },
      };
      resolve(bridge);
    });
  });
}
