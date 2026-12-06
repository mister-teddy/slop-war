// The Editor's bot mode: your bots (published and drafts), each forked from a house bot or another of yours. Guided turns the bot's `params` knobs,
// Code is the whole file, Test plays your race (drafts included) against a house bot.

import { HOUSE_OWNER, catalogRef, type BotCatalogEntry, type RaceDef } from '@slopwar/api';
import type { MatchReport } from '@slopwar/mcp/protocol.ts';
import type { ReplayFile } from '@slopwar/engine/replay.ts';
import { botSourceText, draftBotRef, houseBotList } from '../net/content.ts';
import type { App } from './app.ts';
import { openAuthModal } from './auth.ts';
import type { CodeEditor } from './code-editor.ts';
import { testMatch, type Contender } from './test-match.ts';
import { h } from './ui.ts';

const STORE_KEY = 'slopwar.editor.bots.v1';
type CodeModule = typeof import('./code-editor.ts');

export interface BotModeDeps {
  app: App;
  loadCode: () => Promise<CodeModule>;
  /** A race by id, drafts applied, if it is loaded. */
  raceDef: (id: string) => RaceDef | null;
  /** The race a race-agnostic bot plays in ⚔ Test. */
  pickedRace: () => string;
  testRaces: () => readonly string[];
  raceBtn: (id: string, on: boolean, pick: () => void) => HTMLElement;
  /** The signed-in player and their published bots. */
  owner: () => string | null;
  mine: () => readonly BotCatalogEntry[];
  rerender: () => void;
}

