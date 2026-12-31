// The Editor's bot mode: your bots (published and drafts), each a copy of a house bot or another of yours, or an empty one.
// Code is the whole file, Test plays it against a house bot, History is its ranked games.

import { DEFS } from '@slopwar/engine/data/index.ts';
import { BOT_COLORS, catalogRef, parseRef, type BotCatalogEntry, type BotColor, type RaceDef } from '@slopwar/api';
import type { BotSummary, EditorFile, MatchArgs, MatchReport, SceneArgs } from '@slopwar/mcp/protocol.ts';
import type { ArenaMatch } from '../net/arena-api.ts';
import type { ReplayFile } from '@slopwar/engine/replay.ts';
import { botSourceText, defaultBotRef, draftBotRef, houseBots, playableBots, type PlayableBot } from '../net/content.ts';
import type { App } from './app.ts';
import type { BotLanguage } from '../bot-language/client.ts';
import type { Practice } from '../net/practice.ts';
import { botDebug } from '../bot-language/debug.ts';
import type { Problem } from '../bot-language/service.worker.ts';
import type { CodeEditor } from './code-editor.ts';
import type { Typist } from './code-typing.ts';
import { checkArmy, fightersOf, raceIn, racesIn as sceneRaces, rollScene, scenePractice, type Army, type Scene } from './scene.ts';
import { DUEL_MAPS, matchPractice, playOut, type Contender } from './test-match.ts';
import { mapPreview } from '../components/map-picker.ts';
import { h } from './ui.ts';
import { codeBar, edHead, edRow, fillSide, freeId, resetItems, setTitle, slugOf } from './editor-shell.ts';
import { tabs } from '../components/tabs.ts';
import { raceUnitItems, unitItems } from '../components/unit-items.ts';
import { avatarDef, botAvatar, botColor, botOption, type AvatarOf } from '../components/bot-avatar.ts';
import { faultChip, refusedChip } from '../components/bot-trouble.ts';
import { openCodeView } from '../components/code-view.ts';
import { openCreate, type Made } from '../components/create-modal.ts';
import { dropdown, pickFace, type DropItem } from '../components/dropdown.ts';
import { icon } from '../components/icon.ts';
import { duel } from '../components/match-lobby.ts';
import { liveBot } from '../components/live-bot.ts';
import { loader } from '../components/loader.ts';
import { matchResult } from '../components/match.ts';
import { newButton } from '../components/new-button.ts';
import { publishButton } from '../components/publish-button.ts';
import { replayBrowser, type ReplayBrowser } from '../components/replay-browser.ts';
import { openSceneEditor } from '../components/scene-editor.ts';
import { sceneTabs } from '../components/scene-tabs.ts';
import { select } from '../components/select.ts';

