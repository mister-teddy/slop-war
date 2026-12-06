// The Editor's bot mode: the house bots and your copies. Guided turns the bot's `params` knobs,
// Code is the whole file, Test plays your race (drafts included) against a house bot.

import { HOUSE_OWNER, catalogRef, type RaceDef } from '@slopwar/api';
import type { MatchReport } from '@slopwar/mcp/protocol.ts';
import type { ReplayFile } from '@slopwar/engine/replay.ts';
import { botSourceText, draftBotRef, houseBots } from '../net/content.ts';
import type { App } from './app.ts';
import { openAuthModal } from './auth.ts';
import type { CodeEditor } from './code-editor.ts';
import { testMatch } from './test-match.ts';
import { h } from './ui.ts';

const STORE_KEY = 'slopwar.editor.bots.v1';
type CodeModule = typeof import('./code-editor.ts');

export interface BotModeDeps {
  app: App;
  loadCode: () => Promise<CodeModule>;
  /** The race open in the Editor, drafts applied. */
  race: () => RaceDef;
  rerender: () => void;
}

/** `id` and `name` of the bot, from its defineBot meta (the last one in a bundle is the bot's own). */
const metaOf = (src: string): { id: string; name: string } | null => {
  const all = [...src.matchAll(/\bid:\s*["']([a-z0-9-]+)["'],\s*name:\s*["']([^"']+)["']/g)];
  const m = all.at(-1);
  return m ? { id: m[1]!, name: m[2]! } : null;
};

export function createBotMode(d: BotModeDeps) {
  const { app } = d;
  const drafts = new Map<string, string>(Object.entries(JSON.parse(localStorage.getItem(STORE_KEY) ?? '{}') as Record<string, string>));
  const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(Object.fromEntries(drafts)));
  const published = new Map<string, string>();
  const house = () => houseBots();
  let open = house().find((b) => b.id === 'cadet')?.id ?? house()[0]?.id ?? '';
  let tab: 'guided' | 'code' | 'test' = 'guided';
  let code: { slot: string; ed: CodeEditor } | null = null;
  let vs = 'commander';
  let running = false;
  let progress = 0;
  let last: { slot: string; report: MatchReport; replay: ReplayFile } | null = null;
  let error = '';

  const isHouse = (slot: string) => house().some((b) => b.id === slot);
  const text = (slot = open): string | undefined => drafts.get(slot) ?? published.get(slot);
  const load = async (slot = open) => {
    if (text(slot) !== undefined || !isHouse(slot)) return;
    published.set(slot, await botSourceText(catalogRef(HOUSE_OWNER, house().find((b) => b.id === slot)!)));
    d.rerender();
  };
  const put = (src: string, slot = open) => {
    if (src === published.get(slot)) drafts.delete(slot);
    else drafts.set(slot, src);
    save();
  };
  const refFor = (slot: string) => {
    const src = text(slot);
    const e = house().find((b) => b.id === slot);
    if (!drafts.has(slot) && e) return catalogRef(HOUSE_OWNER, e);
    if (src === undefined) throw new Error(`Bot '${slot}' is not loaded yet.`);
    return draftBotRef(metaOf(src)?.id ?? slot, src);
  };

  /** Run a practice match; used by the Test tab and by an agent over MCP. */
  const run = async (args: { bot?: string; vs?: string; minutes?: number }): Promise<{ report: MatchReport; replay: ReplayFile }> => {
    const slot = args.bot ?? (text() !== undefined ? open : 'commander');
    await load(slot);
    const opp = house().find((b) => b.id === (args.vs ?? vs)) ?? house()[0]!;
    const race = d.race();
    return testMatch({ race, bot: refFor(slot), vs: catalogRef(HOUSE_OWNER, opp), vsRace: opp.race ?? race.id, minutes: args.minutes ?? 10, onProgress: (f) => (progress = f) });
  };

  const left = (): HTMLElement => {
    const slots = [...new Set([...house().map((b) => b.id), ...drafts.keys()])];
    const add = h(
      'button',
      {
        type: 'button',
        class: 'ed-unit ed-add',
        'aria-label': 'New bot',
        onclick: async () => {
          await load('cadet');
          let n = 1;
          while (drafts.has(`my-bot-${n}`)) n++;
          const src = (text('cadet') ?? '').replace(/(\bid:\s*["'])cadet(["'],\s*name:\s*["'])Cadet(["'])/, `$1my-bot-${n}$2My Bot ${n}$3`);
          drafts.set(`my-bot-${n}`, src);
          save();
          open = `my-bot-${n}`;
          d.rerender();
        },
      },
      '+',
    );
    return h(
      'div',
      { class: 'ed-units' },
      ...slots.map((slot) => {
        const e = house().find((b) => b.id === slot);
        const src = text(slot);
        return h(
          'button',
          {
            type: 'button',
            class: 'ed-unit' + (slot === open ? ' on' : ''),
            'data-bot': slot,
            onclick: () => {
              app.audio.ui('click');
              open = slot;
              d.rerender();
            },
          },
          h('span', { class: 'ed-tier' }, '🤖'),
          h('span', { class: 'ed-unit-name' }, (src && metaOf(src)?.name) ?? e?.name ?? slot),
          drafts.has(slot) ? h('span', { class: 'ed-dot edited', 'data-tip': 'Edited' }) : null,
        );
      }),
      add,
    );
  };

  const guided = (m: CodeModule | null, src: string): HTMLElement => {
    if (!m) return h('div', { class: 'muted' }, '⏳');
    const params = m.findParams(src);
    if (!params.length) return h('div', { class: 'ed-group' }, h('div', { class: 'muted' }, 'No params = { ... } in this bot. Edit it in Code.'));
    const set = (key: string, value: number | boolean) => {
      const cur = text() ?? '';
      const p = m.findParams(cur).find((x) => x.key === key)!;
      put(cur.slice(0, p.from) + String(value) + cur.slice(p.to));
    };
    const sliders = params.filter((p) => typeof p.value === 'number');
    const toggles = params.filter((p) => typeof p.value === 'boolean');
    return h(
      'div',
      { class: 'ed-guided' },
      h(
        'div',
        { class: 'ed-pill-row' },
        ...toggles.map((p) =>
          h('button', { type: 'button', class: 'ed-pill' + (p.value ? ' on' : ''), onclick: () => { app.audio.ui('click'); set(p.key, !p.value); d.rerender(); } }, p.key),
        ),
      ),
      h(
        'div',
        { class: 'ed-group' },
        ...sliders.map((p) => {
          const v = p.value as number;
          const int = Number.isInteger(v);
          const val = h('span', { class: 'ed-val' }, String(v));
          return h(
            'label',
            { class: 'ed-slider wide', 'data-tip': p.key },
            h('span'),
            h('span', { class: 'ed-slider-k' }, p.key),
            h('input', {
              type: 'range',
              min: '0',
              max: String(int ? Math.max(4, v * 3) : Math.max(2, v * 2)),
              step: int ? '1' : '0.05',
              value: String(v),
              'aria-label': p.key,
              oninput: (e: Event) => {
                const n = Math.round(Number((e.target as HTMLInputElement).value) * 100) / 100;
                set(p.key, n);
                val.textContent = String(n);
              },
              onchange: () => d.rerender(),
            }),
            h('span', { class: 'ed-val-wrap' }, val),
          );
        }),
      ),
    );
  };

  const report = (r: MatchReport, replay: ReplayFile): HTMLElement =>
    h(
      'div',
      { class: 'ed-report' },
      h(
        'div',
        { class: 'ed-report-head' },
        h('span', { class: `ed-result ${r.result}` }, r.result === 'win' ? '🏆' : r.result === 'loss' ? '💀' : '🤝'),
        h('span', {}, `${r.minutes} min`),
        h('button', { type: 'button', class: 'mbtn compact', onclick: () => void app.launchReplay(replay) }, '▶ Replay'),
      ),
      h('p', { class: 'muted small' }, r.summary),
      r.faults.length || r.rejected.length
        ? h(
            'div',
            { class: 'ed-checks' },
            ...r.faults.map((f) => h('span', { class: 'ed-issue error', tabindex: 0, 'data-tip': `${f.tick}: ${f.message}${f.stack ? `\n${f.stack}` : ''}` }, h('code', {}, f.code))),
            ...r.rejected.map((e) => h('span', { class: 'ed-issue warning', tabindex: 0, 'data-tip': `${e.example}${e.hint ? `\n→ ${e.hint}` : ''}` }, h('code', {}, `${e.code} ×${e.count}`))),
          )
        : null,
      r.story.length ? h('ol', { class: 'ed-story' }, ...r.story.map((s) => h('li', {}, s))) : null,
      r.logs.length ? h('pre', { class: 'ed-logs' }, r.logs.join('\n')) : null,
    );

  const testPane = (): HTMLElement => {
    const go = async () => {
      app.audio.ui('click');
      running = true;
      error = '';
      d.rerender();
      const tick = window.setInterval(() => {
        const bar = document.querySelector<HTMLElement>('.ed-test .sim-bar-fill');
        if (bar) bar.style.width = `${Math.round(progress * 100)}%`;
      }, 200);
      try {
        const res = await run({ bot: open });
        last = { slot: open, ...res };
      } catch (e) {
        error = (e as Error).message;
      } finally {
        window.clearInterval(tick);
        running = false;
        d.rerender();
      }
    };
    return h(
      'div',
      { class: 'ed-test' },
      h(
        'div',
        { class: 'ed-pill-row' },
        h('span', { class: 'ed-pills-k' }, 'vs'),
        ...house().map((b) => h('button', { type: 'button', class: 'ed-pill' + (b.id === vs ? ' on' : ''), onclick: () => { vs = b.id; d.rerender(); } }, b.name)),
        h('button', { type: 'button', class: 'mbtn primary compact', disabled: running, onclick: () => void go() }, running ? '⏳' : '⚔ Test'),
      ),
      running ? h('div', { class: 'sim-bar' }, h('div', { class: 'sim-bar-fill', style: `width:${Math.round(progress * 100)}%` })) : null,
      error ? h('div', { class: 'ed-issue error' }, error) : null,
      last && last.slot === open && !running ? report(last.report, last.replay) : null,
    );
  };

  const main = (host: HTMLElement, title: HTMLElement) => {
    void load();
    const src = text();
    const meta = src ? metaOf(src) : null;
    title.innerHTML = '';
    title.append(h('b', {}, meta?.name ?? open), h('span', { class: 'ed-tier' }, '🤖'));
    if (tab === 'code' && code?.slot === open && host.contains(code.ed.view.dom)) {
      if (src !== undefined) code.ed.setText(src);
      return;
    }
    code?.ed.destroy();
    code = null;
    const tabs = h(
      'div',
      { class: 'seg-tabs' },
      ...(
        [
          ['guided', 'Guided'],
          ['code', 'Code'],
          ['test', '⚔ Test'],
        ] as const
      ).map(([t, label]) => h('button', { type: 'button', class: tab === t ? 'active' : '', onclick: () => { app.audio.ui('click'); tab = t; d.rerender(); } }, label)),
    );
    const pane = h('div', { class: 'ed-pane' });
    host.innerHTML = '';
    host.append(h('div', { class: 'ed-tabs' }, tabs, title), pane);
    if (src === undefined) return pane.append(h('div', { class: 'muted' }, '⏳'));
    if (tab === 'test') return pane.append(testPane());
    const slot = open;
    void d.loadCode().then((m) => {
      if (slot !== open || !pane.isConnected) return;
      if (tab === 'guided') return pane.append(guided(m, src));
      const cm = h('div', { class: 'ed-cm' });
      pane.append(h('div', { class: 'ed-code-wrap' }, cm));
      code = {
        slot,
        ed: m.mountCodeEditor(cm, src, (next) => {
          put(next, slot);
          d.rerender();
        }, null),
      };
    });
  };

  const publish = async (btn: HTMLButtonElement) => {
    app.audio.ui('click');
    if (!app.arena.session) return openAuthModal(app, { onSuccess: () => d.rerender() });
    const src = text()!;
    btn.disabled = true;
    btn.textContent = '⏳';
    try {
      const res = await app.arena.publishCreation({ kind: 'bot', id: metaOf(src)!.id, content: src, format: 'ts' });
      btn.textContent = `✓ v${res.version}`;
    } catch (e) {
      btn.textContent = '⚠';
      btn.dataset.tip = (e as Error).message;
      btn.disabled = false;
    }
  };

  const right = (host: HTMLElement) => {
    const src = text();
    const meta = src ? metaOf(src) : null;
    const reset = h(
      'button',
      {
        type: 'button',
        class: 'mbtn compact ed-reset',
        disabled: !drafts.has(open),
        'data-tip': isHouse(open) ? 'Reset' : 'Delete',
        onclick: () => {
          app.audio.ui('click');
          drafts.delete(open);
          save();
          if (!isHouse(open)) open = house()[0]?.id ?? '';
          d.rerender();
        },
      },
      isHouse(open) ? '↺' : '🗑',
    );
    const why = !meta ? 'Needs defineBot({ id, name, ... })' : !drafts.has(open) ? 'Change something first' : null;
    const pub = h(
      'button',
      { type: 'button', class: 'mbtn primary compact', disabled: !!why, 'data-tip': why ?? `Publish bot '${meta?.id}'`, onclick: () => void publish(pub) },
      app.arena.session ? '⬆ Publish' : '🔑 Publish',
    );
    host.innerHTML = '';
    host.append(
      h('div', { class: 'ed-bot-card' }, h('div', { class: 'ed-bot-face' }, '🤖'), h('b', {}, meta?.name ?? open), h('code', { class: 'muted small' }, meta?.id ?? '')),
      h('div', { class: 'ed-actions' }, reset, pub),
    );
  };

  /** Every bot slot: house bots and drafts. */
  const slots = () => [...new Set([...house().map((b) => b.id), ...drafts.keys()])];
  /** Open a bot's Code tab for an agent; a new id with `src` makes a new bot. */
  const openFile = async (slot: string, showCode: boolean, src?: string): Promise<string> => {
    await load(slot);
    if (src !== undefined) put(src, slot);
    const now = text(slot);
    if (now === undefined) throw new Error(`No bot '${slot}'. Bots: ${slots().join(', ')}.`);
    open = slot;
    if (showCode) tab = 'code';
    d.rerender();
    return now;
  };

  return {
    left,
    main,
    right,
    run,
    slots,
    openFile,
    dispose: () => code?.ed.destroy(),
  };
}
