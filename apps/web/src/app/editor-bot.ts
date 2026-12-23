// The Editor's bot mode: your bots (published and drafts), each a copy of a house bot or another of yours, or an empty one.
// Code is the whole file, Test plays it against a house bot, History is its ranked games.

import { BOT_COLORS, HOUSE_OWNER, catalogRef, parseRef, type BotCatalogEntry, type BotColor, type RaceDef } from '@slopwar/api';
import type { MatchArgs, MatchReport } from '@slopwar/mcp/protocol.ts';
import type { ArenaMatch } from '../net/arena-api.ts';
import type { ReplayFile } from '@slopwar/engine/replay.ts';
import { botSourceText, defaultBotRef, draftBotRef, houseBots, playableBots, type PlayableBot } from '../net/content.ts';
import type { App } from './app.ts';
import type { CodeEditor } from './code-editor.ts';
import { DUEL_MAPS, testMatch, type Contender } from './test-match.ts';
import { mapPreview } from '../components/map-picker.ts';
import { h } from './ui.ts';
import { codeBar, edHead, edRow, edSection, fillSide, freeId, resetItems, setTitle, slugOf } from './editor-shell.ts';
import { tabs } from '../components/tabs.ts';
import { unitItems } from '../components/unit-items.ts';
import { battlefield, emptyField } from '../components/battlefield.ts';
import { avatarDef, botAvatar } from '../components/bot-avatar.ts';
import { openCodeView } from '../components/code-view.ts';
import { openCreate, type Made } from '../components/create-modal.ts';
import { dropdown, pickFace, type DropItem } from '../components/dropdown.ts';
import { icon } from '../components/icon.ts';
import { duel } from '../components/match-lobby.ts';
import { loader } from '../components/loader.ts';
import { newButton } from '../components/new-button.ts';
import { publishButton } from '../components/publish-button.ts';
import { replayBrowser, type ReplayBrowser } from '../components/replay-browser.ts';

const STORE_KEY = 'slopwar.editor.bots.v1';
type CodeModule = typeof import('./code-editor.ts');
type Tab = 'test' | 'history';
const TABS = [
  ['test', 'attack', 'Test'],
  ['history', 'replay', 'History'],
] as const;
const MIRROR = '';
const RANDOM_MAP = '';

export interface BotModeDeps {
  app: App;
  loadCode: () => Promise<CodeModule>;
  /** A race by id, drafts applied, if it is loaded. */
  raceDef: (id: string) => RaceDef | null;
  /** Races a bot can play in Test: yours, then every race Skirmish offers. */
  testRaces: () => readonly string[];
  raceItems: (ids: readonly string[]) => DropItem<string>[];
  /** How many check errors a race of yours has; a match can't load it until they are fixed. */
  raceErrors: (id: string) => number;
  /** The paired agent's steps, while one works. */
  agentPanel: () => HTMLElement | null;
  /** Leave Bots for that race's file. */
  openRace: (id: string) => void;
  /** The signed-in player and their published bots. */
  owner: () => string | null;
  mine: () => readonly BotCatalogEntry[];
  /** Fetch your published races and bots again. */
  reloadMine: () => void;
  rerender: () => void;
}

type Meta = Omit<BotCatalogEntry, 'version' | 'race'> & { race: string | null };