const STORE_KEY = 'slopwar.editor.bots.v1';
const SCENES_KEY = 'slopwar.editor.scenes.v1';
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
  /** Races a bot can play in Test: yours, then every other that is loaded. */
  testRaces: () => readonly string[];
  /** The id a race goes by in the Editor, and back. */
  idHere: (key: string) => string;
  keyOf: (id: string) => string;
  raceItems: (ids: readonly string[]) => DropItem<string>[];
  /** How many check errors a race of yours has; a match can't load it until they are fixed. */
  raceErrors: (id: string) => number;
  /** Shown while there is no bot: make the first, or log in for yours. */
  noneYet: (what: 'bot', make: () => void) => HTMLElement;
  typist: Typist;
  /** The agent's cursor presses that element of the side panel. */
  point: (sel: string) => Promise<HTMLElement | null>;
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
  // on a line of its own when the fields are
  const gap = /^,(\s+)/.exec(rest)?.[1] ?? ' ';
  return f ? rest.slice(0, f.index) + f[1] + value + f[3] + rest.slice(f.index + f[0].length) : `,${gap}${key}: '${value}'` + rest;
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
  const isHouseBot = (slot: string) => houseBots().some((b) => b.id === slot);
  // published here: listed while GitHub still serves the catalog from before (cached for minutes)
  const slots = () => [...new Set([...d.mine().map((b) => b.id), ...drafts.keys(), ...[...published.keys()].filter((s) => !isHouseBot(s))])];
  let open = slots()[0] ?? '';
  let tab: Tab = 'test';
  let code: { slot: string; ed: CodeEditor; language: BotLanguage } | null = null;
  /** Done once the code of the open bot is on the screen. */
  let mounted: Promise<void> = Promise.resolve();
  let history: ReplayBrowser | null = null;
  /** The opponent's ref, from the list Skirmish offers. */
  let vs = defaultBotRef() ?? '';
  /** The race your bot plays in Test when it plays any race. */
  let myRace = d.testRaces()[0] ?? '';
  /** The race a race-agnostic opponent plays; MIRROR plays yours. */
  let vsRace = MIRROR;
  /** Map of the Test match; RANDOM_MAP picks one each time. */
  let testMap = RANDOM_MAP;
  const scenes = new Map<string, Scene[]>(Object.entries(JSON.parse(localStorage.getItem(SCENES_KEY) ?? '{}') as Record<string, Scene[]>));
  /** The open scene tab; null is the match. */
  let scene: Scene | null = null;
  let running = false;
  let progress = 0;
  let last: { slot: string; scene: Scene | null; report: MatchReport; replay: ReplayFile | null } | null = null;
  let error = '';

  /** A slot as you published it. */
  const pub = (slot: string): PlayableBot | undefined => {
    const e = d.mine().find((b) => b.id === slot);
    const owner = d.owner();
    return e && owner ? { ...e, owner, ref: catalogRef(owner, e) } : undefined;
  };
  /** The same, or a house bot to read or copy. */
  const listed = (slot: string): PlayableBot | undefined => pub(slot) ?? houseBots().find((b) => b.id === slot);
  const isPublished = (slot: string) => !!pub(slot);
  const text = (slot = open): string | undefined => drafts.get(slot) ?? published.get(slot);
  /** Fetch a slot's published source. */
  const load = async (slot = open) => {
    if (text(slot) !== undefined) return;
    const b = listed(slot);
    if (!b) return;
    published.set(slot, await botSourceText(b.ref));
    d.rerender();
  };
  const put = (src: string, slot = open) => {
    if (src === published.get(slot)) drafts.delete(slot);
    else drafts.set(slot, src);
    save();
  };
  const refFor = (slot: string) => {
    const src = text(slot);
    const b = listed(slot);
    if (!drafts.has(slot) && b) return b.ref;
    if (src === undefined) throw new Error(`Bot '${slot}' is not loaded yet.`);
    return draftBotRef(metaOf(src)?.id ?? slot, src);
  };

  const meta = (slot: string): Meta | null => {
    const src = text(slot);
    return src ? metaOf(src) : null;
  };
  /** What the panels around the code show of it: while this stays the same, typing leaves them alone. */
  const shown = (slot: string): string => JSON.stringify([drafts.has(slot), meta(slot)]);
  const botName = (slot: string): string => meta(slot)?.name ?? listed(slot)?.name ?? slot;
  /** The race a bot is tied to, or null when it plays any race. */
  const raceOf = (slot = open): string | null => {
    if (text(slot) !== undefined) return meta(slot)?.race ?? null;
    return listed(slot)?.race ?? null;
  };
  const look = (slot: string): AvatarOf => {
    const m = meta(slot);
    const e = listed(slot);
    const race = raceOf(slot);
    return { race: race && d.keyOf(race), avatar: m?.avatar ?? e?.avatar, color: m?.color ?? e?.color };
  };
  const face = (slot: string, px: number) => botAvatar(app, look(slot), px);
  /** A bot with the race it plays: its own, else `fallback`. */
  const contender = async (slot: string, fallback: string): Promise<Contender> => {
    await load(slot);
    const id = raceOf(slot) ?? fallback;
    const race = d.raceDef(id);
    if (!race) throw new Error(`Race '${id}' of bot '${slot}' is not loaded.`);
    return { bot: refFor(slot), race };
  };
  /** An opponent by ref, or by id for an agent naming one. */
  const opponent = (key: string): PlayableBot | undefined => {
    const b = playableBots().find((x) => x.ref === key) ?? playableBots().find((x) => x.id === key);
    return b?.race ? { ...b, race: d.idHere(b.race) } : b;
  };

  /** The map an agent names, or the one picked. */
  const mapOf = (named = testMap): string => {
    if (named && !DUEL_MAPS.some((m) => m.id === named)) throw new Error(`No 1v1 map '${named}'. Maps: ${DUEL_MAPS.map((m) => m.id).join(', ')}.`);
    return named;
  };
  const matchOf = async (args: MatchArgs): Promise<Practice> => {
    const map = mapOf(args.map);
    const you = await contender(args.bot ?? (text() !== undefined ? open : 'commander'), myRace);
    const opp = opponent(args.vs ?? vs);
    if (!opp) throw new Error(`No bot '${args.vs ?? vs}'. Pick one of: ${playableBots().map((b) => b.id).join(', ')}.`);
    const race = d.raceDef(opp.race ?? (vsRace || you.race.id));
    if (!race) throw new Error(`Race of bot '${opp.id}' is not loaded.`);
    const match = matchPractice({ you, vs: { bot: opp.ref, race }, ...(map ? { map } : {}), ...(args.seed ? { seed: args.seed } : {}) });
    return args.minutes ? { ...match, minutes: args.minutes } : match;
  };
  /** With no map picked it is always the same one, so a scene plays out the same every time. */
  const sceneOf = async (slot: string, s: Scene): Promise<Practice> => scenePractice(s, testMap || DUEL_MAPS[0]!.id, await contender(slot, raceIn(Object.keys(s.mine)[0]!)), d.raceDef);

  const openSlot = (slot: string) => {
    if (slot !== open) scene = null;
    open = slot;
    d.rerender();
  };
  /** Once your bots are in: opens the first when the one asked for isn't among them. */
  const settle = () => {
    if (text() === undefined && !listed(open)) open = slots()[0] ?? '';
  };

  /** A new bot of yours: a copy of `from` (a house bot or one of yours), or an empty one. */
  const create = () => {
    const sources = [...houseBots().map((b) => b.id), ...slots()];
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
      from: { items: sources.map((s) => ({ key: s, face: (px: number) => pickFace(face(s, px), botName(s), listed(s)?.desc) })), cur: 'captain' },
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
      art: { items: (c) => unitItems(app, c), cur: avatarDef({ race: m.race, avatar: m.avatar ?? pub(slot)?.avatar }).id, color: m.color ?? 'red' },
      create: (e) => {
        put(restyled(text(slot)!, e.art, e.color, undefined, e.name), slot);
        openSlot(slot);
        return null;
      },
    });
  };

  /** Your bots, or nothing while the main panel asks for the first one. */
  const left = (): HTMLElement[] =>
    !slots().length ? (open && !listed(open) ? [loader()] : []) : [h(
      'div',
      { class: 'ed-units' },
      ...slots().map((slot) => edRow(app, { on: slot === open, art: face(slot, 24), name: botName(slot), edited: drafts.has(slot), data: { 'data-bot': slot }, pick: () => openSlot(slot), menu: [
        ...(text(slot) !== undefined && meta(slot) ? [{ icon: 'edit' as const, label: 'Edit', run: () => edit(slot) }] : []),
        ...resetItems(drafts.has(slot), !isPublished(slot), () => {
          drafts.delete(slot);
          save();
          if (open === slot && !isPublished(slot)) open = slots()[0] ?? '';
          d.rerender();
        }),
      ] })),
      newButton(app, 'New bot', create),
    )];

  const report = (r: MatchReport, replay: ReplayFile | null): HTMLElement =>
    h(
      'div',
      { class: 'ed-report' },
      h(
        'div',
        { class: 'ed-report-head' },
        matchResult(r.result),
        h('span', {}, [DUEL_MAPS.find((m) => m.id === r.map)?.name, r.time].filter(Boolean).join(' · ')),
        replay && h('button', { type: 'button', class: 'mbtn compact', onclick: () => void app.launchReplay(replay, undefined, { returnHere: true }) }, icon('play', 14), 'Replay'),
      ),
      h('p', { class: 'muted small' }, r.summary),
      r.faults.length || r.rejected.length
        ? h(
            'div',
            { class: 'ed-checks' },
            ...r.faults.map(faultChip),
            ...r.rejected.map((e) => {
              const chip = refusedChip({ ...e, message: e.example });
              chip.append(h('small', {}, `×${e.count}`));
              return chip;
            }),
          )
        : null,
      r.story.length ? h('div', { class: 'ed-story' }, ...r.story.map((s) => h('div', {}, s))) : null,
      r.logs.length ? h('pre', { class: 'ed-logs' }, r.logs.join('\n')) : null,
    );

  /** Plays a scene, or the match, to its end in the Test tab, progress bar and report included: the player's Full match button, or an agent. */
  const play = async (slot: string, on: Scene | null, practice: () => Promise<Practice>): Promise<MatchReport> => {
    running = true;
    error = '';
    tab = 'test';
    scene = on;
    d.rerender();
    const tick = window.setInterval(() => {
      const bar = document.querySelector<HTMLElement>('.ed-side-foot .sim-bar-fill');
      if (bar) bar.style.width = `${Math.round(progress * 100)}%`;
    }, 200);
    try {
      const res = await playOut(await practice(), (f) => (progress = f));
      last = { slot, scene: on, ...res };
      return res.report;
    } catch (e) {
      error = (e as Error).message;
      throw e;
    } finally {
      window.clearInterval(tick);
      running = false;
      d.rerender();
      if (!on) document.querySelector('.ed-report')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };
  const runTest = () => {
    app.audio.ui('click');
    play(open, null, () => matchOf({ bot: open })).catch(() => {});
  };
  /** An agent's match: the opponent and map it names get picked, then Full match pressed. */
  const playMatch = async (args: MatchArgs): Promise<MatchReport> => {
    const match = await matchOf(args);
    vs = opponent(args.vs ?? vs)!.ref;
    testMap = args.map ?? testMap;
    tab = 'test';
    scene = null;
    d.rerender();
    await d.point('.ed-side-foot .mbtn');
    return play(args.bot ?? open, null, async () => match);
  };

  // ---------------------------------------------------------------- scenes

  /** Puts `next` in place of `old`: null to add it, or to take `old` away. */
  const putScene = (old: Scene | null, next: Scene | null) => {
    const list = scenes.get(open) ?? [];
    const at = old ? list.indexOf(old) : list.length;
    scenes.set(open, list.toSpliced(at, old ? 1 : 0, ...(next ? [next] : [])));
    localStorage.setItem(SCENES_KEY, JSON.stringify(Object.fromEntries(scenes)));
    scene = next ?? list[at + 1] ?? list[at - 1] ?? null;
    d.rerender();
  };
  /** Races whose units can be in a scene: yours, then the enemies'. */
  const sceneSides = (): [RaceDef[], RaceDef[]] => {
    const sound = (ids: readonly string[]) => ids.filter((id) => !d.raceErrors(id)).flatMap((id) => d.raceDef(id) ?? []);
    const tied = raceOf(open);
    return [sound(tied ? [tied] : d.testRaces()), sound(d.testRaces())];
  };
  const roll = (): Scene => {
    const [mine, enemies] = sceneSides().map((all) => all[Math.floor(Math.random() * all.length)]!) as [RaceDef, RaceDef];
    return rollScene(mine, enemies);
  };
  /** An agent's scene: a tab as it is, one it changes, or a new one. */
  const playScene = async ({ bot, scene: no, mine, enemies, map }: SceneArgs): Promise<MatchReport & { scene: number }> => {
    testMap = mapOf(map);
    tab = 'test';
    await show(bot ?? open);
    const list = scenes.get(open) ?? [];
    const old = no === undefined ? null : list[no - 1];
    if (old === undefined) throw new Error(`Bot '${open}' has no scene ${no}, only ${list.length}.`);
    const [ours, theirs] = sceneSides();
    const army = (given: Army | undefined, now: Army | undefined, races: RaceDef[]): Army => {
      if (given) return checkArmy(given, races);
      if (!now) throw new Error("A new scene needs both 'mine' and 'enemies'.");
      return now;
    };
    const next: Scene = { mine: army(mine, old?.mine, ours), enemies: army(enemies, old?.enemies, theirs) };
    const same = (s: Scene) => JSON.stringify([s.mine, s.enemies]) === JSON.stringify([next.mine, next.enemies]);
    const staged = list.find(same) ?? next;
    const slot = open;
    const at = list.indexOf(old ?? staged);
    await d.point(at < 0 ? '.scene-bar > .chip-btn' : `.scene-tab:nth-child(${at + 2})`);
    if (staged === next) putScene(old, next);
    const report = await play(slot, staged, () => sceneOf(slot, staged));
    await d.point('.live-tools button');
    void live.replay();
    return { ...report, scene: scenes.get(slot)!.indexOf(staged) + 1 };
  };
  const editScene = (old: Scene | null) => {
    app.audio.ui('click');
    openSceneEditor(app, {
      title: old ? 'Edit scene' : 'New scene',
      scene: old ?? { mine: {}, enemies: {} },
      items: sceneSides().map((all, side) => all.flatMap((r) => raceUnitItems(app, r.id, fightersOf(r), 1 - side))) as [DropItem<string>[], DropItem<string>[]],
      roll,
      save: (next) => putScene(old, next),
    });
  };
  const sceneBar = (): HTMLElement => {
    const list = scenes.get(open) ?? [];
    return sceneTabs(app, {
      match: `${botName(open)} vs ${opponent(vs)?.name ?? 'Bot'}`,
      scenes: list,
      cur: scene,
      unit: (id, side, px) => {
        const def = DEFS[id];
        return { art: def ? app.iconCanvas(def, 1 - side, px) : icon('unit', px), name: def?.name ?? id };
      },
      pick: (s) => { scene = s; d.rerender(); },
      menu: (s) => [
        { icon: 'edit', label: 'Edit', run: () => editScene(s) },
        { icon: 'copy', label: 'Duplicate', run: () => putScene(null, { mine: s.mine, enemies: s.enemies }) },
        { icon: 'trash', label: 'Remove', run: () => putScene(s, null), confirm: true },
      ],
      add: () => editScene(null),
      roll: () => putScene(list.find((s) => s.rolled) ?? null, roll()),
    });
  };
  const sceneEdit = h('button', { type: 'button', class: 'chip-btn', 'data-tip': 'Edit scene', 'aria-label': 'Edit scene', onclick: () => editScene(scene) }, icon('edit', 14));

  /** The races this Test puts against each other. */
  const testing = (): [mine: string, theirs: string] => {
    if (scene) return [scene.mine, scene.enemies].map((army) => raceIn(Object.keys(army)[0]!)) as [string, string];
    const mine = raceOf(open) ?? myRace;
    return [mine, opponent(vs)?.race ?? (vsRace || mine)];
  };
  const live = liveBot(app, { bot: () => look(open), corner: sceneEdit, busy: () => running, onSpot: (spot) => code && debug.show(code.ed.view, spot) });
  const debug = botDebug({ onBreaks: () => code && live.breakOn(code.slot, debug.breaks(code.ed.view.state)), step: live.step });

  /** All of them: a scene's sides can be of several. */
  const inTest = (): string[] => (scene ? sceneRaces(scene) : testing());

  /** The first race in this Test that fails its checks. */
  const broken = (): { id: string; n: number } | null => {
    for (const id of new Set(inTest())) {
      const n = d.raceErrors(id);
      if (n) return { id, n };
    }
    return null;
  };

  const testPane = (): HTMLElement => {
    const mine = raceOf(open);
    const opp = opponent(vs);
    const theirs = opp?.race ?? null;
    const races = d.raceItems(d.testRaces());
    const bad = broken();
    const tied = (r: string) => `Set by race: '${r}' in defineBot`;
    const slot = open;
    const defs = inTest().map(d.raceDef);
    const staged = scene;
    sceneEdit.hidden = !staged;
    if (!bad && defs.every((r) => r))
      live.play(slot, JSON.stringify([slot, staged ?? vs, testMap, defs]), async () => ({
        ...(await (staged ? sceneOf(slot, staged) : matchOf({ bot: slot }))),
        source: text(slot)!,
      }));
    return h(
      'div',
      { class: 'ed-test' },
      h('div', { class: 'scene' }, sceneBar(), live.el),
      staged ? null : duel(
        [
          dropdown(app, [{ key: open, face: (px: number) => pickFace(face(open, px), botName(open)) }], open, () => {}, { label: 'Your bot', disabled: true }),
          dropdown(app, d.raceItems(mine ? [mine] : d.testRaces()), mine ?? myRace, (r) => { myRace = r; d.rerender(); }, { label: mine ? tied(mine) : 'Race your bot plays', disabled: !!mine }),
        ],
        [
          select(app, playableBots().map((b) => botOption(app, b, b.ref, 0)), vs, (o) => { vs = o; d.rerender(); }, 'Bot to test against'),
          dropdown(app, theirs ? d.raceItems([theirs]) : [{ key: MIRROR, face: (px: number) => pickFace(icon('swap', px * 0.7), 'Mirror') }, ...races], theirs ?? vsRace, (r) => { vsRace = r; d.rerender(); }, { label: theirs ? tied(theirs) : 'Race the opponent plays', disabled: !!theirs }),
        ],
      ),
      staged ? null : dropdown(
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
      last && last.slot === open && last.scene === scene && !running ? report(last.report, last.replay) : null,
    );
  };

  /** Ranked games of the open bot, every version. */
  const historyPane = (): HTMLElement => {
    const p = pub(open);
    const mine = (m: ArenaMatch) => m.players.find((x) => p && parseRef(x.bot ?? '')?.owner === p.owner && parseRef(x.bot ?? '')?.id === p.id);
    const versions = p
      ? h(
          'div',
          { class: 'ed-versions' },
          ...Array.from({ length: p.version }, (_, i) => p.version - i).map((v) =>
            h('button', { type: 'button', class: 'chip-btn', 'data-tip': 'Code', onclick: () => openCodeView(app, `${p.name} v${v}`, () => botSourceText(catalogRef(p.owner, { id: p.id, version: v }))) }, `v${v}`),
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

  /** The races a source names: the one it plays, and any it imports for `defineBot<typeof race>`. */
  const racesIn = (src: string): { own: string | null; defs: Record<string, RaceDef> } => {
    const own = metaOf(src)?.race ?? null;
    const defs: Record<string, RaceDef> = {};
    for (const id of [own, ...[...src.matchAll(/\/races\/([a-z0-9-]+)\//g)].map((m) => m[1]!)]) {
      const def = id ? d.raceDef(id) : null;
      if (id && def) defs[id] = def;
    }
    return { own, defs };
  };

  const problemsButton = h('button', { type: 'button', class: 'chip-btn ed-problems', onclick: () => code?.language.nextProblem(code.ed.view) });
  const showProblems = (list: readonly Problem[] | null) => {
    if (list && code) live.edit(code.slot, code.ed.text(), list.filter((p) => p.level === 'error').length, debug.breaks(code.ed.view.state));
    const worst = list?.some((p) => p.level === 'error') ? 'error' : list?.length ? 'warning' : 'ok';
    problemsButton.dataset.level = list ? worst : '';
    problemsButton.dataset.tip = list?.length ? 'Next problem (F8)' : 'Problems';
    problemsButton.replaceChildren(...(!list ? [loader()] : [icon(({ error: 'cancel', warning: 'warn', ok: 'check' } as const)[worst], 14), String(list.length)]));
  };
  const formatButton = h('button', { type: 'button', class: 'chip-btn', 'data-tip': 'Format (Shift+Alt+F)', 'aria-label': 'Format', onclick: () => void code?.language.format(code.ed.view) }, icon('format', 14));

  const main = (host: HTMLElement, title: HTMLElement) => {
    if (!open) {
      code?.ed.destroy();
      code = null;
      title.replaceChildren();
      host.replaceChildren(d.noneYet('bot', create));
      return;
    }
    void load();
    const src = text();
    const v = pub(open)?.version ?? 0;
    const draft = drafts.has(open);
    const ver = h('span', { class: 'ed-ver' + (draft ? ' draft' : ''), 'data-tip': draft ? 'Next version, not published' : 'Published version' }, `v${draft ? v + 1 : v}`);
    setTitle(title, meta(open)?.name ?? open, h('span', { class: 'ed-title-badges' }, ver, face(open, 22)));
    const bar = codeBar({ dir: 'bots/', name: open, text: () => text(open) ?? '', tools: [problemsButton, formatButton] }, d.rerender);
    if (code?.slot === open && host.contains(code.ed.view.dom)) {
      host.querySelector('.ed-code-bar')?.replaceWith(bar);
      if (src !== undefined && src !== code.ed.text()) code.ed.setText(src);
      code.language.refresh(code.ed.view);
      return;
    }
    code?.ed.destroy();
    code = null;
    showProblems(null);
    const cm = h('div', { class: 'ed-cm' }, loader());
    host.replaceChildren(edHead(title, bar), h('div', { class: 'ed-pane code' }, cm));
    if (src === undefined) return;
    const slot = open;
    mounted = Promise.all([d.loadCode(), import('../bot-language/client.ts')]).then(([m, { botLanguage }]) => {
      if (slot !== open || !cm.isConnected) return;
      const language = botLanguage({
        races: racesIn,
        art: (id) => {
          const def = DEFS[`${raceOf(slot)}:${id}`];
          return def ? app.iconCanvas(def, botColor(meta(slot) ?? {}), 22) : null;
        },
        onProblems: showProblems,
        openFile: (name, source, at) => openCodeView(app, name, () => Promise.resolve(source), at),
      });
      code = {
        slot,
        language,
        ed: m.mountCodeEditor(cm, src, (next) => {
          const before = shown(slot);
          put(next, slot);
          if (shown(slot) !== before) d.rerender();
        }, [language.extension, debug.extension]),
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
    const test = tab === 'test' && text() !== undefined ? h('button', { type: 'button', class: 'mbtn compact', disabled: running || !!broken(), onclick: runTest }, ...(running ? [loader()] : [icon('tube', 16), 'Full match'])) : null;
    fillSide(
      host,
      [tabs(app, TABS.map(([t, ic, label]) => [t, icon(ic, 14), label] as const), tab, (t) => { tab = t; d.rerender(); }), body],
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

  const show = async (slot: string): Promise<void> => {
    await load(slot);
    if (text(slot) === undefined) throw new Error(`No bot '${slot}'. Bots: ${slots().join(', ')}.`);
    openSlot(slot);
    // drawn again while it loads, it mounts anew
    for (let last; last !== mounted; ) await (last = mounted);
  };
  /** Open a bot's code for an agent, or have it type `src` there; a new id makes a new bot. */
  const openFile = async (slot: string, src?: string): Promise<EditorFile> => {
    await load(slot);
    const old = text(slot) ?? '';
    if (src !== undefined) put(src, slot);
    await show(slot);
    const source = src ?? old;
    const typed = src !== undefined && code?.slot === slot && code.ed.type(src, d.typist, old);
    const { checkBot } = await import('../bot-language/client.ts');
    const [found] = await Promise.all([checkBot(source, racesIn), typed]);
    const issues = found.flatMap(({ level, from, message }) => (level === 'unused' ? [] : [{ severity: level, line: source.slice(0, from).split('\n').length, message }]));
    return { file: fileOf(slot), source, issues };
  };
  const fileOf = (slot: string) => `bots/${slot}.ts`;

  return {
    left,
    main,
    right,
    playMatch,
    playScene,
    raceOf,
    /** The race the open bot plays in Test. */
    testRace: () => raceOf(open) ?? myRace,
    slots,
    /** Your bots, for an agent. */
    list: (): BotSummary[] => slots().map((id) => ({ id, race: raceOf(id), scenes: (scenes.get(id) ?? []).map(({ mine, enemies }) => ({ mine, enemies })) })),
    openFile,
    fileOf,
    slot: () => open,
    openSlot,
    settle,
    create,
    dispose: () => {
      code?.ed.destroy();
      history?.dispose();
      live.dispose();
    },
  };
}