/** `id`, `name` and `race` of the bot, from its defineBot meta (the last one in a bundle is the bot's own). */
const metaOf = (src: string): { id: string; name: string; race: string | null } | null => {
  const all = [...src.matchAll(/\bid:\s*["']([a-z0-9-]+)["'],\s*name:\s*["']([^"']+)["']/g)];
  const m = all.at(-1);
  if (!m) return null;
  const race = /\brace:\s*["']([a-z0-9-]+)["']/.exec(src.slice(m.index! + m[0].length, m.index! + 600));
  return { id: m[1]!, name: m[2]!, race: race?.[1] ?? null };
};
/** The same bot under a new id and name. */
const renamed = (src: string, id: string, name: string): string => {
  const m = [...src.matchAll(/(\bid:\s*["'])([a-z0-9-]+)(["'],\s*name:\s*["'])([^"']+)(["'])/g)].at(-1);
  return m ? src.slice(0, m.index) + `${m[1]}${id}${m[3]}${name}${m[5]}` + src.slice(m.index! + m[0].length) : src;
};

export function createBotMode(d: BotModeDeps) {
  const { app } = d;
  const drafts = new Map<string, string>(Object.entries(JSON.parse(localStorage.getItem(STORE_KEY) ?? '{}') as Record<string, string>));
  const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(Object.fromEntries(drafts)));
  const published = new Map<string, string>();
  const house = () => houseBotList();
  const slots = () => [...new Set([...d.mine().map((b) => b.id), ...drafts.keys()])];
  let open = slots()[0] ?? '';
  let picking = false;
  let tab: 'guided' | 'code' | 'test' = 'guided';
  let code: { slot: string; ed: CodeEditor } | null = null;
  let vs = 'commander';
  /** The race a race-agnostic opponent plays; null mirrors yours. */
  let vsRace: string | null = null;
  let running = false;
  let progress = 0;
  let last: { slot: string; report: MatchReport; replay: ReplayFile } | null = null;
  let error = '';

  /** The published catalog entry and owner of a slot, if it is published. */
  const pub = (slot: string): { owner: string; e: BotCatalogEntry } | null => {
    const e = d.mine().find((b) => b.id === slot);
    return e && d.owner() ? { owner: d.owner()!, e } : null;
  };
  const isPublished = (slot: string) => !!pub(slot);
  const text = (slot = open): string | undefined => drafts.get(slot) ?? published.get(slot);
  /** Fetch a slot's published source: one of yours, or a house bot to read or fork. */
  const load = async (slot = open) => {
    if (text(slot) !== undefined) return;
    const p = pub(slot);
    const e = house().find((b) => b.id === slot);
    const ref = p ? catalogRef(p.owner, p.e) : e ? catalogRef(HOUSE_OWNER, e) : null;
    if (!ref) return;
    published.set(slot, await botSourceText(ref));
    d.rerender();
  };
  const put = (src: string, slot = open) => {
    if (src === published.get(slot)) drafts.delete(slot);
    else drafts.set(slot, src);
    save();
  };
  const refFor = (slot: string) => {
    const src = text(slot);
    const p = pub(slot);
    if (!drafts.has(slot) && p) return catalogRef(p.owner, p.e);
    const e = house().find((b) => b.id === slot);
    if (!drafts.has(slot) && e) return catalogRef(HOUSE_OWNER, e);
    if (src === undefined) throw new Error(`Bot '${slot}' is not loaded yet.`);
    return draftBotRef(metaOf(src)?.id ?? slot, src);
  };

  const botName = (slot: string): string => {
    const src = text(slot);
    return (src && metaOf(src)?.name) ?? pub(slot)?.e.name ?? house().find((b) => b.id === slot)?.name ?? slot;
  };
  /** The race a bot is tied to, or null when it plays any race. */
  const raceOf = (slot = open): string | null => {
    const src = text(slot);
    if (src !== undefined) return metaOf(src)?.race ?? null;
    return pub(slot)?.e.race ?? house().find((b) => b.id === slot)?.race ?? null;
  };
  /** A bot with the race it plays: its own, else `fallback`. */
  const contender = async (slot: string, fallback: string): Promise<Contender> => {
    await load(slot);
    const id = raceOf(slot) ?? fallback;
    const race = d.raceDef(id);
    if (!race) throw new Error(`Race '${id}' of bot '${slot}' is not loaded.`);
    return { bot: refFor(slot), race };
  };
  const opponents = () => [...house().map((b) => b.id), ...slots()];

  /** Run a practice match; used by the Test tab and by an agent over MCP. */
  const run = async (args: { bot?: string; vs?: string; minutes?: number }): Promise<{ report: MatchReport; replay: ReplayFile }> => {
    const you = await contender(args.bot ?? (text() !== undefined ? open : 'commander'), d.pickedRace());
    const opp = args.vs ?? vs;
    if (!opponents().includes(opp)) throw new Error(`No bot '${opp}'. Pick one of: ${opponents().join(', ')}.`);
    const them = await contender(opp, vsRace ?? you.race.id);
    return testMatch({ you, vs: them, ...(args.minutes ? { minutes: args.minutes } : {}), onProgress: (f) => (progress = f) });
  };

  /** A new bot of yours, copied from a house bot or another of yours. */
  const fork = async (from: string) => {
    await load(from);
    const src = text(from);
    if (src === undefined) return;
    let n = 1;
    while (slots().includes(`my-bot-${n}`)) n++;
    const id = `my-bot-${n}`;
    drafts.set(id, renamed(src, id, `My Bot ${n}`));
    save();
    open = id;
    picking = false;
    tab = 'guided';
    d.rerender();
  };

  const picker = (): HTMLElement => {
    const card = (slot: string, name: string, icon: string) =>
      h('button', { type: 'button', class: 'ed-fork', onclick: () => { app.audio.ui('click'); void fork(slot); } }, h('span', { class: 'ed-fork-ico' }, icon), h('b', {}, name));
    return h(
      'div',
      { class: 'ed-forks' },
      h('div', { class: 'ed-sec', 'data-tip': 'Start from a copy' }, '⑂'),
      h('div', { class: 'ed-fork-grid' }, ...house().map((b) => card(b.id, b.name, '🏠')), ...slots().map((slot) => card(slot, botName(slot), '🤖'))),
    );
  };

  const left = (): HTMLElement => {
    const add = h(
      'button',
      {
        type: 'button',
        class: 'ed-unit ed-add' + (picking ? ' on' : ''),
        'aria-label': 'New bot',
        onclick: () => {
          app.audio.ui('click');
          picking = true;
          d.rerender();
        },
      },
      '+',
    );
    return h(
      'div',
      { class: 'ed-units' },
      ...slots().map((slot) => {
        const src = text(slot);
        return h(
          'button',
          {
            type: 'button',
            class: 'ed-unit' + (slot === open && !picking ? ' on' : ''),
            'data-bot': slot,
            onclick: () => {
              app.audio.ui('click');
              open = slot;
              picking = false;
              d.rerender();
            },
          },
          h('span', { class: 'ed-tier' }, '🤖'),
          h('span', { class: 'ed-unit-name' }, botName(slot)),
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
        h('button', { type: 'button', class: 'mbtn compact', onclick: () => void app.launchReplay(replay, undefined, { returnHere: true }) }, '▶ Replay'),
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
        ...opponents().map((id) => h('button', { type: 'button', class: 'ed-pill' + (id === vs ? ' on' : ''), onclick: () => { vs = id; d.rerender(); } }, botName(id))),
        h('button', { type: 'button', class: 'mbtn primary compact', disabled: running, onclick: () => void go() }, running ? '⏳' : '⚔ Test'),
      ),
      h(
        'div',
        { class: 'ed-races wrap' + (raceOf(vs) ? ' locked' : '') },
        ...(raceOf(vs)
          ? [d.raceBtn(raceOf(vs)!, true, () => {})]
          : [
              h('button', { type: 'button', class: 'ed-race' + (vsRace ? '' : ' on'), 'data-tip': 'Mirror', onclick: () => { vsRace = null; d.rerender(); } }, '⇆'),
              ...d.testRaces().map((r) => d.raceBtn(r, r === vsRace, () => (vsRace = r))),
            ]),
      ),
      running ? h('div', { class: 'sim-bar' }, h('div', { class: 'sim-bar-fill', style: `width:${Math.round(progress * 100)}%` })) : null,
      error ? h('div', { class: 'ed-issue error' }, error) : null,
      last && last.slot === open && !running ? report(last.report, last.replay) : null,
    );
  };

  const main = (host: HTMLElement, title: HTMLElement) => {
    if (picking || !open) {
      code?.ed.destroy();
      code = null;
      title.innerHTML = '';
      host.innerHTML = '';
      host.append(picker());
      return;
    }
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
    if (picking || !open) {
      host.innerHTML = '';
      return;
    }
    const src = text();
    const meta = src ? metaOf(src) : null;
    const reset = h(
      'button',
      {
        type: 'button',
        class: 'mbtn compact ed-reset',
        disabled: !drafts.has(open),
        'data-tip': isPublished(open) ? 'Reset' : 'Delete',
        onclick: () => {
          app.audio.ui('click');
          drafts.delete(open);
          save();
          if (!isPublished(open)) open = slots()[0] ?? '';
          d.rerender();
        },
      },
      isPublished(open) ? '↺' : '🗑',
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

  /** Open a bot's Code tab for an agent; a new id with `src` makes a new bot. */
  const openFile = async (slot: string, showCode: boolean, src?: string): Promise<string> => {
    await load(slot);
    if (src !== undefined) put(src, slot);
    const now = text(slot);
    if (now === undefined) throw new Error(`No bot '${slot}'. Bots: ${slots().join(', ')}.`);
    open = slot;
    picking = false;
    if (showCode) tab = 'code';
    d.rerender();
    return now;
  };

  return {
    left,
    main,
    right,
    run,
    raceOf,
    slots,
    openFile,
    dispose: () => code?.ed.destroy(),
  };
}