const META_RE = /(\bid:\s*["'])([a-z0-9-]+)(["'],\s*name:\s*["'])([^"']+)(["'])/g;
const fieldRe = (key: string) => new RegExp(`(\\b${key}:\\s*["'])([^"']+)(["'])`);

/** `id`, `name`, `desc`, `race`, `avatar` and `color` of the bot, from its defineBot meta (the last one in a bundle is the bot's own). */
const metaOf = (src: string): Meta | null => {
  const m = [...src.matchAll(META_RE)].at(-1);
  if (!m) return null;
  const rest = src.slice(m.index! + m[0].length, m.index! + 600);
  const race = /\brace:\s*["']([a-z0-9-]+)["']/.exec(rest)?.[1] ?? null;
  const avatar = fieldRe('avatar').exec(rest)?.[2];
  const color = fieldRe('color').exec(rest)?.[2] as BotColor | undefined;
  const desc = /\bdesc:\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/.exec(rest)?.[2] ?? '';
  return { id: m[2]!, name: m[4]!, desc, race, ...(avatar ? { avatar } : {}), ...(color && BOT_COLORS.includes(color) ? { color } : {}) };
};

/** `rest` (what follows the bot's name) with `key: 'value'`, replaced where it is or added first. */
const withField = (rest: string, key: string, value: string): string => {
  const f = fieldRe(key).exec(rest.slice(0, 600));
  return f ? rest.slice(0, f.index) + f[1] + value + f[3] + rest.slice(f.index + f[0].length) : `, ${key}: '${value}'` + rest;
};

/** The same bot under a new id and name (kept when omitted), avatar and colour. */
const restyled = (src: string, avatar: string, color: BotColor, id?: string, name?: string): string => {
  const m = [...src.matchAll(META_RE)].at(-1);
  if (!m) return src;
  const rest = src.slice(m.index! + m[0].length);
  return src.slice(0, m.index) + `${m[1]}${id ?? m[2]}${m[3]}${name ?? m[4]}${m[5]}` + withField(withField(rest, 'color', color), 'avatar', avatar);
};

const blankBot = (id: string, name: string, avatar: string, color: BotColor): string => `import { defineBot } from '@slopwar/api';

export default defineBot({
  id: '${id}',
  name: '${name.replace(/'/g, '')}',
  avatar: '${avatar}',
  color: '${color}',
  onStep(ctx) {},
});
`;

export function createBotMode(d: BotModeDeps) {
  const { app } = d;
  const drafts = new Map<string, string>(Object.entries(JSON.parse(localStorage.getItem(STORE_KEY) ?? '{}') as Record<string, string>));
  const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(Object.fromEntries(drafts)));
  const published = new Map<string, string>();
  const house = () => houseBots();
  const isHouseBot = (slot: string) => house().some((b) => b.id === slot);
  // published here: listed while GitHub still serves the catalog from before (cached for minutes)
  const slots = () => [...new Set([...d.mine().map((b) => b.id), ...drafts.keys(), ...[...published.keys()].filter((s) => !isHouseBot(s))])];
  let open = slots()[0] ?? '';
  let tab: Tab = 'test';
  let code: { slot: string; ed: CodeEditor } | null = null;
  let history: ReplayBrowser | null = null;
  /** The opponent's ref, from the list Skirmish offers. */
  let vs = defaultBotRef() ?? '';
  let botsFetched = false;
  /** The race your bot plays in Test when it plays any race. */
  let myRace = d.testRaces()[0] ?? '';
  /** The race a race-agnostic opponent plays; MIRROR plays yours. */
  let vsRace = MIRROR;
  /** Map of the Test match; RANDOM_MAP picks one each time. */
  let testMap = RANDOM_MAP;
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
  /** Fetch a slot's published source: one of yours, or a house bot to read or copy. */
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

  const meta = (slot: string): Meta | null => {
    const src = text(slot);
    return src ? metaOf(src) : null;
  };
  const botName = (slot: string): string => meta(slot)?.name ?? pub(slot)?.e.name ?? house().find((b) => b.id === slot)?.name ?? slot;
  /** The race a bot is tied to, or null when it plays any race. */
  const raceOf = (slot = open): string | null => {
    if (text(slot) !== undefined) return meta(slot)?.race ?? null;
    return pub(slot)?.e.race ?? house().find((b) => b.id === slot)?.race ?? null;
  };
  const face = (slot: string, px: number) => {
    const m = meta(slot);
    const e = pub(slot)?.e ?? house().find((b) => b.id === slot);
    return botAvatar(app, { race: raceOf(slot), avatar: m?.avatar ?? e?.avatar, color: m?.color ?? e?.color }, px);
  };
  /** A bot with the race it plays: its own, else `fallback`. */
  const contender = async (slot: string, fallback: string): Promise<Contender> => {
    await load(slot);
    const id = raceOf(slot) ?? fallback;
    const race = d.raceDef(id);
    if (!race) throw new Error(`Race '${id}' of bot '${slot}' is not loaded.`);
    return { bot: refFor(slot), race };
  };
  /** An opponent by ref, or by id for an agent naming one. */
  const opponent = (key: string): PlayableBot | undefined => playableBots().find((b) => b.ref === key) ?? playableBots().find((b) => b.id === key);

  /** Run a practice match; used by the Test tab and by an agent over MCP. */
  const run = async (args: MatchArgs): Promise<{ report: MatchReport; replay: ReplayFile }> => {
    const map = args.map ?? (testMap || undefined);
    if (map && !DUEL_MAPS.some((m) => m.id === map)) throw new Error(`No 1v1 map '${map}'. Maps: ${DUEL_MAPS.map((m) => m.id).join(', ')}.`);
    const you = await contender(args.bot ?? (text() !== undefined ? open : 'commander'), myRace);
    const opp = opponent(args.vs ?? vs);
    if (!opp) throw new Error(`No bot '${args.vs ?? vs}'. Pick one of: ${playableBots().map((b) => b.id).join(', ')}.`);
    const race = d.raceDef(opp.race ?? (vsRace || you.race.id));
    if (!race) throw new Error(`Race of bot '${opp.id}' is not loaded.`);
    const them: Contender = { bot: opp.ref, race };
    return testMatch({ you, vs: them, ...(map ? { map } : {}), ...(args.minutes ? { minutes: args.minutes } : {}), onProgress: (f) => (progress = f) });
  };

  const openSlot = (slot: string) => {
    open = slot;
    d.rerender();
  };

  /** A new bot of yours: a copy of `from` (a house bot or one of yours), or an empty one. */
  const create = () => {
    const sources = [...house().map((b) => b.id), ...slots()];
    const made = (m: Made<string>) => {
      void (async () => {
        const id = freeId(slugOf(m.name), (x) => slots().includes(x) || isHouseBot(x));
        if (m.empty) drafts.set(id, blankBot(id, m.name, m.art, m.color));
        else {
          await load(m.from);
          const src = text(m.from);
          if (src === undefined) return;
          drafts.set(id, restyled(src, m.art, m.color, id, m.name));
        }
        save();
        openSlot(id);
      })();
      return null;
    };
    openCreate(app, {
      title: 'New bot',
      icon: 'bot',
      name: `My Bot ${slots().length + 1}`,
      art: { items: (c) => unitItems(app, c), cur: 'bears:bruin', color: 'red' },
      from: { items: sources.map((s) => ({ key: s, face: (px: number) => pickFace(face(s, px), botName(s), isHouseBot(s) ? '@house' : undefined) })), cur: 'captain' },
      login: true,
      create: made,
    });
  };

  /** Rename a bot of yours or change its icon. */
  const edit = (slot: string) => {
    const m = meta(slot)!;
    openCreate(app, {
      title: 'Edit bot',
      icon: 'bot',
      name: m.name,
      art: { items: (c) => unitItems(app, c), cur: avatarDef({ race: m.race, avatar: m.avatar ?? pub(slot)?.e.avatar }).id, color: m.color ?? 'red' },
      create: (e) => {
        put(restyled(text(slot)!, e.art, e.color, undefined, e.name), slot);
        openSlot(slot);
        return null;
      },
    });
  };

  const left = (): HTMLElement =>
    edSection(
      'Bots',
      'bot',
      slots().map((slot) => edRow(app, { on: slot === open, art: face(slot, 24), name: botName(slot), edited: drafts.has(slot), data: { 'data-bot': slot }, pick: () => openSlot(slot), menu: [
        ...(text(slot) !== undefined && meta(slot) ? [{ icon: 'edit' as const, label: 'Edit', run: () => edit(slot) }] : []),
        ...resetItems(drafts.has(slot), !isPublished(slot), () => {
          drafts.delete(slot);
          save();
          if (open === slot && !isPublished(slot)) open = slots()[0] ?? '';
          d.rerender();
        }),
      ] })),
      newButton(app, 'New bot', create),
    );

  const RESULT = { win: ['crown', 'Win'], loss: ['cancel', 'Loss'], draw: ['swap', 'Draw'] } as const;
  const report = (r: MatchReport, replay: ReplayFile): HTMLElement =>
    h(
      'div',
      { class: 'ed-report' },
      h(
        'div',
        { class: 'ed-report-head' },
        h('span', { class: `ed-result ${r.result}` }, icon(RESULT[r.result][0], 16), RESULT[r.result][1]),
        h('span', {}, `${DUEL_MAPS.find((m) => m.id === r.map)?.name ?? r.map} · ${r.minutes} min`),
        h('button', { type: 'button', class: 'mbtn compact', onclick: () => void app.launchReplay(replay, undefined, { returnHere: true }) }, icon('play', 14), 'Replay'),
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
      r.story.length ? h('div', { class: 'ed-story' }, ...r.story.map((s) => h('div', {}, s))) : null,
      r.logs.length ? h('pre', { class: 'ed-logs' }, r.logs.join('\n')) : null,
    );

  /** Play a practice match in the Test tab, progress bar and result included: the player's Test button and an agent's test_match. */
  const play = async (args: MatchArgs): Promise<{ report: MatchReport; replay: ReplayFile }> => {
    running = true;
    error = '';
    tab = 'test';
    d.rerender();
    const tick = window.setInterval(() => {
      const bar = document.querySelector<HTMLElement>('.ed-side-foot .sim-bar-fill');
      if (bar) bar.style.width = `${Math.round(progress * 100)}%`;
    }, 200);
    try {
      const res = await run(args);
      last = { slot: args.bot ?? open, ...res };
      return res;
    } catch (e) {
      error = (e as Error).message;
      throw e;
    } finally {
      window.clearInterval(tick);
      running = false;
      d.rerender();
      document.querySelector('.ed-report')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };
  const runTest = () => {
    app.audio.ui('click');
    play({ bot: open }).catch(() => {});
  };

  /** The races this Test puts against each other. */
  const testing = (): [mine: string, theirs: string] => {
    const mine = raceOf(open) ?? myRace;
    return [mine, opponent(vs)?.race ?? (vsRace || mine)];
  };
  const field = battlefield(() => ({ map: testMap, forces: testing().map((race, i) => ({ race, color: 1 - i, team: i })) }));

  /** The first race in this Test that fails its checks. */
  const broken = (): { id: string; n: number } | null => {
    for (const id of new Set(testing())) {
      const n = d.raceErrors(id);
      if (n) return { id, n };
    }
    return null;
  };

  const testPane = (): HTMLElement => {
    if (!botsFetched) {
      botsFetched = true;
      void app.arena.fetchArena().then(d.rerender);
    }
    const mine = raceOf(open);
    const opp = opponent(vs);
    const theirs = opp?.race ?? null;
    const oppFace = (b: PlayableBot | undefined, px: number) => botAvatar(app, { race: b?.race ?? null, avatar: b?.avatar }, px);
    const races = d.raceItems(d.testRaces());
    const bad = broken();
    const tied = (r: string) => `Set by race: '${r}' in defineBot`;
    return h(
      'div',
      { class: 'ed-test' },
      field,
      duel(
        [
          dropdown(app, [{ key: open, face: (px: number) => pickFace(face(open, px), botName(open)) }], open, () => {}, { label: 'Your bot', disabled: true }),
          dropdown(app, d.raceItems(mine ? [mine] : d.testRaces()), mine ?? myRace, (r) => { myRace = r; d.rerender(); }, { label: mine ? tied(mine) : 'Race your bot plays', disabled: !!mine }),
        ],
        [
          dropdown(app, playableBots().map((b) => ({ key: b.ref, face: (px: number) => pickFace(oppFace(b, px), b.name, `@${b.owner}`) })), vs, (o) => { vs = o; d.rerender(); }, { label: 'Bot to test against' }),
          dropdown(app, theirs ? d.raceItems([theirs]) : [{ key: MIRROR, face: (px: number) => pickFace(icon('swap', px * 0.7), 'Mirror') }, ...races], theirs ?? vsRace, (r) => { vsRace = r; d.rerender(); }, { label: theirs ? tied(theirs) : 'Race the opponent plays', disabled: !!theirs }),
        ],
      ),
      dropdown(
        app,
        [{ key: RANDOM_MAP, face: (px: number) => pickFace(icon('swap', px * 0.7), 'Random map') }, ...DUEL_MAPS.map((m) => ({ key: m.id, face: (px: number) => pickFace(mapPreview(m.id, px), m.name) }))],
        testMap,
        (m) => { testMap = m; d.rerender(); },
        { label: 'Map of the test match' },
      ),
      bad
        ? h(
            'div',
            { class: 'notice err ed-race-err' },
            d.raceItems([bad.id])[0]!.face(22)[0]!,
            h('span', {}, `${bad.n} ${bad.n === 1 ? 'problem' : 'problems'}`),
            h('button', { type: 'button', class: 'chip-btn', onclick: () => d.openRace(bad.id) }, icon('edit', 14), 'Fix'),
          )
        : error
          ? h('div', { class: 'notice err' }, error)
          : null,
      last && last.slot === open && !running ? report(last.report, last.replay) : null,
    );
  };

  /** Ranked games of the open bot, every version. */
  const historyPane = (): HTMLElement => {
    const p = pub(open);
    const mine = (m: ArenaMatch) => m.players.find((x) => p && parseRef(x.bot ?? '')?.owner === p.owner && parseRef(x.bot ?? '')?.id === p.e.id);
    const versions = p
      ? h(
          'div',
          { class: 'ed-versions' },
          ...Array.from({ length: p.e.version }, (_, i) => p.e.version - i).map((v) =>
            h('button', { type: 'button', class: 'chip-btn', 'data-tip': 'Code', onclick: () => openCodeView(app, `${p.e.name} v${v}`, () => botSourceText(catalogRef(p.owner, { id: p.e.id, version: v }))) }, `v${v}`),
          ),
        )
      : null;
    history = replayBrowser(app, {
      top: [versions],
      filter: false,
      empty: () => h('span', {}, p ? 'No ranked games yet' : 'Publish to play ranked'),
      group: (m) => `v${parseRef(mine(m)?.bot ?? '')?.version ?? ''}`,
    });
    if (!p) history.set([]);
    else
      void app.arena.fetchArena().then(
        ({ matches }) => history?.set(matches.filter((m) => !!mine(m))),
        (e: Error) => history?.fail(e.message),
      );
    return history.el;
  };

  const main = (host: HTMLElement, title: HTMLElement) => {
    if (!open) {
      code?.ed.destroy();
      code = null;
      title.replaceChildren();
      host.replaceChildren(emptyField(newButton(app, 'New bot', create)));
      return;
    }
    void load();
    const src = text();
    const v = pub(open)?.e.version ?? 0;
    const draft = drafts.has(open);
    const ver = h('span', { class: 'ed-ver' + (draft ? ' draft' : ''), 'data-tip': draft ? 'Next version, not published' : 'Published version' }, `v${draft ? v + 1 : v}`);
    setTitle(title, meta(open)?.name ?? open, h('span', { class: 'ed-title-badges' }, ver, face(open, 22)));
    const bar = codeBar({ dir: 'bots/', name: open, text: () => text(open) ?? '' }, d.rerender);
    if (code?.slot === open && host.contains(code.ed.view.dom)) {
      host.querySelector('.ed-code-bar')?.replaceWith(bar);
      if (src !== undefined && src !== code.ed.text()) code.ed.setText(src);
      return;
    }
    code?.ed.destroy();
    code = null;
    const pane = h('div', { class: 'ed-pane code' });
    host.replaceChildren(edHead(title, bar), pane);
    if (src === undefined) return pane.append(loader());
    const slot = open;
    void d.loadCode().then((m) => {
      if (slot !== open || !pane.isConnected) return;
      const cm = h('div', { class: 'ed-cm' });
      pane.append(cm);
      code = {
        slot,
        ed: m.mountCodeEditor(cm, src, (next) => {
          put(next, slot);
          d.rerender();
        }, null),
      };
    });
  };

  /** The side panel tests the bot and lists its ranked games; publishing stays docked below. */
  const right = (host: HTMLElement) => {
    history?.dispose();
    history = null;
    if (!open) return host.replaceChildren();
    const m = meta(open);
    const why = !m ? 'Needs defineBot({ id, name, ... })' : !drafts.has(open) ? 'Change something first' : null;
    const body = tab === 'history' ? historyPane() : text() === undefined ? loader() : testPane();
    const test = tab === 'test' && text() !== undefined ? h('button', { type: 'button', class: 'mbtn compact', disabled: running || !!broken(), onclick: runTest }, ...(running ? [loader()] : [icon('attack', 14), 'Test'])) : null;
    fillSide(
      host,
      [tabs(app, TABS.map(([t, ic, label]) => [t, icon(ic, 14), label] as const), tab, (t) => { tab = t; d.rerender(); }), body, d.agentPanel()],
      [running ? h('div', { class: 'sim-bar' }, h('div', { class: 'sim-bar-fill', style: `width:${Math.round(progress * 100)}%` })) : null, test, publishButton(app, why, async () => {
        const slot = open;
        const src = text(slot)!;
        const { id, race, ...rest } = m!;
        const { version } = await app.arena.publishCreation({ kind: 'bot', id, content: src, format: 'ts', entry: { ...rest, ...(race ? { race } : {}) } });
        published.set(slot, src);
        put(src, slot);
        d.reloadMine();
        return version;
      }, d.rerender)],
      true,
    );
  };

  /** Open a bot's code for an agent; a new id with `src` makes a new bot. */
  const openFile = async (slot: string, src?: string): Promise<string> => {
    await load(slot);
    if (src !== undefined) put(src, slot);
    const now = text(slot);
    if (now === undefined) throw new Error(`No bot '${slot}'. Bots: ${slots().join(', ')}.`);
    open = slot;
    d.rerender();
    return now;
  };

  return {
    left,
    main,
    right,
    play,
    raceOf,
    /** The race the open bot plays in Test. */
    testRace: () => raceOf(open) ?? myRace,
    slots,
    openFile,
    slot: () => open,
    openSlot,
    create,
    dispose: () => {
      code?.ed.destroy();
      history?.dispose();
    },
  };
}
