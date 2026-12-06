// register the built-in races, then the house user races, before anything reads the registries
import '@slopwar/engine/races.ts';
import './style.css';
import { App } from './app/app.ts';
import { openMultiplayer as openLiveLobby } from './app/lobby.ts';
import { saveSettings } from './app/settings.ts';
import { installTooltips } from './app/tooltip.ts';
import { consumePendingTakeover, consumeUrlAuthCallbacks } from './net/arena-api.ts';
import { DEFS, RACE_IDS } from '@slopwar/engine/data/index.ts';
import type { RaceId } from '@slopwar/engine/data/types.ts';
import { MAPS, loadMap } from '@slopwar/engine/map/maps.ts';
import { bootContent, botInfo, botName, defaultBotRef, houseBotRef, startGame } from './net/content.ts';
import { LocalSession } from './net/session.ts';
import { IS_COPY, STASH_REF, readStash } from './net/builds.ts';

const contentError = await bootContent();
const root = document.getElementById('app')!;
const q = new URLSearchParams(location.search);
const authCb = consumeUrlAuthCallbacks();

installTooltips();
const app = new App(root);

if (q.get('server')) {
  app.settings.server = q.get('server')!;
  saveSettings(app.settings);
}
if (q.get('api')) {
  app.settings.apiUrl = q.get('api')!.trim().replace(/\/+$/, '');
  saveSettings(app.settings);
}

// expose for debugging in the console
(window as unknown as { slopwar: unknown; slopwarDefs: unknown }).slopwar = app;
(window as unknown as { slopwarDefs: unknown }).slopwarDefs = DEFS;

async function startRoute(): Promise<void> {
  // 1. Resume mid-replay Take Control if the user just finished GitHub OAuth sign-in
  const pending = authCb.signedIn ? consumePendingTakeover() : null;
  if (pending) {
    try {
      const rep = await app.arena.fetchReplay(pending.replayRef);
      app.launchReplay(rep, pending.replayRef, { seekTick: pending.tick, promptTakeover: true, autoSeat: pending.seat });
      return;
    } catch {
      // fall through to normal start with notice
    }
  }

  // 2. Direct replay link from email or share URL (NO login required to watch!)
  const replayParam = q.get('replay');
  const stash = replayParam === STASH_REF ? readStash() : null;
  if (stash) {
    await app.launchReplay(stash.replay, stash.sourceRef, stash.opts);
    return;
  }
  if (replayParam) {
    try {
      const rep = await app.arena.fetchReplay(replayParam);
      const tick = Number(q.get('tick') ?? q.get('takeoverTick') ?? '0') || 0;
      const promptTakeover = q.has('takeover') || q.has('takeoverTick');
      app.launchReplay(rep, replayParam, { seekTick: tick, promptTakeover });
      return;
    } catch (e) {
      app.mainMenu({ text: `Could not open replay: ${(e as Error).message}`, kind: 'err' });
      return;
    }
  }

  // 3. Direct shortcuts
  if (q.has('join')) {
    openLiveLobby(app);
  } else if (q.has('arena') || q.has('multiplayer')) {
    app.multiplayerMenu();
  } else if (q.has('manual') || q.has('gallery')) {
    app.manualScreen();
  } else if (q.has('quick')) {
    const race = (q.get('race') ?? RACE_IDS[0]) as RaceId;
    const vs = (q.get('vs') ?? 'random') as RaceId | 'random';
    const bot = houseBotRef(q.get('bot') ?? '') ?? defaultBotRef();
    app.skirmish.slots[0].race = race;
    app.skirmish.slots[1].race = (botInfo(bot)?.race as RaceId | undefined) ?? vs;
    app.skirmish.slots[1].bot = bot;
    if (q.get('map')) app.skirmish.map = q.get('map')!;
    app.startSkirmish();
  } else if (q.has('attract')) {
    document.body.classList.add('attract');
    app.settings.master = 0;
    app.ingameMenu = () => {};
    app.endScreen = () => location.reload();
    const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
    const r0 = (q.get('race') as RaceId) || pick(RACE_IDS);
    const r1 = (q.get('vs') as RaceId) || pick(RACE_IDS);
    const bot = defaultBotRef();
    const mapId = q.get('map') ?? pick(MAPS).id;
    const players = [
      { name: botName(bot), race: r0, color: 0, team: 0, bot },
      { name: botName(bot), race: r1, color: 1, team: 1, bot },
    ];
    app.launch(new LocalSession(await startGame({ map: loadMap(mapId), players, seed: (Math.random() * 2 ** 31) | 0 }), -1));
    const cam = app.game!.renderer.cam;
    let to = { x: cam.centerX, y: cam.centerY };
    let userUntil = 0;
    let team = -1;
    for (const ev of ['pointerdown', 'wheel', 'keydown']) addEventListener(ev, () => (userUntil = performance.now() + 20000), { capture: true, passive: true });
    const retarget = () => {
      const g = app.game!.session.game;
      const mine = g.entities.filter((e) => e.alive && e.owner >= 0 && (team < 0 || g.players[e.owner].team === team));
      const army = mine.filter((e) => !e.isBuilding && !e.def.worker);
      const fighting = army.filter((e) => e.cds.some((c) => c > 0));
      to = pick(fighting.length ? fighting : army.length ? army : mine) ?? to;
    };
    setInterval(retarget, 8000);
    const glide = () => {
      if (app.game!.ctl.view.team !== team) {
        team = app.game!.ctl.view.team;
        userUntil = 0;
        retarget();
      }
      if (performance.now() > userUntil) cam.centerOn(cam.centerX + (to.x - cam.centerX) * 0.02, cam.centerY + (to.y - cam.centerY) * 0.02);
      requestAnimationFrame(glide);
    };
    glide();
    document.querySelector<HTMLElement>('.spec-auto')?.click();
  } else {
    let notice: { text: string; kind: 'ok' | 'err' } | undefined;
    if (authCb.signedIn) {
      app.settings.name = authCb.signedIn.handle;
      saveSettings(app.settings);
      notice = { text: `Signed in as @${authCb.signedIn.handle}. Ready for Multiplayer Arena!`, kind: 'ok' };
    } else if (authCb.authError) {
      notice = { text: `Sign-in failed: ${authCb.authError}`, kind: 'err' };
    } else if (authCb.verified !== undefined) {
      notice = authCb.verified
        ? { text: 'Email confirmed! You can now send Arena challenges and receive daily battle digests.', kind: 'ok' }
        : { text: 'Email verification link was invalid or expired.', kind: 'err' };
    }
    if (contentError && !notice) notice = { text: `Bots offline: ${contentError}`, kind: 'err' };
    app.mainMenu(notice);
  }
}

void startRoute();

// offline support: cache the whole game once it has been loaded (production builds only)
if (!IS_COPY && 'serviceWorker' in navigator && (import.meta as unknown as { env: { PROD: boolean } }).env.PROD) {
  const register = () => navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('service worker registration failed', err));
  // the awaited content boot above usually finishes after 'load' has already fired
  if (document.readyState === 'complete') void register();
  else window.addEventListener('load', () => void register());
}

// prevent pinch-zoom / double-tap zoom of the page itself on iOS
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
