import { afterEach, describe, expect, it } from 'vitest';
import { startBridge, type Bridge } from '../src/bridge.ts';
import { SlopMcp } from '../src/server.ts';
import type { BridgeEvent, EditorReply, EditorState } from '../src/protocol.ts';

const STATE: EditorState = { race: 'bears', races: ['bears'], units: [], buildings: [], research: [], bots: [], unit: 'slinger', def: { hp: 45 }, price: null, issues: [] };

/** A fake Editor tab: reads the event stream and answers every request. */
async function fakeEditor(port: number, code: string, answer: (op: string, args: unknown) => unknown) {
  const ctrl = new AbortController();
  const events: BridgeEvent[] = [];
  const res = await fetch(`http://127.0.0.1:${port}/events?code=${code}`, { signal: ctrl.signal });
  const reader = res.body!.getReader();
  const dec = new TextDecoder();
  let buf = '';
  void (async () => {
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) return;
        buf += dec.decode(value, { stream: true });
        let i: number;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const chunk = buf.slice(0, i);
          buf = buf.slice(i + 2);
          if (!chunk.startsWith('data: ')) continue;
          const ev = JSON.parse(chunk.slice(6)) as BridgeEvent;
          events.push(ev);
          if (ev.type === 'request') {
            const reply: EditorReply = { id: ev.req.id, ok: true, result: answer(ev.req.op, ev.req.args) as EditorState };
            await fetch(`http://127.0.0.1:${port}/reply?code=${code}`, { method: 'POST', body: JSON.stringify(reply) });
          }
        }
      }
    } catch {
      /* aborted */
    }
  })();
  return { events, close: () => ctrl.abort() };
}

let bridge: Bridge | null = null;
afterEach(async () => {
  await bridge?.close();
  bridge = null;
});

describe('editor bridge', () => {
  it('pairs with the editor showing the code and round-trips requests', async () => {
    bridge = await startBridge(0);
    const seen: string[] = [];
    const ed = await fakeEditor(bridge.port, 'K7Q4', (op, args) => {
      seen.push(`${op} ${JSON.stringify(args)}`);
      return STATE;
    });
    await bridge.pair('k7q4', 'Claude');
    const st = await bridge.request('set', { changes: [{ path: 'hp', value: 60 }] });
    expect(st.unit).toBe('slinger');
    expect(seen).toEqual(['set {"changes":[{"path":"hp","value":60}]}']);
    expect(ed.events.some((e) => e.type === 'paired' && e.agent === 'Claude')).toBe(true);
    ed.close();
  });

  it('rejects a code no editor is showing', async () => {
    bridge = await startBridge(0);
    await expect(bridge.pair('ZZZZ', 'Claude', 200)).rejects.toThrow(/No Editor with code ZZZZ/);
    await expect(bridge.pair('nope!', 'Claude', 200)).rejects.toThrow(/not a pair code/);
  });

  it('refuses requests before pairing', async () => {
    bridge = await startBridge(0);
    await expect(bridge.request('state', {})).rejects.toThrow(/Not paired/);
  });
});

describe('mcp protocol', () => {
  it('answers initialize and lists tools', async () => {
    const mcp = new SlopMcp(0);
    const init = (await mcp.handle({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', clientInfo: { name: 'claude-code' } } })) as {
      result: { serverInfo: { name: string } };
    };
    expect(init.result.serverInfo.name).toBe('slop-war');
    expect(await mcp.handle({ jsonrpc: '2.0', method: 'notifications/initialized' })).toBeNull();
    const list = (await mcp.handle({ jsonrpc: '2.0', id: 2, method: 'tools/list' })) as { result: { tools: { name: string }[] } };
    expect(list.result.tools.map((t) => t.name)).toContain('set_unit_fields');
    const call = (await mcp.handle({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'get_editor_state', arguments: {} } })) as {
      result: { isError?: boolean; content: { text: string }[] };
    };
    expect(call.result.isError).toBe(true);
    expect(call.result.content[0]!.text).toMatch(/Not paired/);
    await mcp.close();
  });
});
